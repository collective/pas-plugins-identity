/**
 * The sign-in block, as Aurora's block registry takes it.
 * @module blocks/SignIn
 */
import type { BlockConfigBase } from '@plone/types';
import { UserIcon } from '@plone/icons';
import { SIGN_IN_BLOCK } from '@plone-collective/identity-core';

import SignInEdit from './Edit';
import SignInView from './View';
import { SignInSchema } from './schema';

const SignInBlockInfo = {
  id: SIGN_IN_BLOCK,
  title: 'Sign-in',
  icon: UserIcon,
  category: 'common',
  view: SignInView,
  edit: SignInEdit,
  blockSchema: SignInSchema,
  // Offered by no block chooser until a project says so, as in Volto. A page
  // greeting its reader by name is a decision about that site, not a default
  // for every site that installs sign-in.
  restricted: true,
  mostUsed: false,
} as unknown as BlockConfigBase;

export default SignInBlockInfo;
