"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { PO_ACCENT, PO_INK, PoBoardView, PoStone } from '@/components/pointOmok/PoParts';
import { coordinate as cellName } from '@/lib/pointOmok';
import { decodePointOmok, safely } from '@/lib/replay/decode';
import { NoMoves, type ViewerProps } from '../ReplayClient';
import ReplayShell, { useSides } from '../ReplayShell';

/** One step per round: the three points, both bids (open to both players once a game is over) and who got each stone. */
export default function PointOmokViewer({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const sides = useSides(match);
  const data = useMemo(() => safely(() => decodePointOmok(match.moves)), [match]);
  if (!data) return <NoMoves match={match} />;
  const { me, frames } = data, names = sides.seats(me), last = frames.length - 1;
  const kept = match.moves as { r?: string | null };
  return (
    <ReplayShell match={match} total={last} stepMs={1800} look={{ accent: PO_ACCENT, ink: PO_INK, fog: '255, 93, 143' }} ending={kept.r}
      caption={(at) => { const r = frames[at].round!; return t('poPick', { n: at, who: names[r.chooser], at: r.triple.map(cellName).join(' · ') }); }}
      turn={(at) => names[frames[at + 1]?.round?.chooser ?? 0]}
      better={(p) => (p.better.g === 'point_omok' ? t('rvBids', { a: p.better.bets[0], b: p.better.bets[1], c: p.better.bets[2] }) : '')}
      extra={(at, hint) => {
        // With the advice on: the round to come, with the bids that would have done better.
        const b = hint?.better.g === 'point_omok' ? hint.better : null, r = b ? frames[hint!.at].round : frames[at].round;
        const owners = b?.owners ?? r?.owners ?? [], mine = b?.bets ?? r?.bets?.[me];
        return (
          <ul className="mx-auto mt-3 grid min-h-[74px] max-w-[440px] grid-cols-3 gap-2" aria-label={t('poBids')}>
            {r?.triple.map((cell, i) => (
              <li key={cell} className="rounded-[10px] border border-white/10 bg-black/40 px-2 py-2 text-center text-[11px] font-bold text-white/70">
                <p className="flex items-center justify-center gap-1.5"><span className="relative inline-block h-4 w-4"><PoStone seat={owners[i]} className="h-full w-full" /></span>{cellName(cell)}</p>
                {r.bets ? <p className="mt-1 text-white">{sides.you} <span className={b ? 'text-[#7fe3b0]' : ''}>{mine?.[i]}</span> · {sides.rival} {r.bets[me === 0 ? 1 : 0][i]}</p> : null}
                <p className="mt-0.5 truncate text-[10px] text-white/45">{t(owners[i] === me ? 'poMine' : 'poTheirs')}</p>
              </li>
            ))}
          </ul>
        );
      }}>
      {(at, hint) => <PoBoardView board={frames[at].board} triple={hint ? frames[hint.at].round!.triple : null} dropped={!hint && frames[at].round ? { cells: frames[at].round!.triple, key: String(at) } : null} lines={frames[at].lines} stoneLabel={(s) => names[s as 0 | 1]} />}
    </ReplayShell>
  );
}
