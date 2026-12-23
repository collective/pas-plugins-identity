/**
 * Every page the add-on draws, opened directly, as a bookmark or a reload
 * opens it.
 *
 * Each must answer without a server error, throw nothing in the browser and
 * hydrate without a mismatch. The table names its page from
 * `identity-core`'s list, and a test holds it to that list: the Volto
 * add-on's suite opens the same pages (#181).
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { addGroup, addMember, MEMBER, removeGroup, removeMember } from '../backend';
import { signInWithDex } from '../dex';
import { signInWithPassword } from '../session';
import {
  IDENTITY_PAGES,
  type IdentityPage,
} from '../../../packages/identity-core/src/helpers/pages';

interface Route {
  /** The page of `identity-core`'s table the route draws. */
  page: IdentityPage;
  /** The path, below the site. */
  path: string;
  /** Who opens it: the Manager, the Dex user, or nobody. */
  as: 'manager' | 'member' | 'anonymous';
}

const GROUP = 'aurora-pages';
let group = '';

test.beforeAll(async () => {
  await addMember();
  group = await addGroup(GROUP, [MEMBER.id]);
});
test.afterAll(async () => {
  await removeGroup(GROUP);
  await removeMember();
});

/** The routes, built once the site has a group to point at. */
function routes(): Route[] {
  return [
    { page: 'login', path: '/login?choose=1', as: 'anonymous' },
    { page: 'fallbackLogin', path: '/fallback_login', as: 'anonymous' },
    {
      page: 'callback',
      path: '/login-identity?error=access_denied',
      as: 'anonymous',
    },
    { page: 'signInMethods', path: '/@@identity/sign-in-methods', as: 'member' },
    { page: 'applications', path: '/@@identity/applications', as: 'member' },
    { page: 'confirmEmail', path: '/@@identity/confirm-email', as: 'member' },
    {
      page: 'completeProfile',
      path: '/@@identity/complete-profile',
      as: 'member',
    },
    // A member with nothing missing is sent on to the site's root.
    { page: 'firstLogin', path: '/@@identity/first-login', as: 'member' },
    // No handoff pending: sent on to the site's root.
    { page: 'loginHandoff', path: '/@@identity/login-handoff', as: 'member' },
    // No authorization request: the page says so.
    { page: 'oauthConsent', path: '/@@oauth-consent', as: 'member' },
    {
      page: 'providers',
      path: '/@@controlpanel/identity-providers',
      as: 'manager',
    },
    {
      page: 'providersSettings',
      path: '/@@controlpanel/identity-providers/settings',
      as: 'manager',
    },
    {
      page: 'providerAdd',
      path: '/@@controlpanel/identity-providers/add',
      as: 'manager',
    },
    {
      page: 'providerEdit',
      path: '/@@controlpanel/identity-providers/dex/edit',
      as: 'manager',
    },
    { page: 'clients', path: '/@@controlpanel/identity-clients', as: 'manager' },
    {
      page: 'userAccount',
      path: `/@@controlpanel/users/${MEMBER.id}/account`,
      as: 'manager',
    },
    { page: 'manageMembers', path: `/@@manage-members${group}`, as: 'manager' },
  ];
}

/**
 * Give the browser the session a route is opened with.
 *
 * @param page The page.
 * @param as Who opens the route.
 */
async function sessionFor(page: Page, as: Route['as']): Promise<void> {
  if (as === 'manager') {
    await signInWithPassword(page);
  } else if (as === 'member') {
    await signInWithDex(page);
  }
}

// The table is built from paths only known once the site is seeded, so the
// tests are generated per index and read their route inside the test.
const COUNT = 17;

for (let index = 0; index < COUNT; index += 1) {
  test(`page ${index + 1} opens cleanly`, async ({ page }) => {
    const route = routes()[index];
    test.info().annotations.push({ type: 'page', description: route.page });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        /Minified React error #(418|419|421|422|423|425)|[Hh]ydrat|did not match/.test(
          message.text(),
        )
      ) {
        errors.push(message.text());
      }
    });
    await sessionFor(page, route.as);

    const answer = await page.goto(route.path);
    await page.waitForLoadState('networkidle');

    expect(answer?.status(), `The answer for ${route.page}`).toBeLessThan(500);
    await expect(page.locator('body')).not.toContainText(
      /Unexpected Server Error|Application Error/,
    );
    expect(errors, `Errors on ${route.page}`).toEqual([]);
  });
}

test('the route table and COUNT agree', () => {
  expect(routes()).toHaveLength(COUNT);
});

test('the route table opens every page identity-core names', () => {
  const opened = new Set(routes().map((route) => route.page));
  expect(IDENTITY_PAGES.filter((page) => !opened.has(page))).toEqual([]);
});
