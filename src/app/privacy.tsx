import { PRIVACY_URL } from '@/features/legal/contact';
import { LegalDocument } from '@/features/legal/LegalDocument';
import { PRIVACY_EFFECTIVE, PRIVACY_SECTIONS, PRIVACY_SUMMARY } from '@/features/legal/privacy';

/** The privacy policy (Account → Privacy policy): same text as the page Google Play links to. */
export default function PrivacyScreen() {
  return (
    <LegalDocument
      title="Privacy policy"
      effective={PRIVACY_EFFECTIVE}
      summary={PRIVACY_SUMMARY}
      sections={PRIVACY_SECTIONS}
      url={PRIVACY_URL}
    />
  );
}
