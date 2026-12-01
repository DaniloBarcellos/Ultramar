import { db } from './db';

const INITIAL_ACCOUNTS = [
  // ==========================================
  // 2 CONTAS COMUNS (account_type: 1) - Acessíveis no Login
  // ==========================================
  {
    user_id: '11111111-1111-4111-8111-111111111101',
    account_type: 1,
    name: 'Lucas Mendes',
    avatar_url: '',
    theme: 'dark',
    blur_content: true,
    subscription_status: true,
    achievements: ['Explorador'],
    stats_summary: {},
    is_monetizable: false,
    created_at: new Date().toISOString()
  },
  {
    user_id: '11111111-1111-4111-8111-111111111102',
    account_type: 1,
    name: 'Mariana Costa',
    avatar_url: '',
    theme: 'light',
    blur_content: false,
    subscription_status: true,
    achievements: ['Aventureira', 'Abraçando uma árvore'],
    stats_summary: {},
    is_monetizable: false,
    created_at: new Date().toISOString()
  },

  // ==========================================
  // 2 CONTAS DE ARTISTA (account_type: 2) - Acessíveis no Login
  // ==========================================
  {
    user_id: '22222222-2222-4222-8222-222222222201',
    account_type: 2,
    name: 'Clara Vasconcelos',
    avatar_url: '',
    theme: 'dark',
    blur_content: true,
    subscription_status: true,
    achievements: ['Criadora em alta'],
    stats_summary: { followers: 1420, profile_views: 18500 },
    is_monetizable: true,
    created_at: new Date().toISOString()
  },
  {
    user_id: '22222222-2222-4222-8222-222222222202',
    account_type: 2,
    name: 'Rafael Monteiro',
    avatar_url: '',
    theme: 'dark',
    blur_content: false,
    subscription_status: true,
    achievements: ['Criador em alta', 'Se diverte com as charges'],
    stats_summary: { followers: 3890, profile_views: 54200 },
    is_monetizable: true,
    created_at: new Date().toISOString()
  },

  // ==========================================
  // 5 CONTAS DOMÍNIO PÚBLICO (account_type: 3) - Apenas no Banco
  // ==========================================
  {
    user_id: '33333333-3333-4333-8333-333333333301',
    account_type: 3,
    name: 'Tarsila do Amaral',
    avatar_url: '',
    theme: 'dark',
    blur_content: false,
    subscription_status: false,
    achievements: ['domínio público', 'brasileira'],
    stats_summary: { followers: 12400, profile_views: 210000 },
    is_monetizable: false,
    created_at: new Date().toISOString()
  },
  {
    user_id: '33333333-3333-4333-8333-333333333302',
    account_type: 3,
    name: 'Ivan Aivazovsky',
    avatar_url: '',
    theme: 'dark',
    blur_content: false,
    subscription_status: false,
    achievements: ['domínio público', 'russo'],
    stats_summary: { followers: 9800, profile_views: 165000 },
    is_monetizable: false,
    created_at: new Date().toISOString()
  },
  {
    user_id: '33333333-3333-4333-8333-333333333303',
    account_type: 3,
    name: 'Briton Riviere',
    avatar_url: '',
    theme: 'dark',
    blur_content: false,
    subscription_status: false,
    achievements: ['domínio público', 'britânico'],
    stats_summary: { followers: 15100, profile_views: 290000 },
    is_monetizable: false,
    created_at: new Date().toISOString()
  },
  {
    user_id: '33333333-3333-4333-8333-333333333304',
    account_type: 3,
    name: 'Peter Paul Rubens',
    avatar_url: '',
    theme: 'dark',
    blur_content: false,
    subscription_status: false,
    achievements: ['public_domain_archive', 'romano'],
    stats_summary: { followers: 7300, profile_views: 98000 },
    is_monetizable: false,
    created_at: new Date().toISOString()
  },
  {
    user_id: '33333333-3333-4333-8333-333333333305',
    account_type: 3,
    name: 'Caravaggio',
    avatar_url: '',
    theme: 'dark',
    blur_content: false,
    subscription_status: false,
    achievements: ['public_domain_archive', 'milan'],
    stats_summary: { followers: 11200, profile_views: 184000 },
    is_monetizable: false,
    created_at: new Date().toISOString()
  }
];

async function seedAccounts() {
  const usersTable = db.table('users');

  for (const account of INITIAL_ACCOUNTS) {
    await usersTable.insertOne(account);
    console.log(`Conta gravada: [Tipo ${account.account_type}] ${account.name}`);
  }

  console.log('Concluído: 9 contas inseridas no Astra DB.');
}

seedAccounts().catch((err) => {
  console.error('Erro ao inserir contas:', err);
  process.exit(1);
});