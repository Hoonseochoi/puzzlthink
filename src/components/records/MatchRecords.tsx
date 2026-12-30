"use client";

// 내 대전 기록 (기록실): how the signed-in player does in each game, against whom, and their recent games with 복기.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, Flame, Gamepad2, History, Percent, Swords, Trophy } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import { BEST_RATE_MIN, type GameRow, type KindRow, type MatchKind, type MatchRow, type MatchSummary, MATCH_PAGE, fetchMatchSummary, fetchMatches, matchGame, ratePct, totals } from '@/lib/matchRecords';
import type { GameId } from '@/lib/stats';
import { useMatchText } from './matchText';

const CARD = 'rounded-[24px] border border-black/10 bg-[#f9f7f1]';
const TILE = 'min-w-0 rounded-[24px] border border-black/10 bg-white p-4';
const TILE_LABEL = 'flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-black/40';
const SELECT = 'min-w-0 flex-1 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-bold text-black/70 outline-none focus:border-[#17201e]/50 sm:flex-none';
const MORE = 'mx-auto mt-4 flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-black text-black/70 hover:bg-black/[0.04] disabled:opacity-50';
const RESULT_TONE = { win: 'bg-[#1f9d63] text-white', loss: 'bg-[#e5e0d4] text-black/55', draw: 'bg-[#e8a33c] text-white' } as const;
const KINDS: MatchKind[] = ['ai', 'open', 'friend'];
const LEVELS = ['easy', 'normal', 'hard', 'hell', 'top'];
/** Cards shown before 모든 게임 보기. */
const FIRST_CARDS = 6;
/** Survival and place games: a "win rate" there is not comparable with a two-player game's. */
const NO_BEST = new Set<GameId>(['heavy13', 'russian_roulette']);

/** part: 'mine' = totals and each game's record (내 기록), 'replay' = recent games with their 복기 button (복기). */
export default function MatchRecords({ part }: { part: 'mine' | 'replay' }) {
  const t = useTranslations('Records');
  const { user, ready } = useAuth();
  return (
    <section className={part === 'mine' ? 'mt-10' : 'mt-6'}>
      <h2 className="flex items-center gap-2 text-xl font-black">{part === 'mine' ? <Swords size={20} className="text-[#ff6b4a]" /> : <History size={20} className="text-[#4b7bff]" />}{t(part === 'mine' ? 'mtTitle' : 'mtRecent')}</h2>
      <p className="mt-1 break-keep text-xs text-black/50">{t(part === 'mine' ? 'mtDesc' : 'mtReplayNote')}</p>
      {!ready ? <div className={`mt-4 h-40 animate-pulse ${CARD}`} /> : user ? <Mine key={user.id} part={part} /> : (
        <div className={`mt-4 flex flex-col items-start gap-3 p-6 ${CARD}`}>
          <p className="break-keep text-sm text-black/60">{t('mtSignIn')}</p>
          <AuthButton source="records" />
        </div>
      )}
    </section>
  );
}

function Mine({ part }: { part: 'mine' | 'replay' }) {
  const t = useTranslations('Records');
  const [state, setState] = useState<{ data: MatchSummary | null; failed: boolean }>({ data: null, failed: false });
  const load = useCallback(() => { fetchMatchSummary().then((data) => setState({ data, failed: false }), () => setState({ data: null, failed: true })); }, []);
  useEffect(load, [load]);

  if (state.failed) return (
    <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 p-5 ${CARD}`}>
      <p className="text-sm text-black/60">{t('mtFailed')}</p>
      <button type="button" onClick={load} className="rounded-full bg-[#17201e] px-4 py-2 text-xs font-black text-white">{t('mtRetry')}</button>
    </div>
  );
  if (!state.data) return <div className={`mt-4 h-40 animate-pulse ${CARD}`} />;
  if (!state.data.games.length) return (
    <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 p-6 ${CARD}`}>
      <p className="break-keep text-sm text-black/60">{t('mtEmpty')}</p>
      <Link href="/games" className="rounded-full bg-[#17201e] px-4 py-2 text-xs font-black text-white">{t('mtFindGame')}</Link>
    </div>
  );
  return part === 'mine' ? <><Overview data={state.data} /><Games games={state.data.games} /></> : <Recent games={state.data.games} />;
}

function Overview({ data }: { data: MatchSummary }) {
  const t = useTranslations('Records');
  const { gameName, resultName } = useMatchText();
  const sum = useMemo(() => totals(data.games.flatMap((g) => g.kinds)), [data]);
  const most = data.games.reduce((a, g) => (g.n > a.n ? g : a));
  const best = data.games.filter((g) => g.n >= BEST_RATE_MIN && !NO_BEST.has(g.game)).map((g) => ({ g, r: ratePct(totals(g.kinds)) })).sort((a, b) => b.r - a.r || b.g.n - a.g.n)[0];
  return (
    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="min-w-0 rounded-[24px] bg-[#17201e] p-4 text-white" data-testid="mt-total">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/50"><Swords size={12} />{t('mtTotal')}</p>
        <p className="mt-1 text-2xl font-black">{t('mtGames', { n: sum.w + sum.l + sum.d })}</p>
        <p className="mt-0.5 text-[11px] font-bold text-white/60">{t('wldLine', sum)} · {ratePct(sum)}%</p>
      </div>
      <div className={TILE} data-testid="mt-streak">
        <p className={TILE_LABEL}><Flame size={12} />{t('mtForm')}</p>
        <p className="mt-1 text-2xl font-black">{data.streak ? t(`mtStreak_${data.streak.result}`, { n: data.streak.n }) : '—'}</p>
        <p className="mt-0.5 text-[11px] text-black/45">{t('mtBestStreak', { n: data.best })}</p>
        <ol className="mt-2 flex gap-1" aria-label={t('mtFormHint')} title={t('mtFormHint')}>
          {data.form.map((r, i) => <li key={i} className={`h-2 flex-1 rounded-full ${r === 'win' ? 'bg-[#1f9d63]' : r === 'draw' ? 'bg-[#e8a33c]' : 'bg-black/15'}`}><span className="sr-only">{resultName(null, r)}</span></li>)}
        </ol>
      </div>
      <div className={TILE} data-testid="mt-most">
        <p className={TILE_LABEL}><Gamepad2 size={12} />{t('mtMost')}</p>
        <p className="mt-1 break-keep text-lg font-black leading-7">{gameName(most.game)}</p>
        <p className="mt-0.5 text-[11px] text-black/45">{t('mtGames', { n: most.n })}</p>
      </div>
      <div className={TILE} data-testid="mt-best">
        <p className={TILE_LABEL}><Percent size={12} />{t('mtBestRate')}</p>
        <p className="mt-1 break-keep text-lg font-black leading-7">{best ? gameName(best.g.game) : '—'}</p>
        <p className="mt-0.5 break-keep text-[11px] text-black/45">{best ? `${best.r}% · ${t('mtGames', { n: best.g.n })}` : t('mtBestNeeds', { n: BEST_RATE_MIN })}</p>
      </div>
    </div>
  );
}

function Games({ games }: { games: GameRow[] }) {
  const t = useTranslations('Records');
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => [...games].sort((a, b) => b.n - a.n), [games]);
  return (
    <>
      <h3 className="mt-8 flex items-center gap-1.5 text-base font-black"><Trophy size={16} className="text-[#e8a33c]" />{t('mtByGame')}</h3>
      <div className="mt-3 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(all ? sorted : sorted.slice(0, FIRST_CARDS)).map((g) => <GameCard key={g.game} row={g} />)}
      </div>
      {!all && sorted.length > FIRST_CARDS && <button type="button" onClick={() => setAll(true)} className={MORE}><ChevronDown size={14} />{t('mtAllGames', { n: sorted.length })}</button>}
    </>
  );
}

function GameCard({ row }: { row: GameRow }) {
  const t = useTranslations('Records');
  const { gameName, kindName, line } = useMatchText();
  const sum = totals(row.kinds), info = matchGame(row.game);
  const kinds = [...row.kinds].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || LEVELS.indexOf(a.level ?? '') - LEVELS.indexOf(b.level ?? ''));
  const title = <><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: info?.color ?? '#999' }} />{gameName(row.game)}</>;
  return (
    <div className={`p-4 ${CARD}`} data-testid={`mt-game-${row.game}`}>
      <div className="flex items-center justify-between gap-2">
        {info ? <Link href={info.href} className="flex min-w-0 items-center gap-2 text-sm font-black hover:underline">{title}</Link> : <span className="flex items-center gap-2 text-sm font-black">{title}</span>}
        <span className="shrink-0 text-[11px] font-bold text-black/45">{t('mtGames', { n: row.n })}</span>
      </div>
      <p className="mt-2 text-lg font-black">{line(row.game, sum)}</p>
      <Bar row={sum} />
      <p className="mt-1.5 text-[11px] font-bold text-black/50">{t('winRate', { r: `${ratePct(sum)}%` })}{row.streak && ` · ${t(`mtStreak_${row.streak.result}`, { n: row.streak.n })}`} · {t('mtBestStreak', { n: row.best })}</p>
      <ul className="mt-3 space-y-1 border-t border-black/[0.07] pt-2.5">
        {kinds.map((k: KindRow) => (
          <li key={`${k.kind}-${k.level}`} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="min-w-0 truncate font-bold text-black/60">{kindName(k.kind, k.level)}</span>
            <span className="shrink-0 font-bold text-black/75">{line(row.game, k)} <span className="ml-1 inline-block w-9 text-right font-mono text-black/45">{ratePct(k)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bar({ row }: { row: { w: number; l: number; d: number } }) {
  const n = row.w + row.l + row.d || 1;
  return (
    <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-black/10" aria-hidden>
      <span className="bg-[#1f9d63]" style={{ width: `${(row.w / n) * 100}%` }} /><span className="bg-[#e8a33c]" style={{ width: `${(row.d / n) * 100}%` }} />
    </div>
  );
}

function Recent({ games }: { games: GameRow[] }) {
  const t = useTranslations('Records');
  const { gameName, kindName } = useMatchText();
  const [game, setGame] = useState<GameId | null>(null);
  const [kind, setKind] = useState<MatchKind | null>(null);
  const [list, setList] = useState<{ key: string; rows: MatchRow[]; more: boolean; failed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = `${game}|${kind}`;

  useEffect(() => {
    let live = true;
    fetchMatches({ game, kind }).then((rows) => { if (live) setList({ key: `${game}|${kind}`, rows, more: rows.length === MATCH_PAGE, failed: false }); },
      () => { if (live) setList({ key: `${game}|${kind}`, rows: [], more: false, failed: true }); });
    return () => { live = false; };
  }, [game, kind]);

  const shown = list?.key === key ? list : null;
  const more = () => {
    if (!shown || busy) return;
    setBusy(true);
    fetchMatches({ game, kind }, shown.rows.at(-1)).then((rows) => setList((now) => (now?.key === key ? { ...now, rows: [...now.rows, ...rows], more: rows.length === MATCH_PAGE } : now)), () => {}).finally(() => setBusy(false));
  };
  const options = useMemo(() => games.map((g) => ({ id: g.game, name: gameName(g.game) })).sort((a, b) => a.name.localeCompare(b.name)), [games, gameName]);

  return (
    <>
      <div className="mt-4 flex gap-2">
        <select value={game ?? ''} onChange={(e) => setGame((e.target.value || null) as GameId | null)} aria-label={t('mtFilterGame')} className={SELECT}>
          <option value="">{t('mtFilterAllGames')}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select value={kind ?? ''} onChange={(e) => setKind((e.target.value || null) as MatchKind | null)} aria-label={t('mtFilterKind')} className={SELECT}>
          <option value="">{t('mtFilterAllKinds')}</option>
          {KINDS.map((k) => <option key={k} value={k}>{kindName(k, null)}</option>)}
        </select>
      </div>
      <div className={`mt-3 overflow-hidden ${CARD}`}>
        {!shown ? <div className="h-32 animate-pulse" />
          : !shown.rows.length ? <p className="p-5 text-sm text-black/50">{t(shown.failed ? 'mtFailed' : 'mtNone')}</p>
          : <ul className="divide-y divide-black/[0.07]" data-testid="mt-list">{shown.rows.map((r) => <MatchLine key={r.id} row={r} />)}</ul>}
      </div>
      {shown?.more && <button type="button" onClick={more} disabled={busy} className={MORE}><ChevronDown size={14} />{t('mtMore')}</button>}
    </>
  );
}

function MatchLine({ row }: { row: MatchRow }) {
  const t = useTranslations('Records');
  const locale = useLocale();
  const { gameName, kindName, resultName, detailLine } = useMatchText();
  const at = new Date(row.at);
  const detail = detailLine(row.detail);
  return (
    <li className="flex items-center gap-3 px-3.5 py-3 sm:px-4">
      <span className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-xl text-[11px] font-black ${RESULT_TONE[row.result]}`}>{resultName(row.game, row.result)}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black">{gameName(row.game)}</p>
        <p className="truncate text-[11px] text-black/50">{kindName(row.kind, typeof row.detail.difficulty === 'string' ? row.detail.difficulty : typeof row.detail.level === 'string' ? row.detail.level : null)}{detail && ` · ${detail}`}</p>
        <p className="text-[10px] text-black/40"><time dateTime={row.at}>{at.toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></p>
      </div>
      {row.replay && <Link href={`/replay?id=${row.id}`} prefetch={false} className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#17201e] px-3.5 py-2 text-xs font-black text-white hover:bg-black"><History size={13} />{t('mtReplay')}</Link>}
    </li>
  );
}
