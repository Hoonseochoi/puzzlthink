// Static figures for the 운과 확률 articles (3개의 문, 몬티홀 문제): the odds table, the rarity ladder on a log scale,
// the Monty Hall "your door vs the other two" picture, the 100-door version and the 도전하기 card back to the game.
// Server components, plain SVG/HTML; every number is computed from src/lib/threeDoorsOdds.ts at render time.
import { DoorOpen, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { TdCurseStone, TdIconStone, type TdBadgeRooms } from '@/components/threeDoors/TdIcons';
import { MILESTONES, TD_CURSE_STREAK, coinStreak, curseOneIn, fmtOneIn, fmtPercent, oneIn, passedAt, topPercent } from '@/lib/threeDoorsOdds';

const ACC = '#ffcc4d';
const BLUE = '#5aa9ff';
const ICON_ROOMS = [5, 10, 15, 20];

/** Short names for the ladder labels. */
const SHORT: Record<string, [string, string]> = {
  die6: ['주사위 6', 'a six'], dice66: ['더블 6', 'double six'], lotto5: ['로또 5등', 'Lotto 5th'], birthday: ['생일 맞히기', 'a birthday'],
  fullHouse: ['풀하우스', 'full house'], lotto4: ['로또 4등', 'Lotto 4th'], six4: ['6 네 번', 'four sixes'], quads: ['포카드', 'four of a kind'],
  lotto3: ['로또 3등', 'Lotto 3rd'], straightFlush: ['스트레이트 플러시', 'straight flush'], royal: ['로열 플러시', 'royal flush'],
  lotto2: ['로또 2등', 'Lotto 2nd'], lightning: ['1년에 벼락', 'lightning, 1 yr'], pension1: ['연금복권 1등', 'Pension 1st'], lotto1: ['로또 1등', 'Lotto 1st'],
  lotto1x2: ['로또 1등 2주 연속', 'Lotto 1st twice'],
};

/** The odds of getting through each of `rooms`; what a room count first beats goes on a line under its row (phones). */
export function TdOddsTable({ en, rooms }: { en: boolean; rooms: number[] }) {
  const head = en ? ['Rooms', 'Odds', 'Players', 'Coins'] : ['통과한 방', '확률', '상위', '동전'];
  return (
    <table className="w-full border-collapse text-left text-[12.5px] tabular-nums sm:text-[13px]">
      <thead>
        <tr>{head.map((h, i) => <th key={h} scope="col" className={`border-b border-white/15 px-2 py-2 text-[10.5px] font-black tracking-[0.04em] text-(--accent) ${i > 0 ? 'text-right' : ''}`}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rooms.map((n) => {
          const icon = ICON_ROOMS.includes(n);
          const firsts = passedAt(n).map((m) => m[en ? 'en' : 'ko']);
          const bg = icon ? 'bg-(--accent)/[0.09]' : '';
          return [
            <tr key={n} className={`${firsts.length ? '' : 'border-b border-white/[0.06]'} ${bg}`}>
              <th scope="row" className="whitespace-nowrap px-2 py-1.5 font-mono font-black text-white/90">{n}{icon && <span className="ml-1.5 rounded bg-(--accent) px-1 text-[9px] font-black text-black/80">{en ? 'icon' : '아이콘'}</span>}</th>
              <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono font-bold text-[#ffe27a]">{en ? `1 in ${fmtOneIn(oneIn(n), true)}` : `1/${fmtOneIn(oneIn(n), false)}`}</td>
              <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono text-white/70">{fmtPercent(topPercent(n))}%</td>
              <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono text-white/55">{en ? `${coinStreak(n)}×` : `${coinStreak(n)}번`}</td>
            </tr>,
            firsts.length ? (
              <tr key={`${n}-beats`} className={`border-b border-white/[0.06] ${bg}`}>
                <td colSpan={4} className="break-keep px-2 pb-2 pt-0 text-[11.5px] leading-5 text-[#8fc4ff]">↳ {en ? 'now rarer than ' : ''}{firsts.join(en ? '; ' : ' · ')}{en ? '' : '보다 희귀해져요'}</td>
              </tr>
            ) : null,
          ];
        })}
      </tbody>
    </table>
  );
}

/** 1/x on a log scale against rooms passed: a straight line, with everyday odds sitting on it where they belong. */
export function TdRarityLadder({ en }: { en: boolean }) {
  const W = 360, H = 250, L = 36, R = 10, T = 14, B = 34;
  const maxN = 40, maxY = 8; // 10^8
  const x = (n: number) => L + (n / maxN) * (W - L - R);
  const y = (lg: number) => T + (1 - lg / maxY) * (H - T - B);
  const ids = ['die6', 'birthday', 'six4', 'lotto3', 'royal', 'lightning', 'lotto1'];
  const above = new Set(['birthday', 'lotto3', 'lightning', 'lotto1']); // label above-left of its dot, else below-right
  const marks = ids.map((id) => MILESTONES.find((m) => m.id === id)!).map((m) => ({ m, n: Math.log(m.x) / Math.log(1.5), lg: Math.log10(m.x) }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={en ? 'Odds of getting through n rooms, log scale, with everyday odds' : 'n개 방을 통과할 확률(로그 눈금)과 일상의 확률'}>
      {Array.from({ length: maxY + 1 }, (_, k) => (
        <g key={k}>
          <line x1={L} x2={W - R} y1={y(k)} y2={y(k)} stroke="currentColor" strokeOpacity={k === 0 ? 0.35 : 0.07} />
          {k % 2 === 0 && <text x={L - 4} y={y(k) + 3.5} textAnchor="end" fontSize={9.5} fill="currentColor" fillOpacity={0.45}>{(en ? ['1', '100', '10K', '1M', '100M'] : ['1', '100', '1만', '100만', '1억'])[k / 2]}</text>}
        </g>
      ))}
      {[0, 10, 20, 30, 40].map((n) => <text key={n} x={x(n)} y={H - B + 14} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.5}>{n}</text>)}
      <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.45}>{en ? 'rooms passed' : '통과한 방 수'}</text>
      {ICON_ROOMS.map((n) => <g key={n}><line x1={x(n)} x2={x(n)} y1={y(0)} y2={y(n * Math.log10(1.5))} stroke={ACC} strokeOpacity={0.35} strokeDasharray="2 3" /><circle cx={x(n)} cy={y(0)} r={3.2} fill={ACC} /></g>)}
      <line x1={x(0)} y1={y(0)} x2={x(maxN)} y2={y(maxN * Math.log10(1.5))} stroke={ACC} strokeWidth={2.5} strokeLinecap="round" />
      {marks.map(({ m, n, lg }) => {
        const up = above.has(m.id);
        const lx = x(n) + (up ? -6 : 6), ly = y(lg) + (up ? -9 : 15);
        return (
          <g key={m.id}>
            <circle cx={x(n)} cy={y(lg)} r={3.6} fill={BLUE} stroke="#0a0b10" strokeWidth={1.5}><title>{`${m[en ? 'en' : 'ko']}: 1/${fmtOneIn(m.x, en)} ≈ ${n.toFixed(1)}`}</title></circle>
            <text x={lx} y={ly} textAnchor={up ? 'end' : 'start'} fontSize={10} fontWeight={700} fill={BLUE}>{SHORT[m.id][en ? 1 : 0]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Monty Hall: your door keeps 1/3; the other two hold 2/3 together, and opening a goat among them leaves it on one. */
export function MontyGroups({ en }: { en: boolean }) {
  const door = (cx: number, y: number, label: string, open = false) => (
    <g>
      <rect x={cx - 24} y={y} width={48} height={66} rx={10} fill={open ? 'rgba(255,255,255,0.06)' : '#6a3e1c'} stroke={open ? 'rgba(255,255,255,0.25)' : '#b07a45'} strokeWidth={1.5} strokeDasharray={open ? '4 3' : undefined} />
      <text x={cx} y={y + 40} textAnchor="middle" fontSize={open ? 22 : 15} fontWeight={900} fill={open ? '#fff' : '#ffe2b0'}>{label}</text>
    </g>
  );
  const panel = (oy: number, after: boolean) => (
    <g transform={`translate(0 ${oy})`}>
      <text x={8} y={12} fontSize={11.5} fontWeight={900} fill="currentColor" fillOpacity={0.75}>{after ? (en ? 'After the host opens a goat door' : '사회자가 염소 문을 연 뒤') : (en ? 'Right after you pick' : '고른 직후')}</text>
      {door(60, 24, '1')}
      {door(190, 24, after ? '🐐' : '2', after)}
      {door(290, 24, '3')}
      <rect x={28} y={98} width={64} height={22} rx={11} fill={BLUE} fillOpacity={0.18} stroke={BLUE} />
      <text x={60} y={113} textAnchor="middle" fontSize={11.5} fontWeight={900} fill={BLUE}>{en ? 'yours 1/3' : '내 문 1/3'}</text>
      <path d={`M150 96 Q150 104 158 104 L322 104 Q330 104 330 96`} fill="none" stroke={ACC} strokeWidth={1.5} />
      <text x={240} y={122} textAnchor="middle" fontSize={11.5} fontWeight={900} fill={ACC}>{after ? (en ? 'all 2/3 now on door 3' : '2/3가 모두 3번 문으로') : (en ? 'the other two: 2/3' : '나머지 두 문 합쳐 2/3')}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 360 272" className="block h-auto w-full" role="img" aria-label={en ? 'Your door keeps 1/3, the other two doors share 2/3' : '내 문은 1/3, 나머지 두 문은 합쳐서 2/3'}>
      {panel(0, false)}
      <line x1={8} x2={352} y1={138} y2={138} stroke="currentColor" strokeOpacity={0.1} />
      {panel(146, true)}
    </svg>
  );
}

/** The 100-door version: you pick one, the host opens 98 goat doors, one closed door is left. */
export function HundredDoors({ en }: { en: boolean }) {
  const size = 30, gap = 4, cols = 10;
  const mine = 0, left = 73;
  return (
    <svg viewBox={`0 0 ${cols * (size + gap)} ${cols * (size + gap) + 22}`} className="mx-auto block h-auto w-full max-w-[340px]" role="img" aria-label={en ? '100 doors: yours, 98 opened goats and one door left closed' : '문 100개: 내 문, 열린 염소 문 98개, 닫힌 문 1개'}>
      {Array.from({ length: 100 }, (_, i) => {
        const cx = (i % cols) * (size + gap), cy = Math.floor(i / cols) * (size + gap);
        const closed = i === mine || i === left;
        return (
          <g key={i}>
            <rect x={cx} y={cy} width={size} height={size} rx={6} fill={i === mine ? BLUE : i === left ? ACC : 'rgba(255,255,255,0.05)'} fillOpacity={closed ? 0.9 : 1} stroke={closed ? 'none' : 'rgba(255,255,255,0.12)'} />
            {!closed && <text x={cx + size / 2} y={cy + size / 2 + 4.5} textAnchor="middle" fontSize={13}>🐐</text>}
          </g>
        );
      })}
      <text x={0} y={cols * (size + gap) + 14} fontSize={11} fontWeight={800} fill={BLUE}>{en ? '■ your door 1/100' : '■ 내 문 1/100'}</text>
      <text x={cols * (size + gap)} y={cols * (size + gap) + 14} textAnchor="end" fontSize={11} fontWeight={800} fill={ACC}>{en ? '■ the door he left 99/100' : '■ 사회자가 남긴 문 99/100'}</text>
    </svg>
  );
}

/** 도전하기: back to the game, with a line for the article. */
export function TdChallenge({ en, line }: { en: boolean; line?: string }) {
  return (
    <div data-play-game="threeDoors" className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-(--accent)/15 text-(--accent)"><DoorOpen size={22} /></span>
        <div>
          <p className="font-black text-white/90">{en ? 'Three Doors · PUZZLTHINK ORIGINAL' : '3개의 문 · PUZZLTHINK ORIGINAL'}</p>
          <p className="mt-0.5 break-keep text-[12.5px] leading-5 text-white/55">{line ?? (en ? 'Two lucky stones, one hell stone. How far will your luck carry you?' : '퍼띵 바둑알 2개, 헬 바둑알 1개. 내 운은 몇 번째 방까지?')}</p>
        </div>
      </div>
      <Link href="/three-doors" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--accent) px-5 py-2.5 text-sm font-black text-black/85 transition hover:brightness-110"><Play size={14} fill="currentColor" />{en ? 'Take the challenge' : '도전하기'}</Link>
    </div>
  );
}

const ICON_NAME: Record<TdBadgeRooms, [string, string]> = {
  5: ['네잎클로버', 'Four-Leaf Clover'], 10: ['행운의 열쇠', 'Lucky Key'], 15: ['문틈의 별빛', 'Starlight Through the Door'], 20: ['무지개 행운', 'Rainbow Luck'],
};

/** The four lucky icons with the room that earns each and its odds for one run. */
export function TdIconRow({ en }: { en: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {([5, 10, 15, 20] as const).map((r) => (
        <li key={r} className="flex flex-col items-center text-center">
          <TdIconStone id={`gt-td-${r}`} name={ICON_NAME[r][en ? 1 : 0]} size={72} rooms={r} />
          <p className="mt-1.5 break-keep text-[12.5px] font-black text-white/90">{ICON_NAME[r][en ? 1 : 0]}</p>
          <p className="text-[11px] font-bold text-white/50">{en ? `room ${r}` : `${r}번째 방`} · <span className="font-mono text-[#ffe27a]">{en ? `1 in ${fmtOneIn(oneIn(r), true)}` : `1/${fmtOneIn(oneIn(r), false)}`}</span></p>
        </li>
      ))}
    </ul>
  );
}

/** 「지옥의 네잎클로버」 (td-curse): the stone next to its rule, the first door's 헬 five runs in a row, one dot a run. */
export function TdCurseCard({ en }: { en: boolean }) {
  const name = en ? 'Hell Clover' : '지옥의 네잎클로버';
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#ff2448]/25 bg-[#ff2448]/[.06] px-5 py-4 sm:flex-row sm:gap-5">
      <TdCurseStone id="gt-td-curse" name={name} size={80} />
      <div className="min-w-0 text-center sm:text-left">
        <p className="text-[15px] font-black text-white/90">{name}</p>
        <p className="mt-0.5 break-keep text-[12.5px] font-bold text-white/60">
          {en ? `Out at the first door, ${TD_CURSE_STREAK} ranked runs in a row` : `랭킹 판에서 첫 번째 문 헬, ${TD_CURSE_STREAK}판 연속`}
          {' · '}<span className="font-mono text-[#ff8a9c]">{en ? `1 in ${curseOneIn()}` : `1/${curseOneIn()}`}</span>
        </p>
        <ol aria-hidden className="mt-2.5 flex items-center justify-center gap-1.5 sm:justify-start">
          {Array.from({ length: TD_CURSE_STREAK }, (_, i) => (
            <li key={i} className="flex flex-col items-center gap-0.5">
              <span className="grid size-6 place-items-center rounded-full bg-[#ff2448]/80 text-[10px] font-black text-white">1/3</span>
              <span className="text-[9.5px] font-bold text-white/40">{en ? `run ${i + 1}` : `${i + 1}판`}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
