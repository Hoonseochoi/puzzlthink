"use client";

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { History, Users, X } from 'lucide-react';
import type { ChSeat, ChState } from '@/lib/choiceHoldem';
import { CH_PERSONAS, type ChLevel, type ChPersonaId } from '@/lib/choiceHoldemAi';
import { reportGame } from '@/lib/stats';
import ResultActions from '../ResultActions';
import { KICKER, MODAL, MODAL_BACKDROP, MODAL_CLOSE, RESULT_PRIMARY, STEEL_TEXT } from '../ui/gameUi';
import { PersonaStone } from './ChArt';
import type { ChCopy } from './copy';
import { personaCopy } from './personas';

type Match = { s: ChState; persona: ChPersonaId; level: ChLevel; gid: string };

/**
 * Records the finished match once: a win against an 어려움 regular carries `difficulty: 'hard'` (the 어려움
 * certificate, HIDDEN MISSION and the weekly 피스 race read that), a 중간 one `difficulty: 'normal'`.
 */
export function useChReport(match: Match | null, me: ChSeat) {
  const over = match?.s.phase === 'over';
  const gid = match?.gid;
  const won = match?.s.winner === me;
  const rounds = match?.s.round ?? 0;
  const chips = match ? match.s.chips[me] : 0;
  const persona = match?.persona;
  const level = match?.level;
  useEffect(() => {
    if (!over || !gid || !persona || !level) return;
    reportGame(`choice_holdem-ai-${gid}`, 'choice_holdem', 'ai', won ? 'win' : 'loss', { difficulty: level, persona, rounds, chips }, { revealDelayMs: 2600 });
  }, [over, gid, won, rounds, chips, persona, level]);
}

/** Match stats from my side. */
function statsOf(s: ChState, me: ChSeat) {
  const opp = me === 0 ? 1 : 0;
  let pots = 0, biggest = 0, shows = 0, folds = 0, carries = 0;
  for (const r of s.log) {
    if (r.winner === me) pots += 1;
    if (r.winner === me) biggest = Math.max(biggest, r.pot);
    if (r.end === 'show') shows += 1;
    if (r.end === 'fold' && r.folder === opp) folds += 1;
    if (r.end === 'carry') carries += 1;
  }
  return { pots, biggest, shows, folds, carries };
}

export default function ChoiceHoldemResult({ match, me, t, locale, onAgain, onOther, onHands, onClose }: {
  /** onAgain / onOther are left out on a 퍼즐의 탑 floor (played once). */
  match: Match; me: ChSeat; t: ChCopy; locale: string; onAgain?: () => void; onOther?: () => void; onHands: () => void; onClose: () => void;
}) {
  const en = locale === 'en';
  const s = match.s;
  const won = s.winner === me;
  const p = CH_PERSONAS[match.persona];
  const pc = personaCopy(match.persona, locale);
  const name = en ? p.nameEn : p.name;
  const st = statsOf(s, me);
  const rows: [string, number][] = [[t.stats.pots, st.pots], [t.stats.biggest, st.biggest], [t.stats.shows, st.shows], [t.stats.folds, st.folds], [t.stats.carries, st.carries]];
  return (
    <div className={`${MODAL_BACKDROP} !z-[80]`}>
      <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`${MODAL} max-h-[92vh] max-w-md overflow-y-auto text-white`}>
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={KICKER}>{t.title} · {t.level[match.level]} · {t.rounds(s.round)}</p>
        <h2 className={`mt-2 text-4xl font-black tracking-tight ${won ? 'text-(--accent)' : STEEL_TEXT}`}>{won ? t.won : t.lost}</h2>
        <p className="mt-1 text-sm font-bold text-white/60">{s.endReason === 'limit' ? t.limitLine : won ? t.wonLine(name) : t.lostLine(name)}</p>
        {won && match.level === 'hard' && <p className="mt-1 text-[11px] text-white/40">{t.pieceNote}</p>}

        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {rows.map(([label, n]) => (
            <div key={label} className="rounded-[10px] border border-white/10 bg-white/[0.03] px-1 py-2 text-center">
              <p className="font-mono text-lg font-black tabular-nums text-white">{n}</p>
              <p className="mt-0.5 break-keep text-[9.5px] font-bold leading-tight text-white/45">{label}</p>
            </div>
          ))}
        </div>

        {/* The reveal: how this regular really played. */}
        <div className="mt-4 rounded-[14px] border p-3 text-left" style={{ borderColor: `${p.color}66`, background: `${p.color}12` }}>
          <p className="text-[10px] font-black tracking-[0.18em] text-white/45">{t.reveal}</p>
          <div className="mt-2 flex items-center gap-3">
            <PersonaStone id={match.persona} size={52} mood={won ? 'sad' : 'happy'} />
            <div className="min-w-0">
              <b className="text-base font-black" style={{ color: p.color }}>{name}</b>
              <p className="break-keep text-[12px] font-bold leading-snug text-white/75">{pc.style}</p>
            </div>
          </div>
          <dl className="mt-2.5 space-y-1.5 text-[11.5px] leading-snug">
            <div><dt className="inline font-black text-white/50">{t.habitCut} · </dt><dd className="inline text-white/70">{pc.cut}</dd></div>
            <div><dt className="inline font-black text-white/50">{t.habitTake} · </dt><dd className="inline text-white/70">{pc.take}</dd></div>
            <div><dt className="inline font-black text-white/50">{t.habitTell} · </dt><dd className="inline text-white/70">{pc.tell}</dd></div>
          </dl>
        </div>

        <ResultActions replay={
          <div className={`mt-4 grid gap-2 ${onOther ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button type="button" onClick={onHands} className="flex items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 py-3 text-sm font-extrabold text-white/80 hover:bg-white/10"><History size={15} />{t.hands}</button>
            {onOther && <button type="button" onClick={onOther} className="flex items-center justify-center gap-2 rounded-md border border-(--accent)/40 bg-(--accent)/10 py-3 text-sm font-extrabold text-(--accent) hover:bg-(--accent)/20"><Users size={15} />{t.otherOpponent}</button>}
          </div>
        } won={won} onAgain={onAgain} gamePath="/choice-holdem" primaryClass={RESULT_PRIMARY} />
      </motion.div>
    </div>
  );
}
