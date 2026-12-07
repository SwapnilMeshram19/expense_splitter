/**
 * Where ads may appear and which ad unit to use. Pure: no native module, so it's unit-tested and
 * safe to import anywhere. The web app uses the same route rules (web/src/ads).
 *
 * Placement rules (decided with the user, Dec 2026):
 * - One banner anchored to the bottom of every screen, app and web.
 * - Not where a mis-tap costs money or an account, which is also where AdMob/AdSense are strictest
 *   about ads near buttons: Pay, both Settle screens, and the first-run welcome.
 * - Not while the keyboard is open (app): the banner would jump next to the keys and the form's
 *   buttons, a classic accidental-click placement. This also covers typing a sign-in email/code.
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

/** Paths where the bottom banner never shows (see the rules above). Trailing slashes ignored. */
const NO_BANNER = [/^\/welcome$/, /^\/settle$/, /^\/groups\/[^/]+\/(pay|settle)$/];

/** Whether the bottom banner may show on this path (expo-router pathname or web location). */
export function bannerAllowedOn(pathname: string): boolean {
  const path = pathname.split(/[?#]/)[0]!.replace(/\/+$/, '') || '/';
  return !NO_BANNER.some((re) => re.test(path));
}
