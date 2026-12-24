/**
 * The sign-in block's sidebar: `identity-core`'s, in Aurora's language.
 *
 * Aurora calls a block's schema outside React, with no translate function,
 * so it is translated with i18next's own instance, which Aurora initialises
 * in the browser. Before that -- on the server, where Aurora lists the
 * blocks' schemas -- it is in English.
 * @module blocks/SignIn/schema
 */
import i18next from 'i18next';
import {
  signInBlockSchema,
  translateDefault,
} from '@plone-collective/identity-core';
import type { Translate } from '@plone-collective/identity-core';

import { translateWith } from '../../lib/i18n';

/**
 * The translate function i18next's own instance gives, while it has one.
 *
 * @returns The translate function.
 */
function translator(): Translate {
  return i18next.isInitialized
    ? translateWith(i18next.t.bind(i18next), i18next.language)
    : translateDefault;
}

/**
 * Describe the block's sidebar.
 *
 * @returns The schema.
 */
export function SignInSchema() {
  return signInBlockSchema(translator());
}
