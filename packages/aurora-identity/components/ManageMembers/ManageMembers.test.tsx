import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import type { ReactNode } from 'react';
import { SEARCH_DELAY } from '@plone-collective/identity-core';
import type {
  GroupMember,
  GroupMembers,
} from '@plone-collective/identity-core';

import AddMembers from './AddMembers';
import ManageMembersPanel from './ManageMembersPanel';
import type { ManageMembersPanelProps } from './ManageMembersPanel';

const ALICE: GroupMember = {
  '@id': 'a',
  id: 'alice',
  fullname: 'Alice',
  login: 'alice',
  profile_url: 'http://site.example/identity-profiles/alice',
  through: ['editors'],
  type: 'user',
};

const REVIEWERS: GroupMember = {
  '@id': 'r',
  id: 'reviewers',
  fullname: 'Reviewers',
  login: null,
  profile_url: null,
  through: ['editors'],
  type: 'group',
};

/**
 * A page of members.
 *
 * @param items The members.
 * @param total How many there are on every page together.
 * @returns The listing.
 */
function listing(items: GroupMember[], total = items.length): GroupMembers {
  return {
    '@id': 'x',
    group: 'editors',
    items_total: total,
    items,
    members_total: total,
    direct_members_total: total,
    nested_groups: [],
    parent_groups: [],
    can_manage: true,
  };
}

/** Print where the router is, to check what the URL was given. */
function Where() {
  const { search } = useLocation();
  return <output data-testid="search">{search}</output>;
}

/**
 * Render inside a router at a URL.
 *
 * @param ui What to render.
 * @param url Where.
 */
function renderAt(ui: ReactNode, url = '/@@manage-members/groups/editors') {
  render(
    <MemoryRouter initialEntries={[url]}>
      {ui}
      <Where />
    </MemoryRouter>,
  );
}

/**
 * The panel, with every prop it needs.
 *
 * @param props What differs.
 * @returns The panel.
 */
function panel(props: Partial<ManageMembersPanelProps> = {}) {
  return (
    <ManageMembersPanel
      groupId="editors"
      result={listing([ALICE, REVIEWERS])}
      refused={false}
      query=""
      candidateQuery=""
      onCandidateQuery={() => {}}
      candidates={[]}
      searching={false}
      busy={false}
      onAdd={() => {}}
      removing={null}
      onRemove={() => {}}
      {...props}
    />
  );
}

describe('ManageMembersPanel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('links each person to their profile and their account', () => {
    renderAt(panel());

    expect(
      screen.getByRole('link', { name: 'Alice' }).getAttribute('href'),
    ).toBe('/identity-profiles/alice');
    expect(
      screen.getByRole('link', { name: 'Account' }).getAttribute('href'),
    ).toBe('/@@controlpanel/users/alice/account');
  });

  it('marks a nested group, which has no account', () => {
    renderAt(panel());

    const row = document.querySelector('[data-member="reviewers"]')!;
    expect(row.textContent).toContain('Group');
    expect(row.querySelector('a')).toBeNull();
  });

  it('removes the member whose button was pressed', () => {
    const onRemove = vi.fn();
    renderAt(panel({ onRemove }));

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Reviewers from this group' }),
    );

    expect(onRemove).toHaveBeenCalledWith(REVIEWERS);
  });

  it('refuses, and offers nothing to change, to somebody who may not', () => {
    renderAt(panel({ refused: true }));

    expect(
      screen.getByText(/You cannot change who is in this group/),
    ).toBeTruthy();
    expect(screen.queryByText('Add members')).toBeNull();
  });

  it('says nobody matches a search that found nobody', () => {
    renderAt(panel({ result: listing([]), query: 'zed' }));

    expect(
      screen.getByText('Nobody in this group matches “zed”.'),
    ).toBeTruthy();
  });

  it('says the group has no members of its own', () => {
    renderAt(panel({ result: listing([]) }));

    expect(
      screen.getByText('Nobody is in this group itself yet.'),
    ).toBeTruthy();
  });

  it('pages a long group, keeping the search', () => {
    renderAt(
      panel({ result: listing([ALICE], 25), query: 'a' }),
      '/@@manage-members/groups/editors?q=a',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));

    expect(screen.getByTestId('search').textContent).toBe('?q=a&page=3');
  });

  it('writes the search to the URL once typing pauses, from the first page', () => {
    vi.useFakeTimers();
    renderAt(panel(), '/@@manage-members/groups/editors?page=2');

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search members' }),
      {
        target: { value: 'ali' },
      },
    );
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY);
    });

    expect(screen.getByTestId('search').textContent).toBe('?q=ali');
  });

  it('never offers the group as a member of itself', () => {
    renderAt(
      panel({
        candidateQuery: 'edi',
        candidates: [
          { id: 'editors', title: 'Editors', type: 'group' },
          { id: 'edith', title: 'Edith', type: 'user' },
        ],
      }),
    );

    expect(screen.queryByText('Editors')).toBeNull();
    expect(screen.getByText('Edith')).toBeTruthy();
  });
});

describe('AddMembers', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('searches once typing pauses', () => {
    vi.useFakeTimers();
    const onQuery = vi.fn();
    render(
      <AddMembers
        query=""
        onQuery={onQuery}
        candidates={[]}
        searching={false}
        busy={false}
        onAdd={() => {}}
      />,
    );

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Find people or groups' }),
      { target: { value: ' bob ' } },
    );
    expect(onQuery).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY);
    });

    expect(onQuery).toHaveBeenCalledWith('bob');
  });

  it('adds everybody picked, and clears the picks', () => {
    const onAdd = vi.fn();
    render(
      <AddMembers
        query="b"
        onQuery={() => {}}
        candidates={[
          { id: 'bob', title: 'Bob', type: 'user', detail: 'bob' },
          { id: 'board', title: 'Board', type: 'group' },
        ]}
        searching={false}
        busy={false}
        onAdd={onAdd}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: /Bob/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Board/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 2 members' }));

    expect(onAdd).toHaveBeenCalledWith([
      { id: 'bob', title: 'Bob', type: 'user', detail: 'bob' },
      { id: 'board', title: 'Board', type: 'group' },
    ]);
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
  });

  it('says so while searching, and when nobody matches', () => {
    const props = {
      query: 'zed',
      onQuery: () => {},
      candidates: [],
      busy: false,
      onAdd: () => {},
    };
    const { rerender } = render(<AddMembers {...props} searching />);
    expect(screen.getByRole('status').textContent).toBe('Searching…');

    rerender(<AddMembers {...props} searching={false} />);
    expect(screen.getByText('Nobody matches “zed”.')).toBeTruthy();
  });
});
