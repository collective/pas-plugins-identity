/**
 * Where the add-on's pages are.
 *
 * A module of its own, importing no component, so the components and helpers
 * that need a path can import it: `config/routes` imports every component the
 * add-on routes to.
 *
 * `PATHS` places every page `identity-core` names (`IDENTITY_PAGES`). The
 * Aurora add-on places the same pages, so typing the record `PagePaths`
 * makes a page that one frontend lacks fail the typecheck (#181).
 * @module config/paths
 */
import { namespacedPaths } from '@plone-collective/identity-core';
import type { PagePaths } from '@plone-collective/identity-core';

/** The last segment of a group's members page, after the group's own URL. */
export const MANAGE_MEMBERS_VIEW = 'manage-members';

/**
 * The namespace of the pages a signed-in user visits.
 *
 * Without the `@@` Aurora's namespace has: in Volto that marks a backend view,
 * and `isBackendView` gives any path with such a segment a full page load.
 */
export const IDENTITY_PREFIX = '/identity';

const NAMESPACED = namespacedPaths(IDENTITY_PREFIX);

/** Where a signed-in user manages their own sign-in methods. */
export const SIGN_IN_METHODS_PATH = NAMESPACED.signInMethods;

/**
 * Where a signed-in user sees the applications they have authorized.
 *
 * The other direction from `SIGN_IN_METHODS_PATH`: that page is the
 * providers they sign in *with*, this one the applications they signed in
 * *to*. Only a site running the `[server]` layer has any, and only that layer
 * publishes the endpoint behind it.
 */
export const APPLICATIONS_PATH = NAMESPACED.applications;

/** Where a signed-in user is asked which verified address stands for them. */
export const CONFIRM_EMAIL_PATH = NAMESPACED.confirmEmail;

/**
 * Where the profile gate sends a user whose profile is missing fields: it
 * names them and links to the edit form.
 */
export const COMPLETE_PROFILE_PATH = NAMESPACED.completeProfile;

/** Where a just-signed-in user is routed based on their Profile state. */
export const FIRST_LOGIN_PATH = NAMESPACED.firstLogin;

/**
 * Where a signed-in user is asked whether to hand their session token to an
 * application on their own computer. The contract is `identity-core`'s
 * `helpers/handoff`.
 *
 * Not exempt from the profile gate: a person whose profile the site holds
 * them on completes it first, and the gate brings them back here.
 */
export const HANDOFF_PATH = NAMESPACED.loginHandoff;

/** The frontend route the provider redirects back to. */
export const CALLBACK_PATH = '/login-identity';

/** The login page. */
export const LOGIN_PATH = '/login';

/**
 * Where a user is asked whether they agree to an authorization request.
 *
 * Only reached on a site running the `[server]` layer, and only when that
 * layer's `server_consent_url` names it: the authorization endpoint renders
 * a standalone page of its own otherwise. The route exists regardless, since
 * a frontend cannot be configured as the consent screen before it has one.
 */
export const CONSENT_PATH = '/oauth-consent';

/**
 * Where Volto's own login form stays reachable.
 *
 * This add-on takes over `/login` entirely, and its Login already carries a
 * password form beside the provider list -- so this is not the way to sign in
 * with a password. It is the way in when that page cannot be rendered at all:
 * a provider list that fails to load, a misconfigured add-on, a JavaScript
 * error in a component this package owns. Every one of those locks out the
 * administrator who would go and fix it, and none of them are reachable
 * through a page this package draws.
 *
 * The name is `volto-authomatic`'s, which ships the same escape at
 * `/fallback_login` and `/failsafe_login`. A site migrating from it keeps the
 * URL its operators already know.
 */
export const FALLBACK_LOGIN_PATH = '/fallback_login';

/**
 * Where a Manager reads one user's account.
 *
 * Under `/controlpanel/users`, because that is the listing it is reached
 * from and the page is a control-panel page: Volto's own
 * `/\/controlpanel\/.*$/` already keeps everything below there out of the
 * content routes, so this needs no entry of its own.
 *
 * A route rather than the modal it used to be. What it shows is a page's
 * worth of read-only facts about one person, it is not a form with an
 * outcome, and as an overlay it could not be linked to, bookmarked, opened
 * in a new tab or reached with the back button.
 */
export const USER_ACCOUNT_PATH = '/controlpanel/users/:userid/account';

/**
 * That route for one user.
 *
 * @param userid The account to show.
 * @returns The path, with the userid escaped -- a userid is whatever the
 *   provider minted and may carry characters a path segment may not.
 */
export function userAccountUrl(userid: string): string {
  return `/controlpanel/users/${encodeURIComponent(userid)}/account`;
}

/** Where a Manager configures providers. */
export const CONTROLPANEL_PATH = '/controlpanel/identity-providers';

/**
 * The providers control panel's site-wide settings form.
 *
 * Each of the panel's views is a route of its own. They used to be component
 * state on `CONTROLPANEL_PATH`, so no form could be linked to, a reload landed
 * back on the list, and the browser's Back button left the control panel.
 */
export const PROVIDERS_SETTINGS_PATH = `${CONTROLPANEL_PATH}/settings`;

/** The form that adds a provider. */
export const PROVIDER_ADD_PATH = `${CONTROLPANEL_PATH}/add`;

/**
 * The form that edits one provider.
 *
 * `/edit` follows the id, so a provider whose id is `settings` or `add` is
 * never mistaken for the two routes above.
 */
export const PROVIDER_EDIT_PATH = `${CONTROLPANEL_PATH}/:providerId/edit`;

/**
 * That route for one provider.
 *
 * @param providerId The provider to edit.
 * @returns The path, with the id escaped.
 */
export function providerEditUrl(providerId: string): string {
  return `${CONTROLPANEL_PATH}/${encodeURIComponent(providerId)}/edit`;
}

/** Where a Manager configures the OAuth clients this site issues tokens to. */
export const CLIENTS_CONTROLPANEL_PATH = '/controlpanel/identity-clients';

/**
 * A group's members page, below the group's own URL as Volto's sharing page
 * is below an item's. The group is the content Volto loads for the URL
 * without this last segment.
 */
export const MANAGE_MEMBERS_PATH = `/**/${MANAGE_MEMBERS_VIEW}`;

/** Every page `identity-core` names, where this add-on routes it. */
export const PATHS: PagePaths = {
  ...NAMESPACED,
  login: LOGIN_PATH,
  fallbackLogin: FALLBACK_LOGIN_PATH,
  callback: CALLBACK_PATH,
  oauthConsent: CONSENT_PATH,
  providers: CONTROLPANEL_PATH,
  providersSettings: PROVIDERS_SETTINGS_PATH,
  providerAdd: PROVIDER_ADD_PATH,
  providerEdit: PROVIDER_EDIT_PATH,
  clients: CLIENTS_CONTROLPANEL_PATH,
  userAccount: USER_ACCOUNT_PATH,
  manageMembers: MANAGE_MEMBERS_PATH,
};

/**
 * The paths the namespaced pages had in the alpha releases, each with where
 * it moved.
 *
 * Redirected so a bookmark or a link from those releases still arrives. They
 * go in the first beta.
 */
export const LEGACY_PATHS: ReadonlyArray<readonly [string, string]> = [
  ['/identities', SIGN_IN_METHODS_PATH],
  ['/applications', APPLICATIONS_PATH],
  ['/confirm-email', CONFIRM_EMAIL_PATH],
  ['/first-login', FIRST_LOGIN_PATH],
  ['/login-handoff', HANDOFF_PATH],
];
