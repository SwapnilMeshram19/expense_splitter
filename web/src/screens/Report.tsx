/** Report a group, its content or a person in it. Same reasons as the app (/groups/:id/report). */
import { useState } from 'react';
import { Link } from 'wouter';

import { dataStore } from '@/data';
import { useData } from '@/data/hooks';
import { SUPPORT_EMAIL } from '@/features/legal/contact';
import { REPORT_INTRO, REPORT_REASONS, reportMailto } from '@/features/legal/report';

import { hasAccount, useAuth } from '../platform/auth';
import { useScreenOpen } from '../ui/hooks';
import { Card, Icon } from '../ui/kit';

export function ReportScreen({ groupId }: { groupId: string }) {
  useScreenOpen('Report');
  const auth = useAuth();
  const name = useData(() => dataStore().group(groupId)?.group.name ?? null, [groupId]);
  const [copied, setCopied] = useState(false);

  const group = { id: groupId, name: name ?? 'Unknown' };
  const ctx = { platform: 'Web', accountId: hasAccount(auth) ? auth.userId : null };

  // A browser without an email app does nothing on a mailto: link, so the details can be copied.
  const copy = () => {
    const text = `To: ${SUPPORT_EMAIL}\nGroup id: ${groupId}`;
    void navigator.clipboard
      ?.writeText(text)
      .then(() => setCopied(true))
      .catch(() => undefined);
  };

  return (
    <>
      <div className="page-head">
        <Link href={`/groups/${groupId}`} className="icon-btn" aria-label="Back">
          <Icon name="back" />
        </Link>
        <h1 className="grow ellipsis">{name ? `Report “${name}”` : 'Report'}</h1>
      </div>
      <p className="muted">{REPORT_INTRO}</p>

      <Card flush>
        {REPORT_REASONS.map((reason) => (
          <a key={reason.key} href={reportMailto(reason, group, ctx)} className="list-row">
            <span className="tile tile-danger" aria-hidden="true">
              <Icon name="flag" />
            </span>
            <div className="grow">
              <div className="row-title">{reason.title}</div>
              <div className="row-sub">{reason.text}</div>
            </div>
            <Icon name="forward" size={18} />
          </a>
        ))}
      </Card>

      <Card>
        <div className="row">
          <div className="grow">
            <div className="small muted">
              No email app? Write to {SUPPORT_EMAIL} with this group id
            </div>
            <span className="mono">{groupId}</span>
          </div>
          <button type="button" className="btn small secondary" onClick={copy}>
            <Icon name="copy" size={16} /> {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </Card>
    </>
  );
}
