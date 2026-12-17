"use client";

// The 초이스 홀덤 table, phone first (375 px portrait): the opponent across the felt, the pot, the shared cards and
// the split in the middle, my cards near the thumb, the odds strip and the controls at the bottom.
// Cards reveal on a timer: the three shared cards one by one, the split's face-down card when it changes hands,
// and the opponent's cards at the showdown, the second one a beat after the first.
// My cards sit in a teal frame ("내 패"), the opponent's in a violet one ("상대 패"); a pill under every private card
// says who can see it. Numbers (odds, hand names) are only counted from cards face up on this screen.
// A finished round moves on by itself after a short beat (owner 12/02); the match-over screen still waits.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Eye, Minus, Plus } from 'lucide-react';
import { type ChAction, type ChSeat, type ChState, anteFor, chHand, chPot, chSight, chView, nextAnteRound } from '@/lib/choiceHoldem';
import { CH_PERSONAS, type ChPersonaId } from '@/lib/choiceHoldemAi';
import { chCountableView, chShownScenes } from '@/lib/choiceHoldemOdds';
import { Stone } from '../StoneAvatar';
import { useMyNickname } from '../PieceStone';
import { PersonaBubble, type PersonaSay } from '../ui/AiPersona';
import { ChCard, Chip, ChipStack, type Mood, PersonaStone, SightTag } from './ChArt';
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
  /** 퍼즐의 탑: no odds panel at all (it is a help a floor does not have). */
  noOdds?: boolean;
  /** A sheet is open over the table (rules, 패보기, tutorial): the next round waits. */
  hold?: boolean;
};

/** The beat after a round's result before the next deal (ms): a fold is read at once, a showdown after its reveal. */
export const CH_NEXT_MS = { fold: 2000, show: 2300 } as const;
/** How a card travels from the split to a hand: a spring with a little overshoot, so it settles. */
const FLY = { type: 'spring', stiffness: 300, damping: 22, mass: 0.8 } as const;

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
  // 0 = nothing yet … 3 = everything of this moment shown. Keyed by round + phase. A restored match shows everything.
  const key = `${s.round}-${s.phase}`;
  const isShow = s.phase === 'showdown';
  const isDeal = s.phase === 'bet1' || (s.phase === 'split' && s.events.length <= 1);
  const [clock, setClock] = useState({ key, step: 3 });
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    last.current = key;
    if (!isShow && !isDeal) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new round / showdown restarts its reveal
    setClock({ key, step: 0 });
    const gaps = isShow ? [450, 1050, 1700] : [380, 760, 1140];
    const ids = gaps.map((ms, i) => window.setTimeout(() => { setClock({ key, step: i + 1 }); playCard(); }, ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [key, isShow, isDeal]);
  // The first render of a new deal or showdown (before the clock restarts): nothing of it is turned over yet.
  if (clock.key !== key) return isShow || isDeal ? 0 : 3;
  return clock.step;
}

/** Calls `go` once `active` has held for `ms`; the seconds left, for the countdown. Restarts if `active` drops. */
function useAutoNext(active: boolean, ms: number, go: () => void) {
  const goRef = useRef(go);
  useEffect(() => { goRef.current = go; }, [go]);
  const [left, setLeft] = useState(Math.ceil(ms / 1000));
  useEffect(() => {
    if (!active) return;
    const t0 = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the countdown restarts with the beat
    setLeft(Math.ceil(ms / 1000));
    const tick = window.setInterval(() => setLeft(Math.max(0, Math.ceil((ms - (Date.now() - t0)) / 1000))), 200);
    const id = window.setTimeout(() => goRef.current(), ms);
    return () => { window.clearTimeout(id); window.clearInterval(tick); };
  }, [active, ms]);
  return left;
}

/** The page is in front (a hidden tab does not deal on: the player would miss the result). */
function usePageVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== 'hidden');
    on();
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

/** The bar under a finished round: it fills during the beat; a tap deals at once. */
export function NextBar({ ms, ready, running, onGo, label, now }: { ms: number; ready: boolean; running: boolean; onGo: () => void; label: string; now: string }) {
  const reduce = useReducedMotion();
  return (
    <button type="button" disabled={!ready} onClick={onGo} className="relative h-14 w-full overflow-hidden rounded-[12px] border border-(--accent)/40 bg-(--accent)/10 text-sm font-black text-white disabled:opacity-50">
      {ready && running && <motion.span className="absolute inset-y-0 left-0 bg-(--accent)/30" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: reduce ? 0 : ms / 1000, ease: 'linear' }} />}
      <span className="relative flex items-center justify-center gap-2">
        <span className="font-mono tabular-nums text-(--accent)">{ready ? label : '…'}</span>
        {ready && <span className="rounded-full bg-(--accent) px-2 py-0.5 text-[11px] text-(--accent-ink)">{now}</span>}
      </span>
    </button>
  );
}

export default function ChoiceHoldemTable({ s, me, persona, t, locale, onAction, say, mood, thinking, oddsOn, onOdds, noOdds = false, hold = false }: TableProps) {
  const en = locale === 'en';
  const reduce = useReducedMotion();
  const opp: ChSeat = me === 0 ? 1 : 0;
  const p = CH_PERSONAS[persona];
  const pc = personaCopy(persona, locale);
  const name = en ? p.nameEn : p.name;
  const myNick = useMyNickname();
  const step = useRevealClock(s);
  const showdown = s.phase === 'showdown';
  const ended = s.phase === 'showdown' || s.phase === 'folded';
  const myTurn = s.toAct === me;
  const sp = s.split;
  const amFirst = s.first === me;
  const last = s.log[s.log.length - 1];
  const dealing = (s.phase === 'bet1' || s.phase === 'split') && step < 3 && s.events.length <= 1;
  // What I may count from: only cards face up on this screen (the deal turns the shared cards over one by one).
  const sharedShown = dealing ? step : s.shared.length;
  const view = useMemo(() => chCountableView(s, me, sharedShown), [s, me, sharedShown]);
  const scenes = useMemo(() => (oddsOn && !noOdds ? chShownScenes(s, me, sharedShown) : null), [s, me, sharedShown, oddsOn, noOdds]);
  const sight = useMemo(() => chSight(s, me), [s, me]);
  // Bets and turns (public to me): what the controls work from.
  const ctl = useMemo(() => chView(s, me), [s, me]);
  const lid = (id: number) => (reduce ? undefined : `ch-${s.round}-${id}`);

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

  // Opponent's cards as I see them: known ones face up, the rest backs (no number in the page) until the showdown.
  const oppCards = s.priv[opp];
  const revealOpp = (i: number) => showdown && (i === 0 ? step >= 1 : step >= 2);

  // My hand's name, from what is face up on my screen only (nothing while the deal is still turning over).
  const mineNow = ended ? s.priv[me].map((c) => c.v) : view?.mine ?? [];
  const sharedNow = ended ? s.shared.map((c) => c.v) : view?.shared ?? [];
  const myHand = mineNow.length === 2 && sharedNow.length === 3 ? chHand(mineNow, sharedNow) : null;
  const oppHand = showdown && last?.hands ? last.hands[opp] : null;
  const myLabel = myHand ? t.handName(myHand.cat, myHand.nums) : mineNow.length && sharedNow.length === 3 ? partialName([...mineNow, ...sharedNow], t, en) : '';
  // The split card that reached me face down turns over in my hand (I am the second player and took the back).
  const flipped = sp?.took === 'down' && !amFirst ? sp.cards[sp.up === 0 ? 1 : 0]?.id : null;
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
  const range = ctl.raise;
  const [raiseTo, setRaiseTo] = useState(0);
  const [preset, setPreset] = useState<string | null>(null);
  useEffect(() => { setRaising(false); }, [s.round, s.phase, s.toAct]); // eslint-disable-line react-hooks/set-state-in-effect -- the tray closes when the turn moves
  const presets = range ? [
    { label: t.minRaise, to: range[0] },
    { label: t.halfPot, to: Math.min(range[1], Math.max(range[0], ctl.bet[1] + Math.round((ctl.pot + ctl.toCall) / 2))) },
    { label: t.fullPot, to: Math.min(range[1], Math.max(range[0], ctl.bet[1] + ctl.pot + ctl.toCall)) },
    { label: t.allIn, to: range[1] },
  ] : [];
  const openRaise = () => { if (!range) return; setRaiseTo(presets[1]?.to ?? range[0]); setPreset(presets[1]?.label ?? null); setRaising(true); };

  const phaseLabel = t.phase[s.phase] ?? '';
  const meStone = <Stone name={myNick || t.you} size={34} />;

  // The next round deals itself after a beat once the result is on screen; a sheet over the table or a hidden tab waits.
  const visible = usePageVisible();
  const nextMs = last?.end === 'fold' ? CH_NEXT_MS.fold : CH_NEXT_MS.show;
  const goNext = useCallback(() => onAction({ t: 'next' }), [onAction]);
  const nextLeft = useAutoNext(ended && resultShown && !hold && visible, nextMs, goNext);
  const sightTag = (who: 'mine' | 'opp', i: number) => {
    if (showdown) return <SightTag kind="shared" text={t.sight.all} />;
    const k = who === 'mine' ? sight.mine[i] : sight.opp[i];
    if (who === 'mine') return <SightTag kind={k === 'both' ? 'shared' : 'mine'} text={k === 'both' ? t.sight.both : t.sight.me} />;
    return <SightTag kind={k === 'both' ? 'shared' : 'hidden'} text={k === 'both' ? t.sight.known : t.sight.them} />;
  };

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
        <div data-zone="opp" className="shrink-0 rounded-[14px] border border-[#b48cff]/40 bg-[#b48cff]/[0.08] px-1.5 pb-1.5 pt-1">
          <p className="text-center text-[9.5px] font-black tracking-[0.12em] text-[#d9c6ff]">{t.zoneOpp}</p>
          <div className="mt-1 flex gap-1.5">
            {oppCards.map((c, i) => {
              const known = sight.opp[i] === 'both';
              const face = revealOpp(i) || known;
              return (
                <span key={c.id} className="flex w-[46px] flex-col items-center gap-1">
                  <motion.span layoutId={lid(c.id)} transition={FLY} className="block">
                    <ChCard v={face ? c.v : null} up={face} size="sm" enter={i ? 'none' : 'drop'} glow={showdown && winner === opp && step >= 3 ? '#ffd36b' : undefined} />
                  </motion.span>
                  {sightTag('opp', i)}
                </span>
              );
            })}
            {oppCards.length < 2 && <span className="flex w-[46px] flex-col items-center gap-1"><span className="grid h-[51px] w-[36px] place-items-center rounded-[6px] border border-dashed border-[#b48cff]/30 text-[10px] font-bold text-[#d9c6ff]/50">+1</span><span className="h-[12px]" /></span>}
          </div>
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
          {s.shared.map((c, i) => <ChCard key={`${s.round}-${c.id}`} v={!dealing || step > i ? c.v : null} up={!dealing || step > i} size="lg" delay={0} />)}
        </div>
        <p className="relative mt-1 flex items-center justify-center gap-1 text-[9px] font-black tracking-[0.1em] text-white/40"><Eye size={10} />{t.zoneShared}</p>

        {/* the split */}
        <AnimatePresence mode="popLayout">
          {sp && !sp.took && (
            <motion.div key={`split-${s.round}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="relative mt-2 rounded-[16px] border border-dashed border-(--accent)/35 bg-black/25 px-3 py-1.5">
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
                  // Will this card lie face up (everyone sees it) or face down (only the 선 has seen it)?
                  const goesUp = laid ? isUp : mineToPick && pickUp !== null ? pickUp === i : null;
                  // Tappable cards bob gently until one is picked; a tap lifts and presses it.
                  const lifted = mineToPick && pickUp === i;
                  const bob = tappable && !lifted && !reduce;
                  return (
                    <motion.button key={card.id} type="button" disabled={!tappable} onClick={onTap} aria-pressed={tappable ? picked : undefined}
                      whileHover={tappable && !reduce ? { y: -6, scale: 1.04 } : undefined} whileTap={tappable && !reduce ? { scale: 0.92 } : undefined}
                      className="flex flex-col items-center gap-1 disabled:cursor-default">
                      <motion.span animate={bob ? { y: [0, -3, 0] } : { y: lifted ? -8 : 0, rotate: laid && !isUp ? 4 : 0 }}
                        transition={bob ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut', delay: i * 0.25 } : { type: 'spring', stiffness: 420, damping: 18 }}>
                        <motion.span layoutId={lid(card.id)} transition={FLY} className="block">
                          <ChCard v={visible ? card.v : null} up={visible && (laid ? isUp || amFirst : true)} size="md" enter="none" glow={picked ? '#4fe3c1' : tappable ? 'rgba(255,255,255,.25)' : undefined} dim={amFirst && laid && !isUp} />
                        </motion.span>
                      </motion.span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${laid || mineToPick ? (picked ? 'bg-(--accent) text-(--accent-ink)' : 'bg-white/10 text-white/60') : 'text-white/30'}`}>
                        {laid ? (isUp ? t.faceUp : t.faceDown) : mineToPick ? (pickUp === null ? '?' : picked ? t.faceUp : t.faceDown) : '·'}
                      </span>
                      {goesUp !== null && <SightTag kind={goesUp ? 'shared' : amFirst ? 'mine' : 'hidden'} text={goesUp ? t.sight.all : amFirst ? t.sight.me : t.sight.cutterOnly} />}
                    </motion.button>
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
      <div data-zone="mine" className="rounded-[18px] border border-(--accent)/45 bg-(--accent)/[0.07] px-2 pb-2 pt-1 shadow-[0_0_18px_rgba(79,227,193,.08)]">
      <p className="px-0.5 text-[9.5px] font-black tracking-[0.12em] text-(--accent)">{t.zoneMine}</p>
      <div className="mt-1 flex items-end gap-3">
        <div className="flex shrink-0 gap-1.5">
          {s.priv[me].map((c, i) => (
            <span key={c.id} className="flex w-[62px] flex-col items-center gap-1">
              <motion.span layoutId={lid(c.id)} transition={FLY} className="block">
                <ChCard v={c.v} size="lg" delay={i ? 0.1 : 0} enter={!i ? 'drop' : c.id === flipped ? 'flip' : 'none'} glow={showdown && winner === me && step >= 3 ? '#ffd36b' : undefined} />
              </motion.span>
              {sightTag('mine', i)}
            </span>
          ))}
          {s.priv[me].length < 2 && <span className="flex w-[62px] flex-col items-center gap-1"><span className="grid h-[88px] w-[62px] place-items-center rounded-[10px] border border-dashed border-(--accent)/30 text-[10px] font-bold text-(--accent)/50">+1</span><span className="h-[12px]" /></span>}
        </div>
        <div className="min-w-0 flex-1 pb-4">
          <p className="truncate text-[13px] font-black text-white">{myLabel}</p>
          <div className="mt-1.5 flex items-center gap-2">
            {meStone}
            <span className="flex items-center gap-1 font-mono text-base font-black tabular-nums text-[#ffd36b]"><Chip size={15} />{s.chips[me]}</span>
            {s.first === me && <span className="rounded-full bg-(--accent) px-1.5 py-[1px] text-[9px] font-black text-(--accent-ink)">{t.first}</span>}
          </div>
          {bets[me] > 0 && <p className="mt-1 flex items-center gap-1 font-mono text-[11px] font-bold text-white/60"><span className="text-[9px] font-black tracking-wider text-white/40">BET</span>{bets[me]}</p>}
        </div>
      </div>
      </div>

      {/* ── odds ── */}
      {!ended && s.phase !== 'over' && !noOdds && <ChOdds view={view} scenes={scenes} t={t} on={oddsOn} onToggle={onOdds} />}

      {/* ── controls ── */}
      {s.phase !== 'over' && <div data-focus-dock className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0e15]/92 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 backdrop-blur-md">
      <div className="mx-auto max-w-[480px]">
        {ended ? (
          <NextBar key={`${s.round}-${hold}-${visible}`} ms={nextMs} ready={resultShown} running={!hold && visible} onGo={goNext} label={hold || !visible ? t.next : t.nextIn(nextLeft)} now={t.nextNow} />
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
              <button type="button" onClick={() => onAction({ t: 'take', which: 'up' })} className="h-12 rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink)">{t.takeUp(ctl.up!)}</button>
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
          <div className={`grid gap-2 ${ctl.toCall > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {ctl.toCall > 0 && <button type="button" onClick={() => onAction({ t: 'fold' })} className="h-14 rounded-[12px] border border-[#ff6b7a]/40 bg-[#ff6b7a]/10 text-sm font-black text-[#ff9aa4]">{t.fold}</button>}
            <button type="button" onClick={() => onAction({ t: 'call' })} className="h-14 rounded-[12px] border border-white/20 bg-white/[0.07] text-sm font-black text-white">{ctl.toCall > 0 ? t.call(ctl.toCall) : t.check}</button>
            <button type="button" disabled={!range} onClick={openRaise} className="h-14 rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink) shadow-[0_0_18px_var(--accent-glow)] disabled:opacity-30 disabled:shadow-none">{t.raise} ▴</button>
          </div>
        )}
      </div>
      </div>}
    </div>
  );
}
