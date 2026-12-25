import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

export const SESSION_COOKIE = 'rag_session';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;
export const DEMO_SESSION_SECONDS = 2 * 60 * 60;

/** The owner signed in with the password. Demo visitors did not, and may only read demo files. */
export type Role = 'owner' | 'demo';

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

export function createSessionToken(role: Role): string {
  const password = process.env.APP_PASSWORD;
  if (!password) throw new Error('APP_PASSWORD is not set');

  // The role is part of what gets signed, so a demo token can't be edited into an owner token
  const seconds = role === 'demo' ? DEMO_SESSION_SECONDS : SESSION_SECONDS;
  const payload = `${role}:${Date.now() + seconds * 1000}`;
  return `${payload}.${sign(payload, password)}`;
}

/** Null when signed out, and when APP_PASSWORD is missing, so a misconfigured site stays locked. */
export function readSessionToken(token: string | undefined): Role | null {
  const password = process.env.APP_PASSWORD;
  if (!password || !token) return null;

  const [payload, signature = ''] = token.split('.');
  if (!safeEqual(signature, sign(payload, password))) return null;

  const [role, expiresAt] = payload.split(':');
  if (!(Number(expiresAt) > Date.now())) return null;
  return role === 'owner' || role === 'demo' ? role : null;
}

export function getRole(request: NextRequest): Role | null {
  return readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: 'Your session has ended. Please sign in again.' }, { status: 401 });
}

/** For routes that change data. Returns the response to send back, or null if the owner is signed in. */
export function rejectUnlessOwner(request: NextRequest) {
  const role = getRole(request);
  if (role === 'owner') return null;
  if (role === null) return unauthorizedResponse();
  return NextResponse.json({ error: 'The demo is read-only.' }, { status: 403 });
}
