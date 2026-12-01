import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MIN_CODE_LENGTH = 12;
const HOUR = 60 * 60 * 1000;
const MAX_WRITES_PER_HOUR = 600;
const MAX_UPLOADS_PER_HOUR = 30;
const MAX_FAILED_LOGINS = 20;

// Modo público: só quando a hospedagem define PUBLIC_MODE=true.
export const isPublicMode = process.env.PUBLIC_MODE === 'true';

const accessCode = process.env.ACCESS_CODE?.trim() ?? '';
if (isPublicMode && accessCode.length < MIN_CODE_LENGTH) {
  throw new Error(
    `ACCESS_CODE precisa ter pelo menos ${MIN_CODE_LENGTH} caracteres.`
  );
}

const hash = (text: string): Buffer =>
  createHash('sha256').update(text).digest();

// Contadores em memória: zeram quando o servidor reinicia.
function createCounter(limit: number): (key?: string) => boolean {
  let counts = new Map<string, number>();
  let startedAt = Date.now();
  return (key = '') => {
    if (Date.now() - startedAt > HOUR) {
      counts = new Map();
      startedAt = Date.now();
    }
    const next = (counts.get(key) ?? 0) + 1;
    counts.set(key, next);
    return next <= limit;
  };
}

const allowWrite = createCounter(MAX_WRITES_PER_HOUR);
const allowUpload = createCounter(MAX_UPLOADS_PER_HOUR);
const allowFailure = createCounter(MAX_FAILED_LOGINS);

// O navegador reenvia a senha sozinho, então outro site não pode gravar por ela.
export function isAllowedOrigin(req: Request): boolean {
  const { origin, host } = req.headers;
  if (!origin) return true;
  if (!isPublicMode) return LOCAL_ORIGIN.test(origin);
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const requireAccess: RequestHandler = (req, res, next) => {
  if (!isPublicMode) return next();

  const encoded = /^Basic (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
  const decoded = Buffer.from(encoded ?? '', 'base64').toString('utf8');
  const password = decoded.slice(decoded.indexOf(':') + 1);
  if (encoded && timingSafeEqual(hash(password), hash(accessCode))) {
    return next();
  }

  if (encoded && !allowFailure(req.ip)) {
    res.status(429).send('Muitas tentativas. Tente de novo mais tarde.');
    return;
  }
  res
    .status(401)
    .set('WWW-Authenticate', 'Basic realm="Ultramar", charset="UTF-8"')
    .send('Digite o código de acesso.');
};

export const limitWrites: RequestHandler = (req, res, next) => {
  if (!isPublicMode || req.method === 'GET' || req.method === 'HEAD') {
    return next();
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: 'Origem não permitida.' });
    return;
  }
  const isUpload =
    req.method === 'POST' && !req.is('application/json');
  if (!allowWrite() || (isUpload && !allowUpload())) {
    res
      .status(429)
      .json({ error: 'Limite da demonstração atingido. Tente mais tarde.' });
    return;
  }
  next();
};
