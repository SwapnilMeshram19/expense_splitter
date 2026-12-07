/**
 * The "What this app does" page (app: /intro, web: /intro): every feature in plain words, one
 * section each, in the order people meet them. One list for both, so the app and the web never
 * describe the app differently. Icons are picked per platform (their icon sets differ).
 *
 * Only what the app really does today. `appOnly` marks what the web version doesn't have yet, so
 * the web page never promises something it can't do.
 */
export type IntroKey =
  | 'groups'
  | 'expenses'
  | 'splits'
  | 'balances'
  | 'settle'
  | 'home'
  | 'currency'
  | 'extras'
  | 'account'
  | 'online'
  | 'web';

export interface IntroPoint {
  text: string;
  /** In the Android app only (for now). */
  appOnly?: boolean;
}

export interface IntroSection {
  key: IntroKey;
  /** One or two words for the jump-to chips at the top. */
  short: string;
  title: string;
  body: string;
  points: readonly IntroPoint[];
}

export const INTRO_TITLE = 'What Expense Splitter does';
export const INTRO_LEAD =
  'Shared costs with friends, flatmates and family: add what each person paid, see who owes whom, and settle up by UPI. Free, in ₹ with lakh and crore, and light on data.';

/** Three facts under the title, as pills. */
export const INTRO_HIGHLIGHTS: readonly string[] = ['Free', 'UPI settle-up', '₹ lakh & crore'];

/** Getting started, in the order it happens. */
export const INTRO_STEPS: readonly { title: string; text: string }[] = [
  { title: 'Make a group', text: 'Name it and add people. Invite them when ready.' },
  { title: 'Add expenses', text: 'Who paid, how much, and how to split it.' },
  { title: 'Settle up', text: 'Pay by UPI or cash, and you’re square.' },
];

export const INTRO_SECTIONS: readonly IntroSection[] = [
  {
    key: 'groups',
    short: 'Groups',
    title: 'Groups for anything',
    body: 'A trip, your flat, office lunches, a family function. Each group has its own people, currency and history.',
    points: [
      { text: 'Add people by name. They don’t need the app to be in a group.' },
      { text: 'Invite them with a link or a code. They join as the person you added.' },
      { text: 'Only the people in a group can see it.' },
    ],
  },
  {
    key: 'expenses',
    short: 'Expenses',
    title: 'Add what you spend',
    body: 'The amount, who paid and who it was for. That’s all it needs.',
    points: [
      { text: 'A category is suggested from the description (food, travel, stay…).' },
      { text: 'Add a note for the details.' },
      { text: 'Attach a photo of the bill.', appOnly: true },
      { text: 'Edit or delete later. Every change is kept in the history.' },
    ],
  },
  {
    key: 'splits',
    short: 'Splits',
    title: 'Split it your way',
    body: 'Equally, by exact amounts, by percentage or by shares, among everyone or only some.',
    points: [
      { text: 'Paise always add up to the total: nothing lost to rounding.' },
      { text: 'Shares are handy for couples or kids: 2 shares, 1 share.' },
    ],
  },
  {
    key: 'balances',
    short: 'Balances',
    title: 'See who owes whom',
    body: 'Balances update as soon as anything is saved, on everyone’s phone.',
    points: [
      { text: 'Debts are simplified to the fewest payments for the whole group.' },
      { text: 'Your total across all groups is on Home.' },
      { text: 'Every add, edit, delete and payment is listed in Activity.', appOnly: true },
    ],
  },
  {
    key: 'settle',
    short: 'UPI',
    title: 'Settle up with UPI',
    body: 'Tap Pay to open your UPI app with the amount filled in. On a computer, scan the QR code with your phone.',
    points: [
      { text: 'Add your UPI ID so friends can pay you in one tap.' },
      { text: 'Paid in cash or by bank transfer? Just record it.' },
      { text: 'Share who owes whom, or ask for money, on WhatsApp.' },
    ],
  },
  {
    key: 'home',
    short: 'Household services',
    title: 'Household services',
    body: 'Milk, newspaper, water cans, a maid or a cook. Mark only the days that were different: the month’s bill is worked out for you.',
    points: [
      { text: 'Price changes, paid leaves and mid-month starts are handled.' },
      { text: 'Post the monthly bill to the group in one tap, split among flatmates.' },
      { text: 'Today’s status is on Home and on the group screen.' },
    ],
  },
  {
    key: 'currency',
    short: 'Currency',
    title: 'Any currency',
    body: 'Rupees by default, with dollars, euros, dirhams and many more for trips abroad. Each group keeps its own currency.',
    points: [
      { text: 'Amounts in different currencies are never added together.' },
      { text: 'A rough value in your home currency is shown alongside.', appOnly: true },
      { text: 'Set a budget for a group and see how much is left.', appOnly: true },
    ],
  },
  {
    key: 'extras',
    short: 'Extras',
    title: 'Less typing, more clarity',
    body: 'Help for the costs that come back every month.',
    points: [
      {
        text: 'Repeating expenses: rent, Wi-Fi, subscriptions added on their date.',
        appOnly: true,
      },
      { text: 'Spending insights by month and category.', appOnly: true },
      { text: 'Export a group as CSV or PDF and share it anywhere.', appOnly: true },
      { text: 'A weekly reminder when you owe or are owed.', appOnly: true },
    ],
  },
  {
    key: 'account',
    short: 'Account',
    title: 'No sign-up to start',
    body: 'You get a private account the first time you open the app. Use it right away.',
    points: [
      { text: 'Save it with Google or email to use it on another phone or the web.' },
      { text: 'Saved accounts keep your groups if you change or lose your phone.' },
    ],
  },
  {
    key: 'online',
    short: 'Online',
    title: 'Always up to date',
    body: 'Changes are saved straight to the server, so everyone sees the same numbers.',
    points: [
      { text: 'If the network drops, a save is retried and never counted twice.' },
      { text: 'Offline you can still look at your groups. Saving needs internet.' },
    ],
  },
  {
    key: 'web',
    short: 'Web',
    title: 'On the web too',
    body: 'Open Expense Splitter in any browser and save your account to see the same groups there.',
    points: [
      { text: 'Groups, expenses, settle up and household services work in the browser.' },
      { text: 'Photos, repeats, insights and budgets are in the Android app.' },
    ],
  },
];
