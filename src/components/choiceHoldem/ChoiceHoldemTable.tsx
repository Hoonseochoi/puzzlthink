"use client";

// The 초이스 홀덤 table, phone first (375 px portrait): the opponent across the felt, the pot, the shared cards and
// the split in the middle, my cards near the thumb, the odds strip and the controls at the bottom.
// Cards reveal on a timer: the three shared cards one by one, the split's face-down card when it changes hands,
// and the opponent's cards at the showdown, the second one a beat after the first.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Eye, Minus, Plus } from 'lucide-react';
import { type ChAction, type ChSeat, type ChState, anteFor, chHand, chPot, chView, nextAnteRound } from '@/lib/choiceHoldem';
import { CH_PERSONAS, type ChPersonaId } from '@/lib/choiceHoldemAi';
import { Stone } from '../StoneAvatar';
import { useMyNickname } from '../PieceStone';
import { PersonaBubble, type PersonaSay } from '../ui/AiPersona';
import { ChCard, Chip, ChipStack, type Mood, PersonaStone } from './ChArt';
import ChOdds from './ChOdds';
import type { ChCopy } from './copy';
import { personaCopy } from './personas';
import { playCard, playChips, playSplit } from './sound';

export type TableProps = {
  s: ChState;
  me: ChSeat;
  persona: ChPersonaId;
  t: ChCopy;
  locale: string;
  onAction: (a: ChAction) => void;
  say: PersonaSay;
  mood: Mood;
  thinking: boolean;
  oddsOn: boolean;
  onOdds: () => void;
};

/** "1·2·3·4 — 5 for a straight" / "pair of 4s so far" for my four known cards before the split. */
function partialName(cards: number[], t: ChCopy, en: boolean) {
  const count = [0, 0, 0, 0, 0, 0];
  cards.forEach((v) => { count[v] += 1; });
  const by = (n: number) => [5, 4, 3, 2, 1].filter((v) => count[v] === n);
  if (by(4).length) return t.handName('four', by(4));
  if (by(3).length) return t.handName('triple', by(3));
  if (by(2).length >= 2) return t.handName('twoPair', by(2));
  if (by(2).length) return t.handName('pair', by(2));
  const missing = [1, 2, 3, 4, 5].find((v) => !count[v]);
  return en ? `a ${missing} makes a straight` : `${missing}${missing === 1 || missing === 3 ? '이' : '가'} 오면 스트레이트`;
}

function useRevealClock(s: ChState) {
  // 0 = nothing yet … 3 = everything of this moment shown. Keyed by round + phase.
  const [step, setStep] = useState(3);
  const key = `${s.round}-${s.phase}`;
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    last.current = key;
    const isShow = s.phase === 'showdown';
    const isDeal = s.phase === 'bet1' || (s.phase === 'split' && s.events.length <= 1);
    if (!isShow && !isDeal) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new round / showdown restarts its reveal
    setStep(0);
    const gaps = isShow ? [450, 1050, 1700] : [380, 760, 1140];
    const ids = gaps.map((ms, i) => window.setTimeout(() => { setStep(i + 1); playCard(); }, ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [key, s.phase, s.events.length]);
  return step;
}

export default function ChoiceHoldemTable({ s, me, persona, t, locale, onAction, say, mood, thinking, oddsOn, onOdds }: TableProps) {
  const en = locale === 'en';
  const reduce = useReducedMotion();
  const opp: ChSeat = me === 0 ? 1 : 0;
  const p = CH_PERSONAS[persona];
  const pc = personaCopy(persona, locale);
  const name = en ? p.nameEn : p.name;
  const myNick = useMyNickname();
  const view = useMemo(() => chView(s, me), [s, me]);
  const step = useRevealClock(s);
  const showdown = s.phase === 'showdown';
  const ended = s.phase === 'showdown' || s.phase === 'folded';
  const myTurn = s.toAct === me;
  const sp = s.split;
  const amFirst = s.first === me;
  const last = s.log[s.log.length - 1];
  const dealing = (s.phase === 'bet1' || s.phase === 'split') && step < 3 && s.events.length <= 1;

  // Chip sounds when bets move.
  const potNow = chPot(s);
  const prevPot = useRef(potNow);
  useEffect(() => { if (potNow > prevPot.current) playChips(); prevPot.current = potNow; }, [potNow]);
  const prevSplit = useRef(sp?.up ?? null);
  useEffect(() => { if ((sp?.up ?? null) !== null && prevSplit.current === null) playSplit(); prevSplit.current = sp?.up ?? null; }, [sp?.up]);

  // The pot shown: during a showdown it is the pot that was played (the chips already moved in the state).
  const pot = ended && last ? last.pot : potNow;
  const bets: [number, number] = ended && last ? [0, 0] : [s.bet[0], s.bet[1]];
  const resultShown = !showdown || step >= 3;

  // Opponent's cards as I see them: known ones face up (marked), the rest backs until the showdown reveals them.
  const oppCards = s.priv[opp];
  const knownIds = new Set<number>();
  if (sp && amFirst) sp.cards.forEach((c) => knownIds.add(c.id));
  if (sp && sp.up !== null) knownIds.add(sp.cards[sp.up].id);
  const revealOpp = (i: number) => showdown && (i === 0 ? step >= 1 : step >= 2);

  const myHand = s.priv[me].length === 2 ? chHand(s.priv[me].map((c) => c.v), s.shared.map((c) => c.v)) : null;
  const oppHand = showdown && last?.hands ? last.hands[opp] : null;
  const myLabel = myHand ? t.handName(myHand.cat, myHand.nums) : s.priv[me].length ? partialName([...s.priv[me], ...s.shared].map((c) => c.v), t, en) : '';
  const winner = ended ? last?.winner ?? null : null;
  const carried = ended && last?.end === 'carry';

  // Ante rise notice at the first round of a new level.
  const anteUp = s.round > 1 && anteFor(s.round) > anteFor(s.round - 1) && s.phase === 'bet1' && s.events.length <= 2;
  const toNextAnte = nextAnteRound(s.round) - s.round;

  // My split choice (as the 선): which card goes face up.
  const [pickUp, setPickUp] = useState<0 | 1 | null>(null);
  useEffect(() => { setPickUp(null); }, [s.round, s.phase]); // eslint-disable-line react-hooks/set-state-in-effect -- a new split starts unpicked

  // Raise tray.
  const [raising, setRaising] = useState(false);
  const range = view.raise;
  const [raiseTo, setRaiseTo] = useState(0);
  const [preset, setPreset] = useState<string | null>(null);
  useEffect(() => { setRaising(false); }, [s.round, s.phase, s.toAct]); // eslint-disable-line react-hooks/set-state-in-effect -- the tray closes when the turn moves
  const presets = range ? [
    { label: t.minRaise, to: range[0] },
    { label: t.halfPot, to: Math.min(range[1], Math.max(range[0], view.bet[1] + Math.round((view.pot + view.toCall) / 2))) },
    { label: t.fullPot, to: Math.min(range[1], Math.max(range[0], view.bet[1] + view.pot + view.toCall)) },
    { label: t.allIn, to: range[1] },
  ] : [];
  const openRaise = () => { if (!range) return; setRaiseTo(presets[1]?.to ?? range[0]); setPreset(presets[1]?.label ?? null); setRaising(true); };

  const phaseLabel = t.phase[s.phase] ?? '';
  const meStone = <Stone name={myNick || t.you} size={34} />;

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-2 pb-[calc(env(safe-area-inset-bottom)+150px)]">
      {/* ── the opponent ── */}
      <div className="flex items-start gap-3 px-1">
        <span className="relative shrink-0">
          <motion.span animate={thinking && !reduce ? { y: [0, -3, 0] } : { y: 0 }} transition={thinking ? { repeat: Infinity, duration: 1.2 } : {}} className="block">
            <PersonaStone id={persona} size={54} mood={thinking ? 'think' : mood} />
          </motion.span>
          {s.first === opp && <span className="absolute -bottom-1 -right-1 rounded-full bg-(--accent) px-1.5 py-[1px] text-[9px] font-black text-(--accent-ink)">{t.first}</span>}
          <PersonaBubble say={say} />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-baseline gap-2">
            <b className="text-[15px] font-black" style={{ color: p.color }}>{name}</b>
            <span className="truncate text-[10.5px] text-white/45">{pc.blurb}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="flex items-center gap-1 font-mono text-sm font-black tabular-nums text-[#ffd36b]"><Chip size={14} />{s.chips[opp]}</span>
            <AnimatePresence>{bets[opp] > 0 && <motion.span key={bets[opp]} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2 py-0.5 font-mono text-[11px] font-bold text-white/80"><span className="text-[9px] font-black tracking-wider text-white/45">BET</span>{bets[opp]}</motion.span>}</AnimatePresence>
            {thinking && <span className="flex items-center gap-1 text-[10px] font-bold text-white/45">{[0, 1, 2].map((i) => <motion.span key={i} className="h-1 w-1 rounded-full bg-white/60" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }} />)}</span>}
          </div>
        </div>
        <div className="flex shrink-0 gap-1 pt-1">
          {oppCards.map((c, i) => {
            const known = knownIds.has(c.id);
            const face = revealOpp(i) || (known && !showdown) || (known && showdown);
            return (
              <span key={c.id} className="relative">
                <ChCard v={c.v} up={face && (revealOpp(i) || known)} size="sm" delay={0} dim={known && !showdown} glow={showdown && winner === opp && step >= 3 ? '#ffd36b' : undefined} />
                {known && !showdown && <Eye size={11} className="absolute -right-1 -top-1 rounded-full bg-black/80 p-[1px] text-(--accent)" />}
              </span>
            );
          })}
        </div>
      </div>
      {oppHand && step >= 2 && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="-mt-1 pr-1 text-right text-[11px] font-black text-[#cdb6ff]">{t.handName(oppHand.cat, oppHand.nums)}</motion.p>}

      {/* ── the felt ── */}
      <div className="relative overflow-hidden rounded-[26px] border border-(--accent)/20 bg-[radial-gradient(ellipse_at_50%_35%,#18483f_0%,#0f2b2a_55%,#0a1517_100%)] px-3 pb-3 pt-2.5 shadow-[inset_0_0_40px_rgba(0,0,0,.55),0_20px_50px_rgba(0,0,0,.5)]">
        <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-white/[0.06]" />
        <div className="relative flex items-center justify-between text-[10.5px] font-bold">
          <span className="rounded-full bg-black/35 px-2 py-0.5 text-white/65">{t.round(s.round)}</span>
          <span className="rounded-full bg-black/35 px-2 py-0.5 text-white/65">{t.ante(anteFor(s.round))} · <span className="text-white/40">{t.anteNext(toNextAnte, anteFor(s.round) + 1)}</span></span>
        </div>

        {/* pot */}
        <div className="relative mt-1 flex items-center justify-center gap-2">
          <ChipStack n={pot} />
          <div className="text-center">
            <p className="text-[9px] font-black tracking-[0.2em] text-white/45">{t.pot.toUpperCase()}</p>
            <motion.p key={pot} initial={reduce ? false : { scale: 1.25, color: '#ffffff' }} animate={{ scale: 1, color: '#ffd36b' }} className="font-mono text-[26px] font-black leading-none tabular-nums">{pot}</motion.p>
          </div>
          {s.carry > 0 && !ended && <span className="rounded-full border border-[#ffd36b]/40 bg-[#ffd36b]/10 px-1.5 py-0.5 text-[9.5px] font-black text-[#ffd36b]">{t.carried(s.carry)}</span>}
        </div>

        {/* shared cards */}
        <div className="relative mt-2 flex justify-center gap-2">
          {s.shared.map((c, i) => <ChCard key={`${s.round}-${c.id}`} v={c.v} up={!dealing || step > i} size="lg" delay={0} />)}
        </div>

        {/* the split */}
        <AnimatePresence mode="popLayout">
          {sp && !sp.took && (
            <motion.div key={`split-${s.round}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="relative mt-2 rounded-[16px] border border-dashed border-(--accent)/35 bg-black/25 px-3 py-1.5">
              <p className="text-center text-[10px] font-black tracking-[0.18em] text-(--accent)">{t.phase.split}</p>
              <div className="mt-1 flex items-end justify-center gap-5">
                {[0, 1].map((i) => {
                  const card = sp.cards[i];
                  const isUp = sp.up === i;
                  const laid = sp.up !== null;
                  // The 선 (me) picking: both face up, tap to choose. Otherwise: the face-up one shows, the other is a back.
                  const mineToPick = amFirst && s.phase === 'split' && myTurn;
                  const visible = amFirst || (laid && isUp);
                  const picked = mineToPick ? pickUp === i : isUp;
                  const tappable = mineToPick || (s.phase === 'choose' && myTurn);
                  const onTap = () => {
                    if (mineToPick) setPickUp(i as 0 | 1);
                    else if (s.phase === 'choose' && myTurn) onAction({ t: 'take', which: isUp ? 'up' : 'down' });
                  };
                  return (
                    <button key={card.id} type="button" disabled={!tappable} onClick={onTap} className="flex flex-col items-center gap-1 disabled:cursor-default">
                      <motion.span animate={{ y: picked ? -6 : 0, rotate: laid && !isUp ? 4 : 0 }}>
                        <ChCard v={visible ? card.v : null} up={visible && (laid ? isUp || amFirst : true)} size="md" glow={picked ? '#4fe3c1' : tappable ? 'rgba(255,255,255,.25)' : undefined} dim={amFirst && laid && !isUp} />
                      </motion.span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${laid || mineToPick ? (picked ? 'bg-(--accent) text-(--accent-ink)' : 'bg-white/10 text-white/60') : 'text-white/30'}`}>
                        {laid ? (isUp ? t.faceUp : t.faceDown) : mineToPick ? (pickUp === null ? '?' : picked ? t.faceUp : t.faceDown) : '·'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* round result */}
        <AnimatePresence>
          {ended && resultShown && last && (
            <motion.div key={`res-${last.round}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="relative mt-3 text-center">
              <p className={`text-[17px] font-black ${carried ? 'text-[#ffd36b]' : winner === me ? 'text-(--accent)' : 'text-[#ff8a96]'}`}>
                {carried ? t.carry : last.end === 'fold' ? (last.folder === me ? t.youFold : t.foldWin(name)) : t.showWin(winner === me ? t.you : name)}
              </p>
              {!carried && <p className="mt-0.5 font-mono text-sm font-black text-[#ffd36b]">{t.winPot(winner === me ? t.you : name, last.pot)}</p>}
              {last.end === 'fold' && <p className="mt-0.5 text-[10.5px] text-white/40">{t.noShow}</p>}
            </motion.div>
          )}
        </AnimatePresence>

        {/* phase banner + ante rise */}
        <AnimatePresence>
          {!ended && (
            <motion.p key={`${s.round}-${s.phase}`} initial={{ opacity: 0, x: -20 }} animate={{ opacity: [0, 1, 1, 0.0], x: [-20, 0, 0, 10] }} transition={{ duration: 1.6, times: [0, 0.15, 0.75, 1] }}
              className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/70 px-4 py-1.5 text-sm font-black tracking-[0.1em] text-white shadow-lg">
              {s.phase === 'bet1' && s.events.length <= 1 ? t.round(s.round) : phaseLabel}
            </motion.p>
          )}
        </AnimatePresence>
        {anteUp && <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="relative mt-2 text-center text-[11px] font-black text-[#ffd36b]">▲ {t.anteUp(anteFor(s.round))}</motion.p>}
      </div>

      {/* ── me ── */}
      <div className="flex items-end gap-3 px-1">
        <div className="flex shrink-0 gap-1.5">
          {s.priv[me].map((c, i) => <ChCard key={c.id} v={c.v} size="lg" delay={i ? 0.1 : 0} glow={showdown && winner === me && step >= 3 ? '#ffd36b' : undefined} />)}
          {s.priv[me].length < 2 && <span className="grid h-[88px] w-[62px] place-items-center rounded-[10px] border border-dashed border-white/15 text-[10px] font-bold text-white/30">+1</span>}
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <p className="truncate text-[13px] font-black text-white">{myLabel}</p>
          <div className="mt-1.5 flex items-center gap-2">
            {meStone}
            <span className="flex items-center gap-1 font-mono text-base font-black tabular-nums text-[#ffd36b]"><Chip size={15} />{s.chips[me]}</span>
            {s.first === me && <span className="rounded-full bg-(--accent) px-1.5 py-[1px] text-[9px] font-black text-(--accent-ink)">{t.first}</span>}
          </div>
          {bets[me] > 0 && <p className="mt-1 flex items-center gap-1 font-mono text-[11px] font-bold text-white/60"><span className="text-[9px] font-black tracking-wider text-white/40">BET</span>{bets[me]}</p>}
        </div>
      </div>

      {/* ── odds ── */}
      {!ended && s.phase !== 'over' && <ChOdds view={view} t={t} on={oddsOn} onToggle={onOdds} />}

      {/* ── controls ── */}
      {s.phase !== 'over' && <div data-focus-dock className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0e15]/92 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 backdrop-blur-md">
      <div className="mx-auto max-w-[480px]">
        {ended ? (
          <button type="button" disabled={!resultShown} onClick={() => onAction({ t: 'next' })} className="h-14 w-full rounded-[12px] bg-(--accent) text-base font-black text-(--accent-ink) shadow-[0_0_20px_var(--accent-glow)] disabled:opacity-30">{t.next} ▸</button>
        ) : !myTurn ? (
          <div className="flex h-14 items-center justify-center text-sm font-bold text-white/50">
            {s.phase === 'split' ? t.splitWait(name) : s.phase === 'choose' ? t.chooseWait(name) : t.thinking(name)}…
          </div>
        ) : s.phase === 'split' ? (
          <div>
            <p className="px-1 text-center text-[12px] font-black text-white">{t.splitPrompt}</p>
            <p className="px-1 pb-1.5 text-center text-[10.5px] text-white/45">{t.splitHelp}</p>
            <button type="button" disabled={pickUp === null} onClick={() => pickUp !== null && onAction({ t: 'split', up: pickUp })} className="h-12 w-full rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink) disabled:opacity-30">
              {pickUp === null ? t.splitPrompt : t.splitConfirm(sp!.cards[pickUp].v)}
            </button>
          </div>
        ) : s.phase === 'choose' ? (
          <div>
            <p className="pb-1.5 text-center text-[12px] font-black text-white">{t.choosePrompt}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onAction({ t: 'take', which: 'up' })} className="h-12 rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink)">{t.takeUp(view.up!)}</button>
              <button type="button" onClick={() => onAction({ t: 'take', which: 'down' })} className="h-12 rounded-[12px] border border-white/20 bg-white/[0.06] text-sm font-black text-white">{t.takeDown}</button>
            </div>
          </div>
        ) : raising && range ? (
          <div>
            <div className="grid grid-cols-4 gap-1.5">
              {presets.map((pr) => <button key={pr.label} type="button" onClick={() => { setRaiseTo(pr.to); setPreset(pr.label); }} className={`h-9 rounded-md text-[11px] font-black ${preset === pr.label && raiseTo === pr.to ? 'bg-white text-black' : 'border border-white/15 bg-white/5 text-white/80'}`}>{pr.label}</button>)}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button type="button" aria-label="-1" onClick={() => { setPreset(null); setRaiseTo((x) => Math.max(range[0], x - 1)); }} className="grid h-12 w-12 place-items-center rounded-[12px] border border-white/15 bg-white/5"><Minus size={18} /></button>
              <button type="button" onClick={() => onAction({ t: 'raise', to: raiseTo })} className="h-12 flex-1 rounded-[12px] bg-(--accent) text-base font-black text-(--accent-ink) shadow-[0_0_18px_var(--accent-glow)]">{raiseTo === range[1] ? `${t.allIn} ${raiseTo}` : t.raiseTo(raiseTo)}</button>
              <button type="button" aria-label="+1" onClick={() => { setPreset(null); setRaiseTo((x) => Math.min(range[1], x + 1)); }} className="grid h-12 w-12 place-items-center rounded-[12px] border border-white/15 bg-white/5"><Plus size={18} /></button>
            </div>
            <button type="button" onClick={() => setRaising(false)} className="mt-1.5 w-full py-1 text-[11px] font-bold text-white/45">{t.cancel}</button>
          </div>
        ) : (
          <div className={`grid gap-2 ${view.toCall > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {view.toCall > 0 && <button type="button" onClick={() => onAction({ t: 'fold' })} className="h-14 rounded-[12px] border border-[#ff6b7a]/40 bg-[#ff6b7a]/10 text-sm font-black text-[#ff9aa4]">{t.fold}</button>}
            <button type="button" onClick={() => onAction({ t: 'call' })} className="h-14 rounded-[12px] border border-white/20 bg-white/[0.07] text-sm font-black text-white">{view.toCall > 0 ? t.call(view.toCall) : t.check}</button>
            <button type="button" disabled={!range} onClick={openRaise} className="h-14 rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink) shadow-[0_0_18px_var(--accent-glow)] disabled:opacity-30 disabled:shadow-none">{t.raise} ▴</button>
          </div>
        )}
      </div>
      </div>}
    </div>
  );
}
