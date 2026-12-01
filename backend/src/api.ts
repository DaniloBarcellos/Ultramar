export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface DbUserAccount {
  user_id: string;
  account_type: 1 | 2 | 3;
  name: string;
  bio?: string;
  avatar_url: string;
  theme: 'dark' | 'light';
  blur_content: boolean;
  subscription_status: boolean;
  achievements: string[];
  stats_summary: {
    followers?: number;
    profile_views?: number;
  };
  is_monetizable: boolean;
  created_at: string;
}

export interface UpdateUserPayload {
  name?: string;
  bio?: string;
  avatar_url?: string;
  theme?: 'dark' | 'light';
  blur_content?: boolean;
}

export async function fetchLoginAccounts(): Promise<DbUserAccount[]> {
  const response = await fetch(`${API_BASE_URL}/api/accounts/login-options`);
  if (!response.ok) {
    throw new Error('Falha ao carregar contas do banco de dados.');
  }
  return response.json();
}

export async function fetchArtists(): Promise<DbUserAccount[]> {
  const response = await fetch(`${API_BASE_URL}/api/artists`);
  if (!response.ok) {
    throw new Error('Falha ao carregar lista de artistas.');
  }
  return response.json();
}

export async function updateUserProfile(
  userId: string,
  payload: UpdateUserPayload
): Promise<DbUserAccount> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error('Não foi possível salvar as alterações do perfil.');
  }
  return response.json();
}

export async function fetchUserFavorites(userId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}/favorites`);
  if (!response.ok) {
    throw new Error('Não foi possível carregar os favoritos.');
  }
  return response.json();
}