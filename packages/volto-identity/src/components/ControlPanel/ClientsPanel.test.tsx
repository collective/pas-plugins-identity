import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '../../testing';
import React from 'react';

import ClientsPanel from './ClientsPanel';
import {
  SERVER_SETTINGS,
  UNCONFIGURED_SERVER_SETTINGS,
} from '../../stories/fixtures';
import type { OAuthClient, SigningKeyRing } from '../../types';

const CLIENT: OAuthClient = {
  '@id': '/@identity-clients/app',
  client_id: 'app',
  title: 'Example App',
  redirect_uris: ['https://app.example.org/cb'],
  grant_types: ['authorization_code'],
  scope: ['openid', 'profile'],
  auth_method: 'client_secret_post',
  public: false,
  enabled: true,
  service_user: '',
  allowed_groups: [],
};

const PUBLIC_CLIENT: OAuthClient = {
  ...CLIENT,
  '@id': '/@identity-clients/spa',
  client_id: 'spa',
  title: 'Single Page App',
  auth_method: 'none',
  public: true,
};

const KEYS: SigningKeyRing = {
  '@id': '/@identity-keys',
  algorithm: 'RS256',
  ring_size: 3,
  jwks_uri: 'https://id.example.org/@@oauth-jwks',
  items_total: 2,
  items: [
    { kid: 'newest-kid', active: true },
    { kid: 'older-kid', active: false },
  ],
};

/**
 * The `add`, `edit` and loaded `settings` views are not rendered here: they
 * are Volto's `Form`,
 * which needs a store and a router this renderer does not provide. What they
 * put on the wire is identity-core's `helpers/clientForm` test, and how they look is
 * the stories'.
 */
function renderPanel(
  props: Partial<React.ComponentProps<typeof ClientsPanel>> = {},
) {
  const handlers = {
    onSubmit: vi.fn(),
    onSaveSettings: vi.fn(),
    onCancel: vi.fn(),
    onEdit: vi.fn(),
    onRotateSecret: vi.fn(),
    onDelete: vi.fn(),
    onRotateKey: vi.fn(),
    onDismissSecret: vi.fn(),
  };
  render(
    <ClientsPanel
      clients={[CLIENT]}
      keys={KEYS}
      loading={false}
      busy={false}
      minted={null}
      view="list"
      editing={null}
      formRef={React.createRef()}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

/** Accept the delete confirmation without a real dialog. */
/**
 * Answer the confirmation dialog.
 *
 * These used to stub `window.confirm`, which is the tell that the panel was
 * asking with a browser dialog: a test had to reach past the component to a
 * global to get at the code behind it. The question is part of the page now,
 * so answering it is a click.
 *
 * @param answer Whether to go through with it.
 */
function answerConfirmation(answer: boolean) {
  const action = answer ? 'confirm' : 'cancel';
  // Queried off the document rather than the render container: the dialog is
  // a portal, so it is mounted beside the panel rather than inside it.
  const button = document.querySelector(`[data-action="${action}"]`);
  fireEvent.click(button!);
}

/**
 * Whether the confirmation is on screen.
 *
 * @returns Whether the dialog is mounted.
 */
function asking(): boolean {
  return Boolean(document.querySelector('[data-action="confirm"]'));
}

describe('ClientsPanel', () => {
  it('lists the registered clients', () => {
    renderPanel();

    expect(screen.getByText('Example App')).toBeTruthy();
    expect(screen.getByText('app')).toBeTruthy();
  });

  it('says nothing is registered when nothing is', () => {
    renderPanel({ clients: [] });

    expect(screen.getByText(/No clients are registered/)).toBeTruthy();
  });

  it('shows a loading state', () => {
    renderPanel({ loading: true });

    expect(screen.getByRole('status').textContent).toContain('Loading clients');
  });

  it('distinguishes a public client from a confidential one', () => {
    renderPanel({ clients: [CLIENT, PUBLIC_CLIENT] });

    expect(screen.getByText(/Public \(PKCE required\)/)).toBeTruthy();
    expect(screen.getByText('Confidential')).toBeTruthy();
  });

  it('shows what a client may do, not only what it is called', () => {
    renderPanel();

    expect(screen.getByText('authorization_code')).toBeTruthy();
    // Comma-separated, the way the grants beside them read. The record holds
    // a list now, and rendering it straight would run the scopes together.
    expect(screen.getByText('openid, profile')).toBeTruthy();
  });

  it('names the groups a restricted client admits', () => {
    renderPanel({
      clients: [{ ...CLIENT, allowed_groups: ['Reviewers', 'Editors'] }],
    });

    expect(screen.getByText('Reviewers, Editors')).toBeTruthy();
  });

  it('says an unrestricted client admits everybody', () => {
    // Empty is the default and means every account, which a blank cell or a
    // dash would read as the opposite.
    renderPanel();

    expect(screen.getByText('Everybody')).toBeTruthy();
  });

  it('opens the edit form for a client', () => {
    const { onEdit } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    expect(onEdit).toHaveBeenCalledWith('app');
  });

  it('offers no secret rotation for a public client', () => {
    renderPanel({ clients: [PUBLIC_CLIENT] });

    expect(screen.queryByRole('button', { name: 'Rotate secret' })).toBeNull();
  });

  it('rotates a confidential client secret', () => {
    const { onRotateSecret } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Rotate secret' }));

    expect(onRotateSecret).toHaveBeenCalledWith('app');
  });

  it('warns that disabling also refuses existing tokens', () => {
    renderPanel({ clients: [{ ...CLIENT, enabled: false }] });

    expect(screen.getByText(/existing access tokens are refused/)).toBeTruthy();
  });

  it('asks before unregistering rather than doing it', () => {
    const { onDelete } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Unregister' }));

    expect(asking()).toBe(true);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('unregisters a client once it is confirmed', () => {
    const { onDelete } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Unregister' }));
    answerConfirmation(true);

    expect(onDelete).toHaveBeenCalledWith('app');
  });

  it('unregisters nothing when the confirmation is declined', () => {
    const { onDelete } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Unregister' }));
    answerConfirmation(false);

    expect(onDelete).not.toHaveBeenCalled();
  });

  it('shows a freshly minted secret over the listing', () => {
    renderPanel({ minted: { ...CLIENT, secret: 's3cr3t' } });

    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByDisplayValue('s3cr3t')).toBeTruthy();
  });

  it('shows no secret when none was minted', () => {
    renderPanel();

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('disables every action while a request is in flight', () => {
    renderPanel({ busy: true });

    expect(
      (screen.getByRole('button', { name: 'Unregister' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('keeps the key ring out of the listing', () => {
    renderPanel();

    expect(screen.queryByText('newest-kid')).toBeNull();
  });

  it('describes the signing ring without any key material', () => {
    renderPanel({ view: 'keys' });

    expect(screen.getByText('newest-kid')).toBeTruthy();
    expect(screen.getByText(/2 of 3 in the ring/)).toBeTruthy();
  });

  it('says which key is signing', () => {
    renderPanel({ view: 'keys' });

    expect(screen.getByText(/— signing/)).toBeTruthy();
    expect(screen.getByText(/verifying only/)).toBeTruthy();
  });

  it('warns what rotating past the ring bound costs', () => {
    renderPanel({ view: 'keys' });

    expect(
      screen.getByText(/invalidate tokens\s+still in flight/),
    ).toBeTruthy();
  });

  it('rotates the signing key', () => {
    const { onRotateKey } = renderPanel({ view: 'keys' });

    fireEvent.click(screen.getByText('Rotate signing key'));

    expect(onRotateKey).toHaveBeenCalled();
  });

  it('does not render the key section before it has loaded', () => {
    renderPanel({ view: 'keys', keys: null });

    expect(screen.getByText(/Loading keys/)).toBeTruthy();
  });

  it('does not offer a rotation while one is in flight', () => {
    renderPanel({ view: 'keys', busy: true });

    expect(
      (screen.getByText('Rotate signing key') as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('warns when no issuer is configured', () => {
    renderPanel({ settings: UNCONFIGURED_SERVER_SETTINGS });

    expect(screen.getByRole('alert').textContent).toContain(
      'No issuer is configured',
    );
  });

  it('does not warn once an issuer is configured', () => {
    renderPanel({ settings: SERVER_SETTINGS });

    expect(screen.queryByText(/No issuer is configured/)).toBeNull();
  });

  it('does not warn before the settings have arrived', () => {
    // A warning on every page load, gone a moment later, is one an operator
    // learns to ignore.
    renderPanel({ settings: null });

    expect(screen.queryByText(/No issuer is configured/)).toBeNull();
  });

  it('waits for the settings before opening their form', () => {
    renderPanel({ view: 'settings', settings: null });

    expect(screen.getByRole('status').textContent).toContain(
      'Loading settings',
    );
  });

  it('says so when the settings cannot be read', () => {
    renderPanel({ view: 'settings', settings: null, settingsFailed: true });

    expect(screen.getByRole('alert').textContent).toContain(
      'could not be read',
    );
  });
});
