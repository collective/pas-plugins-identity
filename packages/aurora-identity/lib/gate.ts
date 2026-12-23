/**
 * Where Aurora's profile gate sends a signed-in user, if anywhere.
 *
 * The rule is `identity-core`'s `gateTarget`, the one the Volto add-on
 * follows, with Aurora's pages and its edit form: a held user is sent to
 * `COMPLETE_PROFILE_PATH`, which says what is missing and links to the form,
 * `@plone/cmsui`'s `/@@edit` and the profile's path.
 * @module lib/gate
 */
import {
  gateTarget as coreGateTarget,
  isHeld,
  toAppPath,
} from '@plone-collective/identity-core';
import type { MyProfile } from '@plone-collective/identity-core';

import { COMPLETE_PROFILE_PATH, PATHS } from './paths';

export { COMPLETE_PROFILE_PATH, isHeld };

/**
 * The key the root loader carries the user's `@my-profile` answer under.
 *
 * Namespaced, since every add-on's root loader data is merged into one
 * object.
 */
export const PROFILE_KEY = 'identityProfile';

/**
 * Aurora's edit form for a profile.
 *
 * @param profileUrl The profile's URL, as the backend answered it.
 * @returns The form's path: `/@@edit` and the profile's path.
 */
export function profileEditPath(profileUrl: string): string {
  return `/@@edit${toAppPath(profileUrl)}`;
}

/**
 * Work out where a user must be sent, if anywhere.
 *
 * @param profile The `@my-profile` answer, or null without one.
 * @param pathname The path the user is on.
 * @returns The path to send them to, or null to let them through.
 */
export function gateTarget(
  profile: MyProfile | null | undefined,
  pathname: string,
): string | null {
  return coreGateTarget(profile, pathname, {
    paths: PATHS,
    editPath: profileEditPath,
  });
}
