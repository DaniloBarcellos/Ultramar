export const MAX_ARTWORK_FILES = 15;
export const MAX_ARTWORK_TITLE_LENGTH = 35;
export const MAX_ARTWORK_DESCRIPTION_LENGTH = 400;
export const MAX_SELECTED_CATEGORIES = 5;

export const ALLOWED_ARTWORK_MIME_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg'
];

export const ALLOWED_ARTWORK_EXTENSIONS_REGEX = /\.(png|jpe?g)$/i;

export const INITIAL_ARTWORK_TAGS: readonly string[] = [
  'Pintura ao ar livre',
  'Nuvens'
];

export const ARTWORK_CATEGORIES: readonly string[] = [
  'Pintura',
  'Ilustração',
  'Digital',
  'Aquarela',
  'Retrato',
  'Paisagem',
  'Abstrato',
  'Realismo',
  'Minimalismo',
  'Concept Art',
  'Sketch',
  'Óleo',
  'Acrílica',
  'Surrealismo',
  'Botânica',
  'Urbano',
  'Fantasia',
  'Personagens',
  'Colagem',
  'Gravura'
];