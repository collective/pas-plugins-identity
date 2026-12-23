/**
 * Where a sign-in may land, to be sent on by the state of the profile.
 *
 * `identity-core`'s `afterLogin` decides, as at the Volto add-on's own
 * first-login page: a user whose profile is incomplete goes to the page that
 * names what is missing, or to the address confirmation, and everybody else
 * on to `return_url`. A site sends its sign-ins here by naming this page in
 * their `came_from`.
 *
 * The loader asks for the profile on the server; the page decides in the
 * browser, because the destination it parks for a held user lives in the
 * browser's `sessionStorage`, where the profile gate looks for it once the
 * profile is complete.
 * @module routes/first-login
 */
import { useEffect, useRef } from 'react';
import { useLoaderData, useLocation, useNavigate } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireAuthCookie } from '@plone/react-router';
import { Container } from '@plone/quanta';
import {
  afterLogin,
  CallbackCard,
  CHOOSE_LOGIN_PATH,
  endpoints,
  goTo,
  returnUrl,
} from '@plone-collective/identity-core';
import type { MyProfile } from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import { callBackend } from '../lib/api';
import { PATHS } from '../lib/paths';

export async function loader({ request }: LoaderFunctionArgs) {
  const token = await requireAuthCookie(request);
  try {
    const answer = await callBackend(request, endpoints.myProfile(), {
      token,
    });
    return {
      profile: answer.ok ? ((await answer.json()) as MyProfile) : null,
    };
  } catch {
    // Not a reason to strand anybody on this page: they are signed in either
    // way, and the worst case of carrying on is a profile filled in later.
    return { profile: null };
  }
}

export default function FirstLogin() {
  const { profile } = useLoaderData<typeof loader>();
  const { search } = useLocation();
  const navigate = useNavigate();
  const navigated = useRef(false);

  useEffect(() => {
    if (navigated.current) {
      return;
    }
    navigated.current = true;
    const target = afterLogin(profile, returnUrl(search, '/'), PATHS);
    goTo(target, (path) => navigate(path, { replace: true }));
  }, [profile, search, navigate]);

  return (
    <AuroraIdentityUI>
      <Container width="default" className="identity-first-login-page">
        <CallbackCard retryHref={CHOOSE_LOGIN_PATH} />
      </Container>
    </AuroraIdentityUI>
  );
}
