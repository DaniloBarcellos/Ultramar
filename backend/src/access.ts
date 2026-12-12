import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MIN_CODE_LENGTH = 12;
const HOUR = 60 * 60 * 1000;
const MAX_WRITES_PER_HOUR = 600;
const MAX_UPLOADS_PER_HOUR = 30;
const MAX_FAILED_LOGINS = 20;
// Teto de IPs guardados por hora: segura a memória se alguém variar o IP.
const MAX_TRACKED_KEYS = 10_000;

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

// IPv6: cada pessoa costuma ter um bloco /64 inteiro, então conta o bloco.
function clientKey(ip = ''): string {
  if (!ip.includes(':') || ip.startsWith('::ffff:')) return ip;
  const [head, tail = ''] = ip.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = [
    ...left,
    ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'),
    ...right,
  ];
  return `${groups.slice(0, 4).join(':')}::/64`;
}

const OVERFLOW_KEY = '*';

// Contadores em memória, um por IP: zeram a cada hora e quando o servidor reinicia.
function createCounter(limit: number): (ip?: string) => boolean {
  let counts = new Map<string, number>();
  let startedAt = Date.now();
  return (ip) => {
    if (Date.now() - startedAt > HOUR) {
      counts = new Map();
      startedAt = Date.now();
    }
    let key = clientKey(ip);
    if (!counts.has(key) && counts.size >= MAX_TRACKED_KEYS) {
      // Tabela cheia: esquece só quem não estourou o limite. Bloqueados continuam.
      for (const [k, n] of counts) if (n <= limit) counts.delete(k);
      // Ainda cheia (só bloqueados): IPs novos dividem um contador só.
      if (counts.size >= MAX_TRACKED_KEYS) key = OVERFLOW_KEY;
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
  // Por IP: quem passar do limite não trava a demonstração para os outros.
  const ip = req.ip ?? '';
  if (!allowWrite(ip) || (isUpload && !allowUpload(ip))) {
    res
      .status(429)
      .json({ error: 'Limite da demonstração atingido. Tente mais tarde.' });
    return;
  }
  next();
};
