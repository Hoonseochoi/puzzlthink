"use client";

import { useCallback, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, RotateCcw } from 'lucide-react';
import InlineSteps from '@/components/ui/InlineSteps';
import { type RoundRecord, type Stones, ZERO, compareHands, weightOf } from '@/lib/goldSilverBronze';
import type { GsbCopy } from './copy';
import { CoachStone, GsbChip, GsbStone, scaleArt } from './GsbArt';
import GsbScale, { stoneList } from './GsbScale';
import { BetPad, Burst, ShowdownPanel, StonePicker } from './GsbParts';
import { playChips, playLid, playScale, playStone, playWin } from './sound';

type Step = 'hello' | 'stones' | 'lead' | 'follow' | 'bet' | 'show' | 'fold' | 'notes' | 'kill' | 'done';
const ORDER: Step[] = ['hello', 'stones', 'lead', 'follow', 'bet', 'show', 'notes', 'kill', 'done'];
const COACH_HAND: Stones = { gold: 0, silver: 2, bronze: 1 }; // 5 g

const TEXT = {
  ko: {
    name: '추추', role: '저울방 코치',
    hello: '어서 와요, 저울방에! 나는 저울지기 추추예요. 오늘 밤 이 저울 위에서는 무게는 보여 주고, 색은 숨겨요.',
    stones: '바둑알은 세 가지. 금 3g, 은 2g, 동 1g. 누구나 금 3·은 10·동 20개, 합쳐서 49g과 칩 40개로 시작해요.',
    lead: '이번 판은 내가 선(先)이에요. 5g을 올렸어요. 뭘 올렸는지는 뚜껑 아래 비밀 — 보이는 건 무게 5g뿐이에요.',
    follow: '당신 차례! 선의 무게 ±2g, 그러니까 3~7g 사이로 올려요. 힌트: 금이 많은 쪽이 무게와 상관없이 이겨요. 금 하나(3g)를 넣어 볼까요?',
    bet: '모두 기본 베팅 3칩을 냈어요. 그리고 내가 힛! +3칩을 더 걸었어요. 따라오려면 스테이(콜), 더 올리려면 힛, 포기하려면 다이.',
    win: '공개! 금부터 비교해요. 금이 더 많은 당신이 이겼어요. 내 알은 은 2·동 1, 무게로는 비슷했죠?',
    lose: '공개! 금 → 은 → 동 순서로 비교해요. 이번엔 내가 이겼네요. 무게가 같아도 색이 승부를 가려요.',
    tie: '공개! 금·은·동이 모두 같아 무승부예요. 판돈은 다음 라운드의 승자에게 넘어가요.',
    fold: '다이! 당신의 알은 끝까지 공개되지 않아요. 판돈은 내가 가져가지만, 올린 알이 무엇이었는지는 아무도 몰라요. 이게 정보전의 핵심이에요.',
    notes: '올린 알은 이기든 지든 사라져요. 그리고 누구의 남은 무게든 공개돼요. 49g에서 빼 나가며 상대의 금이 몇 개 남았을지 추리 노트로 세어 봐요. 단, AI 어려움에서는 상대 카운팅을 가려요 — 직접 세거나, 징표·피스 2개로 그 판 동안 열 수 있어요.',
    kill: '마지막 비기, 킬 웨이트! 칩이 앞서 있고 상대의 남은 무게가 6g이라면, 선일 때 9g 이상을 올리세요. 상대는 7g를 못 맞추고 — 게임은 그 자리에서 끝, 칩이 많은 쪽 승리.',
    done: '이제 준비 끝! 최대 2명의 AI와 겨루거나, 친구를 불러 보세요. 칩을 가장 많이 남긴 사람이 이겨요.',
    next: '다음', start: 'AI 어려움 1:1', normal: 'AI 보통으로 연습', again: '처음부터', back: '이전',
  },
  en: {
    name: 'Chuchu', role: 'Weighing room coach',
    hello: 'Welcome to the weighing room! I’m Chuchu, keeper of the scale. Tonight, the weight is shown and the colours are not.',
    stones: 'Three kinds of stone: gold 3 g, silver 2 g, bronze 1 g. Everyone starts with 3 gold, 10 silver and 20 bronze — 49 g — and 40 chips.',
    lead: 'I open this round and put 5 g on the scale. What’s under the lid is secret — all you see is 5 g.',
    follow: 'Your turn! Within ±2 g of the opener: 3–7 g. Hint: more gold wins whatever the weight. Try one gold (3 g)?',
    bet: 'Everyone anted 3. Now I hit: +3 more. Stay (call) to follow, hit to raise, or die to fold.',
    win: 'Reveal! Gold is compared first: you have more, you win. I had 2 silver and 1 bronze — about the same weight, right?',
    lose: 'Reveal! Gold, then silver, then bronze. I win this one: same weight, but colour decides.',
    tie: 'Reveal! Gold, silver and bronze all equal: a tie. The pot goes to the next round’s winner.',
    fold: 'You died! Your stones are never shown. I take the pot, but nobody will ever know what you put. That is the heart of the game.',
    notes: 'Stones on the scale are used up, win or lose. Everyone’s remaining weight is public: count down from 49 g in the notes and guess how much gold they have left. Against the Hard AI the opponents’ counting is covered: count it yourself, or open it for that match with 2 tokens or pieces.',
    kill: 'The last trick: kill weight! Ahead on chips, and their remaining weight is 6 g? Open with 9 g or more. They cannot reach 7 g — the game ends on the spot and the chips stand.',
    done: 'You’re ready! Face up to two AIs, or invite friends. Whoever keeps the most chips wins.',
    next: 'Next', start: 'Hard AI 1:1', normal: 'Practise vs Normal', again: 'From the top', back: 'Back',
  },
};

/** The coach tutorial: one scripted round against 추추, then notes and kill weight. */
export default function GsbTutorial({ t, locale, onPlay }: { t: GsbCopy; locale: string; onPlay: (level: 'hard' | 'normal') => void }) {
  const reduce = useReducedMotion();
  const c = TEXT[locale === 'en' ? 'en' : 'ko'];
  const [step, setStep] = useState<Step>('hello');
  const [pick, setPick] = useState<Stones>({ ...ZERO });
  const [mine, setMine] = useState<Stones | null>(null);
  const go = (s: Step) => setStep(s);
  const idx = ORDER.indexOf(step === 'fold' ? 'show' : step);
  const outcome = mine ? compareHands(mine, COACH_HAND) : 0;
  const rec: RoundRecord | null = mine ? {
    round: 1, leader: 1, weights: [weightOf(mine), 5], seats: [1, 0], hands: [mine, COACH_HAND], outcome: 'showdown',
    winner: outcome > 0 ? 0 : outcome < 0 ? 1 : null, folders: [], pot: 18, carried: 0, bets: [],
  } : null;
  const say = step === 'show' ? (outcome > 0 ? c.win : outcome < 0 ? c.lose : c.tie) : c[step];
  const onRow = useCallback(() => playStone('gold'), []);
  const showLeft = step !== 'hello' && step !== 'stones' && step !== 'notes' && step !== 'kill' && step !== 'done';
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3" data-testid="gsb-tutorial">
      <div className="flex gap-1">{ORDER.map((s, i) => <i key={s} className={`h-1 flex-1 rounded-full ${i <= idx ? 'bg-(--accent)' : 'bg-white/10'}`} />)}</div>
      <div className="flex items-start gap-3">
        <motion.span key={step} initial={reduce ? false : { y: -10, rotate: -8 }} animate={{ y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>
          <CoachStone size={58} mood={step === 'show' && outcome > 0 ? 'happy' : step === 'kill' ? 'wink' : 'open'} />
        </motion.span>
        <AnimatePresence mode="wait">
          <motion.div key={step + String(outcome)} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="relative min-w-0 flex-1 rounded-[14px] rounded-tl-[4px] border border-(--accent)/35 bg-[#17130a]/90 px-3 py-2.5">
            <p className="text-[10px] font-black tracking-[.14em] text-(--accent)">{c.name} · {c.role}</p>
            <p className="mt-1 break-keep text-[13.5px] font-bold leading-[1.55] text-white/90">{say}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative rounded-[18px] border border-[#f2c14e]/15 px-1 pb-1 pt-4" style={{ background: 'radial-gradient(80% 70% at 50% 0%, rgba(255,210,130,.13), transparent 70%), linear-gradient(180deg, #102a35 0%, #0a1a22 70%, #08131a 100%)' }}>
        {step === 'hello' || step === 'stones' ? (
          <div className="flex h-[210px] items-center justify-center gap-5">
            {(['gold', 'silver', 'bronze'] as const).map((col, i) => (
              <motion.div key={col} initial={reduce ? false : { y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: i * 0.15 }} className="flex flex-col items-center gap-1">
                <GsbStone color={col} size={step === 'stones' ? 70 : 60} face={step === 'hello' ? 'happy' : 'open'} />
                {step === 'stones' && <span className="font-mono text-sm font-black text-white/85">{col === 'gold' ? '3g ×3' : col === 'silver' ? '2g ×10' : '1g ×20'}</span>}
              </motion.div>
            ))}
          </div>
        ) : step === 'notes' ? (
          <div className="flex h-[210px] flex-col items-center justify-center gap-2 px-4">
            <p className="font-mono text-[11px] font-black tracking-[.2em] text-white/50">49g − 5g − 9g − 7g = 28g</p>
            <div className="h-3 w-full max-w-[280px] overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-gradient-to-r from-[#8a5a0c] via-[#f2c14e] to-[#fff0b8]" initial={{ width: '100%' }} animate={{ width: `${(28 / 49) * 100}%` }} transition={{ duration: 1.4 }} /></div>
            <div className="mt-2 flex gap-2">{(['gold', 'silver', 'bronze'] as const).map((col, i) => <span key={col} className="flex items-center gap-1 rounded-md bg-black/40 px-2 py-1 font-mono text-sm font-black text-white/85"><GsbStone color={col} size={20} pips={false} />{['0~2', '4~9', '9~18'][i]}</span>)}</div>
          </div>
        ) : step === 'kill' || step === 'done' ? (
          <div className="relative flex h-[210px] items-center justify-center">
            {scaleArt('tk', { width: 230, tilt: -13, left: ['gold', 'gold', 'silver', 'bronze'], right: [], lidRight: false })}
            {step === 'kill' && <motion.span initial={reduce ? false : { scale: 2.2, opacity: 0, rotate: -10 }} animate={{ scale: 1, opacity: 1, rotate: -5 }} transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 14 }} className="absolute top-[40%] rounded-[8px] border-[3px] border-(--accent) bg-black/85 px-3 py-1 font-mono text-lg font-black tracking-[.12em] text-(--accent)">KILL 9g</motion.span>}
          </div>
        ) : (
          <GsbScale
            left={{ weight: showLeft ? 5 : null, stones: step === 'show' ? stoneList(COACH_HAND) : null, label: `${c.name} · ${t.leaderTag}`, glow: rec?.winner === 1 && step === 'show' ? 'win' : null }}
            right={{ weight: step === 'follow' ? weightOf(pick) || null : mine ? weightOf(mine) : null, stones: step === 'follow' ? stoneList(pick) : step === 'fold' ? null : mine ? stoneList(mine) : [], label: t.you, glow: step === 'follow' ? 'turn' : rec?.winner === 0 && step === 'show' ? 'win' : null }}
            range={step === 'follow' ? [3, 7] : null} reveal={step === 'show'} />
        )}
        <Burst burstKey={step === 'show' && outcome > 0 ? 'tw' : null} />
      </div>

      {step === 'show' && rec && <ShowdownPanel rec={rec} names={(s) => (s === 1 ? c.name : t.you)} me={0} t={t} onRow={onRow} />}

      <div className="rounded-[16px] border border-white/10 bg-[#0e0f14]/95 p-2.5">
        {step === 'follow' ? (
          <StonePicker inv={{ gold: 3, silver: 10, bronze: 20 }} range={[3, 7]} value={pick} onChange={(s) => { setPick(s); playStone(s.gold > pick.gold ? 'gold' : 'silver'); }}
            onPlace={() => { setMine(pick); playScale(); window.setTimeout(playChips, 500); go('bet'); }} t={t} />
        ) : step === 'bet' ? (
          <BetPad lb={{ canCheck: false, canBet: false, canCall: true, canRaise: true, canFold: true, toCall: 3, minAmount: 1, maxAmount: 31 }} pot={12} t={t}
            onBet={(b) => { if (b.kind === 'fold') { go('fold'); return; } playLid(); if (mine && compareHands(mine, COACH_HAND) > 0) window.setTimeout(playWin, 2600); go('show'); }} />
        ) : step === 'done' ? (
          <div className="grid gap-2">
            <button type="button" onClick={() => onPlay('hard')} className="flex h-12 items-center justify-center gap-2 rounded-[12px] bg-(--accent) text-[15px] font-black text-(--accent-ink) shadow-[0_0_22px_var(--accent-glow)]">{c.start}<ArrowRight size={16} /></button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onPlay('normal')} className="flex h-11 items-center justify-center rounded-[12px] border border-white/15 bg-white/5 text-[13px] font-bold text-white/80">{c.normal}</button>
              <button type="button" onClick={() => { setPick({ ...ZERO }); setMine(null); go('hello'); }} className="flex h-11 items-center justify-center gap-1 rounded-[12px] border border-white/15 bg-white/5 text-[13px] font-bold text-white/80"><RotateCcw size={14} />{c.again}</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => go(step === 'fold' ? 'notes' : ORDER[idx + 1])} className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-(--accent) text-[15px] font-black text-(--accent-ink)">
            {c.next}<ArrowRight size={16} />
          </button>
        )}
        {(step === 'bet' || step === 'lead') && <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-bold text-white/45"><GsbChip size={12} />{t.anteSay(3)}</p>}
      </div>
    </div>
  );
}

const STEPS = {
  ko: [
    ['49g의 바둑알과 칩 40개', '금 3개(3g)·은 10개(2g)·동 20개(1g). 누구나 같은 주머니로 시작해요. 올린 알은 승패와 상관없이 사라져요.'],
    ['무게는 보여 주고, 색은 숨긴다', '선이 3~12g을 저울에 올리면 무게만 공개돼요. 나머지는 그 무게 ±2g 안에서 올려요.'],
    ['힛 · 스테이 · 다이', '기본 베팅 3칩 뒤 선부터 베팅. 다이하면 내 알은 끝까지 비밀이에요.'],
    ['금 → 은 → 동', '공개하면 금이 많은 쪽, 같으면 은, 그다음 동. 무게는 상관없어요. 누군가 무게를 못 맞추면 끝, 칩이 많은 사람이 승리.'],
  ],
  en: [
    ['49 g of stones and 40 chips', '3 gold (3 g), 10 silver (2 g), 20 bronze (1 g): everyone starts the same. Stones on the scale are used up, win or lose.'],
    ['Weight shown, colours hidden', 'The opener puts 3–12 g on the scale and only the weight is shown. Everyone else puts within ±2 g of it.'],
    ['Hit · Stay · Die', 'Ante 3, then bet from the opener. Fold and your stones stay secret for good.'],
    ['Gold → silver → bronze', 'At the reveal, more gold wins, then silver, then bronze; weight does not matter. When someone cannot make the weight, the most chips wins.'],
  ],
} as const;

/** The entry screen's four tutorial cards. */
export function GsbTutorialSteps({ locale }: { locale: string }) {
  const steps = STEPS[locale === 'en' ? 'en' : 'ko'];
  const visuals = [
    <div key="a" className="flex items-end gap-2"><GsbStone color="gold" size={44} /><GsbStone color="silver" size={38} /><GsbStone color="bronze" size={32} /></div>,
    <div key="b" className="w-[150px]">{scaleArt('ts1', { width: 150, tilt: -6, left: ['gold', 'bronze'], right: [], lidRight: true })}</div>,
    <div key="c" className="flex gap-1.5">{['DIE', 'STAY', 'HIT +3'].map((l, i) => <span key={l} className={`rounded-md px-2 py-1.5 text-[11px] font-black ${i === 2 ? 'bg-(--accent) text-(--accent-ink)' : i === 0 ? 'border border-[#ff8a8a]/40 text-[#ffb3b3]' : 'border border-white/20 text-white/75'}`}>{l}</span>)}</div>,
    <div key="d" className="flex items-center gap-2 font-mono text-sm font-black"><span className="flex items-center gap-1 text-[#ffd76a]"><GsbStone color="gold" size={22} pips={false} />1</span><span className="text-white/40">&gt;</span><span className="flex items-center gap-1 text-[#dfe6f0]"><GsbStone color="silver" size={22} pips={false} />4</span></div>,
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
