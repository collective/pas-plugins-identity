/**
 * The way back to the site on the add-on's account pages.
 *
 * The pages render in `@plone/cmsui`'s layout, which draws its toolbar, with
 * the personal tools and the way out, only for a user who can edit the
 * content. Everybody else sees the page alone. This puts core's `BackLink`
 * there for them, by the layout's own rule, so an editor is not given two.
 * @module components/BackToSite/BackToSite
 */
import { useEffect, useState } from 'react';
import { useLocation, useRouteLoaderData } from 'react-router';
import { shouldShowToolbar } from '@plone/layout/helpers';
import { BackLink, returnUrl } from '@plone-collective/identity-core';
import type { Content } from '@plone/types';

/**
 * Where the link goes: the `came_from` the page was opened with, else the
 * page of this site the browser came from, else the site's front page.
 *
 * @param search The location's query string.
 * @param pathname The page's own path, which is never the way back.
 * @param referrer The page the browser came from, if it says.
 * @param origin This site's origin: a referrer elsewhere is not the way back.
 * @returns A path inside the site.
 */
export function backTarget(
  search: string,
  pathname: string,
  referrer: string,
  origin: string,
): string {
  const requested = returnUrl(search, '/');
  if (requested !== '/') {
    return requested;
  }
  if (referrer) {
    try {
      const from = new URL(referrer);
      if (from.origin === origin && from.pathname !== pathname) {
        return `${from.pathname}${from.search}`;
      }
    } catch {
      // Not a URL: the front page, then.
    }
  }
  return '/';
}

/**
 * Link back to the site, unless the toolbar is there to leave by.
 *
 * @returns The link, or nothing.
 */
export default function BackToSite() {
  const { search, pathname } = useLocation();
  const root = useRouteLoaderData('root') as
    { content?: Content | null } | undefined;
  // The referrer is the browser's, so it is read once the page is there:
  // the server's render and the first one in the browser agree on the rest.
  const [href, setHref] = useState(() => returnUrl(search, '/'));
  useEffect(() => {
    setHref(
      backTarget(search, pathname, document.referrer, window.location.origin),
    );
  }, [search, pathname]);

  if (shouldShowToolbar(root?.content)) {
    return null;
  }
  return <BackLink href={href} />;
}
