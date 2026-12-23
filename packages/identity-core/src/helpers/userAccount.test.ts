import { describe, expect, it } from 'vitest';

import { decodeUserid } from './userAccount';

describe('decodeUserid', () => {
  it('decodes what the router left escaped', () => {
    // A slash stays `%2F` in a route parameter, so it would be escaped twice.
    expect(decodeUserid('team%2Falice')).toBe('team/alice');
  });

  it('leaves a plain userid alone', () => {
    expect(decodeUserid('alice')).toBe('alice');
  });

  it('answers a bare percent sign verbatim rather than failing', () => {
    expect(decodeUserid('100%')).toBe('100%');
  });
});
