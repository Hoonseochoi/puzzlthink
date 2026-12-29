"use client";

// 퍼즐띵크 큐브 연습: the player's own cube, no clock pressure and no sign-in. GUIDE ON reads the cube (src/lib/cube/guide.ts)
// and shows the shape to aim for, the pieces that matter and the next swipe, and follows whatever the player really does.
// `today`: today's cube again as the challenge dealt it (once the day's tries are used up), never a practice best.
import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleHelp, Eye, Loader2, RotateCcw, RotateCw, Settings2, Shuffle, Undo2, X } from 'lucide-react';
import { announceGameFinished } from '@/lib/gameFinished';
import { applied, cubieKind, invMove, mergedLength, moveInView, moveName, parseMoves, randomMoves, solvedCube, type Cube, type Move } from '@/lib/cube/engine';
import { cubeDayLabel } from '@/lib/cube/daily';
import { useLocale } from 'next-intl';
import { FORMULAS, GuideRun, STAGES, stageOf, type Act, type Step } from '@/lib/cube/guide';
import { GOAL } from '@/lib/cube/goals';
import { countCubePlay, fmtCube, readPracticeBest, savePracticeBest, type CubeSettings } from '@/lib/cubeApi';
import CubeStage, { type CubeCtl } from './CubeStage';
import { CubePicture, seenFrom } from './CubeArt';
import { Brand, CubeScreen, Dot, Sheet, TOUCH_ONLY, useFoot, useShort } from './CubeScreen';
import { SwipeHint, ZoneLines, swipeOf } from './CubeHints';
import { tune } from './cubeSound';
import type { CubeT } from './CubeChallenge';
import GameReviews from '@/components/reviews/GameReviews';

type Kind = 'few' | 'last' | 'full' | 'today';
const KINDS: Kind[] = ['few', 'last', 'full'];
/** Turns that mix the yellow layer only and leave the other two whole: the guide's own last-layer formulas, in any order. */
function lastLayerMix(): Move[] {
  const algs = [FORMULAS.yellowCross, FORMULAS.yellowEdges, FORMULAS.yellowPlaces].map(parseMoves), v = GOAL.yfaces.view, any = (n: number) => Math.floor(Math.random() * n);
  for (;;) {
    const ms = Array.from({ length: 5 }, () => [...algs[any(3)].map((m) => moveInView(v, m)), moveInView(v, any(3))]).flat();
    if (stageOf(applied(solvedCube(), ms)) !== null) return ms;
  }
}

type Guide = { step: Step; act: Act | null; left: number; pos: number; stray: boolean };

export default function CubePractice({ t, settings, guideOn, today = null, onClose, onHelp, onSettings, blocked, onChallenge }: {
  t: CubeT; settings: CubeSettings; guideOn: boolean; today?: { cube: Cube; day: string } | null; onClose: () => void; onHelp: () => void; onSettings: () => void;
  /** a window of the page is open over the cube */
  blocked: boolean; onChallenge: () => void;
}) {
  const en = useLocale() === 'en';
  const [kind, setKind] = useState<Kind>(today ? 'today' : 'full');
  const kinds: Kind[] = today ? ['today', ...KINDS] : KINDS;
  const [mixing, setMixing] = useState(true);
  const [picking, setPicking] = useState(false);
  const [guided, setGuided] = useState(guideOn);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [done, setDone] = useState<{ ms: number; turns: number; helped: boolean; best: boolean } | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [byKeys, setByKeys] = useState(false);
  const ctl = useRef<CubeCtl>(null), clock = useRef<HTMLSpanElement>(null);
  const play = useRef({ run: null as GuideRun | null, log: [] as Move[], t0: 0, on: false, helped: guideOn, mixed: false, quiet: false, id: 0 });
  const guidedRef = useRef(guideOn), keysRef = useRef(false);

  /** Reads the guide again and shows it: pieces lit, the next layer leaning, the swipe over the cube. */
  const show = useCallback(() => {
    const c = ctl.current, p = play.current;
    if (!c) return;
    if (!guidedRef.current || !p.run?.step) { c.nudge(null); c.glow(null); setGuide(null); return; }
    const step = p.run.step, view = c.view(), acts = p.run.acts(view, keysRef.current), act = acts[0] ?? null;
    const focus = new Set(step.focus), kept = new Set(step.done);
    c.glow((cubie) => (focus.has(cubie) ? 1 : kept.has(cubie) || cubieKind(cubie) === 1 ? 0 : -1));
    c.nudge(act?.kind === 'turn' ? moveInView(view, act.move) : null);
    setGuide({ step, act, left: acts.length, pos: p.run.pos, stray: p.run.strays > 0 });
  }, []);

  const mix = useCallback(async (k: Kind) => {
    const p = play.current, id = ++p.id;
    setKind(k); setPicking(false); setDone(null); setMixing(true); setGuide(null); setCanUndo(false);
    ctl.current?.nudge(null); ctl.current?.glow(null);
    p.on = false; p.run = null; p.log = []; p.quiet = true;
    // the guide's method is done with yellow on top, so that is how the cube is handed over
    ctl.current?.set(solvedCube(), k === 'last' || guidedRef.current ? GOAL.yfaces.view : 0);
    await new Promise((r) => setTimeout(r, 350));
    if (id !== p.id) return;
    if (k === 'today' && today) ctl.current?.set(today.cube, guidedRef.current ? GOAL.yfaces.view : 0);
    else {
      const ms = k === 'last' ? lastLayerMix() : randomMoves(k === 'few' ? 4 : 25);
      await ctl.current?.run(ms, k === 'few' ? 130 : k === 'last' ? 26 : 52);
    }
    if (id !== p.id) return;
    await new Promise((r) => setTimeout(r, 180));
    if (id !== p.id) return;
    p.quiet = false; p.t0 = 0; p.on = true; p.mixed = k === 'full'; p.helped = guidedRef.current;
    p.run = new GuideRun(ctl.current!.cube());
    if (clock.current) clock.current.textContent = '0.0';
    setMixing(false); show(); countCubePlay();
  }, [show, today]);
  const first = useRef<Kind>(today ? 'today' : 'full');
  useEffect(() => { void mix(first.current); const p = play.current; return () => { p.id++; }; }, [mix]); // mixes the first cube as the screen opens

  // A finger cannot turn the front or the back; keys can. The guide speaks to whichever was used last.
  useEffect(() => {
    const set = (v: boolean) => { if (keysRef.current !== v) { keysRef.current = v; setByKeys(v); show(); } };
    const key = (e: KeyboardEvent) => { if (/^(Key[URFDLB]|Arrow)/.test(e.code)) set(true); };
    const touch = (e: PointerEvent) => { if ((e.target as HTMLElement).closest?.('[data-cube-stage]') && !(e.target as HTMLElement).closest('button')) set(false); };
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) { keysRef.current = true; setByKeys(true); } // eslint-disable-line react-hooks/set-state-in-effect -- the kind of device, read once
    window.addEventListener('keydown', key); window.addEventListener('pointerdown', touch);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', touch); };
  }, [show]);

  // the clock starts at the first turn; it only counts, nothing is at stake
  useEffect(() => {
    const id = window.setInterval(() => { const p = play.current; if (p.on && p.t0 && clock.current) clock.current.textContent = fmtCube(performance.now() - p.t0, 1); }, 100);
    return () => window.clearInterval(id);
  }, []);

  const turned = (m: Move, at: number) => {
    const p = play.current;
    if (p.quiet || !p.run) return;
    if (!p.t0) p.t0 = at;
    if (p.on) { p.log.push(m); setCanUndo(true); }
    const r = p.run.play(m);
    if (r === 'solved') {
      if (!p.on) return;
      p.on = false;
      const ms = Math.round(at - p.t0), turns = mergedLength(p.log), best = p.mixed && !p.helped && savePracticeBest(ms);
      if (clock.current) clock.current.textContent = fmtCube(ms, 1);
      ctl.current?.nudge(null); ctl.current?.glow(null); ctl.current?.celebrate(); tune('solved'); setGuide(null); setCanUndo(false);
      announceGameFinished('win', 1200);
      window.setTimeout(() => setDone({ ms, turns, helped: p.helped, best }), 1400);
      return;
    }
    if (r === 'done' && guidedRef.current) tune('step');
    show();
  };
  const undo = () => {
    const p = play.current, m = p.log.pop();
    if (m === undefined || !p.on) return;
    ctl.current?.play(invMove(m), true); p.log.pop(); // the undoing turn is not the player's either
    setCanUndo(p.log.length > 0);
  };
  const toggleGuide = () => { const v = !guidedRef.current; guidedRef.current = v; if (v) play.current.helped = true; setGuided(v); show(); };
  /** 「대신 돌려 줘」: makes the next move of the guide. */
  const step = () => {
    const c = ctl.current, a = guide?.act;
    if (!c || !a) return;
    if (a.kind === 'view') c.look(a.face, a.q); else c.play(moveInView(c.view(), a.move), true);
  };

  const short = useShort(), [footRef, footH] = useFoot(guided && !!guide), foot = short ? 0 : footH;
  const night = settings.design === 'starlight';
  const swipe = guide?.act ? swipeOf(guide.act) : null;
  const stageNo = guide ? STAGES.indexOf(guide.step.stage) + 1 : 0;

  return (
    <CubeScreen design={settings.design} label={t('practice')}>
      <CubeStage ref={ctl} design={settings.design} marks={settings.marks} sensitivity={settings.sensitivity} live={!mixing && !done} keys={!blocked && !picking && !done}
        onTurn={turned} onLook={() => { if (guidedRef.current) show(); }} label={t('stageLabel')} className={short && guided ? 'absolute inset-y-0 left-0 right-[272px]' : 'absolute inset-0'} top={short ? 60 : guided ? 92 : 124} bottom={short ? 6 : guided ? foot : 124}
        noGL={<p className="absolute inset-x-6 top-1/2 text-center text-[14px] font-bold">{t('noGL')}</p>}>
        {settings.zones && <ZoneLines faint />}
        {guide && swipe && !byKeys && <SwipeHint swipe={swipe} soft foot={foot} />}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
          <Dot label={t('leave')} onClick={onClose}><X size={19} /></Dot>
          <button type="button" onClick={toggleGuide} aria-pressed={guided} data-cube-guide
            className={`pointer-events-auto flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-black tracking-[0.02em] transition active:scale-95 ${guided ? 'bg-[#e8337a] text-white shadow-[0_6px_20px_rgba(232,51,122,.35)]' : 'pc-dot'}`}>
            <span className={`relative h-[18px] w-[32px] rounded-full ${guided ? 'bg-white/35' : 'bg-current/20'}`}><i className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-all ${guided ? 'left-4' : 'left-[2px]'}`} /></span>
            {guided ? 'GUIDE ON' : 'GUIDE OFF'}
          </button>
          <div className="flex gap-1.5"><Dot label={t('settings')} onClick={onSettings}><Settings2 size={18} /></Dot><Dot label={t('help')} onClick={onHelp}><CircleHelp size={19} /></Dot></div>
        </div>
        <p className={`pointer-events-none absolute text-center font-mono font-black tabular-nums tracking-[-0.04em] ${short ? 'left-4 top-1/2 text-[20px] opacity-60' : guided ? 'inset-x-0 top-[max(62px,calc(env(safe-area-inset-top)+58px))] text-[18px] opacity-50' : 'inset-x-0 top-[max(72px,9dvh)] text-[34px]'}`}><span ref={clock}>0.0</span></p>
        {mixing && <p className="pointer-events-none absolute inset-x-0 top-[17dvh] flex items-center justify-center gap-2 text-[13px] font-bold opacity-70"><Loader2 size={15} className="animate-spin" />{t('mixing')}</p>}

      </CubeStage>
      <div ref={footRef} className={`pointer-events-none absolute bottom-0 ${short ? 'right-0 w-[272px]' : 'inset-x-0 mx-auto max-w-[560px]'} px-3 pb-[max(10px,env(safe-area-inset-bottom))]`}>
        {guided && guide && (
          <div className={`pc-rise mb-2 rounded-[22px] p-3 shadow-[0_10px_34px_rgba(20,30,60,.18)] ${night ? 'bg-[#1a1640]/92' : 'bg-white/92'}`} data-cube-guide-panel data-stage={guide.step.stage} aria-live="polite">
            <div className="flex items-center gap-1" aria-hidden>{STAGES.map((s, i) => <i key={s} className={`h-1.5 flex-1 rounded-full ${i + 1 < stageNo ? 'bg-[#12a150]' : i + 1 === stageNo ? 'bg-[#e8337a]' : 'bg-current/15'}`} />)}</div>
            <div className="mt-2.5 flex gap-3">
              <div className={`${short ? 'w-[62px]' : 'w-[82px]'} shrink-0 text-center`}>
                <CubePicture seen={seenFrom(GOAL[guide.step.stage].stickers, GOAL[guide.step.stage].view)} gid="pcgoal" className="block h-auto w-full" />
                <p className="mt-0.5 text-[11px] font-black opacity-55">{t(GOAL[guide.step.stage].view === 0 ? 'goalWhite' : 'goal')}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-black tracking-[-0.02em]">{stageNo}/{STAGES.length} · {t(`stage.${guide.step.stage}`)}</p>
                <p className="mt-0.5 break-keep text-[12.5px] font-medium leading-[18px] opacity-75">{guide.stray ? t('stray') : t(`case.${guide.step.case.replace('.', '_')}`)}</p>
                <div className={`mt-2 flex gap-2 ${short ? 'flex-col items-start' : 'items-center'}`}>
                  <p className="min-w-0 flex-1 break-keep text-[13.5px] font-black leading-[18px] text-[#d11f63]" data-cube-next>{next(t, guide.act, byKeys)}</p>
                  <button type="button" onClick={step} className="pc-btn pointer-events-auto flex h-10 shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-black"><Eye size={14} />{t('showMe')}</button>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="flex gap-1.5"><Dot label={t('undo')} onClick={undo} className={canUndo ? '' : 'opacity-35'}><Undo2 size={18} /></Dot><Dot label={t('frontCcw')} onClick={() => ctl.current?.front(-1)} className={TOUCH_ONLY}><RotateCcw size={18} /></Dot></span>
          {kind === 'today' && today ? <span className="min-w-0 truncate rounded-full bg-current/10 px-3 py-1.5 text-[12px] font-black" data-cube-today-practice>{t('practiceToday', { date: cubeDayLabel(today.day, en) })}</span> : <Brand />}
          <span className="flex gap-1.5"><Dot label={t('frontCw')} onClick={() => ctl.current?.front(1)} className={TOUCH_ONLY}><RotateCw size={18} /></Dot><Dot label={t('mix')} onClick={() => setPicking(true)}><Shuffle size={18} /></Dot></span>
        </div>
      </div>

      {picking && (
        <Sheet label={t('mix')} onClose={() => setPicking(false)} night={night}>
          <h2 className="text-[19px] font-black tracking-[-0.03em]">{t('mixTitle')}</h2>
          <div className="mt-3 space-y-2">
            {kinds.map((k) => (
              <button key={k} type="button" onClick={() => void mix(k)} aria-pressed={k === kind} className={`pc-btn block w-full rounded-2xl px-4 py-3 text-left ${k === kind ? 'ring-2 ring-[#1668e8]' : ''}`}>
                <span className="block text-[14.5px] font-black">{t(`kind.${k}`)}</span><span className="mt-0.5 block break-keep text-[12.5px] opacity-65">{t(`kindLead.${k}`)}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {done && (
        <Sheet label={t('resultLabel')} night>
          <h2 className="text-center text-[21px] font-black tracking-[-0.03em]">{done.best ? t('pracBest') : t('pracDone')}</h2>
          <p className="mt-1 break-keep text-center text-[13px] leading-6 text-white/65">{done.helped ? t('pracHelped') : t('pracAlone')}</p>
          <Stats ms={done.ms} turns={done.turns} t={t} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void mix(kind)} className="pc-cta rounded-2xl py-3.5 text-[14px] font-black">{t('again')}</button>
            <button type="button" onClick={onChallenge} className="rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{t(today ? 'toLobby' : 'toChallenge')}</button>
          </div>
          <GameReviews game="puzzle_cube" className="mt-4" />
        </Sheet>
      )}
    </CubeScreen>
  );
}

function Stats({ ms, turns, t }: { ms: number; turns: number; t: CubeT }) {
  const [best] = useState(() => readPracticeBest());
  return (
    <dl className="mt-4 grid grid-cols-3 gap-1.5 text-center">
      {[[t('statTime'), fmtCube(ms)], [t('statTurns'), String(turns)], [t('statMyBest'), best === null ? '—' : fmtCube(best)]].map(([k, v]) => (
        <div key={k} className="rounded-xl bg-white/[0.07] px-1 py-2.5"><dt className="text-[11px] font-bold text-white/50">{k}</dt><dd className="mt-0.5 font-mono text-[17px] font-black">{v}</dd></div>
      ))}
    </dl>
  );
}

/** The next move in words: a swipe for fingers, a key for a keyboard. */
function next(t: CubeT, a: Act | null, keys: boolean): string {
  if (!a) return '';
  if (keys) {
    if (a.kind === 'view') return t(`key.${a.face === 0 ? (a.q === 1 ? 'left' : 'right') : a.q === 1 ? 'up' : 'down'}`);
    const n = moveName(a.move);
    return t(n.endsWith("'") ? 'keyBack' : n.endsWith('2') ? 'keyTwice' : 'keyTurn', { k: n[0] });
  }
  const s = swipeOf(a);
  if (!s) return '';
  return `${t(`swipe.${s.zone}_${s.dir}`)}${s.twice ? ` ${t('twice')}` : ''}`;
}
