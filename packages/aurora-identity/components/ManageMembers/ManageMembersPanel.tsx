/**
 * The members of one group, as somebody who may change them sees them.
 *
 * The Volto add-on's `ManageMembersPanel`, with Quanta's widgets: the groups
 * nested here and the people in this group itself, a page at a time, with
 * the search box and the pages the group's own page has. People who are in
 * the group only through a nested group are not listed: they are removed from
 * that group, on its own page.
 *
 * Each person links to their account, for a Manager who came here to find
 * out how somebody signs in: Aurora has no users control panel to reach it
 * from.
 *
 * Given everything rather than loading it, so every state is a set of props;
 * `routes/manage-members` is the page that loads and saves.
 * @module components/ManageMembers/ManageMembersPanel
 */
import { Button, Link } from '@plone/quanta';
import { BinIcon } from '@plone/icons';
import {
  manageMembersMessages as messages,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type {
  GroupMember,
  GroupMembers,
} from '@plone-collective/identity-core';

import AddMembers from './AddMembers';
import type { AddMembersProps } from './AddMembers';
import MemberSearch from './MemberSearch';
import MembersPagination from './MembersPagination';
import { userAccountUrl } from '../../lib/paths';

import '../ControlPanel/ControlPanel.css';
import './ManageMembers.css';

export interface ManageMembersPanelProps extends Omit<
  AddMembersProps,
  'query' | 'onQuery'
> {
  /** The group's id. */
  groupId: string;
  /** A page of direct members, or null when it could not be read. */
  result: GroupMembers | null;
  /** Whether the caller may not change the members. */
  refused: boolean;
  /** What the member list is narrowed to. */
  query: string;
  /** What the add form searched for. */
  candidateQuery: string;
  /** Called with what the add form should search for. */
  onCandidateQuery: (query: string) => void;
  /** The member being removed, while that is being saved. */
  removing: string | null;
  /** Called with the member to remove. */
  onRemove: (member: GroupMember) => void;
}

/**
 * Turn a URL the backend gave into a path on this site.
 *
 * @param url A URL on the public site, as the virtual host makes them.
 * @returns Its path.
 */
function pathOf(url: string): string {
  try {
    return new URL(url, 'http://site.invalid').pathname;
  } catch {
    return url;
  }
}

/**
 * The panel.
 *
 * @param props The members, the add form's state, and what to do.
 * @returns The panel.
 */
export default function ManageMembersPanel({
  groupId,
  result,
  refused,
  query,
  candidateQuery,
  onCandidateQuery,
  candidates,
  searching,
  busy,
  onAdd,
  removing,
  onRemove,
}: ManageMembersPanelProps) {
  const { t } = useIdentityUI();

  if (refused) {
    return <p className="identity-note">{t(messages.refused)}</p>;
  }

  let list;
  if (!result) {
    list = (
      <p className="identity-note" role="status">
        {t(messages.loading)}
      </p>
    );
  } else if (!result.items.length) {
    list = (
      <p className="identity-note">
        {query ? t(messages.noMatch, { query }) : t(messages.empty)}
      </p>
    );
  } else {
    list = (
      <>
        <ul className="identity-members__list">
          {result.items.map((member) => {
            const label = t(messages.removeLabel, { name: member.fullname });
            return (
              <li
                key={`${member.type}:${member.id}`}
                className="identity-members__row"
                data-member={member.id}
              >
                <span className="identity-members__name">
                  {member.profile_url ? (
                    <Link href={pathOf(member.profile_url)}>
                      {member.fullname}
                    </Link>
                  ) : (
                    member.fullname
                  )}
                  {member.type === 'group' ? (
                    <span className="identity-members__badge">
                      {t(messages.group)}
                    </span>
                  ) : null}
                  {member.login ? (
                    <span className="identity-note">{member.login}</span>
                  ) : null}
                </span>
                {member.type === 'user' ? (
                  <Link
                    href={userAccountUrl(member.id)}
                    className="identity-members__account"
                  >
                    {t(messages.account)}
                  </Link>
                ) : null}
                <Button
                  aria-label={label}
                  data-action="delete"
                  className="identity-panel__action"
                  isDisabled={busy || removing !== null}
                  onPress={() => onRemove(member)}
                >
                  <BinIcon />
                </Button>
              </li>
            );
          })}
        </ul>
        <MembersPagination total={result.items_total} />
      </>
    );
  }

  return (
    <>
      <AddMembers
        query={candidateQuery}
        onQuery={onCandidateQuery}
        candidates={candidates.filter((c) => c.id !== groupId)}
        searching={searching}
        busy={busy}
        onAdd={onAdd}
      />
      <section className="identity-members identity-panel__section">
        <h2>{t(messages.members)}</h2>
        <p className="identity-note">{t(messages.help)}</p>
        <MemberSearch />
        {list}
      </section>
    </>
  );
}
