import { describe, expect, it } from 'vitest';
import { HANDOFF_COOKIE, handoffCookie } from '@plone-collective/identity-core';

import { landingFor, loginHandoff, pendingHandoffOf } from './handoff';
import { HANDOFF_PATH } from './paths';

const LOOPBACK = 'http://127.0.0.1:8765/callback';
const PENDING = handoffCookie({ returnUrl: LOOPBACK, state: 'xyz' }).split(
  ';',
)[0];

/**
 * A request for a page, with cookies.
 *
 * @param path The path and query.
 * @param cookie The `Cookie` header, if any.
 * @returns The request.
 */
function requestFor(path: string, cookie?: string): Request {
  return new Request(`http://localhost:3000${path}`, {
    headers: cookie ? { Cookie: cookie } : {},
  });
}

describe('pendingHandoffOf', () => {
  it('reads the request out of the Cookie header', () => {
    expect(pendingHandoffOf(requestFor('/', `a=1; ${PENDING}`))).toEqual({
      returnUrl: LOOPBACK,
      state: 'xyz',
    });
  });

  it('is nothing without one', () => {
    expect(pendingHandoffOf(requestFor('/'))).toBeNull();
  });
});

describe('landingFor', () => {
  it('lands on the handoff page while a request is pending', () => {
    expect(landingFor(requestFor('/login', PENDING), '/news')).toBe(
      HANDOFF_PATH,
    );
  });

  it('lands where the sign-in was going otherwise', () => {
    expect(landingFor(requestFor('/login'), '/news')).toBe('/news');
  });
});

describe('loginHandoff', () => {
  const asking = `/login?${new URLSearchParams({
    return_url: LOOPBACK,
    state: 'xyz',
  })}`;

  it('keeps a loopback request until the consent page', () => {
    const { cookie, starts } = loginHandoff(requestFor(asking));

    expect(starts).toBe(true);
    expect(cookie).toMatch(new RegExp(`^${HANDOFF_COOKIE}=`));
    expect(cookie).toMatch(/Max-Age=1800/);
  });

  it('keeps nothing for a request without its state', () => {
    const query = `/login?return_url=${encodeURIComponent(LOOPBACK)}`;

    expect(loginHandoff(requestFor(query))).toEqual({
      cookie: null,
      starts: false,
    });
  });

  it('forgets an abandoned request on an ordinary visit', () => {
    expect(loginHandoff(requestFor('/login', PENDING))).toEqual({
      cookie: handoffCookie(),
      starts: false,
    });
  });

  it('keeps it when the callback sends somebody back to the options', () => {
    // `?choose` is the same request, after a sign-in failed.
    expect(loginHandoff(requestFor('/login?choose', PENDING))).toEqual({
      cookie: null,
      starts: false,
    });
  });

  it('says nothing on an ordinary visit with nothing pending', () => {
    expect(loginHandoff(requestFor('/login'))).toEqual({
      cookie: null,
      starts: false,
    });
  });
});
