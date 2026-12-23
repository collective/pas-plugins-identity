import { describe, expect, it } from 'vitest';
import { setAuthOnResponse } from '@plone/react-router';
import { handoffCookie, restartUrl } from '@plone-collective/identity-core';

import { loader } from './login-handoff';

const REQUEST = { returnUrl: 'http://127.0.0.1:8765/callback', state: 'xyz' };
const PENDING = handoffCookie(REQUEST).split(';')[0];

/**
 * The session cookie Aurora sets for a token.
 *
 * @param token The session token.
 * @returns The cookie, as a `Cookie` header carries it.
 */
async function session(token: string): Promise<string> {
  const answer = await setAuthOnResponse(new Response(), token);
  return answer.headers.get('Set-Cookie')!.split(';')[0];
}

/**
 * The loader's arguments for a visit with these cookies.
 *
 * @param cookies The cookies the browser sends.
 * @returns The arguments.
 */
function visit(...cookies: string[]) {
  return {
    request: new Request('http://site.example/@@identity/login-handoff', {
      headers: cookies.length ? { Cookie: cookies.join('; ') } : {},
    }),
    params: {},
    context: {},
  } as unknown as Parameters<typeof loader>[0];
}

/**
 * Run the loader where it is expected to redirect.
 *
 * @param args The loader's arguments.
 * @returns The redirect it threw.
 */
async function redirected(args: Parameters<typeof loader>[0]) {
  try {
    await loader(args);
  } catch (thrown) {
    return thrown as Response;
  }
  throw new Error('The loader did not redirect');
}

describe('the handoff page', () => {
  it('sends somebody with nothing pending home, forgetting any request', async () => {
    const answer = await redirected(visit(await session('a.b.c')));

    expect(answer.headers.get('Location')).toBe('/');
    expect(answer.headers.get('Set-Cookie')).toBe(handoffCookie());
  });

  it('sends somebody signed out on the way here to sign in again', async () => {
    const answer = await redirected(visit(PENDING));

    expect(answer.headers.get('Location')).toBe(restartUrl(REQUEST, '/login'));
  });

  it('serves the question with the request, the token and the site', async () => {
    const data = await loader(visit(PENDING, await session('a.b.c')));

    expect(data).toMatchObject({
      request: REQUEST,
      token: 'a.b.c',
      site: 'site.example',
    });
  });
});
