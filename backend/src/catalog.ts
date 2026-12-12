// Lista oficial de categorias, igual a ARTWORK_CATEGORIES em
// src/data/new-artwork-options.ts (npm test confere se as duas batem).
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

export const MAX_TAG_LENGTH = 40;

export interface DiscoverSection {
  id: string;
  title: string;
  // null: a seção não é de categoria, mostra as obras mais bem avaliadas.
  categories: readonly string[] | null;
}

// A ordem daqui é a ordem na tela.
export const DISCOVER_SECTIONS: readonly DiscoverSection[] = [
  { id: 'em-alta', title: 'Em alta', categories: null },
  { id: 'aventura', title: 'Sua nova aventura', categories: ['Aventura'] },
  { id: 'aprender', title: 'Aprenda algo novo', categories: ['Tutorial'] },
  { id: 'rir', title: 'Para rir', categories: ['Comédia'] },
  { id: 'ler', title: 'Para ler de boa', categories: ['Tranquilo'] },
  { id: 'suspense', title: 'Suspense', categories: ['Suspense'] },
  { id: 'abstrata', title: 'Arte abstrata', categories: ['Arte abstrata'] },
  {
    id: 'espiritualidade',
    title: 'Espiritualidade',
    categories: ['Espiritualidade'],
  },
  { id: 'criancas', title: 'Para crianças', categories: ['Infantil'] },
  {
    id: 'natureza',
    title: 'Natureza e animais',
    categories: ['Natureza e animais'],
  },
  { id: 'inspirar', title: 'Para se inspirar', categories: ['Inspirador'] },
  // O guia de envio descreve os interativos como "encontre o personagem X".
  { id: 'encontrou', title: 'Encontrou?', categories: ['Interativo'] },
  { id: 'fotos', title: 'Fotos para admirar', categories: ['Fotografia'] },
];

export const isCategory = (value: unknown): value is string =>
  typeof value === 'string' && ARTWORK_CATEGORIES.includes(value);

export const cleanTag = (value: string): string =>
  value.normalize('NFC').replace(/\s+/g, ' ').trim();

// "Nuvens" e "nuvens" são a mesma tag.
export const tagKey = (value: string): string =>
  cleanTag(value).toLocaleLowerCase('pt-BR');

export const isValidTag = (tag: string): boolean =>
  [...tag].length <= MAX_TAG_LENGTH && !/\p{Cc}/u.test(tag);
