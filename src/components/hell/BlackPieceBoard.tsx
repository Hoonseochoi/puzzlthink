"use client";

import { type ReactNode, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, Skull } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES } from '@/lib/hardClear';
import { type BlackPieceRow, HELL_GAMES, type HellGame, hellGames, hellHref, hellWeekDays, hellWeekEnds, hellWeekOf, isHellNow, kstDay } from '@/lib/hell';
import { useNow } from '@/lib/useNow';
import DeadlineLeft from '../DeadlineLeft';
import { getSupabase } from '@/lib/supabase';
import { GAME_LABEL } from '../HallCelebration';
import { useAuth } from '../AuthProvider';
import { Stone } from '../StoneAvatar';
import { BlackPiece } from './BlackPiece';
import { RankChange, RewardCard, WeekSplit } from '../PieceDetails';
import { CARD, EmptyState, MeTag, MyPlace, NOTE, Podium, type PodiumRow, RankList, RankRow, Section, SkeletonRows, Stage } from '../records/kit';
import { FitTile } from '../FitTile';
import { GamePreview } from '../GamePreview';

/**
 * 블랙피스 경쟁전 standings of a 7-day week (top `limit` plus my own row when signed in); the current week by default,
 * a finished week from its frozen board, or 'all' for every week added up (black_piece_alltime). null while loading.
 */
export function useBlackPieceRanking(limit: number, week?: number | 'all') {
  const { user } = useAuth();
  const current = hellWeekOf(useNow() || undefined); // moves on to the next week at its deadline, without a reload
  const w = week ?? current;
  const [loaded, setLoaded] = useState<{ week: number | 'all'; rows: BlackPieceRow[] } | null>(null);
  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    if (!supabase) { setLoaded({ week: w, rows: [] }); return; } // eslint-disable-line react-hooks/set-state-in-effect -- no server: show the empty board
    const call = w === 'all' ? supabase.rpc('black_piece_alltime', { p_limit: limit })
      : w === current ? supabase.rpc('black_piece_ranking', { p_limit: limit }) : supabase.rpc('black_piece_final_board', { p_week: w, p_limit: limit });
    call.then(({ data }) => { if (alive) setLoaded({ week: w, rows: Array.isArray(data) ? (data as BlackPieceRow[]) : [] }); });
    return () => { alive = false; };
  }, [user, limit, w, current]);
  return loaded?.week === w ? loaded.rows : null;
}

/** 「[블랙피스] 42」. */
const Blacks = ({ n, size = 10, dark = false }: { n: number; size?: number; dark?: boolean }) => <span className="inline-flex items-center gap-1.5 tabular-nums">{dark ? <span className="inline-flex rounded-[3px] bg-black/50 p-[3px]"><BlackPiece size={size} glow={false} /></span> : <BlackPiece size={size} glow={false} />}{n}</span>;

/** Wins per game behind a player's black pieces, most first. */
function GameWins({ row, dark = false }: { row: BlackPieceRow; dark?: boolean }) {
  const tc = useTranslations('Common');
  const games = (Object.entries(row.per_game) as [GameId, number][]).filter(([g]) => CERT_GAMES[g]).sort((a, b) => b[1] - a[1]);
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2">
      {games.map(([game, n]) => (
        <li key={game} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-bold leading-[19px] ${dark ? 'bg-white/[0.07] text-white/85' : 'bg-[#f3f0e8]/70'}`}>
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CERT_GAMES[game].color }} />
          <span className="min-w-0 flex-1 truncate">{tc(GAME_LABEL[game])}</span>
          <Blacks n={n} />
        </li>
      ))}
    </ul>
  );
}

/** The games that gave 블랙피스 in a week, a change in the middle of it included. */
const seasonGames = (week: number): HellGame[] => {
  const on = new Set([...hellGames(hellWeekDays(week).first), ...hellGames(hellWeekEnds(week) - 1)].map((g) => g.id));
  return HELL_GAMES.filter((g) => g.hell.live && on.has(g.id));
};
type GameRow = { game: GameId; rank: number; nickname: string; pieces: number; is_me: boolean };

/**
 * 블랙피스 경쟁전: one black piece per win against the 매우 어려움 AI, no cap; most pieces first, a tie goes to whoever
 * got there first, within a 7-day week (a finished week's top three keep a hell-mode icon, which the podium shows).
 * Every season is a pill on the stage (the running one first, then the finished ones on their frozen boards, then every week added
 * up: black_piece_alltime, which spending never lowers). Tap anyone to see their wins by game.
 * The records tab (limit 50) is built like every 기록실 board, with the season's target games and each game's own ranking under the
 * list. The hell page (limit 10) keeps the list on the dark stage and lists the games itself.
 */
export default function BlackPieceBoard({ limit = 50, heading = true }: { limit?: number; heading?: boolean }) {
  const t = useTranslations('Hell');
  const locale = useLocale();
  const { user } = useAuth();
  const now = useNow();
  const current = hellWeekOf(now || undefined);
  const [picked, setPicked] = useState<number | 'all' | null>(null); // null = the running week (follows it over at the deadline)
  const all = picked === 'all';
  const week = typeof picked === 'number' ? picked : current;
  const live = !all && week === current;
  const rows = useBlackPieceRanking(limit, all ? 'all' : week);
  const [open, setOpen] = useState<number | null>(null); // which of the top three shows its games
  const pick = (w: number | 'all') => { setPicked(w === current ? null : w); setOpen(null); };
  const page = limit > 10; // the records tab

  const top = rows?.filter((r) => r.rank <= limit) ?? [];
  const me = rows?.find((r) => r.is_me) ?? null;
  const above = me && rows?.find((r) => r.rank === me.rank - 1);
  const openRow = open !== null ? top.find((r) => r.rank === open) : undefined;
  const podium = ([1, 2, 3] as const).map((place) => { const r = top.find((x) => x.rank === place); return r && { rank: r.rank, nickname: r.nickname, me: !!r.is_me, value: <Blacks n={r.pieces} size={8} dark />, icon: all ? undefined : `h${week}-${place}`, under: live && <RankChange rank={r.rank} prev={r.prev_rank} dark /> }; });
  const detail = (r: BlackPieceRow, dark = false) => <><GameWins row={r} dark={dark} />{all && <WeekSplit perWeek={r.per_week} label={t('allWeeks')} dark={dark} />}</>;
  const row = (r: BlackPieceRow) => <RankRow key={r.rank} rank={r.rank} name={r.nickname} me={!!r.is_me} value={<Blacks n={r.pieces} />} move={live && <RankChange rank={r.rank} prev={r.prev_rank} />} detail={() => detail(r)} />;
  const { first, last } = hellWeekDays(week);
  const line = all ? t('allDesc') : (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      {t('periodPlain', { from: week <= 1 ? t('launchPlain') : kstDay(first, locale), to: kstDay(last, locale) })}
      {live && <DeadlineLeft ends={hellWeekEnds(week)} className="rounded-full bg-black/45 px-2.5 py-1 font-black text-[#ff8ea0]" />}
    </span>
  );
  const rules = `${t('boardDesc')} ${t('rule2')}. ${t('rankChangeHint')}${hellGames(now || undefined).some((g) => g.id === 'russianJanggi') ? ` ${t('capHint')}` : ''}`;

  return (
    <div className={page ? 'mt-5' : 'mt-10'} data-black-board>
      <Stage skin="black" icon={<Skull size={18} aria-hidden />} title={!heading ? null : all ? t('boardAll') : t('boardName', { n: week })} line={line} className={page ? '' : 'ring-1 ring-[#ff3355]/40'}>
        {heading && <Seasons current={current} picked={all ? 'all' : week} onPick={pick} />}
        <Podium skin="black" open={open} onPick={(rank) => setOpen((v) => (v === rank ? null : rank))} rows={rows && (podium as PodiumRow[])} />
        {rows === null ? <MyPlace /> : me ? <MyPlace rank={me.rank} name={me.nickname} value={<Blacks n={me.pieces} />} hint={!live ? undefined : me.rank === 1 ? t('lead') : above ? t('toNextRank', { n: above.pieces - me.pieces + 1, r: above.rank }) : undefined} />
          : <MyPlace>{live ? t(user ? 'notYet' : 'signInRank') : t('notThere')}</MyPlace>}
        {!page && (
          <div className="p-3 sm:p-4">
            {openRow && <div className="mb-3 rounded-[16px] bg-white/[0.05] p-3"><p className="mb-2 text-[13px] font-black">{t('piecesOf', { name: openRow.nickname, n: openRow.pieces })}</p>{detail(openRow, true)}</div>}
            {rows !== null && !top.length && <p className="p-4 text-center text-[13px] font-bold text-white/70">{t('topEmpty')}</p>}
            <ol className="space-y-1.5">{top.slice(3).map((r) => <DarkRow key={r.rank} row={r} live={live}>{detail(r, true)}</DarkRow>)}</ol>
            {live && <HellReward week={week} dark />}
            <p className="mt-3 break-keep px-1 text-[12px] font-bold leading-[18px] text-white/65">{t('nameHint')} {t('rankChangeHint')}</p>
          </div>
        )}
      </Stage>
      {page && <>
        {openRow && <div className={`mt-3 p-4 ${CARD}`}><p className="mb-2.5 text-[13px] font-black leading-[19px]">{t('piecesOf', { name: openRow.nickname, n: openRow.pieces })}</p>{detail(openRow)}</div>}
        {rows === null ? <div className="mt-3"><SkeletonRows n={7} /></div>
          : !top.length ? <EmptyState className="mt-3" text={t('topEmpty')} />
          : <RankList key={`list-${all ? 'all' : week}`} rows={top.filter((r) => r.rank > 3)} render={row} more={() => t('more', { n: Math.min(limit, top[top.length - 1].rank) })} />}
        {me && me.rank > limit && <ol className={`mt-3 overflow-hidden ${CARD}`}>{row(me)}</ol>}
        {!all && <SeasonGames key={`games-${week}`} week={week} live={live} at={now} />}
        {live && <HellReward week={week} />}
        {all ? <p className={`mt-4 px-1 ${NOTE}`}>{t('nameHint')}</p> : live && (
          <div className={`mt-3 p-4 ${CARD}`}>
            <h3 className="text-[15px] font-black leading-5 tracking-[-0.03em]">{t('rulesTitle')}</h3>
            <p className="mt-1.5 break-keep text-[13px] font-medium leading-[19px] text-black/65">{rules}</p>
          </div>
        )}
      </>}
    </div>
  );
}

/** Every season, newest first, then all of them together. */
function Seasons({ current, picked, onPick }: { current: number; picked: number | 'all'; onPick: (w: number | 'all') => void }) {
  const t = useTranslations('Hell');
  const locale = useLocale();
  const pill = (id: number | 'all', name: string, sub: string, hot = false) => {
    const on = picked === id;
    return (
      <button key={id} type="button" role="tab" aria-selected={on} data-testid={`season-${id}`} onClick={() => onPick(id)} className={`flex min-h-12 shrink-0 flex-col items-center justify-center rounded-[14px] px-3.5 transition active:scale-[.98] ${on ? 'bg-white text-[#17201e]' : 'bg-white/10 text-white hover:bg-white/20'}`}>
        <b className="text-[15px] font-black leading-5">{name}</b>
        <span className={`whitespace-nowrap text-[11px] font-bold leading-4 ${on ? 'text-black/60' : hot ? 'text-[#ff8ea0]' : 'text-white/70'}`}>{sub}</span>
      </button>
    );
  };
  return (
    <div role="tablist" aria-label={t('seasonPick')} className="mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:px-5">
      {Array.from({ length: current }, (_, i) => current - i).map((w) => pill(w, t('seasonN', { n: w }), w === current ? t('seasonLive') : `~${kstDay(hellWeekDays(w).last, locale)}`, w === current))}
      {pill('all', t('weekAll'), `1W~${current}W`)}
    </div>
  );
}

/** The season's target games, each with its own ranking: the pictures choose, the first one is open. */
function SeasonGames({ week, live, at }: { week: number; live: boolean; at: number }) {
  const t = useTranslations('Hell');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const { user } = useAuth();
  const games = seasonGames(week);
  const [stat, setStat] = useState<GameId | null>(null);
  const [rows, setRows] = useState<GameRow[] | null>(null);
  useEffect(() => {
    let alive = true;
    getSupabase()?.rpc('black_piece_game_ranking', { p_week: week, p_limit: 10 }).then(({ data }) => { if (alive) setRows(Array.isArray(data) ? (data as GameRow[]) : []); });
    return () => { alive = false; };
  }, [week, user]);
  const game = games.find((g) => g.stat === stat) ?? games[0];
  if (!game) return null;
  const list = rows?.filter((r) => r.game === game.stat) ?? [];
  const on = isHellNow(game.id, at || undefined); // still in hell mode: straight to 매우 어려움; one that has left opens its own page
  return (
    <Section title={t('seasonGames', { n: week })} note={t(live ? 'seasonGamesLive' : 'seasonGamesDesc')}>
      <div role="tablist" aria-label={t('seasonGames', { n: week })} className={`grid grid-cols-3 gap-2 ${games.length > 5 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'}`}>
        {games.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={g === game} data-testid={`black-by-${g.stat}`} onClick={() => setStat(g.stat)} className={`flex flex-col items-stretch rounded-[18px] bg-white p-1.5 text-left transition active:scale-[.98] ${g === game ? 'ring-2 ring-[#ff6b4a]' : 'ring-1 ring-black/[.07] hover:ring-black/20'}`}>
            <FitTile title={tc(g.id)} className="rounded-[13px] bg-[#17070d]"><GamePreview id={g.id} /></FitTile>
            <span className="mt-1.5 block break-keep px-1 pb-0.5 text-[12px] font-black leading-4 tracking-[-0.02em]">{tc(g.id)}{!isHellNow(g.id, at || undefined) && <span className="block text-[11px] font-bold text-black/60">{t('gameLeft')}</span>}</span>
          </button>
        ))}
      </div>
      <div className={`mt-3 overflow-hidden ${CARD}`}>
        <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-3">
          <h3 className="min-w-0 text-[15px] font-black leading-5 tracking-[-0.03em]">{t('gameTop', { game: tc(game.id) })}</h3>
          <a href={`/${locale}${on ? hellHref(game) : game.href}`} className="inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-full bg-[#17201e] pl-4 pr-3 text-[13px] font-black text-white transition hover:bg-black active:scale-[.98]">{t(on ? 'tryGame' : 'openGame')}<ChevronRight size={15} aria-hidden /></a>
        </div>
        {rows === null ? <div className="p-3"><SkeletonRows n={3} /></div>
          : !list.length ? <p className="break-keep px-4 pb-5 pt-2 text-[13px] font-bold leading-[19px] text-black/65">{t(live ? 'gameNoneLive' : 'gameNone')}</p>
          : <ol className="divide-y divide-black/[.06]">{list.map((r) => <RankRow key={r.nickname} rank={r.rank} name={r.nickname} me={r.is_me} value={<Blacks n={r.pieces} />} />)}</ol>}
      </div>
      <p className={`mt-2.5 px-1 ${NOTE}`}>{t('gameTopNote', { n: week })}</p>
    </Section>
  );
}

/** The hell-mode icons a week's top three keep for good, shown ahead of time. */
function HellReward({ week, dark }: { week: number; dark?: boolean }) {
  const t = useTranslations('Hell');
  const ti = useTranslations('Icons');
  return <RewardCard dark={dark} title={t('rewardTitle')} desc={t('rewardDesc')} items={([1, 2, 3] as const).map((place) => ({ stone: <Stone name={ti(`hellName${place}`)} size={place === 1 ? 88 : 70} icon={`h${week}-${place}`} />, place: t('rewardPlace', { n: place }), name: ti(`hellName${place}`) }))} />;
}

/** A row on the hell page's dark stage. */
function DarkRow({ row, live, children }: { row: BlackPieceRow; live: boolean; children: ReactNode }) {
  const t = useTranslations('Hell');
  const [open, setOpen] = useState(false);
  return (
    <li className={`overflow-hidden rounded-[16px] ${row.is_me ? 'bg-[#ff6b4a]/20 ring-1 ring-[#ff6b4a]/60' : 'bg-white/[0.05]'}`}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex min-h-14 w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-white/[0.05]">
        <span className="flex w-9 shrink-0 flex-col items-center"><span className="text-[15px] font-black leading-5 tabular-nums text-white/75">{row.rank}</span>{live && <RankChange rank={row.rank} prev={row.prev_rank} dark />}</span>
        <Stone name={row.nickname} size={34} />
        <span className="flex min-w-0 flex-1 items-center gap-1.5"><b className="min-w-0 truncate text-[15px] font-extrabold leading-5">{row.nickname}</b>{row.is_me && <MeTag label={t('me')} />}</span>
        <span className="shrink-0 text-[15px] font-black"><Blacks n={row.pieces} /></span>
        <ChevronDown size={16} aria-hidden className={`shrink-0 text-white/60 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </li>
  );
}
