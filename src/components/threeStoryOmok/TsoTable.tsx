"use client";

import { useEffect, useRef, useState } from 'react';
import { Clock3, Eye, Flag, Layers, Volume2, VolumeX } from 'lucide-react';
import {
  type LogStep, type TsoSeat, N_CELLS, OPENING, TSO_PLY_LIMIT, TSO_STONES, inOpening, moveTargets, movableFrom, other, placeTargets,
} from '@/lib/threeStoryOmok';
import { TSO_WARN_SEC, type TsoRoom, type TsoRoomAction, tsoWaitingOn } from '@/lib/threeStoryOmokRoom';
import { BTN, BTN_ACCENT } from '../ui/gameUi';
import type { TsoCopy } from './copy';
import TsoBoard from './TsoBoard';
import { StoneIcon } from './TsoStones';
import { TSO_GOLD, TSO_SEAT } from './palette';
import { playPlace, playRoundLose, playRoundWin, playStack, setTsoSound, tsoSoundOn } from './sound';

export const tsoName = (room: TsoRoom, seat: TsoSeat, mySeat: number | null, t: TsoCopy) =>
  seat === mySeat ? t.you : room.ai[seat] && !room.away?.[seat] ? `${t.ai} · ${t.levelName[room.level]}` : room.seats[seat]?.name ?? t.opp;

export const lastAction = (log: LogStep[]) => {
  for (let i = log.length - 1; i >= 0; i--) { const s = log[i]; if (s.k !== 'pass') return s; }
  return null;
};

function SeatCard({ room, seat, mySeat, t, active, right }: { room: TsoRoom; seat: TsoSeat; mySeat: number | null; t: TsoCopy; active: boolean; right?: boolean }) {
  const m = room.match;
  const g = m.round;
  const col = TSO_SEAT[seat].base;
  return (
    <div className={`relative flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border px-2 py-1.5 transition ${right ? 'flex-row-reverse text-right' : ''} ${active ? 'bg-black/45' : 'border-white/10 bg-black/30'}`}
      style={active ? { borderColor: col, boxShadow: `0 0 0 1px ${col}55, 0 0 22px ${col}55` } : undefined} data-testid={`tso-seat-${seat}`} data-active={active ? 1 : undefined}>
      {active && <span className={`absolute -top-2 ${right ? 'left-2' : 'right-2'} rounded-full px-1.5 py-px text-[9px] font-black text-white shadow`} style={{ background: col }}>{t.turnChip}</span>}
      <StoneIcon seat={seat} size={30} glow={active} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-bold text-white/80">{tsoName(room, seat, mySeat, t)}</p>
        <p className={`flex items-center gap-1.5 ${right ? 'justify-end' : ''}`}>
          <span className="flex gap-0.5" aria-label={`${m.wins[seat]} ${t.wins}`}>{[0, 1].map((i) => <i key={i} className={`h-2.5 w-2.5 rounded-full border ${i < m.wins[seat] ? 'border-(--accent) bg-(--accent)' : 'border-white/25'}`} />)}</span>
          <span className="font-mono text-[11px] text-white/55 tabular-nums">{t.inHand} <b className="text-white/90">{g.supply[seat]}</b>/{TSO_STONES}</span>
        </p>
      </div>
    </div>
  );
}

/** The game screen: shared by the AI match and rooms. */
export default function TsoTable({ room, mySeat, onAction, t, rooms = false }: {
  room: TsoRoom; mySeat: number | null; onAction: (a: TsoRoomAction) => void; t: TsoCopy; rooms?: boolean;
}) {
  const m = room.match;
  const g = m.round;
  const me = (mySeat === 0 || mySeat === 1 ? mySeat : null) as TsoSeat | null;
  const [selected, setSelected] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  /** The order choice of this round number is folded away, so the board of the round that just ended shows (a 1-star review, 12/28: the next round's screen covered how the last one ended). */
  const [peekAt, setPeekAt] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [sound, setSound] = useState(true);
  useEffect(() => { const id = window.setTimeout(() => setSound(tsoSoundOn()), 0); return () => window.clearTimeout(id); }, []);
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(id); }, []);

  const waiting = tsoWaitingOn(m);
  const myTurn = me !== null && m.phase === 'play' && waiting === me && !room.ai[me];
  const opening = inOpening(g);
  const placeable = myTurn ? placeTargets(g, me) : [];
  const movable = myTurn ? movableFrom(g, me) : [];
  const targets = myTurn && selected !== null ? moveTargets(g, me, selected) : [];
  const forbidden = myTurn && opening ? Array.from({ length: N_CELLS }, (_, c) => c).filter((c) => !g.stacks[c].length && !placeable.includes(c)) : [];
  const last = lastAction(g.log);

  // Picks belong to one position: clear them whenever the board changes.
  const key = `${m.gid}:${m.rounds.length}:${g.ply}:${m.phase}`;
  const keyRef = useRef(key);
  useEffect(() => {
    if (keyRef.current === key) return;
    keyRef.current = key;
    const id = window.setTimeout(() => { setSelected(null); setPending(null); }, 0);
    return () => window.clearTimeout(id);
  }, [key]);
  // Sounds.
  const plyRef = useRef(g.ply);
  const roundsRef = useRef(m.rounds.length);
  useEffect(() => {
    if (g.ply > plyRef.current && last) { if (last.k === 'move' && g.stacks[last.to].length > 1) playStack(g.stacks[last.to].length); else playPlace(); }
    plyRef.current = g.ply;
  }, [g.ply, last, g.stacks]);
  useEffect(() => {
    if (m.rounds.length > roundsRef.current) {
      const r = m.rounds[m.rounds.length - 1];
      if (me !== null && r.winner !== null) { if (r.winner === me) playRoundWin(); else playRoundLose(); }
    }
    roundsRef.current = m.rounds.length;
  }, [m.rounds, me]);

  const tap = (c: number) => {
    if (!myTurn) return;
    if (selected !== null && targets.includes(c)) { onAction({ t: 'act', a: { k: 'move', from: selected, to: c } }); setSelected(null); return; }
    if (movable.includes(c)) { setSelected(selected === c ? null : c); setPending(null); return; }
    if (placeable.includes(c)) {
      setSelected(null);
      if (pending === c) { onAction({ t: 'act', a: { k: 'place', to: c } }); setPending(null); } else setPending(c);
      return;
    }
    setSelected(null); setPending(null);
  };

  const secs = rooms && room.deadline < 1e14 && now ? Math.max(0, Math.ceil((room.deadline - now) / 1000)) : null;
  const waitName = waiting !== null ? tsoName(room, waiting, mySeat, t) : '';
  const openingLeft = opening && me !== null ? OPENING.slice(g.ply).findIndex((who) => (who === 'first' ? g.first : other(g.first)) !== me) : 0;
  const myLeftInOpening = opening ? (openingLeft < 0 ? OPENING.length - g.ply : openingLeft) : 0;
  const hint = !myTurn ? null
    : selected !== null ? t.hintSelected
      : pending !== null ? t.hintPlace
        : opening ? t.hintOpening(myLeftInOpening)
          : g.supply[me] === 0 ? t.hintNoStones : t.hintTurn;
  const lastRound = m.rounds[m.rounds.length - 1];
  const chooseKey = `${m.gid}:${m.rounds.length}`;
  const peek = m.phase === 'choose' && !!lastRound && peekAt === chooseKey;
  const showEnd = (m.phase === 'between' || m.phase === 'finished' || peek) && lastRound;
  const roundNo = m.phase === 'play' || m.phase === 'choose' ? m.rounds.length + 1 : m.rounds.length;
  const firstSeat = g.first;
  const view: TsoSeat = me ?? 0;

  return (
    <div className="mx-auto w-full max-w-[640px]" data-testid="tso-table" data-phase={m.phase} data-turn={waiting ?? ''} data-ply={g.ply}>
      <div className="flex items-stretch gap-2">
        <SeatCard room={room} seat={view} mySeat={mySeat} t={t} active={waiting === view && m.phase !== 'between'} />
        <SeatCard room={room} seat={other(view)} mySeat={mySeat} t={t} active={waiting === other(view) && m.phase !== 'between'} right />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[11px] font-bold text-white/55">
        <span className="flex items-center gap-1.5"><Layers size={12} className="text-(--accent)" />{t.round(Math.max(1, roundNo))} · {t.bestOf}</span>
        {m.phase === 'play' || showEnd
          ? <span className="font-mono tabular-nums">{opening ? t.openingStep(Math.min(g.ply + 1, 6)) : `${t.actions} ${t.ofActions(g.ply, TSO_PLY_LIMIT)}`} · {t.firstIs(tsoName(room, firstSeat, mySeat, t))}</span>
          : null}
      </div>

      <div className="relative mt-1 rounded-[16px] border border-white/10 bg-black/25 p-1 sm:p-2" data-testid="tso-board">
        <TsoBoard
          view={{ stacks: g.stacks, selected, targets, placeable: selected === null ? placeable : [], forbidden, ghost: pending !== null && me !== null ? { cell: pending, seat: me } : null, last: last ? { from: last.k === 'move' ? last.from : undefined, to: last.to } : null, win: showEnd ? g.win?.cells ?? [] : [] }}
          onCell={myTurn ? tap : undefined}
          label={t.title}
        />
        {m.phase === 'choose' && !peek && (
          <div className="absolute inset-0 flex items-center justify-center rounded-[16px] bg-black/55 p-3 backdrop-blur-[2px]" data-testid="tso-choose">
            <div className="w-full max-w-[340px] rounded-[14px] border border-(--accent)/50 bg-[#15131c]/95 p-4 text-center shadow-[0_0_40px_rgba(245,184,61,.25)]">
              <p className="text-base font-black text-white">{t.chooseTitle(m.rounds.length + 1)}</p>
              {me !== null && m.chooser === me && !room.ai[me] ? (
                <>
                  <p className="mt-1 break-keep text-[12px] text-white/60">{t.chooseYou(m.rounds.length === 0)}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => onAction({ t: 'order', first: true })} className={`${BTN_ACCENT} py-3 text-sm`} data-testid="tso-first">{t.goFirst}</button>
                    <button type="button" onClick={() => onAction({ t: 'order', first: false })} className={`${BTN} py-3 text-sm`} data-testid="tso-second">{t.goSecond}</button>
                  </div>
                </>
              ) : <p className="mt-2 text-[13px] text-white/60">{t.chooseOpp(tsoName(room, m.chooser, mySeat, t))}</p>}
              <p className="mt-3 break-keep text-[11px] leading-4 text-white/45">{t.chooseNote}</p>
              {lastRound && <button type="button" onClick={() => setPeekAt(chooseKey)} className={`${BTN} mt-3 w-full py-2.5`} data-testid="tso-peek"><Eye size={14} />{t.peekLast}</button>}
            </div>
          </div>
        )}
        {peek && lastRound && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center px-3" data-testid="tso-peek-bar">
            <div className="pointer-events-auto rounded-[14px] border border-(--accent)/60 bg-[#15131c]/95 px-4 py-2.5 text-center shadow-[0_0_30px_rgba(245,184,61,.3)]">
              <p className="text-[13px] font-black text-white">
                {t.round(m.rounds.length)} · {lastRound.winner === null ? t.roundDraw : lastRound.winner === me ? t.youWin : me !== null ? t.youLose : t.roundWin(tsoName(room, lastRound.winner, mySeat, t))}
                <span className="ml-2 text-[12px] font-bold text-(--accent)">{t.ending[lastRound.ending]}</span>
              </p>
              <button type="button" onClick={() => setPeekAt(null)} className={`${BTN_ACCENT} mt-1.5 px-3 py-1.5`} data-testid="tso-peek-back">{t.peekBack(m.rounds.length + 1)}</button>
            </div>
          </div>
        )}
        {showEnd && m.phase === 'between' && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center px-3" data-testid="tso-round-end">
            <div className="pointer-events-auto rounded-[14px] border border-(--accent)/60 bg-[#15131c]/95 px-4 py-2.5 text-center shadow-[0_0_30px_rgba(245,184,61,.3)]">
              <p className="text-[15px] font-black text-white">
                {lastRound.winner === null ? t.roundDraw : lastRound.winner === me ? t.youWin : me !== null ? t.youLose : t.roundWin(tsoName(room, lastRound.winner, mySeat, t))}
                <span className="ml-2 text-[12px] font-bold text-(--accent)">{t.ending[lastRound.ending]}</span>
              </p>
              <div className="mt-1 flex items-center justify-center gap-2 text-[11px] text-white/55">
                <span className="font-mono">{m.wins[view]} : {m.wins[other(view)]}</span>
                {room.solo
                  ? <button type="button" onClick={() => onAction({ t: 'next' })} className={`${BTN_ACCENT} px-3 py-1.5`} data-testid="tso-next">{t.nextRound}</button>
                  : <span>{t.nextIn(Math.max(0, Math.ceil((room.holdUntil - now) / 1000)))}</span>}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 flex min-h-[44px] items-center gap-2 px-1">
        <p className={`min-w-0 flex-1 break-keep text-[12.5px] font-bold leading-snug ${myTurn ? 'text-(--accent)' : 'text-white/55'}`} data-testid="tso-hint" aria-live="polite">
          {m.phase === 'play' && (myTurn ? <><span className="mr-1.5 rounded-full bg-(--accent) px-2 py-0.5 text-[10px] text-(--accent-ink)">{t.turnYou}</span>{hint}</> : room.ai[waiting!] ? `${t.turnOpp(waitName)} ${t.thinking}` : t.turnOpp(waitName))}
          {m.phase === 'play' && opening && <span className="mt-0.5 block text-[11px] font-normal text-white/45">{t.openingHelp}</span>}
        </p>
        {secs !== null && m.phase !== 'between' && <span className={`flex items-center gap-1 rounded-md px-2 py-1 font-mono text-xs font-bold ${secs <= TSO_WARN_SEC ? 'bg-[#b3261e]/30 text-[#ff8a80]' : 'bg-white/5 text-white/60'}`}><Clock3 size={12} />{t.timeLeft(secs)}</span>}
        {pending !== null && myTurn && (
          <>
            <button type="button" onClick={() => setPending(null)} className={`${BTN} px-2.5`}>{t.cancelPick}</button>
            <button type="button" onClick={() => { onAction({ t: 'act', a: { k: 'place', to: pending } }); setPending(null); }} className={`${BTN_ACCENT} px-3`} data-testid="tso-confirm">{t.confirmPlace}</button>
          </>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/10 px-1 pt-2 text-[11px] text-white/50">
        <span className="flex items-center gap-1"><StoneIcon seat={0} size={14} /><StoneIcon seat={1} size={14} />{t.legendTop}</span>
        <span className="flex items-center gap-1"><b className="rounded-full bg-[#14111f] px-1.5 font-mono text-[10px] text-white ring-1 ring-white/40">2F</b>{t.legendHeight}</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-full border-2 shadow-[0_0_8px_rgba(255,207,74,.7)]" style={{ borderColor: TSO_GOLD, background: TSO_SEAT[0].base }} />{t.legendGold}</span>
        <span className="flex items-center gap-1"><svg width="22" height="8" aria-hidden><line x1="2" y1="4" x2="20" y2="4" stroke={TSO_GOLD} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="1 4" /></svg>{t.legendLink}</span>
        <span className="ml-auto flex gap-1.5">
          <button type="button" onClick={() => { setTsoSound(!sound); setSound(!sound); }} className={`${BTN} px-2 py-1.5`} aria-label={t.sound}>{sound ? <Volume2 size={13} /> : <VolumeX size={13} />}</button>
          {me !== null && m.phase !== 'finished' && !room.ai[me] && (
            confirmResign
              ? <><button type="button" onClick={() => setConfirmResign(false)} className={`${BTN} px-2 py-1.5`}>{t.cancel}</button><button type="button" onClick={() => { onAction({ t: 'resign' }); setConfirmResign(false); }} className="rounded-md bg-[#b3261e] px-2.5 py-1.5 text-xs font-extrabold text-white">{t.resign}</button></>
              : <button type="button" onClick={() => setConfirmResign(true)} className={`${BTN} px-2 py-1.5`} title={t.resignConfirm}><Flag size={13} />{t.resign}</button>
          )}
        </span>
      </div>
      {confirmResign && <p className="mt-1 px-1 text-right text-[11px] text-[#ff8a80]">{t.resignConfirm}</p>}
    </div>
  );
}
