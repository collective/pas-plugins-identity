/**
 * What heads a user's Profile when somebody opens it: their picture beside
 * their name, then what they say about themselves.
 *
 * Deliberately not the address. The `email` field carries a read permission
 * of its own (`...content.viewpii`), so it is absent from the serialization
 * for most callers anyway -- but a view that rendered it when it happened to
 * be there would publish an address on a page whose URL is guessable from a
 * userid. The account's own owner sees their addresses on their sign-in
 * methods page, where verifying one is also possible.
 *
 * Each frontend's Profile view renders this inside its own page frame, and
 * passes what goes under the heading -- Volto's `belowTitle` slot -- as
 * children.
 * @module components/ProfileView/ProfileHeader
 */
import React from 'react';
import type { ReactNode } from 'react';

import { useIdentityUI } from '../IdentityUI/IdentityUI';
import { profileViewMessages as messages } from './messages';
import type { Translate } from '#i18n';

import './ProfileHeader.css';

/** A Profile's `image` field, as `plone.restapi` serializes it. */
export interface ProfilePicture {
  download?: string;
  scales?: Record<string, { download?: string }>;
}

/** The fields of a Profile this header reads. */
export interface ProfileHeading {
  id?: string;
  login?: string;
  fullname?: string;
  description?: string;
  image?: ProfilePicture | null;
}

/**
 * Return the best available URL for a Profile's picture.
 *
 * A scale rather than the original when there is one: an uploaded portrait
 * is whatever the camera produced, and a page that renders it at full size
 * downloads several megabytes to draw a thumbnail.
 *
 * @param image The serialized image field.
 * @returns The URL, or null when the Profile has no picture.
 */
export function pictureUrl(
  image: ProfilePicture | null | undefined,
): string | null {
  if (!image) {
    return null;
  }
  return (
    image.scales?.preview?.download ??
    image.scales?.mini?.download ??
    image.download ??
    null
  );
}

/**
 * Name the person a Profile is about.
 *
 * The same order the backend's own `Title()` uses: full name, then login,
 * then the userid, which is the object's id. Not `content.title` -- that is
 * computed rather than stored, so `plone.restapi` never serializes it.
 *
 * @param content The Profile.
 * @param t The frontend's translate function, for a Profile with no name.
 * @returns The name.
 */
export function profileName(content: ProfileHeading, t: Translate): string {
  return content.fullname || content.login || content.id || t(messages.noName);
}

export interface ProfileHeaderProps {
  content: ProfileHeading;
  /** What goes under the heading, before the description. */
  children?: ReactNode;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({ content, children }) => {
  const { t } = useIdentityUI();
  const name = profileName(content, t);
  const picture = pictureUrl(content.image);
  return (
    <>
      <div className="identity-profile-view__header">
        {picture ? (
          <img
            className="identity-profile-view__picture"
            src={picture}
            // The name, not "portrait of": a screen reader announcing the
            // word twice on a page whose heading is already the name adds
            // nothing.
            alt={name}
          />
        ) : null}
        <h1 className="documentFirstHeading">{name}</h1>
      </div>
      {children}
      {content.description ? (
        <p className="documentDescription">{content.description}</p>
      ) : null}
    </>
  );
};

export default ProfileHeader;
