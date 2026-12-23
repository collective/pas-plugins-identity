/**
 * The add-on's own routes, and where a sign-in returns to.
 * @module lib/paths
 */
import { returnUrl } from '@plone-collective/identity-core';

/**
 * The route a provider redirects back to.
 *
 * `DEFAULT_CALLBACK_PATH` in `pas.plugins.identity.core.controlpanel`, and
 * `CALLBACK_PATH` in the Volto add-on: the redirect URI registered with each
 * provider, so it has to be the same whichever frontend serves the site.
 */
export const CALLBACK_PATH = '/login-identity';

/**
 * Where a signed-in user manages their own sign-in methods.
 *
 * The account pages are `@@` paths, the convention of the CMS UI they render
 * in, beside its `@@personal-information` and `@@personal-preferences`. The
 * Volto add-on keeps them without the `@@`, so the backend's personal tools
 * link here only on a site that applied its `aurora` profile.
 */
export const IDENTITIES_PATH = '/@@identities';

/**
 * Where a user is asked which of their verified addresses stands for them,
 * and where the profile gate sends them to answer. `identity-core`'s
 * `CONFIRM_EMAIL_PATH` is the Volto add-on's.
 */
export const CONFIRM_EMAIL_PATH = '/@@confirm-email';

/** Where a signed-in user sees the applications they have authorized. */
export const APPLICATIONS_PATH = '/@@applications';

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
