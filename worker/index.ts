// Cloudflare Worker: serve o app (dist), recebe uploads e entrega imagens do R2.
interface Env {
  IMAGES: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
  // Ignora a RLS: só existe aqui no servidor, nunca no app.
  SUPABASE_SECRET_KEY: string;
}

const MAX_REQUEST_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_THUMB_BYTES = 300 * 1024;
const MAX_SIDE = 2000;
const MAX_IMAGES_PER_USER = 200;

const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const UPLOAD_ROUTE = new RegExp(`^/api/artworks/(${UUID})/images/(1[0-5]|[1-9])$`);
const ARTWORK_ROUTE = new RegExp(`^/api/artworks/(${UUID})$`);
const IMAGE_ROUTE = new RegExp(`^/img/(artworks/${UUID}/${UUID}\\.jpg)$`);

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Lê o tamanho real do JPEG e recusa metadados (EXIF pode conter a localização).
function readJpegSize(
  bytes: Uint8Array
): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  let size: { width: number; height: number } | null = null;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1];
    const length = view.getUint16(offset + 2);
    if (length < 2 || offset + 2 + length > bytes.length) return null;

    if (marker === 0xe1) return null;
    const isFrame =
      marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      if (length < 8) return null;
      size = {
        height: view.getUint16(offset + 5),
        width: view.getUint16(offset + 7)
      };
    }
    if (marker === 0xda) return size && size.width && size.height ? size : null;
    offset += 2 + length;
  }
  return null;
}

async function callSupabase(
  env: Env,
  path: string,
  init: RequestInit & { token?: string } = {}
): Promise<Response> {
  const { token, ...rest } = init;
  const headers = new Headers(rest.headers);
  // Com token: age como o usuário, sob RLS. Sem token: age como servidor.
  headers.set('apikey', token ? env.SUPABASE_PUBLISHABLE_KEY : env.SUPABASE_SECRET_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (rest.body) headers.set('Content-Type', 'application/json');

  const response = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + path, {
    ...rest,
    headers
  });
  return response;
}

async function requireUser(
  request: Request,
  env: Env
): Promise<{ id: string; token: string }> {
  const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!token) throw new HttpError(401, 'Entre para continuar.');

  const response = await callSupabase(env, '/auth/v1/user', { token });
  if (!response.ok) throw new HttpError(401, 'Sessão inválida.');
  const user = (await response.json()) as { id: string };
  return { id: user.id, token };
}

async function readJpeg(
  form: FormData,
  field: string,
  maxBytes: number
): Promise<{ bytes: ArrayBuffer; width: number; height: number }> {
  const file: unknown = form.get(field);
  if (!(file instanceof File) || file.size > maxBytes) {
    throw new HttpError(413, 'Imagem ausente ou grande demais.');
  }
  const bytes = await file.arrayBuffer();
  const size = readJpegSize(new Uint8Array(bytes));
  if (!size || size.width > MAX_SIDE || size.height > MAX_SIDE) {
    throw new HttpError(415, 'Imagem inválida.');
  }
  return { bytes, ...size };
}

async function uploadImage(
  request: Request,
  env: Env,
  artworkId: string,
  position: number
): Promise<Response> {
  const length = Number(request.headers.get('Content-Length'));
  if (!(length > 0 && length <= MAX_REQUEST_BYTES)) {
    throw new HttpError(413, 'Envio grande demais.');
  }

  const user = await requireUser(request, env);
  const draft = await callSupabase(
    env,
    `/rest/v1/artworks?select=id&id=eq.${artworkId}&owner_id=eq.${user.id}&status=eq.draft`,
    { token: user.token }
  );
  if (!draft.ok) throw new Error(`Rascunho: ${draft.status}`);
  if (((await draft.json()) as unknown[]).length !== 1) {
    throw new HttpError(403, 'Esta obra não aceita envio.');
  }

  const counted = await callSupabase(
    env,
    `/rest/v1/artwork_images?select=id,artworks!inner(owner_id)&artworks.owner_id=eq.${user.id}&limit=1`,
    { headers: { Prefer: 'count=exact' } }
  );
  if (!counted.ok) throw new Error(`Contagem: ${counted.status}`);
  const total = Number(counted.headers.get('Content-Range')?.split('/')[1]);
  if (!(total < MAX_IMAGES_PER_USER)) {
    throw new HttpError(403, 'Limite de imagens da conta atingido.');
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new HttpError(400, 'Envio inválido.');
  }
  const image = await readJpeg(form, 'image', MAX_IMAGE_BYTES);
  const thumb = await readJpeg(form, 'thumb', MAX_THUMB_BYTES);

  const path = `artworks/${artworkId}/${crypto.randomUUID()}.jpg`;
  const thumbPath = `artworks/${artworkId}/${crypto.randomUUID()}.jpg`;
  const options = { httpMetadata: { contentType: 'image/jpeg' } };

  try {
    await env.IMAGES.put(path, image.bytes, options);
    await env.IMAGES.put(thumbPath, thumb.bytes, options);
    const saved = await callSupabase(env, '/rest/v1/artwork_images', {
      method: 'POST',
      body: JSON.stringify({
        artwork_id: artworkId,
        position,
        path,
        thumb_path: thumbPath,
        width: image.width,
        height: image.height
      })
    });
    if (!saved.ok) throw new Error(`Registro da imagem: ${saved.status}`);
  } catch (error) {
    await env.IMAGES.delete([path, thumbPath]);
    throw error;
  }
  return new Response(null, { status: 201 });
}

async function deleteArtwork(
  request: Request,
  env: Env,
  artworkId: string
): Promise<Response> {
  const user = await requireUser(request, env);
  // A RLS garante que só o dono apaga, e nunca uma obra removida pela moderação.
  const deleted = await callSupabase(
    env,
    `/rest/v1/artworks?id=eq.${artworkId}&owner_id=eq.${user.id}&select=id`,
    { method: 'DELETE', token: user.token, headers: { Prefer: 'return=representation' } }
  );
  if (!deleted.ok) throw new Error(`Exclusão: ${deleted.status}`);
  if (((await deleted.json()) as unknown[]).length !== 1) {
    throw new HttpError(404, 'Obra não encontrada.');
  }

  // Máximo de 30 arquivos por obra; a listagem devolve até 1000.
  const { objects } = await env.IMAGES.list({ prefix: `artworks/${artworkId}/` });
  if (objects.length > 0) {
    await env.IMAGES.delete(objects.map((object) => object.key));
  }
  return new Response(null, { status: 204 });
}

async function serveImage(env: Env, path: string): Promise<Response> {
  const object = await env.IMAGES.get(path);
  if (!object) throw new HttpError(404, 'Imagem não encontrada.');
  return new Response(object.body, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);

  const image = IMAGE_ROUTE.exec(pathname);
  if (image && request.method === 'GET') return serveImage(env, image[1]);

  const upload = UPLOAD_ROUTE.exec(pathname);
  if (upload && request.method === 'PUT') {
    return uploadImage(request, env, upload[1], Number(upload[2]));
  }

  const artwork = ARTWORK_ROUTE.exec(pathname);
  if (artwork && request.method === 'DELETE') {
    return deleteArtwork(request, env, artwork[1]);
  }

  throw new HttpError(404, 'Não encontrado.');
}

export default {
  async fetch(request, env): Promise<Response> {
    try {
      return await route(request, env);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      // Detalhe só no log: nada interno vai para quem chamou.
      console.error(error);
      return Response.json({ error: 'Erro interno.' }, { status: 500 });
    }
  }
} satisfies ExportedHandler<Env>;
