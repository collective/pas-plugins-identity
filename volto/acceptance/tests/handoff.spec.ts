/**
 * Handing the session token to an application on the person's own computer.
 *
 * The client opens `/login?return_url=<loopback URL>&state=<state>` and
 * listens on that address; the consent page posts the token there once the
 * person allows it (collective/volto-authomatic#50). The Aurora add-on's
 * suite tests the same flow.
 */
import { createServer } from 'node:http';
import type { AddressInfo, Server } from 'node:net';

import { addMember, MEMBER, signIn } from '../backend';
import { expect, test } from '../fixtures';

/** What the loopback listener was sent. */
interface Received {
  token: string | null;
  state: string | null;
}

let server: Server;
let received: Received[];
let returnUrl = '';

test.beforeEach(async () => {
  await addMember();
  received = [];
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
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  returnUrl = `http://127.0.0.1:${port}/callback`;
});

test.afterEach(
  () => new Promise<void>((resolve) => server.close(() => resolve())),
);

/** The address a client opens in the browser. */
function loginUrl(state: string): string {
  return `/login?${new URLSearchParams({ return_url: returnUrl, state })}`;
}

test.describe('The login handoff', () => {
  test('a signed-in member allows it, and the token reaches the listener', async ({
    page,
    context,
  }) => {
    await signIn(context, `${MEMBER.id}:${MEMBER.password}`);

    await page.goto(loginUrl('state-allow'));

    await expect(page).toHaveURL(/\/identity\/login-handoff$/);
    await page.getByRole('button', { name: 'Allow' }).click();

    await expect.poll(() => received.length).toBe(1);
    expect(received[0].state).toBe('state-allow');
    expect(received[0].token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  test('denied, nothing is sent', async ({ page, context }) => {
    await signIn(context, `${MEMBER.id}:${MEMBER.password}`);

    await page.goto(loginUrl('state-deny'));
    await page.getByRole('button', { name: 'Deny' }).click();

    await expect(page).not.toHaveURL(/login-handoff/);
    expect(received).toEqual([]);
  });
});
