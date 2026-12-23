/**
 * What a user's Profile looks like when somebody opens it.
 *
 * A Profile is content, so without a view of its own it rendered through
 * Volto's default: a title, and a body that is empty because a Profile has no
 * rich text. What a person visiting one wants is the three things that say who
 * this is -- their name, what they say about themselves, and their picture.
 * `identity-core`'s `ProfileHeader` draws them, as it does in the Aurora
 * add-on's view; this puts it in Volto's page.
 *
 * ## Slots
 *
 * `aboveContent` and `belowContent` wrap this view already, because Volto's
 * own `View` renders both around whatever it resolves. `belowTitle` is
 * rendered here, under the heading, by `BelowTitleSlot` -- nothing outside a
 * view can place anything inside it.
 * @module components/Views/ProfileView
 */
import React from 'react';
import { useIntl } from 'react-intl';

import { Container } from 'semantic-ui-react';

import { Helmet } from '@plone/volto/helpers/Helmet/Helmet';
import {
  pictureUrl,
  ProfileHeader,
  profileName,
} from '@plone-collective/identity-core';

import BelowTitleSlot from './BelowTitleSlot';
import VoltoIdentityUI from '../IdentityUI/VoltoIdentityUI';
import type { ProfileUserContent } from '../../types';

/** The picture's URL, as `identity-core` picks it. */
export { pictureUrl };

interface ProfileViewProps {
  content: ProfileUserContent;
}

const ProfileView: React.FC<ProfileViewProps> = ({ content }) => {
  const intl = useIntl();
  const name = profileName(content, (message, values) =>
    intl.formatMessage(message, values),
  );

  return (
    <Container className="view-wrapper identity-profile-view">
      <Helmet title={name} />
      <VoltoIdentityUI>
        <ProfileHeader content={content}>
          <BelowTitleSlot content={content} />
        </ProfileHeader>
      </VoltoIdentityUI>
    </Container>
  );
};

export default ProfileView;
