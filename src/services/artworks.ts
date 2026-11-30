import type { ArtworkCardItem } from '../components/ArtworkCard';
import { CLASSIC_IMAGES, DEMO_ARTWORKS } from '../data/demo-artworks';
import { readDemoState, writeDemoState } from './demo-state';
import { supabase } from './supabase';

export type ReportReason =
  | 'wrong_category'
  | 'inappropriate'
  | 'ai_generated'
  | 'other';

export interface ArtistSummary {
  id: string;
  name: string;
  bio: string;
  followers_count: number;
}

export interface DiscoverArtwork extends ArtworkCardItem {
  categories: string[];
}

interface ArtworkRow {
  id: string;
  title: string;
  description: string;
  rating_count: number;
  rating_sum: number;
  owner: { id: string; name: string };
  artwork_categories: { categories: { name: string } }[];
  artwork_images: { position: number; path: string; thumb_path: string }[];
}

const ARTWORK_COLUMNS =
  'id, title, description, rating_count, rating_sum, ' +
  'owner:profiles!artworks_owner_id_fkey(id, name), ' +
  'artwork_categories(categories(name)), ' +
  'artwork_images(position, path, thumb_path)';

const ARTIST_COLUMNS = 'id, name, bio, followers_count';
const UNIQUE_VIOLATION = '23505';

// Cor de fundo estável por obra, para quando não há imagem.
const CARD_COLORS: readonly string[] = [
  '#264653',
  '#2A9D8F',
  '#E76F51',
  '#3A5A9B',
  '#6D597A',
  '#B56576',
  '#457B9D',
  '#588157',
  '#BC6C25',
  '#4A4E69'
];

function toCard(row: ArtworkRow): DiscoverArtwork {
  const hash = [...row.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const images = [...row.artwork_images].sort((a, b) => a.position - b.position);
  const toUrl = (path: string): string => `/img/${path}`;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    colorHex: CARD_COLORS[hash % CARD_COLORS.length],
    imageUrl: images[0]
      ? toUrl(images[0].thumb_path)
      : CLASSIC_IMAGES[row.id],
    fullImageUrls: images.map((image) => toUrl(image.path)),
    rating: row.rating_count > 0 ? row.rating_sum / row.rating_count : undefined,
    ownerId: row.owner.id,
    ownerName: row.owner.name,
    categories: row.artwork_categories.map((item) => item.categories.name)
  };
}

// Obras de demonstração que ainda não existem no banco.
let demoArtworks: readonly DiscoverArtwork[] = [];

export const isDemoArtwork = (artworkId: string): boolean =>
  demoArtworks.some((artwork) => artwork.id === artworkId);

async function refreshDemoArtworks(): Promise<void> {
  const { data, error } = await supabase
    .from('artworks')
    .select('id')
    .in(
      'id',
      DEMO_ARTWORKS.map((artwork) => artwork.id)
    );
  if (error) throw error;
  const savedIds = new Set(data.map((row) => row.id as string));
  demoArtworks = DEMO_ARTWORKS.filter((artwork) => !savedIds.has(artwork.id));
}

export async function fetchPublishedArtworks(): Promise<DiscoverArtwork[]> {
  await refreshDemoArtworks();
  const { data, error } = await supabase
    .from('artworks')
    .select(ARTWORK_COLUMNS)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(100);
  if (error) throw error;

  return [...(data as unknown as ArtworkRow[]).map(toCard), ...demoArtworks];
}

export async function fetchArtistArtworks(
  artistId: string
): Promise<DiscoverArtwork[]> {
  await refreshDemoArtworks();

  const { data, error } = await supabase
    .from('artworks')
    .select(ARTWORK_COLUMNS)
    .eq('owner_id', artistId)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return [
    ...(data as unknown as ArtworkRow[]).map(toCard),
    ...demoArtworks.filter((artwork) => artwork.ownerId === artistId)
  ];
}

export async function fetchUserFavorites(
  userId: string
): Promise<ArtworkCardItem[]> {
  await refreshDemoArtworks();
  const { favorites } = readDemoState(userId);
  const demoFavorites = demoArtworks.filter((artwork) =>
    favorites.includes(artwork.id)
  );

  const { data, error } = await supabase
    .from('favorites')
    .select(`artworks(${ARTWORK_COLUMNS})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;

  // artworks é null quando a obra foi removida ou está oculta para este usuário.
  const rows = data as unknown as { artworks: ArtworkRow | null }[];
  const savedFavorites = rows.flatMap(({ artworks }) =>
    artworks ? [toCard(artworks)] : []
  );
  return [...savedFavorites, ...demoFavorites];
}

export async function searchArtists(query: string): Promise<ArtistSummary[]> {
  // Descarta os curingas de busca: a API não respeita o escape deles.
  const literal = query.replace(/[\\%_*]/g, '').trim();
  if (!literal) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select(ARTIST_COLUMNS)
    .neq('kind', 'common')
    .ilike('name', `%${literal}%`)
    .order('name')
    .limit(20);
  if (error) throw error;
  return data as unknown as ArtistSummary[];
}

export async function fetchArtist(artistId: string): Promise<ArtistSummary> {
  const { data, error } = await supabase
    .from('profiles')
    .select(ARTIST_COLUMNS)
    .eq('id', artistId)
    .single();
  if (error) throw error;
  return data as unknown as ArtistSummary;
}

export async function fetchMyArtworkState(
  userId: string,
  artworkId: string
): Promise<{ stars: number; isFavorited: boolean }> {
  if (isDemoArtwork(artworkId)) {
    const state = readDemoState(userId);
    return {
      stars: state.stars[artworkId] ?? 0,
      isFavorited: state.favorites.includes(artworkId)
    };
  }

  const [rating, favorite] = await Promise.all([
    supabase
      .from('ratings')
      .select('stars')
      .eq('user_id', userId)
      .eq('artwork_id', artworkId)
      .maybeSingle(),
    supabase
      .from('favorites')
      .select('artwork_id')
      .eq('user_id', userId)
      .eq('artwork_id', artworkId)
      .maybeSingle()
  ]);
  if (rating.error) throw rating.error;
  if (favorite.error) throw favorite.error;
  return {
    stars: (rating.data?.stars as number | undefined) ?? 0,
    isFavorited: favorite.data !== null
  };
}

// Sem upsert: o banco só permite alterar a coluna stars de uma nota existente.
export async function rateArtwork(
  userId: string,
  artworkId: string,
  stars: number
): Promise<void> {
  if (isDemoArtwork(artworkId)) {
    const state = readDemoState(userId);
    writeDemoState(userId, {
      ...state,
      stars: { ...state.stars, [artworkId]: stars }
    });
    return;
  }

  const updated = await supabase
    .from('ratings')
    .update({ stars })
    .eq('user_id', userId)
    .eq('artwork_id', artworkId)
    .select('stars');
  if (updated.error) throw updated.error;
  if (updated.data.length > 0) return;

  const { error } = await supabase
    .from('ratings')
    .insert({ user_id: userId, artwork_id: artworkId, stars });
  if (error) throw error;
}

export async function setFavorite(
  userId: string,
  artworkId: string,
  isFavorited: boolean
): Promise<void> {
  if (isDemoArtwork(artworkId)) {
    const state = readDemoState(userId);
    const others = state.favorites.filter((id) => id !== artworkId);
    writeDemoState(userId, {
      ...state,
      favorites: isFavorited ? [...others, artworkId] : others
    });
    return;
  }

  const { error } = isFavorited
    ? await supabase
        .from('favorites')
        .insert({ user_id: userId, artwork_id: artworkId })
    : await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('artwork_id', artworkId);
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

export async function reportArtwork(
  userId: string,
  artworkId: string,
  reason: ReportReason
): Promise<void> {
  if (isDemoArtwork(artworkId)) {
    throw new Error('Obras de demonstração não recebem denúncia.');
  }

  const { error } = await supabase
    .from('reports')
    .insert({ reporter_id: userId, artwork_id: artworkId, reason });
  // Denúncia repetida conta como já enviada.
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

export async function fetchIsFollowing(
  userId: string,
  artistId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('follows')
    .select('followed_id')
    .eq('follower_id', userId)
    .eq('followed_id', artistId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function setFollow(
  userId: string,
  artistId: string,
  isFollowing: boolean
): Promise<void> {
  const { error } = isFollowing
    ? await supabase
        .from('follows')
        .insert({ follower_id: userId, followed_id: artistId })
    : await supabase
        .from('follows')
        .delete()
        .eq('follower_id', userId)
        .eq('followed_id', artistId);
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}
