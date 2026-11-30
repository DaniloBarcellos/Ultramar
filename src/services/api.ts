import type { ArtworkCardItem } from '../components/ArtworkCard';
import { supabase } from './supabase';

export interface DbUserAccount {
  user_id: string;
  account_type: 1 | 2;
  name: string;
  bio: string;
  followers_count: number;
  theme: 'dark' | 'light';
  hide_sensitive: boolean;
  achievements: string[];
}

interface ProfileRow {
  id: string;
  kind: 'common' | 'artist';
  name: string;
  bio: string;
  followers_count: number;
  user_medals: { medal_id: string }[];
  user_settings: { theme: 'dark' | 'light'; hide_sensitive: boolean };
}

interface FavoriteRow {
  // null quando a obra foi removida ou está oculta para este usuário.
  artworks: {
    id: string;
    title: string;
    rating_count: number;
    rating_sum: number;
  } | null;
}

export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin }
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  // 'local' encerra só este aparelho.
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function fetchUserAccount(userId: string): Promise<DbUserAccount> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, kind, name, bio, followers_count, user_medals(medal_id), user_settings(theme, hide_sensitive)'
    )
    .eq('id', userId)
    .single();
  if (error) throw error;

  const row = data as unknown as ProfileRow;
  return {
    user_id: row.id,
    account_type: row.kind === 'artist' ? 2 : 1,
    name: row.name,
    bio: row.bio,
    followers_count: row.followers_count,
    theme: row.user_settings.theme,
    hide_sensitive: row.user_settings.hide_sensitive,
    achievements: row.user_medals.map((medal) => medal.medal_id)
  };
}

// O .select().single() faz a chamada falhar se nenhuma linha for alterada.
export async function updateUserProfile(
  userId: string,
  changes: { name?: string; bio?: string }
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update(changes)
    .eq('id', userId)
    .select('id')
    .single();
  if (error) throw error;
}

export async function updateUserSettings(
  userId: string,
  changes: { theme?: 'dark' | 'light'; hide_sensitive?: boolean }
): Promise<void> {
  const { error } = await supabase
    .from('user_settings')
    .update(changes)
    .eq('user_id', userId)
    .select('user_id')
    .single();
  if (error) throw error;
}

export async function becomeArtist(): Promise<void> {
  const { error } = await supabase.rpc('become_artist');
  if (error) throw error;
}

export async function fetchUserFavorites(
  userId: string
): Promise<ArtworkCardItem[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select('artworks(id, title, rating_count, rating_sum)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data as unknown as FavoriteRow[]).flatMap(({ artworks: art }) =>
    art
      ? [
          {
            id: art.id,
            title: art.title,
            colorHex: '#2A2D34',
            rating:
              art.rating_count > 0 ? art.rating_sum / art.rating_count : undefined
          }
        ]
      : []
  );
}
