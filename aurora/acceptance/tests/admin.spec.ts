/**
 * The Manager's pages: the providers and clients control panels, a user's
 * account and a group's members.
 */
import { expect, test } from '@playwright/test';

import {
  addGroup,
  addMember,
  addProvider,
  authorizationServer,
  MEMBER,
  removeGroup,
  removeMember,
  removeProvider,
} from '../backend';
import { signInWithPassword } from '../session';

/**
 * A provider to edit. Off the login page, so the other tests' `/login`
 * still goes straight to Dex while it is there.
 */
const EDITED = {
  id: 'aurora-edited',
  driver: 'oidc-generic',
  title: 'Edited by the tests',
  enabled: false,
  show_in_login: false,
  config: {
    issuer: 'http://127.0.0.1:5556/dex',
    client_id: 'plone',
    // Dex's static test client, not a secret: see the Dex configuration.
    client_secret: 'plone-secret',
    scope: ['openid'],
  },
};

const GROUP = 'aurora-admin';
let group = '';

test.beforeAll(async () => {
  await addProvider(EDITED);
  await addMember();
  group = await addGroup(GROUP);
});
test.afterAll(async () => {
  await removeProvider(EDITED.id);
  await removeGroup(GROUP);
  await removeMember();
});

test.beforeEach(({ page }) => signInWithPassword(page));

test.describe('The providers control panel', () => {
  test('lists the providers, and edits one', async ({ page }) => {
    await page.goto('/@@controlpanel/identity-providers');
    await expect(page.getByText('Dex', { exact: true })).toBeVisible();

    await page
      .getByRole('link', { name: `Edit ${EDITED.title}` })
      .first()
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/@@controlpanel/identity-providers/${EDITED.id}/edit$`),
    );
    const title = page.getByRole('textbox', { name: /^Title/ });
    await title.fill('Renamed by the tests');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(page).toHaveURL(/\/@@controlpanel\/identity-providers(\?.*)?$/);
    await expect(page.getByRole('status')).toHaveText('Changes saved');
    await expect(page.getByText('Renamed by the tests')).toBeVisible();
  });

  test('opens the add form and the settings', async ({ page }) => {
    await page.goto('/@@controlpanel/identity-providers/add');
    await expect(
      page.getByRole('heading', { name: 'Add provider' }),
    ).toBeVisible();

    await page.goto('/@@controlpanel/identity-providers/settings');
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
  });
});

test.describe('The OAuth clients control panel', () => {
  // Without the authorization server there are no clients to list, and the
  // page says it could not read them, as Volto's does. Installed, a fresh
  // site still warns that no issuer is configured, which is true.
  test.beforeAll(() => authorizationServer(true));
  test.afterAll(() => authorizationServer(false));

  test('lists the clients, and opens the registration form', async ({
    page,
  }) => {
    await page.goto('/@@controlpanel/identity-clients');
    await expect(page.getByText('No clients are registered yet.')).toBeVisible();

    await page.getByRole('link', { name: 'Register a client' }).click();
    await expect(page).toHaveURL(/\?view=add$/);
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
  });
});

test.describe("A user's account", () => {
  test('shows how they sign in', async ({ page }) => {
    await page.goto(`/@@controlpanel/users/${MEMBER.id}/account`);
    await expect(
      page.getByText('This account signs in with a password only.'),
    ).toBeVisible();

    await page.getByRole('tab', { name: 'Email addresses' }).click();
    await expect(page.getByText(MEMBER.email).first()).toBeVisible();
  });
});

test.describe("A group's members", () => {
  test('adds a user, and removes them again', async ({ page }) => {
    await page.goto(`/@@manage-members${group}`);

    await page.getByRole('searchbox', { name: 'Find people or groups' }).fill(
      'aurora-member',
    );
    // React Aria hides the input itself; a person clicks the row.
    await page
      .locator('.identity-add-members__candidates li')
      .filter({ hasText: MEMBER.fullname })
      .click();
    await page.getByRole('button', { name: 'Add 1 member' }).click();

    const remove = page.getByRole('button', {
      name: `Remove ${MEMBER.fullname} from this group`,
    });
    await expect(remove).toBeVisible();

    await remove.click();
    await expect(remove).toHaveCount(0);
  });
});
