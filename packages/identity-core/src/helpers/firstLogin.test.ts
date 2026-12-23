import { afterEach, describe, expect, it } from 'vitest';

import { afterLogin, toAppPath } from './firstLogin';
import { namespacedPaths } from './pages';
import { takeReturn } from './profileGate';
import type { MyProfile } from '../types';

function profile(overrides: Partial<MyProfile> = {}): MyProfile {
  return {
    '@id': 'http://backend:8080/Plone/@my-profile',
    userid: 'alice-userid',
    profile: 'http://backend:8080/Plone/identity-profiles/alice-userid',
    review_state: 'incomplete',
    missing: [],
    ...overrides,
  };
}

describe('toAppPath', () => {
  it('strips a configured backend base', () => {
    expect(
      toAppPath(
        'http://backend:8080/Plone/identity-profiles/alice',
        'http://backend:8080/Plone',
      ),
    ).toBe('/identity-profiles/alice');
  });

  it('strips the origin when there is no configured base', () => {
    expect(toAppPath('https://example.com/identity-profiles/alice')).toBe(
      '/identity-profiles/alice',
    );
  });

  it('leaves an already relative path alone', () => {
    expect(toAppPath('/identity-profiles/alice')).toBe(
      '/identity-profiles/alice',
    );
  });

  it('adds the leading slash a relative answer may lack', () => {
    expect(toAppPath('identity-profiles/alice')).toBe(
      '/identity-profiles/alice',
    );
  });

  it('handles an origin with nothing after it', () => {
    expect(toAppPath('https://example.com')).toBe('/');
  });

  it('treats an empty URL as the site root', () => {
    expect(toAppPath('')).toBe('/');
  });
});

describe('afterLogin', () => {
  const PATHS = namespacedPaths('/identity');

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it('diverts a user whose profile is incomplete to say what is missing', () => {
    // The page the gate sends them to as well, which names the missing
    // fields and links to the edit form.
    expect(afterLogin(profile(), '/news', PATHS)).toBe(
      '/identity/complete-profile',
    );
  });

  it('parks where they were going', () => {
    afterLogin(profile(), '/news', PATHS);

    expect(takeReturn()).toBe('/news');
  });

  it('leaves a completed profile alone', () => {
    expect(
      afterLogin(profile({ review_state: 'complete' }), '/news', PATHS),
    ).toBe('/news');
  });

  it('does not divert a deactivated profile', () => {
    // Diverting here would send somebody to a Profile they cannot even view.
    expect(
      afterLogin(profile({ review_state: 'deactivated' }), '/news', PATHS),
    ).toBe('/news');
  });

  it('carries on when the user has no profile', () => {
    expect(
      afterLogin(
        profile({ profile: null, review_state: null }),
        '/news',
        PATHS,
      ),
    ).toBe('/news');
  });

  it('carries on in a site without the extra installed', () => {
    expect(afterLogin(null, '/news', PATHS)).toBe('/news');
  });

  it('carries on before the answer has loaded', () => {
    expect(afterLogin(undefined, '/news', PATHS)).toBe('/news');
  });

  it('sends a user held only for an address confirmation to be asked', () => {
    // The edit form has no way to give that answer.
    expect(afterLogin(profile({ confirm_email: true }), '/news', PATHS)).toBe(
      '/identity/confirm-email',
    );
  });

  it('sends a user with fields missing as well to those first', () => {
    expect(
      afterLogin(
        profile({ confirm_email: true, missing: ['fullname'] }),
        '/news',
        PATHS,
      ),
    ).toBe('/identity/complete-profile');
  });
});
