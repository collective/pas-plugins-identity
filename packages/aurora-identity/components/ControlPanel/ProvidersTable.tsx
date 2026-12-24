/**
 * The configured providers, in the order the login page offers them.
 *
 * Quanta's table, as CMS UI's own lists use it. Each row has a drag handle,
 * and React Aria's drag and drop works from the keyboard as well: focus the
 * handle, press Enter, move with the arrow keys and press Enter again. The
 * new order is handed up whole, as the backend takes it.
 * @module components/ControlPanel/ProvidersTable
 */
import type { ReactNode } from 'react';
import { Button, useDragAndDrop } from 'react-aria-components';
import {
  Cell,
  Column,
  Link,
  Row,
  Table,
  TableBody,
  TableHeader,
} from '@plone/quanta';
import { BinIcon, PencilIcon, ShareIcon, WorldIcon } from '@plone/icons';
import {
  providersPanelMessages as messages,
  reorderedIds,
  useIdentityUI,
} from '@plone-collective/identity-core';
import type {
  ConfiguredProvider,
  DropPosition,
} from '@plone-collective/identity-core';

import { providerEditUrl } from '../../lib/paths';

export interface ProvidersTableProps {
  /** The providers, in the order to show them. */
  providers: ConfiguredProvider[];
  /** Given every provider's id, in the new order, when a row is dropped. */
  onReorder: (providerIds: string[]) => void;
  onTest: (provider: ConfiguredProvider) => void;
  onDelete: (provider: ConfiguredProvider) => void;
  /**
   * Given the provider whose Export action was used. Without it no row
   * offers one: exporting needs a permission of its own.
   */
  onExport?: (provider: ConfiguredProvider) => void;
  /** While a change is on its way, the actions wait for it. */
  isDisabled?: boolean;
}

/**
 * The table.
 *
 * @param props The providers and what to do with them.
 * @returns The table.
 */
export default function ProvidersTable({
  providers,
  onReorder,
  onTest,
  onDelete,
  onExport,
  isDisabled,
}: ProvidersTableProps) {
  const { t } = useIdentityUI();
  const yesNo = (value: boolean) => t(value ? messages.yes : messages.no);
  const labelOf = (provider: ConfiguredProvider) =>
    provider.title || provider.id;

  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (dragged) =>
      [...dragged].map((key) => {
        const provider = providers.find((p) => p.id === key);
        return { 'text/plain': provider ? labelOf(provider) : String(key) };
      }),
    onReorder: (event) => {
      const next = reorderedIds(
        providers.map((provider) => provider.id),
        [...event.keys].map(String),
        String(event.target.key),
        event.target.dropPosition as DropPosition,
      );
      if (next) onReorder(next);
    },
  });

  const actions = (provider: ConfiguredProvider): ReactNode => {
    const title = labelOf(provider);
    const edit = t(messages.rowEdit, { title });
    const test = t(messages.rowTest, { title });
    const exportLabel = t(messages.rowExport, { title });
    const remove = t(messages.rowDelete, { title });
    return (
      <div className="identity-panel__actions">
        {/* A link rather than a button: the edit form is a route, so it can
            be opened in a new tab. */}
        <Link
          href={providerEditUrl(provider.id)}
          aria-label={edit}
          className="identity-panel__action"
        >
          <PencilIcon />
        </Link>
        <Button
          aria-label={test}
          className="identity-panel__action"
          isDisabled={isDisabled}
          onPress={() => onTest(provider)}
        >
          <WorldIcon />
        </Button>
        {onExport ? (
          <Button
            aria-label={exportLabel}
            className="identity-panel__action"
            isDisabled={isDisabled}
            onPress={() => onExport(provider)}
          >
            <ShareIcon />
          </Button>
        ) : null}
        <Button
          aria-label={remove}
          data-action="delete"
          className="identity-panel__action"
          isDisabled={isDisabled}
          onPress={() => onDelete(provider)}
        >
          <BinIcon />
        </Button>
      </div>
    );
  };

  return (
    <Table
      aria-label={t(messages.providers)}
      dragAndDropHooks={dragAndDropHooks}
      className="identity-panel__table"
    >
      <TableHeader dragColumnWidth={40}>
        <Column id="title" isRowHeader>
          {t(messages.columnTitle)}
        </Column>
        <Column id="id">{t(messages.columnId)}</Column>
        <Column id="driver">{t(messages.columnDriver)}</Column>
        <Column id="enabled">{t(messages.columnEnabled)}</Column>
        <Column id="login">{t(messages.columnLogin)}</Column>
        <Column id="actions" width={148} minWidth={148}>
          {t(messages.columnActions)}
        </Column>
      </TableHeader>
      <TableBody>
        {providers.map((provider) => (
          <Row
            key={provider.id}
            id={provider.id}
            textValue={labelOf(provider)}
            data-provider={provider.id}
          >
            <Cell>{labelOf(provider)}</Cell>
            <Cell>
              <code>{provider.id}</code>
            </Cell>
            <Cell>{provider.driver}</Cell>
            <Cell>{yesNo(provider.enabled)}</Cell>
            <Cell>{yesNo(provider.show_in_login)}</Cell>
            <Cell>{actions(provider)}</Cell>
          </Row>
        ))}
      </TableBody>
    </Table>
  );
}
