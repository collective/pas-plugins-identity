import { describe, expect, it } from 'vitest';

import {
  IDENTITY_PAGES,
  isUnder,
  NAMESPACED_PAGES,
  namespacedPaths,
  PLACED_PAGES,
} from './pages';

describe('namespacedPaths', () => {
  it('puts every namespaced page under the prefix', () => {
    expect(namespacedPaths('/identity')).toEqual({
      signInMethods: '/identity/sign-in-methods',
      applications: '/identity/applications',
      confirmEmail: '/identity/confirm-email',
      completeProfile: '/identity/complete-profile',
      firstLogin: '/identity/first-login',
      loginHandoff: '/identity/login-handoff',
    });
  });

  it('takes Aurora’s prefix as it is', () => {
    expect(namespacedPaths('/@@identity').signInMethods).toBe(
      '/@@identity/sign-in-methods',
    );
  });
});

describe('IDENTITY_PAGES', () => {
  it('names every page once', () => {
    expect(new Set(IDENTITY_PAGES).size).toBe(IDENTITY_PAGES.length);
    expect(IDENTITY_PAGES).toHaveLength(
      Object.keys(NAMESPACED_PAGES).length + PLACED_PAGES.length,
    );
  });
});

describe('isUnder', () => {
  it.each([
    ['/identity/applications', true],
    ['/identity/applications/', true],
    ['/identity/applications/x', true],
    // A path that only starts the same is another page.
    ['/identity/applications2', false],
    ['/identity', false],
  ])('%s is under /identity/applications: %s', (path, expected) => {
    expect(isUnder(path, '/identity/applications')).toBe(expected);
  });
});
