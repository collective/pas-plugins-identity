/**
 * The way back to the site from a page that renders without its frame.
 *
 * Plone Aurora renders the account pages in its CMS UI, which shows its
 * toolbar only to a user who can edit. Anybody else sees the page alone,
 * with no header and nothing to leave by. This is that way out, at the top
 * of the page where it is found before anything else. The frontend decides
 * whether it is needed and where it goes.
 * @module components/BackLink/BackLink
 */
import React from 'react';

import { defineMessages } from '#i18n';

import { useIdentityUI } from '../IdentityUI/IdentityUI';

import './BackLink.css';

const messages = defineMessages({
  back: { id: 'Back to the site', defaultMessage: 'Back to the site' },
});

export interface BackLinkProps {
  /** Where it goes: a path inside the site. */
  href: string;
}

/**
 * Link back to the site.
 *
 * @param props The component's props.
 * @returns The link.
 */
export default function BackLink({ href }: BackLinkProps) {
  const { t, Link } = useIdentityUI();
  return (
    <p className="identity-back-link">
      <Link href={href}>
        <span aria-hidden="true">← </span>
        {t(messages.back)}
      </Link>
    </p>
  );
}
