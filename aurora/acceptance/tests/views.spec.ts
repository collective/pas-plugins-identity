/**
 * What the add-on draws inside content: the Profile and group views, and the
 * Sign-in block on a page.
 */
import { expect, test } from '@playwright/test';

import {
  addGroup,
  addMember,
  addPage,
  MEMBER,
  removeGroup,
  removeMember,
  removePage,
} from '../backend';
import { signInWithPassword } from '../session';

const GROUP = 'aurora-views';
const PAGE = 'aurora-sign-in';
let profile = '';
let group = '';

test.beforeAll(async () => {
  profile = await addMember();
  group = await addGroup(GROUP, [MEMBER.id]);
  await addPage(PAGE, [{ '@type': 'identitySignIn' }]);
});
test.afterAll(async () => {
  await removePage(PAGE);
  await removeGroup(GROUP);
  await removeMember();
});

test.describe('A Profile', () => {
  test("shows the person, and a Manager the way to their account", async ({
    page,
  }) => {
    await signInWithPassword(page);

    await page.goto(profile);

    await expect(page.getByText(MEMBER.fullname).first()).toBeVisible();
    await page.getByRole('link', { name: 'Account' }).click();
    await expect(page).toHaveURL(
      new RegExp(`/@@controlpanel/users/${MEMBER.id}/account$`),
    );
  });
});

test.describe("A group's page", () => {
  test('lists its members, and leads a Manager to manage them', async ({
    page,
  }) => {
    await signInWithPassword(page);

    await page.goto(group);

    await expect(page.getByRole('heading', { name: GROUP })).toBeVisible();
    await expect(page.getByText(MEMBER.fullname).first()).toBeVisible();
    await page.getByRole('link', { name: 'Manage members' }).click();
    await expect(page).toHaveURL(new RegExp(`/@@manage-members${group}$`));
  });
});

test.describe('The Sign-in block', () => {
  test("offers an anonymous visitor the site's ways in", async ({ page }) => {
    await page.goto(`/${PAGE}`);

    await expect(page.getByRole('button', { name: 'Dex' })).toBeVisible();
  });

  test('greets a signed-in user', async ({ page }) => {
    await signInWithPassword(page);

    await page.goto(`/${PAGE}`);

    await expect(page.getByText(/^Hello .+!$/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dex' })).toHaveCount(0);
  });
});
