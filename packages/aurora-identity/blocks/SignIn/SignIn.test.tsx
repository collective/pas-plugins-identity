import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import SignInBlockInfo from './index';
import SignInEdit from './Edit';
import SignInView from './View';
import type { SignInViewProps } from './View';
import { SignInSchema } from './schema';
import { SIGN_IN_KEY } from '../../lib/signIn';
import type { SignInData } from '../../lib/signIn';

const BLOCK = { '@type': 'identitySignIn' };

const PROVIDERS = [
  {
    plugin: 'identity',
    id: 'github',
    title: 'GitHub',
    url: '',
    flow: 'redirect',
    driver: 'github',
    style: {},
  },
] as unknown as SignInData['providers'];

const ACCOUNT = {
  userid: 'alice',
  fullname: 'Alice Liddell',
  profile_url: 'http://site.example/identity-profiles/alice',
  identities: [],
  emails: [{ address: 'alice@example.com', verified: true, preferred: true }],
  events: [],
};

/**
 * Render the block on a page, under the root route and its data.
 *
 * @param Block The view or the edit component.
 * @param props Its props.
 * @param root The root loader's data.
 */
function renderBlock(
  Block: ComponentType<SignInViewProps>,
  props: SignInViewProps,
  root: Record<string, unknown>,
) {
  const router = createMemoryRouter(
    [
      {
        id: 'root',
        path: '*',
        loader: () => root,
        Component: () => <Block {...props} />,
      },
    ],
    { initialEntries: ['/welcome'] },
  );
  render(<RouterProvider router={router} />);
}

describe('the sign-in block', () => {
  it('is registered under the id both frontends share, with a sidebar', () => {
    expect(SignInBlockInfo.id).toBe('identitySignIn');
    expect(SignInBlockInfo.blockSchema).toBe(SignInSchema);
  });

  it('describes its sidebar in English before i18next is set up', () => {
    const schema = SignInSchema();

    expect(schema.properties.greeting.default).toBe('Hello {fullname}!');
    expect(schema.fieldsets[1].fields).toEqual(['previewAnonymous']);
  });

  it('offers a visitor the ways in', async () => {
    renderBlock(
      SignInView,
      { data: BLOCK },
      {
        isAuthenticated: false,
        [SIGN_IN_KEY]: { providers: PROVIDERS, showPloneLogin: false },
      },
    );

    expect(await screen.findByText('Log in')).toBeTruthy();
    expect(
      screen.getByText('Choose how you would like to sign in.'),
    ).toBeTruthy();
    expect(screen.getByText(/GitHub/)).toBeTruthy();
  });

  it('welcomes somebody signed in, from their account', async () => {
    renderBlock(
      SignInView,
      { data: BLOCK },
      {
        isAuthenticated: true,
        [SIGN_IN_KEY]: {
          providers: PROVIDERS,
          showPloneLogin: false,
          user: { userid: 'alice', account: ACCOUNT },
        },
      },
    );

    expect(await screen.findByText('Hello Alice Liddell!')).toBeTruthy();
    expect(screen.getByText('Alice Liddell').getAttribute('href')).toBe(
      '/identity-profiles/alice',
    );
    expect(screen.getByText(/alice@example.com/)).toBeTruthy();
  });

  it('shows an editor what a visitor sees, when asked to', async () => {
    renderBlock(
      SignInEdit,
      { data: { ...BLOCK, previewAnonymous: true } },
      {
        isAuthenticated: true,
        [SIGN_IN_KEY]: {
          providers: PROVIDERS,
          showPloneLogin: false,
          user: { userid: 'alice', account: ACCOUNT },
        },
      },
    );

    expect(await screen.findByText('Log in')).toBeTruthy();
    expect(screen.queryByText('Hello Alice Liddell!')).toBeNull();
  });

  it('greets an editor on a page read before it held the block', async () => {
    renderBlock(
      SignInEdit,
      { data: { ...BLOCK, greeting: 'Hi {username}' } },
      { isAuthenticated: true },
    );

    expect(await screen.findByText('Hi')).toBeTruthy();
  });
});
