import path from 'node:path';
import dotenv from 'dotenv';
import {
  DeleteObjectsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

// Arquivo próprio e ignorado pelo Git, separado do backend/.env.
dotenv.config({
  path: path.resolve(process.cwd(), '.env.r2.local'),
  quiet: true,
});

function readConfig() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

const config = readConfig();

const client = config
  ? new S3Client({
      region: 'auto',
      // R2_ENDPOINT só existe para testes locais.
      endpoint:
        process.env.R2_ENDPOINT ||
        `https://${config.accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  : null;

export const isR2Configured = config !== null;

export async function putJpeg(key: string, body: Uint8Array): Promise<void> {
  if (!config || !client) throw new Error('R2 não configurado.');
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ContentType: 'image/jpeg',
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );
}

export async function deleteImages(keys: string[]): Promise<void> {
  if (!config || !client || keys.length === 0) return;
  const result = await client.send(
    new DeleteObjectsCommand({
      Bucket: config.bucket,
      Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
    })
  );
  if (result.Errors?.length) {
    throw new Error(`${result.Errors.length} imagem(ns) não apagada(s) do R2.`);
  }
}

// O banco guarda só o caminho relativo.
export function publicImageUrl(key: string): string {
  return config ? `${config.publicUrl}/${key}` : '';
}

const AVATAR_FILE =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$/i;

// Só aceita foto enviada pelo próprio usuário ao R2 (ou vazio, para remover).
export function isOwnAvatarUrl(userId: string, url: string): boolean {
  if (url === '') return true;
  if (!config) return false;
  const prefix = `${config.publicUrl}/avatars/${userId}/`;
  return url.startsWith(prefix) && AVATAR_FILE.test(url.slice(prefix.length));
}
