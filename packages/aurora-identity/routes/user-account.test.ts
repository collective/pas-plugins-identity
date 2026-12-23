import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { loader } from './user-account';
import { fakeBackend, signedIn, thrown } from '../lib/testing';

const ACCOUNT = {
  '@id': 'x',
  userid: 'team/alice',
  fullname: 'Alice Liddell',
  profile_url: null,
  identities: [],
  emails: [],
  last_authenticated: null,
  events_total: 0,
  events: [],
};

type LoaderArgs = Parameters<typeof loader>[0];

/**
 * Run the loader for a visit to one user's account.
 *
 * @param userid The route parameter, as the router hands it over.
 * @returns What the loader answered.
 */
async function load(userid: string) {
  return loader({
    request: await signedIn(
      `http://site.example/@@controlpanel/users/${userid}/account`,
    ),
    params: { userid },
    context: {},
  } as unknown as LoaderArgs);
}

describe('the user account page', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the account the route names, decoding what the router left escaped', async () => {
    const received = fakeBackend({
      'GET /@user-account/team%2Falice': () => Response.json(ACCOUNT),
    });

    expect(await load('team%2Falice')).toEqual({
      userid: 'team/alice',
      account: ACCOUNT,
      failed: false,
    });
    expect(received.map((r) => r.path)).toEqual([
      '/@user-account/team%2Falice',
    ]);
  });

  it('says it could not be read when the backend refuses', async () => {
    fakeBackend({
      'GET /@user-account/bob': () =>
        Response.json({ message: 'Forbidden' }, { status: 403 }),
    });

    expect(await load('bob')).toEqual({
      userid: 'bob',
      account: null,
      failed: true,
    });
  });

  it('sends somebody whose session ended to sign in, and back here', async () => {
    fakeBackend({
      'GET /@user-account/bob': () => new Response(null, { status: 401 }),
    });

    const redirect = await thrown(() => load('bob'));

    expect(redirect.headers.get('Location')).toBe(
      `/login?came_from=${encodeURIComponent('/@@controlpanel/users/bob/account')}`,
    );
  });
});
