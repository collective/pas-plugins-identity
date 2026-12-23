import { beforeEach, describe, expect, it } from 'vitest';
import config from '@plone/registry';
import type { ConfigType } from '@plone/registry';
import type { ReactRouterRouteEntry } from '@plone/types';
import {
  IDENTITY_BLOCKS,
  IDENTITY_CONTENT_TYPES,
  IDENTITY_PAGES,
  IDENTITY_WIDGETS,
} from '@plone-collective/identity-core';

import install from './index';
import ProviderIconWidget from './components/Widgets/ProviderIconWidget';
import { PATHS } from './lib/paths';
import { AURORA_LOGIN_FILE, CMSUI_LAYOUT_FILE } from './lib/routes';

/** The control panel routes, by path: the file and the id each must have. */
const CONTROLPANELS = {
  '@@controlpanel/identity-providers': [
    'routes/providers-controlpanel.tsx',
    'identity-providers-controlpanel',
  ],
  '@@controlpanel/identity-providers/settings': [
    'routes/providers-settings.tsx',
    'identity-providers-settings',
  ],
  '@@controlpanel/identity-providers/add': [
    'routes/provider-form.tsx',
    'identity-provider-add',
  ],
  '@@controlpanel/identity-providers/:providerId/edit': [
    'routes/provider-form.tsx',
    'identity-provider-edit',
  ],
  '@@controlpanel/identity-clients': [
    'routes/clients-controlpanel.tsx',
    'identity-clients-controlpanel',
  ],
  '@@controlpanel/users/:userid/account': [
    'routes/user-account.tsx',
    'identity-user-account',
  ],
  '@@manage-members/*': [
    'routes/manage-members.tsx',
    'identity-manage-members',
  ],
};

/** The add-on's login page, which takes over CMS UI's `/login`. */
const LOGIN_FILE = '@plone-collective/aurora-identity/routes/login.tsx';

/**
 * Every route path in a tree, as React Router joins them: a prefix's or a
 * layout's children under its own path, each with its leading slash.
 *
 * @param routes The tree.
 * @param base The path the tree is under.
 * @returns The paths, each with the file it renders.
 */
function routePaths(
  routes: ReactRouterRouteEntry[],
  base = '',
): { path: string; file?: string }[] {
  const found: { path: string; file?: string }[] = [];
  for (const route of routes) {
    const own = 'path' in route && route.path ? `${base}/${route.path}` : base;
    if (route.type === 'route' || route.type === 'index') {
      found.push({ path: own || '/', file: (route as { file?: string }).file });
    }
    if ('children' in route && route.children) {
      found.push(...routePaths(route.children, own));
    }
  }
  return found;
}

describe('installing the add-on', () => {
  beforeEach(() => {
    // CMS UI's frame, with its login form, which the add-on takes over.
    config.routes = [
      {
        type: 'layout',
        file: CMSUI_LAYOUT_FILE,
        children: [{ type: 'route', path: 'login', file: AURORA_LOGIN_FILE }],
      } as unknown as ReactRouterRouteEntry,
    ];
    config.widgets = { ...config.widgets, widget: {} } as typeof config.widgets;
    config.blocks = {
      ...config.blocks,
      blocksConfig: {},
    } as typeof config.blocks;
    config.views = {
      ...config.views,
      contentTypesViews: {},
    } as typeof config.views;
  });

  it("puts the control panels inside CMS UI's frame, each with its own id", () => {
    install(config as unknown as ConfigType);

    const layout = config.routes![0] as { children: ReactRouterRouteEntry[] };
    for (const [path, [file, id]] of Object.entries(CONTROLPANELS)) {
      expect(layout.children).toContainEqual({
        type: 'route',
        path,
        file: `@plone-collective/aurora-identity/${file}`,
        options: { id },
      });
    }
  });

  // The page parity rule (#181): every page the Volto add-on has, this one
  // has too, at the path `PATHS` names for it.
  it.each(IDENTITY_PAGES)('routes the %s page', (page) => {
    install(config as unknown as ConfigType);

    const paths = routePaths(config.routes!).map((route) => route.path);
    expect(paths).toContain(PATHS[page]);
  });

  // The same rule for what is not a page (#181, D7): every block, content
  // type view and widget the Volto add-on registers, this one registers too.
  it.each(IDENTITY_BLOCKS)('registers the %s block', (id) => {
    install(config as unknown as ConfigType);

    expect(
      (config.blocks.blocksConfig as Record<string, { view?: unknown }>)[id]
        ?.view,
    ).toBeTruthy();
  });

  it.each(IDENTITY_CONTENT_TYPES)('gives %s a view', (portalType) => {
    install(config as unknown as ConfigType);

    expect(config.views.contentTypesViews[portalType]).toBeTruthy();
  });

  it.each(IDENTITY_WIDGETS)('registers the %s widget', (name) => {
    install(config as unknown as ConfigType);

    expect(config.getWidget(name, 'widget')).toBeTruthy();
  });

  it("renders its own login page at CMS UI's /login", () => {
    install(config as unknown as ConfigType);

    expect(routePaths(config.routes!)).toContainEqual({
      path: PATHS.login,
      file: LOGIN_FILE,
    });
  });

  it('gives the provider form its icon widget, by the name the backend asks for', () => {
    install(config as unknown as ConfigType);

    expect(config.getWidget('provider_icon', 'widget')).toBe(
      ProviderIconWidget,
    );
  });
});
