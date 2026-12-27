// The hundred floors of 퍼즐의 탑 at a glance, for the floor-100 tribute columns (killer-tower-100, muna-tower-100).
import type { Loc } from '../masters-kit';

const heat = (n: number) => (n === 1 ? 'rgba(70,211,180,.16)' : n <= 4 ? 'rgba(255,207,63,.28)' : n <= 14 ? 'rgba(255,140,60,.42)' : 'rgba(255,77,94,.62)');

/** The tower: ten rows of ten floors, floor 100 at the top right; each cell shows how many attempts the floor took. */
export function TowerMap({ loc, perFloor }: { loc: Loc; perFloor: readonly number[] }) {
  const ko = loc === 'ko';
  const rows = Array.from({ length: 10 }, (_, k) => 9 - k); // top row = floors 91–100
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="grid grid-cols-10 gap-1">
        {rows.flatMap((r) => Array.from({ length: 10 }, (_, c) => {
          const floor = r * 10 + c + 1, n = perFloor[floor - 1];
          return (
            <div key={floor} title={ko ? `${floor}층 · ${n}번` : `Floor ${floor} · ${n}`} className={`relative flex aspect-square flex-col items-center justify-center rounded-md ${floor % 10 === 0 ? 'ring-1 ring-white/30' : ''}`} style={{ background: heat(n) }}>
              <span className="absolute left-1 top-0.5 font-mono text-[8px] font-bold text-white/45 sm:text-[9px]">{floor}</span>
              <span className={`mt-1.5 font-mono font-black tabular-nums ${n === 1 ? 'text-[11px] text-white/45 sm:text-[12px]' : 'text-[12px] text-white sm:text-[14px]'}`}>{n}</span>
            </div>
          );
        }))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-bold text-white/55">
        {([[1, ko ? '한 번에' : 'first try'], [3, ko ? '2–4번' : '2–4'], [9, ko ? '5–14번' : '5–14'], [30, ko ? '15번 이상' : '15+']] as [number, string][]).map(([n, label]) => (
          <span key={label} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: heat(n) }} />{label}</span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm ring-1 ring-white/30" />{ko ? '10층마다 보스 층' : 'boss floor every 10'}</span>
      </div>
    </div>
  );
}
