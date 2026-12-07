import { adsenseConfig, adsTxtLine, webAdsAllowedOn } from '../../../../web/src/ads/adsense';

describe('AdSense config (web)', () => {
  it('is off until a valid publisher ID is set', () => {
    expect(adsenseConfig({})).toBeNull();
    expect(adsenseConfig({ VITE_ADSENSE_CLIENT: 'pub-1234567890123456' })).toBeNull();
    // An AdMob app ID is not an AdSense publisher ID.
    expect(adsenseConfig({ VITE_ADSENSE_CLIENT: 'ca-app-pub-1234567890123456' })).toBeNull();
  });

  it('loads AdSense with the publisher ID alone, and shows a unit once the slot is set', () => {
    expect(adsenseConfig({ VITE_ADSENSE_CLIENT: ' ca-pub-1234567890123456 ' })).toEqual({
      client: 'ca-pub-1234567890123456',
      slot: null,
    });
    expect(
      adsenseConfig({
        VITE_ADSENSE_CLIENT: 'ca-pub-1234567890123456',
        VITE_ADSENSE_SLOT: '1234567890',
      }),
    ).toEqual({ client: 'ca-pub-1234567890123456', slot: '1234567890' });
  });

  it('writes the ads.txt line Google expects', () => {
    expect(adsTxtLine('ca-pub-1234567890123456')).toBe(
      'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0',
    );
  });
});

describe('where the web bar shows', () => {
  it('follows the app rules', () => {
    expect(webAdsAllowedOn('/')).toBe(true);
    expect(webAdsAllowedOn('/groups/abc')).toBe(true);
    expect(webAdsAllowedOn('/groups/abc/settle')).toBe(false);
  });

  it('never on invite links (the code is in the address) or the account page', () => {
    expect(webAdsAllowedOn('/join')).toBe(false);
    expect(webAdsAllowedOn('/join/ABCD-EFGH')).toBe(false);
    expect(webAdsAllowedOn('/join?code=ABCD-EFGH')).toBe(false);
    expect(webAdsAllowedOn('/account')).toBe(false);
    expect(webAdsAllowedOn('/joined-groups')).toBe(true);
  });
});
