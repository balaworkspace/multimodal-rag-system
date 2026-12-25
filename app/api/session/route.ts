import { NextRequest, NextResponse } from 'next/server';
import { isDemoAvailable } from '@/lib/demo';
import {
  DEMO_SESSION_SECONDS,
  SESSION_COOKIE,
  SESSION_SECONDS,
  createSessionToken,
  isCorrectPassword,
  type Role,
} from '@/lib/session';

/** Signs in with the shared password, or to the read-only demo with { demo: true }. */
export async function POST(request: NextRequest) {
  if (!process.env.APP_PASSWORD) {
    return NextResponse.json(
      { error: 'No password has been set up yet. Add APP_PASSWORD to the environment variables, then restart or redeploy.' },
      { status: 500 },
    );
  }

  const body = await request.json().catch(() => null);
  const role: Role = body?.demo === true ? 'demo' : 'owner';
  if (role === 'demo') {
    if (!(await isDemoAvailable())) {
      return NextResponse.json({ error: 'The demo is switched off right now.' }, { status: 403 });
    }
  } else if (!isCorrectPassword(body?.password)) {
    return NextResponse.json({ error: 'Wrong password. Please try again.' }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, createSessionToken(role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: role === 'demo' ? DEMO_SESSION_SECONDS : SESSION_SECONDS,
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
