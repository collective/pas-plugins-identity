import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@plone/registry';

import { groupMembersData, signInBlockData } from './server';
import { fakeBackend, session } from '../lib/testing';
import { GROUP_MEMBERS_KEY, holdsBlock, SIGN_IN_KEY } from '../lib/signIn';

/** A session token for `alice`: only its claims are read here. */
const ALICE_TOKEN = [
  'e30',
  btoa(JSON.stringify({ sub: 'alice' })).replace(/=+$/, ''),
  'sig',
].join('.');

/** A page holding the sign-in block, inside a grid. */
const PAGE = {
  '@type': 'Document',
  id: 'welcome',
  blocks: {
    grid: {
      '@type': 'gridBlock',
      blocks: { one: { '@type': 'identitySignIn' } },
    },
  },
};

const OPTIONS = {
  options: [
    { plugin: 'identity', id: 'github', title: 'GitHub' },
    { plugin: 'other', id: 'x', title: 'Someone else' },
  ],
};

/**
 * A request for a page, from a visitor or from somebody signed in.
 *
 * @param url The page.
 * @param token Their session token, if they have one.
 * @returns The request.
 */
async function visit(url: string, token?: string): Promise<Request> {
  return new Request(url, {
    headers: token ? { Cookie: await session(token) } : {},
  });
}

describe('holdsBlock', () => {
  it('finds a block at any depth', () => {
    expect(holdsBlock(PAGE.blocks, 'identitySignIn')).toBe(true);
  });

  it('finds a block on a Plate node', () => {
    expect(
      holdsBlock(
        {
          main: { value: [{ type: 'plone-block', '@type': 'identitySignIn' }] },
        },
        'identitySignIn',
      ),
    ).toBe(true);
  });

  it('finds nothing on a page without one', () => {
    expect(holdsBlock({ a: { '@type': 'slate' } }, 'identitySignIn')).toBe(
      false,
    );
    expect(holdsBlock(undefined, 'identitySignIn')).toBe(false);
  });
});

describe('the sign-in block data', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks nothing on a page without the block', async () => {
    const received = fakeBackend({});

    expect(
      await signInBlockData(
        {
          request: await visit('http://site.example/page'),
          content: { '@type': 'Document', blocks: {} },
        },
        {},
      ),
    ).toEqual({ status: 200, data: {} });
    expect(received).toEqual([]);
  });

  it("offers a visitor this add-on's ways in", async () => {
    fakeBackend({ 'GET /@login': () => Response.json(OPTIONS) });

    const answer = await signInBlockData(
      { request: await visit('http://site.example/welcome'), content: PAGE },
      {},
    );

    expect(answer.data).toEqual({
      [SIGN_IN_KEY]: {
        providers: [OPTIONS.options[0]],
        showPloneLogin: false,
      },
    });
  });

  it('reads the account of somebody signed in', async () => {
    const account = { userid: 'alice', fullname: 'Alice Liddell' };
    const received = fakeBackend({
      'GET /@login': () => Response.json(OPTIONS),
      'GET /@user-account/alice?events=100': () => Response.json(account),
      'GET /@users/alice': () =>
        Response.json({ id: 'alice', username: 'alice@example.com' }),
    });

    const answer = await signInBlockData(
      {
        request: await visit('http://site.example/welcome', ALICE_TOKEN),
        content: PAGE,
      },
      {},
    );

    expect(
      (answer.data as Record<string, { user?: unknown }>)[SIGN_IN_KEY].user,
    ).toEqual({
      userid: 'alice',
      username: 'alice@example.com',
      fullname: undefined,
      account,
    });
    expect(received.map((request) => request.path).sort()).toEqual([
      '/@login',
      '/@user-account/alice?events=100',
      '/@users/alice',
    ]);
  });

  it('greets without an account the backend would not give', async () => {
    fakeBackend({ 'GET /@login': () => Response.json(OPTIONS) });

    const answer = await signInBlockData(
      {
        request: await visit('http://site.example/welcome', ALICE_TOKEN),
        content: PAGE,
      },
      {},
    );

    expect(
      (answer.data as Record<string, { user?: { account: unknown } }>)[
        SIGN_IN_KEY
      ].user?.account,
    ).toBeNull();
  });
});

describe('the group view data', () => {
  beforeEach(() => {
    config.settings.apiPath = 'http://localhost:8080/Plone';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks nothing on a page that is not a group', async () => {
    const received = fakeBackend({});

    expect(
      await groupMembersData({
        request: await visit('http://site.example/page'),
        content: { '@type': 'Document', id: 'page' },
      }),
    ).toEqual({ status: 200, data: {} });
    expect(received).toEqual([]);
  });

  it('reads the page of members the URL asks for', async () => {
    const members = { group: 'staff', items: [], members_total: 3 };
    const received = fakeBackend({
      'GET /@group-members/staff?query=ali&b_size=10&b_start=10': () =>
        Response.json(members),
    });

    const answer = await groupMembersData({
      request: await visit(
        'http://site.example/groups/staff?q=ali&page=2',
        ALICE_TOKEN,
      ),
      content: { '@type': 'UserGroup', id: 'staff' },
    });

    expect(answer.data).toEqual({
      [GROUP_MEMBERS_KEY]: { group: 'staff', query: 'ali', page: 2, members },
    });
    expect(received).toHaveLength(1);
  });

  it('holds no members when the backend refuses them', async () => {
    fakeBackend({});

    const answer = await groupMembersData({
      request: await visit('http://site.example/groups/staff'),
      content: { '@type': 'UserGroup', id: 'staff' },
    });

    expect(
      (answer.data as Record<string, { members: unknown }>)[GROUP_MEMBERS_KEY]
        .members,
    ).toBeNull();
  });
});
