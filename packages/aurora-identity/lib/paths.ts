/**
 * The add-on's own routes, and where a sign-in returns to.
 *
 * `PATHS` places every page `identity-core` names (`IDENTITY_PAGES`). The
 * Volto add-on places the same pages, so typing the record `PagePaths` makes
 * a page that one frontend lacks fail the typecheck (#181).
 * @module lib/paths
 */
import { namespacedPaths, returnUrl } from '@plone-collective/identity-core';
import type { PagePaths } from '@plone-collective/identity-core';

/**
 * The namespace of the pages a signed-in user visits.
 *
 * An `@@` path, the convention of the CMS UI they render in, beside its
 * `@@personal-information` and `@@personal-preferences`. The Volto add-on
 * keeps the same pages under `/identity`, without the `@@`, so the backend's
 * personal tools link here only on a site that applied its `aurora` profile.
 */
export const IDENTITY_PREFIX = '/@@identity';

const NAMESPACED = namespacedPaths(IDENTITY_PREFIX);

/**
 * The route a provider redirects back to.
 *
 * `DEFAULT_CALLBACK_PATH` in `pas.plugins.identity.core.controlpanel`, and
 * `CALLBACK_PATH` in the Volto add-on: the redirect URI registered with each
 * provider, so it has to be the same whichever frontend serves the site.
 */
export const CALLBACK_PATH = '/login-identity';

/** Where a signed-in user manages their own sign-in methods. */
export const SIGN_IN_METHODS_PATH = NAMESPACED.signInMethods;

/**
 * Where a user is asked which of their verified addresses stands for them,
 * and where the profile gate sends them to answer.
 */
export const CONFIRM_EMAIL_PATH = NAMESPACED.confirmEmail;

/** Where a signed-in user sees the applications they have authorized. */
export const APPLICATIONS_PATH = NAMESPACED.applications;

/**
 * The page a held user is sent to: what is missing, and a link to the form.
 */
export const COMPLETE_PROFILE_PATH = NAMESPACED.completeProfile;

/**
 * Where a sign-in may land, to be sent on by the state of the user's
 * profile: `identity-core`'s `afterLogin`.
 */
export const FIRST_LOGIN_PATH = NAMESPACED.firstLogin;

/**
 * Where a signed-in user is asked whether to hand their session token to an
 * application on their own computer: `identity-core`'s `helpers/handoff`.
 */
export const HANDOFF_PATH = NAMESPACED.loginHandoff;

/** Aurora's login page, which the add-on renders with its own file. */
export const LOGIN_PATH = '/login';

/**
 * Where Aurora's own login form stays reachable, for when the add-on's page
 * cannot render. The Volto add-on's name, and `volto-authomatic`'s before
 * it, so an operator finds it at the same address whichever frontend runs.
 */
export const FALLBACK_LOGIN_PATH = '/fallback_login';

/**
 * Where a Manager configures providers: under CMSUI's control panels, and
 * more specific than its `@@controlpanel/:id`, so React Router ranks it
 * first.
 */
export const CONTROLPANEL_PATH = '/@@controlpanel/identity-providers';

/** The providers control panel's site-wide settings form. */
export const PROVIDERS_SETTINGS_PATH = `${CONTROLPANEL_PATH}/settings`;

/** The form that adds a provider. */
export const PROVIDER_ADD_PATH = `${CONTROLPANEL_PATH}/add`;

/**
 * The form that edits one provider. `/edit` follows the id, so a provider
 * whose id is `settings` or `add` is never mistaken for those two forms.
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
export const CLIENTS_CONTROLPANEL_PATH = '/@@controlpanel/identity-clients';

/** Where a Manager reads one user's account. */
export const USER_ACCOUNT_PATH = '/@@controlpanel/users/:userid/account';

/**
 * That route for one user.
 *
 * @param userid The account to show.
 * @returns The path, with the userid escaped.
 */
export function userAccountUrl(userid: string): string {
  return `/@@controlpanel/users/${encodeURIComponent(userid)}/account`;
}

/**
 * A group's members page: `@@manage-members` and the group's path, the way
 * CMSUI puts `@@edit` and `@@sharing` in front of an item's.
 */
export const MANAGE_MEMBERS_PATH = '/@@manage-members/*';

/**
 * That page for one group.
 *
 * @param groupPath The group's site-relative path.
 * @returns The path.
 */
export function manageMembersUrl(groupPath: string): string {
  return `/@@manage-members${groupPath.startsWith('/') ? '' : '/'}${groupPath}`;
}

/**
 * The key the root loader says whether that page has anything to show
 * under: whether the backend runs the authorization server.
 */
export const APPLICATIONS_KEY = 'identityApplications';

/**
 * Where the authorization server asks a user whether an application may use
 * their account: what `server_consent_url` names on a site that runs Aurora.
 */
export const CONSENT_PATH = '/@@oauth-consent';

/**
 * The authorization server's authorization endpoint: the one a user's
 * browser reaches. See `lib/oauth`.
 */
export const AUTHORIZE_PATH = '/@@oauth-authorize';

/**
 * The paths passed on, without their leading slash, the way routes are
 * registered: the server layer's browser views.
 */
export const OAUTH_ROUTES = [
  '@@oauth-authorize',
  '@@oauth-token',
  '@@oauth-jwks',
  '@@oauth-userinfo',
  // The one document the backend publishes there, by its full path: a
  // splat would reach Aurora's content middleware as a page to fetch.
  '.well-known/openid-configuration',
];

/**
 * Where Plone's challenge sends somebody the backend needs signed in.
 *
 * Reached at Aurora's address when the authorization endpoint meets a
 * signed-out visitor; see `routes/require-login`.
 */
export const REQUIRE_LOGIN_PATH =
  '/acl_users/credentials_cookie_auth/require_login';

/** The route a provider button sends the browser to, to start a sign-in. */
export const START_PATH = `${CALLBACK_PATH}/start`;

/**
 * Provider ids the backend accepts.
 *
 * `PROVIDER_ID_PATTERN` in `pas.plugins.identity.core.controlpanel`. Checked
 * here as well because `endpoints.loginProvider` puts the id into a path
 * unencoded.
 */
export const PROVIDER_ID = /^[A-Za-z0-9_-]+$/;

/**
 * The path a provider button starts a sign-in at.
 *
 * @param providerId The provider.
 * @param cameFrom Where to return to afterwards; nowhere in particular when
 *   empty.
 * @returns The path.
 */
export function startPath(providerId: string, cameFrom = ''): string {
  const query = cameFrom ? `?came_from=${encodeURIComponent(cameFrom)}` : '';
  return `${START_PATH}/${providerId}${query}`;
}

/**
 * Where to send somebody once they are signed in.
 *
 * Only a path on this site: `came_from` round-trips through the provider and
 * the backend, and an absolute URL there would make the callback an open
 * redirect.
 *
 * @param cameFrom The `came_from` the backend answered with.
 * @returns A site-relative path.
 */
export function afterSignIn(cameFrom: string | undefined | null): string {
  return returnUrl(
    `?came_from=${encodeURIComponent(cameFrom ?? '')}`,
    '/login',
  );
}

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
