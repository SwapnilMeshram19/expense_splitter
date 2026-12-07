/**
 * Small per-browser settings in localStorage (the app keeps these in its local profile table).
 * Every access is guarded: storage can be blocked or full, and the page must work without it.
 */
import { hasAcceptedTerms, TERMS_VERSION } from '@/features/legal/terms';

const SELF_NAME = 'es-self-name';
const HOME_SERVICES_HINT = 'es-home-services-hint-hidden';
const TERMS = 'es-terms-accepted';
const KEYS = [SELF_NAME, HOME_SERVICES_HINT, TERMS];

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // not saved: only a convenience
  }
}

/** The name you use in groups (pre-filled when creating or joining one). */
export const getSelfName = (): string => read(SELF_NAME) ?? '';
export const setSelfName = (name: string): void => write(SELF_NAME, name.trim() || null);

/** "Not now" on Home's home-services invitation. */
export const homeServicesHintHidden = (): boolean => read(HOME_SERVICES_HINT) === '1';
export const hideHomeServicesHint = (): void => write(HOME_SERVICES_HINT, '1');

/** The terms version agreed to in this browser (blocked storage: asked each time). */
export const termsAccepted = (): boolean => hasAcceptedTerms(read(TERMS));
export const acceptTerms = (): void => write(TERMS, TERMS_VERSION);

export function clearLocalPrefs(): void {
  KEYS.forEach((k) => write(k, null));
}
