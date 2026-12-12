// Servidor de demonstração: o backend real contra um Astra e um R2 simulados em
// memória. Não usa nenhuma chave nem toca no banco de verdade.
//   npx tsx test/demo-server.ts   API em http://localhost:3101
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { ARTWORK_CATEGORIES } from '../src/catalog';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- linhas e comandos são JSON livre
export type Row = Record<string, any>;
interface Table {
  key: string[];
  columns: Record<string, { type: string; valueType?: string }>;
  indexes: string[];
  rows: Row[];
}

const BACKEND_DIR = path.resolve(__dirname, '..');
const PAGE_SIZE = 20;
const text = { type: 'text' };
const uuid = { type: 'uuid' };
const textSet = { type: 'set', valueType: 'text' };

export const ARTIST_ID = '22222222-2222-4222-8222-222222222201';
const OLD_MASTER_ID = '33333333-3333-4333-8333-333333333305';
// Sem nenhuma obra de propósito: a seção "Encontrou?" não pode aparecer.
export const EMPTY_CATEGORY = 'Interativo';
const TAGS = ['Nuvens', 'nuvens', 'As Aventuras de João', 'Mar', null];

function seedArtworks(): Row[] {
  const pool = ARTWORK_CATEGORIES.filter((item) => item !== EMPTY_CATEGORY);
  const row = (n: number, extra: Row): Row => ({
    art_id: `44444444-4444-4444-8444-${String(n).padStart(12, '0')}`,
    artist_id: ARTIST_ID,
    artist_type: 2,
    title: `Obra ${String(n).padStart(2, '0')}`,
    description: '',
    url_images: [`art/${n}.jpg`],
    is_sensitive: false,
    clicks_count: 0,
    rating_avg: n % 3 === 0 ? 3 + (n % 5) / 2 : 0,
    rating_count: n % 3 === 0 ? 1 + (n % 4) : 0,
    created_at: new Date(Date.UTC(2026, 10, 1, n)).toISOString(),
    ...extra,
  });

  const works = Array.from({ length: 45 }, (_, i) => {
    const categories = new Set([
      pool[i % pool.length],
      pool[(i * 5 + 3) % pool.length],
    ]);
    const tag = TAGS[i % TAGS.length];
    return row(i + 1, { categories: [...categories], ...(tag ? { tag } : {}) });
  });
  // Três obras antigas sem categoria, para a migração.
  return [
    ...works,
    row(46, { title: 'Charge da feira 46' }),
    row(47, { title: 'Sem pistas 47' }),
    row(48, {
      title: 'Retrato 48',
      artist_id: OLD_MASTER_ID,
      artist_type: 3,
    }),
  ];
}

function createTables(): Record<string, Table> {
  const user = (user_id: string, account_type: number, name: string): Row => ({
    user_id,
    account_type,
    name,
    avatar_url: '',
    theme: 'light',
    blur_content: false,
    subscription_status: true,
    achievements: [],
    is_monetizable: false,
  });
  return {
    artworks: {
      key: ['art_id'],
      // Como no Astra de hoje: ainda sem a coluna tag.
      columns: {
        art_id: uuid,
        artist_id: uuid,
        artist_type: { type: 'tinyint' },
        categories: textSet,
        clicks_count: { type: 'bigint' },
        created_at: { type: 'timestamp' },
        description: text,
        is_sensitive: { type: 'boolean' },
        rating_avg: { type: 'decimal' },
        rating_count: { type: 'int' },
        title: text,
        url_images: { type: 'list', valueType: 'text' },
      },
      indexes: ['idx_artworks_artist'],
      rows: seedArtworks(),
    },
    users: {
      key: ['user_id'],
      columns: {
        user_id: uuid,
        account_type: { type: 'tinyint' },
        name: text,
        bio: text,
        avatar_url: text,
        theme: text,
        blur_content: { type: 'boolean' },
        subscription_status: { type: 'boolean' },
        achievements: textSet,
        is_monetizable: { type: 'boolean' },
      },
      indexes: [],
      rows: [
        user('11111111-1111-4111-8111-111111111102', 1, 'Marina'),
        user(ARTIST_ID, 2, 'Clara Vasconcelos'),
        user(OLD_MASTER_ID, 3, 'Caravaggio'),
      ],
    },
    user_follows: {
      key: ['user_id', 'artist_id'],
      columns: { user_id: uuid, artist_id: uuid },
      indexes: [],
      rows: [],
    },
    user_favorites: {
      key: ['user_id', 'art_id'],
      columns: { user_id: uuid, art_id: uuid },
      indexes: [],
      rows: [],
    },
    artwork_ratings: {
      key: ['artwork_id', 'user_id'],
      columns: {
        artwork_id: uuid,
        user_id: uuid,
        rating: { type: 'tinyint' },
      },
      indexes: [],
      rows: [],
    },
  };
}

// Recusa o que o Astra recusa: coluna desconhecida e igualdade direta em set.
function matches(table: Table, row: Row, filter: Row = {}): boolean {
  return Object.entries(filter).every(([column, condition]) => {
    const type = table.columns[column]?.type;
    if (!type) throw new Error(`Coluna desconhecida no filtro: ${column}`);
    const value = row[column];
    if (typeof condition !== 'object') {
      if (type === 'set') throw new Error('Igualdade em set não é aceita.');
      return value === condition;
    }
    if ('$in' in condition) {
      const values = Array.isArray(value) ? value : [value];
      return condition.$in.some((item: unknown) => values.includes(item));
    }
    if ('$gt' in condition) return value > condition.$gt;
    throw new Error(`Filtro não simulado: ${JSON.stringify(condition)}`);
  });
}

function visible(table: Table, row: Row, projection: Row = {}): Row {
  const wanted = Object.keys(projection);
  for (const column of wanted) {
    if (!table.columns[column]) {
      throw new Error(`Coluna desconhecida na projeção: ${column}`);
    }
  }
  return Object.fromEntries(
    Object.entries(row).filter(
      ([column]) =>
        table.columns[column] && (!wanted.length || wanted.includes(column))
    )
  );
}

function runCommand(
  tables: Record<string, Table>,
  tableName: string | undefined,
  name: string,
  body: Row
): Row {
  const definition = (table: Table) => ({
    columns: table.columns,
    primaryKey: { partitionBy: table.key, partitionSort: {} },
  });
  if (name === 'listTables') {
    return {
      status: {
        tables: Object.entries(tables).map(([tableKey, table]) => ({
          name: tableKey,
          definition: definition(table),
        })),
      },
    };
  }

  const table = tables[tableName ?? ''];
  if (!table) throw new Error(`Tabela desconhecida: ${tableName}`);
  const found = (): Row[] =>
    table.rows.filter((row) => matches(table, row, body.filter));
  const status = { projectionSchema: table.columns };

  switch (name) {
    case 'find': {
      const start = Number(body.options?.pageState ?? 0);
      const rows = found();
      const end = start + PAGE_SIZE;
      return {
        data: {
          documents: rows
            .slice(start, end)
            .map((row) => visible(table, row, body.projection)),
          nextPageState: end < rows.length ? String(end) : null,
        },
        status,
      };
    }
    case 'findOne': {
      const [row] = found();
      return {
        data: { document: row ? visible(table, row, body.projection) : null },
        status,
      };
    }
    case 'insertOne': {
      const row = body.document as Row;
      for (const column of Object.keys(row)) {
        if (!table.columns[column]) {
          throw new Error(`Coluna desconhecida: ${column}`);
        }
      }
      table.rows = table.rows.filter((old) =>
        table.key.some((column) => old[column] !== row[column])
      );
      table.rows.push(row);
      return {
        status: {
          primaryKeySchema: Object.fromEntries(
            table.key.map((column) => [column, table.columns[column]])
          ),
          insertedIds: [table.key.map((column) => row[column])],
        },
      };
    }
    case 'updateOne':
      for (const row of found()) Object.assign(row, body.update.$set);
      return { status: { matchedCount: 1, modifiedCount: 1 } };
    case 'deleteOne': {
      const gone = found();
      table.rows = table.rows.filter((row) => !gone.includes(row));
      return { status: { deletedCount: -1 } };
    }
    case 'listIndexes':
      return { status: { indexes: table.indexes } };
    case 'createIndex':
      table.indexes.push(body.name);
      return { status: { ok: 1 } };
    case 'alterTable':
      for (const [column, type] of Object.entries(
        body.operation.add.columns as Row
      )) {
        table.columns[column] = typeof type === 'string' ? { type } : type;
      }
      return { status: { ok: 1 } };
    default:
      throw new Error(`Comando não simulado: ${name}`);
  }
}

// Capa numerada, para saber nos prints qual obra é qual.
function coverSvg(n: number): string {
  const hue = (n * 47) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="630"><rect width="480" height="630" fill="hsl(${hue} 45% 38%)"/><text x="240" y="330" font-family="sans-serif" font-size="190" font-weight="bold" fill="#fff" text-anchor="middle">${n}</text></svg>`;
}

export interface Demo {
  tables: Record<string, Table>;
  commands: { name: string; table: string | undefined; body: Row }[];
  // Faz as próximas N buscas falharem, como numa instabilidade do banco.
  failures: { finds: number };
  apiUrl: string;
  env: NodeJS.ProcessEnv;
  stop: () => void;
}

export async function startDemo(apiPort: number): Promise<Demo> {
  const tables = createTables();
  const commands: Demo['commands'] = [];
  const failures = { finds: 0 };

  const fake: Server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const url = req.url ?? '';

    const cover = /^\/art\/(\d+)\.jpg/.exec(url);
    if (cover) {
      res.setHeader('content-type', 'image/svg+xml');
      res.end(coverSvg(Number(cover[1])));
      return;
    }
    const api = /^\/api\/json\/v1\/[^/]+(?:\/([^/?]+))?/.exec(url);
    if (!api) {
      // Qualquer outra coisa é o envio de imagem ao R2.
      res.end();
      return;
    }
    const [name, body] = Object.entries(
      JSON.parse(Buffer.concat(chunks).toString('utf8')) as Row
    )[0] as [string, Row];
    commands.push({ name, table: api[1], body });
    res.setHeader('content-type', 'application/json');
    try {
      if (name === 'find' && failures.finds > 0) {
        failures.finds -= 1;
        throw new Error('Instabilidade simulada.');
      }
      res.end(JSON.stringify(runCommand(tables, api[1], name, body)));
    } catch (error) {
      const message = (error as Error).message;
      res.end(JSON.stringify({ errors: [{ message, errorCode: 'FAKE' }] }));
    }
  });
  fake.listen(0, '127.0.0.1');
  await once(fake, 'listening');
  const fakeUrl = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;

  // Tudo é definido aqui: o dotenv não troca o que já existe no ambiente.
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PORT: String(apiPort),
    PUBLIC_MODE: 'false',
    ASTRA_DB_API_ENDPOINT: fakeUrl,
    ASTRA_DB_APPLICATION_TOKEN: 'token-falso',
    ASTRA_DB_KEYSPACE: 'default_keyspace',
    R2_ACCOUNT_ID: 'falso',
    R2_ACCESS_KEY_ID: 'falso',
    R2_SECRET_ACCESS_KEY: 'falso',
    R2_BUCKET: 'falso',
    R2_ENDPOINT: fakeUrl,
    R2_PUBLIC_URL: fakeUrl,
  };
  const api: ChildProcess = spawn(
    process.execPath,
    ['--import', 'tsx', 'src/server.ts'],
    { cwd: BACKEND_DIR, env, stdio: ['ignore', 'pipe', 'inherit'] }
  );
  // Só segue quando este processo avisar que subiu, e não outro na mesma porta.
  await new Promise<void>((resolve, reject) => {
    api.stdout?.on('data', (data) => {
      if (String(data).includes('API rodando')) resolve();
    });
    api.once('exit', () => reject(new Error('O backend não iniciou.')));
  });

  return {
    tables,
    commands,
    failures,
    env,
    apiUrl: `http://localhost:${apiPort}`,
    stop: () => {
      api.kill();
      fake.close();
      fake.closeAllConnections();
    },
  };
}

export async function runMigration(
  demo: Demo,
  ...args: string[]
): Promise<string> {
  const child = spawn(
    process.execPath,
    ['--import', 'tsx', 'src/migrate-tags.ts', ...args],
    { cwd: BACKEND_DIR, env: demo.env, stdio: ['ignore', 'pipe', 'inherit'] }
  );
  let output = '';
  child.stdout.on('data', (data) => (output += String(data)));
  const [code] = await once(child, 'close');
  if (code !== 0) throw new Error(`A migração falhou: ${output}`);
  return output;
}

if (require.main === module) {
  void startDemo(3101).then(async (demo) => {
    console.log(await runMigration(demo));
    console.log(`Demonstração em ${demo.apiUrl}`);
  });
}
