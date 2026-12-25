/** The PUZZLTHINK mark (a round face with two tilted eyes, as in /icons/icon-192.png) in the ORIGINAL holo colours, drawn on a violet ground. `uid` keeps the gradient id unique on the page. */
export default function OriginalFace({ size, uid }: { size: number; uid: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe29a" /><stop offset=".42" stopColor="#ffb3dc" /><stop offset=".74" stopColor="#a9d8ff" /><stop offset="1" stopColor="#b49cff" /></linearGradient>
      </defs>
      <ellipse cx="24" cy="38.6" rx="11" ry="2.2" fill="#000" opacity=".28" />
      <circle cx="24" cy="24" r="13.6" fill={`url(#${uid})`} />
      <path d="M13.6 19.4A11.4 11.4 0 0 1 21 13.1" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="23.2" y="16.3" width="4" height="7.8" rx="2" transform="rotate(-24 25.2 20.2)" fill="#1a0f3a" />
      <rect x="30.2" y="15.5" width="4" height="7.8" rx="2" transform="rotate(-24 32.2 19.4)" fill="#1a0f3a" />
    </svg>
  );
}
