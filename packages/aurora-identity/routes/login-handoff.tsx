/**
 * The page that asks whether to hand the session token to a local
 * application, and does it.
 *
 * Every way in ends here while a handoff is pending (`lib/handoff`): a
 * provider's callback, a magic link, the password form, and a visitor who
 * arrived already signed in. `identity-core`'s `HandoffPanel` asks, the one
 * the Volto add-on shows.
 *
 * The loader reads the request from the cookie and the token from Aurora's
 * session, so the page is served with both: Allow is a form the browser
 * posts to the loopback address, which needs the token in it. Allow clears
 * the pending request while the browser is posting, and nothing here
 * navigates after it: a page that went away would cancel the submission
 * (collective/volto-authomatic#52).
 * @module routes/login-handoff
 */
import { redirect, useLoaderData, useNavigate } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { getAuthFromRequest } from '@plone/react-router';
import { Container } from '@plone/quanta';
import {
  clearHandoff,
  HandoffPanel,
  handoffCookie,
  nameFromToken,
  restartUrl,
} from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import { pendingHandoffOf } from '../lib/handoff';
import { LOGIN_PATH } from '../lib/paths';

export async function loader({ request }: LoaderFunctionArgs) {
  const pending = pendingHandoffOf(request);
  if (!pending) {
    // Nothing asked, or what was asked is not a loopback address any more.
    throw redirect('/', { headers: { 'Set-Cookie': handoffCookie() } });
  }
  const token = await getAuthFromRequest(request);
  if (!token) {
    // Signed out on the way here: sign in again, and come back.
    throw redirect(restartUrl(pending, LOGIN_PATH));
  }
  return {
    request: pending,
    token,
    user: nameFromToken(token),
    // The address the browser is on, which the person recognises; Aurora is
    // reached at it, as the backend's virtual host URL is built from it.
    site: new URL(request.url).host,
  };
}

export default function LoginHandoff() {
  const { request, token, user, site } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  return (
    <AuroraIdentityUI>
      <Container width="default" className="identity-handoff-page">
        <HandoffPanel
          request={request}
          token={token}
          user={user}
          site={site}
          onAllow={clearHandoff}
          onDeny={() => {
            clearHandoff();
            navigate('/');
          }}
        />
      </Container>
    </AuroraIdentityUI>
  );
}
