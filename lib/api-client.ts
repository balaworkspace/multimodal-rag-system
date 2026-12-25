/** Calls one of our API routes. If it fails, throws an Error with a message that can be shown on screen. */
export async function callApi(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  if (response.ok) return response;

  // The session has ended. On the login form itself, a 401 just means a wrong password.
  if (response.status === 401 && path !== '/api/session') {
    window.location.assign('/login');
  }

  const body = await response.json().catch(() => null);
  throw new Error(body?.error ?? 'Something went wrong. Please try again.');
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
