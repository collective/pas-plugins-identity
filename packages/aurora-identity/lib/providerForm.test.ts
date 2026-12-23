import { describe, expect, it } from 'vitest';
import { getByPath } from '@plone/helpers';

import { flattenConfig, nestConfig } from './providerForm';

describe('nestConfig', () => {
  it('puts the driver settings where the form store reads their names', () => {
    // CMS UI's form reads `config.issuer` as a path, so the value has to be
    // the `issuer` of a `config` object for its field to show it.
    const nested = nestConfig({
      title: 'Staff',
      'config.issuer': 'https://idp',
    });

    expect(getByPath(nested, 'config.issuer')).toBe('https://idp');
    expect(nested.title).toBe('Staff');
  });

  it('adds no config for a provider without settings', () => {
    expect(nestConfig({ title: 'Staff' })).toEqual({ title: 'Staff' });
  });
});

describe('flattenConfig', () => {
  it('turns the nested settings back into the names core reads', () => {
    expect(
      flattenConfig({ title: 'Staff', config: { issuer: 'https://idp' } }),
    ).toEqual({ title: 'Staff', 'config.issuer': 'https://idp' });
  });

  it('is the inverse of nestConfig', () => {
    const flat = {
      id: 'staff',
      'config.client_id': 'abc',
      'config.scopes': ['openid'],
      propertymap: [],
    };

    expect(flattenConfig(nestConfig(flat))).toEqual(flat);
  });
});
