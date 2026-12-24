/**
 * What a group's members page says, in either frontend.
 *
 * The Volto add-on declares the same messages in its own components, under
 * the same ids, so a translation made for one reads the same in the other.
 * The Aurora add-on renders those pages from these: its strings go through
 * this package's catalogues, which `pnpm i18n` in `aurora/` turns into its
 * `common.json`.
 * @module components/ManageMembers/messages
 */
import { defineMessages } from '#i18n';

/** A group's members page: the members, their search and the add form. */
export const manageMembersMessages = defineMessages({
  title: {
    id: 'manage-members-title',
    defaultMessage: 'Members of {group}',
  },
  back: { id: 'manage-members-back', defaultMessage: 'Back to the group' },
  members: { id: 'manage-members-direct', defaultMessage: 'Direct members' },
  help: {
    id: 'manage-members-direct-help',
    defaultMessage:
      'People who are in this group through a nested group are removed ' +
      'from that group.',
  },
  loading: { id: 'group-view-loading', defaultMessage: 'Loading members…' },
  empty: {
    id: 'manage-members-empty',
    defaultMessage: 'Nobody is in this group itself yet.',
  },
  noMatch: {
    id: 'group-view-no-match',
    defaultMessage: 'Nobody in this group matches “{query}”.',
  },
  refused: {
    id: 'manage-members-refused',
    defaultMessage:
      'You cannot change who is in this group. That needs permission to ' +
      'manage users and groups.',
  },
  group: { id: 'manage-members-group', defaultMessage: 'Group' },
  removeLabel: {
    id: 'manage-members-remove-label',
    defaultMessage: 'Remove {name} from this group',
  },
  account: { id: 'Account', defaultMessage: 'Account' },
  added: { id: 'manage-members-added', defaultMessage: 'Members added' },
  removed: { id: 'manage-members-removed', defaultMessage: 'Member removed' },
  error: { id: 'Error', defaultMessage: 'Error' },
  search: { id: 'group-view-search', defaultMessage: 'Search members' },
  searchPlaceholder: {
    id: 'group-view-search-placeholder',
    defaultMessage: 'Name or login',
  },
  pages: { id: 'group-view-pages', defaultMessage: 'Pages of members' },
  previous: { id: 'Previous page', defaultMessage: 'Previous page' },
  next: { id: 'Next page', defaultMessage: 'Next page' },
  /** Before each page's number, in its button's accessible name. */
  page: { id: 'Page', defaultMessage: 'Page' },
  addHeading: { id: 'manage-members-add', defaultMessage: 'Add members' },
  addSearch: {
    id: 'manage-members-add-search',
    defaultMessage: 'Find people or groups',
  },
  addPlaceholder: {
    id: 'manage-members-add-placeholder',
    defaultMessage: 'Name, login or group',
  },
  searching: { id: 'group-view-searching', defaultMessage: 'Searching…' },
  nothing: {
    id: 'manage-members-add-nothing',
    defaultMessage: 'Nobody matches “{query}”.',
  },
  selected: { id: 'manage-members-add-selected', defaultMessage: 'To add' },
  unselect: {
    id: 'manage-members-add-unselect',
    defaultMessage: 'Do not add {name}',
  },
  add: {
    id: 'manage-members-add-button',
    defaultMessage:
      '{count, plural, =0 {Add} one {Add # member} other {Add # members}}',
  },
});
