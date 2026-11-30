import type { DiscoverArtwork } from '../services/artworks';
import image1 from '../assets/classicos/retrato-de-um-homem.jpg';
import image2 from '../assets/classicos/adao-e-eva.jpg';
import image3 from '../assets/classicos/batalha-das-amazonas.jpg';
import image4 from '../assets/classicos/autorretrato-mantua.jpg';
import image5 from '../assets/classicos/os-trapaceiros.jpg';
import image6 from '../assets/classicos/os-musicos.jpg';
import image7 from '../assets/classicos/sao-francisco.jpg';
import image8 from '../assets/classicos/sao-jeronimo.jpg';

// Mesmos ids de supabase/seed_obras_classicas.sql: quando as obras estiverem no
// banco, as linhas reais usam estas imagens até o R2 ficar pronto.
export const CLASSIC_IMAGES: Record<string, string> = {
  '44444444-4444-4444-8444-444444444401': image1,
  '44444444-4444-4444-8444-444444444402': image2,
  '44444444-4444-4444-8444-444444444403': image3,
  '44444444-4444-4444-8444-444444444404': image4,
  '44444444-4444-4444-8444-444444444405': image5,
  '44444444-4444-4444-8444-444444444406': image6,
  '44444444-4444-4444-8444-444444444407': image7,
  '44444444-4444-4444-8444-444444444408': image8
};

const RUBENS = {
  ownerId: '33333333-3333-4333-8333-333333333304',
  ownerName: 'Peter Paul Rubens'
};
const CARAVAGGIO = {
  ownerId: '33333333-3333-4333-8333-333333333305',
  ownerName: 'Caravaggio'
};

// Aparecem só enquanto não existem no banco. Sem conteúdo sensível.
export const DEMO_ARTWORKS: readonly DiscoverArtwork[] = [
  {
    ...RUBENS,
    id: '44444444-4444-4444-8444-444444444401',
    title: 'Retrato de um Homem',
    description:
      'Óleo sobre cobre de Peter Paul Rubens, de 1597. Um jovem de barba ruiva e rufo branco surge contra um fundo escuro, segurando um objeto dourado, talvez um relógio, e instrumentos de medição, pistas de que seria arquiteto ou geógrafo.',
    colorHex: '#253659',
    imageUrl: image1,
    categories: ['Pintura']
  },
  {
    ...RUBENS,
    id: '44444444-4444-4444-8444-444444444404',
    title: 'Autorretrato com Amigos em Mântua',
    description:
      'Pintura de Peter Paul Rubens, feita entre cerca de 1602 e 1605, durante sua estadia na Itália. O artista se retrata em primeiro plano, à direita, olhando para o espectador, junto a um grupo de amigos. Ao fundo, uma vista de Mântua ao entardecer.',
    colorHex: '#253659',
    imageUrl: image4,
    categories: ['Pintura']
  },
  {
    ...CARAVAGGIO,
    id: '44444444-4444-4444-8444-444444444405',
    title: 'Os Trapaceiros',
    description:
      'Óleo sobre tela de Caravaggio, feito por volta de 1595. Um jovem bem-vestido joga cartas sem notar o golpe: o homem atrás dele espia seu jogo e faz sinais ao cúmplice, que esconde cartas às costas. Uma cena de malícia e ingenuidade.',
    colorHex: '#253659',
    imageUrl: image5,
    categories: ['Pintura']
  },
  {
    ...CARAVAGGIO,
    id: '44444444-4444-4444-8444-444444444406',
    title: 'Os Músicos',
    description:
      'Óleo sobre tela de Caravaggio, feito por volta de 1597. Um jovem afina o alaúde, enquanto outro, de costas, lê uma partitura. Ao fundo, um rapaz olha para o espectador e, à esquerda, um Cupido colhe uvas, em uma alegoria da música e do amor.',
    colorHex: '#253659',
    imageUrl: image6,
    categories: ['Pintura']
  },
  {
    ...CARAVAGGIO,
    id: '44444444-4444-4444-8444-444444444407',
    title: 'São Francisco de Assis em Êxtase',
    description:
      'Óleo sobre tela de Caravaggio, feito por volta de 1595. Em plena noite, um anjo ampara São Francisco, caído em êxtase, no episódio em que o santo recebe os estigmas. A luz destaca as duas figuras na escuridão, em uma cena íntima e serena.',
    colorHex: '#253659',
    imageUrl: image7,
    categories: ['Pintura', 'Espiritualidade']
  },
  {
    ...CARAVAGGIO,
    id: '44444444-4444-4444-8444-444444444408',
    title: 'São Jerônimo Escrevendo',
    description:
      'Óleo sobre tela de Caravaggio, feito por volta de 1605. Envolto em um manto vermelho, o velho santo lê e estende o braço com a pena sobre a mesa. Do outro lado, um crânio sobre um livro lembra a morte e a brevidade da vida.',
    colorHex: '#253659',
    imageUrl: image8,
    categories: ['Pintura', 'Espiritualidade']
  }
];
