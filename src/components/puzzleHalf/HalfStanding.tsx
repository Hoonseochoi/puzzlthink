"use client";

// 솔로: where I stand, pinned above the shape. My place on the left, the next one to catch on the right with how far they
// are; the first of all wears the crown and sees who is behind.
import { Crown } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { gapOf } from '@/lib/half/share';
import type { HalfSolo } from '@/lib/halfApi';
import { useTween } from './HalfMeter';
import type { HalfT } from './HalfControls';

export default function HalfStanding({ me, t }: { me: HalfSolo; t: HalfT }) {
  const rank = me.rank, shown = Math.round(useTween(rank ?? 99, 900)), other = me.ahead ?? me.behind ?? null, first = rank === 1;
  if (!rank && !other) return null; // out of the ranking, or nobody in it yet
  const gap = other && gapOf(other, me), far = !gap ? '' : 'pieces' in gap ? t('gapPieces', { n: gap.pieces }) : gap.points && t('gapPoints', { n: gap.points });
  // level on shapes: one more clear is past them for certain
  const line = !far ? t('gapSame') : !me.ahead ? t('gapBehind', { gap: far }) : t(rank && gap && 'points' in gap ? 'gapNear' : 'gapAhead', { gap: far });
  return (
    <div data-half-standing={rank ?? 0} className={`mx-4 mt-2 flex h-[50px] items-center gap-2.5 rounded-2xl px-3 ${first ? 'bg-[#ffd84a] text-[#1c1228]' : 'bg-white/[.08]'}`}>
      <p className="shrink-0" data-half-rank>
        {rank ? <><span className={`block text-[10.5px] font-bold leading-none ${first ? 'text-black/60' : 'text-white/55'}`}>{t('nowTag')}</span>
          <span className={`mt-1 flex items-center gap-1 text-[20px] font-black leading-none tracking-[-0.03em] tabular-nums ${first ? '' : 'text-[#ffd84a]'}`}>{first && <Crown size={17} fill="currentColor" className="hf-stamp" />}{t('rankN', { n: Math.max(1, shown || rank) })}</span></>
          : <span className="block text-[13px] font-black leading-[17px] text-white/80">{t(me.cleared ? 'unranked' : 'firstCatch')}</span>}
      </p>
      <span aria-hidden className={`h-7 w-px shrink-0 ${first ? 'bg-black/15' : 'bg-white/15'}`} />
      {other ? (
        <div key={other.name} className="hf-rival flex min-w-0 flex-1 items-center gap-2" data-half-rival={other.name}>
          <span className="shrink-0"><Stone name={other.name} size={32} stone={other.stone ?? undefined} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-black leading-[16px]">{other.name}</p>
            <p className={`truncate text-[11.5px] font-bold leading-[15px] ${first ? 'text-black/65' : 'text-white/65'}`}>{line}</p>
          </div>
        </div>) : <p className={`min-w-0 flex-1 text-[12.5px] font-bold ${first ? 'text-black/65' : 'text-white/65'}`}>{t('alone')}</p>}
    </div>
  );
}
