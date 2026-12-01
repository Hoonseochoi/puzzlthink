"use client";

// The 초이스 홀덤 room table for 2–4 people, phone first: opponents across the top, the felt with the pot, the shared
// cards and the split in the middle, my cards and the controls at the bottom. Only what I may see is drawn: my own
// cards (from the server, with my key), face-up split cards, and — when I cut — the split cards I dealt.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Minus, Plus, Timer } from 'lucide-react';
import { CH_CATS, anteFor, chHand, nextAnteRound } from '@/lib/choiceHoldem';
import { type CmState, cmInHand, cmPot, cmRaiseRange, cmToCall } from '@/lib/choiceHoldemMulti';
import { forEachDraw, unseenCounts } from '@/lib/choiceHoldemOdds';
import type { ChRoom, ChRoomAction } from '@/lib/choiceHoldemRoom';
import { Stone } from '../StoneAvatar';
import { ChCard, Chip, ChipStack } from './ChArt';
import type { ChCopy } from './copy';
import type { ChRoomCopy } from './roomCopy';

type Odds = { win: number; tie: number; lose: number; mine: number[]; exact: boolean };

/** My chances against everyone still in: exact when at most five cards are unknown, else a fixed-seed sample. */
function fieldOdds(shared: number[], mine: number[], opps: { known: number[]; unknown: number }[], seen: number[]): Odds | null {
  if (shared.length !== 3 || !mine.length || !opps.length) return null;
  const mineMore = 2 - mine.length;
  const unknown = mineMore + opps.reduce((x, o) => x + o.unknown, 0);
  const counts = unseenCounts(seen);
  const out: Odds = { win: 0, tie: 0, lose: 0, mine: CH_CATS.map(() => 0), exact: unknown <= 5 };
  let total = 0;
  const score = (seq: number[], w: number) => {
    let k = mineMore;
    const my = chHand([...mine, ...seq.slice(0, mineMore)], shared);
    out.mine[CH_CATS.indexOf(my.cat)] += w;
    let best = -1, beat = false, tie = false;
    for (const o of opps) {
      const sc = chHand([...o.known, ...seq.slice(k, k + o.unknown)], shared).score;
      k += o.unknown;
      if (sc > my.score) beat = true; else if (sc === my.score) tie = true;
      best = Math.max(best, sc);
    }
    if (beat) out.lose += w; else if (tie) out.tie += w; else out.win += w;
    total += w;
  };
  if (out.exact) forEachDraw(counts, unknown, score);
  else {
    let s = 1234567;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const pool: number[] = [];
    for (let v = 1; v <= 5; v += 1) for (let c = 0; c < counts[v]; c += 1) pool.push(v);
    for (let t = 0; t < 1500; t += 1) {
      const p = [...pool];
      const seq: number[] = [];
      for (let i = 0; i < unknown; i += 1) seq.push(p.splice(Math.floor(rnd() * p.length), 1)[0]);
      score(seq, 1);
    }
  }
  if (!total) return null;
  return { win: out.win / total, tie: out.tie / total, lose: out.lose / total, mine: out.mine.map((x) => x / total), exact: out.exact };
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!active) return; const id = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(id); }, [active]);
  return now;
}

export default function ChMultiTable({ room, mySeat, cards, splitCards, onAction, onLay, onPick, pending, t, rt, locale }: {
  room: ChRoom; mySeat: number | null; cards: number[]; splitCards: number[] | null;
  onAction: (a: ChRoomAction) => void; onLay: (up: boolean[]) => void; onPick: (idx: number) => void; pending: boolean;
  t: ChCopy; rt: ChRoomCopy; locale: string;
}) {
  const g = room.game as CmState;
  const n = g.n;
  void locale;
  const me = mySeat;
  const sp = g.split;
  const nameOf = (s: number) => room.seats[s]?.name ?? `P${s + 1}`;
  const ended = g.phase === 'roundEnd' || g.phase === 'over';
  const last = g.log[g.log.length - 1];
  const now = useNow(room.deadline < Number.MAX_SAFE_INTEGER);
  const secLeft = room.deadline < Number.MAX_SAFE_INTEGER ? Math.max(0, Math.ceil((room.deadline - now) / 1000)) : null;
  const myTurn = me !== null && g.toAct === me;
  const amCutter = me !== null && sp?.cutter === me;
  const pot = ended && last ? last.pot : cmPot(g);
  const opps = Array.from({ length: n }, (_, i) => i).filter((i) => i !== me);
  const shown = ended && last ? last.shown : {};

  // What I know of each player's second card: a face-up one they took; all of them when I cut.
  const knownSecond = (seat: number): number | null => {
    if (!sp?.up) return null;
    const idx = sp.took.findIndex((s) => s === seat);
    if (idx < 0) return null;
    if (sp.up[idx] !== null) return sp.up[idx];
    if (amCutter && splitCards) return splitCards[idx] ?? null;
    return null;
  };

  // Odds for me now.
  const odds = useMemo(() => {
    if (me === null || !g.shared || !cards.length || g.players[me].folded || g.players[me].out || ended) return null;
    const seen = [...g.shared, ...cards];
    if (sp?.up) sp.up.forEach((v, i) => { if (v !== null && sp.took[i] !== me) seen.push(v); });
    if (amCutter && splitCards) splitCards.forEach((v, i) => { if (sp?.took[i] !== me && !(sp?.up && sp.up[i] !== null)) seen.push(v); });
    const list = cmInHand(g).filter((i) => i !== me).map((i) => { const k = knownSecond(i); return { known: k !== null ? [k] : [], unknown: k !== null ? 1 : 2 }; });
    return fieldOdds(g.shared, cards, list, seen);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, cards, splitCards, me, ended]);

  // The cutter's layout.
  const [mask, setMask] = useState<boolean[]>([]);
  useEffect(() => { setMask(sp && amCutter && !sp.up ? sp.order.map((_, i) => i === 0) : []); }, [sp, amCutter, g.round]); // eslint-disable-line react-hooks/set-state-in-effect -- a new split starts with the first card up
  const maskOk = mask.length > 1 && mask.some(Boolean) && mask.some((x) => !x);

  // Raise tray.
  const range = me !== null ? cmRaiseRange(g, me) : null;
  const toCall = me !== null ? cmToCall(g, me) : 0;
  const [raising, setRaising] = useState(false);
  const [raiseTo, setRaiseTo] = useState(0);
  useEffect(() => { setRaising(false); }, [g.toAct, g.phase, g.round]); // eslint-disable-line react-hooks/set-state-in-effect -- the tray closes when the turn moves
  const potNow = cmPot(g);
  const presets = range ? [
    { label: t.minRaise, to: range[0] },
    { label: t.halfPot, to: Math.min(range[1], Math.max(range[0], Math.max(...g.players.map((p) => p.bet)) + Math.round((potNow + toCall) / 2))) },
    { label: t.fullPot, to: Math.min(range[1], Math.max(range[0], Math.max(...g.players.map((p) => p.bet)) + potNow + toCall)) },
    { label: t.allIn, to: range[1] },
  ] : [];

  const myHand = me !== null && cards.length === 2 && g.shared ? chHand(cards, g.shared) : null;
  const status = (i: number) => (g.players[i].out ? rt.out : g.players[i].folded ? rt.folded : g.players[i].chips === 0 && !ended ? rt.allIn : null);

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-2 pb-[calc(env(safe-area-inset-bottom)+160px)]">
      {/* opponents */}
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${opps.length}, minmax(0, 1fr))` }}>
        {opps.map((i) => {
          const p = g.players[i];
          const turn = g.toAct === i;
          const st = status(i);
          const k2 = knownSecond(i);
          const theirShown = shown[i];
          const hand = ended && last?.hands[i];
          return (
            <div key={i} className={`relative rounded-[14px] border p-2 ${turn ? 'border-(--accent)/70 bg-(--accent)/10 shadow-[0_0_18px_var(--accent-glow)]' : 'border-white/10 bg-white/[0.03]'} ${p.out ? 'opacity-40' : ''}`}>
              <div className="flex items-center gap-1.5">
                <Stone name={nameOf(i)} size={opps.length > 2 ? 22 : 28} />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[11.5px] font-black text-white">{nameOf(i)}</b>
                  <span className="flex items-center gap-1 font-mono text-[11px] font-black text-[#ffd36b]"><Chip size={11} />{p.chips}{g.first === i && <span className="ml-0.5 rounded-full bg-(--accent) px-1 text-[8.5px] text-(--accent-ink)">{t.first}</span>}</span>
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1">
                <span className="flex gap-0.5">
                  {[0, 1].map((c) => {
                    const v = theirShown ? theirShown[c] : c === 1 ? k2 : null;
                    const has = c === 0 || (sp?.took.includes(i) ?? false) || !!theirShown;
                    if (!has || p.out) return <span key={c} className="h-[37px] w-[26px] rounded-[5px] border border-dashed border-white/10" />;
                    return <span key={c} className="relative"><ChCard v={v} up={v !== null} size="xs" dim={!!(v !== null && !theirShown)} glow={theirShown && last?.winner === i ? '#ffd36b' : undefined} />{v !== null && !theirShown && <Eye size={9} className="absolute -right-1 -top-1 rounded-full bg-black/80 text-(--accent)" />}</span>;
                  })}
                </span>
                <span className="text-right">
                  {st ? <span className="block text-[10px] font-black text-[#ff9aa4]">{st}</span> : p.bet > 0 && <span className="block font-mono text-[10px] font-bold text-white/70">BET {p.bet}</span>}
                  {turn && secLeft !== null && <span className="flex items-center justify-end gap-0.5 font-mono text-[10px] font-black text-(--accent)"><Timer size={10} />{secLeft}</span>}
                </span>
              </div>
              {hand && <p className="mt-1 truncate text-[10px] font-black text-[#cdb6ff]">{t.handName(hand.cat, hand.nums)}</p>}
              {ended && last?.muck.includes(i) && <p className="mt-1 text-[10px] font-bold text-white/40">{rt.muck}</p>}
            </div>
          );
        })}
      </div>

      {/* felt */}
      <div className="relative overflow-hidden rounded-[26px] border border-(--accent)/20 bg-[radial-gradient(ellipse_at_50%_35%,#18483f_0%,#0f2b2a_55%,#0a1517_100%)] px-3 pb-3 pt-2.5 shadow-[inset_0_0_40px_rgba(0,0,0,.55)]">
        <div className="flex items-center justify-between text-[10.5px] font-bold">
          <span className="rounded-full bg-black/35 px-2 py-0.5 text-white/65">{t.round(g.round)}</span>
          <span className="rounded-full bg-black/35 px-2 py-0.5 text-white/65">{t.ante(anteFor(g.round))} · <span className="text-white/40">{t.anteNext(nextAnteRound(g.round) - g.round, anteFor(g.round) + 1)}</span></span>
        </div>
        <div className="mt-1 flex items-center justify-center gap-2">
          <ChipStack n={pot} />
          <div className="text-center"><p className="text-[9px] font-black tracking-[0.2em] text-white/45">{t.pot.toUpperCase()}</p><motion.p key={pot} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="font-mono text-[26px] font-black leading-none tabular-nums text-[#ffd36b]">{pot}</motion.p></div>
          {g.carry > 0 && !ended && <span className="rounded-full border border-[#ffd36b]/40 bg-[#ffd36b]/10 px-1.5 py-0.5 text-[9.5px] font-black text-[#ffd36b]">{t.carried(g.carry)}</span>}
        </div>
        <div className="mt-2 flex justify-center gap-2">
          {(g.shared ?? [null, null, null]).map((v, i) => <ChCard key={`${g.round}-${i}`} v={v} up={v !== null} size="lg" delay={i * 0.25} />)}
        </div>

        {/* the split */}
        <AnimatePresence>
          {sp && (g.phase === 'lay' || g.phase === 'take') && (
            <motion.div key={`split-${g.round}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 rounded-[16px] border border-dashed border-(--accent)/35 bg-black/25 px-2 py-1.5">
              <p className="text-center text-[10px] font-black tracking-[0.18em] text-(--accent)">{t.phase.split} · {t.first} {nameOf(sp.cutter)}</p>
              <div className="mt-1 flex flex-wrap items-end justify-center gap-3">
                {sp.order.map((_, i) => {
                  const laid = !!sp.up;
                  const upV = sp.up ? sp.up[i] : null;
                  const mineToLay = amCutter && !laid && myTurn;
                  const v = mineToLay ? splitCards?.[i] ?? null : upV !== null ? upV : amCutter ? splitCards?.[i] ?? null : null;
                  const faceUp = mineToLay ? true : upV !== null || (amCutter && v !== null);
                  const takenBy = sp.took[i];
                  const canPick = g.phase === 'take' && myTurn && takenBy === null && !pending;
                  return (
                    <button key={i} type="button" disabled={!(mineToLay || canPick)} onClick={() => { if (mineToLay) setMask((m) => m.map((x, j) => (j === i ? !x : x))); else if (canPick) onPick(i); }} className="flex flex-col items-center gap-1 disabled:cursor-default">
                      <motion.span animate={{ y: mineToLay && mask[i] ? -6 : 0, opacity: takenBy !== null ? 0.45 : 1 }}>
                        <ChCard v={v} up={faceUp && v !== null} size="md" dim={amCutter && laid && upV === null} glow={canPick ? 'rgba(79,227,193,.6)' : mineToLay && mask[i] ? '#4fe3c1' : undefined} />
                      </motion.span>
                      <span className={`max-w-[64px] truncate rounded-full px-1.5 py-0.5 text-[9.5px] font-black ${takenBy !== null ? 'bg-white/10 text-white/70' : mineToLay ? (mask[i] ? 'bg-(--accent) text-(--accent-ink)' : 'bg-white/10 text-white/60') : laid ? (upV !== null ? 'bg-(--accent)/80 text-(--accent-ink)' : 'bg-white/10 text-white/55') : 'text-white/30'}`}>
                        {takenBy !== null ? (takenBy === me ? t.you : rt.tookBy(nameOf(takenBy))) : mineToLay ? (mask[i] ? t.faceUp : t.faceDown) : laid ? (upV !== null ? t.faceUp : t.faceDown) : '·'}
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
          {g.phase === 'roundEnd' && last && (
            <motion.div key={`res-${last.round}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-3 text-center">
              <p className={`text-[16px] font-black ${last.end === 'carry' ? 'text-[#ffd36b]' : last.winner === me ? 'text-(--accent)' : 'text-[#ff8a96]'}`}>
                {last.end === 'carry' ? t.carry : last.end === 'fold' ? rt.foldEnd(last.winner === me ? t.you : nameOf(last.winner!)) : t.showWin(last.winner === me ? t.you : nameOf(last.winner!))}
              </p>
              {last.winner !== null && <p className="mt-0.5 font-mono text-sm font-black text-[#ffd36b]">{t.winPot(last.winner === me ? t.you : nameOf(last.winner), last.pot)}</p>}
            </motion.div>
          )}
          {g.phase === 'reveal' && <motion.p key="rev" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-center text-[13px] font-black text-white/70">{rt.revealing}</motion.p>}
        </AnimatePresence>
      </div>

      {/* me */}
      {me !== null && (
        <div className="flex items-end gap-3 px-1">
          <div className="flex shrink-0 gap-1.5">
            {cards.map((v, i) => <ChCard key={`${g.round}-${i}`} v={v} size="lg" delay={i ? 0.1 : 0} glow={ended && last?.winner === me ? '#ffd36b' : undefined} />)}
            {cards.length < 2 && !g.players[me].out && <span className="grid h-[88px] w-[62px] place-items-center rounded-[10px] border border-dashed border-white/15 text-[10px] font-bold text-white/30">{cards.length ? '+1' : '…'}</span>}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <p className="truncate text-[13px] font-black text-white">{myHand ? t.handName(myHand.cat, myHand.nums) : ''}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Stone name={nameOf(me)} size={30} />
              <span className="flex items-center gap-1 font-mono text-base font-black tabular-nums text-[#ffd36b]"><Chip size={15} />{g.players[me].chips}</span>
              {g.first === me && <span className="rounded-full bg-(--accent) px-1.5 py-[1px] text-[9px] font-black text-(--accent-ink)">{t.first}</span>}
              {status(me) && <span className="text-[10px] font-black text-[#ff9aa4]">{status(me)}</span>}
            </div>
            {g.players[me].bet > 0 && !ended && <p className="mt-1 font-mono text-[11px] font-bold text-white/60">BET {g.players[me].bet}</p>}
          </div>
        </div>
      )}

      {/* odds */}
      {odds && (
        <div className="rounded-[12px] border border-(--accent)/25 bg-black/40 px-3 py-2">
          <div className="flex overflow-hidden rounded-full bg-white/10" style={{ height: 8 }}>
            <span className="h-full bg-(--accent)" style={{ width: `${odds.win * 100}%` }} /><span className="h-full bg-[#ffd36b]" style={{ width: `${odds.tie * 100}%` }} /><span className="h-full bg-[#ff6b7a]" style={{ width: `${odds.lose * 100}%` }} />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] font-bold">
            <span className="text-(--accent)">{t.oddsWin} {Math.round(odds.win * 100)}%</span><span className="text-[#ffd36b]">{t.oddsTie} {Math.round(odds.tie * 100)}%</span><span className="text-[#ff8a96]">{t.oddsLose} {Math.round(odds.lose * 100)}%</span>
          </div>
          <p className="mt-1 text-[9.5px] text-white/40">{odds.exact ? t.oddsTitle : rt.oddsField(cmInHand(g).length - 1)} · {CH_CATS.map((c, i) => (odds.mine[i] > 0.005 ? `${t.catShort[c]} ${Math.round(odds.mine[i] * 100)}` : null)).filter(Boolean).slice(0, 3).join(' · ')}</p>
        </div>
      )}

      {/* controls */}
      {g.phase !== 'over' && (
        <div data-focus-dock className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0e15]/92 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5 backdrop-blur-md">
          <div className="mx-auto max-w-[520px]">
            {secLeft !== null && myTurn && <p className="mb-1 flex items-center justify-center gap-1 font-mono text-[11px] font-black text-(--accent)"><Timer size={12} />{rt.turn} · {secLeft}</p>}
            {me === null || ended ? (
              <div className="flex h-12 items-center justify-center text-sm font-bold text-white/45">{g.phase === 'roundEnd' ? '…' : ''}</div>
            ) : g.phase === 'lay' && amCutter ? (
              <div>
                <p className="text-center text-[12px] font-black text-white">{rt.layPrompt}</p>
                <p className="pb-1.5 text-center text-[10.5px] text-white/45">{rt.layHelp}</p>
                <button type="button" disabled={!maskOk || pending} onClick={() => onLay(mask)} className="h-12 w-full rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink) disabled:opacity-30">{rt.layConfirm}</button>
              </div>
            ) : g.phase === 'take' && myTurn ? (
              <p className="flex h-12 items-center justify-center text-sm font-black text-white">{rt.pickPrompt}</p>
            ) : !myTurn ? (
              <p className="flex h-12 items-center justify-center text-sm font-bold text-white/50">
                {g.toAct === null ? (g.phase === 'reveal' ? rt.revealing : g.phase === 'deal' ? rt.dealing : '…') : g.phase === 'lay' ? rt.layWait(nameOf(g.toAct)) : g.phase === 'take' ? rt.pickWait(nameOf(g.toAct)) : rt.waitingOn(nameOf(g.toAct))}…
              </p>
            ) : raising && range ? (
              <div>
                <div className="grid grid-cols-4 gap-1.5">{presets.map((pr) => <button key={pr.label} type="button" onClick={() => setRaiseTo(pr.to)} className={`h-9 rounded-md text-[11px] font-black ${raiseTo === pr.to ? 'bg-white text-black' : 'border border-white/15 bg-white/5 text-white/80'}`}>{pr.label}</button>)}</div>
                <div className="mt-2 flex items-center gap-2">
                  <button type="button" aria-label="-1" onClick={() => setRaiseTo((x) => Math.max(range[0], x - 1))} className="grid h-12 w-12 place-items-center rounded-[12px] border border-white/15 bg-white/5"><Minus size={18} /></button>
                  <button type="button" onClick={() => onAction({ t: 'raise', to: raiseTo })} className="h-12 flex-1 rounded-[12px] bg-(--accent) text-base font-black text-(--accent-ink)">{raiseTo === range[1] ? `${t.allIn} ${raiseTo}` : t.raiseTo(raiseTo)}</button>
                  <button type="button" aria-label="+1" onClick={() => setRaiseTo((x) => Math.min(range[1], x + 1))} className="grid h-12 w-12 place-items-center rounded-[12px] border border-white/15 bg-white/5"><Plus size={18} /></button>
                </div>
                <button type="button" onClick={() => setRaising(false)} className="mt-1.5 w-full py-1 text-[11px] font-bold text-white/45">{t.cancel}</button>
              </div>
            ) : (
              <div className={`grid gap-2 ${toCall > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {toCall > 0 && <button type="button" onClick={() => onAction({ t: 'fold' })} className="h-14 rounded-[12px] border border-[#ff6b7a]/40 bg-[#ff6b7a]/10 text-sm font-black text-[#ff9aa4]">{t.fold}</button>}
                <button type="button" onClick={() => onAction({ t: 'call' })} className="h-14 rounded-[12px] border border-white/20 bg-white/[0.07] text-sm font-black text-white">{toCall > 0 ? t.call(toCall) : t.check}</button>
                <button type="button" disabled={!range} onClick={() => { if (range) { setRaiseTo(presets[1]?.to ?? range[0]); setRaising(true); } }} className="h-14 rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink) disabled:opacity-30">{t.raise} ▴</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
