// The look of an exam's block, drawn from its data (src/content/job/exams.ts): the ground pattern and the emblem.
import type { JobLook } from '@/content/job/exams';

/** The emblem: a small answer grid with one of our stones looking out of it. */
export function ExamMark({ look, uid, size = 96, className = '' }: { look: JobLook; uid: string; size?: number; className?: string }) {
  const { shape, rows } = look.mark, bubble = shape === 'bubble';
  const cw = bubble ? 20 : 28, ch = 28, W = rows[0].length * cw, H = rows.length * ch;
  const box = Math.max(W, H) + 12, ox = (box - W) / 2, oy = (box - H) / 2;
  return (
    <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} aria-hidden="true" className={className}>
      <defs><radialGradient id={`${uid}-s`} cx=".34" cy=".28" r=".9"><stop offset="0" stopColor="#6a6d77" /><stop offset=".5" stopColor="#22242b" /><stop offset="1" stopColor="#050507" /></radialGradient></defs>
      {rows.flatMap((r, y) => [...r].map((c, x) => {
        const cx = ox + (x + 0.5) * cw, cy = oy + (y + 0.5) * ch, k = `${x}${y}`;
        const w = bubble ? 12 : 22, h = 22, rx = bubble ? 6 : 5;
        const cell = <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={rx} fill={c === '#' ? look.ink : 'none'} stroke={c === '?' ? look.hot : look.ink} strokeWidth="2.2" strokeDasharray={c === '?' ? '4 3' : undefined} />;
        if (c === '?') return <g key={k}>{cell}<text x={cx} y={cy + 5.4} textAnchor="middle" fontSize="15" fontWeight="900" fill={look.hot}>?</text></g>;
        if (c !== '@') return <g key={k}>{cell}</g>;
        return (
          <g key={k}>
            <circle cx={cx} cy={cy} r="14.4" fill={`url(#${uid}-s)`} stroke={look.bg} strokeWidth="2.4" />
            {[-3.6, 3.8].map((d) => <rect key={d} x={cx + d - 1.7} y={cy - 6.4} width="3.4" height="7.6" rx="1.7" fill="#fff" transform={`rotate(-20 ${cx + d} ${cy - 2.6})`} />)}
          </g>
        );
      }))}
    </svg>
  );
}

/** Behind the block: faint chalk marks of a blackboard, or the ruled lines of a paper file. Decoration only. */
export function ExamGround({ look, uid }: { look: JobLook; uid: string }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{ color: look.ink }}>
      <defs>
        {look.ground === 'chalk' ? (
          <pattern id={`${uid}-g`} width="260" height="230" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity=".1">
              <circle cx="46" cy="40" r="17" /><circle cx="62" cy="40" r="17" />
              <path d="M150 28h34M176 20l9 8-9 8" /><path d="M214 92h30M214 102h30" />
              <path d="M34 128l18 32H16z" /><path d="M112 96v44h54M118 132l14-14 12 7 18-22" />
              <rect x="196" y="156" width="34" height="34" /><path d="M196 173h34M213 156v34" />
              <path d="M92 196q10-14 20 0t20 0t20 0" />
            </g>
          </pattern>
        ) : (
          <pattern id={`${uid}-g`} width="40" height="28" patternUnits="userSpaceOnUse"><path d="M0 27.5h40" stroke="currentColor" strokeWidth="1" opacity=".09" /></pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid}-g)`} />
      {look.ground === 'file' && <path d="M26.5 0v4000" stroke={look.hot} strokeWidth="1" opacity=".28" />}
    </svg>
  );
}

/** An exam's colours as CSS variables for everything inside its block. */
export const lookVars = (l: JobLook) => ({ '--bg': l.bg, '--ink': l.ink, '--sub': l.sub, '--hot': l.hot, '--onhot': l.onHot, '--card': l.card, '--cink': l.cardInk, '--line': l.line, background: l.bg, color: l.ink }) as React.CSSProperties;
