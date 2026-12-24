/**
 * The add-on's server-only configuration.
 *
 * Aurora loads `config/server.ts` from every add-on into the server bundle
 * alone, which is where a `rootLoaderData` utility belongs.
 * @module config/server
 */
import type { ConfigType } from '@plone/registry';
import { getAuthFromRequest } from '@plone/react-router';
import {
  endpoints,
  GROUP_TYPE,
  memberPageOf,
  memberQueryOf,
  MEMBERS_PAGE_SIZE,
  SIGN_IN_BLOCK,
  SIGN_IN_EVENTS,
  useridFromToken,
} from '@plone-collective/identity-core';
import type {
  GroupMembers,
  UserAccount,
  UserProfile,
} from '@plone-collective/identity-core';

import { callBackend } from '../lib/api';
import { loginSettings } from '../lib/settings';
import type { IdentitySettings } from '../lib/settings';
import {
  GROUP_MEMBERS_KEY,
  holdsBlock,
  listOptions,
  SIGN_IN_KEY,
} from '../lib/signIn';
import type { GroupMembersData, SignInData } from '../lib/signIn';
import { APPLICATIONS_KEY } from '../lib/paths';
import { applicationsAvailable } from '../lib/features';
import { PROFILE_KEY } from '../lib/gate';

/** What a `rootLoaderData` utility is called with, as far as these read. */
interface LoaderArgs {
  request: Request;
  content?: { '@type'?: string; id?: string; blocks?: unknown } | null;
}

/**
 * Read a backend answer as JSON, or nothing when it failed.
 *
 * @param answer The answer, or a failed call.
 * @returns The body, or null.
 */
async function bodyOf<T>(answer: Promise<Response>): Promise<T | null> {
  try {
    const response = await answer;
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/**
 * What the sign-in block needs, on a page that has one.
 *
 * The ways in, always: a visitor is offered them, and an editor may preview
 * them. For somebody signed in, also their `@user-account` and their
 * `@users` entry, which is where the name they sign in with is.
 *
 * @param args The root loader's arguments.
 * @param identity The add-on's settings.
 * @returns The envelope Aurora merges into the root loader's data.
 */
export async function signInBlockData(
  { request, content }: LoaderArgs,
  identity: Partial<IdentitySettings> | undefined,
) {
  if (!holdsBlock(content?.blocks, SIGN_IN_BLOCK)) {
    return { status: 200, data: {} };
  }
  const settings = loginSettings(identity, process.env);
  const token = await getAuthFromRequest(request);
  const userid = useridFromToken(token);
  const [providers, account, user] = await Promise.all([
    listOptions(request),
    userid
      ? bodyOf<UserAccount>(
          callBackend(request, endpoints.userAccount(userid, SIGN_IN_EVENTS), {
            token,
          }),
        )
      : null,
    userid
      ? bodyOf<UserProfile>(
          callBackend(request, endpoints.user(userid), { token }),
        )
      : null,
  ]);
  const data: SignInData = {
    providers,
    showPloneLogin: settings.showPloneLogin,
    ...(userid
      ? {
          user: {
            userid,
            username: user?.username,
            fullname: user?.fullname,
            account,
          },
        }
      : {}),
  };
  return { status: 200, data: { [SIGN_IN_KEY]: data } };
}

/**
 * What the group view needs, on a group's page: one page of its members,
 * searched as the URL asks, which also carries the counts and the nesting.
 *
 * @param args The root loader's arguments.
 * @returns The envelope Aurora merges into the root loader's data.
 */
export async function groupMembersData({ request, content }: LoaderArgs) {
  if (content?.['@type'] !== GROUP_TYPE || !content.id) {
    return { status: 200, data: {} };
  }
  const search = new URL(request.url).search;
  const query = memberQueryOf(search);
  const page = memberPageOf(search);
  const token = await getAuthFromRequest(request);
  const members = await bodyOf<GroupMembers>(
    callBackend(
      request,
      endpoints.groupMembers(content.id, {
        query,
        page,
        pageSize: MEMBERS_PAGE_SIZE,
      }),
      { token },
    ),
  );
  const data: GroupMembersData = { group: content.id, query, page, members };
  return { status: 200, data: { [GROUP_MEMBERS_KEY]: data } };
}

export default function install(config: ConfigType) {
  // The signed-in user's `@my-profile`, for the profile gate, on every page.
  //
  // One request per signed-in page. The Volto add-on gets the same answer
  // for free, as an expansion of the content request it was making anyway;
  // Aurora's content request expands a fixed list an add-on cannot add to.
  config.registerUtility({
    name: 'IdentityProfileGate',
    type: 'rootLoaderData',
    method: async ({ request }: { request: Request }) => {
      const token = await getAuthFromRequest(request);
      if (!token) {
        return { status: 200, data: {} };
      }
      try {
        const answer = await callBackend(request, endpoints.myProfile(), {
          token,
        });
        if (!answer.ok) {
          // A backend that cannot answer must not make the site
          // unreachable: without an answer, the gate lets everybody through.
          return { status: answer.status, data: {} };
        }
        return { status: 200, data: { [PROFILE_KEY]: await answer.json() } };
      } catch {
        return { status: 502, data: {} };
      }
    },
  });

  // Whether to offer the applications page among the user's tools: only
  // where the authorization server is installed. Asked once per backend for
  // a few minutes, not on every page; see `lib/features`.
  config.registerUtility({
    name: 'IdentityApplications',
    type: 'rootLoaderData',
    method: async ({ request }: { request: Request }) => {
      const token = await getAuthFromRequest(request);
      if (!token) {
        return { status: 200, data: {} };
      }
      const available = await applicationsAvailable(
        request,
        token,
        config.settings.apiPath,
      );
      return { status: 200, data: { [APPLICATIONS_KEY]: available } };
    },
  });
  // The sign-in block's ways in and welcome, on a page that has one.
  config.registerUtility({
    name: 'IdentitySignIn',
    type: 'rootLoaderData',
    method: (args: LoaderArgs) =>
      signInBlockData(
        args,
        (config.settings as { identity?: Partial<IdentitySettings> }).identity,
      ),
  });

  // A page of a group's members, on the group's own page.
  config.registerUtility({
    name: 'IdentityGroupMembers',
    type: 'rootLoaderData',
    method: groupMembersData,
  });
  return config;
}
