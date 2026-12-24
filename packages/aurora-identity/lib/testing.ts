/**
 * What the control panel tests share: a signed-in request, and a backend
 * that answers by service path.
 *
 * Only tests import this.
 * @module lib/testing
 */
import { vi } from 'vitest';
import { setAuthOnResponse } from '@plone/react-router';

/** What `data()` gives a loader or action to return: a body and a status. */
export interface Held<T> {
  data: T;
  init: ResponseInit | null;
}

/** One answer the fake backend gives: by method and service path. */
export type Answer = (body: Record<string, unknown>) => Response;

/** A request the fake backend received. */
export interface Received {
  method: string;
  path: string;
  body: unknown;
}

/**
 * The session cookie Aurora sets for a token.
 *
 * @param token The session token.
 * @returns The cookie, as a `Cookie` header carries it.
 */
export async function session(token = 'a.b.c'): Promise<string> {
  const answer = await setAuthOnResponse(new Response(), token);
  return answer.headers.get('Set-Cookie')!.split(';')[0];
}

/**
 * A request from a signed-in Manager.
 *
 * @param url The URL, on the public site.
 * @param init The method, body and headers.
 * @returns The request.
 */
export async function signedIn(
  url: string,
  init: RequestInit = {},
): Promise<Request> {
  return new Request(url, {
    ...init,
    headers: { ...(init.headers ?? {}), Cookie: await session() },
  });
}

/**
 * A JSON request from a signed-in Manager, as a fetcher submits a form.
 *
 * @param url The URL, on the public site.
 * @param body The JSON body.
 * @returns The request.
 */
export function signedInJson(url: string, body: unknown): Promise<Request> {
  return signedIn(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Replace `fetch` with a backend answering by `<METHOD> <service path>`.
 *
 * A request nothing answers gets a 404, as the backend gives for a service
 * it does not have.
 *
 * @param answers The answers.
 * @returns What the backend received, in order.
 */
export function fakeBackend(answers: Record<string, Answer>): Received[] {
  const received: Received[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? 'GET';
      const path = String(url).split('/VirtualHostRoot')[1] ?? String(url);
      const body = init.body ? JSON.parse(String(init.body)) : {};
      received.push({ method, path, body });
      const answer = answers[`${method} ${path}`];
      return answer
        ? answer(body)
        : Response.json({ error: { message: 'Not found' } }, { status: 404 });
    }),
  );
  return received;
}

/**
 * Run a loader or action where it is expected to throw a redirect.
 *
 * @param run The call.
 * @returns The redirect it threw.
 */
export async function thrown(run: () => Promise<unknown>): Promise<Response> {
  try {
    await run();
  } catch (error) {
    return error as Response;
  }
  throw new Error('Nothing was thrown');
}
