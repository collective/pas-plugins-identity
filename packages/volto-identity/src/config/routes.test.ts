import { describe, expect, it } from 'vitest';
import { matchPath } from 'react-router-dom';

import {
  IDENTITY_PAGES,
  NAMESPACED_PAGES,
} from '@plone-collective/identity-core';
import type { NamespacedPage } from '@plone-collective/identity-core';

import { movedTo } from '../components/LegacyRedirect/LegacyRedirect';
import install, {
  CLIENTS_CONTROLPANEL_PATH,
  CONSENT_PATH,
  CONTROLPANEL_PATH,
  FALLBACK_LOGIN_PATH,
  IDENTITY_PREFIX,
  LEGACY_PATHS,
  MANAGE_MEMBERS_PATH,
  PATHS,
  PROVIDER_ADD_PATH,
  PROVIDER_EDIT_PATH,
  PROVIDERS_SETTINGS_PATH,
  providerEditUrl,
  SIGN_IN_METHODS_PATH,
  USER_ACCOUNT_PATH,
  userAccountUrl,
} from './routes';

/**
 * A config as Volto hands one to an add-on's install step.
 *
 * @returns The config object, with the keys this step appends to.
 */
function emptyConfig(): any {
  return { settings: { nonContentRoutes: [] }, addonRoutes: [] };
}

describe('the routes install step', () => {
  it.each(IDENTITY_PAGES)('registers a route for the %s page', (page) => {
    // The parity guard (#181): the Aurora add-on registers every one of these
    // too, so a page only one frontend has fails one of the two suites.
    const config = emptyConfig();

    install(config);

    const paths = config.addonRoutes.map((route: any) => route.path);
    expect(PATHS[page]).toBeTruthy();
    expect(paths).toContain(PATHS[page]);
  });

  it('keeps the routes of one page apart', () => {
    // Two pages at one path would pass the check above for both.
    expect(new Set(Object.values(PATHS)).size).toBe(IDENTITY_PAGES.length);
  });

  it.each(Object.keys(NAMESPACED_PAGES) as NamespacedPage[])(
    'puts the %s page under the namespace',
    (page) => {
      expect(PATHS[page].startsWith(`${IDENTITY_PREFIX}/`)).toBe(true);
    },
  );

  it.each(Object.keys(NAMESPACED_PAGES) as NamespacedPage[])(
    'keeps the %s page out of the content routes',
    (page) => {
      // Otherwise Volto asks the backend for content at the page's path, and
      // renders a 404 around the page.
      const config = emptyConfig();

      install(config);

      expect(
        config.settings.nonContentRoutes.some((route: RegExp) =>
          route.test(PATHS[page]),
        ),
      ).toBe(true);
    },
  );

  it('keeps the namespace itself apart from content that starts the same', () => {
    const config = emptyConfig();

    install(config);

    expect(
      config.settings.nonContentRoutes.some((route: RegExp) =>
        route.test('/identity-profiles/alice'),
      ),
    ).toBe(false);
  });

  describe('the alpha releases’ paths', () => {
    it.each(LEGACY_PATHS)('redirects %s to %s', (from, to) => {
      const config = emptyConfig();

      install(config);

      const route = config.addonRoutes.find((each: any) => each.path === from);
      expect(route?.component).toBeTruthy();
      expect(route.exact).toBe(true);
      expect(movedTo(from)).toBe(to);
      expect(
        config.settings.nonContentRoutes.some((pattern: RegExp) =>
          pattern.test(from),
        ),
      ).toBe(true);
    });

    it('moves nothing else', () => {
      expect(movedTo('/identities-and-more')).toBeNull();
      expect(movedTo('/news')).toBeNull();
    });

    it('takes a trailing slash as the same path', () => {
      expect(movedTo('/identities/')).toBe(SIGN_IN_METHODS_PATH);
    });
  });

  describe('the user account route', () => {
    it('is a page rather than an overlay', () => {
      // What it shows is a page's worth of read-only facts about one person.
      // As a modal it could not be linked to, bookmarked, opened in a new
      // tab or reached with the back button.
      const config = emptyConfig();

      install(config);

      const route = config.addonRoutes.find(
        (each: any) => each.path === USER_ACCOUNT_PATH,
      );
      expect(route).toBeTruthy();
      expect(route.exact).toBe(true);
    });

    it('needs no nonContentRoutes entry of its own', () => {
      // Volto's own `/\/controlpanel\/.*$/` already covers everything below
      // there, which is why this route lives under the users control panel.
      expect(USER_ACCOUNT_PATH.startsWith('/controlpanel/')).toBe(true);
    });

    it('escapes a userid that a path segment could not carry', () => {
      expect(userAccountUrl('a b/c')).toBe(
        '/controlpanel/users/a%20b%2Fc/account',
      );
    });

    it('builds a URL the route matches', () => {
      // The constant and the builder are two spellings of one path, and
      // nothing else would catch them drifting apart.
      const pattern = new RegExp(
        `^${USER_ACCOUNT_PATH.replace(':userid', '[^/]+')}$`,
      );
      expect(pattern.test(userAccountUrl('erico'))).toBe(true);
    });
  });

  describe('the providers control panel routes', () => {
    it('gives every view of the panel a route of its own', () => {
      // They used to be component state on one route, so no form could be
      // linked to and the Back button left the control panel.
      const config = emptyConfig();

      install(config);

      const panel = config.addonRoutes.find(
        (each: any) => each.path === CONTROLPANEL_PATH,
      ).component;
      for (const path of [
        PROVIDERS_SETTINGS_PATH,
        PROVIDER_ADD_PATH,
        PROVIDER_EDIT_PATH,
      ]) {
        const route = config.addonRoutes.find(
          (each: any) => each.path === path,
        );
        expect(route?.component).toBe(panel);
        expect(route?.exact).toBe(true);
      }
    });

    it('builds an edit URL the edit route matches', () => {
      expect(
        matchPath(providerEditUrl('github'), {
          path: PROVIDER_EDIT_PATH,
          exact: true,
        })?.params,
      ).toEqual({ providerId: 'github' });
    });

    it('never mistakes a provider called settings or add for those forms', () => {
      // Why the id is followed by `/edit` rather than standing alone.
      for (const id of ['settings', 'add']) {
        const url = providerEditUrl(id);
        expect(
          matchPath(url, { path: PROVIDERS_SETTINGS_PATH, exact: true }),
        ).toBeNull();
        expect(
          matchPath(url, { path: PROVIDER_ADD_PATH, exact: true }),
        ).toBeNull();
        expect(
          matchPath(url, { path: PROVIDER_EDIT_PATH, exact: true }),
        ).toBeTruthy();
      }
    });
  });

  it('keeps its pages out of the content routes', () => {
    // Volto would otherwise ask the backend for a content object at each of
    // these paths, and render a 404 while the page itself works.
    const config = emptyConfig();

    install(config);

    expect(
      config.settings.nonContentRoutes.some((pattern: RegExp) =>
        pattern.test(CONSENT_PATH),
      ),
    ).toBe(true);
  });

  it('gives both control panels an icon', () => {
    // Keyed by configlet id, which is what the backend's controlpanel.xml
    // calls them. Without it Volto draws its generic placeholder, and these
    // two are the only unlabelled tiles in the listing.
    const config = emptyConfig();

    install(config);

    expect(
      config.settings.controlPanelsIcons['identity-providers'],
    ).toBeTruthy();
    expect(config.settings.controlPanelsIcons['identity-clients']).toBeTruthy();
  });

  it('keys the icons the way the panel routes are named', () => {
    // The configlet id is the last segment of the route, and a mismatch is
    // silent: the panel renders and the tile stays blank.
    const config = emptyConfig();

    install(config);

    for (const id of Object.keys(config.settings.controlPanelsIcons)) {
      expect(
        [CONTROLPANEL_PATH, CLIENTS_CONTROLPANEL_PATH].some((path) =>
          path.endsWith(`/${id}`),
        ),
      ).toBe(true);
    }
  });

  it("leaves Volto's own login form reachable", () => {
    // This add-on takes over /login, so a page it cannot render is a site
    // nobody can sign in to -- including the administrator who would fix it.
    const config = emptyConfig();

    install(config);

    const fallback = config.addonRoutes.find(
      (route: any) => route.path === FALLBACK_LOGIN_PATH,
    );
    expect(fallback).toBeDefined();
    expect(fallback.component).toBeTruthy();
  });

  it('does not point the fallback at this add-on', () => {
    // The whole value of the route is that it renders none of this package's
    // components, so pointing it at the add-on's own Login would be worse
    // than not having it: it would look like an escape and be a loop.
    const config = emptyConfig();

    install(config);

    const routes = Object.fromEntries(
      config.addonRoutes.map((route: any) => [route.path, route.component]),
    );
    // Asserted present as well as different: a missing route is also "not
    // the same component", and this would otherwise pass by being absent.
    expect(routes[FALLBACK_LOGIN_PATH]).toBeTruthy();
    expect(routes[FALLBACK_LOGIN_PATH]).not.toBe(routes['/login']);
  });

  it('keeps the fallback out of the content routes', () => {
    // Volto's own `/login` entry does not cover it: nonContentRoutes strings
    // are tested as unanchored regexes, and `/login` does not occur in
    // `/fallback_login`.
    const config = emptyConfig();

    install(config);

    expect(
      config.settings.nonContentRoutes.some((pattern: RegExp) =>
        pattern.test(FALLBACK_LOGIN_PATH),
      ),
    ).toBe(true);
  });

  it('keeps whatever another add-on already registered', () => {
    const config = {
      settings: {
        nonContentRoutes: [/^\/other$/],
        controlPanelsIcons: { other: 'svg' },
      },
      addonRoutes: [{ path: '/other' }],
    } as any;

    install(config);

    expect(config.addonRoutes[0].path).toBe('/other');
    expect(config.settings.controlPanelsIcons.other).toBe('svg');
  });
});

describe('the members page of a group', () => {
  it('is a route below any group', () => {
    const config = emptyConfig();

    install(config);

    const route = config.addonRoutes.find(
      (r: any) => r.path === MANAGE_MEMBERS_PATH,
    );
    expect(
      matchPath('/identity-profiles/staff/manage-members', {
        path: route.path,
        exact: true,
      }),
    ).toBeTruthy();
  });

  it('is not content, so Volto loads the group beneath it', () => {
    // As Volto's own `/sharing`: `getBaseUrl` strips what matches, and what
    // is left is the group.
    const config = emptyConfig();

    install(config);

    const pattern = config.settings.nonContentRoutes.find((route: RegExp) =>
      route.test('/identity-profiles/staff/manage-members'),
    );
    expect('/identity-profiles/staff/manage-members'.replace(pattern, '')).toBe(
      '/identity-profiles/staff',
    );
  });
});
