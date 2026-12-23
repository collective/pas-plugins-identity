import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { adminCall, jsonOf, refusalOf, saveConfiglet } from './admin';
import { fakeBackend, thrown } from './testing';

const SITE = 'http://site.example/@@controlpanel/identity-providers';

describe('adminCall', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the session as a bearer token', async () => {
    fakeBackend({ 'GET /@identity-providers': () => Response.json({}) });

    await adminCall(
      new Request(SITE),
      '/@identity-providers',
      { token: 't' },
      '/',
    );

    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer t',
    );
  });

  it('sends somebody whose session ended to sign in, and back', async () => {
    fakeBackend({
      'GET /@identity-providers': () => new Response(null, { status: 401 }),
    });

    const answer = await thrown(() =>
      adminCall(
        new Request(SITE),
        '/@identity-providers',
        { token: 't' },
        '/@@controlpanel/identity-providers',
      ),
    );

    expect(answer.headers.get('Location')).toBe(
      '/login?came_from=%2F%40%40controlpanel%2Fidentity-providers',
    );
  });

  it('answers null when the backend cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed');
      }),
    );

    expect(
      await adminCall(
        new Request(SITE),
        '/@identity-providers',
        { token: 't' },
        '/',
      ),
    ).toBeNull();
  });
});

describe('jsonOf', () => {
  it('reads a successful answer', async () => {
    expect(await jsonOf(Response.json({ a: 1 }))).toEqual({ a: 1 });
  });

  it('is null for a refusal or no answer', async () => {
    expect(await jsonOf(Response.json({}, { status: 403 }))).toBeNull();
    expect(await jsonOf(null)).toBeNull();
  });
});

describe('refusalOf', () => {
  it("reads the add-on's own error body", async () => {
    const answer = Response.json(
      { error: { type: 'Invalid style', message: 'Not an SVG' } },
      { status: 400 },
    );

    expect(await refusalOf(answer)).toEqual({
      status: 400,
      message: 'Not an SVG',
    });
  });

  it("reads plone.restapi's field errors", async () => {
    const answer = Response.json(
      {
        type: 'BadRequest',
        message:
          "[{'message': 'Required input is missing.', 'field': 'callback_url', 'error': 'ValidationError'}]",
      },
      { status: 400 },
    );

    expect((await refusalOf(answer)).fields).toEqual({
      callback_url: ['Required input is missing.'],
    });
  });

  it('says 502 when the backend was not reached', async () => {
    expect(await refusalOf(null)).toEqual({ status: 502, message: '' });
  });
});

describe('saveConfiglet', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the settings without the panel address', async () => {
    const received = fakeBackend({
      'PATCH /@controlpanels/identity-providers': () =>
        new Response(null, { status: 204 }),
    });

    const refusal = await saveConfiglet(
      new Request(SITE),
      't',
      '/@controlpanels/identity-providers',
      {
        '@id': 'http://x/@controlpanels/identity-providers',
        callback_url: 'u',
      },
      '/',
    );

    expect(refusal).toBeNull();
    expect(received[0].body).toEqual({ callback_url: 'u' });
  });
});
