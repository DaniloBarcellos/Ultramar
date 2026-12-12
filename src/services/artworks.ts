import { API_BASE_URL } from './api';
import { toJpeg } from './image';

export interface ApiArtwork {
  art_id: string;
  artist_id: string;
  title: string;
  description: string;
  tag: string | null;
  categories: string[];
  images: string[];
  is_sensitive: boolean;
  rating_avg: number;
  rating_count: number;
  created_at: string;
}

export interface NewArtwork {
  title: string;
  description: string;
  tag: string | null;
  isSensitive: boolean;
  categories: string[];
  files: File[];
}

export interface DiscoverSection {
  id: string;
  title: string;
  artworks: ApiArtwork[];
}

const MAX_SIDE = 2000;

export async function fetchDiscoverSections(): Promise<DiscoverSection[]> {
  const response = await fetch(`${API_BASE_URL}/api/discover`);
  if (!response.ok) {
    throw new Error('Falha ao carregar as seções do Discover.');
  }
  return response.json();
}

export async function fetchCategoryArtworks(
  category: string
): Promise<ApiArtwork[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/discover/categories/${encodeURIComponent(category)}`
  );
  if (!response.ok) {
    throw new Error('Falha ao carregar as obras da categoria.');
  }
  return response.json();
}

export async function fetchTags(): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/api/tags`);
  if (!response.ok) {
    throw new Error('Falha ao carregar as tags.');
  }
  return response.json();
}

export async function fetchAllArtworks(): Promise<ApiArtwork[]> {
  const response = await fetch(`${API_BASE_URL}/api/artworks`);
  if (!response.ok) {
    throw new Error('Falha ao carregar as obras para a busca.');
  }
  return response.json();
}

export async function fetchArtistArtworks(
  artistId: string
): Promise<ApiArtwork[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/artists/${artistId}/artworks`
  );
  if (!response.ok) {
    throw new Error('Falha ao carregar as obras.');
  }
  return response.json();
}

export async function fetchMyRating(
  artId: string,
  userId: string
): Promise<number> {
  const response = await fetch(
    `${API_BASE_URL}/api/artworks/${artId}/ratings/${userId}`
  );
  if (!response.ok) {
    throw new Error('Falha ao carregar a sua nota.');
  }
  const { rating } = (await response.json()) as { rating: number };
  return rating;
}

export async function rateArtwork(
  artId: string,
  userId: string,
  rating: number
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/artworks/${artId}/ratings/${userId}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating })
    }
  );
  if (!response.ok) {
    throw new Error('Não foi possível salvar a nota.');
  }
}

export async function fetchIsFavorited(
  artId: string,
  userId: string
): Promise<boolean> {
  const response = await fetch(
    `${API_BASE_URL}/api/users/${userId}/favorites/${artId}`
  );
  if (!response.ok) {
    throw new Error('Falha ao carregar o favorito.');
  }
  const { favorited } = (await response.json()) as { favorited: boolean };
  return favorited;
}

export async function setArtworkFavorited(
  artId: string,
  userId: string,
  favorited: boolean
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/users/${userId}/favorites/${artId}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorited })
    }
  );
  if (!response.ok) {
    throw new Error(
      response.status === 403
        ? 'Só contas comuns podem favoritar.'
        : 'Não foi possível salvar o favorito.'
    );
  }
}

export async function publishArtwork(
  artistId: string,
  artwork: NewArtwork,
  onStatus: (status: string) => void
): Promise<void> {
  const form = new FormData();
  form.append('title', artwork.title);
  form.append('description', artwork.description);
  form.append('is_sensitive', String(artwork.isSensitive));
  if (artwork.tag) form.append('tag', artwork.tag);
  artwork.categories.forEach((item) => form.append('categories', item));

  for (const [index, file] of artwork.files.entries()) {
    onStatus(`Preparando imagem ${index + 1} de ${artwork.files.length}...`);
    const jpeg = await toJpeg(
      file,
      MAX_SIDE,
      `Não foi possível ler a imagem "${file.name}".`
    );
    form.append('images', jpeg, `${index + 1}.jpg`);
  }

  onStatus('Enviando...');
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/artists/${artistId}/artworks`, {
      method: 'POST',
      body: form
    });
  } catch {
    throw new Error('Sem conexão com o servidor. Tente de novo.');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? 'Não foi possível publicar.');
  }
}