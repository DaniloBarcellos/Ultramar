import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { db } from './db';

const app = express();
app.use(cors());
app.use(express.json());

// 1. Teste de saúde e listagem das tabelas CQL
app.get('/api/health', async (_req, res) => {
  try {
    const tables = await db.listTables();
    res.json({ status: 'ok', tables });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Inserir um usuário de teste na tabela 'users'
app.post('/api/test/users', async (req, res) => {
  try {
    const usersTable = db.table('users');
    const userId = crypto.randomUUID();
    const accountType = req.body.account_type ?? 2; // 1: comum, 2: artista, 3: dominio_publico

    const newUser = {
      user_id: userId,
      account_type: accountType,
      name: req.body.name || 'Artista Teste',
      avatar_url: req.body.avatar_url || '',
      theme: 'dark',
      blur_content: true,
      subscription_status: accountType !== 3,
      achievements: ['first_login'],
      stats_summary: { followers: 0, profile_views: 0 },
      is_monetizable: accountType === 2,
      created_at: new Date().toISOString()
    };

    await usersTable.insertOne(newUser);
    res.status(201).json(newUser);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Buscar usuário por ID
app.get('/api/users/:id', async (req, res) => {
  try {
    const usersTable = db.table('users');
    const user = await usersTable.findOne({ user_id: req.params.id });

    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Adicione console.error no catch da rota POST existente e crie esta rota GET de teste:
app.get('/api/test/seed-user', async (_req, res) => {
  try {
    const usersTable = db.table('users');
    const newUser = {
      user_id: crypto.randomUUID(),
      account_type: 2,
      name: 'Ana Silva',
      avatar_url: '',
      theme: 'dark',
      blur_content: true,
      subscription_status: true,
      achievements: ['first_login'],
      stats_summary: { followers: 0, profile_views: 0 },
      is_monetizable: true,
      created_at: new Date().toISOString()
    };

    await usersTable.insertOne(newUser);
    res.status(201).json({ inserted: true, user: newUser });
  } catch (error: any) {
    console.error('Erro ao inserir no Astra DB:', error);
    res.status(500).json({ inserted: false, error: error.message, details: error });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`API rodando em http://localhost:${port}`);
});