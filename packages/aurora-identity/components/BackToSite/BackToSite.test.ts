import { describe, expect, it } from 'vitest';

import { backTarget } from './BackToSite';

const ORIGIN = 'http://localhost:3000';

describe('backTarget', () => {
  it('goes where came_from says', () => {
    expect(
      backTarget(
        '?came_from=%2Fnews',
        '/@@identity/sign-in-methods',
        '',
        ORIGIN,
      ),
    ).toBe('/news');
  });

  it('goes back to the page of this site the browser came from', () => {
    expect(
      backTarget(
        '',
        '/@@identity/sign-in-methods',
        `${ORIGIN}/news?page=2`,
        ORIGIN,
      ),
    ).toBe('/news?page=2');
  });

  it('never goes to another site', () => {
    expect(
      backTarget(
        '',
        '/@@identity/sign-in-methods',
        'https://evil.example/x',
        ORIGIN,
      ),
    ).toBe('/');
    expect(backTarget('?came_from=//evil.example', '/x', '', ORIGIN)).toBe('/');
  });

  it('never goes back to the page itself', () => {
    expect(
      backTarget(
        '',
        '/@@identity/sign-in-methods',
        `${ORIGIN}/@@identity/sign-in-methods`,
        ORIGIN,
      ),
    ).toBe('/');
  });

  it('goes to the front page otherwise', () => {
    expect(backTarget('', '/@@identity/sign-in-methods', '', ORIGIN)).toBe('/');
  });
});
