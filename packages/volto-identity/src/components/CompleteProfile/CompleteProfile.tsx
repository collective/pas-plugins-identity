/**
 * Why a signed-in user is held, and the way to their profile's form.
 *
 * Where `ProfileGate` and the first-login route send a user whose profile is
 * missing required fields. The card is `identity-core`'s
 * `CompleteProfileCard`, the one the Aurora add-on shows at its own
 * `completeProfile` page: it names the fields by the labels the form gives
 * them and links to the form.
 *
 * Saving the form lands on the profile's view, where `ProfileGate` sees the
 * profile released and returns the user to where they were going.
 *
 * Unlike the login page, it renders Volto's toolbar: the user is signed in,
 * and held here on every route, so the toolbar's personal tools are the only
 * way they have to log out instead.
 * @module components/CompleteProfile/CompleteProfile
 */
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { defineMessages, useIntl } from 'react-intl';
import { Helmet } from '@plone/volto/helpers/Helmet/Helmet';
import config from '@plone/volto/registry';
import Toolbar from '@plone/volto/components/manage/Toolbar/Toolbar';
import { useClient } from '@plone/volto/hooks/client/useClient';

import {
  CompleteProfileCard,
  editPath,
  isHeld,
  LOGOUT_PATH,
} from '@plone-collective/identity-core';
import { getMyProfile } from '../../actions';
import VoltoIdentityUI from '../IdentityUI/VoltoIdentityUI';

const messages = defineMessages({
  title: {
    id: 'Complete your profile',
    defaultMessage: 'Complete your profile',
  },
});

interface CompleteProfileProps {
  /**
   * Backend base URL, stripped from the profile URL the backend reports.
   * Defaults to Volto's `apiPath`, for the reason `ProfileGate` gives.
   */
  apiPath?: string;
}

const CompleteProfile: React.FC<CompleteProfileProps> = ({
  apiPath = config.settings.apiPath ?? '',
}) => {
  const intl = useIntl();
  const dispatch = useDispatch();
  const asked = useRef(false);
  const { pathname } = useLocation();
  const isClient = useClient();

  const token = useSelector((state: any) => state.userSession?.token);
  const profile = useSelector((state: any) => state.myProfile);

  useEffect(() => {
    // Asked only when nobody has, for the reason `ConfirmEmail` gives.
    if (!token || asked.current || profile?.loaded || profile?.loading) {
      return;
    }
    asked.current = true;
    dispatch(getMyProfile());
  }, [dispatch, token, profile?.loaded, profile?.loading]);

  const me = profile?.data;
  const titles: Record<string, string> = me?.missing_titles ?? {};
  // Until the answer is in, the card would say the profile is complete.
  const waiting = Boolean(token) && !profile?.loaded && !profile?.error;

  return (
    // The page the confirmation and the login page are: the same flow.
    <div id="page-login">
      <Helmet title={intl.formatMessage(messages.title)} />
      {!waiting && (
        <VoltoIdentityUI>
          <CompleteProfileCard
            held={isHeld(me)}
            missing={(me?.missing ?? []).map(
              (name: string) => titles[name] ?? name,
            )}
            editHref={me?.profile ? editPath(me.profile, apiPath) : null}
            // The gate keeps a held user here on every route, and the
            // toolbar draws no personal tools on a page that hides its view
            // buttons, so the card is the way to sign out.
            logoutHref={LOGOUT_PATH}
          />
        </VoltoIdentityUI>
      )}
      {isClient &&
        token &&
        createPortal(
          <Toolbar
            pathname={pathname}
            hideDefaultViewButtons
            inner={<span />}
          />,
          document.getElementById('toolbar') as HTMLElement,
        )}
    </div>
  );
};

export default CompleteProfile;
