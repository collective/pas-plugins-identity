import type { ConfigType } from '@plone/registry';
import folderSVG from '@plone/volto/icons/folder.svg';
import groupSVG from '@plone/volto/icons/group.svg';
import userSVG from '@plone/volto/icons/user.svg';
import { GROUP_TYPE, PROFILE_TYPE } from './views';

/** Portal type of the folders holding profiles and groups. */
export const PRINCIPALS_CONTAINER_TYPE = 'PrincipalsContainer';

/**
 * Give the content types this package ships an icon each.
 *
 * Volto looks a type's icon up in `config.settings.contentIcons` wherever it
 * lists content -- the contents view, the object browser, the add menu -- and
 * falls back to a generic page icon for a type it does not find there.
 *
 * Merged into what is already registered: Volto's own types are in the same
 * map, and an add-on configured before this one may have chosen icons of its
 * own for these types.
 */
export default function install(config: ConfigType) {
  config.settings.contentIcons = {
    [PROFILE_TYPE]: userSVG,
    [GROUP_TYPE]: groupSVG,
    [PRINCIPALS_CONTAINER_TYPE]: folderSVG,
    ...config.settings.contentIcons,
  };
  return config;
}
