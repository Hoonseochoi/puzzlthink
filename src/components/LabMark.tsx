/**
 * The 게임 연구소 mark: a flask whose mint liquid holds the PUZZLTHINK mark (the red round face with two tilted eyes,
 * as in /icons/icon-192.png and the ORIGINAL tab). The liquid's surface sways, the mark bobs and bubbles rise from it;
 * all of it stops under prefers-reduced-motion (globals.css, .lab-*).
 *
 * Plain SVG with no hooks, so server and client components can both draw it. `uid` keeps the gradient and clip ids
 * unique when the mark appears more than once on a page (a gradient inside a hidden copy would otherwise blank the rest).
 * `tone` sets the glass outline for a light or a dark surface. `still` drops the motion (tiny or decorative copies).
 */
export default function LabMark({ size = 24, uid = 'lab', tone = 'light', still = false, className = '' }: {
  size?: number; uid?: string; tone?: 'light' | 'dark'; still?: boolean; className?: string;
}) {
  const ink = tone === 'dark' ? '#f3f0e8' : '#17201e';
  const glass = tone === 'dark' ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.85)';
  const a = (name: string) => (still ? undefined : name);
  // The flask body (an Erlenmeyer flask): neck 19–29, shoulders slope to a rounded base at y 44.
  const body = 'M19.2 5.5V17.4L8.3 37.4A4.6 4.6 0 0 0 12.4 44.2H35.6A4.6 4.6 0 0 0 39.7 37.4L28.8 17.4V5.5Z';
  // The mark, centred at (24, 34.3) with radius 7.1; eyes placed as in the 192px icon (rotated -24°).
  const cx = 24, cy = 34.3, r = 7.1;
  const eye = (dx: number, dy: number) => {
    const ex = cx + dx * r, ey = cy + dy * r, w = 0.3 * r, h = 0.58 * r;
    return <rect x={ex - w / 2} y={ey - h / 2} width={w} height={h} rx={w / 2} transform={`rotate(-24 ${ex} ${ey})`} fill="#fff" />;
  };
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className={className}>
      <defs>
        <clipPath id={`${uid}-in`}><path d={body} /></clipPath>
        <linearGradient id={`${uid}-liq`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7ef0d2" /><stop offset="1" stopColor="#1fae8f" /></linearGradient>
        <linearGradient id={`${uid}-mk`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5562" /><stop offset="1" stopColor="#d81f30" /></linearGradient>
      </defs>
      <path d={body} fill={glass} />
      <g clipPath={`url(#${uid}-in)`}>
        {/* liquid: a wave twice as wide as the flask slides one period (24) sideways, so the loop is seamless */}
        <path className={a('lab-wave')} fill={`url(#${uid}-liq)`} d="M-24 25.2Q-18 22.6-12 25.2T0 25.2T12 25.2T24 25.2T36 25.2T48 25.2V50H-24Z" />
        <g className={a('lab-bob')}>
          <circle cx={cx} cy={cy} r={r} fill={`url(#${uid}-mk)`} />
          {eye(0.09, -0.28)}{eye(0.6, -0.34)}
        </g>
        <circle className={a('lab-bubble lab-b1')} cx="15.6" cy="39.5" r="1.25" fill="#fff" opacity=".85" />
        <circle className={a('lab-bubble lab-b2')} cx="32.4" cy="40.2" r="1" fill="#fff" opacity=".85" />
        <circle className={a('lab-bubble lab-b3')} cx="28.6" cy="30.2" r=".85" fill="#fff" opacity=".85" />
      </g>
      {/* glass: outline, lip and a highlight on the left shoulder */}
      <path d={body} fill="none" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="16.4" y="3" width="15.2" height="3.6" rx="1.8" fill={ink} />
      <path d="M21.6 9V18.6L13.4 33.6" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
