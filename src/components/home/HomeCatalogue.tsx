"use client";

import { Fragment, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, ChevronUp, Skull } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CatalogGame } from '@/lib/gameCatalog';
import { isHellNow } from '@/lib/hell';
import { isNewGame, isUpdatedGame } from '@/lib/homeToday';
import { useNow } from '@/lib/useNow';
import AdSlot from '../AdSlot';
import { useAuth } from '../AuthProvider';
import { type GamePodium, useHallPodiums } from '../HallPodium';
import { CATS, type Cat, MyRank, TopOne, inCat, pushRecent, useMe } from './homeData';
import { homeClick } from './homeClick';
import { NewBadge, Picture, UpdateMark } from './HomeTiles';

/** Cards per row once open (grid-cols-3 sm:4 md:5 xl:6), so an ad row lands between whole rows. */
const COLS: [string, number][] = [['(min-width: 1280px)', 6], ['(min-width: 768px)', 5], ['(min-width: 640px)', 4]];
function useCols() {
  const [cols, setCols] = useState(3);
  useEffect(() => {
    const mqs = COLS.map(([q, n]) => [window.matchMedia(q), n] as const);
    const on = () => setCols(mqs.find(([mq]) => mq.matches)?.[1] ?? 3);
    on();
    mqs.forEach(([mq]) => mq.addEventListener('change', on));
    return () => mqs.forEach(([mq]) => mq.removeEventListener('change', on));
  }, []);
  return cols;
}

type Extra = { podiums: Map<string, GamePodium> | null; ranks: Map<string, number> };
/** The #1 of every game and my own places: some forty requests, so only once the full list is open. */
function LoadExtra({ uid, onLoad }: { uid: string | null; onLoad: (x: Extra) => void }) {
  const podiums = useHallPodiums();
  const { ranks } = useMe(uid);
  useEffect(() => { onLoad({ podiums: podiums ?? null, ranks }); }, [podiums, ranks, onLoad]);
  return null;
}

/** Folded, the grid shows two rows: 10 small pictures on phones, 16 from 640px, 20 on desktop. The rest stays in the page (CSS). */
const FOLD = (i: number) => (i < 10 ? '' : i < 16 ? 'max-sm:hidden' : i < 20 ? 'max-lg:hidden' : 'hidden');

export type Pick = { cat: Cat; n: number };
/**
 * 전체 게임: category chips and every game. Folded it is a wall of small pictures; opened it is the full catalogue in
 * place, with names, each game's #1, my rank, and its ad rows. Every game's link is in the server HTML either way.
 * `pick` opens it on a category from outside (a shelf's 모두).
 */
export default function HomeCatalogue({ games, pick }: { games: readonly CatalogGame[]; pick: Pick | null }) {
  const t = useTranslations('HomeToday');
  const th = useTranslations('HomeApp');
  const tc = useTranslations('Common');
  const { user, nickname } = useAuth();
  const now = useNow();
  const cols = useCols();
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<Cat>('all');
  const [seen, setSeen] = useState(0);
  const [extra, setExtra] = useState<Extra>({ podiums: null, ranks: new Map() });
  if (pick && pick.n !== seen) { setSeen(pick.n); setCat(pick.cat); setOpen(true); }
  // 신작 follows the 14-day rule, like every NEW on this page
  const of = (c: Cat) => games.filter((g) => (c === 'new' ? isNewGame(g.id, now) : inCat(g, c)));
  const cats = CATS.filter((c) => c === 'all' || c === 'new' || of(c).length > 0).filter((c) => c !== 'new' || !now || of('new').length > 0);
  const list = of(cat);
  const total = of('all').length;
  const name = nickname?.trim() || '';
  const choose = (c: Cat) => { setCat(c); setOpen(true); homeClick('all', `cat-${c}`); };
  return (
    <div id="all-games" className="mx-4 scroll-mt-20 rounded-[24px] bg-white p-4 ring-1 ring-black/[.07] sm:mx-6 sm:p-5 lg:mx-0 lg:rounded-[30px] lg:p-7">
      {open && <LoadExtra uid={user?.id ?? null} onLoad={setExtra} />}
      <h2 className="flex items-baseline gap-2 text-[19px] font-black tracking-[-0.05em] lg:text-[23px]">{t('catalogue')}<span className="text-[12px] font-extrabold tracking-[-0.02em] text-black/55 lg:text-[13px]">{t('count', { n: total })}</span></h2>
      <div className="-mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {cats.map((c) => (
          <button key={c} type="button" onClick={() => choose(c)} aria-pressed={cat === c}
            className={`h-9 shrink-0 rounded-full px-3.5 text-[12.5px] font-black tracking-[-0.03em] transition active:scale-95 ${cat === c ? 'bg-[#17201e] text-white' : 'bg-[#f3f0e8] text-black/65 hover:text-black'}`}>
            {th(`cat_${c}`)}{(c !== 'new' || now > 0) && <span className={`ml-1 text-[11px] ${cat === c ? 'text-white/60' : 'text-black/45'}`}>{of(c).length}</span>}
          </button>
        ))}
      </div>
      <ul className={`mt-3.5 grid ${open ? 'grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:gap-x-4 lg:gap-y-6 xl:grid-cols-6' : 'grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10 lg:gap-3'}`}>
        {list.map((g, i) => (
          <Fragment key={g.id}>
            {/* an off-screen card skips painting below desktop (big hi-dpi phones and foldables left some blank) */}
            <li data-play-game={g.id} className={open ? 'max-lg:[contain-intrinsic-size:auto_170px] max-lg:[content-visibility:auto]' : FOLD(i)}>
              <Link href={g.href} title={tc(g.id)} onClick={() => { pushRecent(g.href); homeClick('all', g.href); }} className="group block transition active:scale-95">
                <Picture game={g} radius={open ? 'rounded-[20px]' : 'rounded-[24%]'} className="transition duration-300 group-hover:-translate-y-0.5">
                  {isUpdatedGame(g.id, now) && <UpdateMark tag={open} className="left-1.5 top-1.5" />}
                  {open && <>
                    {isNewGame(g.id, now) && <NewBadge className="left-1.5 top-1.5" />}
                    {isHellNow(g.id) && <span title={t('hell')} className="absolute right-1.5 top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#07060a] text-[#ff3355] ring-1 ring-[#ff3355]/60"><Skull size={10} /></span>}
                    {name && <MyRank rank={extra.ranks.get(g.href)} name={name} />}
                  </>}
                </Picture>
                <span className={open ? 'mt-1.5 block truncate text-center text-[12.5px] font-black tracking-[-0.04em] lg:text-[14px]' : 'sr-only'}>{tc(g.id)}</span>
                {open && <TopOne podium={extra.podiums?.get(g.href)} also={g.href === '/block-stack' ? extra.podiums?.get('/block-stack-glass') : undefined} />}
              </Link>
            </li>
            {open && (i + 1) % (cols * 3) === 0 && i + 1 < list.length && <li className="ad-row col-span-full"><AdSlot placement="feed" card="h-[250px]" /></li>}
          </Fragment>
        ))}
      </ul>
      <button type="button" aria-expanded={open} onClick={() => { homeClick('all', open ? 'fold' : 'expand'); setOpen(!open); if (open) document.getElementById('all-games')?.scrollIntoView({ block: 'start' }); }}
        className={`mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-full text-[14px] font-black tracking-[-0.03em] transition active:scale-[.985] ${open ? 'bg-[#f3f0e8] text-[#17201e]' : 'bg-[#17201e] text-white hover:bg-[#22302d]'}`}>
        {open ? <>{t('collapse')}<ChevronUp size={16} /></> : <>{t('expand', { n: total })}<ChevronDown size={16} /></>}
      </button>
      <Link href="/games" className="mx-auto mt-1.5 flex min-h-11 w-fit items-center gap-0.5 px-3 text-[12.5px] font-extrabold text-black/60 hover:text-black">{t('guide')}<ChevronRight size={13} /></Link>
    </div>
  );
}
