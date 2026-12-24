/**
 * One person found in a group.
 *
 * Linked to their Profile when they have one. An account that predates the
 * add-on, or a site not keeping users as content, has nowhere to send the
 * reader, and the name is shown without a link.
 *
 * A person who is in the group through another one says which: a list that
 * silently mixes direct members with inherited ones is a list nobody can
 * account for.
 * @module components/GroupView/MemberRow
 */
import React from 'react';

import { useIdentityUI } from '../IdentityUI/IdentityUI';
import type { GroupMember } from '../../types';
import { groupViewMessages as messages } from './messages';

import './MemberRow.css';

export interface MemberRowProps {
  member: GroupMember;
  /** The group whose page this is. */
  groupId: string;
}

const MemberRow: React.FC<MemberRowProps> = ({ member, groupId }) => {
  const { t, Link, toPath } = useIdentityUI();
  return (
    <li className="identity-member-row" data-userid={member.id}>
      {member.profile_url ? (
        <Link href={toPath(member.profile_url)}>{member.fullname}</Link>
      ) : (
        <span>{member.fullname}</span>
      )}
      {member.through.includes(groupId) ? null : (
        <span className="identity-note">
          {t(messages.through, { groups: member.through.join(', ') })}
        </span>
      )}
    </li>
  );
};

export default MemberRow;
