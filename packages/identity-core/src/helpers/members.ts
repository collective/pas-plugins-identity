/**
 * A group's members page, in either frontend: what it reads from the URL,
 * what it offers to add, and the request each change sends.
 *
 * Every request goes to an endpoint that already exists:
 *
 * - the members are read from `@group-members/<id>?direct=1`, a page at a
 *   time, which also says whether the caller may change them;
 * - people and groups are found with plone.restapi's `@users?search=` and
 *   `@groups?query=`;
 * - they are added, and people removed, with plone.restapi's
 *   `PATCH @groups/<id>`;
 * - a nested group is removed by writing its own `group_ids`, because
 *   `PATCH @groups/<id>` cannot -- see `memberRemoval`.
 * @module helpers/members
 */
import type { GroupMember } from '../types';

/** How many members a page of a group's members holds. */
export const MEMBERS_PAGE_SIZE = 10;

/** How many people and how many groups a search for candidates offers. */
export const CANDIDATE_LIMIT = 10;

/** The query-string parameter the member search is kept in. */
export const QUERY_PARAMETER = 'q';

/** The query-string parameter the page of members is kept in. */
export const PAGE_PARAMETER = 'page';

/** How long typing has to pause before a search is sent. */
export const SEARCH_DELAY = 300;

/** Somebody, or some group, who could be added. */
export interface Candidate {
  id: string;
  /** The person's name or the group's title. */
  title: string;
  type: 'user' | 'group';
  /** A login or an email, to tell two people of one name apart. */
  detail?: string;
}

/** A user as `@users?search=` lists them. */
export interface UserListing {
  id: string;
  fullname?: string | null;
  username?: string | null;
  email?: string | null;
}

/** A group as `@groups?query=` lists it. */
export interface GroupListing {
  id: string;
  title?: string | null;
}

/**
 * Read the member search out of a query string.
 *
 * @param search The query string, with or without its `?`.
 * @returns The query, trimmed; empty when there is none.
 */
export function memberQueryOf(search: string): string {
  return (new URLSearchParams(search).get(QUERY_PARAMETER) ?? '').trim();
}

/**
 * Read the page of members out of a query string.
 *
 * @param search The query string, with or without its `?`.
 * @returns The page, counted from 1; 1 when there is none or it is not a
 *   page number.
 */
export function memberPageOf(search: string): number {
  const page = parseInt(
    new URLSearchParams(search).get(PAGE_PARAMETER) ?? '',
    10,
  );
  return Number.isFinite(page) && page > 1 ? page : 1;
}

/** A listing as plone.restapi answers it: a list, or a batch holding one. */
export type Listing<T> = T[] | { items?: T[] | null } | null | undefined;

/**
 * The entries of a listing, whichever shape it came in.
 *
 * `@users?search=` answers with a batch, `{items, items_total}`, and
 * `@groups?query=` with a bare list. Volto's reducers take either; a frontend
 * reading the answer itself has to as well.
 *
 * @param listing The answer.
 * @returns Its entries; none for anything else.
 */
export function listingItems<T>(listing: Listing<T>): T[] {
  if (Array.isArray(listing)) return listing;
  const items = listing?.items;
  return Array.isArray(items) ? items : [];
}

/**
 * Turn the backend's search results into candidates to add.
 *
 * @param users From `@users?search=`: a batch, or the list inside it.
 * @param groups From `@groups?query=`.
 * @returns Groups first, at most `CANDIDATE_LIMIT` of them, then people.
 */
export function toCandidates(
  users: Listing<UserListing>,
  groups: Listing<GroupListing>,
): Candidate[] {
  return [
    ...listingItems(groups)
      .slice(0, CANDIDATE_LIMIT)
      .map((group) => ({
        id: group.id,
        title: group.title || group.id,
        type: 'group' as const,
      })),
    ...listingItems(users).map((user) => ({
      id: user.id,
      title: user.fullname || user.username || user.id,
      type: 'user' as const,
      detail: user.username || user.email || undefined,
    })),
  ];
}

/**
 * The body of the `PATCH @groups/<id>` that adds the candidates picked.
 *
 * @param selected Everybody picked.
 * @returns The body.
 */
export function membersAddition(selected: Candidate[]): {
  users: Record<string, boolean>;
} {
  return { users: Object.fromEntries(selected.map((c) => [c.id, true])) };
}

/** The request that takes one member out of a group. */
export type MemberRemoval =
  | {
      /** A person: `PATCH @groups/<id>` with this body. */
      kind: 'user';
      body: { users: Record<string, boolean> };
    }
  | {
      /**
       * A nested group: `PATCH` its own content, at `url`, with this body --
       * the same request its edit form sends.
       */
      kind: 'group';
      url: string;
      body: { group_ids: string[] };
    };

/**
 * Say how to take a member out of a group.
 *
 * `PATCH @groups/<id>` removes only what PlonePAS lists as the group's
 * members, and that list holds userids: a nested group is never in it, so
 * asking plone.restapi to remove one changes nothing. The nesting is stored
 * on the inner group, as its own `group_ids`, so a nested group with a page
 * of its own is removed by writing that field there. One without a page is
 * sent to `PATCH @groups/<id>` as a person would be: there is nowhere else.
 *
 * @param member The member to remove.
 * @param groupId The group they are removed from.
 * @returns The request, with the nested group's URL as the backend gave it.
 */
export function memberRemoval(
  member: GroupMember,
  groupId: string,
): MemberRemoval {
  if (member.type === 'group' && member.profile_url) {
    return {
      kind: 'group',
      url: member.profile_url,
      body: { group_ids: member.through.filter((g) => g !== groupId) },
    };
  }
  return { kind: 'user', body: { users: { [member.id]: false } } };
}
