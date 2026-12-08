import { bannerAllowedOn, chooseAdUnit, homeAdAfter, withFeedAds } from '../adPolicy';

const TEST_UNIT = 'ca-app-pub-3940256099942544/9214589741';
const REAL_UNIT = 'ca-app-pub-1234567890123456/1234567890';

describe('chooseAdUnit', () => {
  it('always uses the test unit in development, even when a real one is configured', () => {
    expect(chooseAdUnit('development', REAL_UNIT, TEST_UNIT)).toBe(TEST_UNIT);
    expect(chooseAdUnit('development', undefined, TEST_UNIT)).toBe(TEST_UNIT);
  });

  it('uses the configured unit in production', () => {
    expect(chooseAdUnit('production', ` ${REAL_UNIT} `, TEST_UNIT)).toBe(REAL_UNIT);
  });

  it('shows no ad in production when the unit is missing or malformed, never a test ad', () => {
    expect(chooseAdUnit('production', undefined, TEST_UNIT)).toBeNull();
    expect(chooseAdUnit('production', '', TEST_UNIT)).toBeNull();
    // An app ID (tilde) pasted where a unit ID (slash) belongs.
    expect(
      chooseAdUnit('production', 'ca-app-pub-1234567890123456~1234567890', TEST_UNIT),
    ).toBeNull();
  });
});

describe('bannerAllowedOn', () => {
  it('allows ads on ordinary screens', () => {
    for (const path of [
      '/',
      '/activity',
      '/account',
      '/groups/abc',
      '/groups/abc/expenses/new',
      '/groups/abc/household',
      '/intro',
      '/groups/abc/settings',
    ]) {
      expect(bannerAllowedOn(path)).toBe(true);
    }
  });

  it('never shows it where a mis-tap costs money, or on the first-run welcome', () => {
    for (const path of [
      '/settle',
      '/groups/abc/settle',
      '/groups/abc/pay',
      '/groups/abc/pay/',
      '/groups/abc/pay?to=x',
      '/welcome',
    ]) {
      expect(bannerAllowedOn(path)).toBe(false);
    }
  });

  it('only blocks whole path segments', () => {
    expect(bannerAllowedOn('/groups/abc/payments')).toBe(true);
    expect(bannerAllowedOn('/settled')).toBe(true);
  });
});

describe('withFeedAds', () => {
  const feed = (n: number) =>
    withFeedAds(
      Array.from({ length: n }, (_, i) => i + 1),
      () => true,
    ).map((r) => (typeof r === 'number' ? r : 'ad'));

  it('starts after the third entry, then every five, and stops at three', () => {
    const rows = feed(40);
    expect(rows.slice(0, 5)).toEqual([1, 2, 3, 'ad', 4]);
    const before = rows.flatMap((r, i) => (r === 'ad' ? [rows[i - 1]] : []));
    expect(before).toEqual([3, 8, 13]);
  });

  it('is always in between content: never last, and none in a short list', () => {
    expect(feed(0)).toEqual([]);
    expect(feed(3)).toEqual([1, 2, 3]);
    expect(feed(8).at(-1)).toBe(8);
  });

  it('does not count headings, and never follows one', () => {
    const rows = ['H', 'a', 'H', 'b', 'H', 'c', 'H', 'd'];
    const out = withFeedAds(rows, (r) => r !== 'H').map((r) => (typeof r === 'string' ? r : 'ad'));
    expect(out).toEqual(['H', 'a', 'H', 'b', 'H', 'c', 'ad', 'H', 'd']);
  });

  it('gives each ad its own key', () => {
    const ads = withFeedAds(Array(20).fill('x'), () => true).filter((r) => typeof r !== 'string');
    expect(new Set(ads.map((a) => (a as { key: string }).key)).size).toBe(ads.length);
  });
});

it('puts the Home ad after the second group, or the only one', () => {
  expect([1, 2, 7].map(homeAdAfter)).toEqual([1, 2, 2]);
});
