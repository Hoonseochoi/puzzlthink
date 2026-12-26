/**
 * The 취업띵크 mark: an OMR answer card whose marked bubble is our black go stone, peeking out with two tilted eyes.
 * Plain SVG, no hooks. `tone` sets the card's outline for a light or a dark surface.
 */
export default function JobMark({ size = 24, uid = 'job', tone = 'light', className = '' }: { size?: number; uid?: string; tone?: 'light' | 'dark'; className?: string }) {
  const edge = tone === 'dark' ? '#f3f0e8' : '#17201e';
  const bubble = (x: number, y: number) => <rect key={`${x}-${y}`} x={x - 2.1} y={y - 3} width="4.2" height="6" rx="2.1" fill="none" stroke="#e4572e" strokeWidth="1.3" />;
  const eye = (dx: number, dy: number) => <rect x={29.4 + dx - 1.25} y={27.6 + dy - 2.4} width="2.5" height="4.8" rx="1.25" transform={`rotate(-24 ${29.4 + dx} ${27.6 + dy})`} fill="#fff" />;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={`${uid}-st`} cx=".34" cy=".28" r=".9"><stop offset="0" stopColor="#6a6d77" /><stop offset=".5" stopColor="#22242b" /><stop offset="1" stopColor="#050507" /></radialGradient>
        <clipPath id={`${uid}-cd`}><rect x="8" y="4" width="32" height="40" rx="5" /></clipPath>
      </defs>
      <g clipPath={`url(#${uid}-cd)`}>
        <rect x="8" y="4" width="32" height="40" fill="#fffdf6" />
        <rect x="8" y="4" width="32" height="7.4" fill="#e4572e" />
        {[17.6, 27.6, 37.6].map((y) => <rect key={y} x="8" y={y - 1} width="3.6" height="2" fill="#17201e" />)}
      </g>
      {[17.6, 27.6, 37.6].flatMap((y) => [17, 24.2, 31.4].map((x) => y === 27.6 && x > 20 ? null : bubble(x, y)))}
      <rect x="8" y="4" width="32" height="40" rx="5" fill="none" stroke={edge} strokeWidth="2.4" />
      <circle cx="29.4" cy="27.6" r="8.4" fill={`url(#${uid}-st)`} stroke="#fffdf6" strokeWidth="1.6" />
      {eye(-1.6, -1.9)}{eye(3, -2.4)}
    </svg>
  );
}
