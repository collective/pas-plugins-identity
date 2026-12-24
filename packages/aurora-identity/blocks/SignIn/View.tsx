/**
 * The sign-in block: the ways in for a visitor, a welcome for a user.
 *
 * The Volto add-on's block, on `identity-core`'s `LoginForm` and
 * `WelcomeCard`. What it says comes from the root loader (`lib/signIn`),
 * which asks for it only on a page holding the block.
 *
 * Drawn in the browser only, as Volto's is. What it says to somebody signed
 * in is theirs, and the date it prints is in the reader's time zone, which
 * the server does not know.
 * @module blocks/SignIn/View
 */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useFetcher, useLocation, useRouteLoaderData } from 'react-router';
import {
  LoginCard,
  loginCardDescription,
  loginCardMessages,
  LoginForm,
  returnUrl,
  useIdentityUI,
  WelcomeCard,
  welcomeCardProps,
} from '@plone-collective/identity-core';
import type { SignInBlockData } from '@plone-collective/identity-core';

import AuroraIdentityUI from '../../components/IdentityUI/AuroraIdentityUI';
import { startPath } from '../../lib/paths';
import { SIGN_IN_KEY } from '../../lib/signIn';
import type { SignInData } from '../../lib/signIn';

/** The add-on's login page, whose action signs the visitor in. */
const LOGIN_ACTION = '/login';

/** What the login action answers a form with, when it does not redirect. */
interface ActionResult {
  sent?: boolean;
  error?: number;
}

/** What pressing anything does in a preview: nothing. */
const INERT = {
  onSelectProvider: () => {},
  onSendMagicLink: () => {},
  onPasswordLogin: () => {},
};

/**
 * The ways in, in the card `/login` shows them in.
 *
 * Never straight to a sole provider. Somebody on `/login` asked to sign in;
 * somebody on a page with this block came for the page.
 *
 * @param props The ways in, and whether this is an editor's preview.
 * @returns The card.
 */
function SignInOptions({
  signIn,
  preview,
}: {
  signIn: SignInData | undefined;
  preview: boolean;
}) {
  const { t } = useIdentityUI();
  const location = useLocation();
  const magicLink = useFetcher<ActionResult>();
  const password = useFetcher<ActionResult>();
  const [starting, setStarting] = useState(false);
  const cameFrom = returnUrl(location.search, location.pathname);
  const handlers = {
    onSelectProvider: (provider: { id: string }) => {
      setStarting(true);
      // A whole-page navigation: the start route answers with a redirect to
      // the provider, off this site.
      window.location.assign(startPath(provider.id, cameFrom));
    },
    onSendMagicLink: (email: string) =>
      magicLink.submit(
        { intent: 'magic-link', email },
        { method: 'post', action: LOGIN_ACTION },
      ),
    onPasswordLogin: (login: string, secret: string) =>
      password.submit(
        {
          intent: 'password',
          login,
          password: secret,
          came_from: location.pathname,
        },
        { method: 'post', action: LOGIN_ACTION },
      ),
  };

  return (
    <LoginCard
      title={t(loginCardMessages.title)}
      description={loginCardDescription(
        Boolean(signIn),
        Boolean(signIn?.providers.length),
        t,
      )}
    >
      <LoginForm
        providers={signIn?.providers ?? []}
        loading={!signIn}
        starting={starting}
        magicLinkSent={Boolean(magicLink.data?.sent)}
        magicLinkLoading={magicLink.state !== 'idle'}
        magicLinkError={magicLink.data?.error}
        passwordLoading={password.state !== 'idle'}
        passwordError={password.data?.error}
        showPloneLogin={signIn?.showPloneLogin ?? false}
        redirectToSoleProvider={false}
        {...handlers}
        {...(preview ? INERT : {})}
      />
    </LoginCard>
  );
}

/**
 * The welcome, from what the root loader asked `@user-account`.
 *
 * @param props The block's settings and who is signed in.
 * @returns The card.
 */
function Welcome({
  data,
  user,
}: {
  data: SignInBlockData;
  user: NonNullable<SignInData['user']>;
}) {
  const { t, locale, toPath } = useIdentityUI();
  return (
    <WelcomeCard {...welcomeCardProps(data, user, { t, locale, toPath })} />
  );
}

export interface SignInViewProps {
  /** The block's settings. */
  data: SignInBlockData;
  className?: string;
  /** Set by the block's edit component, which renders this. */
  isEditMode?: boolean;
}

export default function SignInView({
  data,
  className,
  isEditMode,
}: SignInViewProps) {
  const root = useRouteLoaderData('root') as
    | ({ isAuthenticated?: boolean } & { [SIGN_IN_KEY]?: SignInData })
    | undefined;
  const [client, setClient] = useState(false);
  useEffect(() => setClient(true), []);
  const signIn = root?.[SIGN_IN_KEY];
  // The editor is always signed in, so without this an editor could never
  // see the half of the block most visitors get.
  const preview = Boolean(isEditMode && data.previewAnonymous);
  // Signed in with no answer yet: a block just added in the editor, on a page
  // the root loader read before it held one. The welcome greets by userid.
  const user = root?.isAuthenticated
    ? (signIn?.user ?? { userid: '', account: null })
    : null;

  let body: ReactNode = null;
  if (client) {
    body =
      user && !preview ? (
        <Welcome data={data} user={user} />
      ) : (
        <SignInOptions signIn={signIn} preview={preview} />
      );
  }

  return (
    <div
      className={['block', 'identity-sign-in', className]
        .filter(Boolean)
        .join(' ')}
    >
      <AuroraIdentityUI>{body}</AuroraIdentityUI>
    </div>
  );
}
