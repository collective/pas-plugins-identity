/**
 * Deciding whether a user may go where they are going.
 *
 * The backend holds a user with an incomplete profile on its edit form, and
 * deliberately lets `plone.restapi` requests through: Volto fetches the edit
 * form itself over the API, so gating those would break the page the user is
 * being sent to. Everything this app navigates to is an API request, which
 * means the backend gate never fires for a Volto site and this is where the
 * same rule lives.
 *
 * Both frontends follow this rule, with their own paths: a held user is sent
 * to the `completeProfile` page, which says what is missing and links to the
 * edit form, or to `confirmEmail` when an address confirmation is all that
 * holds them.
 *
 * Pure and separate from the component for the reason `firstLogin` is: the
 * decision is small, every branch of it is a way to trap somebody in a
 * redirect loop, and each one deserves a test that needs no store.
 * @module helpers/profileGate
 */

import { toAppPath } from './firstLogin';
import { isUnder } from './pages';
import type { PagePaths } from './pages';

import type { MyProfile } from '../types';

/** The pages the gate sends people to, or lets them through to. */
export type GatePaths = Pick<
  PagePaths,
  | 'login'
  | 'callback'
  | 'firstLogin'
  | 'oauthConsent'
  | 'confirmEmail'
  | 'completeProfile'
>;

/** Where both frontends sign a user out. */
export const LOGOUT_PATH = '/logout';

/**
 * Routes never gated, whatever state the profile is in.
 *
 * Signing in has to be able to finish, and signing out has to be possible for
 * somebody who would rather leave than fill the form in. `firstLogin` is
 * here because it is the route that decides where to send them: gating it
 * would replace its answer with this one before it had a chance to give it.
 * The consent screen, because an application waiting for an answer cannot
 * wait for the profile form.
 *
 * @param paths The frontend's pages.
 * @returns The paths, each exempt with everything beneath it.
 */
export function exemptPaths(paths: GatePaths): string[] {
  return [
    paths.login,
    paths.callback,
    LOGOUT_PATH,
    paths.firstLogin,
    paths.oauthConsent,
  ];
}

/**
 * Where the pending destination is kept while the user fills the form in.
 *
 * `sessionStorage` rather than the URL, because the URL does not survive the
 * step that matters: saving the form navigates to the profile's own view and
 * drops the query string with it. Rather than the redux store, because a
 * reload mid-detour would lose that too, and a user who reloads a form they
 * were sent to should still be returned afterwards.
 */
export const RETURN_KEY = 'volto-identity:profile-return';

/**
 * Remember where the user was going before the gate interrupted them.
 *
 * Every access is guarded: `sessionStorage` throws outright in a private
 * window in some browsers, and does not exist at all during server-side
 * rendering. Losing the return is a worse journey; throwing here would be a
 * blank page.
 *
 * @param path Site-relative path to come back to.
 */
export function rememberReturn(path: string): void {
  if (typeof window === 'undefined' || !path) {
    return;
  }
  try {
    window.sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    // No storage. The user completes their profile and stays there, which is
    // where they would have stayed before any of this existed.
  }
}

/**
 * Query parameter the backend hands a paused request over in.
 *
 * Must not be `return_url`: Volto's edit form claims that name.
 */
export const RESUME_PARAM = 'identity_resume';

/**
 * Read a destination handed over in the query string, if it is safe to use.
 *
 * The backend's authorization endpoint pauses a request at the profile form
 * and passes the request to resume as `identity_resume`. Volto knows nothing
 * about that URL — `@@oauth-authorize` is a backend view, not a route — so it
 * has to be carried across rather than recomputed.
 *
 * The name matters. `return_url` is Volto's own: its edit form reads that
 * parameter and pushes it through the router after a save, and an absolute
 * URL pushed that way is resolved against the current path. Using it handed
 * the user a navigation to `/profiles/<id>/http:/host/@@oauth-authorize` and
 * two 404s before the real redirect caught up.
 *
 * Only same-origin targets survive. Honouring an arbitrary `return_url` with
 * a real navigation is an open redirect, and this one *is* a real navigation:
 * a link to a profile with a `return_url` on it would otherwise be a way to
 * bounce a signed-in user anywhere.
 *
 * @param search The location's query string.
 * @returns The destination, or null.
 */
export function handedOverReturn(search: string): string | null {
  const requested = new URLSearchParams(search).get(RESUME_PARAM);
  if (!requested) {
    return null;
  }
  if (requested.startsWith('/') && !requested.startsWith('//')) {
    return requested;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const url = new URL(requested, window.location.origin);
    return url.origin === window.location.origin ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Take the remembered destination, clearing it.
 *
 * Reading and clearing together, so a return can never fire twice: the second
 * navigation would send somebody back to a page they had already left.
 *
 * @returns The remembered path, or null.
 */
export function takeReturn(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const value = window.sessionStorage.getItem(RETURN_KEY);
    if (value) {
      window.sessionStorage.removeItem(RETURN_KEY);
    }
    return value || null;
  } catch {
    return null;
  }
}

/**
 * The path of a profile's edit form in Volto: the profile's path and `/edit`.
 *
 * @param profileUrl The absolute URL the backend reported.
 * @param apiPath The backend's base URL, when it differs from the frontend's.
 * @returns A site-relative path.
 */
export function editPath(profileUrl: string, apiPath = ''): string {
  return `${toAppPath(profileUrl, apiPath)}/edit`;
}

/**
 * Whether a profile is being held until it is complete.
 *
 * @param profile The `@my-profile` answer.
 * @returns Whether its owner is held.
 */
export function isHeld(profile: MyProfile | null | undefined): boolean {
  return !!profile?.profile && profile.review_state === 'incomplete';
}

/**
 * Whether the only thing holding a profile is an address confirmation.
 *
 * The edit form cannot give one, so such a profile is sent to the
 * `confirmEmail` page instead. A profile that is missing fields as well goes
 * to `completeProfile` first: those are what the form is for, and the
 * confirmation is still waiting once it has been saved.
 *
 * @param profile The `@my-profile` answer.
 * @returns Whether to ask for the confirmation rather than the fields.
 */
export function awaitingConfirmation(
  profile: MyProfile | null | undefined,
): boolean {
  return !!profile?.confirm_email && !profile.missing?.length;
}

/**
 * Where an incomplete profile's owner is sent to finish it.
 *
 * @param profile The `@my-profile` answer, for a profile that is incomplete.
 * @param paths The frontend's pages.
 * @returns A site-relative path.
 */
export function holdTarget(
  profile: MyProfile,
  paths: Pick<GatePaths, 'confirmEmail' | 'completeProfile'>,
): string {
  return awaitingConfirmation(profile)
    ? paths.confirmEmail
    : paths.completeProfile;
}

/**
 * Whether a path is the user's own profile, or anything beneath it.
 *
 * @param profile The `@my-profile` answer.
 * @param pathname The path the app is on.
 * @param apiPath The backend's base URL, when it differs from the frontend's.
 * @returns Whether the path belongs to the profile.
 */
export function onProfile(
  profile: MyProfile | null | undefined,
  pathname: string,
  apiPath = '',
): boolean {
  if (!profile?.profile) {
    return false;
  }
  return isUnder(pathname || '/', toAppPath(profile.profile, apiPath));
}

/** What the gate needs to know about the frontend it runs in. */
export interface GateOptions {
  /** The frontend's pages. */
  paths: GatePaths;
  /**
   * The frontend's path for a profile's edit form: `editPath` in Volto,
   * `/@@edit` and the profile's path in Aurora.
   */
  editPath: (profileUrl: string) => string;
  /** The backend's base URL, when it differs from the frontend's. */
  apiPath?: string;
}

/**
 * Work out where a user must be sent, if anywhere.
 *
 * Returns `null` for every reason not to gate, which is most of them: no
 * profile, a complete one, an answer that has not arrived, an exempt route,
 * the page the gate sends people to, and — the one that matters — being on
 * the profile or its edit form, which is where that page sends them.
 *
 * The profile check covers the whole profile rather than its edit form
 * alone. The form loads widgets and vocabularies against paths beneath it,
 * and a user who saves is bounced to the profile's view; gating either would
 * be a loop that no amount of correct configuration escapes.
 *
 * A profile held only for an address confirmation is the exception to that
 * exception. It goes to `confirmEmail` from anywhere but there, including its
 * own profile, whose form cannot answer the question.
 *
 * @param profile The `@my-profile` answer, or null before it has loaded.
 * @param pathname The path the app is on.
 * @param options The frontend's pages and edit form.
 * @returns The path to redirect to, or null to let the user through.
 */
export function gateTarget(
  profile: MyProfile | null | undefined,
  pathname: string,
  options: GateOptions,
): string | null {
  if (!isHeld(profile)) {
    return null;
  }
  const { paths, apiPath = '' } = options;
  const current = pathname || '/';
  if (exemptPaths(paths).some((path) => isUnder(current, path))) {
    return null;
  }
  if (awaitingConfirmation(profile)) {
    // Ahead of the profile exemption on purpose: the profile and its form are
    // exactly where this user cannot finish, and a save that lands them on the
    // profile's view is the moment to send them on.
    return current === paths.confirmEmail ? null : paths.confirmEmail;
  }
  if (
    isUnder(current, paths.completeProfile) ||
    onProfile(profile, current, apiPath) ||
    isUnder(current, options.editPath(profile!.profile!))
  ) {
    return null;
  }
  return paths.completeProfile;
}
