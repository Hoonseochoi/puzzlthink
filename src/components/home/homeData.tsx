"use client";

/** What the home pages share: the event cards, the races, the live feed and the podium pieces (HomeApp, HomeWeb and the
 *  rebuilt HomeToday read them from here). */
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Crown, Flame, Lightbulb, Play, Puzzle, Skull, Swords, Trophy, Zap, Search, TowerControl } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type CatalogGame, type GameId } from '@/lib/gameCatalog';
import { usePlayApp } from '@/components/playApp/usePlayApp';
import { CERT_GAMES } from '@/lib/hardClear';
import { getSupabase } from '@/lib/supabase';
import type { GameId as StatsGameId } from '@/lib/stats';
import { kstMonthDay, piecePeriodBounds, piecePeriodOf } from '@/lib/pieceWallet';
import { hellWeekEnds, hellWeekOf, isHellNow } from '@/lib/hell';
import { useNow } from '@/lib/useNow';
import DeadlineLeft from '../DeadlineLeft';
import { GAME_LABEL } from '../HallCelebration';
import { type GamePodium } from '../HallPodium';
import RankBlock from '../merge2048/RankBlock';
import StoneAvatar, { Stone } from '../StoneAvatar';
import { TOWER_SKIN, TowerSide } from '../puzzleTower/TowerBanner';
import { towerRanking } from '@/lib/puzzleTower/api';
import TowerArt from '../puzzleTower/TowerArt';
import { clock as propClock } from '@/lib/propositionGoClient';
import { chipStyle, useSkinWeeks } from '../BannerSkin';
import { NEW, PUZZLE } from '@/lib/gameGroups';
import { bannerSkin } from '@/lib/bannerSkins';
import { GALAXY_CARD } from '@/lib/galaxyTheme';
import type { SeasonId } from '@/lib/season';

export { NEW };
/** 오늘의 추천 on the phone home: set by the site owner. */
/** The home card of a puzzle dressed for the season (useSeasonCards) instead of the game's tint: candy-cane stripes, then deep space. */
export const SEASON_CARD: Record<SeasonId, CSSProperties> = { galaxy: GALAXY_CARD, christmas: { background: 'repeating-linear-gradient(135deg, #e23b4e 0 9px, #fff7f2 9px 18px)', boxShadow: 'inset 0 0 0 1px rgba(226,59,78,.45)' } };
export const TODAY_PICK: GameId = 'slitherlink'; // 슬리더링크 지역대항전 (owner 12/01: takes 히든 워드: 라이어's place; the liar keeps its other entries); was 'hiddenWordLiar'
export const CATS = ['all', 'new', 'original', 'versus', 'puzzle', 'hell'] as const;
export type Cat = (typeof CATS)[number];
/** Kept off the home game grid (owner 11/29): 퍼즐 크라임 episodes are reached through the ORIGINAL tab and the 퍼즐 크라임 strip. */
const HOME_HIDDEN: GameId[] = ['missingStudy'];
/** The NEW games in NEW's order (newest first), out of the games this home shows. */
export const newestGames = (games: readonly CatalogGame[]) => NEW.map((id) => games.find((g) => g.id === id)).filter((g): g is CatalogGame => !!g && !HOME_HIDDEN.includes(g.id));
export const inCat = (g: CatalogGame, cat: Cat) => !HOME_HIDDEN.includes(g.id) && (
  cat === 'all' || (cat === 'new' && NEW.includes(g.id)) || (cat === 'original' && !!g.original) || (cat === 'puzzle' && PUZZLE.includes(g.id)) || (cat === 'versus' && !PUZZLE.includes(g.id)) || (cat === 'hell' && isHellNow(g.id)));

const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const tint = (hex: string, a: number) => `rgba(${rgb(hex).join(', ')}, ${a})`;
/** Mix a colour toward another (0 = itself, 1 = the other). */
export const shade = (hex: string, t: number, to: string) => { const a = rgb(hex), b = rgb(to); return `rgb(${a.map((v, i) => Math.round(v * (1 - t) + b[i] * t)).join(', ')})`; };

const RECENT_KEY = 'puzzlthink:home-recent';
const readRecent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
export const pushRecent = (href: string) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([href, ...readRecent().filter((h) => h !== href)].slice(0, 8))); } catch { /* private mode */ } };

export type Me = { ranks: Map<string, number>; recent: string[] };
const NO_ME: Me = { ranks: new Map(), recent: [] };

/** The signed-in player's game ranks and the games played last. */
export function useMe(userId: string | null): Me {
  const [me, setMe] = useState<Me>(NO_ME);
  useEffect(() => {
    const supabase = getSupabase();
    let alive = true;
    if (!supabase || !userId) { Promise.resolve().then(() => { if (alive) setMe({ ...NO_ME, recent: readRecent() }); }); return () => { alive = false; }; }
    Promise.all([
      supabase.rpc('my_game_ranks'),
      supabase.from('game_results').select('game, played_at').order('played_at', { ascending: false }).limit(60),
    ]).then(([ranks, results]) => {
      if (!alive) return;
      const rankMap = new Map<string, number>();
      for (const r of (ranks.data as { game: string; rank: number }[] | null) ?? []) {
        const href = CERT_GAMES[r.game as StatsGameId]?.href;
        if (href && r.rank > 0) rankMap.set(href, r.rank);
      }
      const played = ((results.data as { game: string }[] | null) ?? []).map((r) => CERT_GAMES[r.game as StatsGameId]?.href).filter((h): h is NonNullable<typeof h> => !!h);
      setMe({ ranks: rankMap, recent: [...new Set([...played, ...readRecent()])] });
    }).catch(() => {});
    return () => { alive = false; };
  }, [userId]);
  return me;
}

export type RaceRow = { rank: number; nickname: string; pieces: number; is_me: boolean };
export type Races = { piece: RaceRow[]; black: RaceRow[]; open: RaceRow[] };
/** This week's 피스 and 블랙피스 boards and the 오픈 대전 total-wins board: the top three, plus my own row when signed in. */
export function useRaces(userId: string | null): Races {
  const [races, setRaces] = useState<Races>({ piece: [], black: [], open: [] });
  // Reload when either race moves on to a new week (the boards then start empty), and once more 6 minutes later,
  // after the 5-minute icon-tick has frozen the finished week.
  const now = useNow() || undefined;
  const weekKey = `${piecePeriodOf(now)}-${hellWeekOf(now)}`;
  const [settled, setSettled] = useState(weekKey);
  useEffect(() => {
    if (settled === weekKey) return;
    const timer = window.setTimeout(() => setSettled(weekKey), 6 * 60_000);
    return () => window.clearTimeout(timer);
  }, [settled, weekKey]);
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    const rows = (d: unknown) => (Array.isArray(d) ? (d as RaceRow[]).map((r) => ({ rank: r.rank, nickname: r.nickname, pieces: Number(r.pieces), is_me: !!r.is_me })) : []);
    Promise.all([supabase.rpc('competition_ranking', { p_limit: 3 }), supabase.rpc('black_piece_ranking', { p_limit: 3 }), supabase.rpc('open_total_ranking', { p_limit: 3 })])
      .then(([piece, black, open]) => {
        if (!alive) return;
        const wins = Array.isArray(open.data) ? (open.data as { rank: number; nickname: string; wins: number; is_me: boolean }[]).map((r) => ({ rank: r.rank, nickname: r.nickname, pieces: r.wins, is_me: !!r.is_me })) : [];
        setRaces({ piece: rows(piece.data), black: rows(black.data), open: wins });
      }).catch(() => {});
    return () => { alive = false; };
  }, [userId, weekKey, settled]);
  return races;
}

/** A race's top three on its banner: 2nd · 1st · 3rd, each wearing the icon that place wins. */
export function RacePodium({ rows, icon, accent, count = (n) => `×${n}` }: { rows: RaceRow[]; icon: (place: 1 | 2 | 3) => string; accent: string; count?: (n: number) => string }) {
  const top = new Map(rows.filter((r) => r.rank <= 3).map((r) => [r.rank, r]));
  return (
    <span className="relative flex shrink-0 items-end gap-1">
      {([2, 1, 3] as const).map((place) => {
        const r = top.get(place);
        return (
          <span key={place} className={`flex w-[52px] flex-col items-center ${place === 1 ? '' : 'pb-0.5'} ${r ? '' : 'opacity-40'}`}>
            <Stone name={r?.nickname ?? String(place)} size={place === 1 ? 44 : 34} icon={icon(place)} />
            <span className="mt-1 w-full truncate text-center text-[9.5px] font-black leading-tight text-white/90">{r?.nickname ?? '—'}</span>
            <span className="flex items-center gap-0.5 text-[9px] font-black leading-tight" style={{ color: accent }}><span className="flex h-[11px] w-[11px] items-center justify-center rounded-full text-[7.5px] text-black/70" style={{ background: MEDAL[place - 1] }}>{place}</span>{r ? count(r.pieces) : ''}</span>
          </span>
        );
      })}
    </span>
  );
}

export type FeedKind = 'crown' | 'hall' | 'hell' | 'hard' | 'open' | 'slither';
export type FeedItem = { key: string; kind: FeedKind; name: string; text: string; at: number; href: string };
export const FEED_STYLE: Record<FeedKind, { chip: string; icon: ReactNode }> = {
  crown: { chip: 'bg-[#f2c53d] text-[#3b2604]', icon: <Crown size={10} className="fill-[#3b2604]" /> },
  hall: { chip: 'bg-[#ffd36e] text-[#3b2604]', icon: <Trophy size={10} /> },
  hell: { chip: 'bg-[#ff3355] text-white', icon: <Skull size={10} /> },
  hard: { chip: 'bg-[#3fd67a] text-[#06231a]', icon: <Flame size={10} className="fill-[#06231a]" /> },
  open: { chip: 'bg-[#8f9bff] text-[#0e1020]', icon: <Swords size={10} /> },
  slither: { chip: 'bg-[#b48cff] text-[#1c0b3a]', icon: <Zap size={10} className="fill-[#1c0b3a]" /> },
};
const FEED_PER_KIND = 3;

/** The day's news, newest first within each kind and the kinds dealt in turn: 1위 변동, 명예의 전당, 헬모드, 어려움 클리어, 오픈대전 승리, 맵 뺏기. */
export function useFeed(): FeedItem[] {
  const tl = useTranslations('Live');
  const th = useTranslations('HomeApp');
  const tc = useTranslations('Common');
  const [rows, setRows] = useState<{ crowns: { game: string; nickname: string; since: string }[]; events: { id: number; kind: string; game: string | null; name: string; other: string | null; value: number | null; created_at: string }[] }>({ crowns: [], events: [] });
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    const load = () => Promise.all([
      supabase.rpc('game_crowns_public'),
      supabase.from('live_events').select('id, kind, game, name, other, value, created_at').in('kind', ['hall_rank', 'hell_clear', 'hard_clear', 'open_win', 'slither_take']).order('id', { ascending: false }).limit(60),
    ]).then(([crowns, events]) => {
      if (alive) setRows({ crowns: Array.isArray(crowns.data) ? crowns.data : [], events: Array.isArray(events.data) ? events.data : [] });
    }).catch(() => {});
    load();
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') load(); }, 90_000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);

  return useMemo(() => {
    const gameName = (g: string | null) => (g && GAME_LABEL[g as StatsGameId] ? tc(GAME_LABEL[g as StatsGameId]) : '');
    const hrefOf = (g: string | null) => (g && CERT_GAMES[g as StatsGameId]?.href) || '/';
    const byKind: Record<FeedKind, FeedItem[]> = { crown: [], hall: [], hell: [], hard: [], open: [], slither: [] };
    const dayAgo = Date.parse(rows.events[0]?.created_at ?? '') - 86_400_000 || 0;
    for (const c of [...rows.crowns].sort((a, b) => b.since.localeCompare(a.since))) {
      if (!CERT_GAMES[c.game as StatsGameId]) continue;
      // today's crown changes; if there were none, the latest few still show
      if (Date.parse(c.since) < dayAgo && byKind.crown.length >= FEED_PER_KIND) break;
      if (byKind.crown.length >= 6) break;
      byKind.crown.push({ key: `c-${c.game}`, kind: 'crown', name: c.nickname, text: th('crownMove', { name: c.nickname, game: gameName(c.game) }), at: Date.parse(c.since), href: hrefOf(c.game) });
    }
    const seen = new Set<string>();
    for (const e of rows.events) {
      const kind: FeedKind | null = e.kind === 'hall_rank' ? 'hall' : e.kind === 'hell_clear' ? 'hell' : e.kind === 'hard_clear' ? 'hard' : e.kind === 'open_win' ? 'open' : e.kind === 'slither_take' ? 'slither' : null;
      if (!kind || byKind[kind].length >= FEED_PER_KIND) continue;
      const dedupe = `${kind}-${e.name}-${e.game}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      const game = gameName(e.game);
      const text = kind === 'hall' ? tl('hallRank', { name: e.name, game, rank: e.value ?? 1 })
        : kind === 'hell' ? tl('hellClear', { name: e.name, game, n: e.value ?? 1 })
          : kind === 'hard' ? tl('hardClear', { name: e.name, game, n: e.value ?? 1 })
            : kind === 'open' ? tl('openWin', { name: e.name, game })
              : e.other ? tl('slitherTake', { name: e.name, other: e.other }) : tl('slitherTakeAnon', { name: e.name });
      byKind[kind].push({ key: `e-${e.id}`, kind, name: e.name, text, at: Date.parse(e.created_at), href: kind === 'slither' ? '/slitherlink' : hrefOf(e.game) });
    }
    const out: FeedItem[] = [];
    const order: FeedKind[] = ['crown', 'hell', 'hall', 'open', 'hard', 'slither'];
    for (let i = 0; i < 6; i++) for (const k of order) if (byKind[k][i]) out.push(byKind[k][i]);
    return out;
  }, [rows, tl, th, tc]);
}

export function LiveFeed({ items, className = 'mx-4 mt-2.5' }: { items: FeedItem[]; className?: string }) {
  const th = useTranslations('HomeApp');
  const [at, setAt] = useState(0);
  const [now, setNow] = useState(0);
  const n = items.length;
  useEffect(() => {
    const tick = () => { setAt((v) => v + 1); setNow(Date.now()); };
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const id = n > 1 ? window.setInterval(tick, 3000) : 0;
    return () => { window.clearTimeout(first); if (id) window.clearInterval(id); };
  }, [n]);
  if (!n) return null;
  const item = items[at % n];
  const k = FEED_STYLE[item.kind];
  const mins = now ? Math.max(0, Math.round((now - item.at) / 60000)) : -1;
  const ago = mins < 0 ? '' : mins < 1 ? th('agoNow') : mins < 60 ? th('agoMin', { n: mins }) : mins < 1440 ? th('agoHour', { n: Math.round(mins / 60) }) : th('agoDay', { n: Math.round(mins / 1440) });
  return (
    <Link href={item.href as CatalogGame['href']} className={`${className} flex h-[46px] items-center gap-2 overflow-hidden rounded-[18px] bg-[#17201e] pl-2 pr-3 text-white active:scale-[.985]`} aria-live="off">
      <span key={`c${at}`} className={`home-feed flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-black ${k.chip}`}>{k.icon}{th(`feed_${item.kind}`)}</span>
      <span key={`t${at}`} className="home-feed flex min-w-0 flex-1 items-center gap-1.5 text-[11.5px] font-bold">
        <StoneAvatar name={item.name} size={16} />
        <span className="line-clamp-2 min-w-0 break-keep text-[11px] leading-[14px] text-white/85">{item.text}</span>
      </span>
      <span key={`a${at}`} className="home-feed shrink-0 text-[10px] font-bold text-white/35">{ago}</span>
      <i className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#3fd67a]" />
    </Link>
  );
}

export const MEDAL = ['#f2c53d', '#b8bfca', '#c98a55'];
export const PODIUM_STAT = { wins: 'podiumWins', maps: 'podiumMaps', lots: 'podiumLots', score: 'podiumScore', correct: 'podiumCorrect', time: 'podiumScore', rooms: 'podiumRooms' } as const; // time entries carry their own label

/** Under a tile: the game's #1 (one stone and the name). */
/** `also`: a second board of the same game (블록쌓기's 유리 블록): its #1 sits on the same line, "1위 ⓐ 기본 · ⓑ 유리". */
export function TopOne({ podium, also }: { podium?: GamePodium; also?: GamePodium }) {
  const th = useTranslations('HomeApp');
  const top = podium?.entries[0];
  const second = also?.entries[0];
  if (second) {
    const who = (e: NonNullable<typeof top>) => (
      <span className="flex min-w-0 max-w-fit flex-1 basis-0 items-center gap-0.5"><span className="shrink-0"><StoneAvatar name={e.nickname} size={13} /></span><span className="min-w-0 truncate text-[10px] font-black text-black/55">{e.nickname}</span></span>
    );
    return (
      <span className="mt-0.5 flex items-center justify-center gap-1 px-0.5">
        <span className="flex h-[13px] shrink-0 items-center rounded-full bg-[#f2c53d] px-1 text-[8.5px] font-black leading-none text-[#3b2604]">{th('first')}</span>
        {top ? who(top) : <span className="text-[10px] font-bold text-black/30">—</span>}
        <span className="-mx-0.5 shrink-0 text-[10px] font-black text-black/25">,</span>
        {who(second)}
      </span>
    );
  }
  if (!top) return <span className="mt-0.5 block text-center text-[10px] font-bold text-black/30">{th('noTop')}</span>;
  return (
    <span className="mt-0.5 flex items-center justify-center gap-1 px-0.5">
      <span className="flex h-[13px] shrink-0 items-center rounded-full bg-[#f2c53d] px-1 text-[8.5px] font-black leading-none text-[#3b2604]">{th('first')}</span>
      <span className="shrink-0">{top.block ? <RankBlock block={top.block} name={top.nickname} size={16} /> : <StoneAvatar name={top.nickname} size={15} />}</span>
      <span className="min-w-0 truncate text-[10px] font-black text-black/55">{top.nickname}</span>
      {top.label && <span className="shrink-0 font-mono text-[10px] font-black text-black/40">{top.label}</span>}
    </span>
  );
}

/** On the picture: where I stand in this game — "[nickname] 7위". */
export function MyRank({ rank, name }: { rank?: number; name: string }) {
  const th = useTranslations('HomeApp');
  if (!rank) return null;
  const first = rank === 1;
  return (
    <span className={`absolute bottom-1.5 left-1.5 flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full px-1.5 py-[3px] text-[9px] font-black leading-none shadow-[0_3px_8px_rgba(0,0,0,.3)] ${first ? 'bg-[#f2c53d] text-[#3b2604]' : 'bg-[#17201e] text-white'}`}>
      {first && <Crown size={9} className="shrink-0 fill-[#3b2604]" />}
      <span className={`min-w-0 truncate ${first ? '' : 'text-white/70'}`}>{name}</span><span className="shrink-0">{th('rankN', { n: rank })}</span>
    </span>
  );
}

/** 명제 바둑's day number: day 1 was 2026-11-28 (KST); each KST midnight opens the next day's set. */
const PROP_DAY1 = Date.UTC(2026, 10, 28);
const propDayOf = () => Math.max(1, Math.floor((Date.now() + 9 * 3600_000 - PROP_DAY1) / 86_400_000) + 1);
/** The banner's little board: a few coloured stones on a 3×3 grid. */
const PROP_MINI = ['#ff5c77', null, '#5ff0ff', null, '#ffd36e', null, '#9b7bff', '#5ff0ff', null];

/** Today's 명제 바둑 #1 (name and ranked time); null until someone clears today's set. */
function usePropLeader() {
  const [top, setTop] = useState<{ nickname: string; total: number } | null>(null);
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    supabase.rpc('prop_ranking', { p_limit: 1 }).then(({ data }) => {
      const r = Array.isArray(data) ? (data as { rank: number; nickname: string; total: number }[]).find((x) => x.rank === 1) : undefined;
      if (alive) setTop(r ? { nickname: r.nickname, total: Number(r.total) } : null);
    }, () => {});
    return () => { alive = false; };
  }, []);
  return top;
}

type TowerTop = { rank: number; nickname: string; stone: string | null; best: number };
/** 퍼즐의 탑's top three (owner 12/18: the leaders' icons and floors on the banner); empty until someone clears a floor. */
function useTowerTop() {
  const [top, setTop] = useState<TowerTop[]>([]);
  useEffect(() => {
    let alive = true;
    towerRanking(3).then(({ data }) => {
      if (alive) setTop((data ?? []).filter((x) => x.rank <= 3 && x.best > 0).slice(0, 3).map(({ rank, nickname, stone, best }) => ({ rank, nickname, stone, best })));
    }, () => {});
    return () => { alive = false; };
  }, []);
  return top;
}

/** The banner's side: the tower, dimmed, with the top three standing on it (2 · 1 · 3), each with their own stone and floor. */
function TowerPodium({ rows }: { rows: TowerTop[] }) {
  const at = (place: number) => rows.find((r) => r.rank === place);
  return (
    <span className="relative flex h-[118px] w-[164px] items-end justify-center overflow-hidden rounded-xl ring-1 ring-[#f5c451]/40 shadow-[0_8px_22px_rgba(0,0,0,.5)]" style={{ background: TOWER_SKIN.bg }}>
      <span aria-hidden className="absolute inset-0 flex items-start justify-center opacity-35"><span className="block aspect-square w-[120%] shrink-0 -translate-y-[8%]"><TowerArt still id="podium" /></span></span>
      <span className="relative flex items-end gap-0.5 pb-1.5">
        {[2, 1, 3].map((place) => {
          const r = at(place);
          return (
            <span key={place} className={`flex w-[52px] flex-col items-center ${place === 1 ? '' : 'pb-0.5'} ${r ? '' : 'opacity-40'}`}>
              <Stone name={r?.nickname ?? `tower-${place}`} size={place === 1 ? 40 : 30} stone={r?.stone ?? null} />
              <span className="mt-0.5 w-full truncate text-center text-[9.5px] font-black leading-tight text-white/90">{r?.nickname ?? '—'}</span>
              <span className="flex items-center gap-0.5 font-mono text-[9.5px] font-black leading-tight text-[#f5c451]"><span className="flex h-[11px] w-[11px] items-center justify-center rounded-full font-sans text-[7.5px] text-black/70" style={{ background: MEDAL[place - 1] }}>{place}</span>{r ? `${r.best}F` : ''}</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

const DEADLINE_CHIP = 'max-w-full rounded-full px-2 py-[3px] text-[10.5px] font-black leading-none ring-1';

/** The home's event banners: AI 헬모드 and 피스 경쟁전. 오픈 대전 has its own thin bar under them (OpenBar). */
export function useHomeEvents(races: Races) {
  const th = useTranslations('HomeApp');
  const now = useNow() || undefined;
  const playApp = usePlayApp();
  const week = piecePeriodOf(now); // 피스 경쟁전 runs every week; both cards follow the week over at its deadline
  const hellWeek = hellWeekOf(now);
  // Weekly skins (src/lib/bannerSkins.ts): each banner's colours and pattern change with its 회차, cycling.
  const sw = useSkinWeeks();
  const skin = { crime: bannerSkin('crime', sw.site), crime1: bannerSkin('crime1', sw.site), prop: bannerSkin('prop', sw.site), hell: bannerSkin('hell', sw.hell), piece: bannerSkin('piece', sw.piece) };
  const [propDay] = useState(propDayOf);
  const propTop = usePropLeader();
  const towerTop = useTowerTop();
  const towerFirst = towerTop.find((r) => r.rank === 1);

  const events = [
    // 퍼즐의 탑 (owner 12/17): the new flagship original leads the events (a swipe card: it adds no height to the phone home)
    { key: 'tower', icon: <TowerControl size={15} />, eyebrow: 'PUZZLTHINK ORIGINAL · NEW', title: th('evTowerTitle'), sub: th('evTowerSub'), cta: th('evTowerCta'), skin: TOWER_SKIN, bg: TOWER_SKIN.bg, accent: TOWER_SKIN.accent, href: '/puzzle-tower' as const, hash: undefined,
      leader: <span className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full bg-[#f5c451]/15 py-[2px] pl-[3px] pr-2 text-[10.5px] font-black leading-none text-[#ffe29a] ring-1 ring-[#f5c451]/40">
        {towerFirst ? <><Stone name={towerFirst.nickname} size={16} stone={towerFirst.stone} /><span className="shrink-0">{th('evTowerTop')}</span><span className="min-w-0 truncate text-white">{towerFirst.nickname}</span><span className="shrink-0 font-mono text-[#f5c451]">{towerFirst.best}F</span></>
          : <><Crown size={11} className="ml-1 shrink-0 fill-[#f5c451] text-[#f5c451]" /><span className="truncate">{th('evTowerNoTop')}</span></>}
      </span>,
      subShort: th('evTowerSubShort'),
      side: towerTop.length ? <TowerPodium rows={towerTop} /> : <TowerSide size={118} /> },
    // 퍼즐 크라임 (owner 11/29): first, ahead of 헬모드. Owner 12/13: EP.2 and EP.1 both, on the web and in the app
    // (EP.2 open to every signed-in member since 12/17)
    { key: 'puzzlecrime', icon: <Search size={15} />, eyebrow: 'PUZZLE CRIME · EP.2', title: th('evCrimeTitle'), sub: th('evCrimeSub'), cta: th('evCrimeCta'), skin: skin.crime, bg: skin.crime.bg, accent: skin.crime.accent, href: '/puzzle-mansion' as const, hash: undefined,
      side: <span className="relative block h-[118px] w-[68px] overflow-hidden rounded-xl ring-1 ring-[#ffb547]/50 shadow-[0_8px_22px_rgba(0,0,0,.5)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed small poster */}
        <img src="/puzzle-mansion/bg/intro.webp" alt="" width={68} height={118} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_30%]" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/25"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0b0a0e]/80 text-[#ffb547] ring-1 ring-[#ffb547]/60"><Play size={14} strokeWidth={2.6} className="ml-0.5 fill-current" /></span></span>
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 bg-[#ffd98a] py-[3px] text-[8.5px] font-black tracking-[-0.02em] text-[#1b1206]">{th('evCrimeRibbon')}</span>
      </span> },
    { key: 'puzzlecrime-ep1', icon: <Search size={15} />, eyebrow: 'PUZZLE CRIME · NOW OPEN', title: th('evCrime1Title'), sub: th('evCrime1Sub'), cta: th('evCrime1Cta'), skin: skin.crime1, bg: skin.crime1.bg, accent: skin.crime1.accent, href: '/missing-study' as const, hash: undefined,
      side: <span className="relative block h-[118px] w-[68px] overflow-hidden rounded-xl ring-1 ring-[#ffb547]/50 shadow-[0_8px_22px_rgba(0,0,0,.5)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed small poster */}
        <img src="/puzzle-crime/trailer-ep1-poster.jpg" alt="" width={68} height={118} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/25"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0b0a0e]/80 text-[#ffb547] ring-1 ring-[#ffb547]/60"><Play size={14} strokeWidth={2.6} className="ml-0.5 fill-current" /></span></span>
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 bg-[#3fd67a] py-[3px] font-mono text-[8px] font-black tracking-[0.12em] text-[#06251a]">NOW OPEN</span>
      </span> },
    // 명제 바둑 (owner 11/30): right after 퍼즐 크라임 — "N일차 오픈! 바로 해보기". A new daily set opens at KST midnight.
    { key: 'propgo', icon: <Lightbulb size={15} />, eyebrow: `PROPOSITION GO · DAY ${propDay}`, title: th('evPropTitle', { n: propDay }), sub: th('evPropSub'), cta: th('evPropCta'), skin: skin.prop, bg: skin.prop.bg, accent: skin.prop.accent, href: '/proposition-go' as const, hash: undefined,
      // owner 11/30: today's #1 and their time on the banner
      leader: <span className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full bg-[#ffd36e]/15 px-2 py-[3px] text-[10.5px] font-black leading-none text-[#ffe29a] ring-1 ring-[#ffd36e]/35">
        <Crown size={11} className="shrink-0 fill-[#ffd36e] text-[#ffd36e]" />
        {propTop ? <><span className="shrink-0">{th('evPropTop')}</span><span className="min-w-0 truncate text-white">{propTop.nickname}</span><span className="shrink-0 font-mono">{propClock(propTop.total, true)}</span></> : <span className="truncate">{th('evPropNoTop')}</span>}
      </span>,
      side: <span className="relative block h-[118px] w-[86px] overflow-hidden rounded-xl bg-[#1b1240] p-2 ring-1 ring-[#c9b6ff]/50 shadow-[0_8px_22px_rgba(0,0,0,.5)]">
        <span className="grid grid-cols-3 gap-1">
          {PROP_MINI.map((c, i) => <span key={i} className="flex aspect-square items-center justify-center rounded-[5px] bg-white/[.07]">{c && <span className="h-[72%] w-[72%] rounded-full shadow-[inset_0_-2px_0_rgba(0,0,0,.25)]" style={{ background: c }} />}</span>)}
        </span>
        <span className="mt-1.5 block truncate rounded-md bg-white/10 px-1 py-[3px] text-center text-[8.5px] font-black text-[#e3d8ff]">{th('evPropCard')}</span>
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-[#9b7bff] py-[3px] font-mono text-[8px] font-black tracking-[0.12em] text-[#140a33]">DAY {propDay} OPEN</span>
      </span> },
    { key: 'hell', icon: <Skull size={15} />, eyebrow: 'AI HELL MODE', title: th('evHellTitle', { n: hellWeek }), sub: th('evHellSub', { n: hellWeek }), subShort: th('evHellSubShort'), cta: th('evHellCta'), skin: skin.hell, bg: skin.hell.bg, accent: skin.hell.accent, href: '/hell' as const, hash: undefined,
      leader: <DeadlineLeft short ends={hellWeekEnds(hellWeek)} className={DEADLINE_CHIP} style={chipStyle(skin.hell.accent)} />,
      side: <RacePodium rows={races.black} icon={(p) => `h${hellWeek}-${p}`} accent={skin.hell.accent} /> },
    // The weeks sit in the titles (피스 경쟁전 5W, AI 헬모드 4W), the chips say only 「n일 n시간 남음」 and the phone card
    // shows subShort (one line beside the chip): at 375px its left column is ~150px, and the longer texts were cut off.
    { key: 'piece', icon: <Puzzle size={15} />, eyebrow: 'PIECE RACE', title: th('evPieceTitle', { n: week }), sub: th('evPieceSub', { start: kstMonthDay(piecePeriodBounds(week).starts), end: kstMonthDay(piecePeriodBounds(week).ends - 1) }), subShort: th('evPieceSubShort', { start: kstMonthDay(piecePeriodBounds(week).starts), end: kstMonthDay(piecePeriodBounds(week).ends - 1) }), cta: th('evPieceCta'), skin: skin.piece, bg: skin.piece.bg, accent: skin.piece.accent, href: '/records' as const, hash: 'competition',
      leader: <DeadlineLeft short ends={piecePeriodBounds(week).ends} className={DEADLINE_CHIP} style={chipStyle(skin.piece.accent)} />,
      side: <RacePodium rows={races.piece} icon={(p) => `w${week}-${p}`} accent={skin.piece.accent} /> },
  ];
  // after hydration the list itself drops the other one (the swipe dots count what is shown)
  return events.filter((e) => !('app' in e) || (playApp ? e.app === 'only' : e.app === 'web'));
}
