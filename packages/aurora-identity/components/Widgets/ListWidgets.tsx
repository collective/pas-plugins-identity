/**
 * The `identity_object_list` and `identity_string_list` widgets.
 *
 * Both are tables a list is edited in, an entry to a row, each row opened in
 * a dialog and dragged into order. CMS UI's `object_list` widget already is
 * that table in its `table` layout, so both are that widget, told so. The
 * Volto add-on draws the same table with a component of its own, because
 * Volto's `object_list` is an accordion.
 *
 * - `identity_object_list` takes the props Volto's does -- `schemaName`,
 *   `schema` and `columns` -- which CMS UI's widget reads by the same names.
 * - `identity_string_list` keeps a list of strings, so each string becomes a
 *   one-field row (`identity-core`'s `stringItemSchema`) and back. A list
 *   the backend declares `uniqueItems` refuses an entry already on it,
 *   compared as the Volto add-on's widget compares; the change is not made,
 *   and the field says why.
 * @module components/Widgets/ListWidgets
 */
import { useMemo, useState } from 'react';
import { ObjectListWidget } from '@plone/cmsui/components/ObjectListWidget/ObjectListWidget';
import type { ObjectListWidgetProps } from '@plone/cmsui/components/ObjectListWidget/ObjectListWidget';
import type { FormWidgetProps } from '@plone/types';
import {
  firstDuplicate,
  isEmailType,
  STRING_FIELD,
  storedValues,
  stringItemSchema,
  stringListMessages,
  useIdentityUI,
  withRowIds,
} from '@plone-collective/identity-core';
import type { Row } from '@plone-collective/identity-core';

import AuroraIdentityUI from '../IdentityUI/AuroraIdentityUI';

/**
 * A list of objects an item schema describes, edited as a table.
 *
 * @param props The widget contract, and the item schema's source.
 * @returns The widget.
 */
export function IdentityObjectListWidget(props: ObjectListWidgetProps) {
  return <ObjectListWidget {...props} layout="table" />;
}

/** What the string list's field carries, besides the widget contract. */
type StringListProps = FormWidgetProps<string[] | null> & {
  schema?: {
    title?: string;
    items?: Record<string, unknown>;
    uniqueItems?: boolean;
  };
};

/**
 * The string list's body, inside the add-on's translations.
 *
 * @param props The widget contract.
 * @returns The table.
 */
function StringList(props: StringListProps) {
  const {
    value,
    onChange,
    label,
    schema: field,
    errorMessage,
    invalid,
  } = props;
  const { t } = useIdentityUI();
  const items = field?.items;
  const email = isEmailType(items);
  const [refused, setRefused] = useState<string | null>(null);
  const itemSchema = useMemo(
    () => stringItemSchema(String(label ?? field?.title ?? ''), items),
    [label, field?.title, items],
  );
  // The table keys and reorders rows by their `@id`, which a string lacks:
  // each gets one for as long as the list is on screen.
  const rows = useMemo(
    () => withRowIds((value ?? []).map((entry) => ({ [STRING_FIELD]: entry }))),
    [value],
  );

  const change = (next: Row[] | null) => {
    const entries = storedValues(next ?? []);
    const repeated = field?.uniqueItems ? firstDuplicate(entries, email) : null;
    if (repeated !== null) {
      setRefused(t(stringListMessages.duplicate, { value: repeated }));
      return;
    }
    setRefused(null);
    onChange(entries);
  };

  return (
    <ObjectListWidget
      {...(props as unknown as ObjectListWidgetProps)}
      value={rows as ObjectListWidgetProps['value']}
      onChange={change as ObjectListWidgetProps['onChange']}
      schema={itemSchema as ObjectListWidgetProps['schema']}
      columns={[STRING_FIELD]}
      layout="table"
      invalid={Boolean(refused) || invalid}
      errorMessage={refused ?? errorMessage}
    />
  );
}

/**
 * An ordered list of strings, edited as a table.
 *
 * @param props The widget contract.
 * @returns The widget.
 */
export function IdentityStringListWidget(props: StringListProps) {
  return (
    <AuroraIdentityUI>
      <StringList {...props} />
    </AuroraIdentityUI>
  );
}
