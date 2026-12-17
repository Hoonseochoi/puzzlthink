// 퍼즐의 탑's 100 floors as a small map for articles (the 개발 노트 and the 층별 구성 column): ten rows of ten, floor 1
// bottom left and 100 top right, each cell in its band colour, boss floors filled, challenge floors with a dot.
// Drawn from FLOORS at render time, so it follows src/lib/puzzleTower/floors.ts. Server component, no motion.
import { FLOORS, bandOf, type TowerBand } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, BAND_NAME } from '@/lib/puzzleTower/floorText';

const BANDS: TowerBand[] = ['base', 'normal', 'hard', 'expert', 'hell'];
const ROWS = Array.from({ length: Math.ceil(FLOORS.length / 10) }, (_, r) => FLOORS.slice(r * 10, r * 10 + 10)).reverse();

/** The first and last floor of a band ("1–10"). */
const range = (b: TowerBand) => {
  const fs = FLOORS.filter((f) => bandOf(f.floor) === b).map((f) => f.floor);
  return `${fs[0]}–${fs[fs.length - 1]}`;
};

export default function TowerFloorMap({ locale }: { locale: 'ko' | 'en' }) {
  const en = locale === 'en';
  const label = en
    ? `The ${FLOORS.length} floors of the Puzzle Tower, coloured by band; boss floors are filled and challenge floors carry a dot.`
    : `퍼즐의 탑 ${FLOORS.length}개 층. 구간마다 색이 다르고, 보스 층은 칠한 칸, 도전 과제 층은 점이 찍힌 칸이에요.`;
  return (
    <div role="img" aria-label={label} className="mx-auto w-full max-w-md">
      <div className="grid grid-cols-10 gap-1">
        {ROWS.flat().map((f) => {
          const c = BAND_COLOR[bandOf(f.floor)];
          return (
            <span key={f.floor} className="relative flex aspect-square items-center justify-center rounded-[5px] font-mono text-[10px] font-bold sm:text-[11px]"
              style={f.boss ? { background: c, color: '#0b1038' } : { background: `${c}26`, border: `1px solid ${c}59`, color: '#ffffffcc' }}>
              {f.floor}
              {f.challenge && <span className="absolute right-[3px] top-[3px] h-1 w-1 rounded-full" style={{ background: f.boss ? '#0b1038' : '#ffffff' }} />}
            </span>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[11px] font-bold text-white/60">
        {BANDS.map((b) => (
          <li key={b} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: BAND_COLOR[b] }} />
            {BAND_NAME[locale][b]} {range(b)}
          </li>
        ))}
        <li className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-white" />{en ? 'challenge' : '도전 과제'}</li>
      </ul>
    </div>
  );
}
