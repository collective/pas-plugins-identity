/**
 * An ordered list of strings, edited as a table.
 *
 * For a `schema.List` or `schema.Tuple` of text, which Volto otherwise renders
 * as a creatable select. That suits tags, and it does not suit a list whose
 * *order* means something and whose entries are each worth a field of their
 * own. A Profile's `emails` is the case: the first verified address stands
 * for the person, and every entry is an `Email`.
 *
 * The entry's field is the one the backend serialized as the list's `items`,
 * so the dialog asks for an address with Volto's email widget, and validates
 * it, because the value type is `Email`. The column header is that field's
 * title. A list the backend declares `uniqueItems` -- every `Tuple` and `Set`
 * is one -- refuses an entry already on it, compared the way the backend
 * compares: trimmed, and for an `Email` without regard to case, since the
 * backend stores every address lowercased.
 *
 * An entry is stored trimmed, and an empty one is not stored at all.
 *
 * The backend asks for it by name:
 * `frontendOptions={"widget": "identity_string_list"}`.
 * @module components/Widgets/OrderedStringListWidget
 */
import React, { useMemo } from 'react';
import { useIntl } from 'react-intl';

import OrderedListTable from '../OrderedListTable/OrderedListTable';
import {
  comparable,
  isEmailType,
  STRING_FIELD as FIELD,
  storedValues,
  stringItemSchema,
  stringListMessages as messages,
} from '@plone-collective/identity-core';
import type { Row } from '@plone-collective/identity-core';

/**
 * The rules, `identity-core`'s, which the Aurora add-on's widget shares.
 */
export { comparable, isEmailType, storedValues, stringItemSchema };

type Props = {
  id: string;
  title: string;
  value?: string[] | null;
  /** The list's value type, as `plone.restapi` serializes it. */
  items?: Record<string, any>;
  /** Whether the backend refuses the same entry twice. */
  uniqueItems?: boolean;
  onChange: (id: string, value: string[]) => void;
  [key: string]: unknown;
};

const OrderedStringListWidget: React.FC<Props> = (props) => {
  const { id, title, value, items, uniqueItems, onChange } = props;
  const intl = useIntl();
  const schema = useMemo(() => stringItemSchema(title, items), [title, items]);
  const entries = value ?? [];

  const email = isEmailType(items);

  const validate = (row: Row, index: number | null) => {
    const candidate = comparable(row[FIELD], email);
    const taken = entries.some(
      (entry, position) =>
        position !== index && comparable(entry, email) === candidate,
    );
    return taken
      ? intl.formatMessage(messages.duplicate, {
          value: String(row[FIELD] ?? '').trim(),
        })
      : undefined;
  };

  return (
    <OrderedListTable
      {...props}
      rows={entries.map((entry) => ({ [FIELD]: entry }))}
      schema={schema}
      columns={[FIELD]}
      onChangeRows={(rows) => onChange(id, storedValues(rows))}
      validate={uniqueItems ? validate : undefined}
    />
  );
};

export default OrderedStringListWidget;
