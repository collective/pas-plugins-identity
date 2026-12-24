/**
 * The `identity_string_list` widget's rules, which both frontends' widgets
 * follow: a list of strings edited as a table of one-field rows.
 * @module helpers/stringList
 */
import { defineMessages } from '#i18n';

import type { ItemSchema, Row } from './orderedList';

/** The one field each row holds. */
export const STRING_FIELD = 'value';

export const stringListMessages = defineMessages({
  duplicate: {
    id: 'ordered-list-duplicate',
    defaultMessage: '{value} is already on the list.',
  },
});

/**
 * Whether the list's value type is an email address.
 *
 * @param items The list's value type, as `plone.restapi` serializes it.
 * @returns Whether entries compare without regard to case.
 */
export function isEmailType(items: Record<string, any> = {}): boolean {
  return items.widget === 'email' || items.factory === 'Email';
}

/**
 * What two entries are compared by: trimmed, and for an address, lowercased.
 *
 * @param entry The entry.
 * @param email Whether the list holds addresses.
 * @returns The text to compare.
 */
export function comparable(entry: unknown, email: boolean): string {
  const text = String(entry ?? '').trim();
  return email ? text.toLowerCase() : text;
}

/**
 * The list the field stores: each row's entry, trimmed, empty ones left out.
 *
 * @param rows The rows.
 * @returns The strings.
 */
export function storedValues(rows: Row[]): string[] {
  return rows
    .map((row) => String(row[STRING_FIELD] ?? '').trim())
    .filter((entry) => entry !== '');
}

/**
 * The schema of one row: the list's value type, as a single field.
 *
 * @param title The field's title, when the value type has none.
 * @param items The list's value type.
 * @returns The item schema.
 */
export function stringItemSchema(
  title: string,
  items: Record<string, any> = {},
): ItemSchema {
  const itemTitle = items.title || title;
  return {
    title: itemTitle,
    fieldsets: [{ id: 'default', title: 'Default', fields: [STRING_FIELD] }],
    properties: { [STRING_FIELD]: { ...items, title: itemTitle } },
    required: [STRING_FIELD],
  };
}

/**
 * The first entry a list holds twice, compared as `comparable` does.
 *
 * @param entries The list.
 * @param email Whether the list holds addresses.
 * @returns The repeated entry, trimmed, or null when there is none.
 */
export function firstDuplicate(
  entries: string[],
  email: boolean,
): string | null {
  const seen = new Set<string>();
  for (const entry of entries) {
    const key = comparable(entry, email);
    if (seen.has(key)) return String(entry).trim();
    seen.add(key);
  }
  return null;
}
