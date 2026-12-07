import { SUPPORT_EMAIL } from '../contact';
import { REPORT_REASONS, reportMailto, reportText } from '../report';

const group = { id: 'g-1', name: 'Goa & friends?' };

describe('reporting a group', () => {
  it('has unique reasons', () => {
    expect(new Set(REPORT_REASONS.map((r) => r.key)).size).toBe(REPORT_REASONS.length);
  });

  it('says which group, why and who is reporting', () => {
    const text = reportText(REPORT_REASONS[0]!, group, { platform: 'Web', accountId: 'abc-123' });
    expect(text).toContain(`Reason: ${REPORT_REASONS[0]!.title}`);
    expect(text).toContain('Group id: g-1');
    expect(text).toContain('Account id: abc-123');
  });

  it('keeps special characters in a group name inside the email body', () => {
    const href = reportMailto(REPORT_REASONS[1]!, group, { platform: 'Web', accountId: null });
    expect(href.startsWith(`mailto:${SUPPORT_EMAIL}?subject=`)).toBe(true);
    expect(href.split('?')).toHaveLength(2);
    expect(href.split('&')).toHaveLength(2);
    expect(decodeURIComponent(href)).toContain('Group: Goa & friends?');
    expect(decodeURIComponent(href)).not.toContain('Account id');
  });
});
