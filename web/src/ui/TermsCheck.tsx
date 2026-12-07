/** "I agree to the Terms of use": starts unticked. The terms open in a new tab, keeping the form. */
export function TermsCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="check-row">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="grow">
        I agree to the{' '}
        <a href="/terms/" target="_blank" rel="noopener">
          Terms of use
        </a>
      </span>
    </label>
  );
}
