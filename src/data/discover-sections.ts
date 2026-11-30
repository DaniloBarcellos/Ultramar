import type { ArtworkCardItem } from '../components/ArtworkCard';
import type { DiscoverArtwork } from '../services/artworks';

export interface DiscoverSection {
  title: string;
  cards: readonly ArtworkCardItem[];
}

// Categorias sem título próprio aparecem com o próprio nome.
const CATEGORY_TITLES: Record<string, string> = {
  Aventura: 'Sua nova aventura',
  Tutorial: 'Aprenda algo novo',
  Comédia: 'Para rir',
  Tranquilo: 'Para ler de boa',
  Infantil: 'Para crianças',
  Inspirador: 'Para se inspirar',
  Fotografia: 'Fotos para admirar'
};

export function buildDiscoverSections(
  artworks: readonly DiscoverArtwork[]
): DiscoverSection[] {
  const topRated = artworks
    .filter((artwork) => artwork.rating !== undefined)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 10);
  const categories = [...new Set(artworks.flatMap((item) => item.categories))];

  return [
    { title: 'Em alta', cards: topRated },
    { title: 'Mais recentes', cards: artworks.slice(0, 10) },
    ...categories.sort().map((category) => ({
      title: CATEGORY_TITLES[category] ?? category,
      cards: artworks.filter((item) => item.categories.includes(category))
    }))
  ].filter((section) => section.cards.length > 0);
}
