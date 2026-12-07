/**
 * Who publishes the app and how to reach us: one place for the app's Contact screen, the web
 * Contact page, the privacy policy and the Play listing (docs/play-store.md).
 *
 * Dependency-free (no `@/` imports): the web build loads it for the static privacy page.
 */
export const APP_NAME = 'Expense Splitter';
export const PUBLISHER = 'ssoftapp.in';
export const SUPPORT_EMAIL = 'support@ssoftapp.in';
export const WEBSITE_URL = 'https://expense-splitter.ssoftapp.in';
/** Static page (works without JavaScript): the URL given to Google Play. */
export const PRIVACY_URL = `${WEBSITE_URL}/privacy/`;
/** Static page, like the privacy policy. */
export const TERMS_URL = `${WEBSITE_URL}/terms/`;
/** Play's "delete account" web link: the deletion section of the privacy page. */
export const DELETE_ACCOUNT_URL = `${WEBSITE_URL}/privacy/#delete`;

export type ContactTopicKey = 'problem' | 'idea' | 'payment' | 'privacy' | 'delete';

export interface ContactTopic {
  key: ContactTopicKey;
  title: string;
  text: string;
  subject: string;
  /** Opening lines of the email; the person writes below them. */
  prompt: string;
}

export const CONTACT_TOPICS: readonly ContactTopic[] = [
  {
    key: 'problem',
    title: 'Report a problem',
    text: 'Something not working, or a number that looks wrong.',
    subject: 'Problem in Expense Splitter',
    prompt: 'What happened, and what did you expect? A screenshot helps.',
  },
  {
    key: 'idea',
    title: 'Suggest an idea',
    text: 'A feature that would help your group or home.',
    subject: 'Idea for Expense Splitter',
    prompt: 'What would you like the app to do?',
  },
  {
    key: 'payment',
    title: 'UPI or settle-up question',
    text: 'Payments open in your UPI app; we never hold money.',
    subject: 'Settle-up question',
    prompt: 'Which group, and what did you try?',
  },
  {
    key: 'privacy',
    title: 'Privacy question',
    text: 'What we keep, who can see it, or a copy of your data.',
    subject: 'Privacy question',
    prompt: 'Your question:',
  },
  {
    key: 'delete',
    title: 'Delete my account',
    text: 'Removes your account and personal data within 30 days.',
    subject: 'Delete my account',
    prompt:
      'Please delete my Expense Splitter account and its personal data. I understand expenses I added to shared groups stay for the other members.',
  },
];

export const topicByKey = (key: ContactTopicKey): ContactTopic =>
  CONTACT_TOPICS.find((t) => t.key === key)!;

export interface MailContext {
  /** "Android app 1.2.0" or "Web". */
  platform: string;
  /** The account id (a random id, not a secret): lets support find the account. */
  accountId: string | null;
}

/** mailto: link with the subject and a short template filled in. */
export function supportMailto(topic: ContactTopic, ctx: MailContext): string {
  const lines = [
    topic.prompt,
    '',
    '',
    '',
    '—',
    `From: ${ctx.platform}`,
    ...(ctx.accountId
      ? [`Account id: ${ctx.accountId} (helps us find your account; not a password)`]
      : []),
  ];
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(topic.subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}
