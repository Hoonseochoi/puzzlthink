"use client";

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Eye, X } from 'lucide-react';
import { PERSONAS } from '@/lib/aiPersona';
import { type GameState, GSB_COLORS, places, ranking } from '@/lib/goldSilverBronze';
import type { GsbRoom } from '@/lib/goldSilverBronzeRoom';
import { reportGame } from '@/lib/stats';
import ResultActions from '../ResultActions';
import { KICKER, MODAL, MODAL_BACKDROP, MODAL_CLOSE, RESULT_PRIMARY, STEEL_TEXT } from '../ui/gameUi';
import type { GsbCopy } from './copy';
import { GsbChip, GsbStone, METAL } from './GsbArt';
import { SeatFace } from './GsbParts';
import { gsbNamer } from './GsbTable';
import { GSB_TELLS } from './talk';

/** My result once the game is over: sole first = win, shared first = draw, anything else = loss. */
export function gsbMyResult(g: GameState | null, mySeat: number | null): 'win' | 'loss' | 'draw' | null {
  if (!g || g.phase !== 'gameOver' || mySeat === null || !g.winners) return null;
  if (!g.winners.includes(mySeat)) return 'loss';
  return g.winners.length === 1 ? 'win' : 'draw';
}

/**
 * Records my result when the game is over (not at the same-device table). Against the AI, `difficulty: 'hard'`
 * (the 어려움 certificate and the week's 피스) is set only for a sole first place at a hard table. An AI match also
 * sends its `gid`, and `items` when the opponents' counting was opened with 징표·피스: such a match certifies nothing
 * and earns no 피스 (the server adds `items` from its own log too, gsb_items_on_result / report_game_result).
 */
export function useGsbReport(room: GsbRoom | null, mySeat: number | null, mode: 'ai' | 'friend', opts: { items?: boolean } = {}) {
  const items = !!opts.items;
  const g = room?.game ?? null;
  const result = gsbMyResult(g, mySeat);
  const gid = room?.gid;
  const local = !!room?.local;
  const players = g?.players.length ?? 0;
  const rounds = g?.round ?? 0;
  const reason = g?.endReason ?? null;
  const level = room?.level;
  const chips = g && mySeat !== null ? g.players[mySeat]?.chips ?? 0 : 0;
  const place = g && mySeat !== null && g.phase === 'gameOver' ? places(g)[mySeat] : 0;
  const humans = room ? room.ai.filter((ai, i) => !ai && room.seats[i]).length : 0;
  // Kill weight ended it and I was the opener who put the weight (the gs-kill icon reads this).
  const kill = !!g && g.endReason === 'followerWeight' && g.leader === mySeat;
  useEffect(() => {
    if (!result || !gid || mySeat === null || local) return;
    reportGame(`gold_silver_bronze-${mode}-${gid}-${mySeat}`, 'gold_silver_bronze', mode, result,
      { place, players, rounds, chips, end: reason, ...(kill ? { kill: true } : {}),
        ...(mode === 'ai' ? { ai: level, gid, ...(level === 'hard' && result === 'win' ? { difficulty: 'hard' } : {}), ...(items ? { items: 1, itemUse: { peek: 1 } } : {}) } : { humans }) },
      { revealDelayMs: 1200 });
  }, [result, gid, mySeat, local, mode, place, players, rounds, chips, reason, level, humans, kill, items]);
}

/** The headline of the end reveal. */
export function gsbRevealText(room: GsbRoom, mySeat: number | null, t: GsbCopy, en: boolean) {
  const g = room.game;
  if (!g || g.phase !== 'gameOver') return '';
  const nameOf = gsbNamer(room, mySeat, t, en);
  const r = room.local ? null : gsbMyResult(g, mySeat);
  const head = r === 'win' ? t.winYou : r === 'loss' ? t.loseYou : r === 'draw' ? t.drawYou : t.win((g.winners ?? []).map(nameOf).join(' · '));
  return `${head} · ${g.endReason ? t.ending[g.endReason](nameOf(g.stuck ?? g.leader)) : ''}`;
}

/** Standings: places, chips, the stones nobody used, and who each AI really was. */
export default function GsbResult({ room, mySeat, t, locale, onAgain, onClose, waitingLabel, items = false }: {
  room: GsbRoom; mySeat: number | null; t: GsbCopy; locale: string; onAgain?: () => void; onClose: () => void; waitingLabel?: string;
  /** The opponents' counting was opened with 징표·피스 in this match. */
  items?: boolean;
}) {
  const en = locale === 'en';
  const g = room.game;
  if (!g) return null;
  const nameOf = gsbNamer(room, mySeat, t, en);
  const order = ranking(g);
  const place = places(g);
  const r = room.local ? null : gsbMyResult(g, mySeat);
  return (
    <div className={`${MODAL_BACKDROP} !z-[80]`}>
      <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`${MODAL} max-h-[92vh] max-w-md overflow-y-auto text-white`} data-testid="gsb-result">
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={KICKER}>{t.final} · {t.rounds(g.history.filter((h) => h.outcome !== 'void').length)}</p>
        <h2 className={`mt-2 text-3xl font-black tracking-tight ${r === 'win' ? 'text-(--accent)' : STEEL_TEXT}`}>
          {r === 'win' ? t.winYou : r === 'loss' ? t.loseYou : r === 'draw' ? t.drawYou : t.win((g.winners ?? []).map(nameOf).join(' · '))}
        </h2>
        {g.endReason && <p className="mt-1.5 break-keep text-xs font-bold text-white/55">{t.ending[g.endReason](nameOf(g.stuck ?? g.leader))}</p>}
        <ol className="mt-4 space-y-1.5 text-left">
          {order.map((s, i) => {
            const p = g.players[s];
            const persona = room.ai[s] ? room.persona[s] : null;
            return (
              <motion.li key={s} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }}
                className={`rounded-[10px] border px-3 py-2.5 ${g.winners?.includes(s) ? 'border-(--accent)/50 bg-(--accent)/[0.08]' : s === mySeat ? 'border-white/25 bg-white/[0.05]' : 'border-white/10 bg-white/[0.03]'}`}>
                <div className="flex items-center gap-3">
                  <span className="w-6 font-mono text-lg font-black text-white/40">{p.out ? '–' : place[s]}</span>
                  <SeatFace info={{ seat: s, name: room.seats[s]?.name ?? '', persona, ai: room.ai[s] }} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black">{nameOf(s)}</span>
                    {persona && <span className="block break-keep text-[10.5px] font-bold leading-4" style={{ color: PERSONAS[persona].color }}>{en ? PERSONAS[persona].style.en : PERSONAS[persona].style.ko}</span>}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-base font-black text-[#ffe3a0]"><GsbChip size={15} />{p.chips}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 pl-9 text-[10.5px] text-white/45">
                  <span>{t.leftover}</span>
                  {g.blind && s !== mySeat ? <span className="font-mono font-black text-white/40">?</span>
                    : GSB_COLORS.map((c) => <span key={c} className="flex items-center gap-0.5 font-mono font-black" style={{ color: METAL[c].text }}><GsbStone color={c} size={12} pips={false} />{p.stones[c]}</span>)}
                </div>
                {persona && <p className="mt-1 break-keep pl-9 text-[10.5px] leading-4 text-white/45">{en ? GSB_TELLS[persona].en : GSB_TELLS[persona].ko}</p>}
              </motion.li>
            );
          })}
        </ol>
        <p className="mt-2 text-[10.5px] text-white/35">{t.leftoverNote}</p>
        {items && <p className="mt-1.5 break-keep rounded-md border border-(--accent)/30 bg-(--accent)/[0.07] px-2 py-1 text-[10.5px] leading-4 text-white/60" data-testid="gsb-result-items"><b className="text-(--accent)">{t.peek.opened}</b> · {t.peek.excluded}</p>}
        <ResultActions replay={
          <button type="button" onClick={onClose} className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 py-3 text-sm font-extrabold text-white/80 hover:bg-white/10"><Eye size={15} />{t.viewGame}</button>
        } won={r === null || r === 'draw' ? undefined : r === 'win'} onAgain={onAgain} waitingLabel={waitingLabel} gamePath="/gold-silver-bronze" primaryClass={RESULT_PRIMARY} />
      </motion.div>
    </div>
  );
}
