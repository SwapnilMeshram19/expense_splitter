/**
 * A tiny inline markup for the legal and help texts, shared by the app (React Native Text), the
 * web app (React) and the static privacy page (HTML generated at build time):
 *
 *   **bold**   [link text](https://… | mailto:… | /path)
 *
 * Dependency-free and without `@/` imports: the web build loads it from web/legal/privacyPage.ts.
 * Links with any other scheme are shown as plain text, never as links.
 */
export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'link'; text: string; href: string };

const TOKEN = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export const isSafeHref = (href: string): boolean =>
  /^(https:\/\/|mailto:)/i.test(href) || (href.startsWith('/') && !href.startsWith('//'));

export function parseInline(source: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of source.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: 'text', text: source.slice(last, at) });
    if (m[1] !== undefined) out.push({ kind: 'bold', text: m[1] });
    else if (m[2] !== undefined && m[3] !== undefined) {
      out.push(
        isSafeHref(m[3]) ? { kind: 'link', text: m[2], href: m[3] } : { kind: 'text', text: m[2] },
      );
    }
    last = at + m[0].length;
  }
  if (last < source.length) out.push({ kind: 'text', text: source.slice(last) });
  return out;
}

/** The same text without markup (accessibility labels, plain-text exports). */
export const plainText = (source: string): string =>
  parseInline(source)
    .map((p) => p.text)
    .join('');
