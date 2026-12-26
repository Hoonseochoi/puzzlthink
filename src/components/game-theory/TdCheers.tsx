"use client";

// The 3개의 문 data column's thanks to the ranking's top three (three-doors-real-runs). Who they are stays in the database:
// column_subjects rows td-runs-1st / -2nd / -3rd, read through column_subjects_public like the 고수 칼럼 players. The repo and
// the server HTML hold no nickname, and a place whose row is missing simply reads 「1등」. The odds are worked out from
// ../../content/game-theory/data/three-doors-runs.ts: 26 rooms within 16 runs = 1 in 2,368, 22 within 49 = 1 in 153,
// 20 within 24 = 1 in 139. The comparisons: 11 heads in a row = 1 in 2,048, 7 heads = 1 in 128, three numbers of the 6/45
// lottery (5등) = C(6,3)·C(39,3) / C(45,6) = 1 in 44.6, so 139 / 44.6 = 3.1 times as rare.
import { useEffect, useState } from 'react';
import { PartyPopper } from 'lucide-react';
import { loadColumnSubjects, type ColumnSubject } from '@/lib/columnSubjects';
import { Stone } from '@/components/StoneAvatar';
import { chance } from '@/content/game-theory/data/three-doors-runs';

const SLUGS = ['td-runs-1st', 'td-runs-2nd', 'td-runs-3rd'] as const;
type Rank = 1 | 2 | 3;

function useTopThree(): (ColumnSubject | null)[] {
  const [top, setTop] = useState<(ColumnSubject | null)[]>([null, null, null]);
  useEffect(() => {
    let alive = true;
    loadColumnSubjects().then((m) => { if (alive) setTop(SLUGS.map((s) => m.get(s) ?? null)); });
    return () => { alive = false; };
  }, []);
  return top;
}

/** The stone and nickname beside a place on the podium figure; nothing until (or unless) the database names one. */
export function TdPodiumName({ rank }: { rank: Rank }) {
  const who = useTopThree()[rank - 1];
  if (!who) return null;
  return (
    <span className="mb-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] font-black text-white/85">
      <Stone name={who.nickname} size={18} stone={who.stone} />
      <span className="min-w-0 truncate">{who.nickname}</span>
    </span>
  );
}

const oneIn = (rooms: number, runs: number) => Math.round(100 / chance(rooms, runs)).toLocaleString('en-US');
const ROWS: { rank: Rank; rooms: number; runs: number; ko: string; en: string }[] = [
  { rank: 1, rooms: 26, runs: 16, ko: '동전을 11번 던져 전부 앞면이 나오는 것(1/2,048)보다도 조금 더 어려운 일이에요. 2,400명이 똑같이 16판씩 해야 한 명 나오는 기록이에요.', en: 'A little harder than tossing eleven heads in a row (1 in 2,048). It takes about 2,400 people playing 16 runs each to see one such record.' },
  { rank: 2, rooms: 22, runs: 49, ko: '동전 7번 연속 앞면(1/128)보다 조금 더 어려운 일이에요. 150명이 49판씩 해야 한 명 나와요.', en: 'A little harder than seven heads in a row (1 in 128): about one in 150 people who play 49 runs.' },
  { rank: 3, rooms: 20, runs: 24, ko: '로또 5등(1/45)에 당첨되기보다 세 배쯤 어려운 일이에요. 140명이 24판씩 해야 한 명 나와요.', en: 'A little harder than seven heads in a row (1 in 128): about one in 140 people who play 24 runs.' },
];
const PLACE_EN = ['first place', 'second place', 'third place'];

export default function TdCheers({ en }: { en: boolean }) {
  const top = useTopThree();
  return (
    <div className="rounded-2xl bg-[linear-gradient(140deg,rgba(255,209,92,.16),rgba(255,107,87,.08)_55%,rgba(255,255,255,.03))] p-3.5 ring-1 ring-(--accent)/30 sm:p-5">
      <p className="flex items-center gap-2 text-[15px] font-black tracking-[-0.02em] text-white/95">
        <PartyPopper size={18} className="shrink-0 text-(--accent)" aria-hidden />
        {en ? 'Congratulations to the top three' : '세 분께 축하를 보내요'}
      </p>
      <ol className="mt-3 space-y-2.5">
        {ROWS.map((r) => {
          const who = top[r.rank - 1];
          return (
            <li key={r.rank} className={`rounded-xl px-3.5 py-3 ${r.rank === 1 ? 'bg-black/35 ring-1 ring-(--accent)/45' : 'bg-black/25'}`}>
              <p className="flex min-h-7 min-w-0 items-center gap-2 text-[15px] font-black leading-tight tracking-[-0.02em] text-white/95">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] ${r.rank === 1 ? 'bg-(--accent) text-black/85' : 'bg-white/12 text-white/85'}`}>{r.rank}</span>
                {who && <Stone name={who.nickname} size={24} stone={who.stone} />}
                <span className="min-w-0 break-keep">
                  {en ? `Congratulations, ${who ? who.nickname : PLACE_EN[r.rank - 1]}!` : `${who ? `${who.nickname}님` : `${r.rank}등`}, 축하해요!`}
                </span>
              </p>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px] font-bold text-white/70">
                <span>{en ? `${r.rooms} rooms within ${r.runs} runs` : `${r.runs}판 안에 방 ${r.rooms}개`}</span>
                <span className="rounded-md bg-(--accent)/15 px-1.5 py-0.5 font-mono text-[12.5px] font-black text-(--accent)">{en ? `1 in ${oneIn(r.rooms, r.runs)}` : `1/${oneIn(r.rooms, r.runs)}`}</span>
              </p>
              <p className="mt-1.5 break-keep text-[13.5px] leading-[1.65] text-white/80">{en ? r.en : r.ko}</p>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 break-keep text-[12.5px] leading-[1.6] text-white/55">
        {en ? 'Luck, yes. But only the people who kept opening doors were there to catch it. Thank you for playing.' : '운이 맞아요. 하지만 그 운은 문을 계속 연 사람에게만 찾아와요. 플레이해 주셔서 고마워요.'}
      </p>
    </div>
  );
}
