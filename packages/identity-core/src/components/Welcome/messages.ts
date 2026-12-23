/**
 * What the sign-in block says: its welcome card, and its sidebar.
 *
 * Under the ids the Volto add-on gave them, so their translations carried
 * over.
 * @module components/Welcome/messages
 */
import { defineMessages } from '#i18n';

/** The welcome card's lines. */
export const welcomeMessages = defineMessages({
  welcome: { id: 'Welcome', defaultMessage: 'Welcome' },
  profile: { id: 'Your profile', defaultMessage: 'Your profile' },
  email: { id: 'Preferred email', defaultMessage: 'Preferred email' },
  verified: { id: 'verified', defaultMessage: 'verified' },
  unverified: { id: 'not verified', defaultMessage: 'not verified' },
  provider: { id: 'Authenticated with', defaultMessage: 'Authenticated with' },
  lastLogin: { id: 'Last login', defaultMessage: 'Last login' },
});

/** The block's sidebar, and its default welcome message. */
export const signInBlockMessages = defineMessages({
  title: { id: 'Sign-in', defaultMessage: 'Sign-in' },
  default: { id: 'Default', defaultMessage: 'Default' },
  editing: { id: 'Editing', defaultMessage: 'Editing' },
  greeting: { id: 'Welcome message', defaultMessage: 'Welcome message' },
  greetingDescription: {
    id: 'Plain text. {username} is the name the user signs in with, and {fullname} their full name.',
    defaultMessage:
      'Plain text. {username} is the name the user signs in with, and {fullname} their full name.',
  },
  defaultGreeting: {
    id: 'Hello {fullname}!',
    defaultMessage: 'Hello {fullname}!',
  },
  showProfile: {
    id: 'Link to their profile',
    defaultMessage: 'Link to their profile',
  },
  showEmail: {
    id: 'Their preferred email',
    defaultMessage: 'Their preferred email',
  },
  showProvider: {
    id: 'What they signed in with',
    defaultMessage: 'What they signed in with',
  },
  showLastLogin: {
    id: 'When they last signed in',
    defaultMessage: 'When they last signed in',
  },
  previewAnonymous: {
    id: 'Preview the sign-in options',
    defaultMessage: 'Preview the sign-in options',
  },
  previewAnonymousDescription: {
    id: 'While editing only: show what a visitor who is not signed in sees.',
    defaultMessage:
      'While editing only: show what a visitor who is not signed in sees.',
  },
});
