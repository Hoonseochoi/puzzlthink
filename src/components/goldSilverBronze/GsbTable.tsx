"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, LockKeyhole, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { personaName } from '@/lib/aiPersona';
import { type GameState, type Stones, ZERO, actor, alive, canForm, legalBet, publicRemaining, weightOf } from '@/lib/goldSilverBronze';
import { type GsbRoom, type GsbRoomAction, GSB_WARN_SEC } from '@/lib/goldSilverBronzeRoom';
import type { PersonaSay } from '@/components/ui/AiPersona';
import type { GsbCopy } from './copy';
import { GsbChip } from './GsbArt';
import GsbScale, { type PanSide, stoneList, useCountUp } from './GsbScale';
import { BetPad, Burst, FlyingChips, type Flight, MyStrip, NotesSheet, SeatCard, type SeatInfo, type SeatStatus, ShowdownPanel, StonePicker } from './GsbParts';
import { type GsbPeek, GsbPeekPanel } from './GsbPeek';
import { gsbTalk } from './talk';
import { gsbSoundOn, playChips, playKill, playLid, playLose, playScale, playStone, playTick, playTurn, playWin, setGsbSound } from './sound';

/** Seat names as the table shows them: 나 / the AI's persona / the player's name. */
export const gsbNamer = (room: GsbRoom, mySeat: number | null, t: GsbCopy, en: boolean) => (s: number) => {
  if (s === mySeat && !room.local) return t.you;
  const persona = room.ai[s] ? room.persona[s] : null;
  return persona ? personaName(persona, en) : room.seats[s]?.name ?? `P${s + 1}`;
};

/** A ticking clock (1 s) while a turn clock matters. */
function useSecondTick(on: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!on) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [on]);
  return now;
}

/** The smallest weight that ends the game when I open with it (a follower can't reach w − 2), if I am ahead. */
function killWeightFor(g: GameState, me: number, inv: Stones) {
  if (g.leader !== me || g.phase !== 'place' || g.players[me].placedWeight !== null) return null;
  const mine = g.players[me].chips;
  if (alive(g).some((p) => p !== me && g.players[p].chips >= mine)) return null;
  for (let w = g.rules.leaderMin; w <= g.rules.leaderMax; w++) {
    if (!canForm(w, inv)) continue;
    const victim = g.order.slice(1).find((f) => publicRemaining(g, f) < w - g.rules.tolerance);
    if (victim !== undefined) return { w, victim };
  }
  return null;
}

export default function GsbTable({ room, mySeat, onAction, t, locale, rooms = false, pending = false, peek = null }: {
  room: GsbRoom; mySeat: number | null; onAction: (a: GsbRoomAction) => void; t: GsbCopy; locale: string; rooms?: boolean;
  /** Rooms: my stones are on their way to the server. */
  pending?: boolean;
  /** 어려움 AI match: the opponents' counting is covered until opened (null everywhere else). */
  peek?: GsbPeek | null;
}) {
  const reduce = useReducedMotion();
  const en = locale === 'en';
  const g = room.game;
  const [pick, setPick] = useState<Stones>({ ...ZERO });
  const [notesFor, setNotesFor] = useState<number | null | 'open'>(null);
  const [sound, setSound] = useState(true);
  const [says, setSays] = useState<Record<number, PersonaSay>>({});
  const [flights, setFlights] = useState<Flight[]>([]);
  const [burst, setBurst] = useState<string | null>(null);
  const [stamps, setStamps] = useState<Record<number, { stamp: string; amount?: number; at: number }>>({});
  // Same device: the seat whose private view is open right now (null: covered).
  const [openFor, setOpenFor] = useState<number | null>(null);
  const seenN = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  useEffect(() => { const id = window.setTimeout(() => setSound(gsbSoundOn()), 0); return () => window.clearTimeout(id); }, []);

  const turn = g ? actor(g) : null;
  const local = !!room.local;
  const viewer = local ? (turn !== null && openFor === turn ? turn : null) : mySeat;
  const myTurn = !!g && turn !== null && turn === viewer && !room.ai[turn];
  const nameOf = useMemo(() => gsbNamer(room, mySeat, t, en), [room, mySeat, t, en]);
  const seats: SeatInfo[] = useMemo(() => room.seats.map((s, i) => ({ seat: i, name: s?.name ?? `P${i + 1}`, persona: room.persona[i], ai: room.ai[i] })), [room.seats, room.persona, room.ai]);
  const clockOn = !!room.turnSec && room.phase === 'playing';
  const now = useSecondTick(clockOn);
  const secsLeft = clockOn && room.deadline < Number.MAX_SAFE_INTEGER && now ? Math.max(0, Math.ceil((room.deadline - now) / 1000)) : null;

  // Clear my picked stones whenever it is not my turn to place.
  const placingKey = g ? `${g.round}-${g.placeIdx}-${viewer}` : '';
  useEffect(() => { const id = window.setTimeout(() => setPick({ ...ZERO }), 0); return () => window.clearTimeout(id); }, [placingKey]);

  // Every new move: its sound, stamp, chips in flight and a line of talk.
  const last = room.last;
  useEffect(() => {
    if (!g || !last || last.n === seenN.current) return;
    const first = seenN.current === 0;
    seenN.current = last.n;
    if (first) return;
    // Delayed pieces of one move's animation live in a ref: a later state change must not cancel them.
    const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
    const k = String(last.n);
    later(() => {
      const stamp = t.stamp[last.kind];
      if (stamp) setStamps((s) => ({ ...s, [last.seat]: { stamp, amount: last.kind === 'bet' || last.kind === 'raise' ? last.amount : undefined, at: Date.now() } }));
      if (last.kind === 'place') { playStone('gold'); later(playScale, 260); }
      if (last.kind === 'ante') {
        playStone('silver'); later(playScale, 260);
        later(() => { playChips(); setFlights(g.order.map((s) => ({ key: `${k}a${s}`, from: `[data-gsb-seat="${s}"]`, to: '[data-gsb-pot]', count: 3 }))); }, 700);
      }
      if (last.kind === 'bet' || last.kind === 'raise' || last.kind === 'call') { playChips(); setFlights([{ key: `${k}b`, from: `[data-gsb-seat="${last.seat}"]`, to: '[data-gsb-pot]', count: last.kind === 'call' ? 2 : 4 }]); }
      if (last.kind === 'kill') playKill();
      if (last.kind === 'showdown') later(playLid, 300);
      const rec = g.history[g.history.length - 1];
      if ((last.kind === 'showdown' || last.kind === 'fold') && rec && g.phase === 'roundEnd') {
        const delay = last.kind === 'showdown' ? 3400 : 900;
        later(() => {
          if (rec.winner !== null) setFlights([{ key: `${k}w`, from: '[data-gsb-pot]', to: `[data-gsb-seat="${rec.winner}"]`, count: 6 }]);
          if (rec.shared) { playChips(); setFlights(rec.shared.seats.map((s) => ({ key: `${k}s${s}`, from: '[data-gsb-pot]', to: `[data-gsb-seat="${s}"]`, count: 4 }))); }
          const iWon = rec.winner !== null && (local || rec.winner === mySeat);
          if (iWon) { playWin(); setBurst(k); } else if (rec.winner !== null && mySeat !== null && rec.seats.includes(mySeat) && !local) playLose();
        }, delay);
        // One AI talks about the round it just won or lost.
        const talker = rec.winner !== null && room.ai[rec.winner] ? rec.winner : rec.seats.find((s) => room.ai[s] && s !== rec.winner);
        if (talker !== undefined && talker !== null) {
          const line = gsbTalk(room.persona[talker] ?? 'calc', { ...last, seat: talker, kind: 'showdown' }, en, { won: talker === rec.winner });
          if (line) later(() => setSays((s) => ({ ...s, [talker]: { text: line, key: last.n } })), delay + 300);
        }
      }
      if (room.ai[last.seat] && last.kind !== 'showdown') {
        const line = gsbTalk(room.persona[last.seat] ?? 'calc', last, en);
        if (line) setSays((s) => ({ ...s, [last.seat]: { text: line, key: last.n } }));
      }
    }, 0);
  }, [last, g, t, en, room.ai, room.persona, mySeat, local]);

  // My turn: a soft ping (and on one phone, cover the screen for the next person).
  const turnKey = g ? `${g.round}-${g.phase}-${g.placeIdx}-${g.betLog.length}-${turn}` : '';
  useEffect(() => { if (myTurn) playTurn(); }, [turnKey, myTurn]);
  // Stamps fade after a moment.
  useEffect(() => {
    const id = window.setInterval(() => setStamps((s) => { const now2 = Date.now(); const next = Object.fromEntries(Object.entries(s).filter(([, v]) => now2 - v.at < 1700)); return Object.keys(next).length === Object.keys(s).length ? s : next; }), 400);
    return () => window.clearInterval(id);
  }, []);

  const onRow = useCallback((i: number, decisive: boolean) => playTick(decisive && i < 3), []);
  if (!g) return null;

  const n = g.players.length;
  const leader = g.leader;
  const rec = g.history[g.history.length - 1];
  const thisRound = rec && rec.round === g.round && (g.phase === 'roundEnd' || g.phase === 'gameOver') ? rec : null;
  const shown = thisRound?.outcome === 'showdown';
  // The right pan: me if I follow, else the follower placing now (or the last to place).
  const followers = g.order.slice(1);
  const focus = viewer !== null && viewer !== leader && followers.includes(viewer) ? viewer
    : followers.find((s, i) => g.phase === 'place' && g.placeIdx === i + 1) ?? followers[followers.length - 1] ?? (leader + 1) % n;
  const placing = g.phase === 'place' && myTurn;
  const panOf = (s: number): PanSide => {
    const p = g.players[s];
    const weight = thisRound ? (thisRound.weights[s] || null) : p.placedWeight;
    let stones: PanSide['stones'] = null;
    if (shown && thisRound?.hands[s]) stones = stoneList(thisRound.hands[s]);
    else if (placing && s === viewer) stones = stoneList(pick);
    else if (s === viewer && p.placed) stones = stoneList(p.placed);
    else if (room.phase === 'finished' && g.handLog.length && thisRound) stones = stoneList(g.handLog[g.handLog.length - 1]?.[s]);
    const live = placing && s === viewer ? weightOf(pick) || null : weight;
    const glow = thisRound?.winner === s ? 'win' : turn === s ? 'turn' : null;
    return { weight: live, stones: live === null ? [] : stones, label: `${nameOf(s)}${s === leader ? ` · ${t.leaderTag}` : ''}`, glow };
  };
  const range = g.phase === 'place' && g.players[leader].placedWeight !== null ? ([Math.max(1, g.players[leader].placedWeight! - g.rules.tolerance), g.players[leader].placedWeight! + g.rules.tolerance] as [number, number]) : null;
  const extras = followers.filter((s) => s !== focus);
  const kill = g.phase === 'gameOver' && g.endReason === 'followerWeight';
  const myInv = viewer !== null ? g.players[viewer].stones : ZERO;
  // Covered: no opponent counting at all, the kill-weight pointer included (it reads their weight left).
  const covered = !!peek?.covered;
  const killHint = placing && viewer !== null && !covered ? killWeightFor(g, viewer, myInv) : null;
  const myRange: [number, number] = viewer === leader ? [g.rules.leaderMin, g.rules.leaderMax] : range ?? [1, 1];
  const lb = myTurn && g.phase === 'betting' && viewer !== null ? legalBet(g, viewer) : null;
  const statusOf = (s: number): SeatStatus => ({
    thinking: room.think?.seat === s,
    stamp: stamps[s]?.stamp, amount: stamps[s]?.amount,
    clock: turn === s && !room.ai[s] && secsLeft !== null && secsLeft <= GSB_WARN_SEC ? secsLeft : null,
  });
  const others = seats.filter((s) => (local ? s.seat !== viewer : s.seat !== mySeat));
  const showCover = local && room.phase === 'playing' && turn !== null && (g.phase === 'place' || g.phase === 'betting') && openFor !== turn;
  const message = phaseMessage();

  function phaseMessage() {
    if (!g) return '';
    if (g.phase === 'gameOver') return g.endReason ? t.ending[g.endReason](nameOf(g.stuck ?? g.leader)) : '';
    if (g.phase === 'roundEnd') return thisRound?.outcome === 'fold' ? t.foldWin(nameOf(thisRound.winner ?? 0)) : '';
    if (g.phase === 'reveal') return t.revealWait;
    if (g.phase === 'place') {
      if (turn === leader) return turn === viewer ? t.leadYou : t.leadOpp(nameOf(leader));
      return turn === viewer && range ? t.followYou(range[0], range[1]) : t.followOpp(nameOf(turn ?? 0));
    }
    return turn === viewer ? t.betYou : t.betOpp(nameOf(turn ?? 0));
  }

  return (
    <div className="relative mx-auto flex w-full max-w-[560px] flex-col gap-2 pb-[calc(env(safe-area-inset-bottom)+8px)]" data-testid="gsb-table">
      <FlyingChips flights={flights} />
      {/* Opponents. */}
      <div className="flex gap-1.5">
        {others.map((info) => (
          <SeatCard key={info.seat} g={g} info={info} t={t} en={en} leader={info.seat === leader} turn={turn === info.seat} status={statusOf(info.seat)} say={says[info.seat] ?? null}
            compact={others.length > 2} onNotes={() => setNotesFor(info.seat)} covered={covered} />
        ))}
      </div>

      {/* Round, pot, the message line. */}
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-mono text-[10px] font-black tracking-[.2em] text-(--accent)">{t.round(g.round)}</span>
        <Pot pot={g.phase === 'betting' ? g.pot : g.phase === 'place' ? g.carry : thisRound?.pot ?? 0} carried={g.phase === 'place' ? 0 : g.bet?.carried ?? thisRound?.carried ?? 0} t={t} />
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => setNotesFor('open')} data-testid="gsb-notes-btn"
            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold ${covered ? 'border-(--accent)/45 bg-(--accent)/10 text-(--accent)' : 'border-white/15 bg-white/5 text-white/70'}`}>
            {covered && <LockKeyhole size={10} />}{t.notes}{peek?.opened && <Eye size={10} className="text-(--accent)" aria-label={t.peek.opened} />}
          </button>
          <button type="button" onClick={() => { setGsbSound(!sound); setSound(!sound); }} aria-label={t.sound} className="rounded-md border border-white/15 bg-white/5 p-1 text-white/60">{sound ? <Volume2 size={13} /> : <VolumeX size={13} />}</button>
        </span>
      </div>

      {/* The scale. */}
      <div className="relative rounded-[18px] border border-[#f2c14e]/15 px-1 pb-1 pt-4" style={{ background: 'radial-gradient(80% 70% at 50% 0%, rgba(255,210,130,.13), transparent 70%), linear-gradient(180deg, #102a35 0%, #0a1a22 70%, #08131a 100%)' }}>
        <GsbScale left={panOf(leader)} right={panOf(focus)} range={range} reveal={shown} kill={kill} />
        {extras.length > 0 && (
          <div className="mt-1 flex justify-center gap-2">
            {extras.map((s) => { const pan = panOf(s); return (
              <span key={s} className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${turn === s ? 'border-(--accent)/70 text-(--accent)' : 'border-white/10 text-white/60'}`}>
                {nameOf(s)} <b className="font-mono">{pan.weight === null ? '—' : `${pan.weight}g`}</b>
              </span>
            ); })}
          </div>
        )}
        <Burst burstKey={burst} />
        <AnimatePresence>
          {kill && (
            <motion.div key="kill" initial={reduce ? { opacity: 0 } : { scale: 2.4, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}
              className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 rounded-[10px] border-[3px] border-(--accent) bg-black/85 px-4 py-1.5 text-center shadow-[0_0_40px_var(--accent-glow)]">
              <p className="font-mono text-[22px] font-black tracking-[.12em] text-(--accent)">KILL WEIGHT</p>
              <p className="text-[11px] font-bold text-white/75">{nameOf(g.stuck ?? 0)} · {publicRemaining(g, g.stuck ?? 0)}g</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        <motion.p key={message} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="min-h-[18px] break-keep px-1 text-center text-[12.5px] font-bold text-white/75" data-testid="gsb-message">
          {message}
        </motion.p>
      </AnimatePresence>

      {shown && thisRound && <ShowdownPanel rec={thisRound} names={nameOf} me={local ? null : mySeat} t={t} onRow={onRow} />}

      {/* Me, then the dock. */}
      {viewer !== null && <MyStrip g={g} seat={viewer} info={seats[viewer]} t={t} en={en} leader={viewer === leader} turn={myTurn} status={statusOf(viewer)} hidden={false} />}

      <div className="rounded-[16px] border border-white/10 bg-[#0e0f14]/95 p-2.5 shadow-[0_-10px_40px_rgba(0,0,0,.5)]">
        {placing && viewer !== null && pending ? (
          <p className="flex h-[52px] items-center justify-center gap-2 text-[12.5px] font-bold text-(--accent)">{t.sending}</p>
        ) : placing && viewer !== null ? (
          <StonePicker inv={myInv} range={myRange} value={pick} onChange={(s) => { setPick(s); const added = (['gold', 'silver', 'bronze'] as const).find((c) => s[c] > pick[c]); if (added) playStone(added); }}
            onPlace={() => onAction({ t: 'place', hand: pick })} t={t} hint={killHint ? t.killHint(nameOf(killHint.victim), killHint.w) : null} />
        ) : lb ? (
          <BetPad lb={lb} pot={g.pot} t={t} onBet={(b) => onAction({ t: 'bet', kind: b.kind, amount: b.amount })} />
        ) : g.phase === 'roundEnd' && room.phase === 'playing' ? (
          <NextBar room={room} t={t} canSkip={!rooms} onNext={() => onAction({ t: 'next' })} />
        ) : (
          <p className="flex h-[52px] items-center justify-center gap-2 text-[12.5px] font-bold text-white/45">
            {room.phase === 'finished' ? message : turn !== null ? (room.ai[turn] ? `${nameOf(turn)} · ${t.thinking}…` : t.waitTurn) : t.waitTurn}
          </p>
        )}
        {local && viewer !== null && (
          <button type="button" onClick={() => setOpenFor(null)} className="mt-2 flex w-full items-center justify-center gap-1 text-[11px] font-bold text-white/40"><EyeOff size={12} />{t.hideBtn}</button>
        )}
      </div>

      {showCover && turn !== null && (
        <div className="fixed inset-0 z-[75] flex flex-col items-center justify-center gap-4 bg-[#07080b]/97 px-6 text-center backdrop-blur">
          <p className="font-mono text-[11px] font-black tracking-[.25em] text-(--accent)">{t.round(g.round)}</p>
          <p className="text-3xl font-black text-white">{t.passTo(nameOf(turn))}</p>
          <p className="break-keep text-sm text-white/55">{t.passHint}</p>
          <button type="button" onClick={() => setOpenFor(turn)} className="mt-2 flex h-14 items-center gap-2 rounded-[14px] bg-(--accent) px-8 text-base font-black text-(--accent-ink) shadow-[0_0_30px_var(--accent-glow)]"><Eye size={18} />{t.passReady}</button>
        </div>
      )}
      {notesFor !== null && <NotesSheet g={g} seats={seats} viewer={viewer} focus={notesFor === 'open' ? null : notesFor} t={t} onClose={() => setNotesFor(null)}
        cover={covered && peek ? <GsbPeekPanel peek={peek} t={t} /> : undefined} />}
    </div>
  );
}

function Pot({ pot, carried, t }: { pot: number; carried: number; t: GsbCopy }) {
  const v = useCountUp(pot);
  return (
    <span data-gsb-pot className="flex items-center gap-1.5 rounded-full border border-(--accent)/35 bg-black/50 px-2.5 py-1">
      <span className="text-[10px] font-bold text-white/50">{t.pot}</span>
      <span className="relative flex">{[0, 1, 2].map((i) => <span key={i} className={i ? '-ml-2.5' : ''}><GsbChip size={15} /></span>)}</span>
      <b className="font-mono text-[15px] font-black tabular-nums text-[#ffe3a0]">{v}</b>
      {carried > 0 && <span className="text-[9.5px] font-bold text-(--accent)/80">{t.carried(carried)}</span>}
    </span>
  );
}

/** After a round: the next one starts by itself; at this table the player may go on sooner. */
function NextBar({ room, t, canSkip, onNext }: { room: GsbRoom; t: GsbCopy; canSkip: boolean; onNext: () => void }) {
  const now = useSecondTick(true);
  const secs = now ? Math.max(0, Math.ceil((room.holdUntil - now) / 1000)) : null;
  return (
    <div className="flex items-center gap-2">
      <p className="flex-1 text-center text-[12px] font-bold text-white/50">{secs !== null ? t.nextIn(secs) : ''}</p>
      {canSkip && <button type="button" onClick={onNext} className="flex h-[48px] items-center gap-1.5 rounded-[12px] bg-(--accent) px-5 text-sm font-black text-(--accent-ink)"><SkipForward size={15} />{t.next}</button>}
    </div>
  );
}
