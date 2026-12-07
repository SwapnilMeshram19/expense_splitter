import { bannerAllowedOn, chooseAdUnit } from '../adPolicy';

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
  it('shows the bottom banner on ordinary screens', () => {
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
