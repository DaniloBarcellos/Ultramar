import type { ArtworkCardItem } from '../components/ArtworkCard';

export interface ProfileMedal {
  id: string;
  label: string;
  borderColorHex: string;
}

export const PROFILE_FAVORITE_CARDS: readonly ArtworkCardItem[] = [
  { id: 'fav-1', colorHex: '#264653', title: 'Favorito 1', rating: 4.9 },
  { id: 'fav-2', colorHex: '#2A9D8F', title: 'Favorito 2', rating: 4.5 },
  { id: 'fav-3', colorHex: '#E76F51', title: 'Favorito 3', rating: 3.9 },
  { id: 'fav-4', colorHex: '#3A5A9B', title: 'Favorito 4', rating: 5 },
  { id: 'fav-5', colorHex: '#6D597A', title: 'Favorito 5', rating: 4.2 },
  { id: 'fav-6', colorHex: '#B56576', title: 'Favorito 6', rating: 2 },
  { id: 'fav-7', colorHex: '#457B9D', title: 'Favorito 7', rating: 4.8 },
  { id: 'fav-8', colorHex: '#588157', title: 'Favorito 8', rating: 4.1 },
  { id: 'fav-9', colorHex: '#BC6C25', title: 'Favorito 9', rating: 4.7 }
];

export const PROFILE_MEDALS: readonly ProfileMedal[] = [
  { id: 'medal-1', label: 'texto descritivo', borderColorHex: '#E53935' },
  { id: 'medal-2', label: 'texto descritivo', borderColorHex: '#2E7D32' },
  { id: 'medal-3', label: 'texto descritivo', borderColorHex: '#F9A825' },
  { id: 'medal-4', label: 'texto descritivo', borderColorHex: '#8E24AA' },
  { id: 'medal-5', label: 'texto descritivo', borderColorHex: '#00ACC1' },
  { id: 'medal-6', label: 'texto descritivo', borderColorHex: '#FB8C00' }
];