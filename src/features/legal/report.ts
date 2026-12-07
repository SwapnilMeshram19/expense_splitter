/**
 * Reporting a group, its content or a person in it (Google Play's user-generated content policy).
 * One list of reasons for the app (/groups/:id/report) and the website (same path).
 *
 * A report is an email the person sends themselves, with the group id filled in: nothing to run or
 * pay for, and support can reply. The group id finds the group; it doesn't let anyone join it.
 */
import { SUPPORT_EMAIL, type MailContext } from './contact';

export type ReportReasonKey = 'abuse' | 'content' | 'scam' | 'illegal' | 'other';

export interface ReportReason {
  key: ReportReasonKey;
  title: string;
  text: string;
}

export const REPORT_REASONS: readonly ReportReason[] = [
  {
    key: 'abuse',
    title: 'Harassment or abuse',
    text: 'Someone is bullying, threatening or insulting people.',
  },
  {
    key: 'content',
    title: 'Offensive content',
    text: 'A name, note or photo that is hateful, sexual or violent.',
  },
  {
    key: 'scam',
    title: 'Scam or fake payment details',
    text: 'Made-up expenses, or payment details that aren’t theirs.',
  },
  {
    key: 'illegal',
    title: 'Illegal or harmful to children',
    text: 'Anything against the law, or that puts a child at risk.',
  },
  { key: 'other', title: 'Something else', text: 'Anything else that shouldn’t be here.' },
];

export const REPORT_INTRO =
  'Choose a reason and your email app opens with the details filled in. People in the group aren’t told.';

export interface ReportedGroup {
  id: string;
  name: string;
}

/** The plain text of a report: the email body, and what "Copy report" copies. */
export function reportText(reason: ReportReason, group: ReportedGroup, ctx: MailContext): string {
  return [
    `Reason: ${reason.title}`,
    '',
    'Which expense, note, photo or person, and what’s wrong? A screenshot helps.',
    '',
    '',
    '',
    '—',
    `Group: ${group.name}`,
    `Group id: ${group.id}`,
    `From: ${ctx.platform}`,
    ...(ctx.accountId ? [`Account id: ${ctx.accountId}`] : []),
  ].join('\n');
}

export function reportMailto(reason: ReportReason, group: ReportedGroup, ctx: MailContext): string {
  const subject = `Report: ${reason.title}`;
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(reportText(reason, group, ctx))}`;
}
