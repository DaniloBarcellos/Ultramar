import type { ArtworkCardItem } from '../components/ArtworkCard';

export const ARTIST_COLLECTIONS: readonly ArtworkCardItem[] = [
  { id: 'art-col-1', colorHex: '#264653', title: 'Coleção 1', rating: 4.8 },
  { id: 'art-col-2', colorHex: '#2A9D8F', title: 'Coleção 2', rating: 4.5 },
  { id: 'art-col-3', colorHex: '#E76F51', title: 'Coleção 3', rating: 4.9 },
  { id: 'art-col-4', colorHex: '#3A5A9B', title: 'Coleção 4', rating: 4.2 },
  { id: 'art-col-5', colorHex: '#6D597A', title: 'Coleção 5', rating: 4.7 }
];

export const ARTIST_TOP_RATED: readonly ArtworkCardItem[] = [
  { id: 'art-top-1', colorHex: '#3A5A9B', title: 'Obra Destaque 1', rating: 5 },
  { id: 'art-top-2', colorHex: '#2A9D8F', title: 'Obra Destaque 2', rating: 4.9 },
  { id: 'art-top-3', colorHex: '#E76F51', title: 'Obra Destaque 3', rating: 4.8 }
];

export const ARTIST_RECENT_WORKS: readonly ArtworkCardItem[] = [
  { id: 'art-rec-1', colorHex: '#B56576', title: 'Recente 1', rating: 4.4 },
  { id: 'art-rec-2', colorHex: '#457B9D', title: 'Recente 2', rating: 4.6 },
  { id: 'art-rec-3', colorHex: '#588157', title: 'Recente 3', rating: 3.9 },
  { id: 'art-rec-4', colorHex: '#BC6C25', title: 'Recente 4', rating: 4.7 },
  { id: 'art-rec-5', colorHex: '#4A4E69', title: 'Recente 5', rating: 4.1 }
];