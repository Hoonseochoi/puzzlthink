"use client";

// EP.2's 관계도: the people of the house and the lines between them, as far as this run has got (the server sends only
// the lines met, each with its latest name). Case lines are solid and change name as the case goes on; side lines
// (곁가지) are dotted, 7 of 9 for an S. Someone outside the case (김씨, 사모님 …) appears with the first line to them.
import type { CaseLink, Character } from '@/lib/missingStudy/types';
import { Portrait } from '../missingStudy/Cast';

const W = 360, H = 330;
/** Where each one sits (the five of the house in a ring, the rest outside it near whom they are tied to). */
const AT: Record<string, [number, number]> = {
  choi: [180, 70], kim: [300, 150], park: [245, 262], son: [115, 262], ahn: [60, 150],
  lee: [55, 40], 'kim-father': [322, 52], madam: [24, 248], manager: [338, 226], brother: [312, 306],
};
const spot = (id: string, i: number): [number, number] => AT[id] ?? [30 + ((i * 70) % 300), 310];

export function RelationMap({ links, people }: { links: CaseLink[]; people: Character[] }) {
  const cast = new Map(people.map((p) => [p.id as string, p]));
  const names: Record<string, string> = Object.assign({}, ...links.map((k) => k.names ?? {}));
  const touched = new Set(links.flatMap((k) => [k.a, k.b]));
  const nodes = [...new Set(['choi', 'kim', 'park', 'son', 'ahn', ...links.flatMap((k) => [k.a, k.b])])].filter((id) => cast.has(id) || names[id]);
  const side = links.filter((k) => k.side);
  const caseLines = links.filter((k) => !k.side);
  const label = (id: string) => cast.get(id)?.name ?? names[id] ?? id;
  return (
    <div>
      <div className="relative mx-auto w-full max-w-[400px]" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          {links.map((k, i) => {
            const [x1, y1] = spot(k.a, i), [x2, y2] = spot(k.b, i);
            const col = k.side ? '#8fd1ff' : k.step > 1 ? '#ffd56a' : 'rgba(255,255,255,.35)';
            if (k.a === k.b) return <g key={k.id}><circle cx={x1} cy={y1 - 30} r="12" fill="none" stroke={col} strokeWidth="1.6" strokeDasharray="4 3" />
              <text x={x1} y={y1 - 46} fontSize="9" fontWeight="800" textAnchor="middle" fill={col} stroke="#1f1914" strokeWidth="3" paintOrder="stroke">{k.name}</text></g>;
            // two lines between the same two (a case line and a side line): bend the side one
            const twin = links.some((o) => o !== k && ((o.a === k.a && o.b === k.b) || (o.a === k.b && o.b === k.a)));
            const mx = (x1 + x2) / 2 + (twin && k.side ? (y2 - y1) * 0.34 : 0), my = (y1 + y2) / 2 - (twin && k.side ? (x2 - x1) * 0.34 : 0);
            // the label: the middle of a case line; a side line's sits nearer its far end, off the case line's name
            const t = k.side ? 0.62 : 0.5, lx = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2, ly = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2;
            return <g key={k.id}>
              <path d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} fill="none" stroke={col} strokeWidth={k.side ? 1.6 : 2.2} strokeDasharray={k.side ? '5 4' : undefined} />
              <text x={lx} y={ly} fontSize="9" fontWeight="800" textAnchor="middle" dominantBaseline="middle" fill={col === 'rgba(255,255,255,.35)' ? 'rgba(255,255,255,.7)' : col} stroke="#1f1914" strokeWidth="3" paintOrder="stroke">{k.name}</text>
            </g>;
          })}
        </svg>
        {nodes.map((id, i) => {
          const [x, y] = spot(id, i);
          const p = cast.get(id);
          return <div key={id} className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${touched.has(id) ? '' : 'opacity-35'}`} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}>
            {p ? <span className="overflow-hidden rounded-full" style={{ boxShadow: `0 0 0 2px ${p.color}` }}><Portrait id={p.id} size={38} /></span>
              : <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-white/10 text-[11px] font-black ring-1 ring-white/25">{label(id).slice(0, 1)}</span>}
            <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-black text-white/75">{label(id)}</span>
          </div>;
        })}
      </div>
      <p className="mb-1.5 mt-3 text-[11px] font-black tracking-[0.2em] text-white/45">사건의 선</p>
      <ul className="space-y-1">{caseLines.map((k) => <li key={k.id} className="flex items-center gap-2 rounded-xl bg-white/[.05] px-3 py-1.5 text-[12px] font-bold ring-1 ring-white/10">
        <span className="shrink-0 text-white/55">{label(k.a)} — {label(k.b)}</span><span className="min-w-0 flex-1 truncate text-right text-[#ffe29a]">{k.name}</span>
        <span className="shrink-0 font-mono text-[10px] text-white/35">{k.step}/{k.steps}</span></li>)}</ul>
      <p className="mb-1.5 mt-3 text-[11px] font-black tracking-[0.2em] text-white/45">곁가지 선 {side.length}/9</p>
      {side.length ? <ul className="space-y-1">{side.map((k) => <li key={k.id} className="flex items-center gap-2 rounded-xl bg-[#8fd1ff]/[.06] px-3 py-1.5 text-[12px] font-bold ring-1 ring-[#8fd1ff]/20">
        <span className="shrink-0 text-white/55">{label(k.a)}{k.a === k.b ? '' : ` ⇢ ${label(k.b)}`}</span><span className="min-w-0 flex-1 truncate text-right text-[#bfe6ff]">{k.name}</span></li>)}</ul>
        : <p className="text-[12px] font-bold text-white/40">아직 이어진 곁가지 선이 없어요.</p>}
    </div>
  );
}
