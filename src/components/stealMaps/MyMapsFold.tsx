"use client";

// Under a 맵 뺏기 list: my own maps and the maps I already tried, folded. The list above shows only maps still open to me
// (12/23), so this is where a player looks up their own ones and their record history. The caller draws the rows.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronDown, Loader2 } from 'lucide-react';
import { type MyMapRow, type MyMapsKind, fetchMyMaps } from '@/lib/myMaps';
import { offerPush } from '@/lib/push/offer';

const COPY = {
  ko: { mine: '내 맵', tried: '도전한 맵', mineEmpty: '아직 가진 맵이 없어요.', triedEmpty: '아직 도전한 맵이 없어요.', failed: '불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.', note: (n: number) => `최근 ${n}개까지 보여요.` },
  en: { mine: 'My maps', tried: 'Maps I tried', mineEmpty: 'You hold no maps yet.', triedEmpty: 'You have not tried any maps yet.', failed: 'Could not load. Please open it again in a moment.', note: (n: number) => `Showing the latest ${n}.` },
};
const LIMIT = 30;

/** `stamp` changes when the lists should be read again (after a run). */
export default function MyMapsFold({ game, size, stamp, className = '', listClassName = '', row }: {
  game: string; size?: number; stamp: number; className?: string; listClassName?: string; row: (m: MyMapRow) => React.ReactNode;
}) {
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const [open, setOpen] = useState<MyMapsKind | null>(null);
  const [got, setGot] = useState<{ kind: MyMapsKind; size?: number; rows: MyMapRow[] | null } | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void fetchMyMaps(game, open, LIMIT, size).then((rows) => {
      if (!live) return;
      setGot({ kind: open, size, rows });
      if (open === 'mine' && rows?.length) offerPush('my-maps');
    });
    return () => { live = false; };
  }, [game, size, open, stamp]);
  const shown = got && got.kind === open && got.size === size ? got : null;
  return (
    <div className={className} data-my-maps>
      <div className="flex flex-wrap gap-1.5">
        {(['mine', 'tried'] as const).map((k) => (
          <button key={k} type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}
            className={`flex items-center gap-1 rounded-full border border-current/20 px-3 py-1.5 text-[11.5px] font-black transition ${open === k ? '' : 'opacity-60 hover:opacity-100'}`}>
            {c[k]}<ChevronDown size={12} className={`transition ${open === k ? 'rotate-180' : ''}`} />
          </button>
        ))}
      </div>
      {open && (!shown ? <Loader2 size={13} className="mt-3 animate-spin opacity-50" />
        : !shown.rows ? <p className="mt-3 text-[11.5px] opacity-55">{c.failed}</p>
        : !shown.rows.length ? <p className="mt-3 text-[11.5px] opacity-55">{open === 'mine' ? c.mineEmpty : c.triedEmpty}</p>
        : <>
          <ul className={`mt-2.5 ${listClassName}`}>{shown.rows.map(row)}</ul>
          {shown.rows.length >= LIMIT && <p className="mt-2 text-[11px] opacity-50">{c.note(LIMIT)}</p>}
        </>)}
    </div>
  );
}
