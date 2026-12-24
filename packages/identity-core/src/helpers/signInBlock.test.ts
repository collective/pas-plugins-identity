import { describe, expect, it } from 'vitest';

import { translateDefault } from '../i18n';
import type { SignInBlockData, UserAccount } from '../types';
import {
  defaultGreeting,
  formatSignIn,
  signInBlockSchema,
  wantsAccount,
  welcomeCardProps,
} from './signInBlock';

const BLOCK: SignInBlockData = { '@type': 'identitySignIn' };

const ACCOUNT = {
  '@id': '/@user-account/alice',
  userid: 'alice',
  fullname: 'Alice Liddell',
  profile_url: 'https://backend.example/identity-profiles/alice',
  identities: [{ provider: 'github', title: 'GitHub' }],
  emails: [
    { address: 'old@example.com', verified: false, preferred: false },
    { address: 'alice@example.com', verified: true, preferred: true },
  ],
  events: [
    {
      event: 'authenticated',
      success: true,
      provider: 'github',
      timestamp: '2026-09-12T10:00:00+00:00',
    },
    {
      event: 'authenticated',
      success: true,
      provider: 'github',
      timestamp: '2026-09-10T12:00:00+00:00',
    },
  ],
} as unknown as UserAccount;

const OPTIONS = {
  t: translateDefault,
  locale: 'en',
  toPath: (url: string) => new URL(url).pathname,
};

describe('signInBlockSchema', () => {
  it('offers every switch, and the preview apart from them', () => {
    const schema = signInBlockSchema(translateDefault);

    expect(schema.fieldsets.map((fieldset) => fieldset.fields)).toEqual([
      ['greeting', 'showProfile', 'showEmail', 'showProvider', 'showLastLogin'],
      ['previewAnonymous'],
    ]);
  });

  it('keeps the placeholders in the default greeting', () => {
    expect(
      signInBlockSchema(translateDefault).properties.greeting.default,
    ).toBe('Hello {fullname}!');
    expect(defaultGreeting(translateDefault)).toBe('Hello {fullname}!');
  });
});

describe('wantsAccount', () => {
  it('asks for the account while any line needs it', () => {
    expect(wantsAccount(BLOCK)).toBe(true);
    expect(wantsAccount({ ...BLOCK, showProfile: false })).toBe(true);
  });

  it('does not when every line is off', () => {
    expect(
      wantsAccount({
        ...BLOCK,
        showProfile: false,
        showEmail: false,
        showProvider: false,
        showLastLogin: false,
      }),
    ).toBe(false);
  });
});

describe('formatSignIn', () => {
  it('formats a timestamp for the locale', () => {
    expect(formatSignIn('2026-09-10T12:00:00+00:00', 'en')).toContain('2026');
  });

  it('gives back a timestamp it cannot read', () => {
    expect(formatSignIn('yesterday', 'en')).toBe('yesterday');
  });
});

describe('welcomeCardProps', () => {
  it('fills every line from the account', () => {
    const props = welcomeCardProps(
      BLOCK,
      { userid: 'alice', username: 'alice@example.com', account: ACCOUNT },
      OPTIONS,
    );

    expect(props.greeting).toBe('Hello Alice Liddell!');
    expect(props.profile).toEqual({
      to: '/identity-profiles/alice',
      label: 'Alice Liddell',
    });
    expect(props.email?.address).toBe('alice@example.com');
    expect(props.provider).toBe('GitHub');
    expect(props.lastLogin).toBe(
      formatSignIn('2026-09-10T12:00:00+00:00', 'en'),
    );
  });

  it('leaves out each line switched off', () => {
    const props = welcomeCardProps(
      {
        ...BLOCK,
        showProfile: false,
        showEmail: false,
        showProvider: false,
        showLastLogin: false,
      },
      { userid: 'alice', account: ACCOUNT },
      OPTIONS,
    );

    expect([
      props.profile,
      props.email,
      props.provider,
      props.lastLogin,
    ]).toEqual([null, null, null, null]);
  });

  it('greets by the userid while nothing else has answered', () => {
    const props = welcomeCardProps(
      { ...BLOCK, greeting: 'Hi {username}, or {fullname}' },
      { userid: 'alice', account: null },
      OPTIONS,
    );

    expect(props.greeting).toBe('Hi alice, or alice');
    expect(props.profile).toBeNull();
  });
});
