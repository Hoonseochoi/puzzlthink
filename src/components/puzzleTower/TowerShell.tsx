'use client';

// 퍼즐의 탑: one floor, from "ready" to the verdict. The page (/puzzle-tower/play/<game>) renders the floor's game as
// `children` (none for the logic floors, played on TowerLogicPlayer here). The shell:
//   - asks the server for the next floor (tower_start) when the player presses start: a fresh board or game every time,
//     and the clock runs from that moment;
//   - gives the game the floor (TowerContext) and takes its one report;
//   - sends it to be judged (tower_finish_*), and shows the clear (with the milestone celebrations) or the fail;
//   - ends the attempt when the page is left (tower_abandon): there is no resuming a floor.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Loader2, Lock, Play, Sparkles, Target } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { checkNewIcons } from '@/components/IconUnlock';
import { armGame, type GameId } from '@/lib/stats';
import { watchToken } from '@/lib/keepaliveRpc';
import { type TowerAttempt, type TowerMe, type TowerResult, towerAbandon, towerAbandonKeepalive, towerFinishClient, towerFinishPool, towerFinishRef, towerMe, towerStart } from '@/lib/puzzleTower/api';
import { type TowerBoard, buildTowerBoard } from '@/lib/puzzleTower/boards';
import { GAME_COLOR, NAME_KEY, type TowerFloor, TOWER_TOP, bandOf, floorOf, isPoolGame, towerSlug } from '@/lib/puzzleTower/floors';
import { BAND_COLOR, BAND_NAME, challengeText, clockText, floorFeel, floorLine } from '@/lib/puzzleTower/floorText';
import { TowerContext, type TowerOutcome, type TowerPlay } from '@/lib/puzzleTower/towerContext';
import { TowerClock } from './TowerHeaderBits';
import TowerLogicPlayer, { type TowerStep } from './TowerLogicPlayer';
import TowerSky from './TowerSky';
import TowerResultView from './TowerResultView';
import { refreshTowerBorders } from './TowerBorder';

type Phase = 'loading' | 'signin' | 'top' | 'ready' | 'starting' | 'play' | 'judging' | 'result';
type Live = TowerAttempt & { deadlineAt: number; t0: number; board: TowerBoard | null };

const sleep = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms));

const COPY = {
  ko: {
    signin: '로그인하면 탑에 오를 수 있어요', signinSub: '층 기록과 랭킹은 계정에 저장돼요.', signinBtn: 'Google로 로그인',
    start: '도전 시작', starting: '층을 준비하는 중…', back: '퍼즐의 탑', tries: (n: number) => `이 층 도전 ${n}회째`,
    rules: ['힌트·정답 보기 없음', '나가면 그 층은 실패', '도전마다 새 판'], limit: '제한 시간', challenge: '도전 과제',
    judging: '판정 중…', top: '정상에 올랐어요!', topSub: '100층을 모두 넘었어요. 랭킹에서 이름을 확인하세요.', toTower: '탑으로',
    errors: { pool_empty: '이 층의 판을 준비하고 있어요. 잠시 후 다시 시도해 주세요.', not_next: '층 정보가 바뀌었어요. 탑에서 다시 시작해 주세요.', no_profile: '닉네임을 먼저 정해 주세요.', other: '층을 시작하지 못했어요. 다시 시도해 주세요.' },
    timeUp: '시간 초과', floor: '층',
  },
  en: {
    signin: 'Sign in to climb the tower', signinSub: 'Your floor and ranking are saved to your account.', signinBtn: 'Sign in with Google',
    start: 'Start', starting: 'Preparing the floor…', back: 'Puzzle Tower', tries: (n: number) => `Attempt ${n} on this floor`,
    rules: ['No hints or answers', 'Leaving fails the floor', 'A new board every try'], limit: 'Time limit', challenge: 'Challenge',
    judging: 'Judging…', top: 'You reached the top!', topSub: 'All 100 floors cleared. Find your name in the ranking.', toTower: 'Back to the tower',
    errors: { pool_empty: 'This floor’s boards are being prepared. Try again in a moment.', not_next: 'Your floor changed. Start again from the tower.', no_profile: 'Choose a nickname first.', other: 'Could not start the floor. Please try again.' },
    timeUp: 'Time up', floor: 'F',
  },
};

export default function TowerShell({ slug, children }: { slug: string; children?: ReactNode }) {
  const en = useLocale() === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const tc = useTranslations('Common');
  const auth = useAuth();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('loading');
  const [me, setMe] = useState<TowerMe | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [over, setOver] = useState(false);
  const [result, setResult] = useState<(TowerResult & { timeUp?: boolean }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const liveRef = useRef<Live | null>(null);
  const overRef = useRef(false);

  const floorNo = me ? me.best + 1 : null;
  const floor = floorNo ? floorOf(floorNo) : null;

  // Who I am on the tower, and so which floor is next. A link to another game's page goes to the right one.
  const loadMe = useCallback(async () => {
    const { data } = await towerMe();
    const m = data ?? { best: 0, reached_at: null, attempts: 0, clears: 0, border_off: false, rank: null, climbers: 0, nickname: null, stone: null, tries_here: 0, last: null };
    setMe(m);
    if (m.best >= TOWER_TOP) { setPhase('top'); return m; }
    const f = floorOf(m.best + 1);
    if (f && towerSlug(f.game) !== slug) { router.replace(`/puzzle-tower/play/${towerSlug(f.game)}`); return m; }
    setPhase('ready');
    return m;
  }, [router, slug]);

  useEffect(() => {
    if (!auth.ready) return;
    if (!auth.user) { setPhase('signin'); return; } // eslint-disable-line react-hooks/set-state-in-effect -- signed-out gate
    watchToken();
    loadMe();
  }, [auth.ready, auth.user, loadMe]);

  // Leaving the page (or this component) while a floor is running ends it: the floor is not cleared.
  useEffect(() => {
    const leave = () => {
      const l = liveRef.current;
      if (!l || overRef.current) return;
      overRef.current = true;
      towerAbandonKeepalive(l.attempt);
      towerAbandon(l.attempt);
    };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, []);

  const finishWith = useCallback((res: TowerResult & { timeUp?: boolean }) => {
    setResult(res);
    setPhase('result');
    if (res.ok) {
      if (res.icon) checkNewIcons(2600);
      if (res.border) refreshTowerBorders();
      setMe((m) => (m ? { ...m, best: res.best, rank: res.rank, tries_here: 0 } : m));
    } else setMe((m) => (m ? { ...m, tries_here: m.tries_here + 1 } : m));
  }, []);

  /** Sends the floor's end to be judged. Server-run and client games may need a moment for their own save to land. */
  const judge = useCallback(async (l: Live, outcome: TowerOutcome | null, steps?: TowerStep[], clock?: number, timeUp = false) => {
    setPhase('judging');
    let res: TowerResult | null = null;
    if (l.kind === 'pool') {
      res = (await towerFinishPool(l.attempt, steps ?? [], clock ?? 0)).data;
    } else if (l.kind === 'client') {
      const o = outcome ?? { result: 'loss' as const, detail: { timeUp: true } };
      for (let i = 0; i < 10 && !res; i++) {
        const { data } = await towerFinishClient(l.attempt, { ...o, detail: { ...o.detail, timeUp } }, i === 9);
        if (data && 'wait' in data) { await sleep(1500); continue; }
        if (!data) { await sleep(1200); continue; }
        res = data;
      }
    } else {
      for (let i = 0; i < 14 && !res; i++) {
        const { data, error: err } = await towerFinishRef(l.attempt);
        if (data) { res = data; break; }
        if (err && !err.includes('not_over')) break;
        await sleep(1500);
      }
    }
    finishWith(res ? { ...res, timeUp: timeUp && !res.ok } : { ok: false, floor: l.floor, why: 'error', best: me?.best ?? 0, timeUp });
  }, [finishWith, me?.best]);

  const report = useCallback((outcome: TowerOutcome) => {
    const l = liveRef.current;
    if (!l || overRef.current) return;
    overRef.current = true; setOver(true);
    judge(l, outcome);
  }, [judge]);

  // The clock: at the deadline the floor ends (a server-run game is ended by the server, when asked).
  const stepsRef = useRef<{ steps: TowerStep[]; clock: number }>({ steps: [], clock: 0 });
  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => {
      const l = liveRef.current;
      if (!l || overRef.current || Date.now() < l.deadlineAt + 400) return;
      overRef.current = true; setOver(true);
      judge(l, null, stepsRef.current.steps, performance.now() - l.t0, true);
    }, 300);
    return () => window.clearInterval(id);
  }, [phase, judge]);

  const start = async () => {
    if (!floorNo || phase === 'starting') return;
    setPhase('starting'); setError(null); setResult(null);
    const { data, error: err } = await towerStart(floorNo);
    if (!data) {
      const key = (['pool_empty', 'not_next', 'no_profile'] as const).find((k) => err?.includes(k)) ?? 'other';
      setError(c.errors[key]); setPhase('ready');
      if (key === 'not_next') loadMe();
      return;
    }
    armGame(data.game as GameId);
    const t0 = performance.now();
    const deadlineAt = Date.now() + data.limit_ms;
    await sleep(30); // let the loading state paint before a big board is built
    const board = data.kind === 'pool' && isPoolGame(data.game) && data.seed !== null ? buildTowerBoard(data.game, data.size ?? 0, Number(data.seed)) : null;
    const l: Live = { ...data, deadlineAt, t0, board };
    liveRef.current = l; overRef.current = false; stepsRef.current = { steps: [], clock: 0 };
    setLive(l); setOver(false); setPhase('play');
  };

  const ctx: TowerPlay | null = useMemo(() => (live ? {
    floor: live.floor, game: live.game, level: live.level ?? undefined, size: live.size ?? undefined, limitSec: Math.round(live.limit_ms / 1000),
    deadlineAt: live.deadlineAt, challenge: live.challenge ?? undefined, attempt: live.attempt, ref: live.ref, over, report,
  } : null), [live, over, report]);

  const next = () => {
    const f = floorOf((me?.best ?? 0) + 1);
    liveRef.current = null; setLive(null); setResult(null);
    if (!f) { setPhase('top'); return; }
    if (towerSlug(f.game) !== slug) router.push(`/puzzle-tower/play/${towerSlug(f.game)}`);
    else setPhase('ready');
  };
  const retry = () => { liveRef.current = null; setLive(null); setResult(null); setPhase('ready'); };

  const accent = floor ? GAME_COLOR[floor.game] : '#f5c451';
  const playing = (phase === 'play' || phase === 'judging' || phase === 'result') && live;

  return (
    <TowerContext.Provider value={playing ? ctx : null}>
      <div className="relative min-h-screen bg-[#090c2a] pb-24 text-[#eef0f6]" style={{ ['--accent' as string]: accent, ['--accent-ink' as string]: '#0b0b0e' }}>
        <TowerSky fade />
        {playing && live ? (
          <div key={live.attempt} className="relative">
            {live.kind === 'pool' && live.board ? (
              <div className="mx-auto max-w-3xl px-4 pt-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Link href="/puzzle-tower" className="flex items-center gap-1.5 text-sm font-bold text-white/70 hover:text-white"><ArrowLeft size={17} />{c.back}</Link>
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="rounded-md bg-[linear-gradient(135deg,#ffe9a8,#f5b83d)] px-1.5 py-0.5 font-mono text-[11px] font-black text-[#3b2604]">{live.floor}F</span>
                    <span className="truncate text-sm font-black">{tc(NAME_KEY[live.game])}</span>
                    {live.challenge && <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#ffe9a8] sm:inline">{challengeText(live.challenge, Math.round(live.limit_ms / 1000), en)}</span>}
                  </div>
                  <TowerClock />
                </div>
                <TowerLogicPlayer
                  board={live.board} startedAt={live.t0} nomiss={live.challenge?.kind === 'nomiss'} over={over}
                  onSolved={(steps, clock) => { stepsRef.current = { steps, clock }; if (!overRef.current) { overRef.current = true; setOver(true); judge(live, null, steps, clock); } }}
                  onMiss={(steps, clock) => { stepsRef.current = { steps, clock }; if (!overRef.current) { overRef.current = true; setOver(true); judge(live, null, steps, clock); } }}
                />
              </div>
            ) : (
              <>
                {/* a score floor: the game shows its own score, the tower keeps the target above it (not over the board) */}
                {live.challenge?.kind === 'score' && (
                  <div data-testid="tower-score-goal" className="relative flex justify-center px-4 pt-2">
                    <span className="flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[12px] font-black text-[#ffe9a8] ring-1 ring-[#f5c451]/45">
                      <Target size={13} />{live.floor}F · {en ? `Target ${live.challenge.points}+` : `목표 ${live.challenge.points}점 이상`}
                    </span>
                  </div>
                )}
                {/* a 3개의 문 floor: the goal above the game (the game shows the runs and the best so far in its HUD) */}
                {live.challenge?.kind === 'passes' && (
                  <div data-testid="tower-passes-goal" className="relative flex justify-center px-4 pt-2">
                    <span className="flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[12px] font-black text-[#ffe9a8] ring-1 ring-[#f5c451]/45">
                      <Target size={13} />{live.floor}F · {en ? `Goal: ${live.challenge.count} rooms in a row` : `목표 ${live.challenge.count}회 연속 통과`}
                    </span>
                  </div>
                )}
                {children}
              </>
            )}
          </div>
        ) : (
          <ReadyView phase={phase} floor={floor} me={me} error={error} onStart={start} onSignIn={auth.signIn} />
        )}

        {phase === 'judging' && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
            <span className="flex items-center gap-2 rounded-full bg-black/80 px-4 py-2 text-sm font-bold text-[#ffe9a8] ring-1 ring-[#f5c451]/40"><Loader2 size={16} className="animate-spin" />{c.judging}</span>
          </div>
        )}
        {phase === 'result' && result && live && (
          <TowerResultView result={result} floor={live.floor} nickname={me?.nickname ?? auth.nickname ?? ''} stone={me?.stone ?? null} onNext={next} onRetry={retry} />
        )}
      </div>
    </TowerContext.Provider>
  );
}

/** Before a floor: what it is, how it is judged, and the start button. */
function ReadyView({ phase, floor, me, error, onStart, onSignIn }: {
  phase: Phase; floor: TowerFloor | null; me: TowerMe | null; error: string | null; onStart: () => void; onSignIn: () => void;
}) {
  const en = useLocale() === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const tc = useTranslations('Common');
  if (phase === 'loading' || (phase === 'ready' && !floor)) {
    return <div className="relative flex min-h-[70vh] items-center justify-center text-white/50"><Loader2 className="animate-spin" /></div>;
  }
  if (phase === 'signin') {
    return (
      <div className="relative mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f5c451]/15 text-[#f5c451]"><Lock size={24} /></span>
        <p className="text-xl font-black">{c.signin}</p>
        <p className="text-sm text-white/55">{c.signinSub}</p>
        <button type="button" onClick={onSignIn} className="mt-2 rounded-full bg-[#f5c451] px-6 py-3 text-sm font-black text-[#1a1204]">{c.signinBtn}</button>
        <Link href="/puzzle-tower" className="text-xs font-bold text-white/50 underline">{c.toTower}</Link>
      </div>
    );
  }
  if (phase === 'top') {
    return (
      <div className="relative mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <Sparkles size={40} className="text-[#ffe9a8]" />
        <p className="text-2xl font-black">{c.top}</p>
        <p className="text-sm text-white/60">{c.topSub}</p>
        <Link href="/puzzle-tower" className="mt-2 rounded-full bg-[#f5c451] px-6 py-3 text-sm font-black text-[#1a1204]">{c.toTower}</Link>
      </div>
    );
  }
  if (!floor) return null;
  const band = bandOf(floor.floor);
  const name = tc(NAME_KEY[floor.game]);
  const ch = challengeText(floor.challenge, floor.limitSec, en);
  return (
    <div className="relative mx-auto max-w-lg px-5 pt-5">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,color-mix(in_srgb,var(--accent)_28%,transparent),transparent_70%)]" />
      <Link href="/puzzle-tower" className="relative flex items-center gap-1.5 text-sm font-bold text-white/70 hover:text-white"><ArrowLeft size={17} />{c.back}</Link>
      <div data-testid="tower-ready" className="relative mt-6 overflow-hidden rounded-[22px] border border-[#f5c451]/25 bg-[linear-gradient(180deg,#171d52,#0b0e2c)] p-6 text-center shadow-[0_0_60px_-20px_#f5c45166]">
        <p className="text-[11px] font-black tracking-[0.3em]" style={{ color: BAND_COLOR[band] }}>{BAND_NAME[en ? 'en' : 'ko'][band].toUpperCase()}{floor.boss ? ' · BOSS' : ''}</p>
        <p className="mt-1 bg-[linear-gradient(180deg,#fff6d6,#f5c451_55%,#b77b16)] bg-clip-text font-black tabular-nums text-transparent" style={{ fontSize: 72, lineHeight: 1 }}>{floor.floor}<span className="text-3xl">F</span></p>
        <p className="mt-3 text-2xl font-black" style={{ color: 'var(--accent)' }}>{name}</p>
        <p className="mt-1 text-sm font-bold text-white/80">{floorLine(floor, name, en)}</p>
        <p className="mt-2 break-keep text-[13px] text-white/55">{floorFeel(floor, en)}</p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-left">
          <div className="rounded-xl bg-white/[0.05] px-3 py-2"><p className="text-[10px] font-bold text-white/45">{c.limit}</p><p className="font-mono text-base font-black text-[#ffe9a8]">{clockText(floor.limitSec, en)}</p></div>
          <div className="rounded-xl bg-white/[0.05] px-3 py-2"><p className="text-[10px] font-bold text-white/45">{c.challenge}</p><p className="text-sm font-black">{ch ?? '—'}</p></div>
        </div>
        <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
          {c.rules.map((r) => <li key={r} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-white/60">{r}</li>)}
        </ul>
        {error && <p className="mt-3 break-keep text-sm font-bold text-[#ff8f8f]">{error}</p>}
        <button type="button" onClick={onStart} disabled={phase === 'starting'} data-testid="tower-start"
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-base font-black text-[#2a1903] shadow-[0_8px_30px_-8px_#f5b83d] disabled:opacity-60">
          {phase === 'starting' ? <><Loader2 size={18} className="animate-spin" />{c.starting}</> : <><Play size={18} />{c.start}</>}
        </button>
        {me && me.tries_here > 0 && <p className="mt-2 text-[11px] font-bold text-white/40">{c.tries(me.tries_here + 1)}</p>}
      </div>
    </div>
  );
}
