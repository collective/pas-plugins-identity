/**
 * What the login card says above the ways in: on `/login` and in the
 * sign-in block, in either frontend.
 *
 * Under the ids the Volto add-on gave them, so their translations carried
 * over.
 * @module components/Login/messages
 */
import { defineMessages } from '#i18n';
import type { Translate } from '#i18n';

export const loginCardMessages = defineMessages({
  title: { id: 'Log in', defaultMessage: 'Log in' },
  chooseHow: {
    id: 'Choose how you would like to sign in.',
    defaultMessage: 'Choose how you would like to sign in.',
  },
  signInLocally: {
    id: 'Sign in with your account on this site.',
    defaultMessage: 'Sign in with your account on this site.',
  },
});

/**
 * Name what is below the card's heading.
 *
 * It differs by site: a provider list, a password form, or both. Until the
 * listing answers there is nothing below to name, so the strip is left out
 * rather than guessing.
 *
 * @param answered Whether the listing of providers has answered.
 * @param hasProviders Whether it listed any.
 * @param t The frontend's translate function.
 * @returns The description, or undefined while there is nothing to name.
 */
export function loginCardDescription(
  answered: boolean,
  hasProviders: boolean,
  t: Translate,
): string | undefined {
  if (!answered) {
    return undefined;
  }
  return t(
    hasProviders
      ? loginCardMessages.chooseHow
      : loginCardMessages.signInLocally,
  );
}
