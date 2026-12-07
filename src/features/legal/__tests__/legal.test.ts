import { CONTACT_TOPICS, SUPPORT_EMAIL, supportMailto, topicByKey } from '../contact';
import { parseInline, plainText } from '../inline';
import { PRIVACY_SECTIONS, PRIVACY_SUMMARY } from '../privacy';

describe('inline markup', () => {
  it('reads bold and links', () => {
    expect(
      parseInline('Hi **you**, see [the policy](/privacy/) or [mail](mailto:a@b.in).'),
    ).toEqual([
      { kind: 'text', text: 'Hi ' },
      { kind: 'bold', text: 'you' },
      { kind: 'text', text: ', see ' },
      { kind: 'link', text: 'the policy', href: '/privacy/' },
      { kind: 'text', text: ' or ' },
      { kind: 'link', text: 'mail', href: 'mailto:a@b.in' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('never makes a link of an unsafe address', () => {
    for (const href of [
      'javascript:alert(1)',
      'http://x.in',
      '//evil.example',
      'data:text/html,x',
    ]) {
      expect(parseInline(`[x](${href})`).some((p) => p.kind === 'link')).toBe(false);
    }
  });

  it('gives plain text for labels', () => {
    expect(plainText('**A** [b](https://x.in)')).toBe('A b');
  });
});

describe('privacy policy', () => {
  const all = PRIVACY_SECTIONS.flatMap((s) => s.blocks.flatMap((b) => ('p' in b ? [b.p] : b.ul)));

  it('has a deletion section (Google Play links to #delete)', () => {
    expect(PRIVACY_SECTIONS.some((s) => s.id === 'delete')).toBe(true);
  });

  it('has unique section ids', () => {
    const ids = PRIVACY_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('only links to safe addresses', () => {
    const links = all.flatMap((t) => [...t.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!));
    expect(links.length).toBeGreaterThan(0);
    for (const href of links) expect(parseInline(`[x](${href})`)[0]!.kind).toBe('link');
  });

  it('says payment details are stored (Play Data safety: user payment info, phone number)', () => {
    const text = [...PRIVACY_SUMMARY, ...all].join(' ');
    expect(text).toMatch(/bank account number/);
    expect(text).toMatch(/phone number/);
    expect(text).not.toMatch(/never see your bank details/i);
  });

  it('explains partial deletion and reporting', () => {
    expect(all.join(' ')).toMatch(/without deleting your account/);
    expect(PRIVACY_SECTIONS.some((s) => s.id === 'report')).toBe(true);
  });

  it('mentions household services (what the app stores today)', () => {
    expect(all.join(' ')).toMatch(/Household services/);
  });
});

describe('support email', () => {
  it('fills the subject and who is writing', () => {
    const href = supportMailto(topicByKey('delete'), { platform: 'Web', accountId: 'abc-123' });
    expect(href.startsWith(`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20account&body=`)).toBe(
      true,
    );
    const body = decodeURIComponent(href.split('&body=')[1]!);
    expect(body).toContain('From: Web');
    expect(body).toContain('Account id: abc-123');
  });

  it('leaves out the account id when there is none', () => {
    const href = supportMailto(CONTACT_TOPICS[0]!, { platform: 'Web', accountId: null });
    expect(decodeURIComponent(href)).not.toContain('Account id');
  });
});
