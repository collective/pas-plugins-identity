/**
 * The client form is composed, not invented.
 *
 * What used to be asserted here — which grants exist, what each field is
 * called, which of them are text boxes — is the backend's answer now,
 * serialized by `plone.restapi` from `IClientRecords`. So the grants offered
 * are exactly what the token endpoint implements, without this file holding a
 * list that could drift from it.
 *
 * What is left to test is the composition, and the two questions that exist
 * only while a client is being registered.
 */
import { describe, expect, it } from 'vitest';

import type { Translate } from '#i18n';
import {
  CLIENT_EDITABLE as EDITABLE,
  clientFromFormData as fromFormData,
  clientSchema,
  clientToFormData as toFormData,
} from './clientForm';
import type { OAuthClient } from '../types';

const t: Translate = (m) => m.defaultMessage;

/** What `@identity-clients` sends: `IClientRecords`, serialized. */
const SERVED = {
  type: 'object',
  properties: {
    title: { title: 'Title', type: 'string' },
    enabled: { title: 'Enabled', type: 'boolean' },
    redirect_uris: { title: 'Redirect URIs', type: 'array', widget: 'token' },
    grant_types: {
      title: 'Grants',
      type: 'array',
      choices: [
        ['authorization_code', 'authorization_code'],
        ['client_credentials', 'client_credentials'],
        ['refresh_token', 'refresh_token'],
      ],
    },
    scope: { title: 'Scopes', type: 'array' },
    service_user: { title: 'Acts as', type: 'string' },
    allowed_groups: { title: 'Allowed groups', type: 'array' },
  },
  required: ['title'],
  fieldsets: [
    {
      id: 'default',
      title: 'Default',
      fields: ['title', 'enabled', 'allowed_groups'],
    },
    {
      id: 'flow',
      title: 'Flow',
      fields: ['redirect_uris', 'grant_types', 'scope', 'service_user'],
    },
  ],
};

describe('clientSchema', () => {
  it('carries the served properties through untouched', () => {
    const schema = clientSchema(SERVED, false, t);

    expect(schema.properties.grant_types).toEqual(
      SERVED.properties.grant_types,
    );
  });

  it('offers exactly the grants the backend implements', () => {
    // Not a list this file keeps in step by hand. The vocabulary is built on
    // the backend from what the token endpoint serves and what discovery
    // advertises, so the three can no longer disagree.
    const schema = clientSchema(SERVED, true, t);

    expect(
      (schema.properties.grant_types as any).choices.map(
        ([value]: [string, string]) => value,
      ),
    ).toEqual(['authorization_code', 'client_credentials', 'refresh_token']);
  });

  it('asks for the permanent id only when registering', () => {
    expect(clientSchema(SERVED, true, t).properties.client_id).toBeTruthy();
    expect(clientSchema(SERVED, false, t).properties.client_id).toBeUndefined();
  });

  it('requires the id it cannot invent', () => {
    expect(clientSchema(SERVED, true, t).required).toContain('client_id');
  });

  it('offers whether a client is public only at registration', () => {
    // It decides whether a secret is minted, which is a fact about
    // registration rather than a setting.
    expect(clientSchema(SERVED, true, t).properties.public).toBeTruthy();
    expect(clientSchema(SERVED, false, t).properties.public).toBeUndefined();
  });

  it('asks nothing an edit cannot change', () => {
    const schema = clientSchema(SERVED, false, t);
    const offered = schema.fieldsets.flatMap((f) => f.fields);

    expect(offered.every((field) => EDITABLE.includes(field))).toBe(true);
  });

  it('lets an edit restrict a client to some groups', () => {
    const schema = clientSchema(SERVED, false, t);

    expect(schema.fieldsets[0].fields).toContain('allowed_groups');
  });

  it('survives a backend that sent no schema', () => {
    // An empty form is recoverable; a crash on `schema.fieldsets` is not.
    const schema = clientSchema(undefined, true, t);

    expect(schema.fieldsets).toEqual([]);
  });
});

describe('toFormData', () => {
  it('starts a registration on the grant that makes it work', () => {
    expect(toFormData().grant_types).toEqual(['authorization_code']);
  });

  it('edits a scope as the list of permissions it is', () => {
    // The backend field is a tuple of choices, so nothing here splits a
    // string any more -- the two conversions this helper used to do existed
    // only because the record was one line of space-separated text.
    const client = { scope: ['openid', 'profile', 'email'] } as OAuthClient;

    expect(toFormData(client).scope).toEqual(['openid', 'profile', 'email']);
  });

  it('copies the scopes rather than sharing them', () => {
    // The form mutates what it is given, and the client in the store is not
    // the form's to edit.
    const client = { scope: ['openid'] } as OAuthClient;

    expect(toFormData(client).scope).not.toBe(client.scope);
  });

  it('edits the allowed groups as a copy', () => {
    const client = { allowed_groups: ['Reviewers'] } as OAuthClient;

    const data = toFormData(client);

    expect(data.allowed_groups).toEqual(['Reviewers']);
    expect(data.allowed_groups).not.toBe(client.allowed_groups);
  });

  it('has no allowed groups for a client stored before they existed', () => {
    expect(toFormData({} as OAuthClient).allowed_groups).toEqual([]);
  });

  it('has no scopes for a client that carries none', () => {
    expect(toFormData({} as OAuthClient).scope).toEqual([]);
  });
});

describe('fromFormData', () => {
  it('sends the scopes as the list the record now holds', () => {
    const payload = fromFormData({ scope: ['openid', 'email'] }, true);

    expect(payload.scope).toEqual(['openid', 'email']);
  });

  it('drops the scope widget’s empty rows too', () => {
    const payload = fromFormData({ scope: ['openid', '', null] }, true);

    expect(payload.scope).toEqual(['openid']);
  });

  it('drops a list widget’s empty rows', () => {
    const payload = fromFormData(
      { redirect_uris: ['https://a.example/cb', '', null] },
      true,
    );

    expect(payload.redirect_uris).toEqual(['https://a.example/cb']);
  });

  it('does not judge a redirect URI', () => {
    // Whether this server will send a browser there is decided on the backend
    // field, which refuses it and says why. Correcting it here would only
    // hide which value the refusal is about.
    const payload = fromFormData(
      { redirect_uris: ['  https://a.example/cb#frag  '] },
      true,
    );

    expect(payload.redirect_uris).toEqual(['  https://a.example/cb#frag  ']);
  });

  it('sends the allowed groups, without empty rows', () => {
    const payload = fromFormData(
      { allowed_groups: ['Reviewers', '', null] },
      false,
    );

    expect(payload.allowed_groups).toEqual(['Reviewers']);
  });

  it('sends no allowed groups as an empty list, not as nothing', () => {
    // An empty list is how an edit lifts a restriction; leaving the key out
    // would keep it.
    expect(fromFormData({}, false).allowed_groups).toEqual([]);
  });

  it('sends only what a PATCH accepts', () => {
    // The backend refuses the whole request when it sees a field it will not
    // change, so the two lists agreeing is what keeps an edit from failing
    // wholesale.
    const payload = fromFormData({ title: 'x', client_id: 'nope' }, false);

    expect(payload.client_id).toBeUndefined();
    expect(Object.keys(payload).every((k) => EDITABLE.includes(k))).toBe(true);
  });
});
