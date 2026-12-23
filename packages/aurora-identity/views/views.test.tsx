import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import config from '@plone/registry';
import type {
  GroupMember,
  GroupMembers,
} from '@plone-collective/identity-core';

import GroupView from './GroupView';
import ProfileView, { mayManage } from './ProfileView';
import { GROUP_MEMBERS_KEY } from '../lib/signIn';

/** The site's own components, which the views take from the registry. */
function Plain({ children }: { children?: ReactNode }) {
  return <div>{children}</div>;
}

function PlainButton({ children }: { children?: ReactNode }) {
  return <button type="submit">{children}</button>;
}

function PlainPagination({ totalPages }: { totalPages: number }) {
  return <nav aria-label="Pages">{totalPages} pages</nav>;
}

const ALICE: GroupMember = {
  '@id': 'a',
  id: 'alice',
  fullname: 'Alice Liddell',
  login: 'alice',
  profile_url: 'http://site.example/identity-profiles/alice',
  through: ['developers'],
  type: 'user',
};

/**
 * A page of a group's members.
 *
 * @param overrides What differs from a group of one, readable by the caller.
 * @returns The listing.
 */
function members(overrides: Partial<GroupMembers> = {}): GroupMembers {
  return {
    '@id': 'x',
    group: 'staff',
    items_total: 1,
    items: [ALICE],
    members_total: 3,
    direct_members_total: 1,
    nested_groups: [
      {
        '@id': 'n',
        id: 'developers',
        title: 'Developers',
        group_url: 'http://site.example/identity-groups/developers',
      },
    ],
    parent_groups: [],
    can_manage: false,
    ...overrides,
  };
}

const GROUP = {
  '@id': 'http://site.example/identity-groups/staff',
  '@type': 'UserGroup',
  id: 'staff',
  title: 'Staff',
  description: 'Everybody on the payroll.',
};

/**
 * Render a view as Aurora does: under the root route, from its data.
 *
 * @param View The view.
 * @param data The root loader's data.
 * @param url Where.
 */
async function renderView(
  View: ComponentType,
  data: Record<string, unknown>,
  url = '/identity-groups/staff',
) {
  const router = createMemoryRouter(
    [{ id: 'root', path: '*', loader: () => data, Component: View }],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  await screen.findByRole('heading', { level: 1 });
}

beforeAll(() => {
  config.registerComponent({ name: 'Container', component: Plain });
  config.registerComponent({ name: 'Button', component: PlainButton });
  config.registerComponent({ name: 'Pagination', component: PlainPagination });
});

describe('GroupView', () => {
  it('says how many are in the group, and lists a page of them', async () => {
    await renderView(GroupView, {
      content: GROUP,
      [GROUP_MEMBERS_KEY]: {
        group: 'staff',
        query: '',
        page: 1,
        members: members(),
      },
    });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Staff');
    expect(screen.getByText('Everybody on the payroll.')).toBeTruthy();
    expect(screen.getByText('through nested groups')).toBeTruthy();
    expect(screen.getByText('Alice Liddell').getAttribute('href')).toBe(
      '/identity-profiles/alice',
    );
    expect(screen.getByText('Developers').getAttribute('href')).toBe(
      '/identity-groups/developers',
    );
  });

  it('offers the members page to somebody who may change them', async () => {
    await renderView(GroupView, {
      content: GROUP,
      [GROUP_MEMBERS_KEY]: {
        group: 'staff',
        query: '',
        page: 1,
        members: members({ can_manage: true }),
      },
    });

    expect(screen.getByText('Manage members').getAttribute('href')).toBe(
      '/@@manage-members/identity-groups/staff',
    );
  });

  it('says so when a search matched nobody', async () => {
    await renderView(GroupView, {
      content: GROUP,
      [GROUP_MEMBERS_KEY]: {
        group: 'staff',
        query: 'zelda',
        page: 1,
        members: members({ items: [], items_total: 0 }),
      },
    });

    expect(
      screen.getByText('Nobody in this group matches “zelda”.'),
    ).toBeTruthy();
  });

  it('pages when there is more than one page', async () => {
    await renderView(GroupView, {
      content: GROUP,
      [GROUP_MEMBERS_KEY]: {
        group: 'staff',
        query: '',
        page: 1,
        members: members({ items_total: 31 }),
      },
    });

    expect(screen.getByRole('navigation').textContent).toBe('4 pages');
  });

  it('is a page with a note for somebody who may not read the members', async () => {
    await renderView(GroupView, {
      content: GROUP,
      [GROUP_MEMBERS_KEY]: {
        group: 'staff',
        query: '',
        page: 1,
        members: null,
      },
    });

    expect(
      screen.getByText(/You can see this group but not who is in it/),
    ).toBeTruthy();
    expect(screen.queryByRole('search')).toBeNull();
  });

  it('says so for a group with nobody in it', async () => {
    await renderView(GroupView, {
      content: GROUP,
      [GROUP_MEMBERS_KEY]: {
        group: 'staff',
        query: '',
        page: 1,
        members: members({ items: [], items_total: 0, members_total: 0 }),
      },
    });

    expect(screen.getByText('Nobody is in this group yet.')).toBeTruthy();
  });
});

describe('ProfileView', () => {
  const PROFILE = {
    '@type': 'UserProfile',
    id: 'alice',
    login: 'alice@example.com',
    fullname: 'Alice Liddell',
    description: 'Curiouser and curiouser.',
  };

  it('heads the page with the person', async () => {
    await renderView(ProfileView, { content: PROFILE });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Alice Liddell',
    );
    expect(screen.getByText('Curiouser and curiouser.')).toBeTruthy();
    expect(screen.queryByText('Account')).toBeNull();
  });

  it('links somebody who may manage the site to the account page', async () => {
    await renderView(ProfileView, {
      content: {
        ...PROFILE,
        '@components': { actions: { user: [{ id: 'plone_setup' }] } },
      },
    });

    expect(screen.getByText('Account').getAttribute('href')).toBe(
      '/@@controlpanel/users/alice/account',
    );
  });

  it('reads who may manage from the content actions', () => {
    expect(mayManage({})).toBe(false);
    expect(
      mayManage({ '@components': { actions: { user: [{ id: 'logout' }] } } }),
    ).toBe(false);
  });
});
