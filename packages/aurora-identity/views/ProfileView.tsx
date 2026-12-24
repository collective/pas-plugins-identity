/**
 * What a user's Profile looks like when somebody opens it.
 *
 * The Volto add-on's view, on `identity-core`'s `ProfileHeader`: the
 * person's picture, their name, and what they say about themselves, read
 * from the content the root loader holds.
 *
 * Aurora has no users control panel to reach a person's account from, so
 * somebody who may manage the site is offered it here, as the members page
 * offers it for each member (decision D6 of #181). The backend refuses the
 * account page to anybody else, whoever follows the link.
 * @module views/ProfileView
 */
import { useRouteLoaderData } from 'react-router';
import config from '@plone/registry';
import {
  manageMembersMessages,
  ProfileHeader,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type { ProfileHeading } from '@plone-collective/identity-core';

import AuroraIdentityUI from '../components/IdentityUI/AuroraIdentityUI';
import { userAccountUrl } from '../lib/paths';

import './views.css';

/** The root loader's data, as far as this view reads it. */
interface RootData {
  content: ProfileHeading & {
    '@components'?: { actions?: { user?: { id: string }[] } };
  };
}

/**
 * Whether the reader may manage the site: the `plone_setup` action Aurora's
 * own toolbar reads for the same question.
 *
 * @param content The content, with its actions.
 * @returns Whether to offer the account page.
 */
export function mayManage(content: RootData['content']): boolean {
  return Boolean(
    content['@components']?.actions?.user?.some(
      (action) => action.id === 'plone_setup',
    ),
  );
}

function Body({ content }: RootData) {
  const { t, Link } = useIdentityUI();
  return (
    <ProfileHeader content={content}>
      {mayManage(content) && content.id ? (
        <p className="identity-profile-view__account">
          <Link href={userAccountUrl(content.id)}>
            {t(manageMembersMessages.account)}
          </Link>
        </p>
      ) : null}
    </ProfileHeader>
  );
}

export default function ProfileView() {
  const root = useRouteLoaderData('root') as RootData | undefined;
  // The site's own, as Aurora's default view renders its content in.
  const Container = config.getComponent('Container').component!;
  if (!root) return null;
  return (
    <Container width="default" className="identity-profile-view">
      <AuroraIdentityUI>
        <Body content={root.content} />
      </AuroraIdentityUI>
    </Container>
  );
}
