"use client";

// 무대: 노래를 틀고, 손가락을 받고, 그려요. 매 프레임 바뀌는 숫자는 React 를 거치지 않고 바로 써요.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pause } from 'lucide-react';
import { FEVER_BARS, FEVER_COMBO, type Outcome } from '@/lib/stage/play';
import { audioUrl, barSeconds, notesOf, type Diff, type Song } from '@/lib/stage/songs';
import { audioContext, loadTrack, now, outLag, playTrack, stoneSound, timeOf, unlock } from './stageAudio';
import { draw, fieldOf, type Field, type Fx } from './stageDraw';
import { Run } from './stageEngine';
import StageCover from './StageCover';
import { getSpeed, getTick, getTouch } from './stageStore';

const KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
type Phase = 'loading' | 'play' | 'paused' | 'failed';

export default function StagePlay({ song, diff, title, onEnd, onQuit }: { song: Song; diff: Diff; title: string; onEnd: (o: Outcome) => void; onQuit: () => void }) {
  const t = useTranslations('PuzzleStage');
  const [phase, setPhase] = useState<Phase>('loading');
  const canvas = useRef<HTMLCanvasElement>(null), scoreEl = useRef<HTMLSpanElement>(null), accEl = useRef<HTMLSpanElement>(null), feverEl = useRef<HTMLDivElement>(null), feverWord = useRef<HTMLSpanElement>(null), doneEl = useRef<HTMLDivElement>(null);
  const ctl = useRef<{ start: (from: number) => void; pause: () => void; resume: () => void } | null>(null);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });

  const words = useRef({ perfect: '', great: '', good: '', miss: '', early: '', late: '', combo: '' });
  useEffect(() => { words.current = { perfect: t('jPerfect'), great: t('jGreat'), good: t('jGood'), miss: t('jMiss'), early: t('early'), late: t('late'), combo: t('combo') }; }, [t]);

  useEffect(() => {
    const el = canvas.current!, g = el.getContext('2d')!, bar = barSeconds(song), beat = bar / 4, touch = (getTouch() ?? 0) / 1000, speed = getSpeed(), tick = getTick();
    const fx: Fx[] = [], fingers = new Map<number, number>();
    const run = new Run(notesOf(song, diff), bar, (h) => { fx.push({ lane: h.lane, judge: h.judge, at: performance.now(), dt: h.dt }); if (fx.length > 14) fx.shift(); });
    let field: Field = fieldOf(1, 1), dpr = 1, raf = 0, dead = false, playing = false, at = 0, from = 0, stop = () => {}, buffer: AudioBuffer | null = null;

    // 곡의 몇 초인지: 귀에 들리는 곳 / 판정에 쓰는 곳. 소리 지연을 알려 주지 않는 브라우저는 잰 지연이 유난히 클 때(블루투스) 그만큼 그림도 늦춰요.
    const heard = (c: number) => c - at + from - outLag();
    const seen = (c: number) => heard(c) - Math.max(0, touch - 0.06);
    const judged = (c: number) => heard(c) - touch;

    const size = () => {
      const b = el.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(b.width * dpr); el.height = Math.round(b.height * dpr); field = fieldOf(b.width, b.height);
    };
    const paint = () => {
      const c = now(), s = seen(c);
      draw(g, field, dpr, { run, t: s, speed, beat, offset: song.offset, pressed: [...fingers.values()], fx, words: words.current, early: words.current.early, late: words.current.late, combo: words.current.combo });
      if (scoreEl.current) scoreEl.current.textContent = run.score.toLocaleString('en-US');
      if (accEl.current) accEl.current.textContent = `${(Math.floor(run.acc * 10000) / 100).toFixed(2)}%`;
      const hot = run.fever(s);
      if (feverEl.current) feverEl.current.style.transform = `scaleX(${hot ? Math.min(1, (run.feverUntil - s) / (FEVER_BARS * bar)) : (run.combo % FEVER_COMBO) / FEVER_COMBO})`;
      if (feverWord.current) feverWord.current.style.opacity = hot ? '1' : '.55';
      if (doneEl.current) doneEl.current.style.transform = `scaleX(${Math.min(1, Math.max(0, s / song.until))})`;
    };
    const loop = () => {
      if (dead || !playing) return;
      const j = judged(now());
      run.update(j); paint();
      if (j > song.until) { playing = false; stop(); end.current(run.outcome()); return; }
      raf = requestAnimationFrame(loop);
    };
    const start = (f: number) => {
      if (dead || !buffer) return;
      from = Math.max(0, f); at = now() + 0.35; stop = playTrack(buffer, at, from);
      playing = true; setPhase('play'); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      if (!playing) return;
      const j = judged(now());
      playing = false; stop(); run.forgive(j); fingers.clear(); from = Math.max(0, j); setPhase('paused');
    };
    // 한 마디 앞에서 이어져요: 박을 다시 탈 시간이에요. 이미 친 노트는 다시 안 나와요.
    const resume = () => { void unlock().then((ok) => { if (ok && !playing) start(from - bar); }); };
    ctl.current = { start, pause, resume };

    const lane = (x: number) => Math.min(3, Math.max(0, Math.floor((x - field.x) / field.laneW)));
    const press = (finger: number, l: number, e: { timeStamp: number }) => {
      if (!playing) return;
      fingers.set(finger, l);
      const j = judged(timeOf(e));
      if (run.down(l, j, finger) && tick) stoneSound();
    };
    const lift = (finger: number, e: { timeStamp: number }) => { if (fingers.delete(finger) && playing) run.up(finger, judged(timeOf(e))); };
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); press(e.pointerId, lane(e.clientX - el.getBoundingClientRect().left), e); };
    const up = (e: PointerEvent) => lift(e.pointerId, e);
    const keyDown = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === 'Escape') { pause(); return; } const l = KEYS.indexOf(e.code); if (l >= 0) press(-1 - l, l, e); };
    const keyUp = (e: KeyboardEvent) => { const l = KEYS.indexOf(e.code); if (l >= 0) lift(-1 - l, e); };
    const away = () => { if (document.hidden) pause(); };
    const still = (e: Event) => e.preventDefault();
    const ctx = audioContext(), cut = () => { if (ctx && ctx.state !== 'running') pause(); };   // 전화가 오거나 이어폰이 빠졌을 때

    const ro = new ResizeObserver(() => { size(); if (!playing) paint(); }); ro.observe(el);
    el.addEventListener('pointerdown', down); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    el.addEventListener('touchstart', still, { passive: false }); el.addEventListener('contextmenu', still);
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', away); window.addEventListener('pagehide', pause); ctx?.addEventListener('statechange', cut);

    loadTrack(audioUrl(song)).then((b) => { buffer = b; if (dead) return; if (document.hidden) setPhase('paused'); else start(0); }).catch(() => { if (!dead) setPhase('failed'); });
    return () => {
      dead = true; playing = false; stop(); cancelAnimationFrame(raf); ro.disconnect(); ctl.current = null;
      el.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      el.removeEventListener('touchstart', still); el.removeEventListener('contextmenu', still);
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', away); window.removeEventListener('pagehide', pause); ctx?.removeEventListener('statechange', cut);
    };
  }, [song, diff]);

  const pause = useCallback(() => ctl.current?.pause(), []);
  return (
    <div className="fixed inset-0 z-[9999] flex select-none flex-col overflow-hidden bg-[#120b28] text-white [-webkit-touch-callout:none]" style={{ overscrollBehavior: 'none' }}>
      <StageCover song={song} className="pointer-events-none absolute left-1/2 top-1/2 h-[82vh] w-[82vh] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[.26] blur-[5px]" />
      <div className="relative z-10 bg-[#0b0718]/80 px-3 pb-2 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-[460px] items-center gap-3">
          <button type="button" onClick={pause} aria-label={t('pause')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10"><Pause size={20} /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#c9b8ee]">{title}</p>
            <div className="mt-1.5 flex items-center gap-2"><span ref={feverWord} className="text-[11px] font-black text-[#ffd45e]">{t('fever')}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div ref={feverEl} className="h-full origin-left bg-gradient-to-r from-[#ffd45e] to-[#ff4d9d]" style={{ transform: 'scaleX(0)' }} /></div></div>
          </div>
          <div className="w-[92px] shrink-0 text-right tabular-nums"><span ref={scoreEl} className="block text-lg font-black leading-tight">0</span><span ref={accEl} className="text-xs font-bold text-[#7dffc6]">100.00%</span></div>
        </div>
      </div>
      <div className="relative z-10 h-[3px] bg-white/10"><div ref={doneEl} className="h-full origin-left bg-[#b98cff]" style={{ transform: 'scaleX(0)' }} /></div>
      <canvas ref={canvas} className="relative min-h-0 w-full flex-1 touch-none" />
      {phase !== 'play' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0b0718]/80 px-8 text-center">
          <p className="mb-2 text-xl font-black">{t(phase === 'loading' ? 'loading' : phase === 'failed' ? 'failed' : 'paused')}</p>
          {phase === 'paused' && <button type="button" onClick={() => ctl.current?.resume()} className="h-14 w-full max-w-[260px] rounded-2xl bg-[#e6317f] text-lg font-black">{t('resume')}</button>}
          {phase !== 'loading' && <button type="button" onClick={onQuit} className="h-12 w-full max-w-[260px] rounded-2xl bg-white/15 font-bold">{t('quit')}</button>}
        </div>
      )}
    </div>
  );
}
