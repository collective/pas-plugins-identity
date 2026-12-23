/**
 * The sign-in block's sidebar, and its default welcome message.
 *
 * Both are `identity-core`'s, which the Aurora add-on's block shares; this
 * gives them `react-intl`'s translations.
 * @module components/Blocks/SignIn/schema
 */
import type { IntlShape } from 'react-intl';

import {
  defaultGreeting as coreDefaultGreeting,
  signInBlockMessages,
  signInBlockSchema as coreSignInBlockSchema,
} from '@plone-collective/identity-core';
import type { Translate } from '@plone-collective/identity-core';

export const messages = signInBlockMessages;

/**
 * `react-intl`'s `formatMessage`, as the translate function core takes.
 *
 * @param intl The current `react-intl` instance.
 * @returns The translate function.
 */
function translator(intl: IntlShape): Translate {
  return (message, values) => intl.formatMessage(message, values);
}

/**
 * The welcome message a block has until an editor writes one.
 *
 * @param intl The current `react-intl` instance.
 * @returns The translated default, placeholders still in it.
 */
export function defaultGreeting(intl: IntlShape): string {
  return coreDefaultGreeting(translator(intl));
}

/**
 * Describe the block's sidebar.
 *
 * @param args What Volto passes a block schema.
 * @param args.intl The current `react-intl` instance.
 * @returns The schema.
 */
export function signInBlockSchema({ intl }: { intl: IntlShape }) {
  return coreSignInBlockSchema(translator(intl));
}
