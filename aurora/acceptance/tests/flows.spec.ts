/**
 * The sign-in flows around the login page: Aurora's own password form, the
 * first-login page a site can send sign-ins to, and handing the session
 * token to an application on the person's own computer.
 */
import { createServer } from 'node:http';
import type { AddressInfo, Server } from 'node:net';
import { expect, test } from '@playwright/test';

import { signInWithDex } from '../dex';
import { signInWithPassword } from '../session';

test.describe("Aurora's own login form", () => {
  test('stays at /fallback_login, and signs the Manager in', async ({
    page,
    context,
  }) => {
    await signInWithPassword(page);

    const cookies = await context.cookies();
    expect(cookies.map((cookie) => cookie.name)).toContain('auth_seven');
  });
});

test.describe('The first-login page', () => {
  test('sends a member with nothing missing on to return_url', async ({
    page,
  }) => {
    await signInWithDex(page);

    await page.goto('/@@identity/first-login?return_url=%2Fsearch');

    await expect(page).toHaveURL(/\/search$/);
  });
});

/** What the loopback listener was sent. */
interface Received {
  token: string | null;
  state: string | null;
}

test.describe('Handing the session to a local application', () => {
  let server: Server;
  let received: Received[];
  let returnUrl = '';

  test.beforeEach(async () => {
    received = [];
    // The application's loopback listener: it takes the form the consent
    // page posts, the way a command-line client does.
    server = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk) => (body += chunk));
      request.on('end', () => {
        const form = new URLSearchParams(body);
        received.push({ token: form.get('token'), state: form.get('state') });
        response.writeHead(200, { 'Content-Type': 'text/plain' });
        response.end('Received.');
      });
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as AddressInfo;
    returnUrl = `http://127.0.0.1:${port}/callback`;
  });

  test.afterEach(
    () => new Promise<void>((resolve) => server.close(() => resolve())),
  );

  /** The address a client opens in the browser. */
  function loginUrl(state: string): string {
    const query = new URLSearchParams({ return_url: returnUrl, state });
    return `/login?${query}`;
  }

  test('a signed-in member allows it, and the token reaches the listener', async ({
    page,
  }) => {
    await signInWithDex(page);

    await page.goto(loginUrl('state-allow'));

    await expect(page).toHaveURL(/\/@@identity\/login-handoff$/);
    await expect(
      page.getByText(
        'Allow an application on this computer to use your account?',
      ),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Allow' }).click();

    await expect.poll(() => received.length).toBe(1);
    expect(received[0].state).toBe('state-allow');
    expect(received[0].token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  test('denied, nothing is sent and the member goes home', async ({ page }) => {
    await signInWithDex(page);

    await page.goto(loginUrl('state-deny'));
    await page.getByRole('button', { name: 'Deny' }).click();

    await expect(page).toHaveURL(/\/$/);
    // Asked again, nothing is pending any more.
    await page.goto('/@@identity/login-handoff');
    await expect(page).toHaveURL(/\/$/);
    expect(received).toEqual([]);
  });

  test('a request that is not a loopback address is ignored', async ({
    page,
  }) => {
    await signInWithDex(page);

    const query = new URLSearchParams({
      return_url: 'https://attacker.example/callback',
      state: 'state-foreign',
    });
    await page.goto(`/login?${query}`);

    await expect(page).not.toHaveURL(/login-handoff/);
  });
});
