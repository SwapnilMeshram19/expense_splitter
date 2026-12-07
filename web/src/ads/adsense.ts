/**
 * Google AdSense on the website: the web's version of the app's bottom banner (AdMob is app-only).
 * Pure rules here, tested in src/features/ads/__tests__/webAds.test.ts through the shared policy.
 *
 * Switched on by two public values in web/.env (they are in every visitor's page anyway):
 *   VITE_ADSENSE_CLIENT  ca-pub-XXXXXXXXXXXXXXXX  loads AdSense and the site-verification tag
 *   VITE_ADSENSE_SLOT    1234567890               the display unit shown in the bottom bar
 * The client alone is what AdSense's site review needs; add the slot once the site is approved.
 */
import { bannerAllowedOn } from '@/features/ads/adPolicy';

export interface AdSenseConfig {
  client: string;
  /** null until an ad unit exists: AdSense is loaded (for review) but no bar is shown. */
  slot: string | null;
}

const CLIENT = /^ca-pub-\d{16}$/;
const SLOT = /^\d{10}$/;

export function adsenseConfig(env: {
  VITE_ADSENSE_CLIENT?: string;
  VITE_ADSENSE_SLOT?: string;
}): AdSenseConfig | null {
  const client = env.VITE_ADSENSE_CLIENT?.trim() ?? '';
  if (!CLIENT.test(client)) return null;
  const slot = env.VITE_ADSENSE_SLOT?.trim() ?? '';
  return { client, slot: SLOT.test(slot) ? slot : null };
}

/**
 * The app's rules (no Pay / Settle / welcome), plus two web-only ones:
 * - /join: the invite code is in the address, and AdSense reads the page address.
 * - /account: sign-in and account forms.
 */
export function webAdsAllowedOn(pathname: string): boolean {
  const path = pathname.split(/[?#]/)[0]!.replace(/\/+$/, '') || '/';
  if (path === '/join' || path.startsWith('/join/') || path === '/account') return false;
  return bannerAllowedOn(path);
}

/** The ads.txt line for this publisher (served at /ads.txt when AdSense is on). */
export const adsTxtLine = (client: string): string =>
  `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0`;
