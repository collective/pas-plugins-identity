import { describe, expect, it } from 'vitest';

import { backTarget } from './BackToSite';

const ORIGIN = 'http://localhost:3000';

describe('backTarget', () => {
  it('goes where came_from says', () => {
    expect(backTarget('?came_from=%2Fnews', '/@@identities', '', ORIGIN)).toBe(
      '/news',
    );
  });

  it('goes back to the page of this site the browser came from', () => {
    expect(
      backTarget('', '/@@identities', `${ORIGIN}/news?page=2`, ORIGIN),
    ).toBe('/news?page=2');
  });

  it('never goes to another site', () => {
    expect(
      backTarget('', '/@@identities', 'https://evil.example/x', ORIGIN),
    ).toBe('/');
    expect(backTarget('?came_from=//evil.example', '/x', '', ORIGIN)).toBe('/');
  });

  it('never goes back to the page itself', () => {
    expect(
      backTarget('', '/@@identities', `${ORIGIN}/@@identities`, ORIGIN),
    ).toBe('/');
  });

  it('goes to the front page otherwise', () => {
    expect(backTarget('', '/@@identities', '', ORIGIN)).toBe('/');
  });
});
