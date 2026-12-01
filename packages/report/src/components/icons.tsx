/** The gold chip on the card face; decorative. */
export function ChipIcon() {
  return (
    <svg className="chip" viewBox="0 0 38 28" aria-hidden="true">
      <rect x="0.5" y="0.5" width="37" height="27" rx="5" fill="var(--gold)" opacity="0.9" />
      <path d="M0.5 9.5h12m13 0h12M0.5 18.5h12m13 0h12M12.5 0.5v27M25.5 0.5v27" stroke="var(--card)" strokeOpacity="0.35" fill="none" />
    </svg>
  );
}

/** The chevron that rotates when a category group opens or closes; decorative. */
export function ChevronIcon() {
  return (
    <svg className="chev" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 6l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
