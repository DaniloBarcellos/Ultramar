import { toJpeg } from './image';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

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

export interface FollowStatusResponse {
  isFollowing: boolean;
  followersCount: number;
}

export interface FollowedArtistFeedSection {
  artist: DbUserAccount;
  artworks: {
    id: string;
    title?: string;
    colorHex: string;
    rating?: number;
    imageUrl?: string;
    isBlurred?: boolean;
    details?: {
      images: string[];
      subtitle: string;
      description: string;
      artistId: string;
      artistName: string;
    };
  }[];
}

export interface UpdateUserPayload {
  name?: string;
  bio?: string;
  avatar_url?: string;
  theme?: 'dark' | 'light';
  blur_content?: boolean;
}

export async function fetchAllUsers(): Promise<DbUserAccount[]> {
  const response = await fetch(`${API_BASE_URL}/api/users`);
  if (!response.ok) {
    throw new Error('Falha ao carregar usuários.');
  }
  return response.json();
}

export async function fetchUser(userId: string): Promise<DbUserAccount> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}`);
  if (!response.ok) {
    throw new Error('Falha ao carregar o perfil.');
  }
  return response.json();
}

export async function fetchFollowStatus(
  followerId: string,
  targetId: string
): Promise<FollowStatusResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/users/${followerId}/follow-status/${targetId}`
  );
  if (!response.ok) {
    throw new Error('Erro ao consultar status de seguidor.');
  }
  return response.json();
}

export async function toggleFollowUser(
  followerId: string,
  targetId: string
): Promise<FollowStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/users/${followerId}/follow`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetId }),
  });
  if (!response.ok) {
    throw new Error('Erro ao atualizar seguidor.');
  }
  return response.json();
}

export async function fetchFollowingFeed(
  userId: string
): Promise<FollowedArtistFeedSection[]> {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}/feed`);
  if (!response.ok) {
    throw new Error('Erro ao carregar feed.');
  }
  return response.json();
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

const AVATAR_SIDE = 512;

// Links blob: só existem no navegador de quem escolheu a foto.
async function uploadAvatar(userId: string, blobUrl: string): Promise<string> {
  const photo = await (await fetch(blobUrl)).blob();
  const form = new FormData();
  form.append(
    'images',
    await toJpeg(photo, AVATAR_SIDE, 'Não foi possível ler a foto.'),
    'avatar.jpg'
  );

  const response = await fetch(`${API_BASE_URL}/api/users/${userId}/avatar`, {
    method: 'POST',
    body: form,
  });
  if (!response.ok) {
    throw new Error('Não foi possível enviar a foto de perfil.');
  }
  const { avatar_url } = (await response.json()) as { avatar_url: string };
  return avatar_url;
}

export async function updateUserProfile(
  userId: string,
  payload: UpdateUserPayload
): Promise<DbUserAccount> {
  if (payload.avatar_url?.startsWith('blob:')) {
    payload = {
      ...payload,
      avatar_url: await uploadAvatar(userId, payload.avatar_url),
    };
  }

  const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error('Não foi possível salvar as alterações no banco.');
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

export interface ApiPost24Comment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  likes: number;
  dislikes: number;
  userReaction: 'like' | 'dislike' | null;
}

export interface ApiPost24Data {
  postId: string;
  artistId: string;
  title: string;
  body: string;
  createdAtLabel: string;
  expiresAt: string;
  likes: number;
  dislikes: number;
  userReaction: 'like' | 'dislike' | null;
  comments: ApiPost24Comment[];
}

export async function fetchArtistPost24(
  artistId: string,
  viewerId?: string
): Promise<ApiPost24Data | null> {
  const query = viewerId ? `?viewerId=${encodeURIComponent(viewerId)}` : '';
  const response = await fetch(
    `${API_BASE_URL}/api/artists/${artistId}/post-24h${query}`
  );
  if (!response.ok) {
    throw new Error('Erro ao carregar Post 24h.');
  }
  return response.json();
}

export async function createArtistPost24(
  artistId: string,
  title: string,
  body: string
): Promise<ApiPost24Data> {
  const response = await fetch(
    `${API_BASE_URL}/api/artists/${artistId}/post-24h`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body }),
    }
  );
  if (!response.ok) {
    throw new Error('Não foi possível publicar o Post 24h.');
  }
  return response.json();
}

export async function reactToPost24(
  postId: string,
  artistId: string,
  userId: string,
  reaction: 'like' | 'dislike'
): Promise<ApiPost24Data> {
  const response = await fetch(
    `${API_BASE_URL}/api/posts-24h/${postId}/reaction`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artistId, userId, reaction }),
    }
  );
  if (!response.ok) {
    throw new Error('Erro ao registrar reação no post.');
  }
  return response.json();
}

export async function commentOnPost24(
  postId: string,
  artistId: string,
  authorId: string,
  authorName: string,
  text: string
): Promise<ApiPost24Data> {
  const response = await fetch(
    `${API_BASE_URL}/api/posts-24h/${postId}/comments`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artistId, authorId, authorName, text }),
    }
  );
  if (!response.ok) {
    throw new Error('Erro ao enviar comentário.');
  }
  return response.json();
}

export async function reactToPost24Comment(
  postId: string,
  commentId: string,
  artistId: string,
  userId: string,
  reaction: 'like' | 'dislike'
): Promise<ApiPost24Data> {
  const response = await fetch(
    `${API_BASE_URL}/api/posts-24h/${postId}/comments/${commentId}/reaction`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artistId, userId, reaction }),
    }
  );
  if (!response.ok) {
    throw new Error('Erro ao registrar reação no comentário.');
  }
  return response.json();
}