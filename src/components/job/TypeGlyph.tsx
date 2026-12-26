import type { JobTypeId } from '@/content/job/types';

/** A 40×40 line drawing per question type: what the type's board looks like. */
export default function TypeGlyph({ type, size = 40 }: { type: JobTypeId; size?: number }) {
  const ink = '#17201e', red = '#e4572e';
  const stone = (x: number, y: number, r: number, black = true) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={black ? ink : '#fff'} stroke={ink} strokeWidth="1.8" />;
  const art: Record<JobTypeId, React.ReactNode> = {
    syllogism: <><circle cx="20" cy="20" r="15" fill="none" stroke={ink} strokeWidth="2" /><circle cx="20" cy="23" r="9.5" fill="none" stroke={ink} strokeWidth="2" />{stone(20, 25, 4)}</>,
    condition: <>{[7, 20, 33].map((x) => <path key={x} d={`M${x - 5} 31h10`} stroke={ink} strokeWidth="2.4" strokeLinecap="round" />)}{stone(7, 23, 5)}{stone(20, 23, 5, false)}<circle cx="33" cy="23" r="5" fill="none" stroke={red} strokeWidth="1.8" strokeDasharray="2.6 2.2" /></>,
    figure: <>{Array.from({ length: 9 }, (_, i) => <rect key={i} x={5 + (i % 3) * 10.4} y={5 + Math.floor(i / 3) * 10.4} width="9.2" height="9.2" rx="1.6" fill={[0, 4, 5].includes(i) ? ink : i === 8 ? red : '#fff'} stroke={i === 8 ? red : ink} strokeWidth="1.6" />)}</>,
    code: <><path d="M4 12h32M4 28h32" stroke={ink} strokeWidth="2" /><rect x="8" y="7" width="10" height="10" rx="1.5" fill={ink} /><circle cx="28" cy="12" r="5.2" fill="#fff" stroke={ink} strokeWidth="2" /><path d="M13 22.5l6 10h-12z" fill="#fff" stroke={ink} strokeWidth="2" strokeLinejoin="round" /><path d="M28 21.5l6 6.5-6 6.5-6-6.5z" fill={red} /></>,
    sequence: <><path d="M5 31h30" stroke={ink} strokeWidth="2" strokeLinecap="round" />{[[8, 5], [16, 9], [24, 15]].map(([x, h]) => <rect key={x} x={x - 2.6} y={31 - h} width="5.2" height={h} rx="1.4" fill={ink} />)}<rect x="29.4" y="8" width="5.6" height="23" rx="1.4" fill="none" stroke={red} strokeWidth="1.8" strokeDasharray="2.6 2.2" /></>,
    verbal: <><path d="M5 8h22a4 4 0 014 4v8a4 4 0 01-4 4H15l-6 6v-6H5z" fill="#fff" stroke={ink} strokeWidth="2" strokeLinejoin="round" /><path d="M10 14h14M10 18.5h8" stroke={ink} strokeWidth="2" strokeLinecap="round" /><circle cx="31" cy="28" r="6" fill={red} /><path d="M28.6 28l1.8 1.9 3.2-3.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></>,
    math: <><path d="M13 5h14M16 5v11L7 32a3 3 0 002.7 4h20.6a3 3 0 002.7-4L24 16V5" fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><path d="M11 27h18l3 5.6a2 2 0 01-1.8 2.6H9.8A2 2 0 018 32.6z" fill={red} /></>,
    data: <><path d="M5 5v30h30" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" /><rect x="10" y="20" width="5.4" height="12" rx="1" fill={ink} /><rect x="18.5" y="13" width="5.4" height="19" rx="1" fill={red} /><rect x="27" y="24" width="5.4" height="8" rx="1" fill={ink} /></>,
    'ncs-problem': <><rect x="6" y="6" width="28" height="28" rx="4" fill="#fff" stroke={ink} strokeWidth="2" /><path d="M6 15h28M15.3 6v28M24.6 15v19M15.3 24.6H34" stroke={ink} strokeWidth="1.5" /><circle cx="20" cy="19.8" r="2.7" fill="none" stroke={red} strokeWidth="1.9" /><path d="M27.3 27.3l4 4M31.3 27.3l-4 4" stroke={ink} strokeWidth="1.8" strokeLinecap="round" /></>,
    'ncs-math': <><rect x="8" y="4" width="24" height="32" rx="4" fill="#fff" stroke={ink} strokeWidth="2" /><rect x="12" y="8.5" width="16" height="7" rx="1.5" fill={ink} />{[0, 1, 2].flatMap((c) => [0, 1].map((r) => <circle key={`${c}${r}`} cx={14 + c * 6} cy={22 + r * 7} r="2.1" fill={c === 2 && r === 1 ? red : ink} />))}</>,
    'ncs-verbal': <><path d="M9 4h16l7 7v25H9z" fill="#fff" stroke={ink} strokeWidth="2" strokeLinejoin="round" /><path d="M14 16h13M14 21.5h13M14 27h7" stroke={ink} strokeWidth="2" strokeLinecap="round" /><path d="M14 21.5h13" stroke={red} strokeWidth="5" strokeOpacity=".35" /></>,
  };
  return <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">{art[type]}</svg>;
}
