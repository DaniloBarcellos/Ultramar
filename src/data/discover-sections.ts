import type { ArtworkCardItem } from '../components/ArtworkCard';

export interface DiscoverSection {
  id: string;
  title: string;
  cards: readonly ArtworkCardItem[];
}

const CARD_COLOR_PALETTE: readonly string[] = [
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

const CARD_RATINGS_POOL: readonly number[] = [
  4.9, 4.2, 3.8, 5, 4.6, 2, 4.7, 3.5, 4.8, 4.1
];

export const FEATURED_DISCOVER_CARD: ArtworkCardItem = {
  id: 'featured-banner-1',
  colorHex: '#253659',
  title: 'Destaque principal',
  rating: 4.9
};

const SECTION_TITLES: readonly string[] = [
  'Continue vendo...',
  'Sua nova aventura',
  'Aprenda algo novo',
  'Em alta',
  'Para rir',
  'Para ler de boa',
  'Suspense',
  'Arte abstrata',
  'Espiritualidade',
  'Para crianças',
  'Natureza e animais',
  'Para se inspirar',
  'Você amou ver',
  'Encontrou?',
  'Fotos para admirar'
];

export const DISCOVER_SECTIONS: readonly DiscoverSection[] = SECTION_TITLES.map(
  (title, sectionIndex) => ({
    id: `section-${sectionIndex + 1}`,
    title,
    cards: Array.from({ length: 5 }, (_, cardIndex) => {
      const colorIndex =
        (sectionIndex * 3 + cardIndex) % CARD_COLOR_PALETTE.length;
      const ratingIndex =
        (sectionIndex * 2 + cardIndex) % CARD_RATINGS_POOL.length;

      return {
        id: `section-${sectionIndex + 1}-card-${cardIndex + 1}`,
        colorHex: CARD_COLOR_PALETTE[colorIndex],
        title: `${title} - Item ${cardIndex + 1}`,
        rating: CARD_RATINGS_POOL[ratingIndex]
      };
    })
  })
);

export const FILTER_OPTIONS: readonly string[] = [
  'limpar',
  ...SECTION_TITLES
];