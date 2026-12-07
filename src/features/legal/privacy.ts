/**
 * The privacy policy, written once and shown in two forms:
 *   - the app's Privacy screen (src/app/privacy.tsx),
 *   - the static page /privacy/ that the website and Google Play link to, generated from this file
 *     at web build time (web/legal/legalPages.ts), so it works without JavaScript and never
 *     drifts from the app.
 *
 * Text uses the inline markup in ./inline.ts. Dependency-free apart from ./contact.
 * Changing what we collect? Update this, the date, and the Play Data safety answers
 * (docs/play-store.md) together.
 */
import { APP_NAME, PUBLISHER, SUPPORT_EMAIL, WEBSITE_URL } from './contact';

export const PRIVACY_EFFECTIVE = '7 December 2026';

export type PrivacyBlock = { p: string } | { ul: readonly string[] };

export interface PrivacySection {
  id: string;
  heading: string;
  blocks: readonly PrivacyBlock[];
}

/** The short version, shown first. */
export const PRIVACY_SUMMARY: readonly string[] = [
  'We keep only what the app needs to split costs: your groups and what you add to them.',
  'Only the members of a group can see it.',
  'No analytics, and we never sell your data. Ads come from Google (see “Ads” below).',
  'Payments happen in your own UPI or bank app: we never hold money or see your PIN, password or balance. Payment details you add (such as a UPI ID) are stored and shown to your group.',
  'You can delete your account at any time.',
];

const mail = (subject?: string) =>
  `[${SUPPORT_EMAIL}](mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''})`;

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
  {
    id: 'who',
    heading: 'Who we are',
    blocks: [
      {
        p: `${APP_NAME} is published by ${PUBLISHER}. It is the Android app and the website ${WEBSITE_URL.replace('https://', '')}. Contact: ${mail()}.`,
      },
    ],
  },
  {
    id: 'collect',
    heading: 'What we collect and why',
    blocks: [
      {
        ul: [
          '**Your account.** The first time you open the app, or create or join a group on the website, we make an anonymous account: a random id, with no name or email. If you choose to save it, we also keep your email address, or your Google account’s email, name and profile picture. Used to sign you in and keep your groups across devices.',
          '**What you put in groups.** Group names, the names of people in them, expenses (description, amount, date, category, notes, who paid and who shares), payments between members. Used to work out balances and show them to the group.',
          '**Payment details.** Only if added: a UPI ID, payment link, bank account number and bank code (IFSC, IBAN and similar), or the phone number, email or national ID that some countries use as a payment ID. Other members can see them, and use them to pay that person. We don’t use them for anything else, and never share them with advertisers.',
          '**Household services.** The services you track (such as milk or a maid), their prices and schedule, and the days that were different. Used to work out the monthly bill.',
          '**Receipt photos (app).** Only if you attach one to an expense. Stored with the group.',
          '**Notifications (app).** A push token for your phone, so we can tell you about group changes and reminders. You can turn notifications off in the app or in Android settings.',
          '**Ads.** The Android app shows a banner from Google AdMob at the bottom of most screens, and the website shows one from Google AdSense; never on payment screens or while you type. Google’s ad services collect your device’s advertising ID (app), cookies (website), approximate location from your IP address, and how ads are viewed and tapped, to show ads and prevent fraud. Where the law requires it, you’re asked for consent first. You can reset or delete the advertising ID in Android settings, and manage ad personalisation at adssettings.google.com.',
        ],
      },
      {
        p: 'We don’t use analytics, and we don’t sell your data. The app and your browser keep a copy of your groups so they open quickly and you can look at them without internet; signing out removes it.',
      },
    ],
  },
  {
    id: 'see',
    heading: 'Who can see it',
    blocks: [
      {
        p: 'Everything in a group is visible to its members, including people who join later through an invite link. Invite links are valid for 7 days: share them only with people you want in the group.',
      },
    ],
  },
  {
    id: 'providers',
    heading: 'Service providers',
    blocks: [
      {
        ul: [
          'Supabase: database, sign-in and file storage, hosted in Mumbai, India.',
          'Brevo: sends the sign-in code emails.',
          'Google: Google sign-in, Firebase Cloud Messaging (notifications) and AdMob (ads in the app).',
          'Cloudflare: hosts the website.',
          'Google AdSense: ads on the website.',
        ],
      },
      { p: 'Exchange rates come from public rate services; no personal data is sent to them.' },
    ],
  },
  {
    id: 'keep',
    heading: 'How long we keep it',
    blocks: [
      {
        p: 'Until you delete it. Anonymous accounts that are in no group and haven’t been used for 30 days are deleted automatically.',
      },
    ],
  },
  {
    id: 'delete',
    heading: 'Deleting your account',
    blocks: [
      {
        ul: [
          '**In the app:** Account → **Delete my account**.',
          `**On the web or by email:** write to ${mail('Delete my account')} from the email on the account (or tell us the Google account you use, or the account id shown on the Contact page).`,
        ],
      },
      {
        p: 'We delete the account and its personal data within 30 days and confirm by email. Expenses you added to shared groups stay for the other members as part of their records, under the name used in the group.',
      },
      {
        p: `**Deleting some of your data, without deleting your account:** in the app or on the website, you can delete expenses; in the app, you can also clear your payment details and delete payments, receipt photos and household services. For anything else, or to leave a group, write to ${mail('Delete some of my data')} and tell us what to remove. We do it within 30 days.`,
      },
    ],
  },
  {
    id: 'report',
    heading: 'Reporting a group or person',
    blocks: [
      {
        p: `In the app: group settings → **Report group or content**. On the website: the link at the bottom of the group. Or write to ${mail('Report')}. Reports come to us by email; people in the group aren’t told who reported. We may look at the group to check the report, and remove content or accounts.`,
      },
    ],
  },
  {
    id: 'security',
    heading: 'Security',
    blocks: [
      {
        p: 'Data is sent over HTTPS. Each account can only read the groups it belongs to (enforced in the database). Sign-in codes expire quickly and can be used once.',
      },
    ],
  },
  {
    id: 'children',
    heading: 'Children',
    blocks: [{ p: `${APP_NAME} is for people aged 18 and over, and isn’t meant for children.` }],
  },
  {
    id: 'changes',
    heading: 'Changes',
    blocks: [{ p: 'If this policy changes, we’ll update it here and change the date at the top.' }],
  },
  {
    id: 'contact',
    heading: 'Contact',
    blocks: [{ p: `Questions about privacy: ${mail('Privacy question')}.` }],
  },
];
