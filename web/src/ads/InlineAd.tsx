/**
 * Ads in between content on the website (AdSense), the twin of the app's InlineAd. Home and a
 * group's expenses only; rules in the shared src/features/ads/adPolicy.ts.
 *
 * Off (renders nothing, loads nothing) until VITE_ADSENSE_CLIENT is set, and shows ads only once
 * VITE_ADSENSE_SLOT is set (see adsense.ts).
 */
import { useEffect } from 'react';
import { useLocation } from 'wouter';

import { adsenseConfig, webAdsAllowedOn } from './adsense';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const config = adsenseConfig(import.meta.env);

let scriptAdded = false;
function loadAdSense(client: string): void {
  if (scriptAdded) return;
  scriptAdded = true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(s);
}

/** Mounted once in App: loads AdSense on pages where ads may show (and for its site review). */
export function AdSenseLoader() {
  const [location] = useLocation();
  // Never on /join: the code is in the address.
  const allowed = config !== null && webAdsAllowedOn(location);
  useEffect(() => {
    if (allowed && config) loadAdSense(config.client);
  }, [allowed]);
  return null;
}

/** True once the site has an ad unit: lists add ads then. */
export const webAdsOn = (): boolean => !!config?.slot;

export function InlineAd() {
  if (!config?.slot) return null;
  return <AdUnit client={config.client} slot={config.slot} />;
}

function AdUnit({ client, slot }: { client: string; slot: string }) {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      // Blocked by an ad blocker or not loaded yet: no ad, nothing else breaks.
    }
  }, []);
  return (
    <aside className="inline-ad" aria-label="Advertisement">
      <span className="small muted">Advertisement</span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="horizontal"
        data-full-width-responsive="false"
      />
    </aside>
  );
}
