import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { db } from './db';
import { randomUUID } from 'node:crypto';
import { DataAPIClient } from '@datastax/astra-db-ts';
import { createArtworksRouter } from './artworks';

const app = express();
app.set('json replacer', (_key: string, value: unknown) =>
  typeof value === 'bigint' ? Number(value) : value
);
app.use(cors());
app.use(express.json());

const token = process.env.ASTRA_DB_APPLICATION_TOKEN;
const endpoint = process.env.ASTRA_DB_API_ENDPOINT;

if (!token || !endpoint) {
  console.error('ERRO: ASTRA_DB_APPLICATION_TOKEN ou ASTRA_DB_API_ENDPOINT não encontrados no .env');
}

const client = new DataAPIClient(token);
const db = client.db(endpoint!);

app.use(createArtworksRouter(db));

app.get('/api/health', async (_req, res) => {
  try {
    const tables = await db.listTables();
    res.json({ status: 'ok', tables });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const usersTable = db.table('users');
    const user = await usersTable.findOne({ user_id: req.params.id });

    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }
    res.json(serializeUser(user));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/artists', async (_req, res) => {
  try {
    const usersTable = db.table('users');
    const allUsers = await usersTable.find({}).toArray();

    const artists = allUsers
      .map(serializeUser)
      .filter((user: any) => user && (user.account_type === 2 || user.account_type === 3))
      .sort((a: any, b: any) => a.name.localeCompare(b.name));

    res.json(artists);
  } catch (error: any) {
    console.error('Erro ao buscar artistas:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/accounts/login-options', async (_req, res) => {
  try {
    const usersTable = db.table('users');
    const allUsers = await usersTable.find({}).toArray();

    const selectableAccounts = allUsers
      .map(serializeUser)
      .filter((user: any) => user.account_type === 1 || user.account_type === 2)
      .sort((a: any, b: any) => a.account_type - b.account_type);

    res.json(selectableAccounts);
  } catch (error: any) {
    console.error('Erro ao buscar contas:', error);
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/users/:id', async (req, res) => {
  try {
    const usersTable = db.table('users');
    const updates: Record<string, any> = {};

    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      updates.name = req.body.name.trim().slice(0, 30);
    }
    if (typeof req.body.bio === 'string') {
      updates.bio = req.body.bio.trim().slice(0, 100);
    }
    if (typeof req.body.avatar_url === 'string') {
      updates.avatar_url = req.body.avatar_url;
    }
    if (req.body.theme === 'dark' || req.body.theme === 'light') {
      updates.theme = req.body.theme;
    }
    if (typeof req.body.blur_content === 'boolean') {
      updates.blur_content = req.body.blur_content;
    }

    if (Object.keys(updates).length > 0) {
      await usersTable.updateOne(
        { user_id: req.params.id },
        { $set: updates }
      );
    }

    const updatedUser = await usersTable.findOne({ user_id: req.params.id });
    res.json(serializeUser(updatedUser));
  } catch (error: any) {
    console.error('Erro ao atualizar perfil:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/:id/favorites', async (req, res) => {
  try {
    const favoritesTable = db.table('user_favorites');
    const artworksTable = db.table('artworks');

    const favLinks = await favoritesTable
      .find({ user_id: req.params.id })
      .toArray();

    if (favLinks.length === 0) {
      return res.json([]);
    }

    const artIds = favLinks.map((item: any) => item.art_id);
    const artworks = await artworksTable
      .find({ art_id: { $in: artIds } })
      .toArray();

    res.json(artworks);
  } catch (error: any) {
    console.error('Erro ao buscar favoritos:', error);
    res.status(500).json({ error: error.message });
  }
});

function serializeUser(user: any) {
  if (!user) return null;

  const rawStats =
    user.stats_summary instanceof Map
      ? Object.fromEntries(user.stats_summary)
      : (user.stats_summary ?? {});

  const cleanStats: Record<string, number> = {};
  for (const [key, val] of Object.entries(rawStats)) {
    cleanStats[key] = typeof val === 'bigint' ? Number(val) : Number(val ?? 0);
  }

  return {
    ...user,
    user_id: String(user.user_id ?? ''),
    account_type: Number(user.account_type),
    achievements: Array.isArray(user.achievements)
      ? user.achievements
      : user.achievements instanceof Set
        ? Array.from(user.achievements)
        : [],
    stats_summary: cleanStats,
  };
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (value instanceof Set) return Array.from(value).map(String);
  return [];
}

function formatDatePtBr(dateValue: unknown): string {
  const date = dateValue ? new Date(String(dateValue)) : new Date();
  return date.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

async function buildPost24Response(artistId: string, viewerId?: string) {
  const postsTable = db.table('artist_posts_24h');
  const commentsTable = db.table('post_24h_comments');

  const post = await postsTable.findOne({ artist_id: artistId });
  if (!post) return null;

  // Se já passaram 24h desde a publicação, remove e libera para um novo post
  if (post.expires_at && new Date(String(post.expires_at)).getTime() <= Date.now()) {
    await postsTable.deleteOne({ artist_id: artistId });
    return null;
  }

  const postId = String(post.post_id);
  const postLikes = toStringArray(post.liked_by);
  const postDislikes = toStringArray(post.disliked_by);

  const rawComments = await commentsTable.find({ post_id: postId }).toArray();
  const comments = rawComments
    .map((c: any) => {
      const cLikes = toStringArray(c.liked_by);
      const cDislikes = toStringArray(c.disliked_by);
      return {
        id: String(c.comment_id),
        authorId: String(c.author_id ?? ''),
        authorName: String(c.author_name ?? 'Usuário'),
        text: String(c.text ?? ''),
        createdAt: c.created_at ? new Date(String(c.created_at)).getTime() : 0,
        likes: cLikes.length,
        dislikes: cDislikes.length,
        userReaction:
          viewerId && cLikes.includes(viewerId)
            ? ('like' as const)
            : viewerId && cDislikes.includes(viewerId)
              ? ('dislike' as const)
              : null,
      };
    })
    .sort((a, b) => b.createdAt - a.createdAt);

  return {
    postId,
    artistId: String(post.artist_id),
    title: String(post.title),
    body: String(post.body),
    createdAtLabel: formatDatePtBr(post.created_at),
    expiresAt: String(post.expires_at),
    likes: postLikes.length,
    dislikes: postDislikes.length,
    userReaction:
      viewerId && postLikes.includes(viewerId)
        ? ('like' as const)
        : viewerId && postDislikes.includes(viewerId)
          ? ('dislike' as const)
          : null,
    comments,
  };
}

// 1. Buscar Post 24h ativo de um artista
app.get('/api/artists/:artistId/post-24h', async (req, res) => {
  try {
    const viewerId =
      typeof req.query.viewerId === 'string' ? req.query.viewerId : undefined;
    const data = await buildPost24Response(req.params.artistId, viewerId);
    res.json(data);
  } catch (error: any) {
    console.error('Erro ao buscar Post 24h:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Criar Post 24h (duração de 24 horas)
app.post('/api/artists/:artistId/post-24h', async (req, res) => {
  try {
    const { artistId } = req.params;
    const title = String(req.body.title ?? '').trim().slice(0, 25);
    const body = String(req.body.body ?? '').trim().slice(0, 400);

    if (!title || !body) {
      return res.status(400).json({ error: 'Título e texto são obrigatórios.' });
    }

    const existing = await buildPost24Response(artistId, artistId);
    if (existing) {
      return res.status(409).json({ error: 'Já existe um Post 24h ativo.' });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    await db.table('artist_posts_24h').insertOne({
      artist_id: artistId,
      post_id: randomUUID(),
      title,
      body,
      created_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      liked_by: [],
      disliked_by: [],
    });

    const created = await buildPost24Response(artistId, artistId);
    res.status(201).json(created);
  } catch (error: any) {
    console.error('Erro ao criar Post 24h:', error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Dar like/dislike no Post 24h
app.post('/api/posts-24h/:postId/reaction', async (req, res) => {
  try {
    const { artistId, userId, reaction } = req.body;
    const postsTable = db.table('artist_posts_24h');
    const post = await postsTable.findOne({ artist_id: artistId });

    if (!post) {
      return res.status(404).json({ error: 'Post não encontrado.' });
    }

    const likes = new Set(toStringArray(post.liked_by));
    const dislikes = new Set(toStringArray(post.disliked_by));

    if (reaction === 'like') {
      if (likes.has(userId)) {
        likes.delete(userId);
      } else {
        likes.add(userId);
        dislikes.delete(userId);
      }
    } else if (reaction === 'dislike') {
      if (dislikes.has(userId)) {
        dislikes.delete(userId);
      } else {
        dislikes.add(userId);
        likes.delete(userId);
      }
    }

    await postsTable.updateOne(
      { artist_id: artistId },
      { $set: { liked_by: Array.from(likes), disliked_by: Array.from(dislikes) } }
    );

    const updated = await buildPost24Response(artistId, userId);
    res.json(updated);
  } catch (error: any) {
    console.error('Erro ao reagir ao Post 24h:', error);
    res.status(500).json({ error: error.message });
  }
});

// 4. Comentar no Post 24h
app.post('/api/posts-24h/:postId/comments', async (req, res) => {
  try {
    const { postId } = req.params;
    const { artistId, authorId, authorName, text } = req.body;
    const trimmedText = String(text ?? '').trim();

    if (!trimmedText) {
      return res.status(400).json({ error: 'Comentário vazio.' });
    }

    await db.table('post_24h_comments').insertOne({
      post_id: postId,
      comment_id: `comment-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      author_id: String(authorId),
      author_name: String(authorName || 'Usuário'),
      text: trimmedText,
      created_at: new Date().toISOString(),
      liked_by: [],
      disliked_by: [],
    });

    const updated = await buildPost24Response(artistId, String(authorId));
    res.status(201).json(updated);
  } catch (error: any) {
    console.error('Erro ao comentar no Post 24h:', error);
    res.status(500).json({ error: error.message });
  }
});

// 5. Dar like/dislike em um comentário
app.post('/api/posts-24h/:postId/comments/:commentId/reaction', async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const { artistId, userId, reaction } = req.body;
    const commentsTable = db.table('post_24h_comments');

    const comment = await commentsTable.findOne({
      post_id: postId,
      comment_id: commentId,
    });

    if (!comment) {
      return res.status(404).json({ error: 'Comentário não encontrado.' });
    }

    const likes = new Set(toStringArray(comment.liked_by));
    const dislikes = new Set(toStringArray(comment.disliked_by));

    if (reaction === 'like') {
      if (likes.has(userId)) {
        likes.delete(userId);
      } else {
        likes.add(userId);
        dislikes.delete(userId);
      }
    } else if (reaction === 'dislike') {
      if (dislikes.has(userId)) {
        dislikes.delete(userId);
      } else {
        dislikes.add(userId);
        likes.delete(userId);
      }
    }

    await commentsTable.updateOne(
      { post_id: postId, comment_id: commentId },
      { $set: { liked_by: Array.from(likes), disliked_by: Array.from(dislikes) } }
    );

    const updated = await buildPost24Response(artistId, userId);
    res.json(updated);
  } catch (error: any) {
    console.error('Erro ao reagir ao comentário:', error);
    res.status(500).json({ error: error.message });
  }
});

const port = Number(process.env.PORT) || 3001;
// Sem login, a API só atende este computador.
app.listen(port, '127.0.0.1', () => {
  console.log(`API rodando em http://localhost:${port}`);
});