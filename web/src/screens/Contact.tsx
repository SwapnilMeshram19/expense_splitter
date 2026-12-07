/**
 * Contact & support (/contact): the same topics as the app's Contact screen. Each opens the mail
 * app with the subject, a short prompt and the account id filled in. "Delete my account" is here
 * too (with the privacy page's #delete section, it's the web path Google Play asks for).
 */
import { useState } from 'react';
import { Link } from 'wouter';

import {
  CONTACT_TOPICS,
  PUBLISHER,
  SUPPORT_EMAIL,
  supportMailto,
  type ContactTopicKey,
} from '@/features/legal/contact';

import { hasAccount, useAuth } from '../platform/auth';
import { useScreenOpen } from '../ui/hooks';
import { Card, Icon, type IconName } from '../ui/kit';

const TOPIC_ICONS: Record<ContactTopicKey, IconName> = {
  problem: 'warning',
  idea: 'bulb',
  payment: 'rupee',
  privacy: 'shield',
  delete: 'trash',
};

const DELETE_CONFIRM =
  'Delete your account?\n\nWe’ll delete your account and personal data within 30 days and confirm by email. Expenses you added to shared groups stay for the other members.\n\nYour email app opens with the request filled in: just send it.';

export function ContactScreen() {
  useScreenOpen('Contact & support');
  const auth = useAuth();
  const accountId = hasAccount(auth) ? auth.userId : null;
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (label: string, value: string) => {
    void navigator.clipboard
      ?.writeText(value)
      .then(() => setCopied(label))
      .catch(() => undefined);
  };

  return (
    <>
      <div className="hero-card">
        <span className="hero-icon" aria-hidden="true">
          <Icon name="mail" size={26} />
        </span>
        <h1>We’re here to help</h1>
        <p>
          Pick a topic and your email app opens with the details filled in. A real person reads
          every message.
        </p>
        <a className="hero-pill" href={`mailto:${SUPPORT_EMAIL}`}>
          <Icon name="mail" size={16} /> {SUPPORT_EMAIL}
        </a>
      </div>

      <Card flush>
        {CONTACT_TOPICS.map((topic) => {
          const danger = topic.key === 'delete';
          return (
            <a
              key={topic.key}
              href={supportMailto(topic, { platform: 'Web', accountId })}
              className="list-row"
              onClick={(e) => {
                if (danger && !window.confirm(DELETE_CONFIRM)) e.preventDefault();
              }}
            >
              <span className={`tile ${danger ? 'tile-danger' : 'sw-1'}`} aria-hidden="true">
                <Icon name={TOPIC_ICONS[topic.key]} />
              </span>
              <div className="grow">
                <div className={`row-title${danger ? ' negative' : ''}`}>{topic.title}</div>
                <div className="row-sub">{topic.text}</div>
              </div>
              <Icon name="forward" size={18} />
            </a>
          );
        })}
      </Card>

      <Card>
        {accountId ? (
          <div className="row">
            <div className="grow">
              <div className="small muted">Your account id (not a password)</div>
              <span className="mono">{accountId}</span>
            </div>
            <button
              type="button"
              className="btn small secondary"
              onClick={() => copy('id', accountId)}
            >
              <Icon name="copy" size={16} /> {copied === 'id' ? 'Copied' : 'Copy'}
            </button>
          </div>
        ) : null}
        <div className="row">
          <div className="grow">
            <div className="small muted">Support email</div>
            <strong>{SUPPORT_EMAIL}</strong>
          </div>
          <button
            type="button"
            className="btn small secondary"
            onClick={() => copy('email', SUPPORT_EMAIL)}
          >
            <Icon name="copy" size={16} /> {copied === 'email' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="row wrap">
          <a href="/privacy/">Privacy policy</a>
          <a href="/terms/">Terms of use</a>
          <Link href="/intro">About the app</Link>
        </div>
      </Card>

      <p className="small muted center-text">Expense Splitter by {PUBLISHER}</p>
    </>
  );
}
