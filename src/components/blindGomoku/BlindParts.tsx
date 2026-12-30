"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, FlipHorizontal2, Pause, Play } from 'lucide-react';
import { coordinateLabel, type GomokuMove, type StoneOwner } from '@/lib/blindGomoku';
import { PANEL_TITLE } from '@/components/ui/gameUi';
import BlindStone from './BlindStone';
import { STONE_VARS } from './stoneArt';

/**
 * Replay of a finished game: starts at the final move with the board flipped to the truth side;
 * `truth` toggles which face is up, so the game can be replayed as the players saw it (blindfolds on)
 * or with black and white showing. A new `key` (a new game) resets it.
 */
export function useReplay(moves: GomokuMove[], active: boolean, key: string) {
  const [state, setState] = useState({ key, step: moves.length, playing: false, truth: true });
  // A new game (or a new finished position) jumps to its last move, truth side up.
  if (state.key !== key) setState({ key, step: moves.length, playing: false, truth: true });
  const current = state.key === key;
  const step = current ? state.step : moves.length;
  const playing = current && state.playing;
  const truth = !current || state.truth;

  useEffect(() => {
    if (!playing || !active) return;
    const timer = window.setInterval(() => {
      setState((s) => (s.step >= moves.length ? { ...s, playing: false } : { ...s, step: s.step + 1 }));
    }, 560);
    return () => window.clearInterval(timer);
  }, [playing, active, moves.length]);

  return {
    step,
    playing,
    truth,
    flip: () => setState((s) => ({ ...s, truth: !s.truth })),
    setStep: (n: number) => setState((s) => ({ ...s, playing: false, step: Math.max(0, Math.min(moves.length, n)) })),
    toggle: () => setState((s) => ({ ...s, playing: !s.playing, step: s.step >= moves.length ? 0 : s.step })),
  };
}

/** Controls under the flipped board after the game: step back and forth, auto-play, slider. */
export function ReplayBar({ moves, replay }: { moves: GomokuMove[]; replay: ReturnType<typeof useReplay> }) {
  const t = useTranslations('BlindGomoku');
  const shown = moves[replay.step - 1];
  return (
    <div className="mt-4 rounded-[12px] border border-white/10 bg-black/45 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={`${PANEL_TITLE} flex items-center gap-1.5`}>{t('replay')}<span className="inline-flex items-center gap-1 normal-case tracking-normal text-white/35">{replay.truth ? <Eye size={11} /> : <EyeOff size={11} />}{replay.truth ? t('truthVisible') : t('colorsOnly')}</span></p>
          <p className="mt-1 text-xs font-bold text-white/70">{shown ? t('replayMove', { step: replay.step, total: moves.length, coordinate: coordinateLabel(shown.row, shown.col) }) : t('replayStart')}</p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={replay.flip} aria-pressed={replay.truth} aria-label={replay.truth ? t('flipToColors') : t('flipToTruth')} className="mr-1 inline-flex items-center gap-1.5 rounded-md border border-[#ffd166]/45 bg-[#ffd166]/10 px-2.5 py-2 text-[11px] font-black text-[#ffe6a1] hover:bg-[#ffd166]/20">
            <FlipHorizontal2 size={14} /><span className="hidden min-[380px]:inline">{replay.truth ? t('flipToColors') : t('flipToTruth')}</span>
          </button>
          <button type="button" aria-label={t('previous')} onClick={() => replay.setStep(replay.step - 1)} className="rounded-md border border-white/10 bg-white/5 p-2 text-white/70 hover:bg-white/10"><ChevronLeft size={16} /></button>
          <button type="button" aria-label={replay.playing ? t('pause') : t('play')} onClick={replay.toggle} className="rounded-md bg-[#ffd166] p-2 text-[#17120a]">{replay.playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <button type="button" aria-label={t('next')} onClick={() => replay.setStep(replay.step + 1)} className="rounded-md border border-white/10 bg-white/5 p-2 text-white/70 hover:bg-white/10"><ChevronRight size={16} /></button>
        </div>
      </div>
      <input aria-label={t('replaySlider')} type="range" min={0} max={moves.length} value={replay.step} onChange={(event) => replay.setStep(Number(event.target.value))} className="mt-3 w-full accent-[#ffd166]" />
    </div>
  );
}

// ---- Two-tap placing on touch screens ----------------------------------------------------------------------
// 15 lines on a phone leave about 21px a point, and a stone in the wrong place cannot be told apart later: the first tap
// aims, the second (or the button under the board) places. 「한 번에 두기」 turns that off on this device.
const QUICK_KEY = 'puzzlthink_blindgomoku_quick';
const quickListeners = new Set<() => void>();
const subscribeQuick = (fn: () => void) => { quickListeners.add(fn); return () => { quickListeners.delete(fn); }; };
const readQuick = () => { try { return localStorage.getItem(QUICK_KEY) === '1'; } catch { return false; } };
// A finger on the page settles it when the device does not call itself a touch screen (a laptop with one, some browsers).
let touched = false;
const isTouch = () => touched || window.matchMedia?.('(pointer: coarse)').matches === true;
const subscribeTouch = (fn: () => void) => {
  const down = (event: PointerEvent) => { if (event.pointerType === 'touch' && !touched) { touched = true; fn(); } };
  window.addEventListener('pointerdown', down, true);
  return () => window.removeEventListener('pointerdown', down, true);
};

/** The point aimed at, for the position with `turn` stones (a new position forgets it). `aiming` is false with a mouse. */
export function useAim(turn: number) {
  const touch = useSyncExternalStore(subscribeTouch, isTouch, () => false);
  const quick = useSyncExternalStore(subscribeQuick, readQuick, () => false);
  const [aimed, setAimed] = useState<{ turn: number; cell: number } | null>(null);
  return {
    touch, quick, aiming: touch && !quick,
    cell: aimed && aimed.turn === turn ? aimed.cell : null,
    set: (cell: number) => setAimed({ turn, cell }),
    setQuick: (on: boolean) => { try { localStorage.setItem(QUICK_KEY, on ? '1' : '0'); } catch { /* this page only */ } setAimed(null); quickListeners.forEach((fn) => fn()); },
  };
}

/** Under the board while it is played: the peek, and on touch the button that places the stone aimed at. */
export function PlayBar({ aim, canPlace, onPlace, peeksLeft, peekSeconds, canPeek, onPeek }: {
  aim: ReturnType<typeof useAim>; canPlace: boolean; onPlace: (row: number, col: number) => void;
  peeksLeft: number; /** Counting down now; 0 while closed. */ peekSeconds: number; canPeek: boolean; onPeek: () => void;
}) {
  const t = useTranslations('BlindGomoku');
  const cell = canPlace ? aim.cell : null;
  return (
    <div className="mx-auto mt-3 w-full max-w-[700px]" style={STONE_VARS}>
      <div className={`grid gap-2 ${aim.aiming ? 'grid-cols-[1fr_1.35fr]' : ''}`}>
        <button type="button" onClick={onPeek} disabled={!canPeek} aria-label={`${t('revealButton')} · ${t('usesLeft', { count: peeksLeft })}`}
          className="flex h-[52px] items-center justify-center gap-2 rounded-[12px] border border-[#ffd166]/45 bg-[#ffd166]/10 px-3 text-[13px] font-black text-[#ffe6a1] transition active:translate-y-px enabled:hover:bg-[#ffd166]/20 disabled:border-white/10 disabled:bg-white/[.03] disabled:text-white/35">
          <Eye size={17} className="shrink-0" />
          <span className="whitespace-nowrap">{peekSeconds > 0 ? t('peekClosing', { seconds: peekSeconds }) : t('peek')}</span>
          <span className="flex gap-1" aria-hidden>{[0, 1].map((i) => <i key={i} className={`h-2 w-2 rounded-full ${i < peeksLeft ? 'bg-[#ffd166]' : 'bg-white/15'}`} />)}</span>
        </button>
        {aim.aiming && (
          <button type="button" disabled={cell === null} onClick={() => { if (cell !== null) onPlace(Math.floor(cell / 15), cell % 15); }}
            className={`flex h-[52px] items-center justify-center gap-2 rounded-[12px] px-3 text-[14px] font-black transition active:translate-y-px ${cell === null ? 'border border-dashed border-white/15 text-white/40' : 'bg-[#ffd166] text-[#17120a]'}`}>
            {cell === null ? t('aimFirst') : <><Check size={17} />{t('placeHere', { at: coordinateLabel(Math.floor(cell / 15), cell % 15) })}</>}
          </button>
        )}
      </div>
      {aim.touch && (
        <label className="mt-2 flex cursor-pointer items-center justify-end gap-2 py-1 text-[11px] font-bold text-white/45">
          <input type="checkbox" checked={aim.quick} onChange={(event) => aim.setQuick(event.target.checked)} className="h-4 w-4 accent-[#ffd166]" />{t('quickPlace')}
        </label>
      )}
    </div>
  );
}

/** Who plays which side and whose move it is, over the board. `extra` sits in the seat (peeks left, the clock). */
export function TurnBar({ seats, turn }: { seats: { name: string; owner: StoneOwner; note?: ReactNode; thinking?: boolean }[]; turn: StoneOwner | null }) {
  const t = useTranslations('BlindGomoku');
  return (
    <div className="mx-auto mb-3 grid w-full max-w-[700px] grid-cols-2 gap-2" style={STONE_VARS}>
      {seats.map((seat) => {
        const on = turn === seat.owner;
        return (
          <div key={seat.owner} data-on={on || undefined} className={`bg-seat flex min-w-0 items-center gap-2.5 rounded-[12px] border px-2.5 py-2 ${on ? 'border-[#ffd166]/70 bg-[#ffd166]/[.12]' : `border-white/10 bg-black/25 ${turn ? 'opacity-60' : ''}`}`}>
            <span className="h-8 w-8 shrink-0"><BlindStone owner={seat.owner} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-extrabold leading-tight text-[#eef1f7]">{seat.name}</span>
              <span className="mt-0.5 block text-[11px] font-bold leading-tight text-white/50">{t(seat.owner === 'black' ? 'sideBlack' : 'sideWhite')}{on && seat.thinking && <span className="bg-dots text-[#ffd166]" aria-hidden><i /><i /><i /></span>}</span>
            </span>
            {seat.note}
          </div>
        );
      })}
    </div>
  );
}

/** The end of a game under the board: who won, and the game in three numbers. */
export function ResultHead({ tone, title, facts }: { tone: 'win' | 'loss' | 'draw'; title: string; facts: { label: string; value: string }[] }) {
  const line: (StoneOwner | null)[] = tone === 'win' ? ['black', 'black', 'black', 'black', 'black'] : tone === 'loss' ? ['white', 'white', 'white', 'white', 'white'] : ['black', 'white', null, 'black', 'white'];
  return (
    <section className={`bg-rise mx-auto mt-4 w-full max-w-[700px] overflow-hidden rounded-[16px] border px-4 py-5 text-center ${tone === 'win' ? 'border-[#ffd166]/50 bg-[#1d4f43]' : 'border-white/10 bg-[#1b2238]'}`} style={STONE_VARS}>
      <div className="flex justify-center gap-1.5" aria-hidden>{line.map((owner, i) => <span key={i} className="bg-rise h-8 w-8" style={{ animationDelay: `${0.12 + i * 0.07}s` }}>{owner ? <span className="relative block h-full w-full"><span className="bg-face" data-face={owner} /></span> : <BlindStone />}</span>)}</div>
      <h2 className="mt-3 break-keep text-[22px] font-black leading-tight tracking-tight text-[#fff8e0] sm:text-[26px]">{title}</h2>
      <dl className="mx-auto mt-4 flex max-w-[360px] justify-center divide-x divide-white/15">
        {facts.map((f) => <div key={f.label} className="flex-1 px-2"><dt className="text-[11px] font-bold text-white/55">{f.label}</dt><dd className="mt-0.5 text-[16px] font-black tabular-nums text-white">{f.value}</dd></div>)}
      </dl>
    </section>
  );
}
