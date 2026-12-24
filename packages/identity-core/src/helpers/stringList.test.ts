import { describe, expect, it } from 'vitest';

import { firstDuplicate, stringItemSchema } from './stringList';

describe('firstDuplicate', () => {
  it('finds an address given twice, whatever its case', () => {
    expect(
      firstDuplicate(['alice@example.com', ' Alice@Example.com'], true),
    ).toBe('Alice@Example.com');
  });

  it('tells case apart where the entries are not addresses', () => {
    expect(firstDuplicate(['Staff', 'staff'], false)).toBeNull();
  });

  it('finds nothing in a list without repeats', () => {
    expect(firstDuplicate(['a', 'b'], false)).toBeNull();
  });
});

describe('stringItemSchema', () => {
  it("titles the row after the value type, or the list's own title", () => {
    expect(stringItemSchema('Emails', { title: 'Email' }).title).toBe('Email');
    expect(stringItemSchema('Emails').title).toBe('Emails');
  });
});
