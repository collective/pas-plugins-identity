import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type {
  ConfiguredProvider,
  OAuthClient,
} from '@plone-collective/identity-core';

import ClientsTable from './ClientsTable';
import ProvidersTable from './ProvidersTable';
import SecretReveal from './SecretReveal';
import { richText } from './richText';

const t = (
  message: { defaultMessage: string },
  values: Record<string, string | number> = {},
) =>
  message.defaultMessage.replace(/\{(\w+)\}/g, (_, name) =>
    String(values[name] ?? ''),
  );

const PROVIDERS = [
  {
    id: 'github',
    title: 'GitHub',
    driver: 'github',
    enabled: true,
    show_in_login: true,
  },
  {
    id: 'staff',
    title: '',
    driver: 'oidc',
    enabled: false,
    show_in_login: false,
  },
] as ConfiguredProvider[];

const CLIENT = {
  '@id': 'x',
  client_id: 'app',
  title: 'App',
  redirect_uris: [],
  grant_types: ['authorization_code'],
  scope: [],
  auth_method: 'client_secret_basic',
  public: false,
  enabled: false,
  service_user: '',
  allowed_groups: [],
} as OAuthClient;

describe('richText', () => {
  it('puts the element where the translation puts the placeholder', () => {
    render(
      <p data-testid="sentence">
        {richText(
          t,
          { id: 'x', defaultMessage: 'Secret for {clientId}, now' },
          {},
          'clientId',
          <code>app</code>,
        )}
      </p>,
    );

    const sentence = screen.getByTestId('sentence');
    expect(sentence.textContent).toBe('Secret for app, now');
    expect(within(sentence).getByText('app').tagName).toBe('CODE');
  });

  it('keeps a translation that dropped the placeholder', () => {
    expect(
      richText(t, { id: 'x', defaultMessage: 'No place' }, {}, 'a', <b />),
    ).toBe('No place');
  });
});

describe('ProvidersTable', () => {
  it('lists the providers, named by their title or else their id', () => {
    render(
      <ProvidersTable
        providers={PROVIDERS}
        onReorder={vi.fn()}
        onTest={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByRole('rowheader', { name: 'GitHub' })).toBeTruthy();
    expect(screen.getByRole('rowheader', { name: 'staff' })).toBeTruthy();
    expect(screen.getByLabelText('Edit GitHub').getAttribute('href')).toBe(
      '/@@controlpanel/identity-providers/github/edit',
    );
  });

  it('offers an export only to somebody allowed one', () => {
    const { rerender } = render(
      <ProvidersTable
        providers={PROVIDERS}
        onReorder={vi.fn()}
        onTest={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText('Export GitHub')).toBeNull();

    rerender(
      <ProvidersTable
        providers={PROVIDERS}
        onReorder={vi.fn()}
        onTest={vi.fn()}
        onDelete={vi.fn()}
        onExport={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Export GitHub')).toBeTruthy();
  });

  it('gives each row a drag handle, for the mouse and the keyboard', () => {
    render(
      <ProvidersTable
        providers={PROVIDERS}
        onReorder={vi.fn()}
        onTest={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(
      document.querySelectorAll('[slot="drag"], [aria-label*="Drag"]').length,
    ).toBeGreaterThanOrEqual(PROVIDERS.length);
  });

  it('hands the row to the action used', () => {
    const onTest = vi.fn();
    const onDelete = vi.fn();
    render(
      <ProvidersTable
        providers={PROVIDERS}
        onReorder={vi.fn()}
        onTest={onTest}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByLabelText('Test connection to GitHub'));
    fireEvent.click(screen.getByLabelText('Delete staff'));

    expect(onTest).toHaveBeenCalledWith(PROVIDERS[0]);
    expect(onDelete).toHaveBeenCalledWith(PROVIDERS[1]);
  });
});

describe('ClientsTable', () => {
  it('says a disabled client is refused, and who may use it', () => {
    render(
      <ClientsTable
        clients={[CLIENT]}
        editHref={(id) => `/edit/${id}`}
        onRotateSecret={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        /Disabled. Its existing access tokens are refused as well/,
      ),
    ).toBeTruthy();
    expect(screen.getByText('Everybody')).toBeTruthy();
    expect(screen.getByLabelText('Edit').getAttribute('href')).toBe(
      '/edit/app',
    );
  });

  it('offers no secret rotation to a public client', () => {
    render(
      <ClientsTable
        clients={[{ ...CLIENT, public: true }]}
        editHref={(id) => `/edit/${id}`}
        onRotateSecret={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('Rotate secret')).toBeNull();
  });
});

describe('SecretReveal', () => {
  it('shows the secret until told it is saved', () => {
    const onDismiss = vi.fn();
    render(
      <SecretReveal
        client={{ ...CLIENT, secret: 's3cr3t' }}
        onDismiss={onDismiss}
      />,
    );

    expect(
      (screen.getByLabelText('Client secret for app') as HTMLInputElement)
        .value,
    ).toBe('s3cr3t');
    expect(screen.getByRole('alertdialog').textContent).toContain(
      'This is the only time this secret is shown.',
    );

    fireEvent.click(screen.getByText('I have saved it'));
    expect(onDismiss).toHaveBeenCalled();
  });

  it("shows the server's own notice when it sent one", () => {
    render(
      <SecretReveal
        client={{ ...CLIENT, secret: 's', notice: 'Rotated just now.' }}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByText('Rotated just now.')).toBeTruthy();
  });
});
