/**
 * Where ads may appear and which ad unit to use. Pure: no native module, so it's unit-tested and
 * safe to import anywhere. The web app uses the same route rules (web/src/ads).
 *
 * Placement rules (decided with the user, 8 Dec 2026; replaces the bottom banner):
 * - Ads sit in between the content people scroll through: Home, Activity, a group's expenses and
 *   activity, and Spending. Nothing is anchored to the screen.
 * - Never on forms, Pay, Settle, a group's Balances (Pay buttons) or the first-run welcome: a
 *   mis-tap there costs money, and AdMob/AdSense are strictest about ads near buttons.
 * - In a list: after the 3rd entry, then every 5, at most 3, always with more content below.
 * - No interstitials, app-open or rewarded ads. Family-safe content only.
 */

/** An AdMob ad unit ID (slash, not tilde: tilde is an app ID). */
const AD_UNIT_ID = /^ca-app-pub-\d{16}\/\d{10}$/;

/**
 * Development builds always use the test unit (test ads, no account risk). Production uses the
 * configured unit; a missing or malformed one means no ad, never a crash or a test ad.
 */
export function chooseAdUnit(
  variant: 'development' | 'production',
  configured: string | undefined,
  testUnitId: string,
): string | null {
  if (variant === 'development') return testUnitId;
  const id = configured?.trim();
  return id && AD_UNIT_ID.test(id) ? id : null;
}

/** Paths where an ad never shows (see the rules above). Trailing slashes ignored. */
const NO_BANNER = [/^\/welcome$/, /^\/settle$/, /^\/groups\/[^/]+\/(pay|settle)$/];

/** Whether an ad may show on this path (expo-router pathname or web location). */
export function bannerAllowedOn(pathname: string): boolean {
  const path = pathname.split(/[?#]/)[0]!.replace(/\/+$/, '') || '/';
  return !NO_BANNER.some((re) => re.test(path));
}

const FIRST_AFTER = 3;
const EVERY = 5;
const MAX_ADS = 3;

export interface AdRow {
  kind: 'ad';
  key: string;
}

/**
 * A list's rows with ad rows in between. Only rows that are `entries` count (not date headings),
 * so an ad always follows an entry, never a heading, and is never the last row.
 */
export function withFeedAds<T>(rows: readonly T[], isEntry: (row: T) => boolean): (T | AdRow)[] {
  const out: (T | AdRow)[] = [];
  let entries = 0;
  let ads = 0;
  rows.forEach((row, i) => {
    out.push(row);
    if (!isEntry(row)) return;
    entries += 1;
    const due = entries === FIRST_AFTER + ads * EVERY;
    if (due && ads < MAX_ADS && i < rows.length - 1) {
      ads += 1;
      out.push({ kind: 'ad', key: `ad-${ads}` });
    }
  });
  return out;
}

/** Home is short, so one ad: after the second group, or the only one (more content follows it). */
export const homeAdAfter = (groupCount: number): number => Math.min(2, groupCount);
