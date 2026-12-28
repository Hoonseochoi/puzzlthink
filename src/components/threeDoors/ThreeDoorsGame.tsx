"use client";

// 3개의 문: pick one of three doors, room after room, until the 헬 바둑알. The server draws the 헬 door when a door is
// picked (src/lib/threeDoors.ts); this page only shows it. A pick runs: tremble (light leaks from the seams) → the door
// opens its theme's way → the stone pops out → pass: the camera dives through the door into the next room / 헬: red
// light, the room shakes and the other two doors open to show what they hid.
//
// 퍼즐의 탑 floor (useTowerPlay, challenge {kind:'passes', count}): runs follow one another until one passes `count` rooms
// in a row or the floor's clock runs out. A 헬 ending starts the next run by itself (no result screen); the run that gets
// through room `count` ends there ('left', with its rooms) and the floor is judged on the server from td_runs.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowLeft, FastForward, Volume2, VolumeX } from 'lucide-react';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import GameBackLink from '@/components/ui/GameBackLink';
import PlayAreaAd from '@/components/PlayAreaAd';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import { checkNewIcons } from '../IconUnlock';
import { TowerBackLink, TowerClock, TowerTitle } from '@/components/puzzleTower/TowerHeaderBits';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import {
  type TdFinal, type TdMe, type TdRun, beaten, fmtOneIn, fmtPercent, oneIn, passedAt, tdLeave, tdMe, tdPick, tdStart, topPercent,
} from '@/lib/threeDoors';
import { Door, HellStoneArt, PutStone, TIER_COLOR, TdRoom, themeFor, type DoorTheme } from './TdArt';
import { TD_CSS } from './tdStyle';
import { tdCopy } from './copy';
import { buzz, playHell, playMilestone, playOpen, playPass, playPick, playWhoosh, setTdSound, tdSoundOn, unlockTdAudio } from './tdAudio';
import TdResult from './TdResult';

type Stage = 'idle' | 'pick' | 'open' | 'reveal' | 'zoom' | 'enter' | 'hell';
type Phase = 'loading' | 'play' | 'result' | 'error';

const FAST_KEY = 'puzzlthink_td_fast';
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, Math.max(0, ms)));
// Milliseconds at normal speed (빨리 감기 halves them). Shake waits for the server too.
const T = { shake: 220, open: 380, reveal: 330, zoom: 520, enter: 300, hell: 1500 };

function openSound(t: DoorTheme): 'creak' | 'hiss' | 'clank' | 'shimmer' {
  if (t.id === 'vault') return 'clank';
  if (t.id === 'neon' || t.id === 'scifi') return 'hiss';
  if (t.id === 'ice' || t.id === 'cosmic' || t.id === 'legend') return 'shimmer';
  return 'creak';
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(m.matches);
    sync();
    m.addEventListener('change', sync);
    return () => m.removeEventListener('change', sync);
  }, []);
  return reduced;
}

export default function ThreeDoorsGame() {
  const locale = useLocale();
  const en = locale === 'en';
  const c = tdCopy(en);
  const reduced = useReducedMotion();
  const tower = useTowerPlay();
  const towerGoal = tower?.challenge?.kind === 'passes' ? tower.challenge.count : null;
  const towerRef = useRef(tower);
  useLayoutEffect(() => { towerRef.current = tower; }, [tower]);
  // this floor's runs so far and the most rooms one of them passed (shown in the HUD; the server keeps its own count)
  const [floorRuns, setFloorRuns] = useState(0);
  const [floorBest, setFloorBest] = useState(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const [run, setRun] = useState<TdRun | null>(null);
  const [rooms, setRooms] = useState(0);
  const [stage, setStage] = useState<Stage>('enter');
  const [picked, setPicked] = useState<number | null>(null);
  const [hellDoor, setHellDoor] = useState<number | null>(null);
  const [roomKey, setRoomKey] = useState(0);
  const [fast, setFast] = useState(false);
  const [sound, setSound] = useState(true);
  const [toast, setToast] = useState<{ key: number; text: string; sub?: string; color: string } | null>(null);
  const [final, setFinal] = useState<TdFinal | null>(null);
  const [origin, setOrigin] = useState({ x: '50%', y: '50%' });
  const runRef = useRef<TdRun | null>(null);
  const stageRef = useRef<Stage>('enter');
  const meRef = useRef<TdMe | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const doorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const startedRef = useRef(false);
  const speed = reduced ? 0.6 : fast ? 0.5 : 1;

  useLayoutEffect(() => { stageRef.current = stage; }, [stage]);
  useLayoutEffect(() => { runRef.current = run; }, [run]);
  useFocusPlay(phase === 'play', false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- preferences read from this browser once */
    setSound(tdSoundOn());
    try { setFast(localStorage.getItem(FAST_KEY) === '1'); } catch { /* optional */ }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const begin = useCallback(async () => {
    setPhase('loading'); setStage('enter'); setPicked(null); setHellDoor(null); setFinal(null); setRooms(0);
    const [res, me] = await Promise.all([tdStart(), tdMe()]);
    meRef.current = me.data ?? null;
    if (!res.data || res.error) { setPhase('error'); return; }
    setRun(res.data); runRef.current = res.data;
    if (towerRef.current) setFloorRuns((n) => n + 1);
    setRoomKey((k) => k + 1);
    setPhase('play'); setStage('enter');
    window.setTimeout(() => { if (stageRef.current === 'enter') setStage('idle'); }, 520);
  }, []);

  // The run starts when the game opens; leaving the page ends it with the rooms it had (it counts as it stood).
  useEffect(() => {
    if (!startedRef.current) { startedRef.current = true; void begin(); }
    const leave = () => { const r = runRef.current; if (r && !r.over) { r.over = true; void tdLeave(r.run); } };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, [begin]);

  const theme = themeFor(rooms);
  const badgeRef = useRef(false);
  const showToast = (text: string, color: string, sub?: string) => setToast({ key: Date.now(), text, sub, color });

  const pick = useCallback(async (i: number) => {
    const r0 = runRef.current;
    if (!r0 || r0.over || stageRef.current !== 'idle' || towerRef.current?.over) return;
    unlockTdAudio(); playPick(); buzz(12);
    stageRef.current = 'pick';
    setPicked(i); setStage('pick');
    // the dive aims at the middle of the picked door's opening
    const scene = sceneRef.current?.getBoundingClientRect();
    const door = doorRefs.current[i]?.getBoundingClientRect();
    if (scene && door) setOrigin({ x: `${door.left - scene.left + door.width / 2}px`, y: `${door.top - scene.top + door.height * 0.6}px` });
    const t0 = performance.now();
    let res = await tdPick(r0.run, i);
    if (res.error === 'too_fast') { await sleep((res.data?.wait ?? 300) + 40); res = await tdPick(r0.run, i); }
    await sleep(T.shake * speed - (performance.now() - t0));
    const r = res.data;
    if (!r || (res.error && res.error !== 'over') || typeof r.pass !== 'boolean') {
      showToast(res.error === 'too_fast' ? c.tooFast : c.offline, '#ff8a8a');
      setPicked(null); setStage('idle');
      return;
    }
    const th = themeFor(r0.rooms);
    setStage('open'); playOpen(openSound(th));
    await sleep(T.open * speed * 0.55);
    setHellDoor(r.hell); setStage('reveal');
    if (r.pass) {
      playPass(r.rooms); buzz([16, 40, 16]);
      setRun(r); runRef.current = r;
      await sleep(T.reveal * speed);
      if (!reduced) playWhoosh();
      setStage('zoom');
      await sleep((reduced ? 220 : T.zoom) * speed);
      setRooms(r.rooms); setPicked(null); setHellDoor(null); setRoomKey((k) => k + 1); setStage('enter');
      const next = themeFor(r.rooms);
      const ms = passedAt(r.rooms);
      if (r.badge) { showToast(c.badge(r.rooms), '#7dffb0', `1/${fmtOneIn(oneIn(r.rooms), en)}`); playMilestone(); buzz([30, 40, 30, 40, 60]); badgeRef.current = true; }
      else if (next.id !== th.id) { showToast(`${c.zone} · ${next.name[en ? 'en' : 'ko']}`, TIER_COLOR[next.tier], next.tier); playMilestone(); buzz([20, 30, 20, 30, 40]); }
      else if (ms.length) { showToast(c.milestone(ms[ms.length - 1][en ? 'en' : 'ko']), '#ffd25e', `1/${fmtOneIn(oneIn(r.rooms), en)}`); playMilestone(); }
      await sleep(T.enter * speed);
      const tw = towerRef.current;
      if (tw && towerGoal !== null) {
        setFloorBest((b) => Math.max(b, r.rooms));
        if (r.rooms >= towerGoal && !tw.over) {
          // the floor's goal: end this run with its rooms and let the server judge the floor from its runs
          r.over = true; runRef.current = r;
          void tdLeave(r.run);
          tw.report({ result: 'win', me: r.rooms, detail: { runs: floorRuns, rooms: r.rooms } });
          return;
        }
      }
      setStage('idle');
    } else {
      playHell(); buzz([90, 50, 220]);
      setRun(r); runRef.current = r;
      setToast(null);
      setStage('hell');
      if (!towerRef.current) announceGameFinished(r.rooms > 0 ? 'win' : 'loss', T.hell);
      await sleep(T.hell * (reduced ? 0.7 : 1));
      const earned = r.badge === 'td-curse';
      if (earned) badgeRef.current = true;
      if (badgeRef.current) { badgeRef.current = false; checkNewIcons(900); } // the icon popup once the result is up
      if (towerRef.current) {
        // a tower floor: no result screen, the next run starts at room 1 while the clock allows
        setFloorBest((b) => Math.max(b, r.rooms));
        if (towerRef.current.over) return;
        showToast(c.towerAgain(r.rooms), '#ff8a8a');
        void begin();
        return;
      }
      const curse = typeof r.curse === 'number' && r.curseNeed ? { n: r.curse, need: r.curseNeed, have: !!r.curseHave || earned, earned } : null;
      setFinal({ run: r.run, rooms: r.rooms, ranked: r.ranked, recorded: r.recorded, picked: i, hell: r.hell, bestBefore: meRef.current?.best ?? null, curse });
      setPhase('result');
    }
  }, [c, en, reduced, speed, towerGoal, floorRuns, begin]);

  // the floor ended (judged, time up): the open run ends with the rooms it had, and no more picks
  useEffect(() => {
    if (!tower?.over) return;
    const r = runRef.current;
    if (r && !r.over) { r.over = true; void tdLeave(r.run); }
  }, [tower?.over]);

  // keys 1 2 3 / ← ↓ → pick a door
  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = { '1': 0, '2': 1, '3': 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[e.key];
      if (k !== undefined) { e.preventDefault(); void pick(k); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, pick]);

  const muted = 'text-white/60';
  const chip = 'border-white/12 bg-black/25';
  const header = (
    <header className="relative z-20 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-black/40 px-3 py-2 backdrop-blur md:px-6">
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
        <TowerBackLink><GameBackLink href="/three-doors" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted} hover:text-white`}><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink></TowerBackLink>
        <span className="h-5 w-px shrink-0 bg-white/15" />
        <div className="min-w-0 truncate">
          <TowerTitle /><span className="text-[15px] font-black tracking-[-0.03em] text-white sm:text-[18px]">{c.title}</span>
          <span className="ml-2 hidden text-[9px] font-bold tracking-[0.18em] text-[#ffcf7a]/75 sm:inline">{c.subtitle}</span>
        </div>
      </div>
      <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tower ? <TowerClock /> : <><GameUpdates game="three_doors" /><BugReport dark /><GameMusic game="three_doors" playing={phase === 'play'} /></>}
        <button type="button" aria-pressed={fast} aria-label={c.fast} title={c.fast}
          onClick={() => { const on = !fast; setFast(on); try { localStorage.setItem(FAST_KEY, on ? '1' : '0'); } catch { /* optional */ } }}
          className={`flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-black ${fast ? 'border-[#ffcf7a]/60 bg-[#ffcf7a]/15 text-[#ffcf7a]' : `${chip} ${muted}`}`}><FastForward size={14} /><span className="hidden sm:inline">{c.fast}</span></button>
        <button type="button" aria-label={c.sound} title={c.sound} onClick={() => { const on = !sound; setSound(on); setTdSound(on); if (on) { unlockTdAudio(); playPick(); } }}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        {!tower && <LanguageSwitcher compact dark />}
      </div>
    </header>
  );

  const doorState = (i: number): 'idle' | 'pick' | 'open' => {
    if (stage === 'hell') return 'open';
    if (picked !== i) return 'idle';
    if (stage === 'pick') return 'pick';
    return stage === 'open' || stage === 'reveal' || stage === 'zoom' ? 'open' : 'idle';
  };
  const odds = oneIn(rooms);
  const beat = beaten(rooms);

  const stageBox = (
    <div className={`td-stage relative flex min-h-[calc(100svh-56px)] flex-col text-white md:min-h-[680px] ${stage === 'hell' && !reduced ? 'td-quake' : ''}`}
      data-fast={fast || undefined} style={{ '--td-light': theme.light } as React.CSSProperties}>
      <style>{TD_CSS}</style>
      <div ref={sceneRef} className="td-scene absolute inset-0" data-zoom={stage === 'zoom' && !reduced ? '' : undefined} style={{ '--ox': origin.x, '--oy': origin.y } as React.CSSProperties}>
        <TdRoom theme={theme} />
        <div key={roomKey} className={`absolute inset-x-0 top-[33%] mx-auto grid w-full max-w-[560px] grid-cols-3 lg:max-w-[840px] items-end gap-[1.5%] px-[1.5%] sm:top-[24%] sm:gap-[4.5%] sm:px-[6%] ${stage === 'enter' ? 'td-enter' : ''}`}>
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" ref={(el) => { doorRefs.current[i] = el as unknown as HTMLDivElement; }}
              onClick={() => void pick(i)} disabled={phase !== 'play' || stage !== 'idle'}
              aria-label={`${c.room(rooms + 1)} · ${['1', '2', '3'][i]}`}
              className="group relative block w-full touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default">
              <div className={stage === 'enter' ? 'td-in' : ''} style={stage === 'enter' ? { animationDelay: `${i * 60 * speed}ms` } : undefined}>
                <div className="transition-transform duration-200 group-hover:-translate-y-1 group-active:scale-[0.97]">
                  <Door theme={theme} v={i} state={doorState(i)} dim={picked !== null && picked !== i && stage !== 'hell'}
                    reveal={stage === 'hell' || (picked === i && (stage === 'reveal' || stage === 'zoom'))}
                    delay={stage === 'hell' && i !== picked ? 260 + (i === 2 || picked === 2 && i === 1 ? 160 : 0) : 0}
                    inside={hellDoor === null ? null : (
                      <div className="relative w-[64%]">
                        <span className="td-burst" />
                        {i === hellDoor ? <HellStoneArt size={200} className={`relative h-auto w-full ${stage === 'hell' && i === picked ? 'td-hellrise' : ''}`} /> : <PutStone size={200} className="relative h-auto w-full" />}
                      </div>
                    )} />
                </div>
              </div>
              {/* on a pass, what stood behind the other two doors */}
              {hellDoor !== null && picked !== null && i !== picked && stage !== 'hell' && (
                <div className="td-peek" data-on={stage === 'reveal' || stage === 'zoom' ? '' : undefined}>
                  {i === hellDoor ? <HellStoneArt size={60} className="h-auto w-full drop-shadow-[0_0_8px_rgba(255,40,70,.8)]" /> : <PutStone size={60} className="h-auto w-full opacity-90" />}
                </div>
              )}
              <span className={`mt-2 block text-center font-mono text-[11px] font-black tracking-[0.2em] ${picked === i ? 'text-white' : 'text-white/35'}`}>{i + 1}</span>
            </button>
          ))}
        </div>
      </div>
      {/* wide screens: the room's floor fades into the page instead of ending in a hard edge */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-44 bg-gradient-to-b from-transparent to-[#07060a] md:block" />
      <div className="td-flash" data-on={stage === 'zoom' ? '' : undefined} style={{ '--ox': origin.x, '--oy': origin.y } as React.CSSProperties} />
      <div className="td-red" data-on={stage === 'hell' ? '' : undefined} />

      {/* HUD (the shadow keeps it readable on the bright rooms) */}
      <div className="relative z-10 flex items-start justify-between gap-3 px-4 pt-4 [text-shadow:0_1px_3px_rgba(0,0,0,.85),0_0_12px_rgba(0,0,0,.55)] sm:px-6">
        <div>
          <p className="font-mono text-[10px] font-black tracking-[0.3em] text-white/70">{c.roomShort}</p>
          <p key={`r${rooms}`} className="td-tick text-[46px] font-black leading-none tracking-[-0.04em] drop-shadow-[0_2px_12px_rgba(0,0,0,.6)] sm:text-[56px]">{rooms + 1}</p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-black tracking-[0.06em] backdrop-blur-sm" style={{ color: TIER_COLOR[theme.tier] }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: TIER_COLOR[theme.tier] }} />{theme.name[en ? 'en' : 'ko']} · {theme.tier}
          </p>
          {towerGoal !== null && (
            <div data-testid="td-tower-hud" className="mt-2 w-[150px] rounded-xl border border-[#f5c451]/35 bg-black/60 px-2.5 py-1.5 backdrop-blur-sm">
              <p className="flex items-baseline justify-between text-[10px] font-black text-[#ffe9a8]"><span>{c.towerGoal(towerGoal)}</span><span className="font-mono">{Math.min(rooms, towerGoal)}/{towerGoal}</span></p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[linear-gradient(90deg,#ffe9a8,#f5b83d)] transition-[width] duration-300" style={{ width: `${(Math.min(rooms, towerGoal) / towerGoal) * 100}%` }} /></div>
              <p className="mt-1 text-[10px] font-bold text-white/65">{c.towerStat(floorRuns, floorBest)}</p>
            </div>
          )}
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-white/75">{c.oddsHere}</p>
          <p key={`o${rooms}`} className="td-tick text-[30px] font-black leading-tight tracking-[-0.03em] text-[#ffe27a] drop-shadow-[0_0_14px_rgba(255,210,90,.45)] sm:text-[36px]">
            {rooms === 0 ? '100%' : c.oneIn(fmtOneIn(odds, en))}
          </p>
          {rooms > 0 && <p className="text-[11px] font-black text-white/70">{c.top(fmtPercent(topPercent(rooms)))}</p>}
          {beat && <p className="mt-1 max-w-[170px] text-[10px] font-bold leading-snug text-white/75">{c.beat(beat[en ? 'en' : 'ko'], fmtOneIn(beat.x, en))}</p>}
        </div>
      </div>

      {/* on a tower floor the goal card sits where the toast goes: the toast drops under the doors */}
      {toast && (
        <div key={toast.key} className={`td-toast pointer-events-none absolute left-1/2 ${tower ? 'bottom-[17%]' : 'top-[19%]'} z-30 whitespace-nowrap rounded-2xl border bg-black/70 px-4 py-2 text-center shadow-2xl backdrop-blur`}
          style={{ borderColor: `${toast.color}88`, boxShadow: `0 0 30px ${toast.color}55` }} onAnimationEnd={() => setToast(null)}>
          <p className="text-sm font-black" style={{ color: toast.color }}>{toast.text}</p>
          {toast.sub && <p className="font-mono text-[10px] font-black tracking-[0.2em] text-white/60">{toast.sub}</p>}
        </div>
      )}

      <div className="relative z-10 mt-auto px-4 pb-6 text-center">
        {phase === 'loading' && <p className="td-pulse text-sm font-bold text-white/70">{c.loading}</p>}
        {phase === 'error' && (
          <div className="mx-auto max-w-xs rounded-2xl bg-black/60 p-4">
            <p className="text-sm font-bold">{c.offline}</p>
            <button type="button" onClick={() => void begin()} className="mt-3 rounded-full bg-white px-5 py-2 text-sm font-black text-black">{c.again}</button>
          </div>
        )}
        {phase === 'play' && stage !== 'hell' && (
          <>
            <p className={`text-[17px] font-black tracking-[-0.02em] transition-opacity ${stage === 'idle' ? 'opacity-100' : 'opacity-40'}`}>{c.pick}</p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-bold text-white/55">
              <PutStone size={16} />×2 <span className="text-white/25">·</span> <HellStoneArt size={16} />×1
            </p>
          </>
        )}
        {stage === 'hell' && <p className="td-big text-[22px] font-black text-[#ff5a74] drop-shadow-[0_0_18px_rgba(255,30,60,.7)]">{c.hellTitle}</p>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#07060a] text-white">
      {header}
      {phase === 'result' && final ? (
        <TdResult final={final} theme={theme} onAgain={() => void begin()} />
      ) : stageBox}
      {phase !== 'result' && <PlayAreaAd grid side={false} bar="#040406" />}
    </div>
  );
}
