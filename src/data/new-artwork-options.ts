export const MAX_ARTWORK_FILES = 15;
export const MAX_ARTWORK_TITLE_LENGTH = 35;
export const MAX_ARTWORK_DESCRIPTION_LENGTH = 400;
export const MAX_SELECTED_CATEGORIES = 5;
export const MAX_ARTWORK_TAG_LENGTH = 40;

export const ALLOWED_ARTWORK_MIME_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg'
];

export const ALLOWED_ARTWORK_EXTENSIONS_REGEX = /\.(png|jpe?g)$/i;

// Igual à lista do servidor, em backend/src/catalog.ts.
export const ARTWORK_CATEGORIES: readonly string[] = [
  'Pintura',
  'Desenho',
  'Digital',
  'Suspense',
  'Comédia',
  'Inspirador',
  'Fotografia',
  'Drama',
  'Aventura',
  'Tutorial',
  'Tranquilo',
  'Arte abstrata',
  'Espiritualidade',
  'Infantil',
  'Natureza e animais',
  'Interativo',
  'Experimental',
];