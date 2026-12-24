/**
 * What each frontend's add-on registers outside its routes.
 *
 * The pages both frontends have are listed in `helpers/pages`. These are the
 * rest: the blocks an editor can add, the content types that get a view of
 * their own, and the widgets a backend field may ask for by name. Both
 * add-ons register them from these lists, and both test that every entry is
 * registered, so a feature added to one frontend and not the other fails a
 * test instead of going unnoticed.
 * @module constants/registrations
 */

/** The sign-in block's id: the ways in for a visitor, a welcome for a user. */
export const SIGN_IN_BLOCK = 'identitySignIn';

/** Portal type of a user's Profile. */
export const PROFILE_TYPE = 'UserProfile';

/** Portal type of a group. */
export const GROUP_TYPE = 'UserGroup';

/** The blocks both add-ons offer. */
export const IDENTITY_BLOCKS = [SIGN_IN_BLOCK] as const;

/** The content types both add-ons give a view of their own. */
export const IDENTITY_CONTENT_TYPES = [PROFILE_TYPE, GROUP_TYPE] as const;

/**
 * The widget names both add-ons register.
 *
 * Only names this package owns: a field of another add-on keeps that
 * add-on's widget.
 */
export const IDENTITY_WIDGETS = [
  'provider_icon',
  'identity_string_list',
  'identity_object_list',
] as const;
