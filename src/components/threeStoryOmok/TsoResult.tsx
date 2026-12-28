"use client";

import { useEffect } from 'react';
import { Eye, X } from 'lucide-react';
import { type TsoSeat, other } from '@/lib/threeStoryOmok';
import type { TsoRoom } from '@/lib/threeStoryOmokRoom';
import { reportGame } from '@/lib/stats';
import { type TsoPart, encodeThreeStory, tsoRound } from '@/lib/replay/encode';
import { takeParts, useMoveLog } from '@/lib/replay/log';
import { REVEAL_MS } from '@/hooks/useEndReveal';
import ResultActions from '../ResultActions';
import { BTN, KICKER, MODAL, MODAL_BACKDROP, MODAL_CLOSE, RESULT_PRIMARY, STEEL_TEXT } from '../ui/gameUi';
import type { TsoCopy } from './copy';
import { StoneIcon } from './TsoStones';
import { tsoName } from './TsoTable';

/** Records my result when the match ends. */
export function useTsoReport(room: TsoRoom | null, mySeat: number | null, mode: 'ai' | 'friend') {
  const done = room?.phase === 'finished' && room.match.phase === 'finished';
  const gid = room?.match.gid;
  // For 복기: a finished round's moves stay in the state only until the next round starts.
  const ended = room?.match.round.ending && room.match.rounds.length ? room.match.rounds.length : 0;
  useMoveLog(gid ? `tso-${gid}` : null, ended, ended ? tsoRound(room!.match.round) : null);
  useEffect(() => {
    if (!done || !room || (mySeat !== 0 && mySeat !== 1)) return;
    const m = room.match;
    const me = mySeat as TsoSeat;
    const result = m.winner === null ? 'draw' : m.winner === me ? 'win' : 'loss';
    reportGame(`three_story_omok-${mode}-${gid}-${me}`, 'three_story_omok', mode, result, {
      wins: m.wins[me], losses: m.wins[other(me)], rounds: m.rounds.length,
      endings: m.rounds.map((r) => r.ending), firstIn: m.rounds.filter((r) => r.first === me).length,
      ...(m.resigned !== undefined ? { resigned: m.resigned === me ? 'me' : 'opp' } : {}),
      ...(mode === 'ai' && room.ai.some(Boolean) ? { level: room.level, gid: m.gid, ...(room.logs ? { replay: room.logs } : {}) } : {}),
    }, { revealDelayMs: REVEAL_MS + 300, moves: encodeThreeStory(m, me, takeParts<TsoPart>(`tso-${gid}`, m.rounds.length)) });
  }, [done, gid, mySeat, mode, room]);
}

export function matchHeadline(room: TsoRoom, mySeat: number | null, t: TsoCopy) {
  const m = room.match;
  const me = mySeat === 0 || mySeat === 1 ? (mySeat as TsoSeat) : null;
  return m.winner === null ? t.matchDraw : me === null ? t.matchWin(tsoName(room, m.winner, mySeat, t)) : m.winner === me ? t.matchWinYou : t.matchLoseYou;
}

export default function TsoResult({ room, mySeat, t, onAgain, onClose, waitingLabel }: {
  room: TsoRoom; mySeat: number | null; t: TsoCopy; onAgain?: () => void; onClose: () => void; waitingLabel?: string;
}) {
  const m = room.match;
  const me = mySeat === 0 || mySeat === 1 ? (mySeat as TsoSeat) : null;
  const view: TsoSeat = me ?? 0;
  // Against the AI the level is in the kicker, so the rows have room for the result.
  const name = (s: TsoSeat) => (room.solo && s !== me ? t.ai : tsoName(room, s, mySeat, t));
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${MODAL} max-w-md text-left text-white`} onClick={(e) => e.stopPropagation()} data-testid="tso-result">
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={KICKER}>{t.resultTitle}{room.solo ? ` · ${t.ai} ${t.levelName[room.level]}` : ''}</p>
        <h2 className={`mt-1 text-3xl font-black ${STEEL_TEXT}`}>{matchHeadline(room, mySeat, t)}</h2>
        {m.resigned !== undefined && <p className="mt-1 text-[12px] text-white/55">{t.resigned(tsoName(room, m.resigned, mySeat, t))}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {([view, other(view)] as TsoSeat[]).map((s) => (
            <div key={s} className={`flex items-center gap-2 rounded-[12px] border px-3 py-2 ${m.winner === s ? 'border-(--accent)/60 bg-(--accent)/10' : 'border-white/10 bg-white/[0.03]'}`}>
              <StoneIcon seat={s} size={34} glow={m.winner === s} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{name(s)}</p></div>
              <b className="font-mono text-3xl font-black tabular-nums">{m.wins[s]}</b>
            </div>
          ))}
        </div>
        <ol className="mt-3 space-y-1.5">
          {m.rounds.map((r, i) => (
            <li key={i} className="flex items-center gap-2 rounded-[10px] border border-white/10 bg-black/30 px-3 py-1.5 text-[12px]">
              <span className="font-mono text-white/45">{t.round(i + 1)}</span>
              <span className="flex-1 truncate font-bold">{r.winner === null ? t.roundDraw : t.roundWin(name(r.winner))}</span>
              <span className="text-(--accent)">{t.ending[r.ending]}</span>
              <span className="font-mono text-white/40">{r.plies}{t.actions}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onClose} className={`${BTN} mt-3 w-full py-2.5`} data-testid="tso-show-board"><Eye size={14} />{t.showBoard}</button>
        <div className="mt-4">
          <ResultActions won={me === null || m.winner === null ? undefined : m.winner === me} onAgain={onAgain} waitingLabel={waitingLabel} gamePath="/three-story-omok" primaryClass={RESULT_PRIMARY} />
        </div>
      </div>
    </div>
  );
}
