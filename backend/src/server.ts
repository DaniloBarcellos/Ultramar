import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { db } from './db';

const app = express();
app.set('json replacer', (_key: string, value: unknown) =>
  typeof value === 'bigint' ? Number(value) : value
);
app.use(cors());
app.use(express.json());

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

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`API rodando em http://localhost:${port}`);
});