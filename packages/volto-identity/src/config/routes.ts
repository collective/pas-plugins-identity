import type { ConfigType } from '@plone/registry';
import appsSVG from '@plone/volto/icons/apps.svg';
import worldSVG from '@plone/volto/icons/world.svg';
import Applications from '../components/Applications/Applications';
import Callback from '../components/Callback/Callback';
import CompleteProfile from '../components/CompleteProfile/CompleteProfile';
import ConfirmEmail from '../components/ConfirmEmail/ConfirmEmail';
import Consent from '../components/Consent/Consent';
import FirstLogin from '../components/FirstLogin/FirstLogin';
import Handoff from '../components/Handoff/Handoff';
import LegacyRedirect from '../components/LegacyRedirect/LegacyRedirect';
import ClientsControlPanel from '../components/ControlPanel/ClientsControlPanel';
import ProvidersControlPanel from '../components/ControlPanel/ProvidersControlPanel';
import UserAccount from '../components/ControlPanel/UserAccount';
import Identities from '../components/Identities/Identities';
import Login from '../components/Login/Login';
import ManageMembers from '../components/ManageMembers/ManageMembers';
import VoltoLogin from '@plone/volto/components/theme/Login/Login';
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
  IDENTITY_PREFIX,
  LEGACY_PATHS,
  LOGIN_PATH,
  MANAGE_MEMBERS_PATH,
  MANAGE_MEMBERS_VIEW,
  PROVIDER_ADD_PATH,
  PROVIDER_EDIT_PATH,
  PROVIDERS_SETTINGS_PATH,
  SIGN_IN_METHODS_PATH,
  USER_ACCOUNT_PATH,
} from './paths';

// Where every page is, for the components and tests that import the paths
// from here.
export * from './paths';

export default function install(config: ConfigType) {
  config.settings.nonContentRoutes = [
    ...(config.settings.nonContentRoutes ?? []),
    new RegExp(`^${CALLBACK_PATH}$`),
    // Everything a signed-in user visits is under the one prefix, and none
    // of it is content.
    new RegExp(`^${IDENTITY_PREFIX}(/.*)?$`),
    // The alpha releases' paths, until their redirects go in the first beta.
    ...LEGACY_PATHS.map(([from]) => new RegExp(`^${from}$`)),
    new RegExp(`^${CONSENT_PATH}$`),
    // Not covered by Volto's own `/login` entry: `nonContentRoutes`
    // strings are tested as unanchored regexes, and `/login` does not
    // occur in `/fallback_login`.
    new RegExp(`^${FALLBACK_LOGIN_PATH}$`),
    // A suffix, as Volto's own `/sharing` is: `getBaseUrl` strips it to find
    // the group, and the content view does not draw over the page.
    new RegExp(`/${MANAGE_MEMBERS_VIEW}$`),
  ];
  config.addonRoutes = [
    ...(config.addonRoutes ?? []),
    { path: CALLBACK_PATH, exact: true, component: Callback },
    { path: FIRST_LOGIN_PATH, exact: true, component: FirstLogin },
    { path: CONFIRM_EMAIL_PATH, exact: true, component: ConfirmEmail },
    { path: COMPLETE_PROFILE_PATH, exact: true, component: CompleteProfile },
    { path: FALLBACK_LOGIN_PATH, exact: true, component: VoltoLogin },
    { path: LOGIN_PATH, exact: true, component: Login },
    { path: '/**/login', exact: true, component: Login },
    { path: SIGN_IN_METHODS_PATH, exact: true, component: Identities },
    { path: CONSENT_PATH, exact: true, component: Consent },
    { path: HANDOFF_PATH, exact: true, component: Handoff },
    { path: APPLICATIONS_PATH, exact: true, component: Applications },
    ...LEGACY_PATHS.map(([path]) => ({
      path,
      exact: true,
      component: LegacyRedirect,
    })),
    { path: USER_ACCOUNT_PATH, exact: true, component: UserAccount },
    { path: CONTROLPANEL_PATH, exact: true, component: ProvidersControlPanel },
    {
      path: PROVIDERS_SETTINGS_PATH,
      exact: true,
      component: ProvidersControlPanel,
    },
    { path: PROVIDER_ADD_PATH, exact: true, component: ProvidersControlPanel },
    { path: PROVIDER_EDIT_PATH, exact: true, component: ProvidersControlPanel },
    {
      path: CLIENTS_CONTROLPANEL_PATH,
      exact: true,
      component: ClientsControlPanel,
    },
    { path: MANAGE_MEMBERS_PATH, exact: true, component: ManageMembers },
  ];

  // Keyed by configlet id, which is the last segment of each panel's route
  // and what the backend's `controlpanel.xml` calls it. Without an entry
  // Volto draws its generic placeholder, and a control-panel listing where
  // this add-on's two panels are the only unlabelled tiles reads as two
  // things that did not finish installing.
  //
  // A globe for the providers, because every one of them is somewhere else;
  // the apps grid for the clients, because that panel is a list of
  // applications this site issues tokens to. Both are Volto's own icons
  // rather than anything drawn here: a control panel that looks like the
  // control panels beside it is the whole point.
  config.settings.controlPanelsIcons = {
    ...config.settings.controlPanelsIcons,
    'identity-providers': worldSVG,
    'identity-clients': appsSVG,
  };

  return config;
}
