import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_SECONDS, createSessionToken, isCorrectPassword } from '@/lib/session';

/** Signs in with the shared password. */
export async function POST(request: NextRequest) {
  if (!process.env.APP_PASSWORD) {
    return NextResponse.json(
      { error: 'No password has been set up yet. Add APP_PASSWORD to the environment variables, then restart or redeploy.' },
      { status: 500 },
    );
  }

  const body = await request.json().catch(() => null);
  if (!isCorrectPassword(body?.password)) {
    return NextResponse.json({ error: 'Wrong password. Please try again.' }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_SECONDS,
    path: '/',
  });
  return response;
}

/** Signs out. */
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
