"use client";

import { type ReactNode, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { kstMonthDay, piecePeriodBounds, piecePeriodCap, piecePeriodOf } from '@/lib/pieceWallet';
import { useNow } from '@/lib/useNow';
import { useAuth } from './AuthProvider';
import { Piece } from './Piece';
import { Meander, Pieces, RaceClock } from './PieceArena';
import { GameWins, PieceWays, RankChange, RewardCard, WeekSplit } from './PieceDetails';
import PieceHistory from './PieceHistory';
import PieceToday from './PieceToday';
import { CARD, EmptyState, MyPlace, NOTE, Podium, type PodiumRow, RankList, RankRow, Segmented, SkeletonRows, Stage } from './records/kit';
import { SageToken } from './SageToken';
import { Stone } from './StoneAvatar';
import { useChampName } from './useIconLabel';

// Other pages took these from here before they moved to files of their own.
export { Piece, PieceCount } from './Piece';
export { GameWins, PieceWays, WeekSplit } from './PieceDetails';

type Row = { rank: number; nickname: string; avatar_url: string | null; pieces: number; per_game: Partial<Record<GameId, number>>; last_win: string; is_me: boolean | null; prev_rank: number | null; /** all-time board only: week → pieces earned that week */ per_week?: Record<string, number> };
const LIMIT = 50;

/** What is open: the running week, the past races (a finished week's own board, or the stories), or every week added up. */
type View = 'now' | 'past' | 'all';

/**
 * 피스 경쟁전 (the 피스 랭킹 tab), built from the 기록실 kit. This week: the clock, the podium, my own place and what the next one
 * takes, then the list; the prizes and the rules sit under it. 역대 tells every finished week (PieceHistory) and opens its frozen
 * board. 누적 ranks the pieces earned over every week (competition_alltime): spending never lowers it.
 * One win against the hard AI is one piece, at most 10 a day per game since 7W (5 a week before; the server caps it).
 * Weeks are src/lib/pieceWallet.ts, the same arithmetic as the SQL: a new one every Wednesday 00:00 KST. Most pieces first, a tie
 * goes to whoever got there first.
 */
export default function CompetitionBoard() {
  const t = useTranslations('PieceRace');
  const now = useNow() || undefined;
  const current = piecePeriodOf(now); // moves on to the next week at its deadline, without a reload
  const [view, setView] = useState<View>('now');
  const [picked, setPicked] = useState<number | null>(null); // a finished week whose board is open
  const past = view === 'past' && picked !== null && picked < current ? picked : null;
  const open = (next: View, week: number | null = null) => { setView(next); setPicked(week); };
  const openWeek = (week: number | null) => { open('past', week); requestAnimationFrame(() => document.getElementById('piece-race')?.scrollIntoView({ block: 'start' })); };
  const tabs = <Segmented dark label={t('tabs')} value={view} onChange={(v) => open(v)} items={[{ id: 'now', label: t('tabNow') }, { id: 'past', label: t('tabPast') }, { id: 'all', label: t('tabAll') }]} />;

  return (
    <section id="piece-race" className="mt-5 scroll-mt-20">
      {view === 'now' && <PieceToday from="race" className="mb-3" />}
      {view === 'past' && past === null ? <PieceHistory tabs={tabs} onOpenWeek={openWeek} />
        : <Board key={past ?? view} tabs={tabs} board={view === 'all' ? 'all' : past ?? current} live={view === 'now'} last={current - 1} onWeek={openWeek} />}
    </section>
  );
}

/** One ranking: the running week, a finished one (its frozen board) or 'all'. */
function Board({ board, live, last, tabs, onWeek }: { board: number | 'all'; live: boolean; last: number; tabs: ReactNode; onWeek: (week: number | null) => void }) {
  const t = useTranslations('PieceRace');
  const tr = useTranslations('Records');
  const { user } = useAuth();
  const [loaded, setLoaded] = useState<{ board: number | 'all'; rows: Row[] } | null>(null);
  const [open, setOpen] = useState<number | null>(null); // which of the top three shows its games
  const all = board === 'all', week = all ? 0 : board;
  const rows = loaded?.board === board ? loaded.rows : null;
  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    if (!supabase) { setLoaded({ board, rows: [] }); return; } // eslint-disable-line react-hooks/set-state-in-effect -- no server: show the empty board
    const call = board === 'all' ? supabase.rpc('competition_alltime', { p_limit: LIMIT })
      : live ? supabase.rpc('competition_ranking', { p_limit: LIMIT }) : supabase.rpc('competition_final', { p_week: board, p_limit: LIMIT });
    call.then(({ data }) => { if (alive) setLoaded({ board, rows: Array.isArray(data) ? (data as Row[]) : [] }); });
    return () => { alive = false; };
  }, [user, board, live]);

  const top = rows?.filter((r) => r.rank <= LIMIT) ?? [];
  const me = rows?.find((r) => r.is_me) ?? null;
  const cap = all ? Infinity : piecePeriodCap(week);
  const { starts, ends } = piecePeriodBounds(week);
  const to = kstMonthDay(ends - 1);
  const dates = Number.isFinite(starts) ? t('dates', { from: kstMonthDay(starts), to }) : t('datesFirst', { to });
  const opened = open !== null ? top.find((r) => r.rank === open) : undefined;
  const detail = (r: Row) => <><GameWins row={r} cap={cap} />{all && <WeekSplit perWeek={r.per_week} label={tr('pieceAllWeeks')} />}</>;
  const row = (r: Row) => <RankRow key={r.rank} rank={r.rank} name={r.nickname} me={!!r.is_me} value={<Pieces n={r.pieces} />} move={live && <RankChange rank={r.rank} prev={r.prev_rank} />} detail={() => detail(r)} />;
  const podium = ([1, 2, 3] as const).map((place) => top.find((r) => r.rank === place)); // a deleted account leaves its place empty

  return (
    <>
      <Stage skin="piece" icon={<Piece size={15} />} title={all ? t('allTitle') : t('boardName', { n: week })} control={tabs}
        line={all ? t('allDesc') : live ? <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">{dates}<RaceClock ends={ends} /></span> : `${t('final')} · ${dates}`}>
        {!all && !live && (
          <div className="mt-2.5 flex items-center justify-between gap-2 px-4 sm:justify-start sm:px-5">
            <button type="button" aria-label={t('prevWeek')} disabled={week <= 1} onClick={() => onWeek(week - 1)} className={STEP}><ChevronLeft size={16} aria-hidden />{t('weekTitle', { n: week - 1 })}</button>
            <button type="button" onClick={() => onWeek(null)} className={STEP}><List size={15} aria-hidden />{t('backToPast')}</button>
            <button type="button" aria-label={t('nextWeek')} disabled={week >= last} onClick={() => onWeek(week + 1)} className={STEP}>{t('weekTitle', { n: week + 1 })}<ChevronRight size={16} aria-hidden /></button>
          </div>
        )}
        <Meander className="mt-3 text-[#ffd76a]/25" />
        <Podium skin="piece" open={open} onPick={(rank) => setOpen((v) => (v === rank ? null : rank))}
          rows={rows && (podium as (Row | undefined)[]).map((r, i) => r && { rank: r.rank, nickname: r.nickname, me: !!r.is_me, value: <Pieces n={r.pieces} size={9} />, icon: all ? undefined : `w${week}-${i + 1}`, under: live && <RankChange rank={r.rank} prev={r.prev_rank} dark /> }) as PodiumRow[] | null} />
        {rows === null ? <MyPlace /> : me ? <MyPlace rank={me.rank} name={me.nickname} value={<Pieces n={me.pieces} />} hint={live ? nextGoal(t, rows, me) : undefined} />
          : <MyPlace>{live ? t(user ? 'notYet' : 'signIn') : !user ? tr('rxSignInPlace') : t(all ? 'notYet' : 'notThere')}</MyPlace>}
      </Stage>
      {opened && (
        <div className={`mt-3 p-4 ${CARD}`}>
          <p className="mb-2.5 text-[13px] font-black leading-[19px]">{tr('piecesOf', { name: opened.nickname, n: opened.pieces })}</p>
          {detail(opened)}
        </div>
      )}
      {rows === null ? <div className="mt-3"><SkeletonRows n={7} /></div>
        : !top.length ? <EmptyState className="mt-3" text={all ? tr('pieceAllEmpty') : tr('competitionEmpty')} />
        : <RankList rows={top.filter((r) => r.rank > 3)} render={row} more={() => t('more')} />}
      {me && me.rank > LIMIT && <ol className={`mt-3 overflow-hidden ${CARD}`}>{row(me)}</ol>}
      {live ? <><WeekReward week={week} /><PieceWays open={false} /><Rules /></> : <p className={`mt-4 px-1 ${NOTE}`}>{t('rule4')} {t('rule2')}</p>}
    </>
  );
}
const STEP = 'inline-flex min-h-11 items-center gap-1 rounded-full bg-black/30 px-4 text-[13px] font-black text-white/85 transition hover:text-white active:scale-[.98] disabled:opacity-35';

/** What the next place takes. On a tie whoever got there first is ahead, so passing takes one more. */
function nextGoal(t: ReturnType<typeof useTranslations<'PieceRace'>>, rows: Row[], me: Row) {
  const above = rows.find((r) => r.rank === me.rank - 1), edge = rows.find((r) => r.rank === LIMIT), second = rows.find((r) => r.rank === 2);
  if (me.rank === 1) return !second ? t('alone') : me.pieces > second.pieces ? t('leading', { n: me.pieces - second.pieces }) : t('leadingTie');
  return above ? t('toNext', { n: above.pieces - me.pieces + 1, r: above.rank }) : edge ? t('toList', { n: edge.pieces - me.pieces + 1 }) : undefined;
}

/** What this week's top three keep for good; the podium wears them already. */
function WeekReward({ week }: { week: number }) {
  const t = useTranslations('PieceRace');
  const champ = useChampName();
  return <RewardCard title={t('rewardTitle', { n: week })} desc={t('rewardDesc')} items={([1, 2, 3] as const).map((place) => ({ stone: <Stone name={champ(week, place)} size={place === 1 ? 88 : 70} champion={{ week, place }} />, place: t('rankN', { n: place }), name: champ(week, place) }))} />;
}

/** The last thing on the board, all text: the page's ad comes after it, and nothing next to an ad may be tapped. */
function Rules() {
  const t = useTranslations('PieceRace');
  const tr = useTranslations('Records');
  return (
    <div className={`mt-3 p-4 ${CARD}`}>
      <h3 className="text-[15px] font-black leading-5 tracking-[-0.03em]">{t('rules')}</h3>
      <ul className="mt-2 list-disc space-y-1 break-keep pl-4 text-[13px] font-medium leading-[19px] text-black/65">{(['rule1', 'rule2', 'rule3', 'rule4'] as const).map((k) => <li key={k}>{t(k)}</li>)}</ul>
      <p className="mt-2.5 flex items-start gap-1.5 break-keep border-t border-black/[.07] pt-2.5 text-[12px] font-bold leading-[18px] text-[#4a2a99]"><SageToken size={16} className="mt-px" />{tr('pieceTokenNote')}</p>
    </div>
  );
}
