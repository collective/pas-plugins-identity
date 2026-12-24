/**
 * The page the profile gate sends a held user to, mounted.
 *
 * It is the gate's whole explanation: Volto's gate used to say why in a
 * toast, and now says it here. So what is asserted is what a user reads -- the
 * missing fields by the labels the form gives them -- and where the one link
 * on the page goes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import config from '@plone/volto/registry';
import { IntlProvider } from '../../testing';

import CompleteProfile from './CompleteProfile';
import { COMPLETE_PROFILE_PATH } from '../../config/paths';
import { GET_MY_PROFILE } from '../../constants/ActionTypes';

// Volto's toolbar reads slices of the store this page does not own; a stub
// that says where it was put is all these tests need of it, for the reason
// `Identities.test.tsx` gives. `vi.mock` is hoisted above the imports.
vi.mock('@plone/volto/components/manage/Toolbar/Toolbar', () => ({
  default: () => <span data-testid="toolbar" />,
}));

const IDLE = { loading: false, loaded: false, error: null, data: null };
const LOADED = { loading: false, loaded: true, error: null };

const HELD = {
  '@id': '/@my-profile',
  userid: 'alice',
  profile: 'https://example.org/identity-profiles/alice',
  review_state: 'incomplete',
  missing: ['email', 'fullname'],
  missing_titles: { fullname: 'Full name' },
};

function mount(state: any) {
  const dispatched: any[] = [];
  const store = {
    getState: () => ({ userSession: { token: 'a-token' }, ...state }),
    subscribe: () => () => {},
    dispatch: (action: any) => {
      dispatched.push(action);
      return action;
    },
  };
  render(
    <Provider store={store as any}>
      <IntlProvider locale="en">
        <MemoryRouter initialEntries={[COMPLETE_PROFILE_PATH]}>
          <CompleteProfile />
        </MemoryRouter>
      </IntlProvider>
    </Provider>,
  );
  return dispatched;
}

describe('CompleteProfile', () => {
  // The page portals its toolbar into Volto's `#toolbar`, which only the app
  // shell renders.
  beforeEach(() => {
    const toolbar = document.createElement('div');
    toolbar.id = 'toolbar';
    document.body.appendChild(toolbar);
  });

  afterEach(() => {
    document.getElementById('toolbar')?.remove();
  });

  it("gives a held user Volto's toolbar", () => {
    mount({ myProfile: { ...LOADED, data: HELD } });

    expect(
      document
        .getElementById('toolbar')
        ?.querySelector('[data-testid=toolbar]'),
    ).not.toBeNull();
  });

  it('offers a held user the way to sign out', () => {
    // Held here on every route, and the toolbar draws no personal tools on
    // a page that hides its view buttons: without this link, the only way
    // out is through the profile form.
    mount({ myProfile: { ...LOADED, data: HELD } });

    expect(
      screen.getByRole('link', { name: 'Log out' }).getAttribute('href'),
    ).toBe('/logout');
  });

  it('asks for the profile when nobody has', () => {
    const dispatched = mount({ myProfile: IDLE });

    expect(dispatched.map((action) => action.type)).toEqual([GET_MY_PROFILE]);
  });

  it('asks nothing when the answer is already here', () => {
    // `ProfileGate` asked on the way in.
    expect(mount({ myProfile: { ...LOADED, data: HELD } })).toHaveLength(0);
  });

  it('names what is missing, by the labels the form gives it', () => {
    // The backend's title where it sent one, the field's own name where it
    // did not.
    mount({ myProfile: { ...LOADED, data: HELD } });

    expect(screen.getByRole('status').textContent).toMatch(/email, Full name/);
  });

  it('links to the profile’s edit form', () => {
    mount({ myProfile: { ...LOADED, data: HELD } });

    expect(
      screen.getByText('Edit your profile').closest('a')?.getAttribute('href'),
    ).toBe('/identity-profiles/alice/edit');
  });

  it("strips the backend's site path when Volto talks to it directly", () => {
    mount({
      myProfile: {
        ...LOADED,
        data: {
          ...HELD,
          profile: `${config.settings.apiPath}/identity-profiles/alice`,
        },
      },
    });

    expect(
      screen.getByText('Edit your profile').closest('a')?.getAttribute('href'),
    ).toBe('/identity-profiles/alice/edit');
  });

  it('says the profile is complete once it is', () => {
    mount({
      myProfile: {
        ...LOADED,
        data: { ...HELD, review_state: 'complete', missing: [] },
      },
    });

    expect(screen.getByText('Your profile is complete.')).toBeTruthy();
  });

  it('says nothing before the answer is in', () => {
    // Not "your profile is complete" for the time the request takes.
    mount({ myProfile: { ...IDLE, loading: true } });

    expect(screen.queryByText('Your profile is complete.')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
