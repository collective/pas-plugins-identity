import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { action, clientsUrl, loader } from './clients-controlpanel';
import type { ActionRequest, ActionResult } from './clients-controlpanel';
import { fakeBackend, signedIn, signedInJson } from '../lib/testing';
import type { Held } from '../lib/testing';

/** What the action answers with: its result, a held refusal, or a redirect. */
type Answered = ActionResult & Held<ActionResult> & Response;

const PAGE = 'http://site.example/@@controlpanel/identity-clients';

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
 * Run the action as the page's fetcher submits it.
 *
 * @param request What the page asks for.
 * @returns What the action answered.
 */
async function act(request: ActionRequest): Promise<Answered> {
  return (await action({
    request: await signedInJson(PAGE, request),
    params: {},
    context: {},
  } as unknown as ActionArgs)) as unknown as Answered;
}

describe('clientsUrl', () => {
  it('addresses a view of the one page', () => {
    expect(clientsUrl('list')).toBe('/@@controlpanel/identity-clients');
    expect(clientsUrl('keys')).toBe(
      '/@@controlpanel/identity-clients?view=keys',
    );
    expect(clientsUrl('edit', 'a b')).toBe(
      '/@@controlpanel/identity-clients?view=edit&client=a+b',
    );
  });
});

describe('the clients page', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('serves the clients, their schema, the keys and the settings', async () => {
    fakeBackend({
      'GET /@identity-clients': () =>
        Response.json({
          items: [{ client_id: 'app' }],
          schema: { properties: {} },
        }),
      'GET /@identity-keys': () => Response.json({ items: [] }),
      'GET /@controlpanels/identity-clients': () =>
        Response.json({ data: { server_issuer: '' } }),
    });

    expect(await load(`${PAGE}?view=edit&client=app`)).toEqual({
      clients: [{ client_id: 'app' }],
      schema: { properties: {} },
      keys: { items: [] },
      settings: { data: { server_issuer: '' } },
      view: 'edit',
      client: 'app',
      done: null,
    });
  });

  it('shows the list for a view it does not have', async () => {
    fakeBackend({});

    expect((await load(`${PAGE}?view=nonsense`)).view).toBe('list');
  });

  it('tells a failed listing from an empty one', async () => {
    fakeBackend({});

    expect((await load()).clients).toBeNull();
  });
});

describe('the clients page actions', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hands back a registered client with its secret, never in a URL', async () => {
    const minted = { client_id: 'app', secret: 's3cr3t' };
    const received = fakeBackend({
      'POST /@identity-clients': () => Response.json(minted, { status: 201 }),
    });

    const result = await act({
      intent: 'create',
      values: { client_id: ' app ', title: 'App', scope: ['openid', ''] },
    });

    expect(result).toEqual({ intent: 'create', minted });
    expect(received[0].body).toMatchObject({
      client_id: 'app',
      public: false,
      scope: ['openid'],
    });
  });

  it('hands back a rotated secret', async () => {
    fakeBackend({
      'POST /@identity-clients/app/rotate-secret': () =>
        Response.json({ client_id: 'app', secret: 'new' }),
    });

    const result = await act({ intent: 'rotate-secret', client: 'app' });

    expect(result.minted?.secret).toBe('new');
  });

  it('edits only the fields the backend lets an edit change', async () => {
    const received = fakeBackend({
      'PATCH /@identity-clients/app': () => Response.json({}),
    });

    const answer = (await act({
      intent: 'update',
      client: 'app',
      values: { title: 'App', client_id: 'other', public: true },
    })) as Response;

    expect(answer.headers.get('Location')).toBe(
      '/@@controlpanel/identity-clients?done=saved',
    );
    expect(received[0].body).not.toHaveProperty('client_id');
    expect(received[0].body).not.toHaveProperty('public');
  });

  it('unregisters a client', async () => {
    fakeBackend({
      'DELETE /@identity-clients/app': () =>
        new Response(null, { status: 204 }),
    });

    const answer = (await act({ intent: 'delete', client: 'app' })) as Response;

    expect(answer.headers.get('Location')).toBe(
      '/@@controlpanel/identity-clients?done=deleted',
    );
  });

  it('rotates the signing key', async () => {
    fakeBackend({
      'POST /@identity-keys/rotate': () => Response.json({}),
    });

    expect(await act({ intent: 'rotate-key' })).toEqual({
      intent: 'rotate-key',
      rotated: true,
    });
  });

  it('saves the server settings, or keeps their errors on the form', async () => {
    fakeBackend({
      'PATCH /@controlpanels/identity-clients': (body) =>
        body.server_issuer
          ? new Response(null, { status: 204 })
          : Response.json(
              {
                message:
                  "[{'message': 'Required', 'field': 'server_issuer', 'error': 'ValidationError'}]",
              },
              { status: 400 },
            ),
    });

    const saved = (await act({
      intent: 'settings',
      values: { server_issuer: 'https://site.example' },
    })) as Response;
    const refused = await act({ intent: 'settings', values: {} });

    expect(saved.headers.get('Location')).toBe(
      '/@@controlpanel/identity-clients?done=saved',
    );
    expect(refused.data.refusal?.fields).toEqual({
      server_issuer: ['Required'],
    });
  });

  it("keeps a refused registration on the form with the backend's reason", async () => {
    fakeBackend({
      'POST /@identity-clients': () =>
        Response.json({ error: { message: 'Taken' } }, { status: 409 }),
    });

    const result = await act({
      intent: 'create',
      values: { client_id: 'app' },
    });

    expect(result.init?.status).toBe(400);
    expect(result.data.refusal).toEqual({ status: 409, message: 'Taken' });
  });
});
