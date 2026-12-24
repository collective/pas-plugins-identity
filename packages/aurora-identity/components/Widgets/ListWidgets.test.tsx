import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';

import {
  IdentityObjectListWidget,
  IdentityStringListWidget,
} from './ListWidgets';

/** One row of the table, as the widget hands it over. */
type Row = Record<string, unknown>;

/** What the tests read of CMS UI's widget's props. */
interface Received {
  layout?: string;
  schemaName?: string;
  columns?: string[];
  value: Row[];
  schema: { properties: Record<string, { title?: string }> };
  onChange: (rows: Row[]) => void;
  errorMessage?: string;
  invalid?: boolean;
}

/** The props CMS UI's widget was last rendered with. */
let received = {} as Received;

// CMS UI's own widget is tested where it lives; these check what the two
// widgets hand it, and what they make of what it hands back.
vi.mock('@plone/cmsui/components/ObjectListWidget/ObjectListWidget', () => ({
  ObjectListWidget: (props: Received) => {
    received = props;
    return props.errorMessage ? <p role="alert">{props.errorMessage}</p> : null;
  },
}));

const EMAIL_FIELD = {
  title: 'Email addresses',
  items: { title: 'Email address', widget: 'email', factory: 'Email' },
  uniqueItems: true,
};

/**
 * Render the string list as the form registry does.
 *
 * @param value The stored list.
 * @returns The change handler.
 */
function renderStrings(value: string[] | null) {
  const onChange = vi.fn();
  render(
    <IdentityStringListWidget
      name="emails"
      label="Email addresses"
      value={value}
      onChange={onChange}
      onBlur={() => {}}
      schema={EMAIL_FIELD}
    />,
  );
  return onChange;
}

beforeEach(() => {
  received = {} as Received;
});

describe('identity_object_list', () => {
  it("is CMS UI's object list, as a table, with the props it was given", () => {
    render(
      <IdentityObjectListWidget
        name="links"
        value={[]}
        onChange={() => {}}
        onBlur={() => {}}
        schemaName="testLinks"
        columns={['title']}
      />,
    );

    expect(received.layout).toBe('table');
    expect(received.schemaName).toBe('testLinks');
    expect(received.columns).toEqual(['title']);
  });
});

describe('identity_string_list', () => {
  it('shows each string as a one-field row, under the value type', () => {
    renderStrings(['alice@example.com', 'a@example.org']);

    expect(received.layout).toBe('table');
    expect(received.columns).toEqual(['value']);
    expect(received.value.map((row) => row.value)).toEqual([
      'alice@example.com',
      'a@example.org',
    ]);
    expect(received.value.every((row) => row['@id'])).toBe(true);
    expect(received.schema.properties.value.title).toBe('Email address');
  });

  it('stores the strings, trimmed, without empty rows', () => {
    const onChange = renderStrings([]);

    act(() =>
      received.onChange([
        { '@id': '1', value: ' alice@example.com ' },
        { '@id': '2', value: '' },
      ]),
    );

    expect(onChange).toHaveBeenCalledWith(['alice@example.com']);
  });

  it('refuses an address already on the list, whatever its case', () => {
    const onChange = renderStrings(['alice@example.com']);

    act(() =>
      received.onChange([
        { '@id': '1', value: 'alice@example.com' },
        { '@id': '2', value: 'Alice@Example.com' },
      ]),
    );

    expect(onChange).not.toHaveBeenCalled();
    expect(received.errorMessage).toBe(
      'Alice@Example.com is already on the list.',
    );
    expect(received.invalid).toBe(true);
  });

  it('holds no list as an empty one', () => {
    renderStrings(null);

    expect(received.value).toEqual([]);
  });
});
