import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { action, loader } from './manage-members';
import { fakeBackend, signedIn, thrown } from '../lib/testing';

const PAGE = 'http://site.example/@@manage-members/groups/editors';

/** The group Aurora loaded for the page's path. */
const GROUP = {
  '@id': '/groups/editors',
  id: 'editors',
  title: 'Editors',
};

/** The router context, holding the group as the page's content. */
const context = { get: () => GROUP };

const LISTING = {
  '@id': 'x',
  group: 'editors',
  items_total: 1,
  items: [
    {
      '@id': 'y',
      id: 'alice',
      fullname: 'Alice',
      login: 'alice',
      profile_url: null,
      through: ['editors'],
      type: 'user',
    },
  ],
  members_total: 1,
  direct_members_total: 1,
  nested_groups: [],
  parent_groups: [],
  can_manage: true,
};

type LoaderArgs = Parameters<typeof loader>[0];
type ActionArgs = Parameters<typeof action>[0];

/**
 * Run the loader for a visit to the page.
 *
 * @param url The page's URL.
 * @returns What the loader answered.
 */
async function load(url = PAGE) {
  return loader({
    request: await signedIn(url),
    params: { '*': 'groups/editors' },
    context,
  } as unknown as LoaderArgs);
}

/**
 * Run the action with a form, as the page's fetchers submit it.
 *
 * @param fields The form's fields.
 * @returns What the action answered.
 */
async function act(fields: Record<string, string>) {
  return action({
    request: await signedIn(PAGE, {
      method: 'POST',
      body: new URLSearchParams(fields),
    }),
    params: { '*': 'groups/editors' },
    context,
  } as unknown as ActionArgs);
}

describe('the members page', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads a page of the group's direct members, narrowed by the search", async () => {
    const received = fakeBackend({
      'GET /@group-members/editors?query=ali&direct=1&b_size=10&b_start=10':
        () => Response.json(LISTING),
    });

    expect(await load(`${PAGE}?q=ali&page=2`)).toEqual({
      group: { id: 'editors', title: 'Editors', url: '/groups/editors' },
      query: 'ali',
      result: LISTING,
      refused: false,
    });
    expect(received).toHaveLength(1);
  });

  it('refuses somebody who may not change the members', async () => {
    fakeBackend({
      'GET /@group-members/editors?direct=1&b_size=10': () =>
        Response.json({ ...LISTING, can_manage: false }),
    });

    expect((await load()).refused).toBe(true);
  });

  it('refuses when the listing could not be read', async () => {
    fakeBackend({
      'GET /@group-members/editors?direct=1&b_size=10': () =>
        Response.json({ message: 'Forbidden' }, { status: 403 }),
    });

    expect(await load()).toMatchObject({ result: null, refused: true });
  });

  it('sends somebody whose session ended to sign in, and back here', async () => {
    fakeBackend({
      'GET /@group-members/editors?query=x&direct=1&b_size=10': () =>
        new Response(null, { status: 401 }),
    });

    const redirect = await thrown(() => load(`${PAGE}?q=x`));

    expect(redirect.headers.get('Location')).toBe(
      `/login?came_from=${encodeURIComponent('/@@manage-members/groups/editors?q=x')}`,
    );
  });

  it('searches people by name and email, and groups, for candidates', async () => {
    fakeBackend({
      // A batch, as plone.restapi answers `@users?search=`; groups come as
      // a bare list.
      'GET /@users?search=bo&limit=10': () =>
        Response.json({
          '@id': 'http://site.example/@users',
          items: [{ id: 'bob', fullname: 'Bob', username: 'bob' }],
          items_total: 1,
        }),
      'GET /@groups?query=bo': () =>
        Response.json([{ id: 'board', title: 'Board' }]),
    });

    expect(await act({ intent: 'search', query: ' bo ' })).toEqual({
      intent: 'search',
      query: 'bo',
      candidates: [
        { id: 'board', title: 'Board', type: 'group' },
        { id: 'bob', title: 'Bob', type: 'user', detail: 'bob' },
      ],
    });
  });

  it('asks the backend nothing for an empty search', async () => {
    const received = fakeBackend({});

    expect(await act({ intent: 'search', query: '  ' })).toEqual({
      intent: 'search',
      query: '',
      candidates: [],
    });
    expect(received).toEqual([]);
  });

  it('adds everybody picked with one request', async () => {
    const received = fakeBackend({
      'PATCH /@groups/editors': () => new Response(null, { status: 204 }),
    });

    const result = await act({
      intent: 'add',
      members: JSON.stringify([
        { id: 'bob', title: 'Bob', type: 'user' },
        { id: 'board', title: 'Board', type: 'group' },
      ]),
    });

    expect(result).toEqual({ intent: 'add' });
    expect(received).toEqual([
      {
        method: 'PATCH',
        path: '/@groups/editors',
        body: { users: { bob: true, board: true } },
      },
    ]);
  });

  it('removes a person through the group', async () => {
    const received = fakeBackend({
      'PATCH /@groups/editors': () => new Response(null, { status: 204 }),
    });

    await act({ intent: 'remove', members: JSON.stringify(LISTING.items[0]) });

    expect(received[0]).toEqual({
      method: 'PATCH',
      path: '/@groups/editors',
      body: { users: { alice: false } },
    });
  });

  it('removes a nested group by writing its own groups, on its own page', async () => {
    const received = fakeBackend({
      'PATCH /groups/reviewers': () => new Response(null, { status: 204 }),
    });

    await act({
      intent: 'remove',
      members: JSON.stringify({
        ...LISTING.items[0],
        id: 'reviewers',
        type: 'group',
        login: null,
        profile_url: 'http://site.example/groups/reviewers',
        through: ['editors', 'staff'],
      }),
    });

    expect(received[0]).toEqual({
      method: 'PATCH',
      path: '/groups/reviewers',
      body: { group_ids: ['staff'] },
    });
  });

  it('says why the backend refused a change', async () => {
    fakeBackend({
      'PATCH /@groups/editors': () =>
        Response.json({ message: 'Not allowed' }, { status: 403 }),
    });

    expect(
      await act({
        intent: 'remove',
        members: JSON.stringify(LISTING.items[0]),
      }),
    ).toEqual({
      intent: 'remove',
      refusal: { status: 403, message: 'Not allowed' },
    });
  });

  it.each([
    [{ intent: 'add', members: 'not json' }],
    [{ intent: 'remove' }],
    [{ intent: 'rename' }],
  ])('turns down a request it does not understand: %j', async (fields) => {
    const received = fakeBackend({});

    expect(await act(fields)).toMatchObject({
      refusal: { status: 400 },
    });
    expect(received).toEqual([]);
  });
});
