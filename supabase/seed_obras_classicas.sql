-- Obras de domínio público. Rode depois do seed.sql; pode rodar mais de uma vez.
-- Ainda sem imagens: elas entram quando o R2 estiver pronto.
-- Autoria, datas e títulos devem ser conferidos nos museus antes de publicar o app.
begin;

with rubens as (select '33333333-3333-4333-8333-333333333304'::uuid as id),
     caravaggio as (select '33333333-3333-4333-8333-333333333305'::uuid as id)
insert into public.artworks (id, owner_id, title, description, is_sensitive, status, published_at)
values
  ('44444444-4444-4444-8444-444444444401', (select id from rubens),
   'Retrato de um Homem',
   'Óleo sobre cobre de Peter Paul Rubens, de 1597. Um jovem de barba ruiva e rufo branco surge contra um fundo escuro, segurando um objeto dourado, talvez um relógio, e instrumentos de medição, pistas de que seria arquiteto ou geógrafo.',
   false, 'published', now()),
  ('44444444-4444-4444-8444-444444444402', (select id from rubens),
   'Adão e Eva',
   'Pintura de Peter Paul Rubens, feita por volta de 1600, antes de sua viagem à Itália. No Jardim do Éden, Adão gesticula em direção a Eva, que leva a mão à boca sob a árvore. Folhas cobrem os corpos, e um coelho surge aos pés do casal.',
   true, 'published', now()),
  ('44444444-4444-4444-8444-444444444403', (select id from rubens),
   'A Batalha das Amazonas',
   'Pintura de Peter Paul Rubens e Jan Brueghel, o Velho, feita por volta de 1598. Gregos e amazonas, guerreiras da mitologia, se enfrentam em um combate caótico, com cavalos, estandartes e corpos caídos diante de uma ampla paisagem.',
   true, 'published', now()),
  ('44444444-4444-4444-8444-444444444404', (select id from rubens),
   'Autorretrato com Amigos em Mântua',
   'Pintura de Peter Paul Rubens, feita entre cerca de 1602 e 1605, durante sua estadia na Itália. O artista se retrata em primeiro plano, à direita, olhando para o espectador, junto a um grupo de amigos. Ao fundo, uma vista de Mântua ao entardecer.',
   false, 'published', now()),
  ('44444444-4444-4444-8444-444444444405', (select id from caravaggio),
   'Os Trapaceiros',
   'Óleo sobre tela de Caravaggio, feito por volta de 1595. Um jovem bem-vestido joga cartas sem notar o golpe: o homem atrás dele espia seu jogo e faz sinais ao cúmplice, que esconde cartas às costas. Uma cena de malícia e ingenuidade.',
   false, 'published', now()),
  ('44444444-4444-4444-8444-444444444406', (select id from caravaggio),
   'Os Músicos',
   'Óleo sobre tela de Caravaggio, feito por volta de 1597. Um jovem afina o alaúde, enquanto outro, de costas, lê uma partitura. Ao fundo, um rapaz olha para o espectador e, à esquerda, um Cupido colhe uvas, em uma alegoria da música e do amor.',
   false, 'published', now()),
  ('44444444-4444-4444-8444-444444444407', (select id from caravaggio),
   'São Francisco de Assis em Êxtase',
   'Óleo sobre tela de Caravaggio, feito por volta de 1595. Em plena noite, um anjo ampara São Francisco, caído em êxtase, no episódio em que o santo recebe os estigmas. A luz destaca as duas figuras na escuridão, em uma cena íntima e serena.',
   false, 'published', now()),
  ('44444444-4444-4444-8444-444444444408', (select id from caravaggio),
   'São Jerônimo Escrevendo',
   'Óleo sobre tela de Caravaggio, feito por volta de 1605. Envolto em um manto vermelho, o velho santo lê e estende o braço com a pena sobre a mesa. Do outro lado, um crânio sobre um livro lembra a morte e a brevidade da vida.',
   false, 'published', now())
on conflict (id) do nothing;

insert into public.artwork_categories (artwork_id, category_id)
select a.id, c.id
from public.artworks a
join public.categories c on c.name = 'Pintura'
  or (c.name = 'Espiritualidade' and a.id in (
    '44444444-4444-4444-8444-444444444402',
    '44444444-4444-4444-8444-444444444407',
    '44444444-4444-4444-8444-444444444408'))
where a.id::text like '44444444-4444-4444-8444-4444444444%'
  and not exists (
    select 1 from public.artwork_categories x
    where x.artwork_id = a.id and x.category_id = c.id);

commit;
