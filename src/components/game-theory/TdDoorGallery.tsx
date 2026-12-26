"use client";

// All ten door themes of 3개의 문, drawn by the game's own art (TdArt) in its own rooms, for readers who never got that
// deep: name, tier, the room it starts at, and how many of the snapshot's runs stood in front of it. Tapping a room opens
// its three doors the theme's way and shows what was behind: two 퍼띵 바둑알 and one 헬 바둑알, drawn here and counted
// nowhere. The rooms' drifting dust is off (ten rooms at once), and reduced motion fades the doors (tdStyle.ts).
import { useState } from 'react';
import { Eye, EyeOff, Hand } from 'lucide-react';
import { PEOPLE_SAW, reached, reachedShare } from '@/content/game-theory/data/three-doors-runs';
import { fmtOneIn, oneIn } from '@/lib/threeDoorsOdds';
import { Door, HellStoneArt, PutStone, THEMES, TIER_COLOR, TdRoom, type DoorTheme } from '@/components/threeDoors/TdArt';
import { TD_CSS } from '@/components/threeDoors/tdStyle';

const GALLERY_CSS = `
.tdg .td-dust{display:none}
.tdg .td-door{will-change:auto;aspect-ratio:100/160}
.tdg .td-floor{height:30%}
`;

/** What each room feels like, one line. */
const LINE: Record<string, [string, string]> = {
  wood: ['누구나 처음 만나는 문이에요. 쇠고리가 달린 묵직한 나무 대문이 옆으로 열려요.', 'The door everyone meets first: heavy planks, an iron ring, and it swings open.'],
  cave: ['횃불도 없는 동굴에 빛나는 문양이 새겨진 돌문이 있어요. 문이 통째로 위로 올라가요.', 'A slab with a glowing rune, deep in a cave. The whole stone lifts.'],
  vault: ['번호판과 손잡이 바퀴가 달린 금고예요. 고르면 바퀴가 먼저 돌아가요.', 'A dial, bolts and a spoked wheel, which spins the moment you pick.'],
  neon: ['비 갠 뒷골목 같은 곳이에요. 네온 간판 아래 유리문이 양옆으로 갈라져요.', 'A back alley of brick and light. The glass splits left and right under the sign.'],
  scifi: ['창밖으로 별이 보이는 우주정거장이에요. 문이 위아래로 갈라져요.', 'Stars behind a round window. The airlock parts up and down.'],
  temple: ['금빛 태양이 새겨진 두 짝 문이에요. 여기부터는 정말 운이 좋은 판만 볼 수 있어요.', 'Two golden leaves share one sun. Only a very lucky run gets to see it.'],
  ice: ['얼음 눈꽃이 박힌 문이에요. 열리는 게 아니라 빛으로 부서져요.', 'A snowflake frozen into the door. It does not open. It shatters into light.'],
  palace: ['황금 테두리를 두른 붉은 두 짝 문이에요. 지금까지 1등만 이 앞에 서 봤어요.', 'Crimson and gold, with a crown on the arch. Only the first place has stood here.'],
  cosmic: ['은하가 소용돌이치는 문이에요. 열리면 문이 돌면서 한 점으로 빨려 들어가요.', 'A galaxy turning inside an arch. It spins shut into a single point.'],
  legend: ['무지개 테두리와 왕관, 그리고 문 한가운데에서 이쪽을 보는 두 눈. 마지막 문이에요.', 'A rainbow rim, a crown, and two eyes looking back at you. The last door there is.'],
};

export default function TdDoorGallery({ en }: { en: boolean }) {
  return (
    <div className="tdg">
      {/* Server-rendered here (the game draws its own in the browser): as raw HTML, or React escapes the quotes in it. */}
      <style dangerouslySetInnerHTML={{ __html: TD_CSS + GALLERY_CSS }} />
      <p className="mb-3 flex items-center justify-center gap-1.5 text-[12.5px] font-bold text-white/60"><Hand size={14} className="text-(--accent)" />{en ? 'Tap a room to open its doors' : '방을 누르면 문이 열려요'}</p>
      <ol className="space-y-4">
        {THEMES.map((t, i) => <Theme key={t.id} t={t} i={i} en={en} />)}
      </ol>
    </div>
  );
}

function Theme({ t, i, en }: { t: DoorTheme; i: number; en: boolean }) {
  const [hell, setHell] = useState<number | null>(null);
  const open = hell !== null;
  const runs = reached(t.from), people = PEOPLE_SAW[t.from], share = reachedShare(t.from);
  const name = t.name[en ? 'en' : 'ko'], color = TIER_COLOR[t.tier];
  const rare = people !== undefined;
  const pct = share >= 10 ? share.toFixed(0) : share >= 1 ? share.toFixed(1) : share >= 0.1 ? share.toFixed(2) : share >= 0.01 ? share.toFixed(3) : share.toFixed(4);
  const seen = people === 0
    ? (en ? 'Nobody has seen this door yet' : '이 문을 본 사람은 아직 아무도 없어요')
    : people === 1 ? (en ? 'Only 1 person has ever seen this door' : '이 문을 본 사람은 지금까지 단 1명')
      : people !== undefined ? (en ? `Only ${people} people have ever seen this door` : `이 문을 본 사람은 지금까지 단 ${people}명`)
        : t.from === 0 ? (en ? 'Every run starts here' : '모든 판이 여기서 시작해요')
          : en ? `${runs.toLocaleString('en-US')} runs got here · ${pct}%` : `${runs.toLocaleString('en-US')}판이 봤어요 · ${pct}%`;
  return (
    <li data-door-theme={t.id} className="overflow-hidden rounded-2xl bg-[#0c0d12]" style={{ boxShadow: `inset 0 0 0 1px ${color}${rare ? '88' : '33'}${rare ? `, 0 0 34px ${color}2e` : ''}` }}>
      <button type="button" aria-pressed={open} onClick={() => setHell(open ? null : Math.floor(Math.random() * 3))}
        aria-label={en ? `${name}: ${open ? 'close' : 'open'} the doors` : `${name} ${open ? '닫기' : '열기'}`}
        className="td-stage block w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70">
        <TdRoom theme={t} />
        <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-black leading-none text-white/90">{en ? `From room ${t.from + 1}` : `${t.from + 1}번째 방부터`}</span>
        <span className="relative mx-auto grid max-w-[420px] grid-cols-3 items-end gap-[3.5%] px-[6%] pb-5 pt-11">
          {[0, 1, 2].map((v) => (
            <Door key={v} theme={t} v={v} state={open ? 'open' : 'idle'} reveal={open} delay={v * 90}
              inside={open ? <span className="relative block w-[64%]"><span className="td-burst" />{v === hell ? <HellStoneArt size={120} className="relative h-auto w-full" /> : <PutStone size={120} className="relative h-auto w-full" />}</span> : null} />
          ))}
        </span>
      </button>
      <div className="px-4 py-3.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-[11px] font-black text-white/40">{String(i + 1).padStart(2, '0')}</span>
          <span className="text-[16.5px] font-black tracking-[-0.02em] text-white/95">{name}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2 py-0.5 text-[9.5px] font-black tracking-[0.08em] text-white/75"><span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />{t.tier}</span>
        </p>
        <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/60">{LINE[t.id][en ? 1 : 0]}</p>
        <p className={`mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-black ${rare ? 'text-(--accent)' : 'text-white/85'}`}>
          {people === 0 ? <EyeOff size={14} /> : <Eye size={14} />}{seen}
          {t.from > 0 && <span className="text-[11.5px] font-bold text-white/45">{people ? `${en ? `${runs} ${runs === 1 ? 'run' : 'runs'}` : `${runs}판`} · ${pct}% · ` : ''}{en ? `odds 1 in ${fmtOneIn(oneIn(t.from), true)}` : `확률 1/${fmtOneIn(oneIn(t.from), false)}`}</span>}
        </p>
      </div>
    </li>
  );
}
