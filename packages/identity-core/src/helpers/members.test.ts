import { describe, expect, it } from 'vitest';

import {
  CANDIDATE_LIMIT,
  memberPageOf,
  memberQueryOf,
  memberRemoval,
  membersAddition,
  toCandidates,
} from './members';
import type { GroupMember } from '../types';

const PERSON: GroupMember = {
  '@id': 'x',
  id: 'alice',
  fullname: 'Alice',
  login: 'alice',
  profile_url: 'http://site.example/identity-profiles/alice',
  through: ['editors'],
  type: 'user',
};

const NESTED: GroupMember = {
  '@id': 'y',
  id: 'reviewers',
  fullname: 'Reviewers',
  login: null,
  profile_url: 'http://site.example/groups/reviewers',
  through: ['editors', 'staff'],
  type: 'group',
};

describe('memberQueryOf', () => {
  it('reads the search, trimmed', () => {
    expect(memberQueryOf('?q=%20ali%20&page=2')).toBe('ali');
  });

  it('answers nothing when there is no search', () => {
    expect(memberQueryOf('')).toBe('');
  });
});

describe('memberPageOf', () => {
  it('reads the page, counted from 1', () => {
    expect(memberPageOf('?page=3')).toBe(3);
  });

  it.each(['', '?page=0', '?page=-2', '?page=two'])(
    'answers the first page for %j',
    (search) => {
      expect(memberPageOf(search)).toBe(1);
    },
  );
});

describe('toCandidates', () => {
  it('offers groups first, then people, each with a title', () => {
    const candidates = toCandidates(
      [{ id: 'bob', fullname: 'Bob', username: 'bob' }],
      [{ id: 'staff', title: 'Staff' }],
    );

    expect(candidates).toEqual([
      { id: 'staff', title: 'Staff', type: 'group' },
      { id: 'bob', title: 'Bob', type: 'user', detail: 'bob' },
    ]);
  });

  it('reads the batch `@users?search=` answers with', () => {
    // plone.restapi batches the people it finds; only groups come as a list.
    const candidates = toCandidates(
      { items: [{ id: 'bob', fullname: 'Bob', username: 'bob' }] },
      [],
    );

    expect(candidates.map((candidate) => candidate.id)).toEqual(['bob']);
  });

  it('falls back to the id for somebody without a name', () => {
    expect(toCandidates([{ id: 'x1' }], [])[0].title).toBe('x1');
  });

  it('limits the groups it offers', () => {
    const groups = Array.from({ length: CANDIDATE_LIMIT + 5 }, (_, i) => ({
      id: `g${i}`,
    }));

    expect(toCandidates([], groups)).toHaveLength(CANDIDATE_LIMIT);
  });

  it('answers nothing for nothing', () => {
    expect(toCandidates(undefined, null)).toEqual([]);
  });
});

describe('membersAddition', () => {
  it('adds everybody picked with one request', () => {
    expect(
      membersAddition([
        { id: 'bob', title: 'Bob', type: 'user' },
        { id: 'staff', title: 'Staff', type: 'group' },
      ]),
    ).toEqual({ users: { bob: true, staff: true } });
  });
});

describe('memberRemoval', () => {
  it('removes a person through the group', () => {
    expect(memberRemoval(PERSON, 'editors')).toEqual({
      kind: 'user',
      body: { users: { alice: false } },
    });
  });

  it('removes a nested group by writing its own groups, less this one', () => {
    expect(memberRemoval(NESTED, 'editors')).toEqual({
      kind: 'group',
      url: 'http://site.example/groups/reviewers',
      body: { group_ids: ['staff'] },
    });
  });

  it('removes a nested group without a page through the group', () => {
    expect(memberRemoval({ ...NESTED, profile_url: null }, 'editors')).toEqual({
      kind: 'user',
      body: { users: { reviewers: false } },
    });
  });
});
