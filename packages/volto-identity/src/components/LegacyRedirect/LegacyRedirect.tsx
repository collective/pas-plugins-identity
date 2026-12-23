/**
 * Sending an alpha release's path to where its page is now.
 *
 * The pages a signed-in user visits moved under `/identity` (#181). Their
 * old paths shipped in alpha releases, so links and bookmarks to them exist;
 * this keeps those working until the first beta, which removes it along with
 * `LEGACY_PATHS`.
 *
 * The query string travels along: `/first-login?return_url=…` and
 * `/login-handoff` links carry the state their page needs.
 * @module components/LegacyRedirect/LegacyRedirect
 */
import React from 'react';
import { Redirect, useLocation } from 'react-router-dom';

import { LEGACY_PATHS } from '../../config/paths';

/**
 * Where an old path's page is now.
 *
 * @param pathname The path visited.
 * @returns The new path, or null for a path that did not move.
 */
export function movedTo(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  return LEGACY_PATHS.find(([from]) => from === path)?.[1] ?? null;
}

const LegacyRedirect: React.FC = () => {
  const location = useLocation();
  const target = movedTo(location.pathname);
  if (!target) {
    return null;
  }
  return (
    <Redirect to={{ pathname: target, search: location.search }} push={false} />
  );
};

export default LegacyRedirect;
