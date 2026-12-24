/**
 * What the acceptance tests ask of the backend directly.
 *
 * The backend's acceptance server, `pas.plugins.identity.testing.
 * ACCEPTANCE_TESTING`: a site at `PLONE_API_PATH`, a Manager at
 * `PLONE_ADMIN`, and `collective.MockMailHost`, which keeps every message
 * the site sends instead of sending it. The server's Robot Framework remote
 * library reads them back.
 */
const SITE = process.env.PLONE_API_PATH ?? 'http://localhost:55001/plone';
const ADMIN = process.env.PLONE_ADMIN ?? 'admin:secret';

const headers = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  Authorization: `Basic ${Buffer.from(ADMIN).toString('base64')}`,
};

/** The email "provider", which sends magic links. */
export const EMAIL_PROVIDER = {
  id: 'email',
  driver: 'email',
  title: 'Email',
  enabled: true,
  show_in_login: true,
  config: {},
};

/**
 * A second provider, served by the same Dex through its second client.
 *
 * `plone-second` in `packages/pas-plugins-identity/tests/_resources/dex/config.yaml`, the one the
 * backend's own linking tests use: one Dex user, two providers, so linking a
 * second identity to an account needs no second identity provider.
 */
export const SECOND_DEX = {
  id: 'dex-second',
  driver: 'oidc-generic',
  title: 'Dex (second)',
  enabled: true,
  show_in_login: true,
  config: {
    issuer: process.env.DEX_ISSUER ?? 'http://127.0.0.1:5556/dex',
    client_id: 'plone-second',
    // Dex's static test client, not a secret: see the Dex configuration.
    client_secret: 'plone-second-secret',
    scope: ['openid', 'email', 'profile'],
  },
};

/**
 * Stop offering a provider.
 *
 * @param id The provider.
 */
export async function removeProvider(id: string): Promise<void> {
  await fetch(`${SITE}/++api++/@identity-providers/${id}`, {
    method: 'DELETE',
    headers,
  });
}

/**
 * Offer a provider, for one test file's run.
 *
 * Every other test sees Dex alone, so a test adding one removes it after
 * itself, with `removeProvider`.
 *
 * @param provider The provider's record.
 */
export async function addProvider(provider: { id: string }): Promise<void> {
  // One left behind by a run that stopped before its cleanup.
  await removeProvider(provider.id);
  const answer = await fetch(`${SITE}/++api++/@identity-providers`, {
    method: 'POST',
    headers,
    body: JSON.stringify(provider),
  });
  if (!answer.ok) {
    throw new Error(
      `Adding the ${provider.id} provider failed: ${answer.status} ${await answer.text()}`,
    );
  }
}

/**
 * The last message the site sent, as MockMailHost kept it.
 *
 * Robot Framework's remote protocol is XML-RPC, which answers with the
 * message base64-encoded; inside it, the body is quoted-printable.
 *
 * @returns The message, decoded, or `''` when none was sent.
 */
async function lastSentEmail(): Promise<string> {
  const answer = await fetch(`${SITE}/RobotRemote`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml' },
    body:
      '<?xml version="1.0"?><methodCall><methodName>run_keyword</methodName>' +
      '<params><param><value><string>get_the_last_sent_email</string>' +
      '</value></param><param><value><array><data/></array></value></param>' +
      '</params></methodCall>',
  });
  const xml = await answer.text();
  const encoded = xml.match(
    /<name>return<\/name>\s*<value><base64>([^<]*)<\/base64>/,
  )?.[1];
  if (!encoded) {
    return '';
  }
  const message = Buffer.from(encoded, 'base64').toString('utf-8');
  // Only the body is quoted-printable. Decoding the headers too would read
  // the `?=` closing an encoded subject as a soft line break.
  const split = message.search(/\r?\n\r?\n/);
  const [head, body] =
    split < 0 ? [message, ''] : [message.slice(0, split), message.slice(split)];
  return (
    head +
    body
      .replace(/=\r?\n/g, '')
      .replace(/=([0-9A-F]{2})/g, (_, hex: string) =>
        String.fromCharCode(parseInt(hex, 16)),
      )
  );
}

/**
 * The magic link in the last message the site sent, if it went to `address`.
 *
 * @param address The address the link was asked for.
 * @returns The link, or `null` when the last message is not one for it.
 */
export async function lastMagicLink(address: string): Promise<string | null> {
  const message = await lastSentEmail();
  if (!new RegExp(`^To: ${address}\\r?$`, 'm').test(message)) {
    return null;
  }
  return message.match(/https?:\/\/\S*[?&]magic_link=[\w.-]+/)?.[0] ?? null;
}

/** The registry record naming the fields a profile must carry. */
const REQUIRED_FIELDS = 'pas.plugins.identity.required_profile_fields';

/**
 * Name the fields a profile must carry to count as complete.
 *
 * The backend evaluates it at every sign-in and every edit of a profile, so
 * a change reaches a profile at its owner's next sign-in.
 *
 * @param fields The field names; none to require only what the type does.
 */
export async function requireProfileFields(fields: string[]): Promise<void> {
  const answer = await fetch(`${SITE}/++api++/@registry`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ [REQUIRED_FIELDS]: fields }),
  });
  if (!answer.ok) {
    throw new Error(
      `Setting the required fields failed: ${answer.status} ${await answer.text()}`,
    );
  }
}

/**
 * The path of the profile carrying an address, if there is one yet.
 *
 * @param address The address.
 * @returns The profile's path below the site, or null.
 */
export async function profileOf(address: string): Promise<string | null> {
  const search = await fetch(
    `${SITE}/++api++/@search?portal_type=UserProfile&b_size=100`,
    { headers },
  );
  const { items } = (await search.json()) as { items: { '@id': string }[] };
  for (const item of items) {
    const path = new URL(item['@id']).pathname.replace(
      new URL(SITE).pathname,
      '',
    );
    const profile = await fetch(`${SITE}/++api++${path}`, { headers });
    const { emails } = (await profile.json()) as { emails?: string[] };
    if (emails?.includes(address)) {
      return path;
    }
  }
  return null;
}

/**
 * Edit a profile, as an administrator.
 *
 * @param path The profile's path below the site.
 * @param fields The fields to set.
 */
export async function editProfile(
  path: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const answer = await fetch(`${SITE}/++api++${path}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(fields),
  });
  if (!answer.ok) {
    throw new Error(
      `Editing ${path} failed: ${answer.status} ${await answer.text()}`,
    );
  }
}

/** The authorization server, the `[server]` layer's add-on. */
const SERVER_ADDON = 'pas.plugins.identity.server';

/**
 * Install or uninstall the authorization server.
 *
 * The acceptance site starts without it, as most sites run.
 *
 * @param installed Whether it should be installed.
 */
export async function authorizationServer(installed: boolean): Promise<void> {
  const answer = await fetch(
    `${SITE}/++api++/@addons/${SERVER_ADDON}/${installed ? 'install' : 'uninstall'}`,
    { method: 'POST', headers },
  );
  // Installing what is installed, or the reverse, is not a failure here.
  if (!answer.ok && answer.status !== 400) {
    throw new Error(
      `${installed ? 'Installing' : 'Uninstalling'} ${SERVER_ADDON} failed: ${answer.status} ${await answer.text()}`,
    );
  }
}

/** An application signing in through this site, for the consent tests. */
export const TEST_APP = {
  client_id: 'test-app',
  title: 'Test App',
  // Nothing listens there: the tests catch the browser on its way in.
  redirect_uris: ['http://localhost:4000/callback'],
  scope: ['openid', 'profile', 'email'],
};

/**
 * Make the site an authorization server whose consent screen is Aurora's.
 *
 * @param aurora Aurora's address: the issuer, and where the consent page is.
 * @returns The test application's client secret.
 */
export async function serveAuthorization(aurora: string): Promise<string> {
  await authorizationServer(true);
  const settings = await fetch(`${SITE}/++api++/@registry`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      'pas.plugins.identity.server_issuer': aurora,
      'pas.plugins.identity.server_consent_url': `${aurora}/@@oauth-consent`,
    }),
  });
  if (!settings.ok) {
    throw new Error(
      `Configuring the authorization server failed: ${settings.status} ${await settings.text()}`,
    );
  }
  await fetch(`${SITE}/++api++/@identity-clients/${TEST_APP.client_id}`, {
    method: 'DELETE',
    headers,
  });
  const client = await fetch(`${SITE}/++api++/@identity-clients`, {
    method: 'POST',
    headers,
    body: JSON.stringify(TEST_APP),
  });
  if (!client.ok) {
    throw new Error(
      `Registering ${TEST_APP.client_id} failed: ${client.status} ${await client.text()}`,
    );
  }
  return ((await client.json()) as { secret: string }).secret;
}

/** Undo `serveAuthorization`. */
export async function stopServingAuthorization(): Promise<void> {
  await fetch(`${SITE}/++api++/@identity-clients/${TEST_APP.client_id}`, {
    method: 'DELETE',
    headers,
  });
  await authorizationServer(false);
}

/**
 * Ask the site something as the Manager, failing the test when it refuses.
 *
 * @param method The HTTP method.
 * @param path The service path, below the site's `++api++`.
 * @param body The JSON body, if any.
 * @param what What is being done, for the error.
 * @returns The answer.
 */
async function ask(
  method: string,
  path: string,
  body: unknown,
  what: string,
): Promise<Response> {
  const answer = await fetch(`${SITE}/++api++${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!answer.ok) {
    throw new Error(`${what} failed: ${answer.status} ${await answer.text()}`);
  }
  return answer;
}

/** The path of an item below the site, from its `@id`. */
function sitePath(id: string): string {
  return new URL(id).pathname.replace(new URL(SITE).pathname, '');
}

/** A member the Manager's tests create, with a password. */
export const MEMBER = {
  id: 'aurora-member',
  password: 'aurora-member-secret-181',
  fullname: 'Aurora Member',
  email: 'aurora-member@example.org',
};

/**
 * Create {@link MEMBER}, removing one a stopped run left behind first.
 *
 * The acceptance server is not reset between tests, so a test file that
 * creates the member removes it after itself, with `removeMember`.
 *
 * @returns The path of the member's Profile, below the site.
 */
export async function addMember(): Promise<string> {
  await removeMember();
  await ask(
    'POST',
    '/@users',
    {
      username: MEMBER.id,
      email: MEMBER.email,
      password: MEMBER.password,
      fullname: MEMBER.fullname,
    },
    'Adding the member',
  );
  const search = await ask(
    'GET',
    `/@search?portal_type=UserProfile&getId=${MEMBER.id}`,
    undefined,
    'Finding the Profile',
  );
  const [profile] = ((await search.json()) as { items: { '@id': string }[] })
    .items;
  if (!profile) {
    throw new Error(`No Profile was created for ${MEMBER.id}`);
  }
  return sitePath(profile['@id']);
}

/** Remove {@link MEMBER}, if it is there. */
export async function removeMember(): Promise<void> {
  await fetch(`${SITE}/++api++/@users/${MEMBER.id}`, {
    method: 'DELETE',
    headers,
  });
}

/**
 * Create a group, removing one a stopped run left behind first.
 *
 * Groups are content here, so the group also gets a page.
 *
 * @param id The group's id.
 * @param members User ids to add to it.
 * @returns The path of the group's page, below the site.
 */
export async function addGroup(
  id: string,
  members: string[] = [],
): Promise<string> {
  await removeGroup(id);
  await ask('POST', '/@groups', { groupname: id, title: id }, `Adding ${id}`);
  if (members.length) {
    await ask(
      'PATCH',
      `/@groups/${id}`,
      { users: Object.fromEntries(members.map((member) => [member, true])) },
      `Adding members to ${id}`,
    );
  }
  const search = await ask(
    'GET',
    `/@search?portal_type=UserGroup&getId=${id}`,
    undefined,
    `Finding the page of ${id}`,
  );
  const [group] = ((await search.json()) as { items: { '@id': string }[] })
    .items;
  if (!group) {
    throw new Error(`No page was created for the group ${id}`);
  }
  return sitePath(group['@id']);
}

/**
 * Remove a group, if it is there.
 *
 * @param id The group's id.
 */
export async function removeGroup(id: string): Promise<void> {
  await fetch(`${SITE}/++api++/@groups/${id}`, { method: 'DELETE', headers });
}

/**
 * Create a published page holding the given blocks, in order, removing one
 * a stopped run left behind first.
 *
 * @param id The page's id, below the site root.
 * @param blocks The blocks, each with its `@type`.
 * @returns The page's path, below the site.
 */
export async function addPage(
  id: string,
  blocks: Record<string, unknown>[],
): Promise<string> {
  await removePage(id);
  const ids = blocks.map((_, index) => `block-${index}`);
  await ask(
    'POST',
    '/',
    {
      '@type': 'Document',
      id,
      title: id,
      blocks: Object.fromEntries(ids.map((key, i) => [key, blocks[i]])),
      blocks_layout: { items: ids },
    },
    `Adding the page ${id}`,
  );
  await ask(
    'POST',
    `/${id}/@workflow/publish`,
    undefined,
    `Publishing ${id}`,
  );
  return `/${id}`;
}

/**
 * Remove a page below the site root, if it is there.
 *
 * @param id The page's id.
 */
export async function removePage(id: string): Promise<void> {
  await fetch(`${SITE}/++api++/${id}`, { method: 'DELETE', headers });
}
