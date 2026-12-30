"use client";

// 내 기록: how I am doing (hero), where I stand, what is next, then each game. The account and the icon are one fold at the end.
import { type ReactNode, Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, Crown, LogOut, Settings2, UserX } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { hellLabel } from '@/lib/hell';
import { CERT_GAMES, HARD_GAMES, clearLabel } from '@/lib/hardClear';
import { type GameRow, type MatchSummary, fetchMatchSummary, matchGame, ratePct, totals } from '@/lib/matchRecords';
import { PERK_POINTS, perkEventOn, usePerk } from '@/lib/perks';
import { type GameId, type Profile, type ResultRow, fetchMyRecords } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { useNow } from '@/lib/useNow';
import AuthButton from '../AuthButton';
import { displayName, useAuth } from '../AuthProvider';
import { useMyChallenges } from '../ChallengeRecords';
import { HpIconStone } from '../HallPerkIcons';
import { Piece } from '../Piece';
import { BlackPiece } from '../hell/BlackPiece';
import { PuzzlePiece } from '../PuzzlePiece';
import { Stone } from '../StoneAvatar';
import RecapStrip from '../yearRecap/RecapStrip';
import { GameMark, MoreButton, catalogOf } from './cards';
import { CARD, EmptyState, NOTE, PRIMARY, Section, Skeleton, SkeletonRows } from './kit';
import { useMatchText } from './matchText';
import type { Board } from './nav';
import RecordRead from './RecordRead';

const ProfilePanel = lazy(() => import('./ProfilePanel'));
type Cert = { id: string; game: GameId; clear_no: number };
type Race = { rank: number; nickname: string; pieces: number; is_me: boolean | null };
type Races = { piece: Race[]; puzzle: Race[]; black: Race[] };
const LIMIT = 50;
const points = (n: number) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });

export default function MineTab({ onBoard, profileOpen }: { onBoard: (board: Board) => void; profileOpen: number }) {
  const t = useTranslations('Records');
  const { user, ready } = useAuth();
  return (
    <div className="mt-5">
      <RecapStrip className="mb-4" />
      {!ready ? <Skeleton className="h-[260px] rounded-[24px]" /> : user ? <Mine key={user.id} onBoard={onBoard} profileOpen={profileOpen} /> : <EmptyState text={t('loginPrompt')} action={<AuthButton source="records" />} />}
    </div>
  );
}

function Mine({ onBoard, profileOpen }: { onBoard: (board: Board) => void; profileOpen: number }) {
  const t = useTranslations('Records');
  const tc = useTranslations('Common');
  const ta = useTranslations('Auth');
  const locale = useLocale();
  const { user, signOut, nickname } = useAuth();
  const [mine, setMine] = useState<{ profile: Profile | null; results: ResultRow[]; error: string | null } | null>(null);
  const [match, setMatch] = useState<{ data: MatchSummary | null; failed: boolean }>({ data: null, failed: false });
  const [certs, setCerts] = useState<{ hard: Cert[]; hell: Cert[] } | null>(null);
  const [races, setRaces] = useState<Races | null>(null);
  const loadMatches = useCallback(() => { fetchMatchSummary().then((data) => setMatch({ data, failed: false }), () => setMatch({ data: null, failed: true })); }, []);
  useEffect(loadMatches, [loadMatches]);
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    const list = <T,>(d: unknown) => (Array.isArray(d) ? (d as T[]) : []);
    fetchMyRecords().then((r) => { if (alive) setMine(r); });
    Promise.all([supabase.rpc('my_hard_clears'), supabase.rpc('my_hell_clears')]).then(([a, b]) => { if (alive) setCerts({ hard: list(a.data), hell: list(b.data) }); });
    // p_period is left to the server's own week, as on the home; 퍼즐피스 needs the number
    import('@/lib/pieceWallet').then(({ piecePeriodOf }) => Promise.all([
      supabase.rpc('competition_ranking', { p_limit: LIMIT }), supabase.rpc('puzzle_piece_ranking', { p_period: piecePeriodOf(), p_limit: LIMIT }), supabase.rpc('black_piece_ranking', { p_limit: LIMIT }),
    ])).then(([a, b, c]) => { if (alive) setRaces({ piece: list(a.data), puzzle: list(b.data), black: list(c.data) }); }, () => {});
    return () => { alive = false; };
  }, []);

  const name = nickname || mine?.profile?.nickname || displayName(user);
  const needsSetup = mine?.error && /relation|function|does not exist|schema cache/i.test(mine.error);
  const certCount = certs ? certs.hard.length + certs.hell.length : 0;
  return (
    <>
      {needsSetup && <p className="mb-4 rounded-[16px] bg-[#fff0eb] px-4 py-3 text-[13px] font-bold text-[#a8330f]">{t('setupNeeded')}</p>}
      <Hero name={name} match={match.data} failed={match.failed} onRetry={loadMatches} profile={mine?.profile ?? null} clears={certs ? certCount : null} />
      <Places races={races} onBoard={onBoard} />
      <Goals races={races} match={match.data} certs={certs?.hard ?? null} onBoard={onBoard} />
      {match.data && match.data.games.length > 0 && <Games games={match.data.games} />}
      <Challenges results={mine?.results ?? null} />

      <Section title={t('rxAccount')}>
        <div className="space-y-3">
          <Drawer title={tc('myCerts')} count={certCount || undefined}>
            {certCount ? (
              <div className="flex flex-wrap gap-2">
                {certs?.hard.map((c) => <Link key={c.id} href={`/cert/${c.id}`} prefetch={false} className="flex min-h-11 items-center gap-2 rounded-full bg-[#fbf5e6] px-4 text-[13px] font-extrabold ring-1 ring-[#d9b25f]/50 hover:bg-[#fff8e6]"><span className="font-black tabular-nums text-[#8a6114]">#{c.clear_no}</span>{clearLabel(c.game, locale)}</Link>)}
                {certs?.hell.map((c) => <Link key={c.id} href={`/cert/${c.id}`} prefetch={false} className="flex min-h-11 items-center gap-2 rounded-full bg-[#14090d] px-4 text-[13px] font-extrabold text-white ring-1 ring-[#ff3355]/60 hover:bg-black"><span className="font-black tabular-nums text-[#ff6b82]">#{c.clear_no}</span>{hellLabel(c.game, locale)}</Link>)}
              </div>
            ) : <p className={NOTE}>{tc('myCertsEmpty')}</p>}
          </Drawer>
          <Drawer key={profileOpen} title={<><Settings2 size={16} aria-hidden />{t('rxProfile')}</>} open={profileOpen > 0} id="records-profile">
            <Suspense fallback={<Skeleton className="h-64" />}><ProfilePanel profile={mine?.profile ?? null} name={name} /></Suspense>
          </Drawer>
          {/* 로그아웃 (owner 11/30: the phone had no way out) and 회원탈퇴 */}
          <div className="flex flex-wrap gap-1">
            <button type="button" onClick={() => { signOut(); }} className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-extrabold text-black/65 hover:text-black"><LogOut size={15} aria-hidden />{ta('signOut')}</button>
            <Link href="/account-deletion" className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold text-black/55 hover:text-black"><UserX size={15} aria-hidden />{locale === 'en' ? 'Delete account' : '회원탈퇴'}</Link>
          </div>
        </div>
      </Section>
    </>
  );
}

/** Like the kit's Fold, but its inside is made only when it opens. */
function Drawer({ title, count, open: start = false, id, children }: { title: ReactNode; count?: number; open?: boolean; id?: string; children: ReactNode }) {
  const [open, setOpen] = useState(start);
  return (
    <div id={id} className={`scroll-mt-24 ${CARD}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-[52px] w-full items-center gap-2 px-4 text-left text-[14px] font-black tracking-[-0.03em]">{title}{count !== undefined && <span className="tabular-nums text-black/55">{count}</span>}<ChevronDown size={17} aria-hidden className={`ml-auto shrink-0 text-black/45 transition ${open ? 'rotate-180' : ''}`} /></button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

const FORM = { win: 'bg-[#1f9d63] text-white', loss: 'bg-white/[.13] text-white/75', draw: 'bg-[#e8a33c] text-[#2a1a04]' } as const;

function Hero({ name, match, failed, onRetry, profile, clears }: { name: string; match: MatchSummary | null; failed: boolean; onRetry: () => void; profile: Profile | null; clears: number | null }) {
  const t = useTranslations('Records');
  const { resultName } = useMatchText();
  const sum = useMemo(() => totals(match?.games.flatMap((g) => g.kinds) ?? []), [match]);
  const n = sum.w + sum.l + sum.d;
  const sec = profile?.total_seconds ?? 0, h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  const stat = (label: string, value: ReactNode, testId?: string) => <div data-testid={testId} className="min-w-0"><p className="text-[11px] font-bold leading-4 text-white/65">{label}</p><p className="mt-0.5 truncate text-[15px] font-black leading-5 tracking-[-0.03em] tabular-nums">{value}</p></div>;
  return (
    <section aria-label={t('viewMine')} className="overflow-hidden rounded-[24px] bg-[radial-gradient(90%_120%_at_100%_0%,#2f4a45_0%,#1c2927_48%,#17201e_100%)] p-5 text-white lg:p-6">
      <div className="flex items-center gap-3">
        <Stone name={name} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[19px] font-black leading-6 tracking-[-0.05em]">{name}</p>
          {profile && <p className="text-[12px] font-bold leading-4 text-white/65">{t('joined', { date: new Date(profile.created_at).toLocaleDateString() })}</p>}
        </div>
      </div>
      <div className="mt-4 lg:flex lg:items-end lg:justify-between lg:gap-8">
        {failed ? <p className="flex min-h-[104px] flex-wrap items-center gap-3 text-[14px] font-bold text-white/80">{t('mtFailed')}<button type="button" onClick={onRetry} className="min-h-11 rounded-full bg-white px-4 text-[13px] font-black text-[#17201e]">{t('mtRetry')}</button></p>
          : match && !n ? <div className="min-h-[104px]"><p className="break-keep text-[14px] font-bold leading-[21px] text-white/80">{t('mtEmpty')}</p><Link href="/games" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[13.5px] font-black text-[#17201e]">{t('mtFindGame')}</Link></div>
            : <>
              <div className="flex items-end gap-3" data-testid="mt-total">
                <p className="text-[52px] font-black leading-[52px] tracking-[-0.06em] tabular-nums">{match ? ratePct(sum) : '–'}<span className="text-[26px]">%</span></p>
                <p className="pb-1 text-[13px] font-bold leading-[18px] text-white/75">{t('rxWinRate')}<br /><b className="font-black text-white">{match ? t(sum.d ? 'wldLine' : 'wlLine', sum) : ' '}</b></p>
              </div>
              <div className="mt-4 min-w-0 lg:mt-0 lg:w-[340px]" data-testid="mt-streak">
                <p className="flex items-baseline justify-between gap-2 text-[12px] font-bold leading-4 text-white/75"><span>{t('rxForm')}</span><b className="font-black text-white">{match?.streak ? t(`mtStreak_${match.streak.result}`, { n: match.streak.n }) : ''}</b></p>
                <ol className="mt-1.5 grid grid-cols-10 gap-1" aria-label={t('mtFormHint')}>
                  {Array.from({ length: 10 }, (_, i) => { const r = match?.form[i]; return <li key={i} className={`flex h-8 items-center justify-center rounded-[9px] text-[12px] font-black ${r ? FORM[r] : 'bg-white/[.06]'}`}>{r ? resultName(null, r) : ''}</li>; })}
                </ol>
              </div>
            </>}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/10 pt-3.5">
        {stat(t('rxGames'), match ? t('rxGamesN', { n }) : '–')}
        {stat(t('rxBest'), match ? t('rxStreak', { n: match.best }) : '–')}
        {stat(t('rxClears'), clears ?? '–')}
        {stat(t('rxTime'), profile ? h ? t('rxHours', { h }) : t('minutes', { m }) : '–')}
      </div>
    </section>
  );
}

/** Where I stand on the four rankings; each opens its board. */
function Places({ races, onBoard }: { races: Races | null; onBoard: (board: Board) => void }) {
  const t = useTranslations('Records');
  const perk = usePerk();
  const mine = (rows?: Race[]) => rows?.find((r) => r.is_me);
  const tile = (id: Board, label: string, icon: ReactNode, rank: number | null | undefined, value: string | null, loading: boolean) => (
    <button key={id} type="button" data-testid={`place-${id}`} onClick={() => onBoard(id)} className={`min-w-0 p-3.5 text-left transition hover:bg-[#fffdf8] active:scale-[.98] ${CARD}`}>
      <span className="flex items-center gap-1.5 text-[12.5px] font-extrabold leading-4 text-black/65">{icon}<span className="truncate">{label}</span><ChevronRight size={14} aria-hidden className="ml-auto shrink-0 text-black/40" /></span>
      <span className="mt-2 flex items-baseline gap-1.5"><b className="text-[24px] font-black leading-7 tracking-[-0.05em] tabular-nums">{loading ? '…' : rank ? t('rxRank', { n: rank }) : '–'}</b><span className="truncate text-[12px] font-bold tabular-nums text-black/60">{loading ? '' : value ?? t('rxNotYet')}</span></span>
    </button>
  );
  const race = (id: Board, label: string, icon: ReactNode, rows?: Race[]) => { const me = mine(rows); return tile(id, label, icon, me?.rank, me ? t('rxEarned', { n: me.pieces }) : null, !races); };
  return (
    <Section title={t('rxPlaces')} note={t('rxPlacesNote')}>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        {tile('total', t('rxTotal'), <Crown size={15} className="text-[#d99a26]" aria-hidden />, perk?.rank, perk && perk.score > 0 ? t('chScore', { n: points(perk.score) }) : null, false)}
        {race('competition', t('rxPiece'), <Piece size={13} />, races?.piece)}
        {race('puzzle-piece', t('rxPuzzle'), <PuzzlePiece size={14} />, races?.puzzle)}
        {race('black-piece', t('rxBlack'), <BlackPiece size={13} glow={false} />, races?.black)}
      </div>
    </Section>
  );
}

/** What is within reach: the closest next place, the next perk and the next icon. */
function Goals({ races, match, certs, onBoard }: { races: Races | null; match: MatchSummary | null; certs: Cert[] | null; onBoard: (board: Board) => void }) {
  const t = useTranslations('Records');
  const tp = useTranslations('Perks');
  const { gameName } = useMatchText();
  const perk = usePerk(), eventOn = perkEventOn(useNow());
  if (!races || !match || !certs) return <Section title={t('rxGoals')}><SkeletonRows n={3} className="h-[68px]" /></Section>;

  const steps = ([['competition', races.piece, t('rxPieceName'), <Piece key="p" size={24} />], ['puzzle-piece', races.puzzle, t('rxPuzzleName'), <PuzzlePiece key="z" size={26} />], ['black-piece', races.black, t('rxBlackName'), <BlackPiece key="b" size={26} glow={false} />]] as const).flatMap(([board, rows, unit, icon]) => {
    const me = rows.find((r) => r.is_me);
    const above = me && me.rank > 1 ? rows.find((r) => r.rank === Math.min(me.rank - 1, LIMIT)) : undefined;
    return me && above ? [{ board, unit, icon, rank: above.rank, n: Math.max(1, above.pieces - me.pieces + 1) }] : [];
  }).sort((a, b) => a.n - b.n);
  const next = steps[0];
  const target = PERK_POINTS.find((p) => (perk?.score ?? 0) < p && (perk?.tier ?? 0) < (p === 1000 ? 2 : 1) && (p !== 1000 || eventOn));
  const cleared = new Set(certs.map((c) => c.game));
  const icon = [...match.games].sort((a, b) => b.n - a.n).find((g) => HARD_GAMES.includes(g.game) && !cleared.has(g.game) && !g.kinds.some((k) => k.kind === 'ai' && k.level !== 'easy' && k.level !== 'normal' && k.w > 0));
  const box = `flex min-h-[68px] w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-[#fffdf8] active:scale-[.99] ${CARD}`;
  const body = (mark: ReactNode, title: string, sub: string, bar?: number) => <>
    <span className="flex w-10 shrink-0 justify-center">{mark}</span>
    <span className="min-w-0 flex-1 break-keep">
      <span className="block text-[14.5px] font-black leading-[19px] tracking-[-0.03em]">{title}</span>
      {bar !== undefined && <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-black/10"><i className="block h-full rounded-full bg-[#d99a26]" style={{ width: `${Math.max(2, Math.min(100, bar * 100))}%` }} /></span>}
      <span className="mt-1 block text-[12px] font-bold leading-4 text-black/60">{sub}</span>
    </span>
    <ChevronRight size={17} aria-hidden className="shrink-0 text-black/40" />
  </>;
  return (
    <Section title={t('rxGoals')}>
      <div className="grid gap-2.5 lg:grid-cols-3 lg:gap-3">
        {next ? <button type="button" onClick={() => onBoard(next.board)} className={box}>{body(next.icon, t('rxGoalRank', { unit: next.unit, n: next.n, r: next.rank }), t('rxGoalRankSub'))}</button>
          : <Link href="/games" className={box}>{body(<PuzzlePiece size={26} />, t('rxGoalFirst'), t('rxGoalFirstSub'))}</Link>}
        {target && <button type="button" onClick={() => onBoard('total')} className={box}>{body(<HpIconStone id={`goal${target}`} name="" size={38} tier={target} />, t('rxGoalPerk', { n: points(target - (perk?.score ?? 0)), gift: tp(`gift${target}`) }), target === 1000 ? tp('eventTag') : t('rxGoalPerkSub', { s: points(perk?.score ?? 0), p: target.toLocaleString('en-US') }), (perk?.score ?? 0) / target)}</button>}
        {icon && <Link href={CERT_GAMES[icon.game].href} prefetch={false} className={box}>{body(<GameMark game={icon.game} />, t('rxGoalIcon', { game: gameName(icon.game) }), t('rxGoalIconSub'))}</Link>}
      </div>
    </Section>
  );
}

const FIRST_GAMES = 5;
function Games({ games }: { games: GameRow[] }) {
  const t = useTranslations('Records');
  const { gameName } = useMatchText();
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => [...games].sort((a, b) => b.n - a.n), [games]);
  // the game I lose most, of those I have played enough: its guide or a read about it
  const hard = useMemo(() => games.filter((g) => g.n >= 5 && ratePct(totals(g.kinds)) < 50).sort((a, b) => ratePct(totals(a.kinds)) - ratePct(totals(b.kinds)) || b.n - a.n), [games]);
  const paths = hard.map((g) => catalogOf(g.game)?.href ?? '');
  const shown = all ? sorted : sorted.slice(0, FIRST_GAMES);
  return (
    <Section title={t('mtByGame')}>
      <ul className={`divide-y divide-black/[.06] overflow-hidden ${CARD}`}>{shown.map((g) => <GameLine key={g.game} row={g} />)}</ul>
      {shown.length < sorted.length && <MoreButton onClick={() => setAll(true)}>{t('rxMoreGames', { n: sorted.length - shown.length })}</MoreButton>}
      <RecordRead paths={paths} moment="records" lead={(p) => { const g = hard.find((x) => catalogOf(x.game)?.href === p); return g ? gameName(g.game) : ''; }} />
    </Section>
  );
}

const KINDS = ['ai', 'open', 'friend'], LEVELS = ['easy', 'normal', 'hard', 'hell', 'top'];
function GameLine({ row }: { row: GameRow }) {
  const t = useTranslations('Records');
  const { gameName, kindName, line } = useMatchText();
  const [open, setOpen] = useState(false);
  const sum = totals(row.kinds), rate = ratePct(sum), n = sum.w + sum.l + sum.d || 1, info = matchGame(row.game);
  const kinds = [...row.kinds].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || LEVELS.indexOf(a.level ?? '') - LEVELS.indexOf(b.level ?? ''));
  return (
    <li data-testid={`mt-game-${row.game}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-[72px] w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-black/[.02]">
        <GameMark game={row.game} className="w-11" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2"><b className="min-w-0 truncate text-[15px] font-black leading-5 tracking-[-0.03em]">{gameName(row.game)}</b><b className="ml-auto shrink-0 text-[15px] font-black tabular-nums">{rate}%</b></span>
          <span aria-hidden className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-black/10"><i className="bg-[#1f9d63]" style={{ width: `${(sum.w / n) * 100}%` }} /><i className="bg-[#e8a33c]" style={{ width: `${(sum.d / n) * 100}%` }} /></span>
          <span className="mt-1.5 flex justify-between gap-2 text-[12px] font-bold leading-4 text-black/60"><span className="truncate">{line(row.game, sum)}</span><span className="shrink-0">{row.streak && row.streak.n > 1 ? t(`mtStreak_${row.streak.result}`, { n: row.streak.n }) : t('mtGames', { n: row.n })}</span></span>
        </span>
        <ChevronDown size={17} aria-hidden className={`shrink-0 text-black/45 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-3.5 pb-4">
        <dl className="rounded-[16px] bg-black/[.035] px-3.5 py-1.5">
          {kinds.map((k) => <div key={`${k.kind}-${k.level}`} className="flex min-h-8 items-center justify-between gap-2 text-[12.5px] font-bold"><dt className="min-w-0 truncate text-black/65">{kindName(k.kind, k.level)}</dt><dd className="shrink-0 tabular-nums">{line(row.game, k)}<span className="ml-2 inline-block w-9 text-right font-black">{ratePct(k)}%</span></dd></div>)}
          <div className="flex min-h-8 items-center justify-between gap-2 text-[12.5px] font-bold"><dt className="text-black/65">{t('rxBest')}</dt><dd className="font-black tabular-nums">{t('rxStreak', { n: row.best })}</dd></div>
        </dl>
        {info && <Link href={info.href} prefetch={false} className={`mt-3 w-full ${PRIMARY}`}>{t('rxPlay')}</Link>}
      </div>}
    </li>
  );
}

const FIRST_CHALLENGES = 6;
function Challenges({ results }: { results: ResultRow[] | null }) {
  const t = useTranslations('Records');
  const rows = useMyChallenges(results ?? []);
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, FIRST_CHALLENGES);
  return (
    <Section title={t('chMineTitle')} note={rows.length ? undefined : results && t('rxNoChallenge')}>
      {!results ? <SkeletonRows n={3} className="h-16" /> : rows.length ? (
        <ul className={`grid overflow-hidden lg:grid-cols-2 ${CARD}`}>
          {shown.map((c) => (
            <li key={c.title} className="-mb-px border-b border-black/[.06]">
              <Link href={CERT_GAMES[c.game].href} prefetch={false} className="flex min-h-16 items-center gap-3 px-3.5 py-2.5 transition hover:bg-black/[.02]">
                <GameMark game={c.game} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-black leading-5 tracking-[-0.03em]">{c.title}</span><span className="block truncate text-[12.5px] font-bold leading-[17px] tabular-nums text-black/65">{c.line}</span></span>
                <ChevronRight size={16} aria-hidden className="shrink-0 text-black/40" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <Link href="/games" className={PRIMARY}>{t('mtFindGame')}</Link>}
      {rows.length > shown.length && <MoreButton onClick={() => setAll(true)}>{t('rxMoreGames', { n: rows.length - shown.length })}</MoreButton>}
    </Section>
  );
}
