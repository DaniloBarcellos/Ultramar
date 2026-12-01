import { API_BASE_URL } from './api';

export interface ApiArtwork {
  art_id: string;
  artist_id: string;
  title: string;
  images: string[];
  is_sensitive: boolean;
  rating_avg: number;
  created_at: string;
}

export interface NewArtwork {
  title: string;
  description: string;
  tag: string | null;
  isSensitive: boolean;
  categories: string[];
  files: File[];
}

const MAX_SIDE = 2000;

// Redesenhar no canvas também remove os metadados da foto (ex.: localização).
async function toJpeg(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`Não foi possível ler a imagem "${file.name}".`);
  }

  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Não foi possível preparar a imagem.');
    // JPEG não tem transparência.
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error('Não foi possível preparar a imagem.')),
        'image/jpeg',
        0.85
      );
    });
  } finally {
    bitmap.close();
  }
}

export async function fetchAllArtworks(): Promise<ApiArtwork[]> {
  const response = await fetch(`${API_BASE_URL}/api/artworks`);
  if (!response.ok) {
    throw new Error('Falha ao carregar as obras do Discover.');
  }
  return response.json();
}

export async function fetchArtistArtworks(
  artistId: string
): Promise<ApiArtwork[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/artists/${artistId}/artworks`
  );
  if (!response.ok) {
    throw new Error('Falha ao carregar as obras.');
  }
  return response.json();
}

export async function publishArtwork(
  artistId: string,
  artwork: NewArtwork,
  onStatus: (status: string) => void
): Promise<void> {
  const form = new FormData();
  form.append('title', artwork.title);
  form.append('description', artwork.description);
  form.append('is_sensitive', String(artwork.isSensitive));
  if (artwork.tag) form.append('tag', artwork.tag);
  artwork.categories.forEach((item) => form.append('categories', item));

  for (const [index, file] of artwork.files.entries()) {
    onStatus(`Preparando imagem ${index + 1} de ${artwork.files.length}...`);
    form.append('images', await toJpeg(file), `${index + 1}.jpg`);
  }

  onStatus('Enviando...');
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/artists/${artistId}/artworks`, {
      method: 'POST',
      body: form
    });
  } catch {
    throw new Error('Sem conexão com o servidor. Tente de novo.');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? 'Não foi possível publicar.');
  }
}
