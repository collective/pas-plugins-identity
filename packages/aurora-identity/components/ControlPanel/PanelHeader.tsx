/**
 * The top of a control panel page, as CMS UI's control panels have it: the
 * way back to Site Setup, the panel's title, and its actions.
 * @module components/ControlPanel/PanelHeader
 */
import type { ReactNode } from 'react';
import { Link } from '@plone/quanta';
import {
  providersPanelMessages,
  useIdentityUI,
} from '@plone-collective/identity-core';

import './ControlPanel.css';

export interface PanelHeaderProps {
  title: string;
  /** The page's actions, beside the title. */
  actions?: ReactNode;
  /** Where the link above the title goes, and what it says. */
  back?: { href: string; label: string };
}

/**
 * The header.
 *
 * @param props The title, the actions and the way back.
 * @returns The header.
 */
export default function PanelHeader({
  title,
  actions,
  back,
}: PanelHeaderProps) {
  const { t } = useIdentityUI();
  const up = back ?? {
    href: '/@@controlpanel',
    label: t(providersPanelMessages.siteSetup),
  };
  return (
    <header className="identity-panel__header">
      <Link href={up.href} className="identity-panel__up">
        {up.label}
      </Link>
      <div className="identity-panel__heading">
        <h1 className="documentFirstHeading">{title}</h1>
        {actions ? (
          <div className="identity-panel__page-actions">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
