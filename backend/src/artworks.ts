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

const MAX_FILES = 15;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_FILES * MAX_IMAGE_BYTES + 1024 * 1024;
const MAX_SIDE = 2000;
const MAX_TITLE = 35;
const MAX_DESCRIPTION = 400;
const MAX_CATEGORIES = 5;
const MAX_LABEL = 40;
const ARTIST_TYPE = 2;

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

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

function serializeArtwork(row: Record<string, unknown>) {
  const createdAt = new Date(String(row.created_at));
  return {
    art_id: String(row.art_id),
    artist_id: String(row.artist_id),
    title: String(row.title ?? ''),
    images: Array.from((row.url_images ?? []) as Iterable<string>).map(
      publicImageUrl
    ),
    is_sensitive: Boolean(row.is_sensitive),
    rating_avg: Number(row.rating_avg ?? 0),
    created_at: Number.isNaN(createdAt.getTime())
      ? ''
      : createdAt.toISOString(),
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
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
      );
    } catch (error) {
      sendError(res, error);
    }
  });

  router.post('/api/artists/:artistId/artworks', async (req, res) => {
    try {
      // Sem login no backend, ao menos impede que outros sites publiquem pelo navegador.
      const { origin } = req.headers;
      if (origin && !LOCAL_ORIGIN.test(origin)) {
        throw new HttpError(403, 'Origem não permitida.');
      }
      const { artistId } = req.params;
      if (!UUID.test(artistId)) throw new HttpError(400, 'Artista inválido.');

      const form = await readForm(req);
      const title = readText(form, 'title');
      const description = readText(form, 'description');
      const tag = readText(form, 'tag');
      const categories = [
        ...new Set(form.getAll('categories').map((item) => String(item).trim())),
      ].filter(Boolean);

      if (!title || title.length > MAX_TITLE) {
        throw new HttpError(400, 'Título inválido.');
      }
      if (
        description.length > MAX_DESCRIPTION ||
        tag.length > MAX_LABEL ||
        categories.length > MAX_CATEGORIES ||
        categories.some((item) => item.length > MAX_LABEL)
      ) {
        throw new HttpError(400, 'Dados da obra inválidos.');
      }
      const images = await readImages(form);

      if (!isR2Configured) {
        throw new HttpError(503, 'O envio de imagens ainda não foi configurado.');
      }

      const artist = await db.table('users').findOne({ user_id: artistId });
      if (!artist || Number(artist.account_type) !== ARTIST_TYPE) {
        throw new HttpError(403, 'Só artistas podem publicar.');
      }

      const artworks = db.table('artworks');
      // A coluna tag está no esquema combinado, mas pode ainda não existir no Astra.
      const hasTagColumn = 'tag' in (await artworks.definition()).columns;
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
        ...(tag && hasTagColumn ? { tag } : {}),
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

      if (tag && !hasTagColumn) {
        console.warn(`Obra ${artId}: tag não salva, falta a coluna no Astra.`);
      }
      res.status(201).json(serializeArtwork(row));
    } catch (error) {
      sendError(res, error);
    }
  });

  return router;
}
