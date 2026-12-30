"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import './hell.css';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowDown, ArrowRight, Award, CalendarClock, Lock, Skull, Swords } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { hellGameList, hellGames, hellHref, hellLabel, hellNextWeek, hellUpdated, hellWeekEnds, hellWeekOf, kstDay } from '@/lib/hell';
import { useNow } from '@/lib/useNow';
import type { GameId } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { GamePreview } from '../HomeClient';
import { FitTile } from '../OpenMatchCard';
import { useAuth } from '../AuthProvider';
import AuthButton from '../AuthButton';
import { BlackPiece, BlackPieceCount } from './BlackPiece';
import Eclipse, { Burst, Embers } from './Eclipse';
import { FLAME, FLAME_BY_STAT } from './flame';
import { HellClearStone } from './HellIcons';
import DeadlineLeft from '../DeadlineLeft';
import BlackPieceBoard, { useBlackPieceRanking } from './BlackPieceBoard';
import AdBand from '@/components/AdBand';
import SideStickyAd from '@/components/SideStickyAd';

/** AI 헬모드: every game with a 매우 어려움 AI, the black-piece rules, my record and the black-piece top 10. */
export default function HellPageClient() {
  const t = useTranslations('Hell');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const { user } = useAuth();
  const [clears, setClears] = useState<Map<GameId, number> | null>(null);
  // The hell AI's own record per game (AI wins = players' losses).
  const [aiRecord, setAiRecord] = useState<Map<GameId, { w: number; l: number; d: number }> | null>(null);
  const [certs, setCerts] = useState<{ id: string; game: GameId; clear_no: number }[]>([]);
  const ranking = useBlackPieceRanking(10);
  const now = useNow();
  const games = hellGames(now || undefined); // changes at a week's end: see HELL_FIRST_WEEK / HELL_LAST_WEEK
  const week = hellWeekOf(now || undefined);
  const next = hellNextWeek(now || undefined);
  const names = (list: typeof games) => hellGameList(list.map((g) => tc(g.id)), locale);
  const me = ranking?.find((r) => r.is_me) ?? null;

  useEffect(() => {
    let alive = true;
    getSupabase()?.rpc('hell_clear_counts').then(({ data }) => {
      if (alive && Array.isArray(data)) setClears(new Map((data as { game: GameId; clears: number }[]).map((r) => [r.game, r.clears])));
    });
    getSupabase()?.rpc('hell_ai_record').then(({ data }) => {
      if (alive && Array.isArray(data)) setAiRecord(new Map((data as { game: GameId; ai_wins: number; ai_losses: number; draws: number }[]).map((r) => [r.game, { w: r.ai_wins, l: r.ai_losses, d: r.draws }])));
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!user) return;
    getSupabase()?.rpc('my_hell_clears').then(({ data }) => { if (Array.isArray(data)) setCerts(data); });
  }, [user]);

  return (
    <main className="hx min-h-screen overflow-x-clip px-4 pb-24 text-white sm:px-5">
      <div className="relative mx-auto max-w-5xl">
        <SideStickyAd clear />
        {/* Hero: the black stone in front of its sun */}
        <section className="relative -mx-4 overflow-hidden px-4 pb-9 pt-[92px] text-center sm:-mx-5 sm:px-5 sm:pb-14 sm:pt-[124px]">
          <Embers />
          <Eclipse size="clamp(168px, 47vw, 236px)" className="mx-auto" />
          <p className="relative mt-[78px] inline-flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-[11px] font-black tracking-[0.18em] text-[#ffdf94] ring-1 ring-[#ffcf4d]/45 sm:mt-[96px]"><Skull size={13} />{t('eyebrow')}</p>
          <h1 className="relative mt-3 text-[3.7rem] font-black leading-none tracking-[-0.06em] sm:text-[6.5rem]"><span className="hx-title inline-block px-[.06em] pb-[.06em]">{t('title')}</span></h1>
          <p className="relative mx-auto mt-3 max-w-xl break-keep text-[17px] font-black leading-7 text-white sm:text-2xl">{t('subtitle')}</p>
          <p className="relative mx-auto mt-3 max-w-xl break-keep text-[13.5px] leading-6 text-white/70 sm:text-[15px] sm:leading-7">{t('intro', { games: names(games) })}</p>
          <div className="relative mx-auto mt-6 flex max-w-sm flex-col items-center gap-3">
            <a href="#hell-games" className="hx-btn flex w-full items-center justify-center gap-2 rounded-[18px] px-6 py-4 text-lg font-black tracking-[-0.02em] transition hover:brightness-110 active:scale-[.99]"><Swords size={20} />{t('pick')}<ArrowDown size={18} /></a>
            <DeadlineLeft ends={hellWeekEnds(week)} className="rounded-full bg-black/40 px-3 py-1.5 text-xs font-black text-[#ffdf94]" />
          </div>
        </section>
        <div className="hx-line" />

        {/* What changes when this week ends */}
        {(next.joins.length > 0 || next.leaves.length > 0) && (
          <section className="hx-panel mt-6 flex items-start gap-3.5 p-4 sm:items-center sm:p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#3fc0ff]/20 text-[#8fdcff]"><CalendarClock size={22} /></span>
            <div className="min-w-0 break-keep">
              <p className="text-[15px] font-black leading-6">{t('nextTitle', { day: kstDay(next.from, locale), n: next.week })}</p>
              <p className="mt-0.5 text-[13px] leading-6 text-white/75">
                {next.joins.length > 0 && <span className="font-bold text-[#8fdcff]">{t('nextJoin', { games: names(next.joins) })} </span>}
                {next.leaves.length > 0 && <span>{t('nextLeave', { games: names(next.leaves) })}</span>}
              </p>
            </div>
          </section>
        )}

        {/* Games, each in its own fire */}
        <h2 id="hell-games" className="mt-9 flex scroll-mt-20 items-center gap-2 text-2xl font-black tracking-[-0.03em] sm:text-3xl"><Swords size={24} className="text-[#ffb52e]" />{t('gamesTitle')}</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-6">
          {games.map((game, i) => {
            const n = clears?.get(game.stat);
            const rec = aiRecord ? (aiRecord.get(game.stat) ?? { w: 0, l: 0, d: 0 }) : null;
            const wide = i === 0 && games.length % 2 === 1; // an odd one out leads, across the phone's width
            const body = (
              <>
                <Burst />
                <div className={`relative mx-auto ${wide ? 'max-w-[250px] md:max-w-[210px]' : 'max-w-[210px]'}`}>
                  <FitTile title={tc(game.id)} className={`rounded-[16px] bg-black/60 shadow-[0_10px_26px_-8px_rgba(0,0,0,.8)] ring-2 ring-[color:var(--f)] ${game.hell.live ? '' : 'opacity-40 grayscale'}`}><GamePreview id={game.id} /></FitTile>
                  {game.hell.query && <span className="absolute left-2 top-2 rounded-full bg-black/80 px-2 py-0.5 text-[11px] font-black text-white ring-1 ring-white/30">{t('duelOnly')}</span>}
                  {hellUpdated(game.id, now) && <span title={t('updateNote')} className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-black tracking-[0.04em] text-[#c5164a]"><Skull size={10} />{t('updateTag')}</span>}
                </div>
                <div className="relative mt-3 text-center">
                  <p className={`truncate font-black tracking-[-0.03em] ${wide ? 'text-[22px] sm:text-xl' : 'text-[17px] sm:text-xl'}`}>{tc(game.id)}</p>
                  {game.hell.live && <p className="mt-1 flex items-center justify-center gap-1.5 text-[13px] font-black tabular-nums"><span className="rounded-md bg-[color:var(--f)] px-1.5 py-px text-[10px] text-[#180815]">AI</span>{rec ? (rec.d ? t('aiRecordDraw', { w: rec.w, l: rec.l, d: rec.d }) : t('aiRecord', { w: rec.w, l: rec.l })) : '—'}</p>}
                  <p className="mt-0.5 text-xs font-bold text-white/65">{!game.hell.live ? t('soonDesc') : n ? t('clears', { n }) : t('noClears')}</p>
                  {game.hell.live
                    ? <span className="hx-go mt-3 flex items-center justify-center gap-1.5 rounded-[14px] px-3 py-3 text-sm font-black">{t('challenge')}<ArrowRight size={15} /></span>
                    : <span className="mt-3 flex items-center justify-center gap-1.5 rounded-[14px] border border-white/15 px-3 py-3 text-sm font-black text-white/50"><Lock size={13} />{t('soon')}</span>}
                </div>
              </>
            );
            const style = { '--f': FLAME[game.id] } as CSSProperties;
            return (
              <li key={game.id} className={`${wide ? 'col-span-2' : ''} ${i < 2 && games.length % 3 === 2 ? 'md:col-span-3' : 'md:col-span-2'}`}>
                {game.hell.live
                  ? <a href={`/${locale}${hellHref(game)}`} style={style} className="hx-card h-full p-3 sm:p-4">{body}</a>
                  : <div style={style} className="hx-card h-full p-3 sm:p-4" aria-disabled>{body}</div>}
              </li>
            );
          })}
        </ul>

        {/* Rules */}
        <section className="hx-panel mt-9 p-5 sm:p-7">
          <h2 className="text-xl font-black tracking-[-0.03em] sm:text-2xl">{t('ruleTitle')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-4 rounded-[18px] bg-black/30 p-4"><span className="grid h-16 w-16 shrink-0 place-items-center"><BlackPiece size={34} /></span><p className="break-keep text-[15px] font-black leading-6">{t('rule1')}<span className="block text-[13px] font-bold text-white/60">{t('rule2')}</span></p></div>
            <div className="flex items-center gap-4 rounded-[18px] bg-black/30 p-4"><span className="shrink-0"><HellClearStone id="hell-rule" name={t('certEyebrow')} size={64} /></span><p className="break-keep text-[15px] font-black leading-6">{t('rule5')}</p></div>
          </div>
          <ul className="mt-4 space-y-1.5 text-[13px] leading-6 text-white/70">
            {(['rule3', 'rule4', 'separate'] as const).map((key) => <li key={key} className="flex gap-2 break-keep"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff6a3a]" />{t(key)}</li>)}
          </ul>
        </section>

        {/* My record */}
        <section className="hx-panel mt-6 p-5 sm:p-7">
          <h2 className="flex items-center gap-2 text-xl font-black tracking-[-0.03em] sm:text-2xl"><Award size={22} className="text-[#ffcf4d]" />{t('myTitle')}</h2>
          {!user ? (
            <div className="mt-3 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-6 text-white/70">{t('mySignIn')}</p>
              <AuthButton source="hell" />
            </div>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-[18px] bg-black/30 p-4"><p className="text-xs font-black text-white/60">{t('myPieces', { n: week })}</p><BlackPieceCount n={me?.pieces ?? 0} size={16} className="mt-1 text-2xl" /></div>
                <div className="rounded-[18px] bg-black/30 p-4"><p className="text-xs font-black text-white/60">{t('myRankLabel')}</p><p className="mt-1 font-mono text-2xl font-black">{me ? t('myRank', { rank: me.rank }) : '—'}</p></div>
              </div>
              {!me && ranking !== null && <p className="mt-3 text-[13px] text-white/60">{t('myNone')}</p>}
              <h3 className="mt-4 text-xs font-black text-white/60">{t('myCerts')}</h3>
              {certs.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {certs.map((c) => (
                    <Link key={c.id} href={`/cert/${c.id}`} style={{ '--f': FLAME_BY_STAT[c.game] } as CSSProperties} className="flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--f)_22%,#120b20)] px-3.5 py-2 text-xs font-bold text-white ring-1 ring-[color:var(--f)] transition hover:brightness-125">
                      <span className="font-black tabular-nums text-[color:var(--f)]">#{c.clear_no}</span>{hellLabel(c.game, locale)}
                    </Link>
                  ))}
                </div>
              ) : <p className="mt-1 text-[13px] text-white/60">{t('myCertsEmpty')}</p>}
            </>
          )}
        </section>

        {/* Top 10 */}
        <BlackPieceBoard limit={10} />
        <Link href={{ pathname: '/records', hash: 'black-piece' }} className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-black text-white hover:bg-white/15">{t('viewAll')}<ArrowRight size={14} /></Link>
        {/* One ad at the very end, a tall clear band under the 전체 순위 link. */}
        <AdBand tone="dark" className="pt-36" />
      </div>
    </main>
  );
}
