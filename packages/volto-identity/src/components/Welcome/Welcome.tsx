/**
 * The sign-in block for somebody signed in: who they are, and how they got in.
 *
 * What it says comes from `@user-account` about the caller, which a user may
 * read about themselves: their Profile, their addresses and their audit
 * events. The name they sign in with is the one thing that lacks, and
 * `UserProfileLoader` already keeps it in `userProfile` on every page.
 *
 * Which line says what is `identity-core`'s `welcomeCardProps`, which the
 * Aurora add-on's block shares; this asks for the account and hands it on.
 * @module components/Welcome/Welcome
 */
import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { flattenToAppURL } from '@plone/volto/helpers/Url/Url';

import { getUserAccount } from '../../actions';
import {
  SIGN_IN_EVENTS,
  useridFromToken,
  WelcomeCard,
  wantsAccount,
  welcomeCardProps,
} from '@plone-collective/identity-core';
import type { SignInBlockData, UserAccount, UserProfile } from '../../types';
import VoltoIdentityUI from '../IdentityUI/VoltoIdentityUI';

interface WelcomeProps {
  /** The block's settings. */
  data: SignInBlockData;
}

const Welcome: React.FC<WelcomeProps> = ({ data }) => {
  const intl = useIntl();
  const dispatch = useDispatch();
  const token = useSelector((state: any) => state.userSession?.token);
  const user: UserProfile | null = useSelector(
    (state: any) => state.userProfile?.data ?? null,
  );
  const request = useSelector((state: any) => state.userAccount);
  const userid = useridFromToken(token);
  const attempted = useRef<string | null>(null);
  const wanted = wantsAccount(data);

  // The slice holds one account at a time, and the account page fills it
  // with whoever an administrator last looked at. An answer about somebody
  // else is no answer.
  const account: UserAccount | null =
    request?.data?.userid === userid ? request.data : null;

  useEffect(() => {
    if (!userid || !wanted || account) {
      return;
    }
    // Once per userid, however it turns out. A failed request leaves nothing
    // here either, and asking again on every render is a request loop.
    if (attempted.current === userid) {
      return;
    }
    attempted.current = userid;
    dispatch(getUserAccount(userid, SIGN_IN_EVENTS));
  }, [dispatch, userid, wanted, account]);

  const person = user?.id === userid ? user : null;
  const props = welcomeCardProps(
    data,
    {
      userid,
      username: person?.username,
      fullname: person?.fullname,
      account,
    },
    {
      t: (message, values) => intl.formatMessage(message, values),
      locale: intl.locale,
      toPath: flattenToAppURL,
    },
  );

  return (
    <VoltoIdentityUI>
      <WelcomeCard {...props} />
    </VoltoIdentityUI>
  );
};

export default Welcome;
