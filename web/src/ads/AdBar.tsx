/**
 * The bottom ad bar on the website (AdSense), the twin of the app's BottomBanner. Sticky at the
 * bottom of the window, after the footer in the page flow, so it never covers the last content.
 *
 * Off (renders nothing, loads nothing) until VITE_ADSENSE_CLIENT is set, and shows a unit only
 * once VITE_ADSENSE_SLOT is set (see adsense.ts). Unmounted, never hidden, where it mustn't show:
 * on Pay/Settle/Join/Account, and on phones while a text field is focused (the on-screen keyboard
 * would push the bar next to the form's buttons).
 */
import { useEffect, useRef, useState } from 'react';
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

/** True on touch screens while an input, textarea or select has focus. */
function useTypingOnTouch(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && el.matches('input, textarea, select, [contenteditable="true"]');
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => setTyping(false);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);
  return typing;
}

export function AdBar() {
  const [location] = useLocation();
  const typing = useTypingOnTouch();
  const allowed = config !== null && webAdsAllowedOn(location);

  // AdSense loads only on a page where ads may show (never on /join: the code is in the address).
  useEffect(() => {
    if (allowed && config) loadAdSense(config.client);
  }, [allowed]);

  if (!allowed || !config?.slot || typing) return null;
  return <AdUnit client={config.client} slot={config.slot} />;
}

function AdUnit({ client, slot }: { client: string; slot: string }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      // Blocked by an ad blocker or not loaded yet: no ad, nothing else breaks.
    }
  }, []);
  return (
    <aside className="ad-bar" aria-label="Advertisement">
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="horizontal"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
