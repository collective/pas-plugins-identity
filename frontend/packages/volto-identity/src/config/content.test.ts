import { describe, expect, it } from 'vitest';
import folderSVG from '@plone/volto/icons/folder.svg';
import groupSVG from '@plone/volto/icons/group.svg';
import pageSVG from '@plone/volto/icons/page.svg';
import userSVG from '@plone/volto/icons/user.svg';

import install, { PRINCIPALS_CONTAINER_TYPE } from './content';
import { GROUP_TYPE, PROFILE_TYPE } from './views';

/**
 * Install the content configuration over some icons already registered.
 *
 * @param contentIcons What was registered before.
 * @returns The icons afterwards.
 */
function configured(contentIcons?: Record<string, unknown>) {
  const config: any = { settings: { contentIcons } };
  install(config);
  return config.settings.contentIcons;
}

describe('install', () => {
  it.each([
    [PROFILE_TYPE, userSVG],
    [GROUP_TYPE, groupSVG],
    [PRINCIPALS_CONTAINER_TYPE, folderSVG],
  ])('gives %s its icon', (portalType, icon) => {
    expect(configured({})[portalType]).toBe(icon);
  });

  it('names the portal types the backend registers', () => {
    // A misspelt key is not an error anywhere: Volto falls back to its
    // generic icon and nobody notices.
    expect(Object.keys(configured({})).sort()).toEqual([
      'PrincipalsContainer',
      'UserGroup',
      'UserProfile',
    ]);
  });

  it('keeps the icons Volto already registered', () => {
    // Assigning rather than merging would leave every page, folder and image
    // in the contents view with the fallback icon.
    expect(configured({ Document: pageSVG }).Document).toBe(pageSVG);
  });

  it('keeps an icon an add-on configured before it chose', () => {
    expect(configured({ UserProfile: pageSVG }).UserProfile).toBe(pageSVG);
  });

  it('works when nothing was registered yet', () => {
    expect(configured()[PROFILE_TYPE]).toBe(userSVG);
  });
});
