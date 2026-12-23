/**
 * The provider form's values, between `identity-core` and CMS UI's form.
 *
 * Core composes the provider form flat, with each driver setting under a
 * `config.` prefix, the way Volto's form holds it. CMS UI's form store reads
 * a field's name as a path, so `config.issuer` is the `issuer` of a `config`
 * object there. These convert one shape into the other, so the field names
 * core gives and the values the store holds agree.
 * @module lib/providerForm
 */
import { CONFIG_PREFIX } from '@plone-collective/identity-core';

type Values = Record<string, unknown>;

/** The object the driver settings are nested under in the form store. */
const CONFIG = CONFIG_PREFIX.slice(0, -1);

/**
 * Nest the prefixed driver settings, for CMS UI's form store.
 *
 * @param flat Form data, as core builds it.
 * @returns The same values, the settings under `config`.
 */
export function nestConfig(flat: Values): Values {
  const nested: Values = {};
  const config: Values = {};
  for (const [key, value] of Object.entries(flat)) {
    if (key.startsWith(CONFIG_PREFIX)) {
      config[key.slice(CONFIG_PREFIX.length)] = value;
    } else {
      nested[key] = value;
    }
  }
  return Object.keys(config).length ? { ...nested, [CONFIG]: config } : nested;
}

/**
 * Flatten the nested driver settings back, for core.
 *
 * @param nested The form store's values.
 * @returns The same values, each setting under its prefixed name.
 */
export function flattenConfig(nested: Values): Values {
  const { [CONFIG]: config, ...rest } = nested;
  const flat: Values = { ...rest };
  if (config && typeof config === 'object' && !Array.isArray(config)) {
    for (const [key, value] of Object.entries(config)) {
      flat[`${CONFIG_PREFIX}${key}`] = value;
    }
  }
  return flat;
}
