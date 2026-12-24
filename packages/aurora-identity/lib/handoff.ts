/**
 * Handing the session token to an application on this computer, in loaders.
 *
 * The contract is `identity-core`'s `helpers/handoff`, the one the Volto
 * add-on follows: a command-line tool opens the login page with a loopback
 * `return_url` and a `state`, the request is kept in a cookie until the
 * person is signed in, and the `loginHandoff` page asks before the browser
 * posts the token there. The Volto add-on keeps the cookie in the browser;
 * here every step that reads or writes it is a loader or an action, so it
 * travels in the request's `Cookie` header and the answer's `Set-Cookie`.
 * @module lib/handoff
 */
import {
  asksToChoose,
  handoffCookie,
  parseHandoffCookie,
  readHandoffRequest,
} from '@plone-collective/identity-core';
import type { HandoffRequest } from '@plone-collective/identity-core';

import { HANDOFF_PATH } from './paths';

/**
 * The request pending in a request's cookies, checked again.
 *
 * @param request The request.
 * @returns The pending handoff, or null.
 */
export function pendingHandoffOf(request: Request): HandoffRequest | null {
  return parseHandoffCookie(request.headers.get('Cookie'));
}

/**
 * Where a sign-in lands: the handoff page while a request is pending, and
 * otherwise where it was going.
 *
 * @param request The request that finished the sign-in.
 * @param target Where the sign-in would otherwise land.
 * @returns The path.
 */
export function landingFor(request: Request, target: string): string {
  return pendingHandoffOf(request) ? HANDOFF_PATH : target;
}

/**
 * What a visit to the login page does with a handoff.
 *
 * A loopback `return_url` with its `state` is kept until the consent page.
 * Any other visit forgets an earlier request, so one somebody abandoned does
 * not ask its question at their next ordinary sign-in -- except `?choose`,
 * which is the callback page sending somebody back to the options in the
 * middle of the same request.
 *
 * @param request The request for the login page.
 * @returns The `Set-Cookie` value to answer with, if any, and whether this
 *   visit carries a request to keep.
 */
export function loginHandoff(request: Request): {
  cookie: string | null;
  starts: boolean;
} {
  const search = new URL(request.url).search;
  const asked = readHandoffRequest(search);
  if (asked && asked !== 'refused') {
    return { cookie: handoffCookie(asked), starts: true };
  }
  if (!asksToChoose(search) && pendingHandoffOf(request)) {
    return { cookie: handoffCookie(), starts: false };
  }
  return { cookie: null, starts: false };
}
