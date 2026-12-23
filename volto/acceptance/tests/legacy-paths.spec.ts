/**
 * The alpha releases' paths, redirected to the identity namespace (#181).
 *
 * A bookmark or a link from those releases still arrives, with its query
 * string, until the first beta removes the redirects. Opened directly, as a
 * bookmark is, so the server's answer is what is tested rather than a router
 * navigation.
 */
import { addMember, MEMBER, signIn } from '../backend';
import { expect, test } from '../fixtures';

test.beforeEach(async () => {
  await addMember();
});

const MOVED = [
  ['/identities', '/identity/sign-in-methods'],
  ['/applications', '/identity/applications'],
  ['/confirm-email', '/identity/confirm-email'],
] as const;

for (const [from, to] of MOVED) {
  test(`${from} arrives at ${to}`, async ({ page, context }) => {
    await signIn(context, `${MEMBER.id}:${MEMBER.password}`);

    await page.goto(from);

    await expect(page).toHaveURL(new RegExp(`${to}$`));
  });
}

test('the query string travels along', async ({ page, context }) => {
  await signIn(context, `${MEMBER.id}:${MEMBER.password}`);

  await page.goto('/first-login?return_url=%2Fnews');

  // The first-login page sends a member with nothing missing on to where the
  // sign-in was going, which it only knows from the query string.
  await expect(page).toHaveURL(/\/news$/);
});
