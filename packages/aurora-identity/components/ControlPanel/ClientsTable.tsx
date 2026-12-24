/**
 * The registered OAuth clients.
 *
 * Quanta's table, with each client's edit link and its two actions: rotate
 * its secret, which a public client has none of, and unregister it.
 * @module components/ControlPanel/ClientsTable
 */
import { Button } from 'react-aria-components';
import {
  Cell,
  Column,
  Link,
  Row,
  Table,
  TableBody,
  TableHeader,
} from '@plone/quanta';
import { BinIcon, PencilIcon, RedoIcon } from '@plone/icons';
import {
  clientsPanelMessages as messages,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type { OAuthClient } from '@plone-collective/identity-core';

/** What an empty list cell shows. */
const NOTHING = '—';

export interface ClientsTableProps {
  clients: OAuthClient[];
  /** The link to a client's edit form. */
  editHref: (clientId: string) => string;
  onRotateSecret: (clientId: string) => void;
  onDelete: (client: OAuthClient) => void;
  /** While a change is on its way, the actions wait for it. */
  isDisabled?: boolean;
}

/**
 * The table.
 *
 * @param props The clients and what to do with them.
 * @returns The table.
 */
export default function ClientsTable({
  clients,
  editHref,
  onRotateSecret,
  onDelete,
  isDisabled,
}: ClientsTableProps) {
  const { t } = useIdentityUI();

  return (
    <Table
      aria-label={t(messages.registered)}
      className="identity-panel__table"
    >
      <TableHeader>
        <Column id="title" isRowHeader>
          {t(messages.columnTitle)}
        </Column>
        <Column id="client_id">{t(messages.columnId)}</Column>
        <Column id="type">{t(messages.type)}</Column>
        <Column id="grants">{t(messages.grants)}</Column>
        <Column id="scope">{t(messages.scope)}</Column>
        <Column id="groups">{t(messages.columnGroups)}</Column>
        <Column id="enabled">{t(messages.columnEnabled)}</Column>
        <Column id="actions" width={116} minWidth={116}>
          {t(messages.columnActions)}
        </Column>
      </TableHeader>
      <TableBody>
        {clients.map((client) => (
          <Row
            key={client.client_id}
            id={client.client_id}
            textValue={client.title || client.client_id}
            data-client={client.client_id}
          >
            <Cell>
              {client.title || client.client_id}
              {client.enabled ? null : (
                <span className="identity-panel__disabled identity-note">
                  {t(messages.disabledNotice)}
                </span>
              )}
            </Cell>
            <Cell>
              <code>{client.client_id}</code>
            </Cell>
            <Cell>
              {t(client.public ? messages.publicClient : messages.confidential)}
            </Cell>
            <Cell>{client.grant_types.join(', ') || NOTHING}</Cell>
            <Cell>{client.scope.join(', ') || NOTHING}</Cell>
            <Cell>
              {/* Empty is not "nobody": it is the default, open to every
                  account, and the column says so in words. */}
              {client.allowed_groups?.length
                ? client.allowed_groups.join(', ')
                : t(messages.everybody)}
            </Cell>
            <Cell>{t(client.enabled ? messages.yes : messages.no)}</Cell>
            <Cell>
              <div className="identity-panel__actions">
                <Link
                  href={editHref(client.client_id)}
                  aria-label={t(messages.edit)}
                  className="identity-panel__action"
                >
                  <PencilIcon />
                </Link>
                {/* A public client has no secret to rotate: PKCE stands in
                    for one. */}
                {client.public ? null : (
                  <Button
                    aria-label={t(messages.rotateSecret)}
                    className="identity-panel__action"
                    isDisabled={isDisabled}
                    onPress={() => onRotateSecret(client.client_id)}
                  >
                    <RedoIcon />
                  </Button>
                )}
                <Button
                  aria-label={t(messages.unregister)}
                  data-action="delete"
                  className="identity-panel__action"
                  isDisabled={isDisabled}
                  onPress={() => onDelete(client)}
                >
                  <BinIcon />
                </Button>
              </div>
            </Cell>
          </Row>
        ))}
      </TableBody>
    </Table>
  );
}
