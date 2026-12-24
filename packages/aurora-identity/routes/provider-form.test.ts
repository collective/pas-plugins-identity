import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { action, loader } from './provider-form';
import { fakeBackend, signedIn, signedInJson } from '../lib/testing';
import type { Held } from '../lib/testing';
import type { Refusal } from '../lib/admin';

const ADD = 'http://site.example/@@controlpanel/identity-providers/add';
const EDIT =
  'http://site.example/@@controlpanel/identity-providers/github/edit';

const PROVIDER = { id: 'github', driver: 'github', title: 'GitHub' };

type LoaderArgs = Parameters<typeof loader>[0];
type ActionArgs = Parameters<typeof action>[0];

/**
 * Submit the form.
 *
 * @param url The form's URL.
 * @param values The form store's values.
 * @param providerId The provider being edited, if any.
 * @returns What the action answered.
 */
async function submit(
  url: string,
  values: Record<string, unknown>,
  providerId?: string,
) {
  return action({
    request: await signedInJson(url, values),
    params: providerId ? { providerId } : {},
    context: {},
  } as unknown as ActionArgs);
}

describe('the provider form', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('serves the schema, the drivers and the provider being edited', async () => {
    fakeBackend({
      'GET /@identity-providers': () =>
        Response.json({ items: [PROVIDER], schema: { properties: {} } }),
      'GET /@identity-drivers': () =>
        Response.json({ items: [{ id: 'github' }] }),
    });

    const data = await loader({
      request: await signedIn(EDIT),
      params: { providerId: 'github' },
      context: {},
    } as unknown as LoaderArgs);

    expect(data).toEqual({
      editing: 'github',
      served: { properties: {} },
      drivers: [{ id: 'github' }],
      provider: PROVIDER,
    });
  });

  it('serves no provider for an id nobody has', async () => {
    fakeBackend({
      'GET /@identity-providers': () => Response.json({ items: [PROVIDER] }),
    });

    const data = await loader({
      request: await signedIn(EDIT),
      params: { providerId: 'nobody' },
      context: {},
    } as unknown as LoaderArgs);

    expect(data.provider).toBeNull();
    expect(data.served).toEqual({});
  });

  it('tells a failed listing from a missing schema', async () => {
    fakeBackend({});

    const data = await loader({
      request: await signedIn(ADD),
      params: {},
      context: {},
    } as unknown as LoaderArgs);

    expect(data.served).toBeNull();
  });

  it('creates a provider from the form, its settings under config', async () => {
    const received = fakeBackend({
      'POST /@identity-providers': () => Response.json({}, { status: 201 }),
    });

    const answer = (await submit(ADD, {
      id: ' github ',
      driver: 'github',
      title: 'GitHub',
      enabled: true,
      config: { client_id: 'abc' },
      propertymap: [{ '@id': 'r', claim: 'login', field: 'username' }],
    })) as Response;

    expect(answer.headers.get('Location')).toBe(
      '/@@controlpanel/identity-providers?done=saved',
    );
    expect(received[0].body).toMatchObject({
      id: 'github',
      driver: 'github',
      config: { client_id: 'abc' },
      propertymap: { login: 'username' },
      show_in_login: false,
    });
  });

  it('edits a provider without sending its id', async () => {
    const received = fakeBackend({
      'PATCH /@identity-providers/github': () =>
        new Response(null, { status: 204 }),
    });

    await submit(EDIT, { id: 'github', title: 'Renamed' }, 'github');

    expect(received[0].method).toBe('PATCH');
    expect(received[0].body).not.toHaveProperty('id');
    expect(received[0].body).toMatchObject({ title: 'Renamed' });
  });

  it("keeps the form open with the backend's reason", async () => {
    fakeBackend({
      'POST /@identity-providers': () =>
        Response.json(
          { error: { type: 'Invalid style', message: 'Not an SVG' } },
          { status: 400 },
        ),
    });

    const answer = (await submit(ADD, {
      id: 'x',
      driver: 'github',
    })) as unknown as Held<{ refusal: Refusal }>;

    expect(answer.init?.status).toBe(400);
    expect(answer.data.refusal).toEqual({ status: 400, message: 'Not an SVG' });
  });
});
