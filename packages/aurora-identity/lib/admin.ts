/**
 * Calling the backend from a control panel's loader or action.
 *
 * Every control panel route calls the backend as the signed-in Manager, the
 * way the Volto add-on's actions do, and reads the same three outcomes from
 * the answer: it worked, the session is gone, or the backend refused and
 * said why.
 * @module lib/admin
 */
import { redirectWithClearedCookie } from '@plone/react-router';
import { parseServerValidationErrors } from '@plone/cmsui/components/Form/validation';

import { callBackend } from './api';

/** Why the backend refused a request, ready for a form to show. */
export interface Refusal {
  /** The HTTP status, or 502 when the backend was not reached at all. */
  status: number;
  /** The backend's own message, in the site's language. */
  message: string;
  /**
   * Errors by field, when the backend validated a schema and named the
   * fields: what `plone.restapi` answers a control panel `PATCH` with.
   */
  fields?: Record<string, string[]>;
}

/** The options `callBackend` takes, the session included. */
type CallOptions = Parameters<typeof callBackend>[2] & { token: string };

/**
 * Send somebody whose session the backend no longer accepts to sign in, and
 * back here afterwards.
 *
 * @param comeBackTo The path to return to.
 * @returns The redirect, to throw.
 */
export function signInAgain(comeBackTo: string): Promise<Response> {
  return redirectWithClearedCookie(
    `/login?came_from=${encodeURIComponent(comeBackTo)}`,
  );
}

/**
 * Call the backend as the signed-in user.
 *
 * A 401 means the session ended, and is answered by sending the user to sign
 * in again: the redirect is thrown, so a loader or action never sees it.
 *
 * @param request The request the browser made to Aurora.
 * @param path The service path, from `endpoints`.
 * @param options The method, body and session token.
 * @param comeBackTo Where to return after signing in again.
 * @returns The backend's answer, or null when it could not be reached.
 */
export async function adminCall(
  request: Request,
  path: string,
  options: CallOptions,
  comeBackTo: string,
): Promise<Response | null> {
  let answer: Response;
  try {
    answer = await callBackend(request, path, options);
  } catch {
    return null;
  }
  if (answer.status === 401) {
    throw await signInAgain(comeBackTo);
  }
  return answer;
}

/**
 * Read a JSON answer, or nothing when the call failed.
 *
 * @param answer The backend's answer.
 * @returns The body, or null.
 */
export async function jsonOf<T>(answer: Response | null): Promise<T | null> {
  if (!answer?.ok) return null;
  try {
    return (await answer.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Say why the backend refused.
 *
 * The add-on's own services answer `{"error": {"type", "message"}}`;
 * `plone.restapi` answers `{"type", "message"}`, with the field errors in the
 * message when it validated a schema.
 *
 * @param answer The backend's answer, or null when it was not reached.
 * @returns The refusal.
 */
export async function refusalOf(answer: Response | null): Promise<Refusal> {
  if (!answer) return { status: 502, message: '' };
  let body: { error?: { message?: unknown }; message?: unknown } | null = null;
  try {
    body = await answer.json();
  } catch {
    // An answer without a JSON body still has a status.
  }
  const message = String(body?.error?.message ?? body?.message ?? '');
  // The field errors, when it validated a schema; parsed as CMS UI's own
  // control panel form parses them.
  const fields = parseServerValidationErrors(message);
  return Object.keys(fields).length
    ? { status: answer.status, message, fields }
    : { status: answer.status, message };
}

/** A control panel's settings, as `@controlpanels/<id>` serves them. */
export interface Configlet {
  '@id': string;
  title?: string;
  schema: {
    fieldsets: { id: string; title: string; fields: string[] }[];
    properties: Record<string, Record<string, unknown>>;
    required?: string[];
  };
  data: Record<string, unknown>;
}

/**
 * Save a control panel's settings.
 *
 * @param request The request the browser made to Aurora.
 * @param token The session token.
 * @param path The configlet's service path.
 * @param values The form's values.
 * @param comeBackTo Where to return after signing in again.
 * @returns Null once saved, or why the backend refused.
 */
export async function saveConfiglet(
  request: Request,
  token: string,
  path: string,
  values: Record<string, unknown>,
  comeBackTo: string,
): Promise<Refusal | null> {
  // The `@id` is the panel's address, not a setting.
  const settings = Object.fromEntries(
    Object.entries(values).filter(([key]) => key !== '@id'),
  );
  const answer = await adminCall(
    request,
    path,
    { token, method: 'PATCH', body: settings },
    comeBackTo,
  );
  return answer?.ok ? null : refusalOf(answer);
}
