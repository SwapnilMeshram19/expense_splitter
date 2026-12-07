import { GUIDE_PAGES } from '../guidePages';
import { INTRO_SECTIONS } from '../introSections';

describe('the intro page', () => {
  it('has one section per key, each with something to say', () => {
    const keys = INTRO_SECTIONS.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const s of INTRO_SECTIONS) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.points.length).toBeGreaterThan(0);
    }
  });

  it('introduces household services', () => {
    expect(INTRO_SECTIONS.some((s) => s.key === 'home')).toBe(true);
  });

  it('never promises offline saving (the app is always online)', () => {
    const text = [
      ...INTRO_SECTIONS.flatMap((s) => [s.body, ...s.points.map((p) => p.text)]),
      ...GUIDE_PAGES.flatMap((p) => [p.body, ...p.points.map((x) => x.text)]),
    ].join(' ');
    expect(text).not.toMatch(/works offline|syncs when/i);
  });
});
