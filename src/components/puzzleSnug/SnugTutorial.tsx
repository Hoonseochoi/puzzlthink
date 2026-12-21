"use client";

// 퍼즐 스너그 tutorial: four small boards that each need one move to learn. 1 drag a piece in; 2 a tap turns it;
// 3 a flick mirrors it (the S never becomes a Z by turning); 4 a whole little planet, three pieces, one way.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Check, ChevronRight, CircleHelp, Hand, Lightbulb, MousePointer2, RotateCcw, Sparkles, Swords, X } from 'lucide-react';
import { cellsOf, orientOf, turnRaw, type Letter } from '@/lib/snug';
import { TUTORIAL_KEY } from '@/lib/snugApi';
import SnugPlay, { type SnugCtl } from './SnugPlay';
import { LOOK } from './SnugArt';

type T = ReturnType<typeof useTranslations<'PuzzleSnug'>>;
// Read in event handlers only, never while drawing.
const clockNow = () => performance.now();

/** A 4×4 board whose open cells are exactly piece `p` turned to `o`, in the middle. */
function slotBoard(p: Letter, o: number) {
  const n = 4;
  const cs = cellsOf(p, o);
  const h = Math.max(...cs.map(([r]) => r)) + 1, w = Math.max(...cs.map(([, c]) => c)) + 1;
  const r0 = Math.floor((n - h) / 2), c0 = Math.floor((n - w) / 2);
  const g = Array<string>(n * n).fill('#');
  for (const [r, c] of cs) g[(r + r0) * n + c + c0] = '.';
  return g.join('');
}

type Lesson = { key: 'drag' | 'tap' | 'flick' | 'whole'; board: string; pieces: string; answer?: string };
const LESSONS: Lesson[] = [
  { key: 'drag', board: slotBoard('g', 0), pieces: 'g' },
  { key: 'tap', board: slotBoard('h', orientOf('h', turnRaw(cellsOf('h', 0), 'cw'))), pieces: 'h' },
  { key: 'flick', board: slotBoard('i', orientOf('i', turnRaw(cellsOf('i', 0), 'flipV'))), pieces: 'i' },
  // made by scripts/puzzle-snug/pool.ts: the pole star fixed, the rose nebula, Saturn and the lava world loose; one way
  { key: 'whole', board: '#s..#' + 'sss..' + '.s#..' + '.....' + '#..a#', pieces: 'hjr', answer: '#sjj#' + 'sssjj' + 'rs#jh' + 'rrhhh' + '#rra#' },
];

export default function SnugTutorial({ t, en, sound, onPractice, onChallenge, onClose }: {
  t: T; en: boolean; sound: boolean; onPractice?: () => void; onChallenge?: () => void;
  /** In the ? window: the last card offers to go back to the game instead. */
  onClose?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [cleared, setCleared] = useState<boolean[]>(() => LESSONS.map(() => false));
  const [clock, setClock] = useState(0);
  const [round, setRound] = useState(0);
  const ctl = useRef<SnugCtl>(null);
  const finished = step >= LESSONS.length;
  const lesson = LESSONS[Math.min(step, LESSONS.length - 1)];

  const go = (i: number) => { setStep(i); setClock(clockNow()); setRound((r) => r + 1); };
  const solved = () => {
    setCleared((c) => c.map((v, i) => (i === step ? true : v)));
    if (step === LESSONS.length - 1) { try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch { /* optional */ } }
  };

  return (
    <section className="rounded-[24px] border border-white/10 bg-[#0a0d2c]/80 p-3.5 sm:p-5">
      {/* progress */}
      <ol className="mb-3 flex items-center gap-1.5">
        {LESSONS.map((l, i) => (
          <li key={l.key} className="flex-1">
            <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
              className={`h-1.5 w-full rounded-full transition ${cleared[i] ? 'bg-[#b49bff]' : i === step ? 'bg-white/60' : 'bg-white/12'}`} aria-label={t(`tut.${l.key}.title`)} />
          </li>
        ))}
      </ol>

      {finished ? (
        <div className="ps-rise py-6 text-center">
          <Sparkles size={34} className="mx-auto text-[#ffd76a]" />
          <h2 className="mt-2 text-[22px] font-black tracking-[-0.04em] text-white">{t('tut.doneTitle')}</h2>
          <p className="mx-auto mt-1 max-w-[340px] break-keep text-[13px] leading-6 text-white/60">{t('tut.doneLead')}</p>
          <div className="mx-auto mt-5 flex max-w-[360px] flex-col gap-2">
            {onClose && <button type="button" onClick={onClose} className="ps-cta flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-[#140f33]"><Check size={17} />{t('tut.backToGame')}</button>}
            {onChallenge && <button type="button" onClick={onChallenge} className="ps-cta flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-[#140f33]"><Swords size={17} />{t('tut.toChallenge')}</button>}
            {onPractice && <button type="button" onClick={onPractice} className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[14px] font-black text-white/80"><Sparkles size={15} />{t('tut.toPractice')}</button>}
            <button type="button" onClick={() => go(0)} className="mt-1 text-[12px] font-bold text-white/45">{t('tut.again')}</button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[11px] font-black tracking-[0.12em] text-[#b49bff]">{t('tut.lesson', { n: step + 1, total: LESSONS.length })}</p>
          <h2 className="mt-0.5 text-[20px] font-black tracking-[-0.04em] text-white">{t(`tut.${lesson.key}.title`)}</h2>
          <p className="mt-1 break-keep text-[13px] leading-6 text-white/65">{t(`tut.${lesson.key}.lead`, { piece: en ? LOOK[lesson.pieces[0] as Letter].en : LOOK[lesson.pieces[0] as Letter].ko })}</p>
          {lesson.key !== 'whole' && lesson.key !== 'drag' && (
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11.5px] leading-4">
              <p className="flex items-start gap-1.5 rounded-xl bg-white/[0.05] px-2.5 py-2 text-white/70"><Hand size={13} className="mt-px shrink-0 text-[#b49bff]" />{t(`tut.${lesson.key}.touch`)}</p>
              <p className="flex items-start gap-1.5 rounded-xl bg-white/[0.05] px-2.5 py-2 text-white/70"><MousePointer2 size={13} className="mt-px shrink-0 text-[#b49bff]" />{t(`tut.${lesson.key}.mouse`)}</p>
            </div>
          )}
          <div className="mx-auto mt-4 max-w-[340px]">
            <SnugPlay key={`${step}-${round}`} board={lesson.board} pieces={lesson.pieces} answer={lesson.answer ?? null} clock={clock} sound={sound}
              maxCell={lesson.key === 'whole' ? 60 : 64} gid={`pst${step}`} ctl={ctl} onSolved={solved}
              labels={{ tray: t('trayLabel'), board: t('boardLabel'), piece: (p) => t('pieceLabel', { name: en ? LOOK[p].en : LOOK[p].ko, n: cellsOf(p, 0).length }) }} />
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            {cleared[step] ? (
              <button type="button" onClick={() => go(step + 1)} className="ps-cta ps-pop flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[14px] font-black text-[#140f33]">
                <Check size={16} />{step === LESSONS.length - 1 ? t('tut.finish') : t('tut.next')}<ChevronRight size={16} />
              </button>
            ) : (
              <>
                <button type="button" onClick={() => go(step)} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[13px] font-black text-white/70"><RotateCcw size={14} />{t('restart')}</button>
                {lesson.key === 'whole' && <button type="button" onClick={() => ctl.current?.hint()} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[13px] font-black text-white/70"><Lightbulb size={14} />{t('hint')}</button>}
                <button type="button" onClick={() => go(step + 1)} className="rounded-2xl px-3 py-3 text-[12px] font-bold text-white/40">{t('tut.skip')}</button>
              </>
            )}
          </div>
          {cleared[step] && <p className="ps-pop mt-2 text-center text-[12.5px] font-black text-[#cfc4ff]">{t(`tut.${lesson.key}.done`)}</p>}
        </>
      )}
    </section>
  );
}

/** The ? button in every 퍼즐 스너그 header: the controls tutorial in a window, over whatever is on screen. */
export function SnugHelp({ t, en, sound }: { t: T; en: boolean; sound: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t('helpOpen')} title={t('helpOpen')} data-snug-help
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-white/70 hover:text-white">
        <CircleHelp size={16} />
      </button>
      {/* drawn on <body>: the header's blur would otherwise hold a fixed window inside it */}
      {open && createPortal(
        <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/65 p-2 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={t('helpTitle')} onClick={() => setOpen(false)}>
          <div className="ps-rise max-h-[94vh] w-full max-w-[460px] overflow-y-auto rounded-[26px] bg-[#0b0f36] shadow-[0_20px_60px_rgba(0,0,0,0.6)]" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0b0f36]/95 px-4 pb-1 pt-3">
              <h2 className="text-[15px] font-black text-white">{t('helpTitle')}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('close')} className="flex h-8 w-8 items-center justify-center rounded-lg text-white/55"><X size={18} /></button>
            </div>
            <div className="p-2 pt-0">
              <SnugTutorial t={t} en={en} sound={sound} onClose={() => setOpen(false)} />
              <ul className="mt-2 grid grid-cols-1 gap-1 px-2 pb-2 text-[11.5px] leading-5 text-white/55 sm:grid-cols-2">
                {(['k1', 'k2', 'k3', 'k4'] as const).map((k) => <li key={k} className="flex gap-1.5"><span className="text-[#b49bff]">✦</span><span className="break-keep">{t(`helpKeys.${k}`)}</span></li>)}
              </ul>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
