/**
 * The sign-in block in the editor: the view, told it is being edited.
 *
 * The sidebar is Aurora's own, drawn from the block's `blockSchema`; all
 * this adds is the editor's preview of what a visitor sees.
 * @module blocks/SignIn/Edit
 */
import type { SignInBlockData } from '@plone-collective/identity-core';

import SignInView from './View';

export default function SignInEdit({ data }: { data: SignInBlockData }) {
  return <SignInView data={data} isEditMode />;
}
