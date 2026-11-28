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

export const FEATURED_DISCOVER_CARD: ArtworkCardItem = {
  id: 'featured-banner-1',
  colorHex: '#253659',
  title: 'Destaque principal'
};

const SECTION_TITLES: readonly string[] = [
  'Continue vendo...',
  ...Array.from({ length: 14 }, (_, index) => `Título${index + 2}`)
];

export const DISCOVER_SECTIONS: readonly DiscoverSection[] = SECTION_TITLES.map(
  (title, sectionIndex) => ({
    id: `section-${sectionIndex + 1}`,
    title,
    cards: Array.from({ length: 5 }, (_, cardIndex) => {
      const colorIndex =
        (sectionIndex * 3 + cardIndex) % CARD_COLOR_PALETTE.length;

      return {
        id: `section-${sectionIndex + 1}-card-${cardIndex + 1}`,
        colorHex: CARD_COLOR_PALETTE[colorIndex],
        title: `${title} - Item ${cardIndex + 1}`
      };
    })
  })
);

export const FILTER_OPTIONS: readonly string[] = [
  'limpar',
  ...SECTION_TITLES
];