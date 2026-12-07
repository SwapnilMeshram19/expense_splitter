import { parseInline } from '../inline';
import { hasAcceptedTerms, TERMS_SECTIONS, TERMS_VERSION } from '../terms';

const all = TERMS_SECTIONS.flatMap((s) => s.blocks.flatMap((b) => ('p' in b ? [b.p] : b.ul)));

describe('terms of use', () => {
  it('must be agreed to again when the version changes', () => {
    expect(hasAcceptedTerms(null)).toBe(false);
    expect(hasAcceptedTerms('2020-01-01')).toBe(false);
    expect(hasAcceptedTerms(TERMS_VERSION)).toBe(true);
  });

  it('bans what Google Play requires and explains reporting', () => {
    const rules = TERMS_SECTIONS.find((s) => s.id === 'rules');
    expect(JSON.stringify(rules)).toMatch(/Child abuse or exploitation/);
    expect(TERMS_SECTIONS.some((s) => s.id === 'report')).toBe(true);
  });

  it('has unique section ids and only safe links', () => {
    const ids = TERMS_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const links = all.flatMap((t) => [...t.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!));
    for (const href of links) expect(parseInline(`[x](${href})`)[0]!.kind).toBe('link');
  });
});
