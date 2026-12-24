/**
 * Signing in to Aurora with a password, through its own login form.
 *
 * The add-on renders `/login`; Aurora's own form stays at `/fallback_login`,
 * which is how the Manager, who has no identity at Dex, signs in.
 */
import type { Page } from '@playwright/test';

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
