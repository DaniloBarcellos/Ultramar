// Prepara o Astra para as tags e categorias do Discover. Pode rodar mais de uma
// vez: só cria o que falta e só mexe em obras sem nenhuma categoria.
//   npx tsx src/migrate-tags.ts --dry-run   mostra o que faria, sem gravar
//   npx tsx src/migrate-tags.ts             grava
import { db } from './db';
import { serializeArtwork } from './artworks';

const PUBLIC_DOMAIN_TYPE = 3;
const MAX_CATEGORIES = 5;
// Não alimenta nenhuma seção: na dúvida, a obra não aparece no lugar errado.
const FALLBACK_CATEGORY = 'Experimental';

// Só palavras que não deixam dúvida, comparadas sem acento e em minúsculas.
const RULES: readonly (readonly [category: string, words: RegExp])[] = [
  ['Pintura', /\b(pinturas?|oleo sobre tela|aquarelas?)\b/],
  ['Desenho', /\b(desenhos?|esbocos?|nanquim)\b/],
  ['Digital', /\b(arte digital|ilustracao digital|pintura digital)\b/],
  ['Fotografia', /\b(fotos?|fotografias?)\b/],
  ['Comédia', /\b(comedia|charges?|humor)\b/],
  ['Tutorial', /\b(tutorial|tutoriais|passo a passo)\b/],
  ['Arte abstrata', /\b(abstrat[oa]s?|abstracionismo)\b/],
  ['Infantil', /\b(infantil|infantis)\b/],
  ['Natureza e animais', /\b(natureza|animais|paisagens?)\b/],
];

function inferCategories(row: Record<string, unknown>): string[] {
  const { title, description, tag } = serializeArtwork(row);
  const text = `${title} ${description} ${tag ?? ''}`
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

  const found = RULES.filter(
    ([category, words]) =>
      words.test(text) && !(category === 'Infantil' && row.is_sensitive)
  ).map(([category]) => category);
  if (found.length > 0) return found.slice(0, MAX_CATEGORIES);

  // O acervo em domínio público é todo de pintores.
  return Number(row.artist_type) === PUBLIC_DOMAIN_TYPE
    ? ['Pintura']
    : [FALLBACK_CATEGORY];
}

async function migrate(dryRun: boolean): Promise<void> {
  const artworks = db.table('artworks');
  const prefix = dryRun ? '[simulação] ' : '';

  if (!('tag' in (await artworks.definition()).columns)) {
    console.log(`${prefix}Criando a coluna tag.`);
    if (!dryRun) {
      await artworks.alter({ operation: { add: { columns: { tag: 'text' } } } });
    }
  }

  const indexes = await artworks.listIndexes({ nameOnly: true });
  for (const column of ['categories', 'rating_count']) {
    const name = `idx_artworks_${column}`;
    if (indexes.includes(name)) continue;
    console.log(`${prefix}Criando o índice ${name}.`);
    if (!dryRun) {
      await artworks.createIndex(name, column, { ifNotExists: true });
    }
  }

  const rows = await artworks.find({}).toArray();
  const pending = rows.filter(
    (row) => serializeArtwork(row).categories.length === 0
  );
  for (const row of pending) {
    const categories = inferCategories(row);
    const review = categories[0] === FALLBACK_CATEGORY ? ' (revisar)' : '';
    console.log(`${prefix}${row.title}: ${categories.join(', ')}${review}`);
    if (!dryRun) {
      await artworks.updateOne(
        { art_id: row.art_id },
        { $set: { categories: new Set(categories) } }
      );
    }
  }
  console.log(
    `${prefix}${pending.length} de ${rows.length} obras estavam sem categoria.`
  );
}

migrate(process.argv.includes('--dry-run')).catch((error) => {
  console.error('Erro na migração:', error);
  process.exit(1);
});
