import { type Face, FACES, type SideFace, viewsOf } from '@/lib/blockstack';
import { cubeColor } from '@/lib/blockstackIso';
import BlockStackPicture from './BlockStackPicture';

const NAMES: Record<'ko' | 'en', Record<Face, string>> = {
  ko: { top: '위', front: '앞', right: '오른쪽', back: '뒤', left: '왼쪽' },
  en: { top: 'Top', front: 'Front', right: 'Right', back: 'Back', left: 'Left' },
};

/** One view drawn small (server-safe), the same way the game draws it: z = 0 at the bottom of side views. */
export function ViewDrawing({ cells, n, h, top, hidden = false }: { cells: number[]; n: number; h: number; top: boolean; hidden?: boolean }) {
  return (
    <svg viewBox={`-0.1 -0.1 ${n + 0.2} ${h + 0.2}`} className="block w-full" aria-hidden>
      <rect x={-0.1} y={-0.1} width={n + 0.2} height={h + 0.2} rx={0.25} fill="#0d0d14" />
      {cells.map((v, k) => {
        const x = k % n, y = top ? Math.floor(k / n) : h - 1 - Math.floor(k / n);
        if (hidden) return <rect key={k} x={x + 0.12} y={y + 0.12} width={0.76} height={0.76} rx={0.14} fill="#ffffff" opacity={0.06} />;
        return v ? <rect key={k} x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.16} fill={cubeColor(v)} />
          : <circle key={k} cx={x + 0.5} cy={y + 0.5} r={0.08} fill="#ffffff" opacity={0.18} />;
      })}
      {hidden && <text x={n / 2} y={h / 2 + 0.35} textAnchor="middle" fontSize={1} fontWeight={900} fill="#ffffff" opacity={0.45}>?</text>}
    </svg>
  );
}

/**
 * A guide picture: a build in 3D (optional) and its views in a row, labelled. `faces` picks which views to show;
 * `hidden` draws that one as ?.
 */
export default function BlockStackFigure({ n, height, build, locale, faces = FACES, hidden = null, picture = true, theta = 35 }: {
  n: number; height: number; build: number[]; locale: string; faces?: Face[]; hidden?: SideFace | null; picture?: boolean; theta?: number;
}) {
  const views = viewsOf(n, height, build);
  const names = NAMES[locale === 'en' ? 'en' : 'ko'];
  return (
    <div className="rounded-[16px] bg-[radial-gradient(ellipse_at_50%_25%,#24203d,#0e0e15_75%)] p-3">
      {picture && <BlockStackPicture n={n} height={height} build={build} theta={theta} phi={30} className="mx-auto block w-full max-w-[260px]" />}
      <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${faces.length}, minmax(0, 1fr))` }}>
        {faces.map((f) => (
          <div key={f} className="rounded-lg border border-white/10 bg-white/[0.03] p-1">
            <p className="mb-1 text-center text-[10px] font-black text-white/70">{names[f]}</p>
            <ViewDrawing cells={views[f]} n={n} h={f === 'top' ? n : height} top={f === 'top'} hidden={hidden === f} />
          </div>
        ))}
      </div>
    </div>
  );
}
