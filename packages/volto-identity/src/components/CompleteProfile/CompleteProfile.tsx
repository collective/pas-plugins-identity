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
 * @module components/CompleteProfile/CompleteProfile
 */
import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { defineMessages, useIntl } from 'react-intl';
import { Helmet } from '@plone/volto/helpers/Helmet/Helmet';
import config from '@plone/volto/registry';

import {
  CompleteProfileCard,
  editPath,
  isHeld,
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
          />
        </VoltoIdentityUI>
      )}
    </div>
  );
};

export default CompleteProfile;
