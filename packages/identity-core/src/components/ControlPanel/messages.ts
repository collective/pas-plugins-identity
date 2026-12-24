/**
 * What the two control panels say, in either frontend.
 *
 * The Volto add-on declares the same messages in its own components, under
 * the same ids, so a translation made for one reads the same in the other.
 * The Aurora add-on renders its control panels from these: its strings go
 * through this package's catalogues, which `pnpm i18n` in `aurora/` turns
 * into its `common.json`.
 * @module components/ControlPanel/messages
 */
import { defineMessages } from '#i18n';

/** The identity providers control panel: its list, forms and table. */
export const providersPanelMessages = defineMessages({
  title: { id: 'Identity providers', defaultMessage: 'Identity providers' },
  siteSetup: { id: 'Site Setup', defaultMessage: 'Site Setup' },
  add: { id: 'Add provider', defaultMessage: 'Add provider' },
  back: { id: 'Back', defaultMessage: 'Back' },
  save: { id: 'Save', defaultMessage: 'Save' },
  cancel: { id: 'Cancel', defaultMessage: 'Cancel' },
  delete: { id: 'Delete', defaultMessage: 'Delete' },
  test: { id: 'Test connection', defaultMessage: 'Test connection' },
  saved: { id: 'Changes saved', defaultMessage: 'Changes saved' },
  deleted: { id: 'Provider deleted', defaultMessage: 'Provider deleted' },
  settings: { id: 'Settings', defaultMessage: 'Settings' },
  settingsUnavailable: {
    id: 'The site settings could not be read',
    defaultMessage:
      'The site settings could not be read, so they cannot be edited here. ' +
      'The most likely cause is a settings field with no registry record, ' +
      'which happens when the add-on gained one and its profile has not ' +
      'been reapplied since.',
  },
  providersUnavailable: {
    id: 'The providers could not be read',
    defaultMessage:
      'The providers could not be read, so this form cannot open.',
  },
  unknownProvider: {
    id: 'No provider has the id {id}.',
    defaultMessage: 'No provider has the id {id}.',
  },
  backToList: {
    id: 'Back to the providers',
    defaultMessage: 'Back to the providers',
  },
  noCallback: {
    id: 'No login callback URL is configured',
    defaultMessage:
      'No login callback URL is configured, so no provider can complete a ' +
      'sign-in. Set it under Settings.',
  },
  error: { id: 'Error', defaultMessage: 'Error' },
  empty: {
    id: 'No providers are configured yet.',
    defaultMessage: 'No providers are configured yet.',
  },
  noDrivers: {
    id: 'No drivers are installed.',
    defaultMessage:
      'No drivers are installed, so there is nothing to configure. Install ' +
      'an add-on that registers one.',
  },
  reorderFailed: {
    id: 'The new order could not be saved',
    defaultMessage: 'The new order could not be saved',
  },
  exportAll: {
    id: 'Export every provider',
    defaultMessage: 'Export every provider',
  },
  exportWarning: {
    id: 'An export carries every client secret in the clear.',
    defaultMessage:
      'An export carries every client secret in the clear. Handle the file ' +
      'the way you would handle the secrets inside it.',
  },
  reached: {
    id: 'Reached {endpoint}',
    defaultMessage: 'Reached {endpoint}',
  },
  reachedNoJwks: {
    id: 'Reached {endpoint} (no key set published)',
    defaultMessage: 'Reached {endpoint} (no key set published)',
  },
  confirmDelete: {
    id: 'Delete this provider?',
    defaultMessage:
      'Delete this provider? Identities already linked through it keep the ' +
      'stored id and stop resolving.',
  },
  providers: { id: 'Providers', defaultMessage: 'Providers' },
  columnTitle: { id: 'Title', defaultMessage: 'Title' },
  columnId: { id: 'Id', defaultMessage: 'Id' },
  columnDriver: { id: 'Driver', defaultMessage: 'Driver' },
  columnEnabled: { id: 'Enabled', defaultMessage: 'Enabled' },
  columnLogin: { id: 'Login screen', defaultMessage: 'Login screen' },
  columnActions: { id: 'Actions', defaultMessage: 'Actions' },
  yes: { id: 'Yes', defaultMessage: 'Yes' },
  no: { id: 'No', defaultMessage: 'No' },
  rowEdit: { id: 'provider-row-edit', defaultMessage: 'Edit {title}' },
  rowTest: {
    id: 'provider-row-test',
    defaultMessage: 'Test connection to {title}',
  },
  rowExport: { id: 'provider-row-export', defaultMessage: 'Export {title}' },
  rowDelete: { id: 'provider-row-delete', defaultMessage: 'Delete {title}' },
});

/** The OAuth clients control panel: its list, forms, keys and settings. */
export const clientsPanelMessages = defineMessages({
  title: { id: 'OAuth clients', defaultMessage: 'OAuth clients' },
  add: { id: 'Register a client', defaultMessage: 'Register a client' },
  keys: { id: 'Signing keys', defaultMessage: 'Signing keys' },
  settings: { id: 'Server settings', defaultMessage: 'Server settings' },
  saved: { id: 'Changes saved', defaultMessage: 'Changes saved' },
  deleted: { id: 'Client unregistered', defaultMessage: 'Client unregistered' },
  rotated: { id: 'Signing key rotated', defaultMessage: 'Signing key rotated' },
  error: { id: 'Error', defaultMessage: 'Error' },
  registered: {
    id: 'Registered clients',
    defaultMessage: 'Registered clients',
  },
  type: { id: 'Type', defaultMessage: 'Type' },
  publicClient: {
    id: 'Public (PKCE required)',
    defaultMessage: 'Public (PKCE required)',
  },
  confidential: { id: 'Confidential', defaultMessage: 'Confidential' },
  grants: { id: 'Grants', defaultMessage: 'Grants' },
  scope: { id: 'Scope', defaultMessage: 'Scope' },
  edit: { id: 'Edit', defaultMessage: 'Edit' },
  rotateSecret: { id: 'Rotate secret', defaultMessage: 'Rotate secret' },
  unregister: { id: 'Unregister', defaultMessage: 'Unregister' },
  confirmDelete: {
    id: 'Unregister this client?',
    defaultMessage:
      'Unregister this client? Every token already minted for it stops ' +
      'being accepted at once.',
  },
  noClients: {
    id: 'No clients are registered yet.',
    defaultMessage: 'No clients are registered yet.',
  },
  columnTitle: { id: 'Title', defaultMessage: 'Title' },
  columnId: { id: 'Client ID', defaultMessage: 'Client ID' },
  columnEnabled: { id: 'Enabled', defaultMessage: 'Enabled' },
  columnGroups: { id: 'Allowed groups', defaultMessage: 'Allowed groups' },
  everybody: { id: 'Everybody', defaultMessage: 'Everybody' },
  columnActions: { id: 'Actions', defaultMessage: 'Actions' },
  yes: { id: 'Yes', defaultMessage: 'Yes' },
  no: { id: 'No', defaultMessage: 'No' },
  disabledNotice: {
    id: 'Disabled. Its existing access tokens are refused as well.',
    defaultMessage:
      'Disabled. Its existing access tokens are refused as well: the ' +
      'audience is checked against this registry on every request.',
  },
  ring: {
    id: '{total} of {size} in the ring, signing with {algorithm}.',
    defaultMessage:
      '{total} of {size} in the ring, signing with {algorithm}. Public keys ' +
      'are published at {jwks}.',
  },
  signing: { id: 'signing', defaultMessage: 'signing' },
  verifyingOnly: {
    id: 'verifying only',
    defaultMessage: 'verifying only',
  },
  rotateKey: {
    id: 'Rotate signing key',
    defaultMessage: 'Rotate signing key',
  },
  ringWarning: {
    id: 'Older keys stay in the ring so tokens already issued keep verifying.',
    defaultMessage:
      'Older keys stay in the ring so tokens already issued keep verifying. ' +
      'The ring holds {size}; rotating more than that within one ' +
      'access-token lifetime will invalidate tokens still in flight.',
  },
  settingsUnavailable: {
    id: 'The server settings could not be read',
    defaultMessage:
      'The server settings could not be read, so they cannot be edited here.',
  },
  noIssuer: {
    id: 'No issuer is configured',
    defaultMessage:
      'No issuer is configured, so this server signs nothing and its ' +
      'discovery document answers 503. Set it under Server settings.',
  },
  unknownClient: {
    id: 'No client has the id {id}.',
    defaultMessage: 'No client has the id {id}.',
  },
});

/** The panel showing a client secret, the one time it exists. */
export const secretRevealMessages = defineMessages({
  heading: {
    id: 'Secret for {clientId}',
    defaultMessage: 'Secret for {clientId}',
  },
  notice: {
    id: 'This is the only time this secret is shown.',
    defaultMessage:
      'This is the only time this secret is shown. It is stored hashed and ' +
      'cannot be read back; if it is lost, rotate it.',
  },
  secretFor: {
    id: 'Client secret for {clientId}',
    defaultMessage: 'Client secret for {clientId}',
  },
  copy: { id: 'Copy', defaultMessage: 'Copy' },
  copied: { id: 'Copied', defaultMessage: 'Copied' },
  dismiss: { id: 'I have saved it', defaultMessage: 'I have saved it' },
});

/** The widget a provider's login button icon is uploaded with. */
export const providerIconMessages = defineMessages({
  choose: { id: 'Choose a file', defaultMessage: 'Choose a file' },
  replace: {
    id: 'Replace existing file',
    defaultMessage: 'Replace existing file',
  },
  remove: { id: 'Remove', defaultMessage: 'Remove' },
  byDefault: {
    id: 'provider-icon-default',
    defaultMessage: "The driver's icon, used until one is uploaded.",
  },
  hint: {
    id: 'provider-icon-hint',
    defaultMessage:
      'An SVG file. It is drawn in the button, so it takes the button' +
      ' colours; anything else is refused.',
  },
  preview: {
    id: 'provider-icon-preview',
    defaultMessage: 'The chosen icon, shown as it was uploaded until saved',
  },
});
