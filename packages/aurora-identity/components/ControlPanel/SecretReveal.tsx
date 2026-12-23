/**
 * The one moment a client secret exists.
 *
 * The server stores a hash and cannot read the secret back, so this is shown
 * once, at registration or rotation, and never again. It does not close
 * itself: dismissing it is the one action in these panels that loses
 * something for good, so it waits to be told the secret is saved.
 * @module components/ControlPanel/SecretReveal
 */
import { useId, useState } from 'react';
import {
  secretRevealMessages as messages,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type { OAuthClient } from '@plone-collective/identity-core';

import { richText } from './richText';

export interface SecretRevealProps {
  /** The client, as the answer that minted its secret carries it. */
  client: OAuthClient;
  onDismiss: () => void;
}

/**
 * The secret, with a way to copy it.
 *
 * @param props The client and what to do once it is saved.
 * @returns The panel.
 */
export default function SecretReveal({ client, onDismiss }: SecretRevealProps) {
  const { t } = useIdentityUI();
  const heading = useId();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(client.secret ?? '');
      setCopied(true);
    } catch {
      // The secret is on screen and selectable, which is the fallback.
      setCopied(false);
    }
  };

  return (
    <section
      className="identity-secret"
      role="alertdialog"
      aria-labelledby={heading}
    >
      <h2 id={heading}>
        {richText(
          t,
          messages.heading,
          {},
          'clientId',
          <code>{client.client_id}</code>,
        )}
      </h2>
      {/* The server's own notice when it sent one: it knows whether it
          minted or rotated, and this does not. */}
      <p className="identity-secret__notice">
        {client.notice ?? t(messages.notice)}
      </p>
      <div className="identity-secret__value">
        {/* Read-only rather than plain text, so it can be selected and copied
            from the keyboard. */}
        <input
          type="text"
          readOnly
          value={client.secret ?? ''}
          aria-label={t(messages.secretFor, { clientId: client.client_id })}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="identity-button" onClick={copy}>
          {t(copied ? messages.copied : messages.copy)}
        </button>
      </div>
      <button
        type="button"
        className="identity-button identity-secret__dismiss"
        onClick={onDismiss}
      >
        {t(messages.dismiss)}
      </button>
    </section>
  );
}
