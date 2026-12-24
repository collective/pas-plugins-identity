/**
 * The pages both frontends draw, named once.
 *
 * The Volto and the Aurora add-on have the same pages (#181): no page exists
 * in one and not in the other. Each add-on maps every name here to the path
 * it serves that page at, in a record typed `PagePaths`, so a page added
 * here and forgotten in either add-on fails its typecheck, and each add-on's
 * route test checks that every one of those paths is registered.
 *
 * Two kinds of page:
 *
 * - **Namespaced:** the pages a signed-in user visits. They live under one
 *   prefix per frontend -- `/identity` in Volto and `/@@identity` in Aurora --
 *   so one rule tells them from site content, and a generic name such as
 *   `applications` cannot shadow a page of the site's. `namespacedPaths`
 *   builds them from the prefix.
 * - **Placed:** pages whose address is fixed by something outside the add-on
 *   -- a URL registered with every provider, one named in the site's
 *   configuration, the control panel they belong to. Each add-on spells them
 *   in its own convention.
 *
 * Routes that render nothing -- the authorization server's endpoints passed
 * on to the backend, the route that starts a sign-in in a server loader --
 * are not pages, and are not here.
 * @module helpers/pages
 */

/** The namespaced pages, by the segment each has under the prefix. */
export const NAMESPACED_PAGES = {
  /** Where a signed-in user manages the ways they sign in. */
  signInMethods: 'sign-in-methods',
  /** The applications a signed-in user has authorized. */
  applications: 'applications',
  /** Which verified address stands for the user. */
  confirmEmail: 'confirm-email',
  /** Why the profile gate holds a user, and the way to their form. */
  completeProfile: 'complete-profile',
  /** Where a sign-in lands, to decide where to send the user on to. */
  firstLogin: 'first-login',
  /** Whether to hand the session token to an application on this computer. */
  loginHandoff: 'login-handoff',
} as const;

/** The name of a namespaced page. */
export type NamespacedPage = keyof typeof NAMESPACED_PAGES;

/** The pages whose address each frontend places itself. */
export const PLACED_PAGES = [
  /** The login page. */
  'login',
  /** The framework's own login form, for when the add-on's cannot render. */
  'fallbackLogin',
  /** Where a provider sends the browser back to: its redirect URI. */
  'callback',
  /** The authorization server's consent screen: `server_consent_url`. */
  'oauthConsent',
  /** The identity providers control panel. */
  'providers',
  /** Its site-wide settings form. */
  'providersSettings',
  /** Its form that adds a provider. */
  'providerAdd',
  /** Its form that edits one provider. */
  'providerEdit',
  /** The OAuth clients control panel. */
  'clients',
  /** One user's account, for a Manager. */
  'userAccount',
  /** A group's members. */
  'manageMembers',
] as const;

/** The name of a placed page. */
export type PlacedPage = (typeof PLACED_PAGES)[number];

/** The name of any page. */
export type IdentityPage = NamespacedPage | PlacedPage;

/** Every page, namespaced first. */
export const IDENTITY_PAGES: readonly IdentityPage[] = [
  ...(Object.keys(NAMESPACED_PAGES) as NamespacedPage[]),
  ...PLACED_PAGES,
];

/** Where one frontend serves each page, as its router spells the path. */
export type PagePaths = Readonly<Record<IdentityPage, string>>;

/**
 * The namespaced pages' paths under a prefix.
 *
 * @param prefix The frontend's namespace, with its leading slash and
 *   without a trailing one: `/identity` or `/@@identity`.
 * @returns Each namespaced page's path.
 */
export function namespacedPaths(
  prefix: string,
): Readonly<Record<NamespacedPage, string>> {
  const paths = {} as Record<NamespacedPage, string>;
  for (const [page, segment] of Object.entries(NAMESPACED_PAGES)) {
    paths[page as NamespacedPage] = `${prefix}/${segment}`;
  }
  return paths;
}

/**
 * Whether a path is a page or anything beneath it.
 *
 * Per segment: `/identity/applications2` is not beneath
 * `/identity/applications`.
 *
 * @param pathname The path the app is on.
 * @param path The page's path.
 * @returns Whether `pathname` is `path`, or below it.
 */
export function isUnder(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}
