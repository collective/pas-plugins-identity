/**
 * One user's account, for a Manager: how they get in, which addresses are
 * theirs, and what they have done lately.
 *
 * The Volto add-on's `UserAccount`, on Aurora's CMS UI, at
 * `@@controlpanel/users/<userid>/account`, rendering `identity-core`'s
 * `UserAccountPanel` from `@user-account/<userid>`. Aurora has no users
 * control panel to list accounts, so this page is reached from a group's
 * members page and from a user's Profile.
 * @module routes/user-account
 */
import { useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { Container } from '@plone/quanta';
import {
  decodeUserid,
  endpoints,
  UserAccountPanel,
} from '@plone-collective/identity-core';
import type { UserAccount } from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import PanelHeader from '../components/ControlPanel/PanelHeader';
import { adminCall, jsonOf } from '../lib/admin';
import { userAccountUrl } from '../lib/paths';

export async function loader({ request, params }: LoaderFunctionArgs) {
  const token = await requireAuthCookie(request);
  const userid = decodeUserid(params.userid ?? '');
  const answer = await adminCall(
    request,
    endpoints.userAccount(userid),
    { token },
    userAccountUrl(userid),
  );
  const account = await jsonOf<UserAccount>(answer);
  return {
    userid,
    account,
    // Refused, missing or unreachable: the panel says it could not be read.
    failed: !account,
  };
}

/**
 * The page.
 *
 * @returns The page.
 */
function Page() {
  const { userid, account, failed } = useLoaderData<typeof loader>();
  // The account carries a name; without it, the userid is what the Manager
  // followed a link for.
  const heading = account?.fullname || userid;
  return (
    <Container width="default" className="identity-panel">
      <PanelHeader title={heading} />
      <UserAccountPanel account={account} loading={false} error={failed} />
    </Container>
  );
}

export default function UserAccountPage() {
  return (
    <AuroraIdentityUI>
      <Page />
    </AuroraIdentityUI>
  );
}
