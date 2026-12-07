/**
 * Builds /privacy/ and /terms/ from the shared texts (src/features/legal) at build time: static
 * pages that work without JavaScript, which is what Google Play's reviewers and
 * crawlers open. Same words as the app's screens, so they can't drift.
 *
 * Loaded by vite.config.ts through Vite's module runner (relative imports only, no `@/`).
 */
import { APP_NAME, SUPPORT_EMAIL } from '../../src/features/legal/contact';
import { parseInline } from '../../src/features/legal/inline';
import {
  PRIVACY_EFFECTIVE,
  PRIVACY_SECTIONS,
  PRIVACY_SUMMARY,
  type PrivacyBlock,
  type PrivacySection,
} from '../../src/features/legal/privacy';
import { TERMS_EFFECTIVE, TERMS_SECTIONS, TERMS_SUMMARY } from '../../src/features/legal/terms';

const escape = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Inline markup to HTML; every piece of text and every href is escaped. */
export function inlineHtml(source: string): string {
  return parseInline(source)
    .map((p) => {
      if (p.kind === 'bold') return `<strong>${escape(p.text)}</strong>`;
      if (p.kind === 'link') return `<a href="${escape(p.href)}">${escape(p.text)}</a>`;
      return escape(p.text);
    })
    .join('');
}

const block = (b: PrivacyBlock): string =>
  'p' in b
    ? `<p>${inlineHtml(b.p)}</p>`
    : `<ul>${b.ul.map((li) => `<li>${inlineHtml(li)}</li>`).join('')}</ul>`;

interface LegalPage {
  title: string;
  description: string;
  effective: string;
  summary: readonly string[];
  sections: readonly PrivacySection[];
}

/** Path on the site (and folder in the build) → page. */
export const legalPages = (): Record<string, string> => ({
  privacy: pageHtml({
    title: 'Privacy policy',
    description: `How ${APP_NAME} handles your data, and how to delete your account.`,
    effective: PRIVACY_EFFECTIVE,
    summary: PRIVACY_SUMMARY,
    sections: PRIVACY_SECTIONS,
  }),
  terms: pageHtml({
    title: 'Terms of use',
    description: `The rules for using ${APP_NAME}.`,
    effective: TERMS_EFFECTIVE,
    summary: TERMS_SUMMARY,
    sections: TERMS_SECTIONS,
  }),
});

function pageHtml(page: LegalPage): string {
  const toc = page.sections.map(
    (s) => `<li><a href="#${escape(s.id)}">${escape(s.heading)}</a></li>`,
  ).join('');
  const sections = page.sections.map(
    (s) =>
      `<section id="${escape(s.id)}"><h2>${escape(s.heading)}</h2>${s.blocks.map(block).join('')}</section>`,
  ).join('\n');
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark light" />
    <meta name="description" content="${escape(page.description)}" />
    <title>${escape(page.title)} · ${escape(APP_NAME)}</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/static.css" />
  </head>
  <body>
    <header class="top"><a class="brand" href="/"><img src="/favicon.svg" alt="" width="24" height="24" /> ${escape(APP_NAME)}</a></header>
    <main>
      <h1>${escape(page.title)}</h1>
      <p class="muted">Effective ${escape(page.effective)}. Applies to the ${escape(APP_NAME)} Android app and website.</p>
      <div class="summary">
        <h2>In short</h2>
        <ul>${page.summary.map((l) => `<li>${inlineHtml(l)}</li>`).join('')}</ul>
      </div>
      <nav class="toc" aria-label="On this page"><ul>${toc}</ul></nav>
${sections}
    </main>
    <footer class="foot">
      <a href="/">Home</a>
      <a href="/intro">About the app</a>
      <a href="/privacy/">Privacy</a>
      <a href="/terms/">Terms</a>
      <a href="/contact">Contact</a>
      <a href="mailto:${escape(SUPPORT_EMAIL)}">${escape(SUPPORT_EMAIL)}</a>
    </footer>
  </body>
</html>
`;
}
