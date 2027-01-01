"use client";

// 무대: 노래를 틀고, 손가락을 받고, 그려요. 매 프레임 바뀌는 숫자는 React 를 거치지 않고 바로 써요.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pause } from 'lucide-react';
import { fallOf } from '@/lib/stage/level';
import type { Outcome } from '@/lib/stage/play';
import type { Proof } from '@/lib/stage/rank';
import { useBackClose } from '@/hooks/useBackClose';
import { audioUrl, barSeconds, notesOf, practiceStep, type Diff, type Song } from '@/lib/stage/songs';
import { audioContext, loadTrack, now, outLag, playTrack, stoneSound, timeOf, unlock } from './stageAudio';
import { PLAIN, draw, fieldOf, laneAt, warm, type Field, type Fx } from './stageDraw';
import { Run } from './stageEngine';
import StageAdSpace from './StageAdSpace';
import StageCover from './StageCover';
import { canBuzz, getBuzz, getLook, getTick, getTouch } from './stageStore';

/** 왼손 두 개, 오른손 두 개. 손이 어깨너비로 벌어지게 떨어뜨렸어요. 글자가 아니라 자리(code)로 봐서 한글 자판이어도 그대로 돼요. */
const KEYS = ['KeyA', 'KeyS', 'KeyK', 'KeyL'], CAPS = ['A', 'S', 'K', 'L'];
type Phase = 'loading' | 'play' | 'paused' | 'failed';

/** `onSkip`이 있으면 15초 연습이에요: 점수 대신 건너뛰기와 짧은 안내가 나와요. `onBegin`은 노래가 처음 시작할 때 한 번 (멈췄다 잇는 건 아니에요). */
export default function StagePlay({ song, diff, onBegin, onEnd, onQuit, onSkip }: { onSkip?: () => void; song: Song; diff: Diff; onBegin?: () => void; onEnd: (o: Outcome, log: string, drift: number | null, proof: Proof) => void; onQuit: () => void }) {
  const t = useTranslations('PuzzleStage');
  const [phase, setPhase] = useState<Phase>('loading');
  const [step, setStep] = useState(0);
  const practice = !!onSkip;
  const canvas = useRef<HTMLCanvasElement>(null), scoreEl = useRef<HTMLSpanElement>(null), accEl = useRef<HTMLSpanElement>(null), doneEl = useRef<HTMLDivElement>(null);
  const ctl = useRef<{ start: (from: number) => void; pause: () => void; resume: () => void } | null>(null);
  const end = useRef(onEnd), begin = useRef(onBegin);
  useEffect(() => { end.current = onEnd; begin.current = onBegin; });

  useEffect(() => {
    const el = canvas.current!, g = el.getContext('2d')!, bar = barSeconds(song), beat = bar / 4, touch = getTouch() / 1000, fall = fallOf(song.bpm, diff), tick = getTick(), buzz = canBuzz() && getBuzz(), look = practice ? PLAIN : getLook(); // 튜토리얼은 글과 그림이 맞게 늘 기본으로
    const keys = window.matchMedia('(hover: hover) and (pointer: fine)').matches ? CAPS : null, fx: Fx[] = [], fingers = new Map<number, number>(), downAt = new Map<number, number>();
    const run = new Run(notesOf(song, diff), bar, (h) => { if (practice && h.judge === 'miss') return; /* 아직 박자를 재는 중이라 놓침은 안 보여 줘요 */ fx.push({ lane: h.lane, judge: h.judge, at: performance.now(), dir: h.dir }); if (fx.length > 14) fx.shift(); });
    let field: Field = fieldOf(1, 1), dpr = 1, raf = 0, dead = false, playing = false, at = 0, from = 0, stop = () => {}, begun = false, buffer: AudioBuffer | null = null;

    // 곡의 몇 초인지: 귀에 들리는 곳 / 판정에 쓰는 곳. 소리 지연을 알려 주지 않는 브라우저는 잰 지연이 유난히 클 때(블루투스) 그만큼 그림도 늦춰요.
    const heard = (c: number) => c - at + from - outLag();
    const seen = (c: number) => heard(c) - Math.max(0, touch - 0.06);
    const judged = (c: number) => heard(c) - touch;

    const size = () => {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) return; /* 화면에서 빠지는 순간 */ dpr = Math.min(2, window.devicePixelRatio || 1);
      const wide = Math.round(b.width * dpr), tall = Math.round(b.height * dpr);
      if (el.width === wide && el.height === tall && field.w === b.width && field.h === b.height) return; // 크기를 다시 넣으면 그림이 지워져요
      el.width = wide; el.height = tall; field = fieldOf(b.width, b.height); warm(field, dpr, song.art, look);
    };
    const paint = () => {
      if (field.laneW <= 0) return; // 아직 크기를 못 쟀어요
      const c = now(), s = seen(c);
      draw(g, field, dpr, { run, t: s, fall, beat, offset: song.offset, grid: song.grid, tempo: song.tempo, tint: song.art, look, pressed: [...fingers.values()], fx, keys, low: practice });
      if (scoreEl.current) scoreEl.current.textContent = run.score.toLocaleString('en-US');
      if (accEl.current) accEl.current.textContent = `${(Math.floor(run.acc * 10000) / 100).toFixed(2)}%`;
      if (doneEl.current) doneEl.current.style.transform = `scaleX(${Math.min(1, Math.max(0, (s - (song.from ?? 0)) / (song.until - (song.from ?? 0))))})`;
    };
    const loop = () => {
      if (dead || !playing) return;
      const j = judged(now());
      run.update(j); paint();
      if (practice) setStep(practiceStep(j));
      if (j > song.until) { playing = false; stop(); end.current(run.outcome(), run.log(), run.drift(practice ? 12 : 20), run.proof); return; }
      raf = requestAnimationFrame(loop);
    };
    const start = (f: number) => {
      if (dead || !buffer) return;
      from = Math.max(0, f); at = now() + 0.35; stop = playTrack(buffer, at, from);
      if (!begun) { begun = true; begin.current?.(); }
      playing = true; setPhase('play'); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      if (!playing) return;
      const j = judged(now());
      playing = false; stop(); run.forgive(j); fingers.clear(); from = Math.max(song.from ?? 0, j); setPhase('paused');
    };
    // 한 마디 앞에서 이어져요: 박을 다시 탈 시간이에요. 이미 친 노트는 다시 안 나와요.
    const resume = () => { void unlock().then((ok) => { if (ok && !playing) start(from - bar); }); };
    ctl.current = { start, pause, resume };

    const lane = (e: PointerEvent) => { const b = el.getBoundingClientRect(); return laneAt(field, e.clientX - b.left, e.clientY - b.top); };
    const press = (finger: number, l: number, e: { timeStamp: number }) => {
      if (!playing) return;
      fingers.set(finger, l);
      const j = judged(timeOf(e));
      if (run.down(l, j, finger) && tick) stoneSound();
      if (buzz) navigator.vibrate(12);
    };
    const lift = (finger: number, e: { timeStamp: number }) => { if (fingers.delete(finger) && playing) run.up(finger, judged(timeOf(e))); };
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); downAt.set(e.pointerId, e.clientX); press(e.pointerId, lane(e), e); };
    // 밀기: 튕김돌은 누른 곳에서 얼마나 옆으로 갔는지, 흐름돌은 지금 어느 줄인지로 봐요
    const slide = (e: PointerEvent) => { if (!playing || !fingers.has(e.pointerId)) return; const l = lane(e); fingers.set(e.pointerId, l); run.move(e.pointerId, l, (e.clientX - (downAt.get(e.pointerId) ?? e.clientX)) / field.laneW, judged(timeOf(e))); };
    const up = (e: PointerEvent) => { if (e.type === 'pointerup') slide(e); lift(e.pointerId, e); };
    const keyDown = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === 'Escape') { pause(); return; } const l = KEYS.indexOf(e.code); if (l >= 0) press(-1 - l, l, e); };
    const keyUp = (e: KeyboardEvent) => { const l = KEYS.indexOf(e.code); if (l >= 0) lift(-1 - l, e); };
    const away = () => { if (document.hidden) pause(); };
    const still = (e: Event) => e.preventDefault();
    const ctx = audioContext(), cut = () => { if (ctx && ctx.state !== 'running') pause(); };   // 전화가 오거나 이어폰이 빠졌을 때

    size(); // 받아 둔 곡은 ResizeObserver 보다 먼저 시작해요. 크기 없이 첫 그림을 그리면 거기서 멈춰요
    const ro = new ResizeObserver(() => { size(); if (!playing) paint(); }); ro.observe(el);
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', slide); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    el.addEventListener('touchstart', still, { passive: false }); el.addEventListener('contextmenu', still);
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', away); window.addEventListener('pagehide', pause); ctx?.addEventListener('statechange', cut);

    loadTrack(audioUrl(song)).then((b) => { buffer = b; if (dead) return; if (document.hidden) setPhase('paused'); else start(song.from ?? 0); }).catch(() => { if (!dead) setPhase('failed'); });
    return () => {
      dead = true; playing = false; stop(); cancelAnimationFrame(raf); ro.disconnect(); ctl.current = null;
      el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', slide); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      el.removeEventListener('touchstart', still); el.removeEventListener('contextmenu', still);
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', away); window.removeEventListener('pagehide', pause); ctx?.removeEventListener('statechange', cut);
    };
  }, [song, diff, practice]);

  const pause = useCallback(() => ctl.current?.pause(), []);
  useBackClose(phase === 'play', pause); // 치다가 뒤로 가기를 건드려도 나가지 않고 멈추기만 해요
  return (
    <div className="fixed inset-0 z-[9999] flex select-none [@media(min-width:1180px)_and_(pointer:fine)]:right-[324px] flex-col overflow-hidden text-white [-webkit-touch-callout:none]" style={{ overscrollBehavior: 'none', background: song.art.stage }}>
      {/* 휴대폰: 맨 윗줄은 광고 자리. 누르는 칸에서 가장 멀고, 낮은 화면에서는 무대에 양보해요. 높이는 처음에 잡혀서 치는 중에 무대가 움직이지 않아요 */}
      <StageAdSpace dark size="h-[50px] w-[320px] max-w-full" className="relative z-10 mt-[env(safe-area-inset-top)] hidden h-[76px] shrink-0 [@media(max-width:767px)_and_(min-height:700px)]:flex" />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <StageCover song={song} size="bg" className="pointer-events-none absolute left-1/2 top-1/2 h-full min-h-[100vw] w-auto max-w-none -translate-x-1/2 -translate-y-1/2" />
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-black/45 sm:block" />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" />
        <div className="pointer-events-none relative z-10 bg-gradient-to-b from-black/70 to-transparent pb-5 pt-[env(safe-area-inset-top)]">
          <div className="h-[3px] bg-white/15"><div ref={doneEl} className="h-full origin-left" style={{ transform: 'scaleX(0)', background: song.art.neon }} /></div>
          <div className="mx-auto flex max-w-[480px] items-start justify-between px-3 pt-2.5">
            <button type="button" onClick={pause} aria-label={t('pause')} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/35"><Pause size={18} fill="currentColor" /></button>
            {practice && <p className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-black text-[#6a22b8]">{t('tutorial')}<span className="text-xs tabular-nums text-[#6a22b8]/70">{step + 1}/5</span></p>}
            {practice && <button type="button" onClick={onSkip} className="pointer-events-auto h-11 rounded-full border border-white/25 bg-black/35 px-4 text-sm font-black">{t('skip')}</button>}
            <div className={`text-right italic tabular-nums ${practice ? 'hidden' : ''}`}><span ref={scoreEl} className="block text-[26px] font-black leading-none">0</span><span ref={accEl} className="mt-1 block text-xs font-bold text-white/70">100.00%</span></div>
          </div>
        </div>
        {practice && phase === 'play' && <p className="pointer-events-none absolute inset-x-0 top-[15%] z-10 whitespace-pre-line break-keep px-6 text-center text-lg font-black leading-snug [text-shadow:0_2px_8px_#000]">{t((['tut0', 'tut1', 'tutFlick', 'tutSlide', 'tut2'] as const)[step])}<span className="mt-1 hidden text-sm font-bold [@media(hover:hover)_and_(pointer:fine)]:block">{t('howKeys')}</span></p>}
        {phase !== 'play' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/75 px-8 text-center">
            <p className="mb-2 text-xl font-black">{t(phase === 'loading' ? 'loading' : phase === 'failed' ? 'failed' : 'paused')}</p>
            {phase === 'paused' && <button type="button" onClick={() => ctl.current?.resume()} className="h-14 w-full max-w-[260px] rounded-2xl bg-[#c94205] text-lg font-black">{t('resume')}</button>}
            {phase !== 'loading' && <button type="button" onClick={onQuit} className="h-12 w-full max-w-[260px] rounded-2xl bg-white/15 font-bold">{t('quit')}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
