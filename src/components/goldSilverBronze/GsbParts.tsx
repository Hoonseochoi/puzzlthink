"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Eraser, Hand, LockKeyhole, Minus, NotebookPen, Timer } from 'lucide-react';
import { type PersonaId, personaName } from '@/lib/aiPersona';
import {
  type GameState, type GsbColor, type LegalBet, type RoundRecord, type Stones, GSB_COLORS, GSB_START_WEIGHT, ZERO, countOf, fits, maxGoldIn,
  oppRemainingRange, publicRemaining, weightOf,
} from '@/lib/goldSilverBronze';
import { PersonaBubble, PersonaFace, type PersonaSay } from '@/components/ui/AiPersona';
import { Stone } from '@/components/StoneAvatar';
import type { GsbCopy } from './copy';
import { GsbChip, GsbStone, METAL } from './GsbArt';
import { useCountUp } from './GsbScale';

// ── Seats ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type SeatInfo = { seat: number; name: string; persona: PersonaId | null; ai: boolean };

export function SeatFace({ info, size = 30 }: { info: SeatInfo; size?: number }) {
  return info.ai && info.persona ? <PersonaFace id={info.persona} size={size} /> : <Stone name={info.name} size={size} />;
}

export type SeatStatus = { stamp?: string; amount?: number; thinking?: boolean; clock?: number | null };

/**
 * An opponent at the table: face, chips, weight left, the gold they may still hold, and what they just did.
 * `covered` (어려움, not opened): the weight left and the ranges are not computed at all, only a locked placeholder.
 */
export function SeatCard({ g, info, t, en, leader, turn, status, say, compact, onNotes, covered = false }: {
  g: GameState; info: SeatInfo; t: GsbCopy; en: boolean; leader: boolean; turn: boolean; status: SeatStatus; say: PersonaSay; compact: boolean; onNotes: () => void; covered?: boolean;
}) {
  const p = g.players[info.seat];
  const chips = useCountUp(p.chips);
  const left = covered ? 0 : publicRemaining(g, info.seat);
  const range = useMemo(() => (covered ? null : oppRemainingRange(g, info.seat, g.phase === 'place' || g.phase === 'betting' || g.phase === 'reveal' ? p.placedWeight : null)), [covered, g, info.seat, p.placedWeight]);
  const name = info.ai && info.persona ? personaName(info.persona, en) : info.name;
  const folded = p.folded && (g.phase === 'betting' || g.phase === 'reveal' || g.phase === 'roundEnd');
  return (
    <button type="button" onClick={onNotes} data-gsb-seat={info.seat}
      className={`relative min-w-0 flex-1 rounded-[12px] border px-2 py-1.5 text-left transition ${turn ? 'border-(--accent)/70 bg-(--accent)/[0.09] shadow-[0_0_22px_var(--accent-glow)]' : 'border-white/10 bg-black/35'} ${p.out ? 'opacity-40 grayscale' : folded ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="relative shrink-0"><SeatFace info={info} size={compact ? 26 : 32} /><PersonaBubble say={say} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <b className="truncate text-[12px] font-black text-white/90">{name}</b>
            {leader && <span className="shrink-0 rounded-[4px] bg-(--accent) px-1 text-[9px] font-black text-(--accent-ink)">{t.leaderTag}</span>}
          </span>
          <span className="flex items-center gap-1 font-mono text-[11px] font-bold text-[#ffe3a0]"><GsbChip size={11} />{chips}</span>
        </span>
        {covered ? <LockKeyhole size={12} className="shrink-0 text-(--accent)/70" /> : <NotebookPen size={12} className="shrink-0 text-white/30" />}
      </div>
      {covered ? (
        <div className="mt-1 flex items-center gap-1.5" aria-label={t.peek.tag} data-testid="gsb-seat-covered">
          <div className="h-1.5 min-w-0 flex-1 rounded-full bg-[repeating-linear-gradient(135deg,rgba(242,193,78,.35)_0_4px,rgba(255,255,255,.06)_4px_8px)] blur-[1px]" />
          <span className="shrink-0 font-mono text-[10px] font-black text-white/45">{t.peek.hiddenLeft}</span>
        </div>
      ) : (
      <div className="mt-1 flex items-center gap-1.5">
        <div className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10" aria-label={`${t.remaining} ${left}g`}>
          <motion.div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#8a5a0c] via-[#f2c14e] to-[#fff0b8]" animate={{ width: `${(100 * left) / GSB_START_WEIGHT}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
        </div>
        <span className="shrink-0 font-mono text-[10px] font-black text-white/70">{left}g</span>
      </div>
      )}
      {!compact && covered && (
        <div className="mt-1 flex gap-1" aria-hidden>
          {GSB_COLORS.map((c) => (
            <span key={c} className="flex items-center gap-0.5 rounded-[5px] bg-black/40 px-1 py-px font-mono text-[9.5px] font-bold text-white/35">
              <GsbStone color={c} size={10} pips={false} /><span className="blur-[2px]">{t.peek.hiddenRange}~{t.peek.hiddenRange}</span>
            </span>
          ))}
        </div>
      )}
      {!compact && range && (
        <div className="mt-1 flex gap-1">
          {GSB_COLORS.map((c) => (
            <span key={c} className="flex items-center gap-0.5 rounded-[5px] bg-black/40 px-1 py-px font-mono text-[9.5px] font-bold" style={{ color: METAL[c].text }}>
              <GsbStone color={c} size={10} pips={false} />{t.notesRange(range[c].min, range[c].max)}
            </span>
          ))}
        </div>
      )}
      <AnimatePresence>
        {status.thinking && (
          <motion.span key="think" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-white/70">
            {[0, 1, 2].map((i) => <motion.i key={i} className="h-1 w-1 rounded-full bg-(--accent)" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}
          </motion.span>
        )}
        {status.stamp && (
          <motion.span key={`${status.stamp}${status.amount ?? ''}`} initial={{ scale: 1.8, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            className={`absolute -right-1 -top-2 rounded-[5px] border-2 px-1.5 font-mono text-[11px] font-black ${status.stamp === 'DIE' ? 'border-[#ff8a8a] bg-[#3a0d0d] text-[#ffb3b3]' : status.stamp === 'HIT' || status.stamp === 'KILL' ? 'border-(--accent) bg-[#2b1d05] text-(--accent)' : 'border-white/50 bg-black/80 text-white'}`}>
            {status.stamp}{status.amount ? ` ${status.amount}` : ''}
          </motion.span>
        )}
      </AnimatePresence>
      {status.clock != null && <span className="absolute -left-1 -top-2 flex items-center gap-0.5 rounded-full bg-(--accent) px-1.5 font-mono text-[10px] font-black text-(--accent-ink)"><Timer size={9} />{status.clock}</span>}
    </button>
  );
}

/** My chips, my pouch and the weight I have left. */
export function MyStrip({ g, seat, info, t, en, leader, turn, status, hidden }: { g: GameState; seat: number; info: SeatInfo; t: GsbCopy; en: boolean; leader: boolean; turn: boolean; status: SeatStatus; hidden: boolean }) {
  const p = g.players[seat];
  const chips = useCountUp(p.chips);
  const name = info.ai && info.persona ? personaName(info.persona, en) : info.name;
  return (
    <div data-gsb-seat={seat} className={`relative flex items-center gap-2 rounded-[12px] border px-2.5 py-1.5 ${turn ? 'border-(--accent)/70 bg-(--accent)/[0.07]' : 'border-white/10 bg-black/40'}`}>
      <SeatFace info={info} size={30} />
      <div className="min-w-0">
        <p className="flex items-center gap-1 text-[12px] font-black">{name}{leader && <span className="rounded-[4px] bg-(--accent) px-1 text-[9px] font-black text-(--accent-ink)">{t.leaderTag}</span>}</p>
        <p className="flex items-center gap-1 font-mono text-[12px] font-black text-[#ffe3a0]"><GsbChip size={12} />{chips}</p>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        {GSB_COLORS.map((c) => (
          <span key={c} className="flex flex-col items-center">
            <GsbStone color={c} size={20} pips={false} />
            <span className="font-mono text-[10px] font-black leading-none" style={{ color: METAL[c].text }}>{hidden ? '·' : p.stones[c]}</span>
          </span>
        ))}
        <span className="ml-1 flex flex-col items-end gap-0.5">
          <span className="font-mono text-[13px] font-black leading-none text-white/85">{publicRemaining(g, seat)}g</span>
          <span className="text-[9px] font-bold leading-none text-white/40">{t.remaining}</span>
        </span>
      </div>
      <AnimatePresence>
        {status.stamp && (
          <motion.span key={`${status.stamp}${status.amount ?? ''}`} initial={{ scale: 1.8, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} exit={{ opacity: 0 }}
            className="absolute -top-2 left-8 rounded-[5px] border-2 border-(--accent) bg-[#2b1d05] px-1.5 font-mono text-[11px] font-black text-(--accent)">
            {status.stamp}{status.amount ? ` ${status.amount}` : ''}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Picking stones ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The pouch: tap a stone to put it on the scale, − to take one back; the weight and its range live above. */
export function StonePicker({ inv, range, value, onChange, onPlace, t, hint }: {
  inv: Stones; range: [number, number]; value: Stones; onChange: (s: Stones) => void; onPlace: () => void; t: GsbCopy; hint?: string | null;
}) {
  const reduce = useReducedMotion();
  const [lo, hi] = range;
  const w = weightOf(value);
  const shown = useCountUp(w, 260);
  const ok = countOf(value) > 0 && w >= lo && w <= hi && fits(value, inv);
  const goldCap = maxGoldIn(Math.max(lo, w), Math.max(lo, w), inv);
  const status = countOf(value) === 0 ? t.pickHint : w < lo ? t.tooLight(lo) : w > hi ? t.tooHeavy(hi) : t.maxGold(goldCap);
  const add = (c: GsbColor) => { if (value[c] < inv[c]) onChange({ ...value, [c]: value[c] + 1 }); };
  const sub = (c: GsbColor) => { if (value[c] > 0) onChange({ ...value, [c]: value[c] - 1 }); };
  return (
    <div>
      <div className="flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <motion.span key={w} initial={reduce ? false : { scale: 1.25 }} animate={{ scale: 1 }} className={`font-mono text-[34px] font-black leading-none tabular-nums ${ok ? 'text-(--accent)' : w > hi ? 'text-[#ff8a8a]' : 'text-white/85'}`}>{shown}<span className="text-lg">g</span></motion.span>
          <span className="rounded-md border border-white/15 px-1.5 py-0.5 font-mono text-[11px] font-black text-white/60">{t.range(lo, hi)}</span>
        </div>
        <WeightBar lo={lo} hi={hi} w={w} />
      </div>
      <p className={`mt-1 min-h-[16px] break-keep text-[11.5px] font-bold leading-4 ${w > hi ? 'text-[#ff9a9a]' : 'text-white/55'}`}>{status}</p>
      {hint && <p className="mt-1 break-keep rounded-md border border-(--accent)/40 bg-(--accent)/10 px-2 py-1 text-[11px] font-bold leading-4 text-(--accent)">{hint}</p>}
      <div className="mt-2 grid grid-cols-3 gap-2">
        {GSB_COLORS.map((c) => {
          const left = inv[c] - value[c];
          const canAdd = left > 0 && w + (c === 'gold' ? 3 : c === 'silver' ? 2 : 1) <= hi;
          return (
            <div key={c} className="relative">
              <motion.button type="button" whileTap={reduce ? undefined : { scale: 0.92 }} onClick={() => add(c)} disabled={!canAdd} aria-label={`${t.colorLong[c]} +1`}
                className="flex h-[86px] w-full flex-col items-center justify-center rounded-[12px] border border-white/12 bg-gradient-to-b from-white/[0.07] to-black/30 transition disabled:opacity-35"
                style={{ boxShadow: canAdd ? `inset 0 0 18px ${METAL[c].glow}22` : undefined }}>
                <GsbStone color={c} size={42} />
                <span className="mt-0.5 text-[11px] font-black" style={{ color: METAL[c].text }}>{t.color[c]} {c === 'gold' ? 3 : c === 'silver' ? 2 : 1}g</span>
                <span className="font-mono text-[10px] font-bold text-white/45">×{left}</span>
              </motion.button>
              <AnimatePresence>
                {value[c] > 0 && (
                  <motion.button key="minus" type="button" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} onClick={() => sub(c)} aria-label={`${t.colorLong[c]} −1`}
                    className="absolute -right-1.5 -top-1.5 flex h-7 min-w-7 items-center justify-center gap-0.5 rounded-full border-2 border-[#0b0b0e] bg-(--accent) px-1.5 font-mono text-[12px] font-black text-(--accent-ink) shadow-lg">
                    <Minus size={11} strokeWidth={3.5} />{value[c]}
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
      <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
        <button type="button" onClick={() => onChange({ ...ZERO })} disabled={!countOf(value)} className="flex h-12 items-center justify-center gap-1 rounded-[10px] border border-white/15 bg-white/5 px-3 text-xs font-bold text-white/70 disabled:opacity-30"><Eraser size={14} />{t.clear}</button>
        <motion.button type="button" whileTap={reduce ? undefined : { scale: 0.97 }} onClick={onPlace} disabled={!ok}
          className="h-12 rounded-[10px] bg-(--accent) text-[15px] font-black text-(--accent-ink) shadow-[0_0_22px_var(--accent-glow)] transition disabled:bg-white/10 disabled:text-white/35 disabled:shadow-none">
          {countOf(value) ? t.placeBtn(w) : t.placeEmpty}
        </motion.button>
      </div>
    </div>
  );
}

/** Where the weight sits in the allowed range. */
function WeightBar({ lo, hi, w }: { lo: number; hi: number; w: number }) {
  const max = Math.max(hi + 2, 14);
  const pct = (v: number) => `${(100 * Math.min(max, v)) / max}%`;
  return (
    <div className="relative mb-1 h-2.5 w-[42%] rounded-full bg-white/10">
      <span className="absolute inset-y-0 rounded-full bg-(--accent)/35" style={{ left: pct(lo), width: `calc(${pct(hi)} - ${pct(lo)})` }} />
      <motion.span className="absolute -top-1 h-4.5 w-1.5 -translate-x-1/2 rounded-full bg-white shadow" animate={{ left: pct(w) }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} />
    </div>
  );
}

// ── Betting ────────────────────────────────────────────────────────────────────────────────────────────────────────

export type BetChoice = { kind: 'check' | 'call' | 'fold' | 'bet' | 'raise'; amount?: number };

/** 다이 / 스테이 on top, the three 힛 sizes below: everything one thumb away. */
export function BetPad({ lb, pot, t, onBet }: { lb: LegalBet; pot: number; t: GsbCopy; onBet: (b: BetChoice) => void }) {
  const reduce = useReducedMotion();
  const kind = lb.canBet ? 'bet' : 'raise';
  const can = lb.canBet || lb.canRaise;
  const sizes = [...new Set([Math.min(3, lb.maxAmount), Math.min(6, lb.maxAmount), lb.maxAmount])].filter((v) => v >= 1);
  const tap = reduce ? undefined : { scale: 0.95 };
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[11.5px] font-bold text-white/55">
        <span className="flex items-center gap-1">{t.pot} <GsbChip size={13} /><b className="font-mono text-[14px] text-[#ffe3a0]">{pot}</b></span>
        {lb.toCall > 0 && <span className="font-mono text-white/70">{t.call(lb.toCall)}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <motion.button type="button" whileTap={tap} disabled={!lb.canFold} onClick={() => onBet({ kind: 'fold' })} title={lb.canFold ? undefined : t.noDie}
          className="h-[52px] rounded-[12px] border border-[#ff8a8a]/40 bg-[#3a0d0d]/70 text-[16px] font-black text-[#ffb3b3] disabled:border-white/10 disabled:bg-white/[0.03] disabled:text-white/25">{t.die}</motion.button>
        <motion.button type="button" whileTap={tap} onClick={() => onBet({ kind: lb.canCheck ? 'check' : 'call' })}
          className="h-[52px] rounded-[12px] border border-white/25 bg-white/10 text-[16px] font-black text-white">{lb.canCheck ? t.stay : `${t.stay} · ${t.call(lb.toCall)}`}</motion.button>
      </div>
      <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, sizes.length)}, minmax(0, 1fr))` }}>
        {can ? sizes.map((n, i) => (
          <motion.button key={n} type="button" whileTap={tap} onClick={() => onBet({ kind, amount: n })}
            className={`flex h-[52px] flex-col items-center justify-center rounded-[12px] font-black ${i === sizes.length - 1 && n === lb.maxAmount && sizes.length > 1 ? 'bg-gradient-to-b from-[#ffe08a] to-[#c8902a] text-[#2b1a02] shadow-[0_0_20px_var(--accent-glow)]' : 'bg-(--accent) text-(--accent-ink)'}`}>
            <span className="text-[10px] tracking-[.12em] opacity-75">{t.hit.toUpperCase()}</span>
            <span className="text-[16px] leading-none">{n === lb.maxAmount && sizes.length > 1 && i === sizes.length - 1 ? t.allIn(n) : t.plus(n)}</span>
          </motion.button>
        )) : <p className="flex h-[52px] items-center justify-center rounded-[12px] border border-white/10 text-[12px] font-bold text-white/35">{t.hit} ✕</p>}
      </div>
    </div>
  );
}

// ── Chips flying, a burst of stones ────────────────────────────────────────────────────────────────────────────────

export type Flight = { key: string; from: string; to: string; count: number };

/** Chips flying between seats and the pot (positions from data-gsb-seat / data-gsb-pot elements). */
export function FlyingChips({ flights }: { flights: Flight[] }) {
  const reduce = useReducedMotion();
  const [rects, setRects] = useState<Record<string, { x: number; y: number }>>({});
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const base = box.current?.getBoundingClientRect();
      if (!base) return;
      const at = (sel: string) => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top } : null; };
      const next: Record<string, { x: number; y: number }> = {};
      for (const f of flights) { const a = at(f.from), b = at(f.to); if (a && b) { next[`${f.key}a`] = a; next[`${f.key}b`] = b; } }
      setRects(next);
    }, 0);
    return () => window.clearTimeout(id);
  }, [flights]);
  if (reduce) return null;
  return (
    <div ref={box} className="pointer-events-none absolute inset-0 z-30 overflow-visible">
      <AnimatePresence>
        {flights.flatMap((f) => {
          const a = rects[`${f.key}a`], b = rects[`${f.key}b`];
          if (!a || !b) return [];
          return Array.from({ length: Math.min(6, Math.max(1, f.count)) }, (_, i) => (
            <motion.span key={`${f.key}-${i}`} className="absolute left-0 top-0" initial={{ x: a.x - 8, y: a.y - 8, opacity: 0, scale: 0.6 }}
              animate={{ x: [a.x - 8, (a.x + b.x) / 2 - 8, b.x - 8], y: [a.y - 8, Math.min(a.y, b.y) - 40 - i * 4, b.y - 8], opacity: [0, 1, 1, 0], scale: [0.6, 1.1, 0.9] }}
              transition={{ duration: 0.75, delay: i * 0.06, ease: 'easeInOut' }}>
              <GsbChip size={16} />
            </motion.span>
          ));
        })}
      </AnimatePresence>
    </div>
  );
}

/** Little gold stones and sparks bursting out (a pot won). */
export function Burst({ burstKey, color = 'gold' }: { burstKey: string | null; color?: GsbColor }) {
  const reduce = useReducedMotion();
  const bits = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
    const d = 70 + (i * 37) % 70;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d - 40, r: (i * 47) % 360, s: 10 + (i % 4) * 3, stone: i % 3 === 0 };
  }), []);
  if (reduce || !burstKey) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-40" key={burstKey}>
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute" initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 90], opacity: [1, 1, 0], scale: 1, rotate: b.r }} transition={{ duration: 1.4, ease: 'easeOut' }}>
          {b.stone ? <GsbStone color={color} size={b.s + 4} pips={false} /> : <i className="block h-2 w-2 rotate-45 rounded-[2px] bg-[#fff1b0] shadow-[0_0_8px_#ffd76a]" />}
        </motion.span>
      ))}
    </div>
  );
}

// ── Showdown ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** Which colour decided a showdown between the best hand and the runner-up. */
export function decidedBy(rec: RoundRecord): GsbColor | 'tie' | null {
  const shown = rec.seats.map((s) => rec.hands[s]).filter((h): h is Stones => !!h);
  if (shown.length < 2) return null;
  const sorted = [...shown].sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze);
  const [a, b] = sorted;
  if (a.gold !== b.gold) return 'gold';
  if (a.silver !== b.silver) return 'silver';
  if (a.bronze !== b.bronze) return 'bronze';
  return 'tie';
}

/** The lids are off: everyone still in, row by row (gold, then silver, then bronze) up to the row that decides. */
export function ShowdownPanel({ rec, names, me, t, onRow }: { rec: RoundRecord; names: (seat: number) => string; me: number | null; t: GsbCopy; onRow?: (i: number, decisive: boolean) => void }) {
  const reduce = useReducedMotion();
  const seats = rec.seats.filter((s) => rec.hands[s]);
  const decide = decidedBy(rec);
  const stop = decide === 'tie' ? 2 : decide ? GSB_COLORS.indexOf(decide) : 2;
  const [row, setRow] = useState(reduce ? 3 : -1);
  useEffect(() => {
    if (reduce) return;
    const timers = [0, 1, 2, 3].map((i) => window.setTimeout(() => { setRow(i); if (i <= stop) onRow?.(i, i === stop); }, 650 + i * 620));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [rec, reduce, stop, onRow]);
  return (
    <div className="rounded-[14px] border border-(--accent)/40 bg-black/70 p-2.5 backdrop-blur" data-testid="gsb-showdown">
      <p className="text-center font-mono text-[10px] font-black tracking-[.2em] text-(--accent)">{t.reveal} · {t.compare}</p>
      <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `44px repeat(${seats.length}, minmax(0, 1fr))` }}>
        <span />
        {seats.map((s) => <span key={s} className={`truncate text-center text-[11px] font-black ${rec.winner === s ? 'text-(--accent)' : 'text-white/70'}`}>{s === me ? t.you : names(s)}</span>)}
        {GSB_COLORS.map((c, i) => {
          const lit = row >= i && i <= stop;
          const top = Math.max(...seats.map((s) => rec.hands[s]?.[c] ?? 0));
          return [
            <span key={`${c}l`} className="flex items-center gap-1 text-[11px] font-black" style={{ color: METAL[c].text, opacity: lit ? 1 : 0.35 }}><GsbStone color={c} size={16} pips={false} />{t.color[c]}</span>,
            ...seats.map((s) => {
              const v = rec.hands[s]?.[c] ?? 0;
              const best = lit && i === stop && v === top && decide !== 'tie';
              return (
                <motion.span key={`${c}${s}`} animate={best ? { scale: [1, 1.25, 1] } : { scale: 1 }} transition={{ duration: 0.45 }}
                  className={`flex items-center justify-center rounded-md py-0.5 font-mono text-[16px] font-black ${best ? 'bg-(--accent) text-(--accent-ink)' : lit ? 'bg-white/10 text-white' : 'text-white/25'}`}>
                  {row >= i ? v : '·'}
                </motion.span>
              );
            }),
          ];
        })}
      </div>
      <AnimatePresence>
        {row >= stop + 1 || (reduce && row >= 3) ? (
          <motion.p key="v" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-center text-[13px] font-black text-white">
            {decide === 'tie' || rec.winner === null ? (rec.shared ? t.tieShared(rec.shared.each) : t.tie) : `${rec.winner === me ? t.youWinPot(rec.pot) : t.winsPot(names(rec.winner), rec.pot)} · ${t.decidedBy[decide ?? 'gold']}`}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// ── Notes ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 추리 노트: per opponent, the weight left, what each colour can still be, and every round they played. */
export function NotesSheet({ g, seats, viewer, focus, t, onClose, cover }: {
  g: GameState; seats: SeatInfo[]; viewer: number | null; focus: number | null; t: GsbCopy; onClose: () => void;
  /** 어려움, not opened: this panel instead of the notes, over a blurred stand-in that holds no real number. */
  cover?: ReactNode;
}) {
  const en = t.you === 'You';
  const list = seats.filter((s) => s.seat !== viewer).sort((a, b) => (a.seat === focus ? -1 : b.seat === focus ? 1 : a.seat - b.seat));
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-t-[18px] border border-white/10 bg-[#111117] p-4 text-white sm:rounded-[18px]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <p className="flex items-center gap-1.5 text-[10px] font-black tracking-[.18em] text-white/40"><NotebookPen size={12} />{t.notesTitle}</p>
        {cover ? (
          <div className="relative mt-3">
            {cover}
            <div className="pointer-events-none mt-2 select-none space-y-2 blur-[5px]" aria-hidden>
              {list.map((info) => (
                <section key={info.seat} className="rounded-[12px] border border-white/10 bg-black/30 p-3">
                  <div className="flex items-center gap-2"><SeatFace info={info} size={26} /><b className="text-sm">{info.ai && info.persona ? personaName(info.persona, en) : info.name}</b><span className="ml-auto font-mono text-[12px] font-black text-white/80">{t.peek.hiddenLeft}</span></div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {GSB_COLORS.map((c) => <div key={c} className="flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-1"><GsbStone color={c} size={18} pips={false} /><span className="font-mono text-[14px] font-black" style={{ color: METAL[c].text }}>?</span></div>)}
                  </div>
                </section>
              ))}
            </div>
          </div>
        ) : <p className="mt-1 break-keep text-[11.5px] leading-4 text-white/50">{t.notesLead}</p>}
        {!cover && list.map((info) => {
          const p = g.players[info.seat];
          const live = g.phase === 'place' || g.phase === 'betting' || g.phase === 'reveal';
          const range = oppRemainingRange(g, info.seat, live ? p.placedWeight : null);
          const name = info.ai && info.persona ? personaName(info.persona, en) : info.name;
          return (
            <section key={info.seat} className="mt-3 rounded-[12px] border border-white/10 bg-black/30 p-3">
              <div className="flex items-center gap-2"><SeatFace info={info} size={26} /><b className="text-sm">{name}</b><span className="ml-auto font-mono text-[12px] font-black text-white/80">{t.notesLeft(publicRemaining(g, info.seat))}</span></div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {GSB_COLORS.map((c) => (
                  <div key={c} className="flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-1">
                    <GsbStone color={c} size={18} pips={false} />
                    <span className="font-mono text-[14px] font-black" style={{ color: METAL[c].text }}>{t.notesRange(range[c].min, range[c].max)}</span>
                  </div>
                ))}
              </div>
              {live && p.placedWeight !== null && <p className="mt-1.5 text-[11px] font-bold text-(--accent)">{t.notesNow}: {p.placedWeight}g</p>}
              <ol className="mt-2 space-y-1">
                {g.history.filter((h) => h.seats.includes(info.seat)).map((h) => {
                  const hand = h.hands[info.seat];
                  return (
                    <li key={h.round} className="flex items-center gap-2 text-[11.5px]">
                      <span className="w-8 font-mono font-bold text-white/40">{t.notesRound(h.round)}</span>
                      <span className="w-9 font-mono font-black text-white/80">{h.weights[info.seat] ? `${h.weights[info.seat]}g` : '—'}</span>
                      {h.outcome === 'void' ? <span className="text-white/35">{t.notesVoid}</span>
                        : hand ? <span className="flex items-center gap-1">{GSB_COLORS.filter((c) => hand[c]).map((c) => <span key={c} className="flex items-center gap-0.5 font-mono font-black" style={{ color: METAL[c].text }}><GsbStone color={c} size={12} pips={false} />{hand[c]}</span>)}<span className="text-white/35">· {t.notesShown}</span></span>
                          : <span className="flex items-center gap-1 text-white/45"><Hand size={11} />{t.notesFolded}</span>}
                      {h.winner === info.seat && <span className="ml-auto text-[10px] font-black text-(--accent)">+{h.pot}</span>}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
        <button type="button" onClick={onClose} className="mt-4 h-11 w-full rounded-[10px] border border-white/15 bg-white/5 text-sm font-bold text-white/80">{t.close}</button>
      </motion.div>
    </div>
  );
}
