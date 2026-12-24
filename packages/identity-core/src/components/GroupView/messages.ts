/**
 * What a group's page says.
 *
 * Under the ids the Volto add-on gave them, so their translations carried
 * over.
 * @module components/GroupView/messages
 */
import { defineMessages } from '#i18n';

export const groupViewMessages = defineMessages({
  nested: {
    id: 'Groups in this group',
    defaultMessage: 'Groups in this group',
  },
  nestedHelp: {
    id: 'group-view-nested-help',
    defaultMessage:
      'Everybody in these groups is in this one as well, at any depth.',
  },
  partOf: { id: 'Part of', defaultMessage: 'Part of' },
  members: { id: 'Members', defaultMessage: 'Members' },
  noMembers: {
    id: 'group-view-no-members',
    defaultMessage: 'Nobody is in this group yet.',
  },
  refused: {
    id: 'group-view-refused',
    defaultMessage:
      'You can see this group but not who is in it. A membership list is ' +
      'visible to its own members and to somebody who manages users.',
  },
  loading: { id: 'group-view-loading', defaultMessage: 'Loading members…' },
  searching: { id: 'group-view-searching', defaultMessage: 'Searching…' },
  noMatch: {
    id: 'group-view-no-match',
    defaultMessage: 'Nobody in this group matches “{query}”.',
  },
  manage: { id: 'group-view-manage', defaultMessage: 'Manage members' },
  through: { id: 'group-view-through', defaultMessage: 'through {groups}' },
  membersTotal: {
    id: 'group-view-members-total',
    defaultMessage: '{count, plural, one {member} other {members}}',
  },
  directTotal: {
    id: 'group-view-direct-total',
    defaultMessage: 'directly',
  },
  inheritedTotal: {
    id: 'group-view-inherited-total',
    defaultMessage: 'through nested groups',
  },
});
