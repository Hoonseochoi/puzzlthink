"use client";

// 무대: 노래를 틀고, 손가락을 받고, 그려요. 매 프레임 바뀌는 숫자는 React 를 거치지 않고 바로 써요.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pause, X } from 'lucide-react';
import { fallOf } from '@/lib/stage/level';
import type { Judge, Outcome } from '@/lib/stage/play';
import { fullScore, pushed, shareOf } from '@/lib/stage/duel';
import type { Proof } from '@/lib/stage/rank';
import { useBackClose } from '@/hooks/useBackClose';
import { audioUrl, barSeconds, notesOf, practiceStep, type Diff, type Song } from '@/lib/stage/songs';
import { audioContext, loadTrack, now, outLag, playTrack, stoneSound, timeOf, unlock } from './stageAudio';
import { PLAIN, draw, fieldOf, laneAt, warm, type Field, type Fx } from './stageDraw';
import { Run } from './stageEngine';
import { drawTug } from './stageDuelDraw';
import { drawNumber } from './stageCounts';
import type { DuelLine } from './useDuelLive';
import StageAdSpace from './StageAdSpace';
import StageCover from './StageCover';
import StageVersus from './StageVersus';
import { canBuzz, getBuzz, getLook, getTick, getTouch } from './stageStore';

/** 왼손 두 개, 오른손 두 개. 손이 어깨너비로 벌어지게 떨어뜨렸어요. 글자가 아니라 자리(code)로 봐서 한글 자판이어도 그대로 돼요. */
const KEYS = ['KeyA', 'KeyS', 'KeyK', 'KeyL'], CAPS = ['A', 'S', 'K', 'L'];
type Phase = 'loading' | 'play' | 'paused' | 'failed';
/** 친구와 대결: 멈출 수 없고, 노래는 둘이 정한 때(`at`, Date.now)에 시작해서 쉬지 않고 흘러요. `names`: 나, 친구. */
export type StageDuel = { line: DuelLine; at: number; names: readonly [string, string]; /** 친구가 나갔어요 */ gone?: boolean };

/** `onSkip`이 있으면 15초 연습이에요: 점수 대신 건너뛰기와 짧은 안내가 나와요. `duel`이 있으면 친구와 대결이에요. `onBegin`은 노래가 처음 시작할 때 한 번 (멈췄다 잇는 건 아니에요). */
export default function StagePlay({ song, diff, onBegin, onEnd, onQuit, onSkip, duel }: { duel?: StageDuel; onSkip?: () => void; song: Song; diff: Diff; onBegin?: () => void; onEnd: (o: Outcome, log: string, drift: number | null, proof: Proof) => void; onQuit: () => void }) {
  const t = useTranslations('PuzzleStage');
  const [phase, setPhase] = useState<Phase>('loading');
  const [step, setStep] = useState(0);
  const practice = !!onSkip, [asking, setAsking] = useState(false);
  const headEl = useRef<HTMLDivElement>(null), rivalEl = useRef<HTMLSpanElement>(null), countEl = useRef<HTMLParagraphElement>(null), versusEl = useRef<HTMLDivElement>(null), match = duel?.line, kickoff = duel?.at ?? 0;
  const canvas = useRef<HTMLCanvasElement>(null), scoreEl = useRef<HTMLSpanElement>(null), accEl = useRef<HTMLSpanElement>(null), doneEl = useRef<HTMLDivElement>(null);
  const ctl = useRef<{ start: (from: number) => void; pause: () => void; resume: () => void } | null>(null);
  const end = useRef(onEnd), begin = useRef(onBegin);
  useEffect(() => { end.current = onEnd; begin.current = onBegin; });

  useEffect(() => {
    const el = canvas.current!, g = el.getContext('2d')!, bar = barSeconds(song), beat = bar / 4, touch = getTouch() / 1000, fall = fallOf(song.bpm, diff), tick = getTick(), buzz = canBuzz() && getBuzz(), look = practice ? PLAIN : getLook(); // 튜토리얼은 글과 그림이 맞게 늘 기본으로
    const keys = window.matchMedia('(hover: hover) and (pointer: fine)').matches ? CAPS : null, fx: Fx[] = [], fingers = new Map<number, number>(), downAt = new Map<number, number>();
    const run = new Run(notesOf(song, diff), bar, (h) => { last = h.judge; if (practice && h.judge === 'miss') return; /* 아직 박자를 재는 중이라 놓침은 안 보여 줘요 */ fx.push({ lane: h.lane, judge: h.judge, at: performance.now(), dir: h.dir }); if (fx.length > 14) fx.shift(); });
    let field: Field = fieldOf(1, 1), dpr = 1, raf = 0, dead = false, playing = false, at = 0, from = 0, stop = () => {}, begun = false, buffer: AudioBuffer | null = null;
    // 대결: 게이지가 지금 어디까지 밀렸는지, 점수 줄의 아래 끝, 마지막 판정
    const full = match ? fullScore(run.live.flatMap(({ note: n }) => (n.end ? [n.t, n.end] : [n.t])), bar) : 0;
    let share = 0.5, painted = 0, caught = -99, last: Judge | null = null, top = 0, headH = 0;

    // 곡의 몇 초인지: 귀에 들리는 곳 / 판정에 쓰는 곳. 소리 지연을 알려 주지 않는 브라우저는 잰 지연이 유난히 클 때(블루투스) 그만큼 그림도 늦춰요.
    const heard = (c: number) => c - at + from - outLag();
    const seen = (c: number) => heard(c) - Math.max(0, touch - 0.06);
    const judged = (c: number) => heard(c) - touch;

    const size = () => {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) return; /* 화면에서 빠지는 순간 */ dpr = Math.min(2, window.devicePixelRatio || 1);
      const wide = Math.round(b.width * dpr), tall = Math.round(b.height * dpr);
      if (el.width === wide && el.height === tall && field.w === b.width && field.h === b.height) return; // 크기를 다시 넣으면 그림이 지워져요
      const head = headEl.current; if (head) { top = parseFloat(getComputedStyle(head).paddingTop) || 0; headH = head.offsetHeight; }
      el.width = wide; el.height = tall; field = fieldOf(b.width, b.height); warm(field, dpr, song.art, look, !!match);
    };
    const paint = () => {
      if (field.laneW <= 0) return; // 아직 크기를 못 쟀어요
      const c = now(), s = seen(c);
      draw(g, field, dpr, { run, t: s, fall, beat, offset: song.offset, grid: song.grid, tempo: song.tempo, tint: song.art, look, pressed: [...fingers.values()], fx, keys, low: practice, duel: match && { rival: match.rival, top: headH } });
      if (match) {
        const { rival } = match, real = performance.now(), dt = painted ? (real - painted) / 1000 : 0, mine = run.fever(s), theirs = rival.tick.f; painted = real;
        rival.ease(dt); share = pushed(share, shareOf(run.score, rival.score, full), dt, mine, theirs);
        drawTug(g, field.w, top, { share, lead: run.score - rival.score, mine, theirs, t: real / 1000 });
        if (rivalEl.current) rivalEl.current.textContent = Math.round(rival.score).toLocaleString('en-US');
        const left = Math.ceil(-s), count = left > 0 && left <= 3 ? String(left) : '';
        // 시작 전 3·2·1도 고른 글자로. 기본이면 늘 쓰던 글자예요
        if (look.count !== 'plain') { if (count) { const u = Math.min(1, (left + s) * 5); g.globalAlpha = u; drawNumber(g, look.count, count, field.w / 2, field.h * 0.36 + 104, 96, 1.35 - u * 0.35, 'tone', dpr); g.globalAlpha = 1; } }
        else if (countEl.current && countEl.current.textContent !== count) countEl.current.textContent = count;
        if (versusEl.current) versusEl.current.style.opacity = String(Math.min(1, Math.max(0, (-s - 2.9) * 5)));
      }
      if (scoreEl.current) scoreEl.current.textContent = run.score.toLocaleString('en-US');
      if (accEl.current) accEl.current.textContent = `${(Math.floor(run.acc * 10000) / 100).toFixed(2)}%`;
      if (doneEl.current) doneEl.current.style.transform = `scaleX(${Math.min(1, Math.max(0, (s - (song.from ?? 0)) / (song.until - (song.from ?? 0))))})`;
    };
    const loop = () => {
      if (dead || !playing) return;
      const j = judged(now());
      // 대결은 멈추지 않아서, 화면을 떠났다 오면 한꺼번에 많이 지나가 있어요. 놓친 노트가 제 시각에 놓친 걸로 남게 조금씩 흘려요
      if (match) { if (caught < -90) caught = j; while (caught + 0.05 < j) { caught += 0.05; run.update(caught); } }
      run.update(j); paint();
      if (match) match.tell({ s: run.score, c: run.combo, f: run.fever(j), n: run.judged, j: last, a: run.acc }, j > song.until);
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
    // 대결: 노래가 지금 있어야 할 곳으로 맞춰요. 처음에도, 소리가 끊겼다 이어질 때도 이걸로 시작해요
    const align = () => {
      if (dead || !buffer) return;
      const lead = (kickoff - Date.now()) / 1000, head = song.from ?? 0;
      stop(); stop = () => {};
      if (lead > 0.05) { from = head; at = now() + lead; } else { from = head - lead + 0.08; at = now() + 0.08; }
      if (from < buffer.duration) stop = playTrack(buffer, at, from);
      if (!begun) { begun = true; begin.current?.(); }
      playing = true; setPhase('play'); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    };
    const drop = () => { const j = judged(now()); for (const f of [...fingers.keys()]) run.up(f, j); fingers.clear(); };
    const rejoin = () => {
      if (dead || document.hidden || !buffer) return;
      void unlock().then((ok) => {
        if (dead) return;
        if (!ok) { setPhase('paused'); return; } // 브라우저가 눌러야만 소리를 열어 줘요
        if (Math.abs(now() - at + from - (song.from ?? 0) - (Date.now() - kickoff) / 1000) > 0.12 || !playing) align(); else setPhase('play');
      });
    };
    const pause = () => {
      if (!playing || match) return;
      const j = judged(now());
      playing = false; stop(); run.forgive(j); fingers.clear(); from = Math.max(song.from ?? 0, j); setPhase('paused');
    };
    // 한 마디 앞에서 이어져요: 박을 다시 탈 시간이에요. 이미 친 노트는 다시 안 나와요.
    const resume = () => { if (match) { rejoin(); return; } void unlock().then((ok) => { if (ok && !playing) start(from - bar); }); };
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
    const keyDown = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === 'Escape') { if (match) setAsking(true); else pause(); return; } const l = KEYS.indexOf(e.code); if (l >= 0) press(-1 - l, l, e); };
    const keyUp = (e: KeyboardEvent) => { const l = KEYS.indexOf(e.code); if (l >= 0) lift(-1 - l, e); };
    const away = () => { if (!match) { if (document.hidden) pause(); } else if (document.hidden) drop(); else rejoin(); };
    const still = (e: Event) => e.preventDefault();
    const ctx = audioContext(), cut = () => { if (ctx && ctx.state !== 'running') { if (match) rejoin(); else pause(); } };   // 전화가 오거나 이어폰이 빠졌을 때

    size(); // 받아 둔 곡은 ResizeObserver 보다 먼저 시작해요. 크기 없이 첫 그림을 그리면 거기서 멈춰요
    const ro = new ResizeObserver(() => { size(); if (!playing) paint(); }); ro.observe(el);
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', slide); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    el.addEventListener('touchstart', still, { passive: false }); el.addEventListener('contextmenu', still);
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', away); window.addEventListener('pagehide', pause); ctx?.addEventListener('statechange', cut);

    loadTrack(audioUrl(song)).then((b) => { buffer = b; if (dead) return; if (match) { (document.activeElement as HTMLElement | null)?.blur?.(); if (ctx?.state === 'running') align(); else rejoin(); } else if (document.hidden) setPhase('paused'); else start(song.from ?? 0); }).catch(() => { if (!dead) setPhase('failed'); });
    return () => {
      dead = true; playing = false; stop(); cancelAnimationFrame(raf); ro.disconnect(); ctl.current = null;
      el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', slide); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      el.removeEventListener('touchstart', still); el.removeEventListener('contextmenu', still);
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', away); window.removeEventListener('pagehide', pause); ctx?.removeEventListener('statechange', cut);
    };
  }, [song, diff, practice, match, kickoff]);

  const pause = useCallback(() => ctl.current?.pause(), []);
  useBackClose(phase === 'play' && !duel, pause); // 치다가 뒤로 가기를 건드려도 나가지 않고 멈추기만 해요
  return (
    <div className="fixed inset-0 z-[9999] flex select-none [@media(min-width:1180px)_and_(pointer:fine)]:right-[324px] flex-col overflow-hidden text-white [-webkit-touch-callout:none]" style={{ overscrollBehavior: 'none', background: song.art.stage }}>
      {/* 휴대폰: 맨 윗줄은 광고 자리. 누르는 칸에서 가장 멀고, 낮은 화면에서는 무대에 양보해요. 높이는 처음에 잡혀서 치는 중에 무대가 움직이지 않아요 */}
      <StageAdSpace dark size="h-[50px] w-[320px] max-w-full" className="relative z-10 mt-[env(safe-area-inset-top)] hidden h-[76px] shrink-0 [@media(max-width:767px)_and_(min-height:700px)]:flex" />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <StageCover song={song} size="bg" className="pointer-events-none absolute left-1/2 top-1/2 h-full min-h-[100vw] w-auto max-w-none -translate-x-1/2 -translate-y-1/2" />
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-black/45 sm:block" />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" />
        {duel ? (
          <div ref={headEl} className="pointer-events-none relative z-10 pt-[env(safe-area-inset-top)]">
            <div className="mx-auto flex max-w-[760px] items-start gap-2 px-3 pt-[33px] [text-shadow:0_2px_6px_#000]" data-stage-duel-head>
              <button type="button" onClick={() => setAsking(true)} aria-label={t('quit')} className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/35"><X size={17} /></button>
              <p className="min-w-0 flex-1"><b className="block truncate text-xs font-black text-[#7df5de]">{duel.names[0]}</b><span ref={scoreEl} className="block text-[23px] font-black italic leading-none tabular-nums">0</span></p>
              <p className="min-w-0 flex-1 text-right"><b className="block truncate text-xs font-black text-[#ffa3b5]">{duel.names[1]}{duel.gone && ` · ${t('duelGone')}`}</b><span ref={rivalEl} className="block text-[23px] font-black italic leading-none tabular-nums text-white/70">0</span></p>
            </div>
            <div className="absolute inset-x-0 h-[3px] bg-white/10" style={{ top: 'calc(env(safe-area-inset-top) + 26px)' }}><div ref={doneEl} className="h-full origin-left bg-white/70" style={{ transform: 'scaleX(0)' }} /></div>
          </div>
        ) :
        <div className="pointer-events-none relative z-10 bg-gradient-to-b from-black/70 to-transparent pb-5 pt-[env(safe-area-inset-top)]">
          <div className="h-[3px] bg-white/15"><div ref={doneEl} className="h-full origin-left" style={{ transform: 'scaleX(0)', background: song.art.neon }} /></div>
          <div className="mx-auto flex max-w-[480px] items-start justify-between px-3 pt-2.5">
            <button type="button" onClick={pause} aria-label={t('pause')} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/35"><Pause size={18} fill="currentColor" /></button>
            {practice && <p className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-black text-[#6a22b8]">{t('tutorial')}<span className="text-xs tabular-nums text-[#6a22b8]/70">{step + 1}/5</span></p>}
            {practice && <button type="button" onClick={onSkip} className="pointer-events-auto h-11 rounded-full border border-white/25 bg-black/35 px-4 text-sm font-black">{t('skip')}</button>}
            <div className={`text-right italic tabular-nums ${practice ? 'hidden' : ''}`}><span ref={scoreEl} className="block text-[26px] font-black leading-none">0</span><span ref={accEl} className="mt-1 block text-xs font-bold text-white/70">100.00%</span></div>
          </div>
        </div>}
        {duel && <p ref={countEl} aria-hidden className="pointer-events-none absolute inset-x-0 top-[36%] z-10 text-center text-[120px] font-black italic leading-none text-white [text-shadow:0_6px_30px_rgba(0,0,0,.7)]" />}
        {duel && <div ref={versusEl} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" style={{ opacity: 0 }}><StageVersus names={duel.names} /></div>}
        {practice && phase === 'play' && <p className="pointer-events-none absolute inset-x-0 top-[15%] z-10 whitespace-pre-line break-keep px-6 text-center text-lg font-black leading-snug [text-shadow:0_2px_8px_#000]">{t((['tut0', 'tut1', 'tutFlick', 'tutSlide', 'tut2'] as const)[step])}<span className="mt-1 hidden text-sm font-bold [@media(hover:hover)_and_(pointer:fine)]:block">{t('howKeys')}</span></p>}
        {asking && duel && phase === 'play' && (
          <div role="alertdialog" aria-label={t('duelQuit')} className="absolute inset-x-0 top-1/3 z-20 mx-auto w-[min(300px,calc(100%-40px))] rounded-3xl bg-[#15101f] p-5 text-center shadow-2xl">
            <p className="text-pretty text-lg font-black leading-snug">{t('duelQuit')}</p>
            <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => setAsking(false)} className="h-12 rounded-2xl bg-white font-black text-[#15101f]">{t('duelStay')}</button><button type="button" onClick={onQuit} className="h-12 rounded-2xl bg-white/15 font-black">{t('quit')}</button></div>
          </div>)}
        {phase !== 'play' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/75 px-8 text-center">
            <p className="mb-2 text-xl font-black">{t(phase === 'loading' ? 'loading' : phase === 'failed' ? 'failed' : duel ? 'duelCut' : 'paused')}</p>
            {phase === 'paused' && <button type="button" onClick={() => ctl.current?.resume()} className="h-14 w-full max-w-[260px] rounded-2xl bg-[#c94205] text-lg font-black">{t('resume')}</button>}
            {phase !== 'loading' && <button type="button" onClick={onQuit} className="h-12 w-full max-w-[260px] rounded-2xl bg-white/15 font-bold">{t('quit')}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
