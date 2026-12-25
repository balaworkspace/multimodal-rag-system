import { NextResponse } from 'next/server';

/** An error whose message is safe and useful to show to the person using the app. */
export class UserFacingError extends Error {
  constructor(message: string, readonly status: number = 400) {
    super(message);
    this.name = 'UserFacingError';
  }
}

/** Turns anything thrown in a route into a JSON response, keeping unexpected details in the server log. */
export function errorResponse(error: unknown, fallbackMessage: string) {
  if (error instanceof UserFacingError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(fallbackMessage, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
