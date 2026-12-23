import { beforeEach, describe, expect, it } from 'vitest';
import config from '@plone/registry';
import type { ConfigType } from '@plone/registry';
import type { ReactRouterRouteEntry } from '@plone/types';

import install from './index';
import ProviderIconWidget from './components/Widgets/ProviderIconWidget';
import { CMSUI_LAYOUT_FILE } from './lib/routes';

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
};

describe('installing the add-on', () => {
  beforeEach(() => {
    config.routes = [
      {
        type: 'layout',
        file: CMSUI_LAYOUT_FILE,
        children: [],
      } as unknown as ReactRouterRouteEntry,
    ];
    config.widgets = { ...config.widgets, widget: {} } as typeof config.widgets;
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

  it('gives the provider form its icon widget, by the name the backend asks for', () => {
    install(config as unknown as ConfigType);

    expect(config.getWidget('provider_icon', 'widget')).toBe(
      ProviderIconWidget,
    );
  });
});
