/**
 * What the sign-in block shows somebody who is signed in.
 *
 * The login card, headed with the welcome message rather than "Log in". The
 * block holds the same card whichever half of it is showing, so signing in
 * changes what the card says and not what it looks like.
 *
 * Presentational: every line arrives ready to print, and a line with nothing
 * to say is left out rather than printed empty.
 * @module components/Welcome/WelcomeCard
 */
import React from 'react';

import { useIdentityUI } from '../IdentityUI/IdentityUI';
import LoginCard from '../Login/LoginCard';
import type { ProfileEmail } from '../../types';
import { welcomeMessages as messages } from './messages';

import './WelcomeCard.css';

export interface WelcomeCardProps {
  /**
   * The welcome message, placeholders already filled in.
   *
   * It heads the card. Empty, the card is headed "Welcome" instead: a card
   * with a blank heading reads as one that failed to load.
   */
  greeting: string;
  /** A link to the user's Profile, as a path inside this site. */
  profile?: { to: string; label: string } | null;
  /** The address standing for the user. */
  email?: ProfileEmail | null;
  /** The title of what they signed in with. */
  provider?: string | null;
  /** When they signed in before this, already formatted. */
  lastLogin?: string | null;
}

const WelcomeCard: React.FC<WelcomeCardProps> = ({
  greeting,
  profile,
  email,
  provider,
  lastLogin,
}) => {
  const { t, Link } = useIdentityUI();
  const summary = Boolean(profile || email || provider || lastLogin);

  return (
    <div className="identity-welcome">
      <LoginCard title={greeting || t(messages.welcome)}>
        {summary ? (
          <dl className="identity-welcome__summary">
            {profile ? (
              <>
                <dt>{t(messages.profile)}</dt>
                <dd>
                  <Link href={profile.to}>{profile.label}</Link>
                </dd>
              </>
            ) : null}
            {email ? (
              <>
                <dt>{t(messages.email)}</dt>
                <dd>
                  {email.address}{' '}
                  <span className="identity-welcome__verified">
                    (
                    {t(
                      email.verified ? messages.verified : messages.unverified,
                    )}
                    )
                  </span>
                </dd>
              </>
            ) : null}
            {provider ? (
              <>
                <dt>{t(messages.provider)}</dt>
                <dd>{provider}</dd>
              </>
            ) : null}
            {lastLogin ? (
              <>
                <dt>{t(messages.lastLogin)}</dt>
                <dd>{lastLogin}</dd>
              </>
            ) : null}
          </dl>
        ) : null}
      </LoginCard>
    </div>
  );
};

export default WelcomeCard;
