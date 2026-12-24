/**
 * The 방송 게임 mark (/shows): a small old television whose screen is the PUZZLTHINK face (two tilted pill eyes), under a
 * V antenna. Plain SVG with no hooks and no gradient ids, so server and client components can both draw it any number of
 * times. `tone` sets the outline for a light or a dark surface.
 */
export default function ShowMark({ size = 24, tone = 'light', className = '' }: { size?: number; tone?: 'light' | 'dark'; className?: string }) {
  const ink = tone === 'dark' ? '#f3f0e8' : '#17201e';
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className={className}>
      <path d="M15.5 4.5 24 13.5 32.5 4.5" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="4" y="13" width="40" height="28" rx="8" fill={ink} />
      <rect x="8.5" y="17.5" width="24" height="19" rx="5" fill="#ffd36e" />
      <rect x="17.6" y="21.4" width="3.6" height="8.6" rx="1.8" transform="rotate(-18 19.4 25.7)" fill="#17201e" />
      <rect x="24.6" y="20.6" width="3.6" height="8.6" rx="1.8" transform="rotate(-18 26.4 24.9)" fill="#17201e" />
      <circle cx="38.4" cy="22" r="2.3" fill="#ff5562" />
      <circle cx="38.4" cy="29.4" r="2.3" fill="#7ef0d2" />
      <path d="M13 41.2v2.6M35 41.2v2.6" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
