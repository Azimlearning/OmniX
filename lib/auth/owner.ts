const encoder = new TextEncoder();
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return base64Url(new Uint8Array(signature));
}

/** Compares without revealing, through timing, how much of a guess was right. */
async function sameText(a: string, b: string): Promise<boolean> {
  const secret = crypto.randomUUID();
  const [left, right] = await Promise.all([sign(a, secret), sign(b, secret)]);
  let difference = 0;
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

export async function isOwnerPassword(guess: unknown, password: string): Promise<boolean> {
  return typeof guess === 'string' && sameText(guess, password);
}

/** Where to go after signing in: a page of this site, never another one. */
export function safeNextPath(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) && !next.startsWith('/login') ? next : '/';
}

export function ownerPassword(): string | undefined {
  return process.env.OMNIX_OWNER_PASSWORD;
}

export async function createOwnerSession(secret: string): Promise<{ value: string; maxAge: number }> {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  return { value: `${expiresAt}.${await sign(String(expiresAt), secret)}`, maxAge: SESSION_TTL_SECONDS };
}

export async function verifyOwnerSession(value: string | undefined, secret: string): Promise<boolean> {
  if (!value) return false;
  const [expiresAtText, signature] = value.split('.');
  const expiresAt = Number(expiresAtText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000) || !signature) return false;
  return sameText(signature, await sign(expiresAtText, secret));
}

export const OWNER_SESSION_COOKIE = 'omnix_owner_session';
