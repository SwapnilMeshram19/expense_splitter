import { TERMS_URL } from '@/features/legal/contact';
import { LegalDocument } from '@/features/legal/LegalDocument';
import { TERMS_EFFECTIVE, TERMS_SECTIONS, TERMS_SUMMARY } from '@/features/legal/terms';

/** The terms of use (Account → Terms of use, and the tick when creating or joining a group). */
export default function TermsScreen() {
  return (
    <LegalDocument
      title="Terms of use"
      effective={TERMS_EFFECTIVE}
      summary={TERMS_SUMMARY}
      sections={TERMS_SECTIONS}
      url={TERMS_URL}
    />
  );
}
