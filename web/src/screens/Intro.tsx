/**
 * About the app (/intro): everything Expense Splitter does, from the same list as the app's
 * About screen (src/features/onboarding/introSections.ts). A hero, three steps to start, chips
 * that jump to a section, then one card per feature. What only the Android app has is tagged, so
 * the web page never promises something the browser can't do.
 */
import { Link } from 'wouter';

import { dataStore } from '@/data';
import { useData } from '@/data/hooks';
import {
  INTRO_HIGHLIGHTS,
  INTRO_LEAD,
  INTRO_SECTIONS,
  INTRO_STEPS,
  INTRO_TITLE,
  type IntroKey,
} from '@/features/onboarding/introSections';

import { useScreenOpen } from '../ui/hooks';
import { Icon, type IconName } from '../ui/kit';

/** Icon and colour swatch (sw-0…7, as category tiles) per section; same colours as the app. */
const LOOK: Record<IntroKey, { icon: IconName; swatch: number }> = {
  groups: { icon: 'person', swatch: 1 },
  expenses: { icon: 'receipt', swatch: 0 },
  splits: { icon: 'pie', swatch: 2 },
  balances: { icon: 'swap', swatch: 6 },
  settle: { icon: 'rupee', swatch: 2 },
  home: { icon: 'household', swatch: 0 },
  currency: { icon: 'globe', swatch: 1 },
  extras: { icon: 'repeat', swatch: 6 },
  account: { icon: 'lock', swatch: 4 },
  online: { icon: 'cloud', swatch: 2 },
  web: { icon: 'monitor', swatch: 1 },
};

export function IntroScreen() {
  useScreenOpen('About the app');
  const hasGroups = useData(() => dataStore().groups().length > 0);
  const playStore = import.meta.env.VITE_PLAY_STORE_URL;

  return (
    <div className="intro">
      <header className="hero-card">
        <span className="hero-icon" aria-hidden="true">
          <Icon name="check" size={26} />
        </span>
        <h1>{INTRO_TITLE}</h1>
        <p>{INTRO_LEAD}</p>
        <ul className="hero-pills">
          {INTRO_HIGHLIGHTS.map((h) => (
            <li key={h} className="hero-pill">
              <Icon name="check" size={14} /> {h}
            </li>
          ))}
        </ul>
      </header>

      <section aria-labelledby="start">
        <h2 id="start" className="visually-hidden">
          Get started
        </h2>
        <ol className="steps intro-steps">
          {INTRO_STEPS.map((s) => (
            <li key={s.title}>
              <strong>{s.title}</strong>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <nav className="jump" aria-label="Jump to a feature">
        {INTRO_SECTIONS.map((s) => (
          <a key={s.key} href={`#intro-${s.key}`}>
            <Icon name={LOOK[s.key].icon} size={14} /> {s.short}
          </a>
        ))}
      </nav>

      <div className="features">
        {INTRO_SECTIONS.map((s) => (
          <section
            key={s.key}
            id={`intro-${s.key}`}
            className="feature"
            aria-labelledby={`intro-${s.key}-title`}
          >
            <span className={`feature-icon sw-${LOOK[s.key].swatch}`} aria-hidden="true">
              <Icon name={LOOK[s.key].icon} size={22} />
            </span>
            <h3 id={`intro-${s.key}-title`}>{s.title}</h3>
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

      <section className="card intro-help">
        <h2>Questions or ideas?</h2>
        <p className="muted">
          We read every message. Your privacy matters too: see what we keep and why.
        </p>
        <div className="row wrap">
          <Link href="/contact" className="btn secondary">
            <Icon name="mail" size={18} /> Contact us
          </Link>
          <a href="/privacy/" className="btn ghost">
            <Icon name="shield" size={18} /> Privacy policy
          </a>
        </div>
      </section>

      <div className="row wrap">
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
    </div>
  );
}
