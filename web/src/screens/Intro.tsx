/**
 * About the app (/intro): everything Expense Splitter does, from the same list as the app's
 * About screen (src/features/onboarding/introSections.ts). What only the Android app has is
 * tagged, so the web page never promises something the browser can't do.
 */
import { Link } from 'wouter';

import { dataStore } from '@/data';
import { useData } from '@/data/hooks';
import {
  INTRO_LEAD,
  INTRO_SECTIONS,
  INTRO_TITLE,
  type IntroKey,
} from '@/features/onboarding/introSections';

import { useScreenOpen } from '../ui/hooks';
import { Icon, type IconName } from '../ui/kit';

const ICONS: Record<IntroKey, IconName> = {
  groups: 'person',
  expenses: 'receipt',
  splits: 'pie',
  balances: 'swap',
  settle: 'rupee',
  home: 'home',
  currency: 'globe',
  extras: 'repeat',
  account: 'lock',
  online: 'cloud',
  web: 'monitor',
};

export function IntroScreen() {
  useScreenOpen('About the app');
  const hasGroups = useData(() => dataStore().groups().length > 0);
  const playStore = import.meta.env.VITE_PLAY_STORE_URL;

  return (
    <>
      <div className="intro-head">
        <h1>{INTRO_TITLE}</h1>
        <p className="lead muted">{INTRO_LEAD}</p>
      </div>

      <div className="features">
        {INTRO_SECTIONS.map((s) => (
          <section key={s.key} className="feature" aria-labelledby={`intro-${s.key}`}>
            <span className="feature-icon" aria-hidden="true">
              <Icon name={ICONS[s.key]} />
            </span>
            <h3 id={`intro-${s.key}`}>{s.title}</h3>
            <p className="muted">{s.body}</p>
            <ul className="intro-points">
              {s.points.map((p) => (
                <li key={p.text}>
                  <Icon name="check" size={16} />
                  <span>
                    {p.text}
                    {p.appOnly ? <span className="app-only">Android app</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="row wrap" style={{ marginTop: 20 }}>
        {hasGroups ? (
          <Link href="/" className="btn">
            Go to my groups
          </Link>
        ) : (
          <>
            <Link href="/groups/new" className="btn">
              <Icon name="plus" size={18} /> Create a group
            </Link>
            <Link href="/join" className="btn secondary">
              Join with a code
            </Link>
          </>
        )}
        {playStore ? (
          <a className="btn secondary" href={playStore} rel="noopener noreferrer">
            Get the Android app
          </a>
        ) : null}
      </div>
    </>
  );
}
