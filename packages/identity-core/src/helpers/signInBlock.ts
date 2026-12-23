/**
 * The sign-in block's sidebar, and what its welcome card says.
 *
 * Both frontends' blocks describe their sidebar with `signInBlockSchema` and
 * fill the welcome card with `welcomeCardProps`, so the block saves the same
 * data and says the same things in either.
 * @module helpers/signInBlock
 */
import type { Translate } from '#i18n';
import { signInBlockMessages as messages } from '../components/Welcome/messages';
import type { WelcomeCardProps } from '../components/Welcome/WelcomeCard';
import type { SignInBlockData, UserAccount } from '../types';
import { fillPlaceholders, providerTitle, recentSignIns } from './welcome';

/**
 * The placeholders, given themselves as values.
 *
 * To a translate function, the `{fullname}` in a message is an argument.
 * `react-intl` reports one with no value as an error, then falls back to the
 * message source. Given itself as the value, it formats without complaint
 * into that same text, which is what a translator keeps and an editor needs
 * to see.
 */
const AS_TYPED = { username: '{username}', fullname: '{fullname}' };

/**
 * The welcome message a block has until an editor writes one.
 *
 * @param t The frontend's translate function.
 * @returns The translated default, placeholders still in it.
 */
export function defaultGreeting(t: Translate): string {
  return t(messages.defaultGreeting, AS_TYPED);
}

/**
 * Describe the block's sidebar.
 *
 * Also its `blockSchema`, which is how a new block gets its defaults. The
 * view does not rely on them being there: a block saved before a field
 * existed has no value for it, and every line reads a missing switch as on.
 *
 * @param t The frontend's translate function.
 * @returns The schema.
 */
export function signInBlockSchema(t: Translate) {
  return {
    title: t(messages.title),
    fieldsets: [
      {
        id: 'default',
        title: t(messages.default),
        fields: [
          'greeting',
          'showProfile',
          'showEmail',
          'showProvider',
          'showLastLogin',
        ],
      },
      {
        id: 'editing',
        title: t(messages.editing),
        fields: ['previewAnonymous'],
      },
    ],
    properties: {
      greeting: {
        title: t(messages.greeting),
        description: t(messages.greetingDescription, AS_TYPED),
        default: defaultGreeting(t),
      },
      showProfile: {
        type: 'boolean',
        title: t(messages.showProfile),
        default: true,
      },
      showEmail: {
        type: 'boolean',
        title: t(messages.showEmail),
        default: true,
      },
      showProvider: {
        type: 'boolean',
        title: t(messages.showProvider),
        default: true,
      },
      showLastLogin: {
        type: 'boolean',
        title: t(messages.showLastLogin),
        default: true,
      },
      previewAnonymous: {
        type: 'boolean',
        title: t(messages.previewAnonymous),
        description: t(messages.previewAnonymousDescription),
      },
    },
    required: [] as string[],
  };
}

/**
 * Whether the block shows anything only `@user-account` can tell it.
 *
 * A switch the block never saved is on: a block added before a line existed
 * should show it, as a new one does.
 *
 * @param data The block's settings.
 * @returns Whether to ask for the account.
 */
export function wantsAccount(data: SignInBlockData): boolean {
  return (
    data.showProfile !== false ||
    data.showEmail !== false ||
    data.showProvider !== false ||
    data.showLastLogin !== false
  );
}

/**
 * Format when somebody last signed in, for the reader's locale.
 *
 * @param timestamp An ISO 8601 timestamp.
 * @param locale A BCP 47 tag.
 * @returns The date and time, or the timestamp itself when it is unreadable.
 */
export function formatSignIn(timestamp: string, locale: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  };
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat('en', options).format(date);
  }
}

/** What `welcomeCardProps` needs to know about the signed-in user. */
export interface WelcomeSubject {
  /** Their userid. */
  userid: string;
  /** The name they sign in with, when known. */
  username?: string | null;
  /** Their full name, when known. */
  fullname?: string | null;
  /** What `@user-account` says about them, when it has answered. */
  account: UserAccount | null;
}

/**
 * Decide every line of the welcome card.
 *
 * @param data The block's settings.
 * @param subject Who is signed in, and their account.
 * @param options The frontend's translate function and locale, and how it
 *   turns a backend URL into a path inside the site.
 * @returns The card's props.
 */
export function welcomeCardProps(
  data: SignInBlockData,
  subject: WelcomeSubject,
  options: {
    t: Translate;
    locale: string;
    toPath: (url: string) => string;
  },
): WelcomeCardProps {
  const { account } = subject;
  const username = subject.username || subject.userid;
  const fullname = subject.fullname || account?.fullname || username;
  const greeting = fillPlaceholders(
    data.greeting ?? defaultGreeting(options.t),
    { username, fullname },
  );
  const { current, previous } = recentSignIns(account?.events ?? []);
  return {
    greeting,
    profile:
      data.showProfile !== false && account?.profile_url
        ? { to: options.toPath(account.profile_url), label: fullname }
        : null,
    email:
      data.showEmail !== false
        ? account?.emails.find((address) => address.preferred) ?? null
        : null,
    provider:
      data.showProvider !== false && current
        ? providerTitle(current.provider, account?.identities ?? [])
        : null,
    lastLogin:
      data.showLastLogin !== false && previous
        ? formatSignIn(previous.timestamp, options.locale)
        : null,
  };
}
