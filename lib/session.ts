import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

export const SESSION_COOKIE = 'rag_session';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

let cachedKey: { password: string; key: Buffer } | undefined;

/** The signing key comes from the password, so changing APP_PASSWORD signs everyone out. */
function signingKey(password: string): Buffer {
  if (cachedKey?.password !== password) {
    cachedKey = { password, key: scryptSync(password, 'rag-session', 32) };
  }
  return cachedKey.key;
}

function sign(value: string, password: string): string {
  return createHmac('sha256', signingKey(password)).update(value).digest('base64url');
}

/** Compares two strings without revealing, through timing, how much of them matched. */
function safeEqual(a: string, b: string): boolean {
  const digest = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function isCorrectPassword(input: unknown): boolean {
  const password = process.env.APP_PASSWORD;
  return Boolean(password) && typeof input === 'string' && safeEqual(input, password!);
}

export function createSessionToken(): string {
  const password = process.env.APP_PASSWORD;
  if (!password) throw new Error('APP_PASSWORD is not set');

  const expiresAt = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expiresAt}.${sign(expiresAt, password)}`;
}

/** False when APP_PASSWORD is missing, so a misconfigured site stays locked instead of open. */
export function hasValidSession(request: NextRequest): boolean {
  const password = process.env.APP_PASSWORD;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!password || !token) return false;

  const [expiresAt, signature = ''] = token.split('.');
  return safeEqual(signature, sign(expiresAt, password)) && Number(expiresAt) > Date.now();
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: 'Your session has ended. Please sign in again.' }, { status: 401 });
}
