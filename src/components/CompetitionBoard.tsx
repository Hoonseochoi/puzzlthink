"use client";

import { type ReactNode, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronLeft, ChevronRight, History, ScrollText, Sigma, Swords } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { kstMonthDay, piecePeriodBounds, piecePeriodCap, piecePeriodOf } from '@/lib/pieceWallet';
import { useNow } from '@/lib/useNow';
import { useAuth } from './AuthProvider';
import { PieceCount } from './Piece';
import { GoldPanel, RaceClock } from './PieceArena';
import { GameWins, PieceWays, WeekSplit } from './PieceDetails';
import PieceHistory from './PieceHistory';
import RegionTag from './RegionTag';
import { SageToken } from './SageToken';
import { Stone } from './StoneAvatar';
import { useChampName } from './useIconLabel';

type Row = { rank: number; nickname: string; avatar_url: string | null; pieces: number; per_game: Partial<Record<GameId, number>>; last_win: string; is_me: boolean | null; prev_rank: number | null; /** all-time board only: week → pieces earned that week */ per_week?: Record<string, number> };
const LIMIT = 50, FIRST = 20;

/** Change since the start of today (KST): red ▲ up, blue ▼ down, NEW for a first appearance, a dash for none. */
function RankChange({ row, className = '' }: { row: Row; className?: string }) {
  const t = useTranslations('Records');
  if (row.prev_rank == null) return <span title={t('rankNew')} className={`shrink-0 rounded-full bg-[#ff6b4a] px-1.5 py-0.5 text-[9px] font-black leading-none text-white ${className}`}>NEW</span>;
  const d = row.prev_rank - row.rank;
  if (d === 0) return <span title={t('rankSame')} className={`shrink-0 font-mono text-[10px] font-black text-black/25 ${className}`}>–</span>;
  return d > 0
    ? <span title={t('rankUp', { n: d })} className={`shrink-0 font-mono text-[10px] font-black text-[#e5484d] ${className}`}>▲{d}</span>
    : <span title={t('rankDown', { n: -d })} className={`shrink-0 font-mono text-[10px] font-black text-[#3b82f6] ${className}`}>▼{-d}</span>;
}

/** What is open: the running week, the past races (a finished week's own board, or the stories), or every week added up. */
type View = 'now' | 'past' | 'all';

/**
 * 피스 경쟁전 (the 피스 랭킹 tab). This week: the clock, the podium, my own place and what the next one takes, then the list; the
 * prizes and the rules sit under it. 역대 경쟁전 tells every finished week (PieceHistory) and opens its frozen board.
 * 누적 ranks the pieces earned over every week (competition_alltime): spending never lowers it.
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

  return (
    <section id="piece-race" className="mt-5 scroll-mt-20">
      <div role="tablist" aria-label={t('tabs')} className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-[#e9e0c8] p-1 sm:mx-auto sm:max-w-md">
        {([['now', 'tabNow', Swords], ['past', 'tabPast', History], ['all', 'tabAll', Sigma]] as const).map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} data-testid={`race-${id}`} onClick={() => open(id)}
            className={`flex min-h-10 items-center justify-center gap-1 rounded-xl px-1 text-[13px] font-black transition ${view === id ? 'bg-[#2b1a04] text-[#ffd76a]' : 'text-[#5a3a06]/80 hover:bg-white/60'}`}><Icon size={14} aria-hidden />{t(label)}</button>
        ))}
      </div>
      {view === 'past' && past === null ? <PieceHistory onOpenWeek={openWeek} />
        : <Board key={past ?? view} board={view === 'all' ? 'all' : past ?? current} live={view === 'now'} last={current - 1} onWeek={openWeek} />}
    </section>
  );
}

/** One ranking: the running week, a finished one (its frozen board) or 'all'. */
function Board({ board, live, last, onWeek }: { board: number | 'all'; live: boolean; last: number; onWeek: (week: number | null) => void }) {
  const t = useTranslations('PieceRace');
  const tr = useTranslations('Records');
  const { user } = useAuth();
  const [loaded, setLoaded] = useState<{ board: number | 'all'; rows: Row[] } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [more, setMore] = useState(false);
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
  const toggle = (rank: number) => setOpen((now) => (now === rank ? null : rank));
  const opened = open !== null && open <= 3 ? top.find((r) => r.rank === open) : undefined;
  const rest = top.filter((r) => r.rank > 3), shown = more ? rest : rest.filter((r) => r.rank <= FIRST);
  const row = (r: Row) => <RankRow key={r.rank} row={r} open={open === r.rank} onToggle={() => toggle(r.rank)} live={live} cap={cap} />;

  return (
    <>
      <GoldPanel>
        <div className="px-3 pt-4 text-center sm:px-6">
          {!all && !live && <button type="button" onClick={() => onWeek(null)} className="mb-1 inline-flex min-h-9 items-center gap-0.5 rounded-full bg-white/55 pl-2 pr-3.5 text-[12.5px] font-black hover:bg-white/80"><ChevronLeft size={15} />{t('backToPast')}</button>}
          <div className="flex items-center justify-center gap-3">
            {!all && !live && <Step label={t('prevWeek')} off={week <= 1} onClick={() => onWeek(week - 1)}><ChevronLeft size={20} /></Step>}
            <h2 className="min-w-0">
              <span className="block text-[12.5px] font-black text-[#7a5210]">{live || all ? t('eyebrow') : t('final')}</span>
              <span className={`block font-black leading-none tracking-[-0.05em] ${all ? 'mt-1 text-[30px] sm:text-[36px]' : 'text-[46px] sm:text-[58px]'}`}>{all ? t('allTitle') : t('weekTitle', { n: week })}</span>
            </h2>
            {!all && !live && <Step label={t('nextWeek')} off={week >= last} onClick={() => onWeek(week + 1)}><ChevronRight size={20} /></Step>}
          </div>
          <p className="mx-auto mt-1.5 max-w-md break-keep text-[12.5px] font-bold leading-5 text-[#5a3a06]">{all ? t('allDesc') : Number.isFinite(starts) ? t('dates', { from: kstMonthDay(starts), to }) : t('datesFirst', { to })}</p>
          {live && <RaceClock ends={ends} />}
        </div>

        {rows === null ? <p className="px-4 pb-10 pt-9 text-center text-sm font-bold text-[#5a3a06]">{tr('competitionLoading')}</p>
          : !top.length ? <p className="break-keep px-5 pb-10 pt-9 text-center text-sm font-bold leading-6 text-[#5a3a06]">{all ? tr('pieceAllEmpty') : tr('competitionEmpty')}</p>
          : (
            <ol className="mx-auto mt-5 grid max-w-xl grid-cols-3 items-end gap-1.5 px-3 sm:gap-3 sm:px-8">
              {([2, 1, 3] as const).map((place) => {
                const r = top.find((x) => x.rank === place);
                if (!r) return <li key={place} aria-hidden />;
                const pillar = place === 1 ? 'h-[126px] sm:h-[150px] from-[#fffdf2] to-[#ffe7a0]' : place === 2 ? 'h-[107px] sm:h-[124px] from-[#ffffff] to-[#d5dbe6]' : 'h-[92px] sm:h-[106px] from-[#ffeedd] to-[#e6ad7d]';
                return (
                  <li key={place} style={{ order: { 2: 0, 1: 1, 3: 2 }[place] }} className="min-w-0">
                    <button type="button" onClick={() => toggle(r.rank)} aria-expanded={open === r.rank} className="flex w-full min-w-0 flex-col items-center text-center">
                      <Stone name={r.nickname} icon={all ? undefined : `w${week}-${place}`} size={place === 1 ? 88 : 64} />
                      <b className="mt-2 flex w-full items-center justify-center gap-1 px-0.5 text-[13.5px] font-black tracking-[-0.03em] sm:text-[16px]"><span className="min-w-0 truncate">{r.nickname}</span>{r.is_me && <span className="shrink-0 rounded-full bg-[#c22f12] px-1.5 py-0.5 text-[9px] leading-3 text-white">{tr('me')}</span>}</b>
                      <span className={`mt-1.5 flex w-full flex-col items-center rounded-t-[14px] bg-gradient-to-b pt-2 shadow-[inset_0_2px_0_#fff] ${pillar}`}>
                        <span className="text-[25px] font-black leading-none sm:text-[31px]">{place}</span>
                        <PieceCount n={r.pieces} size={12} className="mt-1.5 text-[15px] sm:text-[17px]" />
                        {live && <RankChange row={r} className="mt-1.5" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

        <div className="border-t-4 border-[#2b1a04] bg-[#fffaf0] p-3 text-[#17201e] sm:p-5">
          {opened && (
            <div className="mb-3 rounded-[20px] border border-black/10 bg-[#f6efdf] p-3">
              <p className="mb-2 px-1 text-[12px] font-bold text-black/65">{tr('piecesOf', { name: opened.nickname, n: opened.pieces })}</p>
              <GameWins row={opened} cap={cap} />
              {all && <WeekSplit perWeek={opened.per_week} label={tr('pieceAllWeeks')} />}
            </div>
          )}
          {rows !== null && <MyPlace rows={rows} me={me} live={live} signedIn={!!user} />}
          {shown.length > 0 && <ol className="space-y-1.5">{shown.map(row)}</ol>}
          {rest.length > shown.length && <button type="button" onClick={() => setMore(true)} className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-[#c98a1c]/45 bg-white text-[13px] font-black text-[#6b4406] hover:bg-[#fff6dc]">{t('more')}<ChevronDown size={15} /></button>}
          {me && me.rank > (more ? LIMIT : FIRST) && !shown.includes(me) && <ol className="mt-3 border-t border-dashed border-black/20 pt-3">{row(me)}</ol>}
        </div>
      </GoldPanel>
      {live && <><WeekReward week={week} /><Rules /><PieceWays open={false} /></>}
    </>
  );
}

function Step({ label, off, onClick, children }: { label: string; off: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-label={label} disabled={off} onClick={onClick} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/60 hover:bg-white disabled:opacity-30">{children}</button>;
}

/** My own place, and how many pieces the next one takes. On a tie whoever got there first is ahead, so passing takes one more. */
function MyPlace({ rows, me, live, signedIn }: { rows: Row[]; me: Row | null; live: boolean; signedIn: boolean }) {
  const t = useTranslations('PieceRace');
  if (!me) return live ? <p className="mb-3 break-keep rounded-2xl bg-[#f6ecd2] px-4 py-3 text-center text-[12.5px] font-bold leading-5 text-[#5a3a06]">{t(signedIn ? 'notYet' : 'signIn')}</p> : null;
  const above = rows.find((r) => r.rank === me.rank - 1), edge = rows.find((r) => r.rank === LIMIT), second = rows.find((r) => r.rank === 2);
  const goal = !live ? null
    : me.rank === 1 ? (!second ? t('alone') : me.pieces > second.pieces ? t('leading', { n: me.pieces - second.pieces }) : t('leadingTie'))
    : above ? t('toNext', { n: above.pieces - me.pieces + 1, r: above.rank })
    : edge ? t('toList', { n: edge.pieces - me.pieces + 1 }) : null;
  const target = me.rank === 1 ? null : above ?? edge;
  return (
    <div data-testid="my-place" className="mb-3 rounded-2xl bg-[#2b1a04] px-4 py-3 text-white">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-bold text-white/75">{t('myRank')}<b className="ml-2 text-[21px] font-black leading-none text-[#ffd76a]">{t('rankN', { n: me.rank })}</b></p>
        <PieceCount n={me.pieces} size={13} className="text-[17px] [&>span]:text-white/50" />
      </div>
      {goal && <p className="mt-1.5 break-keep text-[13.5px] font-black">{goal}</p>}
      {live && target && <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#ffd76a]" style={{ width: `${Math.min(100, Math.round((me.pieces / (target.pieces + 1)) * 100))}%` }} /></span>}
    </div>
  );
}

/** What this week's top three keep for good; the podium wears them already. */
function WeekReward({ week }: { week: number }) {
  const t = useTranslations('PieceRace');
  const champ = useChampName();
  return (
    <div className="mt-3 rounded-[22px] border border-[#dcb45a]/60 bg-white p-4 sm:grid sm:grid-cols-[minmax(0,1fr)_320px] sm:items-center sm:gap-6 sm:p-5">
      <div>
        <h3 className="break-keep text-[16px] font-black tracking-[-0.02em]">{t('rewardTitle', { n: week })}</h3>
        <p className="mt-1 break-keep text-[12.5px] font-medium leading-5 text-black/65">{t('rewardDesc')}</p>
      </div>
      <ol className="mt-4 grid grid-cols-3 items-end sm:mt-0">
        {([2, 1, 3] as const).map((place) => (
          <li key={place} style={{ order: { 2: 0, 1: 1, 3: 2 }[place] }} className="flex flex-col items-center text-center">
            <Stone name={champ(week, place)} size={place === 1 ? 84 : 66} champion={{ week, place }} />
            <span className="mt-1.5 text-[12.5px] font-black">{t('rankN', { n: place })} · {champ(week, place)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Rules() {
  const t = useTranslations('PieceRace');
  const tr = useTranslations('Records');
  return (
    <details className="group mt-2 rounded-2xl border border-black/10 bg-white px-3.5 py-3 text-[#17201e]">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-black [&::-webkit-details-marker]:hidden"><ScrollText size={15} />{t('rules')}<ChevronDown size={15} className="ml-auto transition group-open:rotate-180" /></summary>
      <ul className="mt-2 list-disc space-y-1 break-keep pl-4 text-[12.5px] font-medium leading-5 text-black/70">{(['rule1', 'rule2', 'rule3', 'rule4'] as const).map((k) => <li key={k}>{t(k)}</li>)}</ul>
      <p className="mt-2 flex items-start gap-1.5 break-keep border-t border-black/10 pt-2 text-[12px] font-bold leading-[18px] text-[#4a2a99]"><SageToken size={16} className="mt-px" />{tr('pieceTokenNote')}</p>
    </details>
  );
}

function RankRow({ row, open, onToggle, live, cap }: { row: Row; open: boolean; onToggle: () => void; live: boolean; cap: number }) {
  const t = useTranslations('Records');
  return (
    <li className={`overflow-hidden rounded-2xl border ${row.is_me ? 'border-[#ff6b4a]/50 bg-[#fff0eb]' : 'border-black/10 bg-white'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left hover:bg-[#fff6dc]">
        <span className="flex w-8 shrink-0 flex-col items-center gap-0.5"><span className="font-mono text-sm font-black leading-none text-black/60">{row.rank}</span>{live && <RankChange row={row} />}</span>
        <Stone name={row.nickname} pieceRank={row.rank} size={32} />
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-extrabold"><span className="min-w-0 truncate">{row.nickname}</span><RegionTag name={row.nickname} light className="shrink-0" />{row.is_me && <span className="shrink-0 max-[379px]:sr-only rounded-full bg-[#ff6b4a] px-1.5 py-0.5 text-[9px] font-black text-white">{t('me')}</span>}</span>
        <PieceCount n={row.pieces} size={12} className="text-[15px]" />
        <ChevronDown size={15} className={`shrink-0 text-black/35 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-black/5 bg-[#f6efdf] p-2.5"><GameWins row={row} cap={cap} /><WeekSplit perWeek={row.per_week} label={t('pieceAllWeeks')} /></div>}
    </li>
  );
}
