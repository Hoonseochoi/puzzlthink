"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, CloudFog, RotateCcw, Crown, Flag, Infinity as InfinityIcon, Loader2, Megaphone, Play, RefreshCw, ShieldAlert, Swords, Target, Trophy, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import { RegionWarMusic } from '@/components/gameMusic';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { refreshRegionTags } from '@/components/RegionTag';
import { Stone } from '@/components/StoneAvatar';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE, accentVars, fog } from '@/components/ui/gameUi';
import { formatClock } from '@/lib/slitherlink';
import { type ReplayStep, type RunBoard, fetchRunBoard } from '@/lib/slitherChallenge';
import {
  type BoardRun, type Cell, type CellGame, type CellLog, type FogRegionRun, type News, type RegionRun, type RegionState, type TdRegionRun, type TeamId, EIGHT, FOG_FROM, GAME_KEY, LINE_BONUS, LINE_LEN, NY27_FROM, TD_MIN_ROOMS, TEAMS, THRONE,
  attackable, cellLabel, easyTargets, fetchCell, fetchMyBoardRun, fetchMyFogRun, fetchMyRun, isBoardRun, isFogRun, isTdRun, awayBack, fetchState, gapText, seasonLabel, setTeam, sizeText, startCell, teamMark, teamName, teamOf, tierKey,
} from '@/lib/regionWar';
import RegionBoard from './RegionBoard';
import RegionArt, { RegionArtStyle } from './RegionArt';
import { GAME_COLOR, GameMark } from './GameMark';
import BoardRegionPlay from './BoardRegionPlay';
import RegionHowTo, { HardChip, RegionHowToWindow, howToSeen } from './RegionHowTo';
import RegionPlay from './RegionPlay';
import FogRegionPlay from './FogRegionPlay';
import TdRegionPlay from './TdRegionPlay';
import { PtRegionMark } from '@/components/SlitherRegionIcons';
import { fogAway } from '@/lib/fogSlither';
import PlayAreaAd from '@/components/PlayAreaAd';
import { offerPush } from '@/lib/push/offer';
import AdBand from '@/components/AdBand';

const ACCENT = '#8f7cff';
/** The rules card's three games (rw_settings.pt_mix on the server: sizes in cells per side, points). */
const PT_GAMES: { game: CellGame; name: string; how: string; sizes: [number, number][] }[] = [
  { game: 'fog', name: 'gameFog', how: 'ptHowFog', sizes: [[8, 1], [9, 2], [10, 3], [11, 4]] },
  { game: 'slither', name: 'gameSlither', how: 'ptHowSlither', sizes: [[11, 2], [12, 3], [13, 4]] },
  { game: 'td', name: 'gameTd', how: 'ptHowTd', sizes: [[0, 1]] },
];
/** The eight-game seasons' rules card: each game's sizes and points, read off the map (the throne has its own line). */
function gamesOnMap(cells: Cell[]) {
  return EIGHT.map((game) => {
    const seen = new Map<string, { size: string; score: number; hard: boolean }>();
    for (const c of cells) if (c.game === game && c.idx !== THRONE) seen.set(`${c.dots}-${c.score}`, { size: sizeText(c), score: c.score, hard: c.hard });
    return { game, sizes: [...seen.values()].sort((a, b) => a.score - b.score), n: cells.filter((c) => c.game === game).length };
  }).filter((g) => g.n);
}
type MyRun = RegionRun & { elapsed: number; paused: boolean; moves: number };

/** A region's colour chip with its mark on it (colour is never the only cue); an empty cell's chip is the dark board. */
function Swatch({ team, size, throne = false, ring = false, className = '' }: { team: TeamId | null; size: number; throne?: boolean; ring?: boolean; className?: string }) {
  const locale = useLocale();
  const tm = teamOf(team);
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-[5px] font-black leading-none ${className}`}
    style={{ width: size, height: size, fontSize: Math.round(size * (locale === 'en' ? 0.42 : 0.55)), color: '#fff',
      background: tm ? `${tm.color}55` : '#16141f', boxShadow: `inset 0 0 0 ${size > 24 ? 2 : 1.5}px ${tm ? tm.color : throne ? '#ffd36b' : 'rgba(255,255,255,.18)'}, 0 0 ${size / 3}px ${tm ? `${tm.color}88` : 'transparent'}${ring ? ', 0 0 0 2px rgba(255,255,255,.85)' : ''}`,
      textShadow: tm ? `0 0 6px ${tm.color}` : undefined }}>
    {tm ? teamMark(tm.id, locale) : throne ? <Crown size={Math.round(size * 0.5)} className="text-[#ffd36b]" /> : null}
  </span>;
}

// The board's look, kept in this browser: holders' stones on the tiles ('icons', the default) or colour only.
const VIEW_KEY = 'puzzlthink_rw_view';
const viewListeners = new Set<() => void>();
const readView = () => { try { return localStorage.getItem(VIEW_KEY) === 'color' ? 'color' : 'icons'; } catch { return 'icons'; } };
const subscribeView = (fn: () => void) => { viewListeners.add(fn); return () => { viewListeners.delete(fn); }; };
const setView = (v: 'icons' | 'color') => { try { localStorage.setItem(VIEW_KEY, v); } catch { /* optional */ } viewListeners.forEach((fn) => fn()); };

/**
 * The page's title, on the season's picture (RegionArt): the eight games on the lit map, and for the 2027 New Year season
 * its sun and fireworks. The evening before that season it already shows, with 「오늘 밤 0시 시작」. The same height before the
 * map is read, so nothing jumps. An older three-game season has the plain title.
 */
function WarHeader({ state, clock }: { state: RegionState | null; clock: number }) {
  const t = useTranslations('RegionWar');
  const soon = !!state && !state.season.eight && new Date(state.season.ends_at).getTime() === NY27_FROM && clock > NY27_FROM - 86_400_000;
  const newYear = soon || state?.season.edition === 'ny27';
  if (state && !state.season.eight && !soon) return (
    <h1 className="mb-2 flex items-center gap-2 text-[22px] font-black leading-tight tracking-tight">
      <PtRegionMark size={30} />
      <span className="bg-gradient-to-r from-[#ff1f6b] via-[#e228ff] to-[#00cdfd] bg-clip-text text-transparent">{t('title')}</span>
    </h1>
  );
  return (
    <div className="relative mb-3 h-[176px] overflow-hidden rounded-[18px] bg-[#1a0b2c] ring-1 ring-[#ffd257]/45 sm:h-[290px]" data-testid="rw-art">
      <RegionArtStyle />
      {state && <RegionArt id="rwart" shape="wide" newYear={newYear} className="absolute inset-0 h-full w-full translate-x-[15%] sm:translate-x-0" />}
      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,#1a0b2c_0%,#1a0b2c_15%,rgba(22,8,40,.7)_36%,transparent_56%)] sm:bg-[linear-gradient(90deg,rgba(13,4,28,.88)_0%,rgba(13,4,28,.62)_34%,transparent_62%)]" />
      <div className="absolute inset-y-0 left-0 flex w-[47%] flex-col justify-center py-3 pl-3.5 sm:w-[46%] sm:p-5">
        <p className="w-fit rounded-full bg-[#ffd257] px-2 py-0.5 text-[10px] font-black text-[#3a1500] sm:text-[11.5px]">{soon ? t('artKickerSoon') : newYear ? t('artKicker') : t('subtitle')}</p>
        <h1 className="mt-1.5 break-keep text-[21px] font-black leading-[1.12] tracking-[-0.05em] text-white [text-shadow:0_2px_12px_rgba(0,0,0,.6)] sm:text-[30px]">{t('title')}</h1>
        <p className="mt-1.5 break-keep text-[12px] font-black leading-4 text-[#ffe08a] sm:text-[15px] sm:leading-5">{t(newYear ? 'artTitle' : 'artTitlePlain')}</p>
        <p className="mt-1 break-keep text-[11px] font-bold leading-[15px] text-white/80 sm:text-[13px] sm:leading-[18px]">{t('artDesc', { bonus: LINE_BONUS })}</p>
      </div>
    </div>
  );
}

/** "3분 전" style, from the server's clock. */
function ago(at: string, now: string, t: ReturnType<typeof useTranslations>) {
  const s = Math.max(0, Math.round((new Date(now).getTime() - new Date(at).getTime()) / 1000));
  return s < 60 ? t('agoNow') : s < 3600 ? t('agoMin', { n: Math.floor(s / 60) }) : s < 86400 ? t('agoHour', { n: Math.floor(s / 3600) }) : t('agoDay', { n: Math.floor(s / 86400) });
}

/**
 * 퍼즐띵크 지역대전 (PUZZLTHINK Region War; was 슬리더링크 대항전): an 11×11 board, empty when the season starts, each cell a
 * game for the week: 안개 슬리더, 슬리더링크 or 3개의 문 (PUZZLTHINK seasons deal them at random; older seasons were one
 * game; from the 2027 New Year season eight games, with harder 3-point cells). Win an empty cell first, or another region's cell anywhere with a better record, and it is your
 * region's; five in a line scores a bonus. The server decides every capture (20271217500000 … 20280101003400).
 */
export default function RegionWar() {
  const t = useTranslations('RegionWar');
  const locale = useLocale();
  const { user, ready, configured } = useAuth();
  const [state, setState] = useState<RegionState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tick, setTick] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [log, setLog] = useState<{ idx: number; rows: CellLog[] } | null>(null);
  const [run, setRun] = useState<RegionRun | null>(null);
  const [board, setBoard] = useState<RunBoard | null>(null);
  const [restore, setRestore] = useState<{ steps: ReplayStep[]; elapsed: number } | undefined>(undefined);
  const [myRun, setMyRun] = useState<MyRun | null>(null);
  // 안개 boards (from FOG_FROM): the run being played, and my open one to carry on
  const [fogRun, setFogRun] = useState<FogRegionRun | null>(null);
  const [myFog, setMyFog] = useState<FogRegionRun | null>(null);
  // 3개의 문 cells: the run being played (unlimited runs, decided room by room on the server)
  const [tdRun, setTdRun] = useState<TdRegionRun | null>(null);
  // 라이트업, 노노그램, 스너그, 컬러 잇기, 육각 슬리더링크 cells: the run being played, my open one, and 「하는 법」 before a first try
  const [boardRun, setBoardRun] = useState<BoardRun | null>(null);
  const [myBoard, setMyBoard] = useState<BoardRun | null>(null);
  const [howTo, setHowTo] = useState<{ game: CellGame; idx: number } | null>(null);
  const closeHowTo = useCallback(() => setHowTo(null), []);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false); // the 「한 번 고르면 바꿀 수 없어요」 sheet
  const [pick, setPick] = useState<TeamId | null>(null);
  const [suggest, setSuggest] = useState<TeamId | null>(null);
  const [saving, setSaving] = useState(false);
  const [mvpTeam, setMvpTeam] = useState<TeamId | null>(null);
  const [newsAt, setNewsAt] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  // 「이런 기록은 무효 처리돼요」: shown on entering, once per season on this device (owner 12/12, after the second void);
  // the 「무효 기준」 link next to the season line opens it again
  const [fairSeen, setFairSeen] = useState<string | null>(() => { try { return localStorage.getItem('rw-fair-seen'); } catch { return null; } });
  const [fairOpen, setFairOpen] = useState(false);
  const fairShown = fairOpen || (!!state && fairSeen !== String(state.season.id));
  const fogSeason = !!state?.season.fog;
  const pt = state?.season.mode === 'pt';
  const eight = pt && !!state?.season.eight;
  const playing = !!(run || fogRun || tdRun || boardRun);
  const closeFair = () => {
    setFairOpen(false);
    if (!state) return;
    const id = String(state.season.id);
    setFairSeen(id);
    try { localStorage.setItem('rw-fair-seen', id); } catch { /* private mode: it shows again next time */ }
  };

  // Back on the map after a try: a good moment to offer the last-day and result notices.
  const triedRef = useRef(false);
  useEffect(() => {
    if (playing) triedRef.current = true;
    else if (triedRef.current) { triedRef.current = false; offerPush('region-try'); }
  }, [playing]);

  // The map, now and every 30 s while the page is in view (not while a board is being solved).
  useEffect(() => {
    let alive = true;
    fetchState().then(({ data }) => { if (!alive) return; if (data) { setState(data); setLoadError(false); } else setLoadError(true); });
    return () => { alive = false; };
  }, [tick, user?.id]);
  useEffect(() => {
    if (playing) return;
    const id = window.setInterval(() => { if (!document.hidden) setTick((n) => n + 1); }, 30_000);
    return () => window.clearInterval(id);
  }, [playing]);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetchMyRun().then(({ data }) => { if (alive) setMyRun(data ?? null); });
    if (fogSeason || pt) fetchMyFogRun().then(({ data }) => { if (alive) setMyFog(data && !data.over ? data : null); });
    if (eight) fetchMyBoardRun().then(({ data }) => { if (alive) setMyBoard(data && !data.over ? data : null); });
    return () => { alive = false; };
  }, [user, tick, fogSeason, pt, eight]);
  // The news line turns every 4 s; the season clock every 30 s.
  useEffect(() => { const id = window.setInterval(() => { setNewsAt((n) => n + 1); setClock(Date.now()); }, 4000); return () => window.clearInterval(id); }, []);
  // A suggestion for the region picker, from the connection (nothing is stored).
  const needPick = !!user && !!state && !state.me.region;
  useEffect(() => {
    if (!needPick) return;
    let alive = true;
    fetch('/api/region-hint').then((r) => r.json()).then((j: { team: TeamId | null }) => { if (alive && j.team) { setSuggest(j.team); setPick((p) => p ?? j.team); } }).catch(() => {});
    return () => { alive = false; };
  }, [needPick]);
  // One cell's story when it is picked.
  useEffect(() => {
    if (sel === null) return;
    let alive = true;
    fetchCell(sel).then(({ data }) => { if (alive) setLog({ idx: sel, rows: data ?? [] }); });
    return () => { alive = false; };
  }, [sel, tick]);

  const view = useSyncExternalStore(subscribeView, readView, () => 'icons' as const);
  const myTeam = state?.me.team ?? state?.me.region ?? null;
  const canTry = useMemo(() => attackable(state?.cells ?? [], myTeam), [state, myTeam]);
  const targets = useMemo(() => (state && !state.season.over ? easyTargets(state.cells, myTeam) : []), [state, myTeam]);
  const cell: Cell | null = state && sel !== null ? state.cells[sel] ?? null : null;
  const leftMs = state ? new Date(state.season.ends_at).getTime() - clock : 0;
  const shownMvp = mvpTeam ?? state?.me.team ?? state?.teams[0]?.team ?? null;

  const chooseTeam = async () => {
    if (!pick || saving) return;
    setSaving(true); setError(null);
    const { error: err } = await setTeam(pick);
    setSaving(false);
    if (err) { setError(err.includes('locked') ? t('errLocked') : t('errGeneric')); return; }
    setConfirming(false); refreshRegionTags(); setTick((n) => n + 1);
  };

  const start = async (idx: number) => {
    // a game this device has not seen here: how it is played first (no clock runs), and the start button in that window
    const game = state?.cells[idx]?.game;
    if (eight && howTo?.idx !== idx && game && game !== 'slither' && game !== 'fog' && game !== 'td' && !howToSeen(game)) { setHowTo({ game, idx }); return; }
    setHowTo(null); setStarting(true); setError(null);
    const { data, error: err } = await startCell(idx);
    if (!data) {
      setStarting(false);
      const key = ['tried', 'not_adjacent', 'season_over', 'no_team', 'sign_in', 'blocked'].find((k) => err?.includes(k));
      setError(t(key ? `err_${key}` : 'errGeneric')); setTick((n) => n + 1); return;
    }
    // a fog season's cell: the board comes as fog (no numbers but those in sight), every move checked by the server
    if (isFogRun(data)) { setStarting(false); setFogRun(data); setMyFog(null); window.scrollTo({ top: 0 }); return; }
    // a board of the war's own pool: its puzzle, never its answer
    if (isBoardRun(data)) { setStarting(false); setBoardRun(data); setMyBoard(null); window.scrollTo({ top: 0 }); return; }
    // a 3개의 문 cell: doors drawn by the server, the cell taken room by room
    if (isTdRun(data)) { setStarting(false); setTdRun(data); window.scrollTo({ top: 0 }); return; }
    // The board as numbers only (the answer stays on the server). If it can't be had, the run waits on the map (its clock runs).
    const { data: b } = await fetchRunBoard(data.run);
    setStarting(false);
    if (!b) { setError(t('errGeneric')); setTick((n) => n + 1); return; }
    setRestore(undefined); setBoard(b); setRun(data); setMyRun(null);
    window.scrollTo({ top: 0 });
  };
  const carryOnFog = async () => {
    if (!myFog) return;
    setStarting(true); setError(null);
    // back on the board: a run left for 5 s or more is over (not counted); otherwise it goes on where it was
    const res = await fogAway(myFog.run, true);
    setStarting(false);
    if ('error' in res) { setMyFog(null); setError(t('errGeneric')); setTick((n) => n + 1); return; }
    if (res.left || res.view.over) { setMyFog(null); setError(t('leftVoid')); setTick((n) => n + 1); return; }
    setFogRun({ ...myFog, view: res.view }); setSel(myFog.idx); setMyFog(null);
    window.scrollTo({ top: 0 });
  };
  const carryOnBoard = async () => {
    setStarting(true); setError(null);
    // read again: a run left for 5 s or more is over (not counted); otherwise it goes on from its saved moves
    const { data } = await fetchMyBoardRun();
    setStarting(false); setMyBoard(null);
    if (!data || data.over) { setError(t(data?.left ? 'leftVoid' : 'errGeneric')); setTick((n) => n + 1); return; }
    setBoardRun(data); setSel(data.idx);
    window.scrollTo({ top: 0 });
  };
  const carryOn = async () => {
    if (!myRun) return;
    setStarting(true); setError(null);
    // Back on the board: a run left for 5 s or more is over (not counted, rw_away); otherwise its moves and time so far.
    const { data } = await awayBack(myRun.run);
    const { data: b } = data?.ok ? await fetchRunBoard(myRun.run) : { data: null };
    setStarting(false);
    if (data?.left) { setMyRun(null); setError(t('leftVoid')); setTick((n) => n + 1); return; }
    if (!data?.ok || !b) { setMyRun(null); setError(t('errGeneric')); setTick((n) => n + 1); return; }
    setRestore({ steps: data.steps ?? [], elapsed: data.elapsed ?? 0 });
    setBoard(b); setRun({ ...myRun, dots: b.dots });
    setSel(myRun.idx); setMyRun(null);
    window.scrollTo({ top: 0 });
  };

  /** A record as players read it: a time, or for 3개의 문 the rooms passed. */
  const rec = (game: CellGame | null | undefined, v: number) => (game === 'td' ? t('tdRooms', { n: v }) : formatClock(v));
  const gap = (game: CellGame | null | undefined, prev: number | null, v: number) => (game === 'td' ? t('tdGap', { n: v - (prev ?? v) }) : gapText((prev ?? v) - v, locale));
  const newsLine = (n: News) => {
    const name = n.name ?? t('hiddenName');
    const team = teamName(n.team, locale);
    const retake = n.retry ? ` (${t('retakeTag')})` : '';
    if (n.kind === 'capture') return t('newsCapture', { team, name, cell: cellLabel(n.idx), prev: teamName(n.prev_team, locale), gap: gap(n.game, n.prev_ms, n.ms) }) + retake + (n.prev_me ? ` · ${t('newsRetakeMine')}` : '');
    if (n.kind === 'defend') return t('newsDefend', { team, name, cell: cellLabel(n.idx), gap: gap(n.game, n.prev_ms, n.ms) }) + retake;
    return n.game === 'td' ? t('newsClaimTd', { team, name, cell: cellLabel(n.idx), n: n.ms }) : t('newsClaim', { team, name, cell: cellLabel(n.idx), time: formatClock(n.ms) });
  };
  const news = state?.news ?? [];
  const headline = news.length ? news[newsAt % Math.min(news.length, 5)] : null;

  const reason = (c: Cell): { ok: boolean; text: string } => {
    if (!user) return { ok: false, text: t('whyGuest') };
    if (!myTeam) return { ok: false, text: t('whyNoTeam') };
    // a cell I lost: one retake on a new board of my own, wherever it is
    if (c.tried && c.retry) return { ok: true, text: c.ms === null ? t('goClaim') : c.owner === myTeam ? t('goRetryOwn', { time: formatClock(c.ms) }) : t('goRetry', { time: formatClock(c.ms) }) };
    if (c.tried) return { ok: false, text: t('whyTried') };
    if (!canTry.has(c.idx)) return { ok: false, text: t('whyFar') };
    if (c.game === 'td') {
      if (c.ms === null || !c.owner) return { ok: true, text: t('goTdClaim', { n: TD_MIN_ROOMS }) };
      return { ok: true, text: c.owner === myTeam ? t('goTdDefend', { n: c.ms + 1 }) : t('goTdCapture', { n: c.ms + 1 }) };
    }
    if (c.owner === myTeam) return { ok: true, text: c.ms !== null ? t('goDefend', { time: formatClock(c.ms) }) : t('goClaim') };
    return { ok: true, text: c.ms !== null ? t('goCapture', { time: formatClock(c.ms) }) : t('goClaim') };
  };

  return (
    <div className={SHELL} style={{ ...accentVars(ACCENT), backgroundImage: fog('143, 124, 255') }}>
      <Shards tint="#2a2450" />
      <GameHeader backHref="/" backLabel={t('back')} title={<><span className="sm:hidden">{t('headerTitle')}</span><span className="hidden sm:inline">{t('title')}</span></>} subtitle={t('subtitle')}>
        <RegionWarMusic playing={playing} /><GameUpdates game="region_war" /><BugReport /><LanguageSwitcher compact dark />
      </GameHeader>

      {fairShown && !playing && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-5" role="dialog" aria-modal="true" aria-labelledby="rw-fair-title" onClick={closeFair}>
        <div className="w-full max-w-[380px] rounded-2xl border border-white/10 bg-[#17142b] p-5 text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <p id="rw-fair-title" className="flex items-center gap-2 text-[17px] font-black"><ShieldAlert size={19} className="text-[#ff5c7a]" />{t('fairTitle')}</p>
          <p className="mt-3 text-[13.5px] font-black text-white/85">{t('fairLead')}</p>
          <ul className="mt-2 grid gap-1.5 break-keep text-[13px] font-bold leading-snug text-white/75">
            {(['fairRule1', 'fairRule2', 'fairRule3'] as const).map((k) => <li key={k} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5c7a]" />{t(k)}</li>)}
          </ul>
          <p className="mt-3 break-keep rounded-xl bg-white/[.06] px-3 py-2.5 text-[12px] font-bold leading-relaxed text-white/60">{t('fairAfter')}</p>
          <button type="button" onClick={closeFair} className={`${BTN_ACCENT} mt-4 w-full justify-center`}>{t('fairOk')}</button>
        </div>
      </div>}

      <main className={MAIN}>
        {/* the board column: the stage, and on phones (on the map, not while a cell is played) one ad under it, clear of the
            cells. Desktop has none here: the side column's rules card and its link sit right beside this spot. */}
        <div className="flex min-w-0 flex-col">
        <section className={STAGE}>
          {tdRun ? (
            <TdRegionPlay key={tdRun.run} run={tdRun} onExit={() => { setTdRun(null); setTick((n) => n + 1); }} />
          ) : fogRun ? (
            <FogRegionPlay key={fogRun.run} run={fogRun} onExit={() => { setFogRun(null); setTick((n) => n + 1); }} />
          ) : boardRun ? (
            <BoardRegionPlay key={boardRun.run} run={boardRun} onExit={() => { setBoardRun(null); setTick((n) => n + 1); }} />
          ) : run && board ? (
            <RegionPlay key={run.run} run={run} board={board} restore={restore} onExit={() => { setRun(null); setBoard(null); setRestore(undefined); setTick((n) => n + 1); }} />
          ) : (
            <>
              <WarHeader state={state} clock={clock} />
              {/* season + the news line */}
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-white/55">
                <span className="font-mono">{state ? t('season', { from: seasonLabel(state.season.id), left: leftMs > 86_400_000 ? t('leftDays', { d: Math.floor(leftMs / 86_400_000), h: Math.floor((leftMs % 86_400_000) / 3_600_000) }) : t('leftHours', { h: Math.max(0, Math.floor(leftMs / 3_600_000)), m: Math.max(0, Math.floor((leftMs % 3_600_000) / 60_000)) }) }) : '…'}</span>
                <span className="flex items-center gap-1">
                  <button type="button" onClick={() => setFairOpen(true)} className="flex items-center gap-0.5 rounded-md px-1 py-0.5 text-white/45 hover:text-(--accent)"><ShieldAlert size={12} />{t('fairLink')}</button>
                  <button type="button" onClick={() => setTick((n) => n + 1)} aria-label={t('refresh')} className="rounded-md p-1 text-white/45 hover:text-(--accent)"><RefreshCw size={13} /></button>
                </span>
              </div>
              <div className="mt-2 flex min-h-9 items-center gap-2 overflow-hidden rounded-lg border border-white/10 bg-black/35 px-2.5 py-1.5" aria-live="polite">
                <Megaphone size={14} className="shrink-0 text-(--accent)" />
                {headline ? <p key={`${headline.at}-${headline.idx}`} className="rw-news min-w-0 flex-1 truncate text-[12px] font-bold" title={newsLine(headline)}>
                  <Swatch team={headline.team} size={16} className="mr-1.5 inline-flex align-[-3px]" />{newsLine(headline)}
                  <span className="ml-1.5 font-mono text-[10px] font-normal text-white/35">{state && ago(headline.at, state.now, t)}</span></p>
                  : <p className="text-[12px] text-white/40">{t('newsEmpty')}</p>}
              </div>

              {/* 퍼즐띵크 지역대전: three games on one board, points by size, the line bonus */}
              {state && pt && !eight && (
                <a href="#rw-rules" className="mt-2 flex items-start gap-2.5 rounded-[12px] border border-(--accent)/40 bg-[linear-gradient(135deg,rgba(255,181,71,.10),rgba(143,124,255,.12),rgba(255,107,134,.10))] px-3 py-2.5" data-testid="rw-pt-notice">
                  <span className="mt-0.5 flex shrink-0 gap-1"><GameMark game="fog" /><GameMark game="slither" /><GameMark game="td" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-black text-white">{t('ptNoticeTitle')}</span>
                    <span className="mt-0.5 block break-keep text-[11.5px] font-bold leading-4 text-white/65">{t('ptNoticeDesc', { len: LINE_LEN, bonus: LINE_BONUS })}</span>
                  </span>
                  <ChevronRight size={15} className="mt-1 shrink-0 text-white/40" />
                </a>
              )}
              {/* 안개 boards: from the season of FOG_FROM on (a notice the week before, and through the first fog season) */}
              {state && !pt && (fogSeason || (state.season.id < FOG_FROM && state.season.id >= FOG_FROM - 7)) && (
                <div className="mt-2 flex items-start gap-2.5 rounded-[12px] border border-[#ffb547]/40 bg-[linear-gradient(135deg,rgba(255,181,71,.12),rgba(143,124,255,.08))] px-3 py-2.5" data-testid="rw-fog-notice">
                  <CloudFog size={18} className="mt-0.5 shrink-0 text-[#ffcf7a]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-black text-[#ffe1a8]">{fogSeason ? t('fogSeasonTitle') : t('fogSoonTitle')}</p>
                    <p className="mt-0.5 break-keep text-[11.5px] font-bold leading-4 text-white/65">{t('fogSeasonDesc')}</p>
                    <Link href="/fog-slither" className="mt-1 inline-flex items-center gap-0.5 text-[11.5px] font-black text-[#ffcf7a] hover:underline">{t('fogSeasonLink')}<ChevronRight size={12} /></Link>
                  </div>
                </div>
              )}

              {/* me: sign in, pick a region, or my region */}
              <div className="mt-3">
                {ready && configured && !user ? (
                  <div className="rounded-[12px] border border-(--accent)/30 bg-(--accent)/[.06] p-3 text-center">
                    <p className="break-keep text-xs font-bold leading-5 text-white/70">{t('guestNote')}</p>
                    <div className="mt-2 flex justify-center"><AuthButton source="slitherlink" /></div>
                  </div>
                ) : user && state && !state.me.region ? (
                  <div className="rounded-[12px] border border-(--accent)/40 bg-(--accent)/[.07] p-3" data-testid="rw-picker">
                    <p className="text-sm font-black">{t('pickTitle')}</p>
                    <p className="mt-0.5 break-keep text-[11px] leading-4 text-white/55">{t('pickDesc')}</p>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      {TEAMS.map((tm) => (
                        <button key={tm.id} type="button" onClick={() => setPick(tm.id)} aria-pressed={pick === tm.id}
                          className={`relative flex min-h-11 items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[11.5px] font-black leading-tight ring-1 transition ${pick === tm.id ? 'bg-white/12 ring-2' : 'bg-black/30 ring-white/10 hover:bg-white/5'}`}
                          style={pick === tm.id ? { boxShadow: `inset 0 0 0 2px ${tm.color}` } : undefined}>
                          <Swatch team={tm.id} size={18} />
                          <span className="break-keep">{locale === 'en' ? tm.en : tm.ko}</span>
                          {suggest === tm.id && <span className="absolute -right-1 -top-1.5 rounded-full bg-(--accent) px-1.5 text-[9px] font-black text-white">{t('suggested')}</span>}
                        </button>
                      ))}
                    </div>
                    <button type="button" disabled={!pick || saving} onClick={() => setConfirming(true)} className={`${BTN_ACCENT} mt-2.5 w-full py-3 text-sm`}>
                      {saving ? <Loader2 size={15} className="animate-spin" /> : <Flag size={15} />}{pick ? t('pickGo', { team: teamName(pick, locale) }) : t('pickNone')}
                    </button>
                    <p className="mt-1.5 break-keep text-[10.5px] leading-4 text-white/40">{t('pickNote')}</p>
                  </div>
                ) : user && state && myTeam ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-white/10 bg-black/30 px-3 py-2.5">
                    <Swatch team={myTeam} size={30} ring />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-black">{t('myTeam', { team: teamName(myTeam, locale) })}</p>
                      <p className="text-[11px] text-white/50">{state.me.team ? t('myCaptures', { n: state.me.captures }) : t('nextSeasonSame')}</p>
                    </div>
                  </div>
                ) : null}
              </div>

              {myFog && (
                <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-(--accent)/40 bg-(--accent)/[.08] px-3 py-2.5" data-testid="rw-resume">
                  <CloudFog size={16} className="shrink-0 text-(--accent)" />
                  <p className="min-w-0 flex-1 text-xs font-bold"><b className="font-black">{t('resumeTitle', { cell: cellLabel(myFog.idx) })}</b><span className="ml-1 font-mono text-white/50">{formatClock(myFog.view.ms)}</span></p>
                  <button type="button" disabled={starting} onClick={carryOnFog} className={`${BTN_ACCENT} shrink-0 !px-3 !py-1.5`}>{starting ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}{t('resume')}</button>
                </div>
              )}
              {myBoard && (
                <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-(--accent)/40 bg-(--accent)/[.08] px-3 py-2.5" data-testid="rw-resume">
                  <GameMark game={myBoard.game} size={18} />
                  <p className="min-w-0 flex-1 text-xs font-bold"><b className="font-black">{t('resumeTitle', { cell: cellLabel(myBoard.idx) })}</b><span className="ml-1 font-mono text-white/50">{formatClock(myBoard.elapsed)}</span></p>
                  <button type="button" disabled={starting} onClick={carryOnBoard} className={`${BTN_ACCENT} shrink-0 !px-3 !py-1.5`}>{starting ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}{t('resume')}</button>
                </div>
              )}
              {myRun && (
                <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-(--accent)/40 bg-(--accent)/[.08] px-3 py-2.5" data-testid="rw-resume">
                  <Swords size={16} className="shrink-0 text-(--accent)" />
                  <p className="min-w-0 flex-1 text-xs font-bold"><b className="font-black">{t('resumeTitle', { cell: cellLabel(myRun.idx) })}</b><span className="ml-1 font-mono text-white/50">{formatClock(myRun.elapsed)}</span></p>
                  <button type="button" disabled={starting} onClick={carryOn} className={`${BTN_ACCENT} shrink-0 !px-3 !py-1.5`}>{starting ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}{t('resume')}</button>
                </div>
              )}
              {error && <p className="mt-2 text-center text-xs font-bold text-[#ff8f8f]">{error}</p>}

              {/* the map */}
              <div className="mx-auto mt-3 w-full max-w-[520px]">
                {!state ? (
                  <div className="flex aspect-square items-center justify-center rounded-xl bg-black/30 text-xs text-white/45">
                    {loadError ? t('loadError') : <><Loader2 size={14} className="mr-2 animate-spin" />{t('loading')}</>}
                  </div>
                ) : (
                  <>
                    {/* where to go first: the cells easiest to take now, the same three as numbered on the map */}
                    {targets.length > 0 && (
                      <section className="mb-3 rounded-[12px] border border-[#fff36b]/35 bg-[#fff36b]/[.06] p-2.5" data-testid="rw-targets">
                        <h2 className="flex items-center gap-1.5 text-[13.5px] font-black text-[#fff6a8]"><Target size={15} />{t('targetTitle')}</h2>
                        <p className="mt-0.5 break-keep text-[11.5px] font-bold leading-4 text-white/65">{t('targetLead')}</p>
                        <ol className="mt-2 grid grid-cols-3 gap-1.5">
                          {targets.map((c, i) => (
                            <li key={c.idx} className="min-w-0">
                              <button type="button" aria-pressed={sel === c.idx} onClick={() => {
                                setSel(c.idx);
                                window.setTimeout(() => document.getElementById('rw-cell')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
                              }} className={`flex h-full w-full flex-col items-start gap-1 rounded-[10px] bg-black/40 px-2 py-2 text-left ring-1 transition hover:bg-black/60 ${sel === c.idx ? 'ring-2 ring-white/80' : 'ring-white/10'}`}>
                                <span className="flex w-full items-center gap-1 text-[11px] font-black">
                                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#fff36b] text-[10px] text-[#0b0b12]">{i + 1}</span>
                                  <span className="tracking-tight tabular-nums">{cellLabel(c.idx)}</span>
                                  <Swatch team={c.owner} size={15} className="ml-auto" />
                                </span>
                                <span className="flex w-full items-start gap-1 break-keep text-[10.5px] font-bold leading-[14px] text-white/65"><GameMark game={c.game} size={13} />{t(GAME_KEY[c.game])} {sizeText(c)}</span>
                                <span className="mt-auto break-keep text-[12.5px] font-black leading-4 text-white">{c.ms === null || !c.owner ? t('targetEmpty') : c.game === 'td' ? t('targetRooms', { n: c.ms + 1 }) : t('targetBeat', { time: formatClock(c.ms) })}</span>
                              </button>
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}
                    <div className="mb-1.5 flex justify-end">
                      <div className="inline-flex rounded-full bg-black/40 p-0.5 ring-1 ring-white/10" role="group" aria-label={t('viewLabel')}>
                        {(['icons', 'color'] as const).map((v) => (
                          <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                            className={`rounded-full px-2.5 py-1 text-[10.5px] font-black transition ${view === v ? 'bg-white/90 text-[#15121f]' : 'text-white/55 hover:text-white'}`}>{t(v === 'icons' ? 'viewIcons' : 'viewColor')}</button>
                        ))}
                      </div>
                    </div>
                    <RegionBoard cells={state.cells} myTeam={myTeam} open={user ? canTry : new Set()} sel={sel} onPick={(idx) => setSel(idx === sel ? null : idx)}
                      locale={locale} label={t('mapLabel')} emptyLabel={t('empty')} completeTitle={t('completeTitle')} completeLine={t('completeLine')} icons={view === 'icons'}
                      pt={pt} lines={state.teams.flatMap((s) => (s.lines ?? []).map((line) => ({ team: s.team, line })))} gameNames={Object.fromEntries(EIGHT.map((g) => [g, t(GAME_KEY[g])])) as Record<CellGame, string>} targets={targets.map((c) => c.idx)} />
                  </>
                )}
                {pt && <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] font-bold text-white/60" data-testid="rw-game-legend">
                  {(eight ? EIGHT : (['fog', 'slither', 'td'] as const)).map((g) => <span key={g} className="flex items-center gap-1"><GameMark game={g} size={14} />{t(GAME_KEY[g])}</span>)}
                  {eight && <span className="flex items-center gap-1 font-black text-[#ffd257]"><i className="grid h-4 w-4 place-items-center rounded-[4px] bg-[#5a3806] text-[9.5px] not-italic ring-1 ring-[#ffcf4a] shadow-[0_0_8px_rgba(255,190,60,.7)]">3</i>{t('legendHard')}</span>}
                  <span className="flex items-center gap-1"><span className="flex gap-[2px]">{[0, 1].map((k) => <i key={k} className="h-1.5 w-1.5 rounded-full bg-[#ffe9a8]" />)}</span>{t('legendPoints')}</span>
                  <span className="flex items-center gap-1"><i className="h-0.5 w-4 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,.9)]" />{t('legendLine', { len: LINE_LEN, bonus: LINE_BONUS })}</span>
                </p>}
                <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-white/45">
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-[2px] ring-[1.5px] ring-white shadow-[0_0_6px_rgba(255,255,255,.8)]" />{t('legendMine')}</span>
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-[2px] outline-dashed outline-1 outline-white/70" />{t('legendOpen')}</span>
                  <span className="flex items-center gap-1"><Crown size={10} className="text-[#ffd36b]" />{t('legendThrone', { score: state?.cells[THRONE]?.score ?? 3 })}</span>
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-[2px] outline-dashed outline-1 outline-[#ffd36b]" />{t('legendRetake')}</span>
                </p>
              </div>

              {/* the picked cell */}
              {cell && state && (() => {
                const team = teamOf(cell.owner);
                const why = reason(cell);
                return (
                  <div id="rw-cell" className="mx-auto mt-3 max-w-[520px] rounded-[12px] border border-white/12 bg-[#17161f] p-3" data-testid="rw-cell">
                    <div className="flex items-start gap-2.5">
                      <Swatch team={cell.owner} size={36} throne={cell.idx === THRONE} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black">{cell.idx === THRONE ? t('throneName') : t('cellName', { cell: cellLabel(cell.idx) })}
                          {pt
                            ? <span className="ml-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-white/55" data-testid="rw-cell-game"><GameMark game={cell.game} size={13} /><span>{t(GAME_KEY[cell.game])}{sizeText(cell) ? ` ${sizeText(cell)}` : ''}{cell.hard ? '' : ` · ${t('points', { n: cell.score })}`}</span></span>
                            : <span className="ml-1.5 text-[11px] font-bold text-white/45">{cell.dots - 1}×{cell.dots - 1} · {t(tierKey(cell.dots))}{cell.score > 1 ? ` · ${t('points', { n: cell.score })}` : ''}</span>}</p>
                        {cell.hard && <p className="mt-1"><HardChip /></p>}
                        <p className="mt-0.5 text-xs font-bold" style={{ color: team?.color ?? 'rgba(255,255,255,.55)' }}>{team ? teamName(team.id, locale) : t('empty')}</p>
                        {cell.ms === null && <p className="mt-0.5 text-[11.5px] text-white/60">{t('noRecord')}</p>}
                      </div>
                      {eight && <RegionHowTo game={cell.game} />}
                    </div>
                    {/* who holds it now: their stone, the record to beat, and when they took it */}
                    {cell.owner && cell.ms !== null && (() => {
                      const last = log?.idx === cell.idx ? log.rows[0] : undefined;
                      return <div className="mt-3 flex items-center gap-3 rounded-[10px] px-3 py-2.5" style={{ background: `${team?.color ?? '#ffffff'}1f`, boxShadow: `inset 0 0 0 1px ${team?.color ?? '#ffffff'}55` }} data-testid="rw-holder">
                        <Stone name={cell.holder ?? '·'} size={46} stone={cell.holder ? undefined : 'white'} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-black tracking-[0.14em] text-white/45">{t('holderLabel')}</p>
                          <p className="truncate text-[15px] font-black leading-tight">{cell.holder ?? t('hiddenName')}</p>
                          <p className="mt-0.5 text-[11.5px] text-white/60">{last ? `${ago(last.at, state.now, t)} · ${t(`kind_${last.kind}`)}` : '\u00a0'}
                            {cell.holderRetry && <span className="ml-1.5 rounded-full bg-[#ffd36b]/20 px-1.5 py-px text-[10px] font-black text-[#ffd36b]">{t('retakeTag')}</span>}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[10px] font-black tracking-[0.14em] text-white/45">{t('recordLabel')}</p>
                          <p className="font-mono text-[22px] font-black leading-none">{rec(cell.game, cell.ms)}</p>
                        </div>
                      </div>;
                    })()}
                    {cell.retry && <p className="mt-2.5 flex items-center gap-1.5 rounded-md bg-[#ffd36b]/12 px-2.5 py-2 text-[11.5px] font-bold text-[#ffd36b] ring-1 ring-[#ffd36b]/35" data-testid="rw-retake"><RotateCcw size={13} className="shrink-0" />{t('retakeNote')}</p>}
                    {why.ok ? (
                      <button type="button" disabled={starting} onClick={() => start(cell.idx)} className={`${BTN_ACCENT} mt-3 w-full py-3 text-sm`}>
                        {starting ? <Loader2 size={15} className="animate-spin" /> : <Swords size={15} />}{why.text}
                      </button>
                    ) : <p className="mt-2.5 break-keep rounded-md bg-black/30 px-2.5 py-2 text-center text-[11.5px] font-bold text-white/55">{why.text}</p>}
                    {cell.game === 'td'
                      ? <p className="mt-1.5 flex items-center justify-center gap-1 text-center text-[10.5px] font-bold text-[#ff9db0]/90"><InfinityIcon size={12} />{t('tdUnlimited')}</p>
                      : <p className="mt-1.5 text-center text-[10.5px] text-white/35">{t('oneTry')}</p>}
                    {why.ok && cell.game !== 'td' && <p className="mt-1.5 break-keep text-center text-[10.5px] font-bold text-[#ffd29a]/85" data-testid="rw-leave-rule-start">{t('playRule')}</p>}
                    {log?.idx === cell.idx && log.rows.length > 0 && (
                      <ol className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
                        {log.rows.map((row, i) => (
                          <li key={i} className="flex items-center gap-1.5 text-[11px]">
                            <Swatch team={row.team} size={15} />
                            <span className="min-w-0 flex-1 truncate"><b>{row.name ?? t('hiddenName')}</b> <span className="text-white/45">{t(`kind_${row.kind}`)}</span>{row.retry && <span className="ml-1 text-[10px] font-black text-[#ffd36b]">{t('retakeTag')}</span>}</span>
                            <span className="font-mono text-white/70">{rec(cell.game, row.ms)}</span>
                            <span className="w-12 text-right font-mono text-[10px] text-white/35">{ago(row.at, state.now, t)}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </section>
        {!playing && state && <AdBand tone="dark" className="pb-24 pt-40 lg:hidden" />}
        </div>
        {(tdRun || fogRun || boardRun || (run && board)) && <PlayAreaAd grid />}

        <aside className="flex flex-col gap-4" data-focus-hide={run ? '' : undefined}>
          {/* region standings */}
          <section className={PANEL}>
            <div className="flex items-center justify-between"><p className={PANEL_TITLE}>{t('standings')}</p><Trophy size={14} className="text-(--accent)" /></div>
            {!state ? <p className="mt-3 text-xs text-white/45">{t('loading')}</p> : (
              <ol className="mt-3 space-y-1">{state.teams.map((s, i) => {
                const tm = teamOf(s.team);
                return (
                  <li key={s.team} className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${s.team === myTeam ? 'bg-(--accent)/20 font-black' : 'bg-black/25'}`}>
                    <span className="w-4 font-mono text-white/45">{i + 1}</span>
                    <Swatch team={tm?.id ?? null} size={18} />
                    <span className="min-w-0 flex-1 truncate">{teamName(s.team, locale)}</span>
                    <span className="flex items-center gap-0.5 text-[10px] text-white/40"><Users size={10} />{s.members}</span>
                    {(s.bonus ?? 0) > 0 && <span className="rounded-full bg-[#ffe9a8]/15 px-1.5 py-px font-mono text-[10px] font-black text-[#ffe9a8]" title={t('bonusTitle')} data-testid="rw-bonus">{t('bonusChip', { n: s.bonus ?? 0 })}</span>}
                    <span className="w-12 text-right font-mono font-black">{t('points', { n: s.score })}</span>
                  </li>
                );
              })}</ol>
            )}
            <p className="mt-2 break-keep text-[10.5px] leading-4 text-white/40">{t('standingsNote')}</p>
          </section>

          {/* each region's MVPs */}
          {state && (
            <section className={PANEL}>
              <p className={PANEL_TITLE}>{t('mvpTitle')}</p>
              <div className="mt-2.5 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
                {TEAMS.map((tm) => (
                  <button key={tm.id} type="button" onClick={() => setMvpTeam(tm.id)} aria-pressed={shownMvp === tm.id}
                    className={`shrink-0 rounded-full px-2 py-1 text-[10.5px] font-black ring-1 ${shownMvp === tm.id ? 'text-black' : 'text-white/60 ring-white/15'}`}
                    style={shownMvp === tm.id ? { background: tm.color, boxShadow: 'none' } : undefined}>{locale === 'en' ? tm.short.en : tm.short.ko}</button>
                ))}
              </div>
              {(() => {
                const rows = state.mvp.filter((m) => m.team === shownMvp);
                return rows.length ? <ol className="mt-2 space-y-1">{rows.map((m, i) => (
                  <li key={i} className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${m.me ? 'bg-(--accent)/20 font-black' : 'bg-black/25'}`}>
                    {i === 0 ? <Crown size={13} className="text-[#ffcf3f]" /> : <span className="w-[13px] text-center font-mono text-white/45">{i + 1}</span>}
                    <span className="min-w-0 flex-1 truncate">{m.name ?? t('hiddenName')}</span>
                    <span className="font-mono">{t('cellsN', { n: m.n })}</span>
                  </li>
                ))}</ol> : <p className="mt-2 text-xs text-white/40">{t('mvpEmpty')}</p>;
              })()}
              <p className="mt-2 break-keep text-[10.5px] leading-4 text-white/40">{t('mvpNote')}</p>
            </section>
          )}

          {/* phones: one ad between the MVPs and last season. On desktop this column runs beside the board here (an ad
              would sit ~25px from the cells), so its only ad is the one after the rules. */}
          {!playing && state && <AdBand tone="dark" className="pb-24 pt-32 lg:hidden" />}

          {/* last season */}
          {state?.last && (
            <section className={PANEL}>
              <p className={PANEL_TITLE}>{t('lastTitle', { from: seasonLabel(state.last.season) })}</p>
              <p className="mt-2 flex items-center gap-2 text-sm font-black">
                <Trophy size={15} className="text-[#ffcf3f]" />{state.last.winner ? t('lastWinner', { team: teamName(state.last.winner, locale) }) : t('lastNoWinner')}
              </p>
              {state.last.throne && <p className="mt-1 text-xs text-white/60">{t('lastThrone', { name: state.last.throne, team: teamName(state.last.throne_team, locale) })}</p>}
              {state.last.winner && (state.last.champs ?? []).length > 0 && <p className="mt-1 text-xs text-white/60">{t('lastChamps', { names: (state.last.champs ?? []).map((c) => `${c.place}. ${c.name ?? t('hiddenName')}`).join(' · ') })}</p>}
              {state.last.kings.length > 0 && <ul className="mt-2 grid grid-cols-2 gap-1">{state.last.kings.map((k) => (
                <li key={k.team} className="flex min-w-0 items-center gap-1.5 rounded bg-black/25 px-2 py-1 text-[11px]"><Swatch team={k.team} size={15} /><span className="truncate font-bold">{k.name ?? t('hiddenName')}</span></li>
              ))}</ul>}
            </section>
          )}

          {/* rules */}
          <section id="rw-rules" className="scroll-mt-20 rounded-[14px] border border-(--accent)/25 bg-(--accent)/[.05] p-4">
            <p className={PANEL_TITLE}>{t('rulesTitle')}</p>
            {pt ? <>
              <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{(eight ? (['eightRule1', 'ptRule2', 'eightRule2', 'ptRule3'] as const) : (['ptRule1', 'ptRule2', 'ptRule3'] as const)).map((key, i) => <li key={key} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{t(key === 'ptRule3' && state?.season.edition === 'ny27' ? 'ny27Rule3' : key)}</span></li>)}</ol>
              {/* the games: sizes, points, how a cell is won */}
              <div className="mt-3 grid gap-1.5" data-testid="rw-rules-games">
                {eight && gamesOnMap(state?.cells ?? []).map((g) => (
                  <div key={g.game} className="flex items-center gap-2 rounded-[10px] bg-black/30 px-3 py-2 ring-1 ring-white/8">
                    <GameMark game={g.game} size={24} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-black" style={{ color: GAME_COLOR[g.game] }}>{t(GAME_KEY[g.game])} <span className="font-bold text-white/45">{t('cellsN', { n: g.n })}</span></span>
                      <span className="mt-1 flex flex-wrap gap-1">{g.sizes.map((z) => (
                        <span key={`${z.size}${z.score}`} className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-bold ${z.hard ? 'bg-[#ffcf4a]/20 text-[#ffdc7a] ring-1 ring-[#ffcf4a]/50' : 'bg-white/[.07] text-white/75'}`}>{z.size ? `${z.size} · ` : ''}{t('points', { n: z.score })}</span>
                      ))}</span>
                    </span>
                    <RegionHowTo game={g.game} />
                  </div>
                ))}
                {!eight && PT_GAMES.map((g) => (
                  <div key={g.game} className="rounded-[10px] bg-black/30 px-3 py-2.5 ring-1 ring-white/8">
                    <p className="flex items-center gap-1.5 text-[12.5px] font-black" style={{ color: GAME_COLOR[g.game] }}><GameMark game={g.game} size={15} />{t(g.name)}</p>
                    <p className="mt-1 flex flex-wrap gap-1">{g.sizes.map(([size, pts]) => (
                      <span key={size} className="rounded-full bg-white/[.07] px-2 py-0.5 font-mono text-[10.5px] font-bold text-white/75">{size ? `${size}×${size} · ` : ''}{t('points', { n: pts })}</span>
                    ))}</p>
                    <p className="mt-1 break-keep text-[11px] leading-4 text-white/55">{t(g.how, { n: TD_MIN_ROOMS })}</p>
                  </div>
                ))}
                <div className="rounded-[10px] bg-[#ffd36b]/[.08] px-3 py-2 ring-1 ring-[#ffd36b]/25">
                  <p className="flex items-center gap-1.5 text-[12px] font-black text-[#ffd36b]"><Crown size={13} />{eight && state ? t('eightThrone', { game: t(GAME_KEY[state.cells[THRONE].game]), size: sizeText(state.cells[THRONE]), n: state.cells[THRONE].score }) : t('ptThrone')}</p>
                </div>
              </div>
              {/* the line bonus, drawn */}
              <div className="mt-3 flex items-center gap-3 rounded-[10px] bg-black/30 px-3 py-2.5 ring-1 ring-white/8" data-testid="rw-rules-line">
                <svg viewBox="0 0 56 24" width={84} height={36} aria-hidden className="shrink-0">
                  {Array.from({ length: 10 }, (_, k) => { const x = 3 + (k % 5) * 10.5, y = 2 + Math.floor(k / 5) * 11; const on = k < 5; return <rect key={k} x={x} y={y} width={9} height={9} rx={1.6} fill={on ? '#ff1f6b' : '#2a2638'} fillOpacity={on ? 0.85 : 1} />; })}
                  <path d="M7.5 6.5H49.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="3 2" />
                </svg>
                <p className="min-w-0 break-keep text-[11.5px] font-bold leading-4 text-white/70"><b className="text-[#ffe9a8]">{t('ptLineTitle', { len: LINE_LEN, bonus: LINE_BONUS })}</b><br />{t('ptLineDesc', { len: LINE_LEN, bonus: LINE_BONUS })}</p>
              </div>
            </> : (
              <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{(['rule1', 'rule2', 'rule3', 'rule4', 'rule5'] as const).map((key, i) => <li key={key} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{t(key)}</span></li>)}</ol>
            )}
            <Link href="/icons" className="mt-3 flex items-center justify-between rounded-md bg-black/30 px-3 py-2 text-xs font-black text-white/70 hover:text-white">{t('iconsLink')}<ChevronRight size={14} /></Link>
          </section>
          {/* the page's last ad, after the rules (their icons link stays 150px+ away); on desktop the only one, in this
              column below the board's height, with room down to the footer */}
          {!playing && state && <AdBand tone="dark" className="pb-4 pt-36 lg:pb-40" />}
        </aside>
      </main>
      {howTo && <RegionHowToWindow game={howTo.game} onClose={closeHowTo} onStart={() => void start(howTo.idx)} />}
      {/* the pick is for good: one confirm, in the page (not the browser's) */}
      {confirming && pick && (() => {
        const tm = teamOf(pick);
        return <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="rw-confirm-title" onClick={() => !saving && setConfirming(false)} data-testid="rw-confirm">
          <div className="w-full max-w-md rounded-t-[22px] border border-white/12 bg-[#16141f] p-5 pb-7 text-center sm:rounded-[22px]" onClick={(e) => e.stopPropagation()}>
            <span className="mx-auto block h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <span className="mx-auto mt-4 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: `${tm?.color}44`, boxShadow: `inset 0 0 0 2px ${tm?.color}, 0 0 22px ${tm?.color}88` }}><Flag size={24} style={{ color: tm?.color }} /></span>
            <h2 id="rw-confirm-title" className="mt-3 break-keep text-lg font-black">{t('confirmTitle', { team: teamName(pick, locale) })}</h2>
            <p className="mx-auto mt-1.5 max-w-[300px] break-keep text-[12.5px] font-bold leading-5 text-[#ffd36b]">{t('confirmLock')}</p>
            <p className="mx-auto mt-1 max-w-[300px] break-keep text-[11.5px] leading-5 text-white/55">{t('confirmBody')}</p>
            {error && <p className="mt-2 text-xs font-bold text-[#ff8f8f]">{error}</p>}
            <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
              <button type="button" disabled={saving} onClick={() => setConfirming(false)} className={`${BTN} px-4 py-3`}>{t('confirmBack')}</button>
              <button type="button" disabled={saving} onClick={chooseTeam} className={`${BTN_ACCENT} py-3 text-sm`}>{saving ? <Loader2 size={15} className="animate-spin" /> : <Flag size={15} />}{t('confirmOk', { team: teamName(pick, locale) })}</button>
            </div>
          </div>
        </div>;
      })()}
      <style>{`.rw-news{animation:rw-news .45s ease-out}@keyframes rw-news{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.rw-news{animation:none}}`}</style>
    </div>
  );
}
