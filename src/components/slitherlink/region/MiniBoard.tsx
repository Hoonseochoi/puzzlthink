import { type Glance, SIZE, THRONE, teamOf } from '@/lib/regionWar';

/** The board in miniature: each cell its region's neon colour, empty cells the dark board, the throne gold-framed. */
export function MiniBoard({ owners, className }: { owners: Glance['owners']; className: string }) {
  const u = 10, m = 2, w = SIZE * u + m * 2;
  return (
    <svg viewBox={`0 0 ${w} ${w}`} className={`block shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,.45)] ${className}`} aria-hidden>
      <rect width={w} height={w} rx="6" fill="#0a0817" stroke="#8f7cff" strokeOpacity=".45" strokeWidth="1" />
      {Array.from({ length: SIZE * SIZE }, (_, i) => {
        const t = teamOf(owners?.[i] ?? null);
        const x = m + (i % SIZE) * u, y = m + Math.floor(i / SIZE) * u;
        return t ? <rect key={i} x={x + 0.9} y={y + 0.9} width={u - 1.8} height={u - 1.8} rx="1.6" fill={t.color} />
          : <circle key={i} cx={x + u / 2} cy={y + u / 2} r=".9" fill="#ffffff" fillOpacity=".22" />;
      })}
      {(() => { const x = m + (THRONE % SIZE) * u, y = m + Math.floor(THRONE / SIZE) * u; return <rect x={x + 0.4} y={y + 0.4} width={u - 0.8} height={u - 0.8} rx="1.8" fill="none" stroke="#ffd36b" strokeWidth="1.1" />; })()}
    </svg>
  );
}
