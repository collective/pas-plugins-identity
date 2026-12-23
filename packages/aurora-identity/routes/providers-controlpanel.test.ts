import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { action, loader } from './providers-controlpanel';
import { fakeBackend, signedIn } from '../lib/testing';

const PAGE = 'http://site.example/@@controlpanel/identity-providers';

const PROVIDER = {
  '@id': 'x',
  id: 'github',
  driver: 'github',
  title: 'GitHub',
  enabled: true,
  show_in_login: true,
  config: {},
  propertymap: {},
  groupmap: {},
};

type LoaderArgs = Parameters<typeof loader>[0];
type ActionArgs = Parameters<typeof action>[0];

/**
 * Run the loader for a visit to the page.
 *
 * @param url The page's URL.
 * @returns What the loader answered.
 */
async function load(url = PAGE) {
  return loader({
    request: await signedIn(url),
    params: {},
    context: {},
  } as unknown as LoaderArgs);
}

/**
 * Run the action with a form, as the table's buttons submit it.
 *
 * @param fields The form's fields.
 * @returns What the action answered.
 */
async function act(fields: Record<string, string>) {
  return action({
    request: await signedIn(PAGE, {
      method: 'POST',
      body: new URLSearchParams(fields),
    }),
    params: {},
    context: {},
  } as unknown as ActionArgs);
}

describe('the providers list', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('serves the providers, the export permission and the drivers', async () => {
    fakeBackend({
      'GET /@identity-providers': () =>
        Response.json({ items: [PROVIDER], can_export: true }),
      'GET /@identity-drivers': () =>
        Response.json({ items: [{ id: 'github' }] }),
      'GET /@controlpanels/identity-providers': () =>
        Response.json({ data: { callback_url: 'https://site.example/cb' } }),
    });

    expect(await load()).toEqual({
      providers: [PROVIDER],
      canExport: true,
      hasDrivers: true,
      noCallback: false,
      done: null,
    });
  });

  it('warns when the settings were read and name no callback URL', async () => {
    fakeBackend({
      'GET /@identity-providers': () => Response.json({ items: [] }),
      'GET /@controlpanels/identity-providers': () =>
        Response.json({ data: { callback_url: '' } }),
    });

    expect((await load()).noCallback).toBe(true);
  });

  it('does not warn when the settings could not be read', async () => {
    // A failed read is not a missing URL: the page says nothing it does not
    // know.
    fakeBackend({
      'GET /@identity-providers': () => Response.json({ items: [] }),
    });

    expect((await load()).noCallback).toBe(false);
  });

  it('tells a failed listing from an empty one', async () => {
    fakeBackend({});

    const data = await load();

    expect(data.providers).toBeNull();
    expect(data.hasDrivers).toBe(false);
  });

  it('reports what a form route did, and nothing else', async () => {
    fakeBackend({});

    expect((await load(`${PAGE}?done=saved`)).done).toBe('saved');
    expect((await load(`${PAGE}?done=hacked`)).done).toBeNull();
  });
});

describe('the providers list actions', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('saves a new order whole, as the backend takes it', async () => {
    const received = fakeBackend({
      'PATCH /@identity-providers': () => new Response(null, { status: 204 }),
    });

    const result = await act({
      intent: 'reorder',
      order: JSON.stringify(['b', 'a']),
    });

    expect(result).toEqual({ intent: 'reorder' });
    expect(received[0]).toMatchObject({
      method: 'PATCH',
      body: { order: ['b', 'a'] },
    });
  });

  it('says why a reorder was refused', async () => {
    fakeBackend({
      'PATCH /@identity-providers': () =>
        Response.json({ error: { message: 'Unknown id' } }, { status: 400 }),
    });

    const result = await act({ intent: 'reorder', order: '["x"]' });

    expect(result.refusal).toEqual({ status: 400, message: 'Unknown id' });
  });

  it('deletes a provider', async () => {
    const received = fakeBackend({
      'DELETE /@identity-providers/github': () =>
        new Response(null, { status: 204 }),
    });

    expect(await act({ intent: 'delete', provider: 'github' })).toEqual({
      intent: 'delete',
      provider: 'github',
      deleted: true,
    });
    expect(received).toHaveLength(1);
  });

  it("answers a connection test with the backend's check", async () => {
    const check = {
      ok: true,
      token_endpoint: 'https://idp/token',
      has_jwks: true,
    };
    fakeBackend({
      'POST /@identity-providers/github/test-connection': () =>
        Response.json(check),
    });

    expect((await act({ intent: 'test', provider: 'github' })).check).toEqual(
      check,
    );
  });

  it('exports every provider, or one', async () => {
    const exported = { '@id': 'x', filename: 'p.xml', xml: '<registry/>' };
    fakeBackend({
      'GET /@identity-providers/@export': () => Response.json(exported),
      'GET /@identity-providers/github/export': () =>
        Response.json({ ...exported, provider: 'github' }),
    });

    expect((await act({ intent: 'export' })).exported).toEqual(exported);
    expect(
      (await act({ intent: 'export', provider: 'github' })).exported?.provider,
    ).toBe('github');
  });

  it('refuses an action it does not know', async () => {
    const received = fakeBackend({});

    expect((await act({ intent: 'drop-tables' })).refusal?.status).toBe(400);
    expect(received).toHaveLength(0);
  });
});
