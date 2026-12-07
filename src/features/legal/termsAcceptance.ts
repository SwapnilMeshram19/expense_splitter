import { appContext } from '@/db/appContext';
import { getSetting, setSetting } from '@/db/repositories/profile';

import { hasAcceptedTerms, TERMS_VERSION } from './terms';

/** This phone's record of the terms version agreed to (the website keeps its own, web/src/platform/prefs.ts). */
const TERMS_KEY = 'terms_accepted';

export const termsAccepted = (): boolean => hasAcceptedTerms(getSetting(appContext, TERMS_KEY));
export const acceptTerms = (): void => setSetting(appContext, TERMS_KEY, TERMS_VERSION);
