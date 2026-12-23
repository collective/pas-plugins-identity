import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { action, loader } from './providers-settings';
import { fakeBackend, signedIn, signedInJson } from '../lib/testing';
import type { Held } from '../lib/testing';
import type { Refusal } from '../lib/admin';

const PAGE = 'http://site.example/@@controlpanel/identity-providers/settings';

type LoaderArgs = Parameters<typeof loader>[0];
type ActionArgs = Parameters<typeof action>[0];

describe('the providers settings', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('serves the configlet', async () => {
    const settings = {
      '@id': 'x',
      schema: { fieldsets: [], properties: {} },
      data: { callback_url: '' },
    };
    fakeBackend({
      'GET /@controlpanels/identity-providers': () => Response.json(settings),
    });

    const data = await loader({
      request: await signedIn(PAGE),
      params: {},
      context: {},
    } as unknown as LoaderArgs);

    expect(data).toEqual({ settings, failure: null });
  });

  it("says why the configlet could not be read, in the backend's words", async () => {
    fakeBackend({
      'GET /@controlpanels/identity-providers': () =>
        Response.json({ message: 'ComponentLookupError' }, { status: 500 }),
    });

    const data = await loader({
      request: await signedIn(PAGE),
      params: {},
      context: {},
    } as unknown as LoaderArgs);

    expect(data).toEqual({ settings: null, failure: 'ComponentLookupError' });
  });

  it('goes back to the providers once saved', async () => {
    fakeBackend({
      'PATCH /@controlpanels/identity-providers': () =>
        new Response(null, { status: 204 }),
    });

    const answer = (await action({
      request: await signedInJson(PAGE, { callback_url: 'https://x/cb' }),
      params: {},
      context: {},
    } as unknown as ActionArgs)) as Response;

    expect(answer.headers.get('Location')).toBe(
      '/@@controlpanel/identity-providers?done=saved',
    );
  });

  it('puts the errors the backend named on their fields', async () => {
    fakeBackend({
      'PATCH /@controlpanels/identity-providers': () =>
        Response.json(
          {
            message:
              "[{'message': 'Not a URL', 'field': 'callback_url', 'error': 'ValidationError'}]",
          },
          { status: 400 },
        ),
    });

    const answer = (await action({
      request: await signedInJson(PAGE, { callback_url: 'nope' }),
      params: {},
      context: {},
    } as unknown as ActionArgs)) as unknown as Held<{ refusal: Refusal }>;

    expect(answer.init?.status).toBe(400);
    expect(answer.data.refusal.fields).toEqual({ callback_url: ['Not a URL'] });
  });
});
