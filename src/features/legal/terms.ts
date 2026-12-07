/**
 * The terms of use, written once for the app's Terms screen and the static page /terms/ (built by
 * web/legal/legalPages.ts). People agree before they create or join a group: Google Play's
 * user-generated content policy requires it, separately from the privacy policy.
 *
 * Text uses the inline markup in ./inline.ts. Dependency-free apart from ./contact.
 */
import { APP_NAME, PUBLISHER, SUPPORT_EMAIL, WEBSITE_URL } from './contact';
import type { PrivacySection } from './privacy';

/**
 * What people agreed to, remembered on their device. Change it only when the terms change in a way
 * people must agree to again: everyone is asked the next time they create or join a group.
 */
export const TERMS_VERSION = '2026-12-07';
export const TERMS_EFFECTIVE = '7 December 2026';

export const TERMS_ERROR = 'Please agree to the Terms of use first.';

export const hasAcceptedTerms = (stored: string | null): boolean => stored === TERMS_VERSION;

export const TERMS_SUMMARY: readonly string[] = [
  'Be honest and respectful: no abuse, hate, sexual or illegal content, and no scams.',
  'You’re responsible for what you add. Everyone in the group can see it.',
  'You can report anything. We can remove content and close accounts.',
  'We do the maths; you make the payments. Check the amount and the person before you pay.',
];

const mail = (subject: string) =>
  `[${SUPPORT_EMAIL}](mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)})`;

export const TERMS_SECTIONS: readonly PrivacySection[] = [
  {
    id: 'agree',
    heading: 'Agreeing to these terms',
    blocks: [
      {
        p: `These terms are between you and ${PUBLISHER}, which publishes ${APP_NAME} (the Android app and ${WEBSITE_URL.replace('https://', '')}). You agree to them before you create or join a group. You must be 18 or older. The [privacy policy](/privacy/) explains what happens to your data.`,
      },
    ],
  },
  {
    id: 'rules',
    heading: 'What isn’t allowed',
    blocks: [
      { p: 'This covers everything you add: names, expenses, notes, photos and payment details.' },
      {
        ul: [
          '**Child abuse or exploitation**, sexual or otherwise, in any form. We remove it, close the account and report it to the authorities.',
          '**Harassment, bullying or threats** against anyone.',
          '**Hate** based on religion, caste, race, ethnicity, nationality, gender, sexual orientation, disability, age or similar.',
          '**Sexual content, graphic violence**, or content that encourages terrorism, suicide or self-harm.',
          '**Scams:** made-up expenses, fake payment screenshots, someone else’s payment details, or pretending to be someone else.',
          '**Anything illegal**, including money laundering, illegal betting, or selling illegal goods.',
          '**Other people’s private information or photos** that they wouldn’t want shared.',
          '**Breaking the service:** spam, viruses, guessing invite codes, or trying to see groups you’re not in.',
        ],
      },
    ],
  },
  {
    id: 'report',
    heading: 'Reporting, and what we do',
    blocks: [
      {
        p: `Report a group, its content or a person from group settings in the app, the link at the bottom of a group on the website, or by writing to ${mail('Report')}. We review reports, and may remove content, close a group, or suspend or close an account. For serious breaches we may act without warning. If you think we got it wrong, write to us.`,
      },
    ],
  },
  {
    id: 'content',
    heading: 'What you add stays yours',
    blocks: [
      {
        p: 'You own what you add. You allow us to store it and show it to the people in your group, only so the service works. Add other people’s names and details only if they’d be fine with it.',
      },
    ],
  },
  {
    id: 'money',
    heading: 'Money',
    blocks: [
      {
        p: `${APP_NAME} is a calculator and record, not a bank, wallet or payment service. Payments happen in your own UPI or bank app, between you and the other person. We can’t stop, check or refund them. Recording a payment here doesn’t move any money. Check the name and amount before paying. Exchange rates are approximate.`,
      },
    ],
  },
  {
    id: 'service',
    heading: 'The service',
    blocks: [
      {
        p: 'The app is free and shows ads. We work to keep it correct and available, but can’t promise it will always be, so keep your own copy of anything important (you can export a group in the app). As far as the law allows, it’s provided as it is, and we’re not responsible for losses from using it, or for disagreements between people in a group. Nothing here limits rights the law gives you that can’t be limited.',
      },
    ],
  },
  {
    id: 'end',
    heading: 'Stopping',
    blocks: [
      {
        p: 'You can stop at any time, and [delete your account](/privacy/#delete). We may change or close the service; if we close it, we’ll try to give you time to save your data.',
      },
    ],
  },
  {
    id: 'changes',
    heading: 'Changes and law',
    blocks: [
      {
        p: 'If these terms change, we’ll update them here and change the date at the top. For important changes, we’ll ask you to agree again. The laws of India apply.',
      },
    ],
  },
  {
    id: 'contact',
    heading: 'Contact',
    blocks: [{ p: `Questions about these terms: ${mail('Terms question')}.` }],
  },
];
