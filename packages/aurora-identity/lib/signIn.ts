/**
 * What the sign-in block and the group view read from the root loader.
 *
 * Aurora renders a block or a content-type view with no loader of its own,
 * so what they need from the backend is asked for by `rootLoaderData`
 * utilities (`config/server`), only on a page that has such a block or is
 * such a group, and read here through the root route's data.
 * @module lib/signIn
 */
import config from '@plone/registry';
import { endpoints } from '@plone-collective/identity-core';
import type {
  GroupMembers,
  LoginOption,
  UserAccount,
} from '@plone-collective/identity-core';

import { backendUrl } from './backend';

/** Where the sign-in block's data sits in the root loader's. */
export const SIGN_IN_KEY = 'identitySignIn';

/** Where the group view's data sits in the root loader's. */
export const GROUP_MEMBERS_KEY = 'identityGroupMembers';

/** What the sign-in block is given. */
export interface SignInData {
  /** The ways in, for a visitor and for an editor's preview. */
  providers: LoginOption[];
  /** Whether the password form is offered. */
  showPloneLogin: boolean;
  /** Who is signed in; absent for a visitor. */
  user?: {
    userid: string;
    username?: string | null;
    fullname?: string | null;
    /** What `@user-account` says about them, or null when it would not. */
    account: UserAccount | null;
  };
}

/** What the group view is given. */
export interface GroupMembersData {
  /** The group the answer is about. */
  group: string;
  /** The search the page was asked for, and its page. */
  query: string;
  page: number;
  /** `@group-members`' answer, or null when the caller may not read it. */
  members: GroupMembers | null;
}

/**
 * Whether a content's blocks hold a block of a type, at any depth.
 *
 * Walks every object under `blocks`, so a block inside a grid, and a block
 * in a Plate document, which keeps a block's data on its node, are found
 * alike.
 *
 * @param blocks The content's `blocks`.
 * @param type The block type.
 * @returns Whether one is there.
 */
export function holdsBlock(blocks: unknown, type: string): boolean {
  const seen = new Set<unknown>();
  const stack: unknown[] = [blocks];
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== 'object' || seen.has(node)) continue;
    seen.add(node);
    if ((node as Record<string, unknown>)['@type'] === type) return true;
    stack.push(...Object.values(node as Record<string, unknown>));
  }
  return false;
}

/**
 * Ask the backend for this add-on's ways in, among `GET @login`'s options.
 *
 * Other PAS plugins may list options there too; only this add-on's carry
 * what `LoginForm` draws, so the rest are left out, as the Volto add-on does.
 *
 * @param request The request for the page.
 * @returns The options, or none when the backend could not say.
 */
export async function listOptions(request: Request): Promise<LoginOption[]> {
  try {
    const answer = await fetch(
      backendUrl(config.settings.apiPath, request.url, endpoints.login()),
      { headers: { Accept: 'application/json' } },
    );
    if (!answer.ok) {
      return [];
    }
    const listing = (await answer.json()) as {
      options?: { plugin?: string }[];
    };
    return (listing.options ?? []).filter(
      (option): option is LoginOption => option?.plugin === 'identity',
    );
  } catch {
    // No providers is a page with the password form on it: an unreachable
    // backend costs the buttons, not the way in.
    return [];
  }
}
