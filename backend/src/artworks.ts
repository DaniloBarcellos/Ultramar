import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import {
  Router,
  type Request as ExpressRequest,
  type Response as ExpressResponse,
} from 'express';
import type { Db } from '@datastax/astra-db-ts';
import { deleteImages, isR2Configured, publicImageUrl, putJpeg } from './r2';
import { readJpegSize } from './jpeg';
import { isAllowedOrigin, isPublicMode } from './access';
import {
  DISCOVER_SECTIONS,
  cleanTag,
  isCategory,
  isValidTag,
  tagKey,
  type DiscoverSection,
} from './catalog';

const MAX_FILES = 15;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_FILES * MAX_IMAGE_BYTES + 1024 * 1024;
const MAX_SIDE = 2000;
const MAX_AVATAR_BYTES = 512 * 1024;
// Teto da demonstração: mantém o R2 dentro do plano gratuito.
const MAX_PUBLIC_ARTWORKS = 60;
const MAX_TITLE = 35;
const MAX_DESCRIPTION = 400;
const MAX_CATEGORIES = 5;
const CARDS_PER_SECTION = 6;
const MIN_TRENDING_RATING = 4;
const COMMON_TYPE = 1;
const ARTIST_TYPE = 2;

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function readForm(req: ExpressRequest): Promise<FormData> {
  const type = req.headers['content-type'] ?? '';
  if (!type.startsWith('multipart/form-data')) {
    throw new HttpError(415, 'Envio inválido.');
  }
  const length = Number(req.headers['content-length']);
  if (!(length > 0 && length <= MAX_REQUEST_BYTES)) {
    throw new HttpError(413, 'Envio grande demais.');
  }
  try {
    return await new Response(Readable.toWeb(req) as ReadableStream, {
      headers: { 'content-type': type },
    }).formData();
  } catch {
    throw new HttpError(400, 'Envio inválido.');
  }
}

function readText(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === 'string' ? value.trim() : '';
}

async function readImages(form: FormData): Promise<Uint8Array[]> {
  const files = form.getAll('images');
  if (files.length < 1 || files.length > MAX_FILES) {
    throw new HttpError(400, `Envie de 1 a ${MAX_FILES} imagens.`);
  }

  const images: Uint8Array[] = [];
  for (const file of files) {
    if (typeof file === 'string') throw new HttpError(400, 'Envio inválido.');
    if (file.size > MAX_IMAGE_BYTES) {
      throw new HttpError(413, 'Cada imagem pode ter até 5 MB.');
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const size = readJpegSize(bytes);
    if (!size || size.width > MAX_SIDE || size.height > MAX_SIDE) {
      throw new HttpError(415, 'Imagem inválida.');
    }
    images.push(bytes);
  }
  return images;
}

export function serializeArtwork(row: Record<string, unknown>) {
  const createdAt = new Date(String(row.created_at));
  return {
    art_id: String(row.art_id),
    artist_id: String(row.artist_id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    tag: row.tag ? String(row.tag) : null,
    categories: Array.from((row.categories ?? []) as Iterable<string>),
    images: Array.from((row.url_images ?? []) as Iterable<string>).map(
      publicImageUrl
    ),
    is_sensitive: Boolean(row.is_sensitive),
    rating_avg: Number(row.rating_avg ?? 0),
    rating_count: Number(row.rating_count ?? 0),
    created_at: Number.isNaN(createdAt.getTime())
      ? ''
      : createdAt.toISOString(),
  };
}

type Artwork = ReturnType<typeof serializeArtwork>;

const newestFirst = (a: Artwork, b: Artwork): number =>
  b.created_at.localeCompare(a.created_at);

export async function findByCategories(
  db: Db,
  categories: readonly string[]
): Promise<Artwork[]> {
  const rows = await db
    .table('artworks')
    .find({ categories: { $in: [...categories] } })
    .toArray();
  return rows.map(serializeArtwork).sort(newestFirst);
}

async function findTrending(db: Db): Promise<Artwork[]> {
  const rows = await db
    .table('artworks')
    .find({ rating_count: { $gt: 0 } })
    .toArray();
  return rows
    .map(serializeArtwork)
    .filter((work) => work.rating_avg >= MIN_TRENDING_RATING)
    .sort(
      (a, b) =>
        b.rating_avg - a.rating_avg ||
        b.rating_count - a.rating_count ||
        newestFirst(a, b)
    );
}

async function loadSection(db: Db, section: DiscoverSection) {
  const works = section.categories
    ? await findByCategories(db, section.categories)
    : await findTrending(db);
  return {
    id: section.id,
    title: section.title,
    artworks: works.slice(0, CARDS_PER_SECTION),
  };
}

function sendError(res: ExpressResponse, error: unknown): void {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  // Detalhe só no log: nada interno vai para quem chamou.
  console.error('Erro em obras:', error);
  res.status(500).json({ error: 'Erro interno.' });
}

export function createArtworksRouter(db: Db): Router {
  const router = Router();

  // A coluna tag é criada por migrate-tags.ts. Depois de achada, não confere de novo.
  let tagColumnFound = false;
  const hasTagColumn = async (): Promise<boolean> => {
    tagColumnFound ||=
      'tag' in (await db.table('artworks').definition()).columns;
    return tagColumnFound;
  };

  // Uma grafia por tag, em ordem alfabética.
  const listTags = async (): Promise<string[]> => {
    if (!(await hasTagColumn())) return [];
    const rows = await db
      .table('artworks')
      .find({}, { projection: { tag: 1 } })
      .toArray();
    const tags = new Map<string, string>();
    for (const row of rows) {
      const tag = cleanTag(String(row.tag ?? ''));
      if (tag && !tags.has(tagKey(tag))) tags.set(tagKey(tag), tag);
    }
    return [...tags.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  };

  router.get('/api/tags', async (_req, res) => {
    try {
      res.json(await listTags());
    } catch (error) {
      sendError(res, error);
    }
  });

  // Uma consulta por seção, em paralelo. Seção sem obra não vai para a tela.
  router.get('/api/discover', async (_req, res) => {
    try {
      // Uma falha passageira do banco não pode derrubar a tela: tenta de novo
      // e, se uma seção ainda falhar, mostra as outras.
      const results = await Promise.allSettled(
        DISCOVER_SECTIONS.map((section) =>
          loadSection(db, section).catch(() => loadSection(db, section))
        )
      );
      const failures = results.filter((item) => item.status === 'rejected');
      if (failures.length === results.length) throw failures[0]?.reason;
      for (const { reason } of failures) {
        console.error('Seção do Discover falhou:', reason);
      }
      res.json(
        results
          .filter((item) => item.status === 'fulfilled')
          .map((item) => item.value)
          .filter((section) => section.artworks.length > 0)
      );
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get('/api/discover/categories/:category', async (req, res) => {
    try {
      const { category } = req.params;
      if (!isCategory(category)) throw new HttpError(400, 'Categoria inválida.');
      res.json(await findByCategories(db, [category]));
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get('/api/artists/:artistId/artworks', async (req, res) => {
    try {
      const { artistId } = req.params;
      if (!UUID.test(artistId)) throw new HttpError(400, 'Artista inválido.');

      const rows = await db
        .table('artworks')
        .find({ artist_id: artistId })
        .toArray();
      res.json(
        rows
          .map(serializeArtwork)
          .sort(newestFirst)
      );
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post('/api/artists/:artistId/artworks', async (req, res) => {
    try {
      // Sem login no backend, ao menos impede que outros sites publiquem pelo navegador.
      if (!isAllowedOrigin(req)) {
        throw new HttpError(403, 'Origem não permitida.');
      }
      const { artistId } = req.params;
      if (!UUID.test(artistId)) throw new HttpError(400, 'Artista inválido.');

      const form = await readForm(req);
      const title = readText(form, 'title');
      const description = readText(form, 'description');
      const tag = cleanTag(readText(form, 'tag'));
      const categories = [
        ...new Set(form.getAll('categories').map((item) => String(item).trim())),
      ].filter(Boolean);

      if (!title || title.length > MAX_TITLE) {
        throw new HttpError(400, 'Título inválido.');
      }
      if (
        description.length > MAX_DESCRIPTION ||
        categories.length > MAX_CATEGORIES
      ) {
        throw new HttpError(400, 'Dados da obra inválidos.');
      }
      if (!categories.every(isCategory)) {
        throw new HttpError(400, 'Categoria inválida.');
      }
      if (!isValidTag(tag)) throw new HttpError(400, 'Tag inválida.');
      const images = await readImages(form);

      if (!isR2Configured) {
        throw new HttpError(503, 'O envio de imagens ainda não foi configurado.');
      }

      const artist = await db.table('users').findOne({ user_id: artistId });
      if (!artist || Number(artist.account_type) !== ARTIST_TYPE) {
        throw new HttpError(403, 'Só artistas podem publicar.');
      }

      const artworks = db.table('artworks');
      if (
        isPublicMode &&
        (await artworks.find({}).toArray()).length >= MAX_PUBLIC_ARTWORKS
      ) {
        throw new HttpError(429, 'Limite de obras da demonstração atingido.');
      }
      // Melhor avisar do que publicar e perder a tag em silêncio.
      if (tag && !(await hasTagColumn())) {
        throw new HttpError(503, 'As tags ainda não foram configuradas.');
      }
      // Se a tag já existe com outra grafia, usa a que já está salva.
      const savedTag = tag
        ? ((await listTags()).find((item) => tagKey(item) === tagKey(tag)) ?? tag)
        : '';
      const artId = randomUUID();
      const uploads = images.map((bytes) => ({
        key: `artworks/${artId}/${randomUUID()}.jpg`,
        bytes,
      }));
      const keys = uploads.map(({ key }) => key);
      const row = {
        art_id: artId,
        artist_id: artistId,
        title,
        description,
        url_images: keys,
        artist_type: ARTIST_TYPE,
        categories,
        is_sensitive: readText(form, 'is_sensitive') === 'true',
        clicks_count: 0,
        rating_avg: 0,
        rating_count: 0,
        created_at: new Date().toISOString(),
        ...(savedTag ? { tag: savedTag } : {}),
      };

      let insertAttempted = false;
      try {
        for (const { key, bytes } of uploads) await putJpeg(key, bytes);
        insertAttempted = true;
        await artworks.insertOne(row);
      } catch (error) {
        // Um timeout pode ter gravado a linha: remove antes de apagar as imagens.
        try {
          if (insertAttempted) await artworks.deleteOne({ art_id: artId });
          await deleteImages(keys);
        } catch (cleanupError) {
          console.error(`Limpeza incompleta da obra ${artId}:`, cleanupError);
        }
        throw error;
      }

      res.status(201).json(serializeArtwork(row));
    } catch (error) {
      sendError(res, error);
    }
  });

  // Só envia a foto; quem grava o endereço no perfil é o PATCH /api/users/:id.
  router.post('/api/users/:userId/avatar', async (req, res) => {
    try {
      if (!isAllowedOrigin(req)) {
        throw new HttpError(403, 'Origem não permitida.');
      }
      const { userId } = req.params;
      if (!UUID.test(userId)) throw new HttpError(400, 'Usuário inválido.');

      const [image, ...others] = await readImages(await readForm(req));
      if (!image || others.length > 0) {
        throw new HttpError(400, 'Envie só uma imagem.');
      }
      if (image.length > MAX_AVATAR_BYTES) {
        throw new HttpError(413, 'A foto de perfil é grande demais.');
      }
      if (!isR2Configured) {
        throw new HttpError(503, 'O envio de imagens ainda não foi configurado.');
      }
      if (!(await db.table('users').findOne({ user_id: userId }))) {
        throw new HttpError(404, 'Usuário não encontrado.');
      }

      const key = `avatars/${userId}/${randomUUID()}.jpg`;
      await putJpeg(key, image);
      res.status(201).json({ avatar_url: publicImageUrl(key) });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get('/api/artworks/:artId/ratings/:userId', async (req, res) => {
    try {
      const { artId, userId } = req.params;
      if (!UUID.test(artId) || !UUID.test(userId)) {
        throw new HttpError(400, 'Dados inválidos.');
      }
      const saved = await db
        .table('artwork_ratings')
        .findOne({ artwork_id: artId, user_id: userId });
      res.json({ rating: Number(saved?.rating ?? 0) });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.put('/api/artworks/:artId/ratings/:userId', async (req, res) => {
    try {
      if (!isAllowedOrigin(req)) {
        throw new HttpError(403, 'Origem não permitida.');
      }
      const { artId, userId } = req.params;
      const rating: unknown = req.body?.rating;
      if (
        !UUID.test(artId) ||
        !UUID.test(userId) ||
        typeof rating !== 'number' ||
        ![1, 2, 3, 4, 5].includes(rating)
      ) {
        throw new HttpError(400, 'Dados inválidos.');
      }

      const artworks = db.table('artworks');
      const ratings = db.table('artwork_ratings');
      // No Astra, atualizar uma linha que não existe criaria uma obra vazia.
      if (!(await artworks.findOne({ art_id: artId }))) {
        throw new HttpError(404, 'Obra não encontrada.');
      }
      if (!(await db.table('users').findOne({ user_id: userId }))) {
        throw new HttpError(404, 'Usuário não encontrado.');
      }

      // A chave é (obra, usuário): avaliar de novo substitui a nota anterior.
      await ratings.insertOne({
        artwork_id: artId,
        user_id: userId,
        rating,
        updated_at: new Date().toISOString(),
      });

      const all = await ratings.find({ artwork_id: artId }).toArray();
      const total = all.reduce((sum, row) => sum + Number(row.rating), 0);
      const average = Math.round((total / all.length) * 100) / 100;
      await artworks.updateOne(
        { art_id: artId },
        { $set: { rating_avg: average, rating_count: all.length } }
      );

      res.json({ rating, rating_avg: average, rating_count: all.length });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get('/api/users/:userId/favorites', async (req, res) => {
    try {
      const { userId } = req.params;
      if (!UUID.test(userId)) throw new HttpError(400, 'Usuário inválido.');

      const links = await db
        .table('user_favorites')
        .find({ user_id: userId })
        .toArray();
      links.sort(
        (a, b) =>
          new Date(String(b.favorited_at)).getTime() -
          new Date(String(a.favorited_at)).getTime()
      );

      const favorites = await Promise.all(
        links.map(async (link) => {
          const row = await db
            .table('artworks')
            .findOne({ art_id: String(link.art_id) });
          if (!row) return null;
          const artist = await db
            .table('users')
            .findOne({ user_id: String(row.artist_id) });
          return {
            ...serializeArtwork(row),
            artist_name: String(artist?.name ?? ''),
          };
        })
      );
      res.json(favorites.filter(Boolean));
    } catch (error) {
      sendError(res, error);
    }
  });

  router.get('/api/users/:userId/favorites/:artId', async (req, res) => {
    try {
      const { userId, artId } = req.params;
      if (!UUID.test(userId) || !UUID.test(artId)) {
        throw new HttpError(400, 'Dados inválidos.');
      }
      const link = await db
        .table('user_favorites')
        .findOne({ user_id: userId, art_id: artId });
      res.json({ favorited: Boolean(link) });
    } catch (error) {
      sendError(res, error);
    }
  });

  router.put('/api/users/:userId/favorites/:artId', async (req, res) => {
    try {
      if (!isAllowedOrigin(req)) {
        throw new HttpError(403, 'Origem não permitida.');
      }
      const { userId, artId } = req.params;
      const favorited: unknown = req.body?.favorited;
      if (
        !UUID.test(userId) ||
        !UUID.test(artId) ||
        typeof favorited !== 'boolean'
      ) {
        throw new HttpError(400, 'Dados inválidos.');
      }

      const user = await db.table('users').findOne({ user_id: userId });
      if (!user || Number(user.account_type) !== COMMON_TYPE) {
        throw new HttpError(403, 'Só contas comuns podem favoritar.');
      }

      const favorites = db.table('user_favorites');
      if (favorited) {
        if (!(await db.table('artworks').findOne({ art_id: artId }))) {
          throw new HttpError(404, 'Obra não encontrada.');
        }
        await favorites.insertOne({
          user_id: userId,
          art_id: artId,
          favorited_at: new Date().toISOString(),
        });
      } else {
        await favorites.deleteOne({ user_id: userId, art_id: artId });
      }
      res.json({ favorited });
    } catch (error) {
      sendError(res, error);
    }
  });

  return router;
}
