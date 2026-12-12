import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ARTWORK_CATEGORIES, DISCOVER_SECTIONS } from '../src/catalog';
import { ARTWORK_CATEGORIES as FRONT_CATEGORIES } from '../../src/data/new-artwork-options';
import {
  ARTIST_ID,
  EMPTY_CATEGORY,
  runMigration,
  startDemo,
  type Demo,
  type Row,
} from './demo-server';

let demo: Demo;

const get = async <T = Row[]>(path: string): Promise<T> => {
  const response = await fetch(demo.apiUrl + path);
  assert.equal(response.status, 200, path);
  return (await response.json()) as T;
};

// Menor JPEG que o servidor aceita: tamanho 10x10 e início dos dados.
const JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xc0, 0, 8, 8, 0, 10, 0, 10, 0, 0xff, 0xda, 0, 2,
]);

async function publish(
  fields: { tag?: string; categories?: string[] },
  title = 'Nova'
): Promise<{ status: number; body: Row }> {
  const form = new FormData();
  form.append('title', title);
  if (fields.tag !== undefined) form.append('tag', fields.tag);
  for (const item of fields.categories ?? []) form.append('categories', item);
  form.append('images', new Blob([JPEG], { type: 'image/jpeg' }), '1.jpg');
  const request = new Request(
    `${demo.apiUrl}/api/artists/${ARTIST_ID}/artworks`,
    { method: 'POST', body: form }
  );
  const body = await request.arrayBuffer();
  const response = await fetch(request.url, {
    method: 'POST',
    headers: { 'content-type': request.headers.get('content-type') ?? '' },
    body,
  });
  return { status: response.status, body: await response.json() };
}

before(async () => {
  demo = await startDemo(3199);
});
after(() => demo?.stop());

// Os testes rodam em ordem: os primeiros usam o banco antes da migração.
test('a lista de categorias é igual no app e no servidor', () => {
  assert.deepEqual(FRONT_CATEGORIES, ARTWORK_CATEGORIES);
  for (const { categories } of DISCOVER_SECTIONS) {
    for (const item of categories ?? []) {
      assert.ok(ARTWORK_CATEGORIES.includes(item), item);
    }
  }
});

test('antes da migração: o Discover funciona e a tag não se perde calada', async () => {
  assert.ok((await get('/api/discover')).length > 0);
  assert.deepEqual(await get<string[]>('/api/tags'), []);
  assert.equal((await publish({ tag: 'Mar' })).status, 503);
});

test('migração: simula, aplica e pode repetir sem mudar nada', async () => {
  const { artworks } = demo.tables;
  const rowsOf = () => structuredClone(artworks!.rows);
  const original = rowsOf();

  await runMigration(demo, '--dry-run');
  assert.deepEqual(rowsOf(), original);
  assert.ok(!artworks!.columns.tag);

  await runMigration(demo);
  const migrated = rowsOf();
  assert.deepEqual(
    migrated.slice(-3).map((row) => row.categories),
    [['Comédia'], ['Experimental'], ['Pintura']]
  );
  assert.deepEqual(migrated.slice(0, -3), original.slice(0, -3));
  assert.ok(artworks!.columns.tag);
  const indexes = [...artworks!.indexes];
  assert.equal(indexes.length, 3);

  assert.match(await runMigration(demo), /^0 de 48/m);
  assert.deepEqual(rowsOf(), migrated);
  assert.deepEqual(artworks!.indexes, indexes);
});

test('cada seção mostra só obras das suas categorias, sem repetir', async () => {
  demo.commands.length = 0;
  const sections = await get('/api/discover');
  const reads = demo.commands.filter(
    ({ name, table }) => name === 'find' && table === 'artworks'
  );
  assert.ok(reads.length > 0);
  for (const { body } of reads) {
    assert.ok(Object.keys(body.filter ?? {}).length > 0, 'usou find({})');
  }

  for (const section of sections) {
    const { categories } = DISCOVER_SECTIONS.find(
      ({ id }) => id === section.id
    )!;
    const ids = section.artworks.map((work: Row) => work.art_id);
    assert.equal(new Set(ids).size, ids.length, section.title);
    for (const work of section.artworks) {
      if (categories) {
        assert.ok(
          work.categories.some((item: string) => categories.includes(item)),
          `${work.title} em ${section.title}`
        );
      } else {
        assert.ok(work.rating_count > 0 && work.rating_avg >= 4, work.title);
      }
    }
  }
  // Só a seção sem nenhuma obra fica de fora.
  assert.deepEqual(
    sections.map(({ id }: Row) => id),
    DISCOVER_SECTIONS.filter(
      ({ categories }) => !categories?.includes(EMPTY_CATEGORY)
    ).map(({ id }) => id)
  );
});

test('uma falha passageira do banco não derruba o Discover', async () => {
  const total = (await get('/api/discover')).length;
  demo.failures.finds = DISCOVER_SECTIONS.length;
  assert.equal((await get('/api/discover')).length, total);

  demo.failures.finds = 1000;
  const down = await fetch(`${demo.apiUrl}/api/discover`);
  demo.failures.finds = 0;
  assert.equal(down.status, 500);
});

test('o filtro traz todas as obras da categoria, e só elas', async () => {
  for (const category of ARTWORK_CATEGORIES) {
    const works = await get(
      `/api/discover/categories/${encodeURIComponent(category)}`
    );
    const expected = demo.tables.artworks!.rows.filter((row) =>
      row.categories.includes(category)
    );
    assert.deepEqual(
      works.map((work: Row) => work.art_id).sort(),
      expected.map((row) => row.art_id).sort(),
      category
    );
  }
  const bad = await fetch(`${demo.apiUrl}/api/discover/categories/Inventada`);
  assert.equal(bad.status, 400);
});

test('tags: uma grafia por tag, espaços limpos e reaproveitadas', async () => {
  assert.deepEqual(await get<string[]>('/api/tags'), [
    'As Aventuras de João',
    'Mar',
    'Nuvens',
  ]);
  const reused = await publish({ tag: '  NUVENS ', categories: ['Pintura'] });
  assert.equal(reused.status, 201);
  assert.equal(reused.body.tag, 'Nuvens');
  const created = await publish({ tag: ' Praia   do  Sul ' });
  assert.equal(created.body.tag, 'Praia do Sul');
  assert.ok((await get<string[]>('/api/tags')).includes('Praia do Sul'));
});

test('entrada inválida recebe 400 e não grava nada', async () => {
  const total = demo.tables.artworks!.rows.length;
  const cases = [
    { categories: ['Inventada'] },
    { categories: ['pintura'] },
    { categories: ARTWORK_CATEGORIES.slice(0, 6) },
    { tag: 'a'.repeat(41) },
    { tag: 'a\u0000b' },
  ];
  for (const fields of cases) {
    assert.equal((await publish(fields)).status, 400, JSON.stringify(fields));
  }
  assert.equal(demo.tables.artworks!.rows.length, total);

  assert.equal((await publish({ tag: 'a'.repeat(40) })).status, 201);
  assert.equal(
    (await publish({ categories: ARTWORK_CATEGORIES.slice(0, 5) })).status,
    201
  );
});
