"use client";

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CalendarDays, ChevronDown, ChevronRight, Crown, ScrollText, Sigma, Skull, Swords } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES } from '@/lib/hardClear';
import { type BlackPieceRow, HELL_GAMES, type HellGame, hellGames, hellHref, hellWeekDays, hellWeekEnds, hellWeekOf, isHellNow, kstDay } from '@/lib/hell';
import { useNow } from '@/lib/useNow';
import DeadlineLeft from '../DeadlineLeft';
import { getSupabase } from '@/lib/supabase';
import { GAME_LABEL } from '../HallCelebration';
import { useAuth } from '../AuthProvider';
import { Stone } from '../StoneAvatar';
import RankMove from '../RankMove';
import { BlackPieceCount } from './BlackPiece';
import { WeekSplit } from '../PieceDetails';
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

/** The hell-mode icons a week's top three keep for good, shown ahead of time. */
function HellReward({ week }: { week: number }) {
  const t = useTranslations('Hell');
  const ti = useTranslations('Icons');
  return (
    <div className="relative mt-4 overflow-hidden rounded-[20px] border border-[#ff3355]/35 bg-black/40 p-4 sm:p-5">
      <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#ff2448]/20 blur-3xl" />
      <div className="relative grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <span className="hell-btn inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black tracking-[0.12em] text-white"><Crown size={11} />{t('rewardBadge', { n: week })}</span>
          <h3 className="mt-2 break-keep text-lg font-black leading-tight">{t('rewardTitle')}</h3>
          <p className="mt-1.5 break-keep text-xs leading-5 text-white/55">{t('rewardDesc')}</p>
        </div>
        <div className="grid grid-cols-3 items-end gap-2">
          {([2, 1, 3] as const).map((place) => (
            <div key={place} className="flex flex-col items-center text-center">
              <Stone name={ti(`hellName${place}`)} size={place === 1 ? 62 : 48} icon={`h${week}-${place}`} />
              <span className="mt-1.5 text-[11px] font-black">{t('rewardPlace', { n: place })}</span>
              <span className="text-[10px] font-bold text-[#ff8ea0]">{ti(`hellName${place}`)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Wins per game behind a player's black pieces, most first. */
function GameWins({ row }: { row: BlackPieceRow }) {
  const tc = useTranslations('Common');
  const games = (Object.entries(row.per_game) as [GameId, number][]).filter(([g]) => CERT_GAMES[g]).sort((a, b) => b[1] - a[1]);
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2">
      {games.map(([game, n]) => (
        <li key={game} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-white/80">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CERT_GAMES[game].color }} />
          <span className="min-w-0 flex-1 truncate">{tc(GAME_LABEL[game])}</span>
          <BlackPieceCount n={n} size={11} />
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
 * Every season is a card at the top (the running one first, then the finished ones on their frozen boards, then every week added
 * up: black_piece_alltime, which spending never lowers). A season shows its own target games and its ranking, overall or for one
 * of those games (black_piece_game_ranking, asked for only when picked). Tap anyone to see their wins by game.
 * Used by the records tab (limit 50) and the hell page (limit 10, which lists the games itself).
 */
export default function BlackPieceBoard({ limit = 50, heading = true }: { limit?: number; heading?: boolean }) {
  const t = useTranslations('Hell');
  const tc = useTranslations('Common');
  const { user } = useAuth();
  const now = useNow();
  const current = hellWeekOf(now || undefined);
  const [picked, setPicked] = useState<number | 'all' | null>(null); // null = the running week (follows it over at the deadline)
  const all = picked === 'all';
  const week = typeof picked === 'number' ? picked : current;
  const live = !all && week === current;
  const rows = useBlackPieceRanking(limit, all ? 'all' : week);
  const [open, setOpen] = useState<number | null>(null);
  const [byGame, setByGame] = useState<GameId | null>(null);
  const pick = (w: number | 'all') => { setPicked(w === current ? null : w); setOpen(null); setByGame(null); };
  const full = heading && limit > 10;
  const games = all ? [] : seasonGames(week);
  const game = full ? games.find((g) => g.stat === byGame) : undefined;

  const top = rows?.filter((r) => r.rank <= limit) ?? [];
  const me = rows?.find((r) => r.is_me) ?? null;
  const podium = [top[1], top[0], top[2]];
  const rest = top.slice(3);
  const toggle = (rank: number) => setOpen((current) => (current === rank ? null : rank));
  const openRow = rows?.find((r) => r.rank === open) ?? null;

  return (
    <section className={`hell-surface hell-scan hell-edge overflow-hidden rounded-[26px] p-4 text-white sm:p-6 ${full ? 'mt-5' : 'mt-10'}`}>
      {heading && (
        <>
          <h2 className="flex items-center gap-2 text-xl font-black"><Skull size={20} className="text-[#ff3355]" />{t('boardTitle')}</h2>
          <Seasons current={current} picked={all ? 'all' : week} onPick={pick} />
          <SeasonFacts week={week} all={all} live={live} at={now} />
          {full && games.length > 0 && <SeasonGames week={week} games={games} live={live} at={now} />}
          {full && games.length > 0 && (
            <div role="tablist" aria-label={t('byGame')} className="mt-5 flex flex-wrap gap-1.5">
              {[null, ...games].map((g) => {
                const on = (g?.stat ?? null) === (game?.stat ?? null);
                return <button key={g?.id ?? 'overall'} type="button" role="tab" aria-selected={on} data-testid={`black-by-${g?.stat ?? 'overall'}`} onClick={() => { setByGame(g?.stat ?? null); setOpen(null); }} className={`min-h-9 rounded-full px-3 text-[12.5px] font-black transition ${on ? 'bg-[#ff2448] text-white' : 'bg-white/[0.07] text-white/75 hover:bg-white/15'}`}>{g ? tc(g.id) : t('overall')}</button>;
              })}
            </div>
          )}
        </>
      )}

      {game ? <GameRanking key={`${week}-${game.stat}`} week={week} game={game} live={live} /> : rows === null ? (
        <p className="mt-6 text-sm text-white/60">{t('loading')}</p>
      ) : !top.length ? (
        <p className="mt-6 rounded-[20px] border border-dashed border-[#ff3355]/30 p-6 text-center text-sm text-white/65">{t('topEmpty')}</p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-3 items-end gap-2 sm:gap-4">
            {podium.map((row, i) => {
              const place = [2, 1, 3][i];
              const block = place === 1 ? 'h-28 sm:h-36 from-[#ff2448] to-[#5a0718]' : place === 2 ? 'h-20 sm:h-28 from-[#c8126f] to-[#3a0626]' : 'h-14 sm:h-20 from-[#7a1430] to-[#22050e]';
              if (!row) return <div key={place} />;
              return (
                <button key={place} type="button" onClick={() => toggle(row.rank)} aria-expanded={open === row.rank} className="group flex min-w-0 flex-col items-center text-center">
                  <span className={`rounded-full ${place === 1 ? 'drop-shadow-[0_0_8px_rgba(255,51,85,.45)]' : ''} ${row.is_me ? 'ring-2 ring-[#ff2bd6] ring-offset-2 ring-offset-[#07060a]' : ''}`}><Stone name={row.nickname} icon={all ? undefined : `h${week}-${place}`} size={place === 1 ? 64 : 50} /></span>
                  <span className="mt-1.5 w-full truncate px-1 text-xs font-black sm:text-sm">{row.nickname}</span>
                  <BlackPieceCount n={row.pieces} size={13} className="mt-0.5 text-sm sm:text-base" />
                  {live && <span className="mt-1"><RankMove rank={row.rank} prev={row.prev_rank} dark /></span>}
                  <span className={`mt-2 flex w-full items-start justify-center rounded-t-2xl border-x border-t border-[#ff3355]/40 bg-gradient-to-b pt-2 font-black text-white shadow-[0_0_12px_rgba(255,36,72,.12)] transition group-hover:brightness-125 ${block}`}><span className="hell-neon text-3xl !text-white sm:text-4xl">{place}</span></span>
                </button>
              );
            })}
          </div>
          {openRow && openRow.rank <= 3 && (
            <div className="mt-3 rounded-[18px] border border-white/10 bg-black/30 p-3">
              <p className="mb-2 px-1 text-[11px] font-bold text-white/50">{t('piecesOf', { name: openRow.nickname, n: openRow.pieces })}</p>
              <GameWins row={openRow} />
              {all && <WeekSplit perWeek={openRow.per_week} label={t('allWeeks')} dark />}
            </div>
          )}
          {rest.length > 0 && (
            <ol className="mt-5 space-y-1.5">
              {rest.map((row) => <RankRow key={row.rank} row={row} open={open === row.rank} onToggle={() => toggle(row.rank)} live={live} />)}
            </ol>
          )}
          {me && me.rank > limit && (
            <ol className="mt-4 border-t border-dashed border-white/15 pt-4"><RankRow row={me} open={open === me.rank} onToggle={() => toggle(me.rank)} live={live} /></ol>
          )}
          {user && !me && live && <p className="mt-4 text-center text-xs text-white/60">{t('notYet')}</p>}
        </>
      )}
      {heading && live && !game && <HellReward week={week} />}
    </section>
  );
}

/** Every season, newest first, then all of them together: the icon its winner keeps, its name and when it ended. */
function Seasons({ current, picked, onPick }: { current: number; picked: number | 'all'; onPick: (w: number | 'all') => void }) {
  const t = useTranslations('Hell');
  const locale = useLocale();
  const card = (on: boolean) => `flex w-[76px] shrink-0 flex-col items-center rounded-2xl border px-1 pb-2 pt-2.5 text-center transition ${on ? 'border-[#ff3355] bg-[#ff2448]/25' : 'border-white/10 bg-white/[0.04] hover:bg-white/10'}`;
  return (
    <div role="tablist" aria-label={t('seasonPick')} className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6">
      {Array.from({ length: current }, (_, i) => current - i).map((w) => (
        <button key={w} type="button" role="tab" aria-selected={picked === w} data-testid={`season-${w}`} onClick={() => onPick(w)} className={card(picked === w)}>
          <Stone name="" icon={`h${w}-1`} size={36} />
          <b className="mt-1.5 text-[13.5px] font-black leading-none">{t('seasonN', { n: w })}</b>
          <span className={`mt-1 whitespace-nowrap text-[10.5px] font-bold leading-none ${w === current ? 'text-[#ff8ea0]' : 'text-white/60'}`}>{w === current ? t('seasonLive') : `~${kstDay(hellWeekDays(w).last, locale)}`}</span>
        </button>
      ))}
      <button type="button" role="tab" aria-selected={picked === 'all'} data-testid="season-all" onClick={() => onPick('all')} className={card(picked === 'all')}>
        <span className="flex h-9 items-center"><Sigma size={24} className="text-[#ff8ea0]" /></span>
        <b className="mt-1.5 text-[13.5px] font-black leading-none">{t('weekAll')}</b>
        <span className="mt-1 whitespace-nowrap text-[10.5px] font-bold leading-none text-white/60">1W~{current}W</span>
      </button>
    </div>
  );
}

/** When it runs, what is left of it, and (folded) how it is counted. */
function SeasonFacts({ week, all, live, at }: { week: number; all: boolean; live: boolean; at: number }) {
  const t = useTranslations('Hell');
  const locale = useLocale();
  const { first, last } = hellWeekDays(week);
  if (all) return <p className="mt-3 break-keep text-[12.5px] leading-5 text-white/70">{t('allDesc')}</p>;
  return (
    <>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black"><CalendarDays size={12} />{t('periodPlain', { from: week <= 1 ? t('launchPlain') : kstDay(first, locale), to: kstDay(last, locale) })}</p>
        {live && <DeadlineLeft ends={hellWeekEnds(week)} className="rounded-full border border-[#ff3355]/60 bg-black/60 px-3 py-1.5 text-[12px] font-black text-[#ff8ea0]" />}
      </div>
      {!live ? <p className="mt-2 break-keep text-[12.5px] leading-5 text-white/70">{t('hallDesc', { n: week })}</p> : (
        <details className="group mt-2 text-[12.5px]">
          <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 font-black text-white/75 [&::-webkit-details-marker]:hidden"><ScrollText size={13} />{t('ruleFold')}<ChevronDown size={14} className="transition group-open:rotate-180" /></summary>
          <p className="break-keep leading-5 text-white/70">{t('boardDesc')} {t('rule2')}. {t('rankChangeHint')}{hellGames(at || undefined).some((g) => g.id === 'russianJanggi') && ` ${t('capHint')}`}</p>
        </details>
      )}
    </>
  );
}

/** The season's target games. One still in hell mode opens on 매우 어려움; one that has left opens its own page. */
function SeasonGames({ week, games, live, at }: { week: number; games: HellGame[]; live: boolean; at: number }) {
  const t = useTranslations('Hell');
  const tc = useTranslations('Common');
  const locale = useLocale();
  return (
    <div className="mt-5">
      <h3 className="flex items-center gap-1.5 text-[15px] font-black"><Swords size={15} className="text-[#ff3355]" />{t('seasonGames', { n: week })}</h3>
      <p className="mt-0.5 break-keep text-[12px] leading-5 text-white/65">{t(live ? 'seasonGamesLive' : 'seasonGamesDesc')}</p>
      <ul className={`mt-2 grid grid-cols-3 gap-2 ${games.length > 5 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'}`}>
        {games.map((g) => {
          const on = isHellNow(g.id, at || undefined);
          return (
            <li key={g.id}>
              <a href={`/${locale}${on ? hellHref(g) : g.href}`} className="block h-full rounded-2xl border border-white/10 bg-black/40 p-1.5 transition hover:border-[#ff3355]/60">
                <FitTile title={tc(g.id)} className="rounded-[11px] bg-black/50"><GamePreview id={g.id} /></FitTile>
                <span className="mt-1.5 flex items-center gap-0.5 px-0.5 text-[12px] font-black leading-4 tracking-[-0.02em]"><span className="min-w-0 break-keep">{tc(g.id)}</span><ChevronRight size={12} className="shrink-0 text-[#ff8ea0]" /></span>
                {!on && <span className="block px-0.5 text-[10.5px] font-bold text-white/60">{t('gameLeft')}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** One season, one game: who won 블랙피스 there the most. */
function GameRanking({ week, game, live }: { week: number; game: HellGame; live: boolean }) {
  const t = useTranslations('Hell');
  const tc = useTranslations('Common');
  const { user } = useAuth();
  const [rows, setRows] = useState<GameRow[] | null>(null);
  useEffect(() => {
    let alive = true;
    getSupabase()?.rpc('black_piece_game_ranking', { p_week: week, p_limit: 10 }).then(({ data }) => { if (alive) setRows(Array.isArray(data) ? (data as GameRow[]) : []); });
    return () => { alive = false; };
  }, [week, user]);
  const list = rows?.filter((r) => r.game === game.stat) ?? [];
  return (
    <div className="mt-4">
      <h3 className="text-[16px] font-black">{t('gameTop', { game: tc(game.id) })}</h3>
      <p className="mt-0.5 break-keep text-[12px] leading-5 text-white/65">{t('gameTopNote', { n: week })}</p>
      {rows === null ? <p className="mt-4 text-sm text-white/60">{t('loading')}</p>
        : !list.length ? <p className="mt-4 break-keep rounded-[20px] border border-dashed border-[#ff3355]/30 p-6 text-center text-sm text-white/65">{t(live ? 'gameNoneLive' : 'gameNone')}</p>
        : <ol className="mt-3 space-y-1.5">{list.map((r) => (
          <li key={r.nickname} className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${r.is_me ? 'border-[#ff2bd6]/60 bg-[#ff2bd6]/10' : r.rank === 1 ? 'border-[#ff3355]/60 bg-[#ff2448]/15' : 'border-white/10 bg-white/[0.03]'}`}>
            <span className={`w-9 shrink-0 text-center font-mono text-sm font-black ${r.rank <= 3 ? 'text-[#ff8ea0]' : 'text-white/60'}`}>{r.rank}</span>
            <Stone name={r.nickname} size={r.rank === 1 ? 36 : 30} />
            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{r.nickname}{r.is_me && <span className="ml-1.5 rounded-full bg-[#ff2bd6] px-1.5 py-0.5 text-[9px] font-black text-white">{t('me')}</span>}</span>
            <BlackPieceCount n={r.pieces} size={13} className="text-sm" />
          </li>
        ))}</ol>}
    </div>
  );
}

function RankRow({ row, open, onToggle, live }: { row: BlackPieceRow; open: boolean; onToggle: () => void; live: boolean }) {
  const t = useTranslations('Hell');
  return (
    <li className={`overflow-hidden rounded-2xl border ${row.is_me ? 'border-[#ff2bd6]/60 bg-[#ff2bd6]/10' : 'border-white/10 bg-white/[0.03]'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-white/[0.05]">
        <span className="flex w-9 shrink-0 flex-col items-center gap-0.5"><span className="font-mono text-sm font-black leading-none text-white/50">{row.rank}</span>{live && <RankMove rank={row.rank} prev={row.prev_rank} dark />}</span>
        <Stone name={row.nickname} size={30} />
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{row.nickname}{row.is_me && <span className="ml-1.5 rounded-full bg-[#ff2bd6] px-1.5 py-0.5 text-[9px] font-black text-white">{t('me')}</span>}</span>
        <BlackPieceCount n={row.pieces} size={13} className="text-sm" />
        <ChevronDown size={15} className={`shrink-0 text-white/35 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-white/5 p-2.5"><GameWins row={row} /><WeekSplit perWeek={row.per_week} label={t('allWeeks')} dark /></div>}
    </li>
  );
}
