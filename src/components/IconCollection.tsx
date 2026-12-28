"use client";

import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from '@/i18n/routing';
import RecordsNav from './RecordsNav';
import type { GameId } from '@/lib/stats';
import { HARD_GAMES } from '@/lib/hardClear';
import { hellGames } from '@/lib/hell';
import { getSupabase } from '@/lib/supabase';
import { OWNER_DRAFT_EPISODES } from '@/lib/puzzleCrime';
import { useAuth } from './AuthProvider';
import { Stone } from './StoneAvatar';
import { MY_ICON_ANCHOR } from './StonePicker';
import { useMaker } from './sleepless/useMaker';
import { AppTesterStrip } from './AppTesterInvite';
import { usePlayApp } from './playApp/usePlayApp';
import { SupporterCoverCard } from './SupporterCover';
import { STAGE_ICONS_OPEN } from '@/lib/stage/open';
import IconSheet, { type MissionProgress } from './iconCatalog/IconSheet';
import { type CatalogIcon, type CatalogRow, useIconCatalog } from './iconCatalog/useIconCatalog';

/** EP.3's icons: for everyone once the episode leaves its draft (stage in lib/puzzleCrime), for the maker alone until then. */
const EP3_DRAFT = OWNER_DRAFT_EPISODES.some((e) => e.no === 3);

/** One icon in a row: a tap opens its sheet. `state`: owned, not yet, or null before we know (signed out: all in full colour). */
const Cell = memo(function Cell({ icon, state, onOpen, ownedWord }: { icon: CatalogIcon; state: boolean | null; onOpen: (icon: CatalogIcon) => void; ownedWord: string }) {
  return (
    <li data-play-game={icon.hiddenGame} className="flex">
      <button type="button" onClick={() => onOpen(icon)} title={icon.name} aria-haspopup="dialog" aria-label={state ? `${icon.name} · ${ownedWord}` : icon.name} data-icon={icon.id} data-owned={state ?? undefined}
        className={`relative flex h-11 w-full items-center justify-center rounded-xl transition hover:bg-black/[.06] active:scale-90 focus-visible:outline-2 focus-visible:outline-[#ff6b4a] sm:h-[52px] ${state ? 'bg-[#ffe9e1] ring-1 ring-inset ring-[#ff6b4a]/45' : ''}`}>
        <span className={`flex [&_svg]:h-[34px] [&_svg]:w-[34px] sm:[&_svg]:h-10 sm:[&_svg]:w-10 ${state === false ? 'opacity-40 grayscale-[.6]' : ''}`}><Stone name="" size={40} icon={icon.art} cover={false} border={0} /></span>
        {state && <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#ff6b4a] text-white"><Check size={9} strokeWidth={4} /></span>}
      </button>
    </li>
  );
});

/**
 * 아이콘 컬렉션 (/icons): every profile icon on a short page — one row of small icons per game, ranking, mission or event
 * (iconCatalog/useIconCatalog.ts), what cannot be earned any more at the very end. Signed in, icons you own are ticked and the rest
 * dimmed. Tapping an icon opens how to get it, the way there and who has it (iconCatalog/IconSheet.tsx).
 */
export default function IconCollection() {
  const t = useTranslations('IconCollection');
  const { user } = useAuth();
  const app = usePlayApp();
  const maker = useMaker('ep3');
  const [earned, setEarned] = useState<{ uid: string; icons: Set<string> } | null>(null);
  const [playSec, setPlaySec] = useState<number | null>(null);
  const [mission, setMission] = useState<MissionProgress | null>(null);
  // Holders per icon id (every 블랙피스 week under h-1…h-3).
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [open, setOpen] = useState<CatalogIcon | null>(null);
  const uid = user?.id;
  const owned = uid && earned?.uid === uid ? earned.icons : null;

  useEffect(() => {
    let alive = true;
    getSupabase()?.rpc('icon_holder_counts').then(({ data }) => {
      if (alive && Array.isArray(data)) setCounts(new Map((data as { icon: string; holders: number }[]).map((r) => [r.icon, r.holders])));
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    const sb = getSupabase();
    if (!uid || !sb) return;
    let alive = true;
    sb.rpc('my_stone_options').then(({ data }) => {
      const list = (data as { earned?: string[] } | null)?.earned;
      // A 블랙피스 icon looks the same every week, so owning any week's place counts for that place.
      if (alive && Array.isArray(list)) setEarned({ uid, icons: new Set(list.map((i) => i.replace(/^h\d+-/, 'h-'))) });
    });
    Promise.all([sb.rpc('my_hard_clears'), sb.rpc('my_hell_clears'), sb.rpc('my_game_ranks')]).then(([h, l, r]) => {
      if (!alive) return;
      const games = (d: unknown) => new Set((Array.isArray(d) ? (d as { game: string }[]) : []).map((x) => x.game));
      const hard = games(h.data), hell = games(l.data);
      const ranks = Array.isArray(r.data) ? (r.data as { game: string; rank: number }[]) : [];
      setMission({
        hardDone: new Set<GameId>(HARD_GAMES.filter((g) => hard.has(g) || hell.has(g))),
        hell: hellGames().filter((g) => hell.has(g.stat)).length, // the games in hell mode now (러시아장기 left at 2W)
        ranked: new Set(ranks.map((x) => x.game)).size,
        top10: new Set(ranks.filter((x) => x.rank <= 10).map((x) => x.game)).size,
      });
    });
    sb.rpc('my_play_time').then(({ data }) => { if (alive && typeof data === 'number') setPlaySec(data); });
    return () => { alive = false; };
  }, [uid]);

  // The Play app's welcome gift (20280101001100_app_welcome.sql) is something a member finds inside the app, so the website never
  // advertises it (Google Play policy: no reward for installing): shown here once owned, or in the app.
  const appGift = app || !!owned?.has('app-welcome');
  const sections = useIconCatalog({ appGift, ep3: !EP3_DRAFT || maker === true, stage: STAGE_ICONS_OPEN });
  const has = (icon: CatalogIcon) => !!icon.free || !!owned?.has(icon.id);
  // The free colours are everyone's: they are not counted.
  const all = useMemo(() => sections.flatMap((s) => s.rows).filter((r) => !r.free).flatMap((r) => r.icons), [sections]);
  const mine = owned ? all.filter(has).length : 0;
  const onClose = useCallback(() => setOpen(null), []);
  const ownedWord = t('owned');

  const line = (row: CatalogRow) => (
    <li key={row.id} data-icon-row={row.id} className="flex gap-2 py-1.5 sm:gap-4">
      <div className="w-[66px] shrink-0 pt-1 sm:w-[130px] sm:pt-2">
        <h3 className="break-keep text-[11px] font-black leading-[14px] tracking-[-0.03em] sm:text-[13px] sm:leading-4">{row.label}</h3>
        <p className={`mt-0.5 text-[10px] font-bold leading-3 tabular-nums sm:text-[11px] ${owned && !row.free && row.icons.some(has) ? 'text-[#c2410c]' : 'text-black/45'}`}>
          {row.free ? t('free') : owned ? `${row.icons.filter(has).length}/${row.icons.length}` : t('count', { n: row.icons.length })}
        </p>
      </div>
      <ul className="grid min-w-0 flex-1 grid-cols-[repeat(auto-fill,minmax(38px,1fr))] gap-0.5 sm:grid-cols-[repeat(auto-fill,minmax(48px,1fr))] sm:gap-1">
        {row.icons.map((icon) => <Cell key={icon.id} icon={icon} state={owned ? (icon.free ? null : has(icon)) : null} onOpen={setOpen} ownedWord={ownedWord} />)}
      </ul>
    </li>
  );

  return (
    <main className="min-h-screen bg-[#f3f0e8] px-3 pb-20 pt-6 text-[#17201e] sm:px-5 sm:pt-12">
      <div className="mx-auto max-w-4xl">
        <div className="[&>nav]:mb-4"><RecordsNav current="icons" /></div>
        <div className="flex items-end justify-between gap-3 px-1">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-[-0.04em] sm:text-4xl">{t('title')}</h1>
            <p className="mt-1 text-xs font-black tabular-nums text-[#c2410c]" data-icon-total>{owned ? t('totalOwned', { n: mine, total: all.length }) : t('totalAll', { total: all.length })}</p>
          </div>
          <Link href={{ pathname: '/records', hash: MY_ICON_ANCHOR }} className="flex shrink-0 items-center gap-1 rounded-full bg-[#17201e] px-3.5 py-2.5 text-xs font-black text-white">{t('goPick')}<ArrowRight size={13} /></Link>
        </div>
        {owned && <div className="mx-1 mt-2 h-1.5 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[#ff6b4a]" style={{ width: `${(mine / Math.max(1, all.length)) * 100}%` }} /></div>}
        <p className="mt-2 break-keep px-1 text-xs font-bold leading-5 text-black/55">{t('hint')}{!user && ` ${t('hintSignIn')}`}</p>

        {sections.map((s) => (
          <section key={s.id} data-icon-section={s.id} className="mt-4">
            <h2 className={`px-1 text-sm font-black sm:text-base ${s.id === 'over' ? 'text-black/50' : ''}`}>{s.title}</h2>
            <ul className={`mt-1.5 divide-y divide-black/[.07] rounded-[20px] border border-black/10 px-2.5 py-0.5 sm:px-5 ${s.id === 'over' ? 'bg-[#e9e5dc]' : 'bg-white'}`}>{s.rows.map(line)}</ul>
          </section>
        ))}
        {/* Shows nothing while tester sign-up is closed (PLAY_TESTER_RECRUIT_OPEN). */}
        <AppTesterStrip className="mt-4" />

        <div id="supporter" className="mt-6 scroll-mt-20 empty:hidden"><SupporterCoverCard signedIn={!!user} place="cover_icons" /></div>
      </div>

      {open && <IconSheet key={open.id} icon={open} mine={!open.free && has(open)} signedIn={!!user} count={counts.get(open.id)} progress={mission} playSec={playSec} onClose={onClose} />}
    </main>
  );
}
