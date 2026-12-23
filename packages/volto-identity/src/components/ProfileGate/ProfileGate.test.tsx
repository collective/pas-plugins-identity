/**
 * The gate, mounted.
 *
 * `helpers/profileGate` already covers which path wins; what is left is the
 * wiring around it, and every one of these is a way to break a site rather
 * than a component. Asking for the profile while anonymous answers 401 on
 * every page of a public site. Not asking at all leaves a user with an
 * unfinished profile browsing freely. Redirecting before the answer arrives,
 * or after an error, makes a backend hiccup look like a locked site.
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import config from '@plone/volto/registry';
import { IntlProvider } from '../../testing';

import ProfileGate from './ProfileGate';
import { rememberReturn, takeReturn } from '@plone-collective/identity-core';

const PROFILE = 'https://example.org/identity-profiles/alice';

const dispatched: any[] = [];

function store(state: any) {
  return {
    getState: () => state,
    subscribe: () => () => {},
    dispatch: (action: any) => {
      dispatched.push(action);
      return action;
    },
  };
}

function profileState(overrides: any = {}) {
  return {
    loading: false,
    loaded: true,
    error: null,
    data: {
      '@id': '/@my-profile',
      userid: 'alice',
      profile: PROFILE,
      review_state: 'incomplete',
    },
    ...overrides,
  };
}

/** Render the gate at a path and report where the router ended up. */
function mountAt(pathname: string, state: any): { path: string } {
  const seen = { path: pathname };
  const Spy = () => {
    seen.path = useLocation().pathname;
    return null;
  };
  render(
    <Provider store={store(state) as any}>
      <IntlProvider locale="en">
        <MemoryRouter initialEntries={[pathname]}>
          <ProfileGate />
          <Route path="*" component={Spy} />
          {/* The gate explains itself with a toast, and a toast renders
              nowhere without this. Inert for every test that raises none. */}
          <ToastContainer />
        </MemoryRouter>
      </IntlProvider>
    </Provider>,
  );
  return seen;
}

/**
 * Run with a stubbed `window.location`, so a real navigation is observable.
 *
 * jsdom refuses to navigate and only logs; the assignment is the thing under
 * test, so it has to land somewhere that can be read back.
 */
function withLocation(run: () => void): void {
  const original = Object.getOwnPropertyDescriptor(window, 'location');
  delete (window as any).location;
  (window as any).location = { href: '' };
  try {
    run();
  } finally {
    if (original) {
      Object.defineProperty(window, 'location', original);
    }
  }
}

function withStorage(run: () => void): void {
  const original = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
  const values = new Map<string, string>();
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k),
    },
  });
  try {
    run();
  } finally {
    if (original) {
      Object.defineProperty(window, 'sessionStorage', original);
    }
  }
}

describe('ProfileGate', () => {
  it('sends a user with an unfinished profile to its edit form', () => {
    const seen = mountAt('/news', {
      userSession: { token: 'a-token' },
      myProfile: profileState(),
    });

    expect(seen.path).toBe('/identity-profiles/alice/edit');
  });

  it("strips the backend's site path when Volto talks to it directly", () => {
    // Without a proxy rewriting URLs, the backend reports the profile under
    // its own site path, which the app's routes do not carry.
    const seen = mountAt('/news', {
      userSession: { token: 'a-token' },
      myProfile: profileState({
        data: {
          ...profileState().data,
          profile: `${config.settings.apiPath}/identity-profiles/alice`,
        },
      }),
    });

    expect(config.settings.apiPath).toMatch(/\/[^/]+$/);
    expect(seen.path).toBe('/identity-profiles/alice/edit');
  });

  it('does not send the user again while the first redirect loads', () => {
    // Volto renders the routes at the location it is leaving until the next
    // route's data has arrived, so mid-load the gate is told it is still on
    // `/` while the router already sits on the form. A second redirect there
    // makes Volto mount the edit form before its content, with the schema of
    // the page the user came from.
    const navigations: string[] = [];
    render(
      <Provider
        store={
          store({
            userSession: { token: 'a-token' },
            myProfile: profileState(),
          }) as any
        }
      >
        <IntlProvider locale="en">
          <MemoryRouter initialEntries={['/identity-profiles/alice/edit']}>
            <Route
              render={({ history }) => {
                if (!navigations.length) {
                  navigations.push('listening');
                  history.listen((where) => navigations.push(where.pathname));
                }
                return null;
              }}
            />
            <Route
              location={{ pathname: '/', search: '', hash: '', state: null }}
              render={() => <ProfileGate />}
            />
          </MemoryRouter>
        </IntlProvider>
      </Provider>,
    );

    expect(navigations).toEqual(['listening']);
  });

  it('leaves a finished profile where it was going', () => {
    const seen = mountAt('/news', {
      userSession: { token: 'a-token' },
      myProfile: profileState({
        data: {
          '@id': '/@my-profile',
          userid: 'alice',
          profile: PROFILE,
          review_state: 'complete',
        },
      }),
    });

    expect(seen.path).toBe('/news');
  });

  it('does not redirect before the answer has arrived', () => {
    const seen = mountAt('/news', {
      userSession: { token: 'a-token' },
      myProfile: { loading: true, loaded: false, error: null },
    });

    expect(seen.path).toBe('/news');
  });

  it('does not redirect when the backend answered with an error', () => {
    // A backend that cannot answer must not be able to make the site
    // unreachable. The worst case of letting somebody through is that they
    // fill their profile in later.
    const seen = mountAt('/news', {
      userSession: { token: 'a-token' },
      myProfile: { loading: false, loaded: false, error: { status: 500 } },
    });

    expect(seen.path).toBe('/news');
  });

  it('asks for the profile when there is a session', () => {
    // And again on every navigation, which is deliberate: saving the form is
    // a navigation, and a stale answer here is a user held on a profile they
    // have already completed.
    dispatched.length = 0;

    mountAt('/news', {
      userSession: { token: 'a-token' },
      myProfile: { loading: false, loaded: false, error: null },
    });

    expect(dispatched.length).toBeGreaterThan(0);
  });

  it('asks for nothing while anonymous', () => {
    // Every page of a public site would otherwise answer 401 to a request
    // nobody made.
    dispatched.length = 0;

    mountAt('/news', {
      userSession: {},
      myProfile: { loading: false, loaded: false, error: null },
    });

    expect(dispatched.length).toBe(0);
  });

  it('says what it wants, on screen, before sending them away', async () => {
    // A user dropped on an edit form with no explanation cannot tell a
    // requirement from a broken site.
    //
    // Asserted against the DOM, and that is the whole point of this test.
    // It used to dispatch Volto's `addMessage` and assert on the action --
    // which passed for a year while Volto 19 mounted no `Messages` component
    // at all, so the explanation was written to the store and rendered
    // nowhere. A message nobody can see is the bug, not the fix.
    withStorage(() => {
      mountAt('/news', {
        userSession: { token: 'a-token' },
        myProfile: profileState({
          data: {
            '@id': '/@my-profile',
            userid: 'alice',
            profile: PROFILE,
            review_state: 'incomplete',
            missing: ['email', 'fullname'],
            missing_titles: { fullname: 'Full name' },
          },
        }),
      });
    });

    // The backend's title where it sent one, the field's own name where it
    // did not.
    expect(await screen.findByText(/Full name/)).toBeTruthy();
    expect(await screen.findByText(/email/)).toBeTruthy();
  });

  it('returns the user to where they were going once it is complete', () => {
    // The bug Érico hit: held mid-way through signing in to another site,
    // he completed his profile and was left on the identity provider with
    // no way onward.
    //
    // With a real navigation, and the query string intact. The destination
    // is `@@oauth-authorize`, a backend view: this test used to assert the
    // router had been given it, which renders Volto's 404 at exactly that
    // URL and drops the authorization request's parameters on the way.
    withLocation(() => {
      withStorage(() => {
        rememberReturn('/@@oauth-authorize?client_id=x');

        const seen = mountAt('/news', {
          userSession: { token: 'a-token' },
          myProfile: profileState({
            data: {
              '@id': '/@my-profile',
              userid: 'alice',
              profile: PROFILE,
              review_state: 'complete',
              missing: [],
            },
          }),
        });

        expect(seen.path).toBe('/news');
        expect(window.location.href).toBe('/@@oauth-authorize?client_id=x');
      });
    });
  });

  it('routes a return the app owns, rather than reloading', () => {
    // The other half: a real navigation is for the backend's addresses, and
    // paying for one to reach a route already running is the waste this
    // helper exists to avoid.
    withLocation(() => {
      withStorage(() => {
        rememberReturn('/news/an-article');

        const seen = mountAt('/news', {
          userSession: { token: 'a-token' },
          myProfile: profileState({
            data: {
              '@id': '/@my-profile',
              userid: 'alice',
              profile: PROFILE,
              review_state: 'complete',
              missing: [],
            },
          }),
        });

        expect(seen.path).toBe('/news/an-article');
        expect(window.location.href).toBe('');
      });
    });
  });

  it('does not return anybody who was never held', () => {
    withStorage(() => {
      const seen = mountAt('/news', {
        userSession: { token: 'a-token' },
        myProfile: profileState({
          data: {
            '@id': '/@my-profile',
            userid: 'alice',
            profile: PROFILE,
            review_state: 'complete',
            missing: [],
          },
        }),
      });

      expect(seen.path).toBe('/news');
    });
  });

  it('renders nothing', () => {
    const { container } = render(
      <Provider
        store={
          store({
            userSession: { token: 'a-token' },
            myProfile: profileState(),
          }) as any
        }
      >
        <IntlProvider locale="en">
          <MemoryRouter initialEntries={['/identity-profiles/alice/edit']}>
            <ProfileGate />
          </MemoryRouter>
        </IntlProvider>
      </Provider>,
    );

    expect(container.innerHTML).toBe('');
  });
});

describe('a profile held only for an address confirmation', () => {
  function waiting(extra: any = {}) {
    return profileState({
      data: {
        '@id': '/@my-profile',
        userid: 'alice',
        profile: PROFILE,
        review_state: 'incomplete',
        missing: [],
        confirm_email: true,
        ...extra,
      },
    });
  }

  it('sends the user to be asked', () => {
    let seen: { path: string } | undefined;

    withStorage(() => {
      seen = mountAt('/news', {
        userSession: { token: 'a-token' },
        myProfile: waiting(),
      });
    });

    expect(seen?.path).toBe('/confirm-email');
  });

  it('says what it wants rather than which fields', async () => {
    withStorage(() => {
      mountAt('/news', {
        userSession: { token: 'a-token' },
        myProfile: waiting(),
      });
    });

    // The confirmation page asks a different question from the edit form, so
    // it carries its own title -- and, like its sibling above, this is
    // asserted where the user would read it rather than on an action nothing
    // renders.
    expect(await screen.findByText('Confirm your email address')).toBeTruthy();
  });

  it('keeps where they were going when sent on from their own profile', () => {
    // Saving the form lands on the profile's view, and that is where the gate
    // sends them on from. Remembering *that* would return them to their own
    // profile once they had answered.
    let back: string | null = null;

    withStorage(() => {
      rememberReturn('/news');

      mountAt('/identity-profiles/alice', {
        userSession: { token: 'a-token' },
        myProfile: waiting(),
      });

      back = takeReturn();
    });

    expect(back).toBe('/news');
  });

  it('sends somebody with fields missing to the form first', () => {
    let seen: { path: string } | undefined;

    withStorage(() => {
      seen = mountAt('/news', {
        userSession: { token: 'a-token' },
        myProfile: waiting({ missing: ['fullname'] }),
      });
    });

    expect(seen?.path).toBe('/identity-profiles/alice/edit');
  });
});

describe('the remembered destination', () => {
  // Volto's test environment provides a `sessionStorage` that accepts writes
  // and returns nothing, so a round trip needs a real one. Installed here
  // rather than globally: the point of the other two tests is what the helper
  // does when storage does *not* work.
  it('comes back once and only once', () => {
    // Twice would send somebody back to a page they had already left.
    withStorage(() => {
      rememberReturn('/news');

      expect(takeReturn()).toBe('/news');
      expect(takeReturn()).toBe(null);
    });
  });

  it('ignores an empty destination', () => {
    withStorage(() => {
      rememberReturn('');

      expect(takeReturn()).toBe(null);
    });
  });

  it('is nothing when none was remembered', () => {
    withStorage(() => {
      expect(takeReturn()).toBe(null);
    });
  });

  it('survives storage refusing to work', () => {
    // Private windows throw outright on sessionStorage in some browsers.
    // Losing the return is a worse journey; throwing is a blank page.
    const original = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: () => {
          throw new Error('nope');
        },
        setItem: () => {
          throw new Error('nope');
        },
        removeItem: () => {
          throw new Error('nope');
        },
      },
    });
    try {
      expect(() => rememberReturn('/news')).not.toThrow();
      expect(takeReturn()).toBe(null);
    } finally {
      if (original) {
        Object.defineProperty(window, 'sessionStorage', original);
      }
    }
  });
});

describe('when the content request carries the answer', () => {
  const API = 'http://localhost:8080/Plone';

  function contentWith(component: any, at = '/a-page', loading = false) {
    return {
      get: { loading, loaded: !loading, error: null },
      data: {
        '@id': `${API}${at}`,
        '@components': component ? { 'my-profile': component } : {},
      },
    };
  }

  const complete = {
    '@id': '/@my-profile',
    userid: 'alice',
    profile: PROFILE,
    review_state: 'complete',
  };

  it('asks for nothing of its own', () => {
    // The whole point. A content route already made the request, so the
    // gate making a second one is the cost this component removes.
    dispatched.length = 0;

    mountAt('/a-page', {
      userSession: { token: 'a-token' },
      myProfile: { loading: false, loaded: false, error: null, data: null },
      content: contentWith(complete),
    });

    expect(dispatched).toHaveLength(0);
  });

  it('still asks on a route that fetches no content', () => {
    // `/identities` and the control panels issue no GET_CONTENT, so the
    // store holds the previous page's answer and the gate must not use it.
    dispatched.length = 0;

    mountAt('/identities', {
      userSession: { token: 'a-token' },
      myProfile: { loading: false, loaded: false, error: null, data: null },
      content: contentWith(complete, '/a-page'),
    });

    expect(dispatched).toHaveLength(1);
  });

  it('waits while the content request is in flight', () => {
    // Asking here would make the second request anyway, just earlier.
    dispatched.length = 0;

    mountAt('/a-page', {
      userSession: { token: 'a-token' },
      myProfile: { loading: false, loaded: false, error: null, data: null },
      content: contentWith(null, '/a-page', true),
    });

    expect(dispatched).toHaveLength(0);
  });

  it('asks when the content came back without the component', () => {
    // A backend too old to offer it. The gate has to keep working.
    dispatched.length = 0;

    mountAt('/a-page', {
      userSession: { token: 'a-token' },
      myProfile: { loading: false, loaded: false, error: null, data: null },
      content: contentWith(null),
    });

    expect(dispatched).toHaveLength(1);
  });

  it('acts on the answer it rode in on', () => {
    // Not merely quieter: the gate has to gate. An incomplete profile
    // arriving by expansion must redirect exactly as a fetched one does.
    let seen: { path: string } | undefined;

    withStorage(() => {
      seen = mountAt('/a-page', {
        userSession: { token: 'a-token' },
        myProfile: { loading: false, loaded: false, error: null, data: null },
        content: contentWith({ ...complete, review_state: 'incomplete' }),
      });
    });

    expect(seen?.path).toBe('/identity-profiles/alice/edit');
  });

  it('asks nothing while anonymous, component or not', () => {
    dispatched.length = 0;

    mountAt('/a-page', {
      userSession: {},
      myProfile: { loading: false, loaded: false, error: null, data: null },
      content: contentWith(complete),
    });

    expect(dispatched).toHaveLength(0);
  });
});
