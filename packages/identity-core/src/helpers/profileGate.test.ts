import { describe, expect, it } from 'vitest';

import {
  editPath,
  exemptPaths,
  gateTarget,
  handedOverReturn,
  holdTarget,
  isHeld,
} from './profileGate';
import type { GateOptions, GatePaths } from './profileGate';
import { namespacedPaths } from './pages';
import type { MyProfile } from '../types';

const PROFILE_URL = 'http://backend:8080/Plone/identity-profiles/alice';

/** Volto's pages, as its add-on places them. */
const PATHS: GatePaths = {
  ...namespacedPaths('/identity'),
  login: '/login',
  callback: '/login-identity',
  oauthConsent: '/oauth-consent',
};

const CONFIRM_EMAIL_PATH = PATHS.confirmEmail;
const COMPLETE_PROFILE_PATH = PATHS.completeProfile;

function profile(overrides: Partial<MyProfile> = {}): MyProfile {
  return {
    '@id': 'http://backend:8080/Plone/@my-profile',
    userid: 'alice',
    profile: PROFILE_URL,
    review_state: 'incomplete',
    missing: [],
    ...overrides,
  };
}

describe('editPath', () => {
  it('is the profile path with /edit on it', () => {
    expect(editPath(PROFILE_URL, 'http://backend:8080/Plone')).toBe(
      '/identity-profiles/alice/edit',
    );
  });
});

describe('isHeld', () => {
  it('holds an incomplete profile', () => {
    expect(isHeld(profile())).toBe(true);
  });

  it.each(['complete', 'deactivated', null])('does not hold %s', (state) => {
    expect(isHeld(profile({ review_state: state as any }))).toBe(false);
  });

  it('does not hold a user without a profile', () => {
    expect(isHeld(profile({ profile: null }))).toBe(false);
    expect(isHeld(null)).toBe(false);
  });
});

describe('holdTarget', () => {
  it('asks for the missing fields', () => {
    expect(holdTarget(profile(), PATHS)).toBe(COMPLETE_PROFILE_PATH);
  });

  it('asks for the address when that is all that is missing', () => {
    expect(holdTarget(profile({ confirm_email: true }), PATHS)).toBe(
      CONFIRM_EMAIL_PATH,
    );
  });
});

describe('exemptPaths', () => {
  it('names the frontend’s own pages', () => {
    expect(exemptPaths(PATHS)).toEqual([
      '/login',
      '/login-identity',
      '/logout',
      '/identity/first-login',
      '/oauth-consent',
    ]);
  });
});

describe('gateTarget', () => {
  const api = 'http://backend:8080/Plone';
  // Volto's: the gate is the same in Aurora, with Aurora's paths and form.
  const OPTIONS: GateOptions = {
    paths: PATHS,
    editPath: (url) => editPath(url, api),
    apiPath: api,
  };
  const gate = (p: MyProfile | null | undefined, path: string) =>
    gateTarget(p, path, OPTIONS);

  it('sends an incomplete profile to the page that says what is missing', () => {
    expect(gate(profile(), '/news')).toBe(COMPLETE_PROFILE_PATH);
  });

  it('does not gate the page it sends people to', () => {
    expect(gate(profile(), COMPLETE_PROFILE_PATH)).toBe(null);
  });

  it('follows the frontend’s own edit form', () => {
    // Aurora's form is `/@@edit` and the profile's path, not beneath it.
    const aurora: GateOptions = {
      paths: { ...PATHS, ...namespacedPaths('/@@identity') },
      editPath: (url) => `/@@edit${new URL(url).pathname.slice(6)}`,
    };

    expect(
      gateTarget(profile(), '/@@edit/identity-profiles/alice', aurora),
    ).toBe(null);
    expect(gateTarget(profile(), '/news', aurora)).toBe(
      '/@@identity/complete-profile',
    );
  });

  it('lets a complete profile through', () => {
    expect(gate(profile({ review_state: 'complete' }), '/news')).toBe(null);
  });

  it('lets a deactivated profile through', () => {
    // Being deactivated is not something the user can fix by filling a form
    // in, and holding them on one would be a loop with no exit at all.
    expect(gate(profile({ review_state: 'deactivated' }), '/news')).toBe(null);
  });

  it('lets a user with no profile through', () => {
    expect(gate(profile({ profile: null }), '/news')).toBe(null);
  });

  it('lets a site without the extra through', () => {
    expect(gate(profile({ profile: null, review_state: null }), '/news')).toBe(
      null,
    );
  });

  it('does nothing before the answer has arrived', () => {
    expect(gate(null, '/news')).toBe(null);
    expect(gate(undefined, '/news')).toBe(null);
  });

  it('does not gate the edit form it redirects to', () => {
    // The loop this whole function exists to avoid.
    expect(gate(profile(), '/identity-profiles/alice/edit')).toBe(null);
  });

  it('does not gate the profile itself', () => {
    expect(gate(profile(), '/identity-profiles/alice')).toBe(null);
  });

  it('does not gate anything beneath the profile', () => {
    // The edit form loads widgets and vocabularies against paths under it,
    // and saving bounces the user to the profile's own view.
    expect(gate(profile(), '/identity-profiles/alice/@@images/image')).toBe(
      null,
    );
  });

  it('does not gate another user profile whose path merely starts the same', () => {
    // `/identity-profiles/alice2` starts with `/identity-profiles/alice`, and
    // a naive prefix test would let somebody sit on a stranger's profile
    // instead of filling in their own.
    expect(gate(profile(), '/identity-profiles/alice2')).toBe(
      COMPLETE_PROFILE_PATH,
    );
  });

  it.each([
    '/login',
    '/login-identity',
    '/logout',
    '/identity/first-login',
    '/oauth-consent',
  ])('does not gate %s', (path) => {
    expect(gate(profile(), path)).toBe(null);
  });

  it('does not gate a route beneath an exempt one', () => {
    expect(gate(profile(), '/identity/first-login?return_url=/news')).toBe(
      COMPLETE_PROFILE_PATH,
    );
    expect(gate(profile(), '/logout/anything')).toBe(null);
  });

  it('treats an empty path as the front page', () => {
    expect(gate(profile(), '')).toBe(COMPLETE_PROFILE_PATH);
  });

  describe('a profile held only for an address confirmation', () => {
    // The edit form cannot give one, so holding somebody there is a loop.
    const waiting = () => profile({ confirm_email: true, missing: [] });

    it('is sent to be asked', () => {
      expect(gate(waiting(), '/news')).toBe(CONFIRM_EMAIL_PATH);
    });

    it('is left alone on the page that asks', () => {
      expect(gate(waiting(), CONFIRM_EMAIL_PATH)).toBe(null);
    });

    it.each(['/identity-profiles/alice', '/identity-profiles/alice/edit'])(
      'is sent on from %s, which cannot answer',
      (path) => {
        expect(gate(waiting(), path)).toBe(CONFIRM_EMAIL_PATH);
      },
    );

    it('still passes the exempt routes', () => {
      expect(gate(waiting(), '/logout')).toBe(null);
    });

    it('fills its missing fields in first', () => {
      // From the confirmation page too: those are what the form is for, and
      // the question is still waiting once the form is saved.
      const both = profile({ confirm_email: true, missing: ['fullname'] });

      expect(gate(both, '/news')).toBe(COMPLETE_PROFILE_PATH);
      expect(gate(both, CONFIRM_EMAIL_PATH)).toBe(COMPLETE_PROFILE_PATH);
    });
  });
});

describe('handedOverReturn', () => {
  // The backend's authorization endpoint pauses its request at the profile
  // form and hands the request to resume over in the query string. Honouring
  // it is a real navigation, so an unchecked value here is an open redirect:
  // a link to somebody's profile carrying a `return_url` would bounce a
  // signed-in user anywhere.

  it('takes a site-relative path', () => {
    expect(
      handedOverReturn('?identity_resume=%2F%40%40oauth-authorize%3Fx%3D1'),
    ).toBe('/@@oauth-authorize?x=1');
  });

  it('is nothing when there is none', () => {
    expect(handedOverReturn('')).toBe(null);
    expect(handedOverReturn('?other=1')).toBe(null);
    // Volto's own parameter is not ours, and taking it would fight the
    // edit form for the same navigation.
    expect(handedOverReturn('?return_url=%2Fnews')).toBe(null);
  });

  it('refuses a protocol-relative target', () => {
    // "//evil.example" is not site-relative, however much it looks it.
    expect(handedOverReturn('?identity_resume=%2F%2Fevil.example%2Fx')).toBe(
      null,
    );
  });

  it('refuses another origin', () => {
    expect(
      handedOverReturn('?identity_resume=https%3A%2F%2Fevil.example%2Fx'),
    ).toBe(null);
  });
});
