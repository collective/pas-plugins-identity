/**
 * The Aurora add-on for `pas.plugins.identity`.
 *
 * Sign-in with external identity providers: a login page offering them, the
 * route that starts a sign-in with one of them, and the route they send the
 * browser back to. And for a signed-in user: the page that manages their
 * sign-in methods, with its entry among their tools, and the profile gate,
 * which holds them until their profile is complete. And for a Manager: the
 * identity providers and OAuth clients control panels, one user's account,
 * and a group's members. And outside the routes: the sign-in block, the
 * Profile and group views, and the widgets the backend's fields ask for.
 * @module aurora-identity
 */
import type { ConfigType } from '@plone/registry';
import {
  GROUP_TYPE,
  PROFILE_TYPE,
  SIGN_IN_BLOCK,
} from '@plone-collective/identity-core';

import SignInBlockInfo from './blocks/SignIn';
import {
  IdentityObjectListWidget,
  IdentityStringListWidget,
} from './components/Widgets/ListWidgets';
import ProviderIconWidget from './components/Widgets/ProviderIconWidget';
import GroupView from './views/GroupView';
import ProfileView from './views/ProfileView';
import IdentityTools from './slots/IdentityTools';
import ProfileGate from './slots/ProfileGate';
import {
  APPLICATIONS_PATH,
  CALLBACK_PATH,
  CLIENTS_CONTROLPANEL_PATH,
  COMPLETE_PROFILE_PATH,
  CONFIRM_EMAIL_PATH,
  CONSENT_PATH,
  CONTROLPANEL_PATH,
  FALLBACK_LOGIN_PATH,
  FIRST_LOGIN_PATH,
  HANDOFF_PATH,
  MANAGE_MEMBERS_PATH,
  SIGN_IN_METHODS_PATH,
  OAUTH_ROUTES,
  PROVIDER_ADD_PATH,
  PROVIDER_EDIT_PATH,
  PROVIDERS_SETTINGS_PATH,
  REQUIRE_LOGIN_PATH,
  START_PATH,
  USER_ACCOUNT_PATH,
} from './lib/paths';
import {
  addRouteUnder,
  AURORA_LOGIN_FILE,
  CMSUI_LAYOUT_FILE,
  replaceRouteFile,
} from './lib/routes';
import { DEFAULT_SETTINGS } from './lib/settings';
import type { IdentitySettings } from './lib/settings';

/** The add-on's login page, rendered at Aurora's `/login`. */
const LOGIN_FILE = '@plone-collective/aurora-identity/routes/login.tsx';

/** The signed-in user's pages, inside the site's frame. */
const USER_ROUTES = [
  {
    type: 'route' as const,
    path: SIGN_IN_METHODS_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/identities.tsx',
    options: { id: 'identity-identities' },
  },
  {
    type: 'route' as const,
    path: CONFIRM_EMAIL_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/confirm-email.tsx',
    options: { id: 'identity-confirm-email' },
  },
  {
    type: 'route' as const,
    path: APPLICATIONS_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/applications.tsx',
    options: { id: 'identity-applications' },
  },
  {
    type: 'route' as const,
    path: CONSENT_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/oauth-consent.tsx',
    options: { id: 'identity-oauth-consent' },
  },
  {
    type: 'route' as const,
    path: COMPLETE_PROFILE_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/complete-profile.tsx',
    options: { id: 'identity-complete-profile' },
  },
  {
    type: 'route' as const,
    path: FIRST_LOGIN_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/first-login.tsx',
    options: { id: 'identity-first-login' },
  },
  {
    type: 'route' as const,
    path: HANDOFF_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/login-handoff.tsx',
    options: { id: 'identity-login-handoff' },
  },
  // Aurora's own login form, for when the add-on's page cannot render: the
  // way in for the administrator who would fix it. The file `/login` no
  // longer renders, under an id of its own, since a route's id defaults to
  // its file.
  {
    type: 'route' as const,
    path: FALLBACK_LOGIN_PATH.slice(1),
    file: AURORA_LOGIN_FILE,
    options: { id: 'identity-fallback-login' },
  },
];

/**
 * The control panels, inside the site's frame beside CMS UI's own. Static
 * paths, so they win over CMS UI's `@@controlpanel/:id`, which would render
 * the providers' registry settings as a plain control panel.
 */
const CONTROLPANEL_ROUTES = [
  {
    type: 'route' as const,
    path: CONTROLPANEL_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/providers-controlpanel.tsx',
    options: { id: 'identity-providers-controlpanel' },
  },
  {
    type: 'route' as const,
    path: PROVIDERS_SETTINGS_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/providers-settings.tsx',
    options: { id: 'identity-providers-settings' },
  },
  // One file for both forms, under two ids: a route's id defaults to its
  // file, and two routes cannot share one.
  {
    type: 'route' as const,
    path: PROVIDER_ADD_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/provider-form.tsx',
    options: { id: 'identity-provider-add' },
  },
  {
    type: 'route' as const,
    path: PROVIDER_EDIT_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/provider-form.tsx',
    options: { id: 'identity-provider-edit' },
  },
  {
    type: 'route' as const,
    path: CLIENTS_CONTROLPANEL_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/clients-controlpanel.tsx',
    options: { id: 'identity-clients-controlpanel' },
  },
  // Static segments around the userid, so it wins over CMS UI's
  // `@@controlpanel/:id` as the panels above do.
  {
    type: 'route' as const,
    path: USER_ACCOUNT_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/user-account.tsx',
    options: { id: 'identity-user-account' },
  },
];

/**
 * The pages in front of an item's path, the way CMS UI registers `@@sharing`:
 * the splat is the item's path, so Aurora loads that item as the page's
 * content.
 */
const CONTENT_ROUTES = [
  {
    type: 'route' as const,
    path: MANAGE_MEMBERS_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/manage-members.tsx',
    options: { id: 'identity-manage-members' },
  },
];

export default function install(config: ConfigType) {
  // Merged under whatever is already there: these are defaults, and an
  // add-on configured before this one may have set either.
  const settings = config.settings as { identity?: Partial<IdentitySettings> };
  settings.identity = { ...DEFAULT_SETTINGS, ...settings.identity };

  // `@plone/cmsui` registers `/login` before this add-on is configured, so
  // its route is there to be given this add-on's page. Should Aurora move or
  // rename that file, the site keeps Aurora's page, without the providers,
  // rather than failing to start -- and says so while it is being built.
  if (!replaceRouteFile(config.routes ?? [], AURORA_LOGIN_FILE, LOGIN_FILE)) {
    console.warn(
      `@plone-collective/aurora-identity: no route renders ${AURORA_LOGIN_FILE}, so /login is left as it is, without the identity providers.`,
    );
  }

  // Inside CMSUI's frame, beside its personal pages: its layout styles the
  // Quanta widgets these pages render. Without cmsui, at the top of the tree.
  for (const route of [
    ...USER_ROUTES,
    ...CONTROLPANEL_ROUTES,
    ...CONTENT_ROUTES,
  ]) {
    if (!addRouteUnder(config.routes ?? [], CMSUI_LAYOUT_FILE, route)) {
      config.registerRoute(route);
    }
  }
  // The widgets the backend's fields ask for by name: the provider form's
  // icon, a Profile's addresses, and a list of objects. The other widgets
  // the provider form names -- `object_list`, `token` -- are CMS UI's.
  config.registerWidget({
    key: 'widget',
    definition: {
      provider_icon: ProviderIconWidget,
      identity_string_list: IdentityStringListWidget,
      identity_object_list: IdentityObjectListWidget,
    },
  });

  // The sign-in block, and inside a grid too, where a project has one.
  config.blocks.blocksConfig[SIGN_IN_BLOCK] = SignInBlockInfo;
  const gridBlock = (
    config.blocks.blocksConfig as Record<
      string,
      { allowedBlocks?: string[]; blocksConfig?: Record<string, unknown> }
    >
  ).gridBlock;
  if (
    gridBlock?.allowedBlocks &&
    !gridBlock.allowedBlocks.includes(SIGN_IN_BLOCK)
  ) {
    gridBlock.allowedBlocks = [...gridBlock.allowedBlocks, SIGN_IN_BLOCK];
  }
  if (gridBlock?.blocksConfig) {
    gridBlock.blocksConfig = {
      ...gridBlock.blocksConfig,
      [SIGN_IN_BLOCK]: SignInBlockInfo,
    };
  }

  // The Profile and group views, by portal type, so a site filing its
  // users under a type of its own keeps its own view.
  config.views.contentTypesViews = {
    ...config.views.contentTypesViews,
    [PROFILE_TYPE]: ProfileView,
    [GROUP_TYPE]: GroupView,
  };
  config.registerSlotComponent({
    name: 'IdentityTools',
    slot: 'authenticatedTools',
    component: IdentityTools,
  });
  // The profile gate, on every page with the site's header. It draws
  // nothing; the slot is only where every signed-in page mounts it.
  config.registerSlotComponent({
    name: 'IdentityProfileGate',
    slot: 'authenticatedTools',
    component: ProfileGate,
  });

  // The authorization server's endpoints, passed on to the backend; see
  // `lib/oauth`. At the top of the tree: they draw nothing.
  for (const path of OAUTH_ROUTES) {
    config.registerRoute({
      type: 'route',
      path,
      file: '@plone-collective/aurora-identity/routes/oauth.ts',
      options: { id: `identity-oauth-${path.replace(/[^a-z]+/g, '-')}` },
    });
  }

  config.registerRoute({
    type: 'route',
    path: REQUIRE_LOGIN_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/require-login.ts',
    options: { id: 'identity-require-login' },
  });

  // Path segments without their leading slash, the way Aurora's own routes
  // are registered.
  config.registerRoute({
    type: 'route',
    path: `${START_PATH.slice(1)}/:provider`,
    file: '@plone-collective/aurora-identity/routes/start.ts',
    options: { id: 'identity-start' },
  });
  config.registerRoute({
    type: 'route',
    path: CALLBACK_PATH.slice(1),
    file: '@plone-collective/aurora-identity/routes/callback.tsx',
    options: { id: 'identity-callback' },
  });

  return config;
}
