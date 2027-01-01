/**
 * Signing in to Aurora with a password, through its own login form, and
 * checking that a browser is signed in.
 *
 * The add-on renders `/login`; Aurora's own form stays at `/fallback_login`,
 * which is how the Manager, who has no identity at Dex, signs in.
 */
import { getAuthFromRequest } from '@plone/react-router';
import { expect, type BrowserContext, type Page } from '@playwright/test';

const ADMIN = process.env.PLONE_ADMIN ?? 'admin:secret';

/**
 * Sign in with a user name and password, from the fallback login.
 *
 * @param page The page.
 * @param credentials `user:password`, the Manager by default.
 */
export async function signInWithPassword(
  page: Page,
  credentials: string = ADMIN,
): Promise<void> {
  const split = credentials.indexOf(':');
  await page.goto('/fallback_login');
  // Typed before the form hydrates, the values are lost when it does.
  await page.waitForLoadState('networkidle');
  await page.locator('input[name="username"]').fill(credentials.slice(0, split));
  await page
    .locator('input[name="password"]')
    .fill(credentials.slice(split + 1));
  await page.locator('input[name="password"]').press('Enter');
  await page.waitForURL((url) => url.pathname !== '/fallback_login');
}

/**
 * Expect the browser to have the session of a signed-in user.
 *
 * Aurora reads the cookies itself, so the names it gives them don't matter.
 * It checks their signature with `COOKIE_SECRET`, which must be the app's.
 *
 * @param context The browser context.
 */
export async function expectSignedIn(context: BrowserContext): Promise<void> {
  const cookies = await context.cookies();
  const request = new Request('http://localhost', {
    headers: {
      Cookie: cookies.map(({ name, value }) => `${name}=${value}`).join('; '),
    },
  });
  expect(await getAuthFromRequest(request)).toBeTruthy();
}
