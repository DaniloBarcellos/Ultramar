import { supabase } from './supabase';

export interface NewArtwork {
  title: string;
  description: string;
  isSensitive: boolean;
  tag: string | null;
  categories: string[];
  files: File[];
}

const MAX_SIDE = 2000;
const THUMB_SIDE = 400;
const UNIQUE_VIOLATION = '23505';

// Redesenhar no canvas também remove os metadados da foto (ex.: localização).
async function toJpeg(
  bitmap: ImageBitmap,
  maxSide: number,
  quality: number
): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas indisponível.');
  // JPEG não tem transparência.
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Falha ao converter a imagem.')),
      'image/jpeg',
      quality
    );
  });
}

async function callWorker(path: string, init: RequestInit): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const response = await fetch(path, {
    ...init,
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}` }
  });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
}

async function uploadImage(
  artworkId: string,
  position: number,
  file: File
): Promise<void> {
  const bitmap = await createImageBitmap(file);
  try {
    const form = new FormData();
    form.append('image', await toJpeg(bitmap, MAX_SIDE, 0.85), 'image.jpg');
    form.append('thumb', await toJpeg(bitmap, THUMB_SIDE, 0.8), 'thumb.jpg');
    await callWorker(`/api/artworks/${artworkId}/images/${position}`, {
      method: 'PUT',
      body: form
    });
  } finally {
    bitmap.close();
  }
}

async function findTag(name: string): Promise<number | null> {
  // Compara aqui para não depender dos curingas do ilike.
  const { data, error } = await supabase.from('tags').select('id, name');
  if (error) throw error;
  const tag = (data as { id: number; name: string }[]).find(
    (item) => item.name.toLowerCase() === name.toLowerCase()
  );
  return tag?.id ?? null;
}

async function getOrCreateTag(name: string): Promise<number | null> {
  const existing = await findTag(name);
  if (existing !== null) return existing;

  const { error } = await supabase.from('tags').insert({ name });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
  return findTag(name);
}

export async function publishArtwork(
  userId: string,
  artwork: NewArtwork,
  onProgress: (sent: number) => void
): Promise<void> {
  const tagId = artwork.tag ? await getOrCreateTag(artwork.tag) : null;

  const draft = await supabase
    .from('artworks')
    .insert({
      owner_id: userId,
      title: artwork.title,
      description: artwork.description,
      is_sensitive: artwork.isSensitive,
      tag_id: tagId
    })
    .select('id')
    .single();
  if (draft.error) throw draft.error;
  const artworkId = draft.data.id as string;

  try {
    for (const [index, file] of artwork.files.entries()) {
      await uploadImage(artworkId, index + 1, file);
      onProgress(index + 1);
    }

    if (artwork.categories.length > 0) {
      const categories = await supabase
        .from('categories')
        .select('id')
        .in('name', artwork.categories);
      if (categories.error) throw categories.error;
      const linked = await supabase.from('artwork_categories').insert(
        categories.data.map(({ id }) => ({
          artwork_id: artworkId,
          category_id: id as number
        }))
      );
      if (linked.error) throw linked.error;
    }

    const published = await supabase.rpc('publish_artwork', {
      p_artwork_id: artworkId
    });
    if (published.error) throw published.error;
  } catch (error) {
    // Não deixa rascunho nem arquivos sobrando.
    await callWorker(`/api/artworks/${artworkId}`, { method: 'DELETE' }).catch(
      console.error
    );
    throw error;
  }
}
