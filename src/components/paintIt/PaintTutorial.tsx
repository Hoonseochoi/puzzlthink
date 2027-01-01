"use client";

// Paint it tutorial: five little boards (src/lib/paint/lessons.ts). Each shows the next push of its answer while the player
// follows it; any other push hides the arrow and the line above the board says what went wrong.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Check, ChevronRight, CircleHelp, RotateCcw, Sparkles, Swords, Undo2, X } from 'lucide-react';
import { textToDirs, type Dir } from '@/lib/paint/engine';
import { LESSONS } from '@/lib/paint/lessons';
import { TUTORIAL_KEY } from '@/lib/paintApi';
import PaintStage, { type PaintCtl } from './PaintStage';

type T = ReturnType<typeof useTranslations<'PaintIt'>>;
const clockNow = () => performance.now();

export default function PaintTutorial({ t, onPractice, onChallenge, onClose }: {
  t: T; onPractice?: () => void; onChallenge?: () => void; onClose?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [cleared, setCleared] = useState<boolean[]>(() => LESSONS.map(() => false));
  const [clock, setClock] = useState(0);
  const [round, setRound] = useState(0);
  const [dirs, setDirs] = useState<Dir[]>([]);
  const ctl = useRef<PaintCtl>(null);
  const finished = step >= LESSONS.length;
  const lesson = LESSONS[Math.min(step, LESSONS.length - 1)];

  useEffect(() => { setClock(clockNow()); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  const go = (i: number) => { setStep(i); setClock(clockNow()); setRound((r) => r + 1); setDirs([]); };
  const solved = () => {
    setCleared((c) => c.map((v, i) => (i === step ? true : v)));
    if (step === LESSONS.length - 1) { try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch { /* optional */ } }
  };

  // the next push of the answer, while the pushes so far follow it
  const hint = useMemo(() => {
    if (finished || cleared[step]) return null;
    const ans = textToDirs(lesson.answer) ?? [];
    if (dirs.length >= ans.length || dirs.some((d, i) => d !== ans[i])) return null;
    return { dir: ans[dirs.length] };
  }, [finished, cleared, step, lesson, dirs]);
  const offPath = !finished && !cleared[step] && !hint && dirs.length > 0;

  return (
    <section className="rounded-[24px] border border-white/10 bg-[#0d1233]/85 p-3.5 sm:p-5">
      <ol className="mb-3 flex items-center gap-1.5">
        {LESSONS.map((l, i) => (
          <li key={l.key} className="flex-1">
            <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined} aria-label={t(`tut.${l.key}.title`)}
              className={`h-1.5 w-full rounded-full transition ${cleared[i] ? 'bg-[#ff8fd0]' : i === step ? 'bg-white/60' : 'bg-white/12'}`} />
          </li>
        ))}
      </ol>

      {finished ? (
        <div className="pa-rise py-6 text-center">
          <Sparkles size={34} className="mx-auto text-[#ffd76a]" />
          <h2 className="mt-2 text-[22px] font-black tracking-[-0.04em] text-white">{t('tut.doneTitle')}</h2>
          <p className="mx-auto mt-1 max-w-[340px] break-keep text-[13px] leading-6 text-white/60">{t('tut.doneLead')}</p>
          <div className="mx-auto mt-5 flex max-w-[360px] flex-col gap-2">
            {onClose && <button type="button" onClick={onClose} className="pa-cta flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-white"><Check size={17} />{t('tut.backToGame')}</button>}
            {onChallenge && <button type="button" onClick={onChallenge} className="pa-cta flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-white"><Swords size={17} />{t('tut.toChallenge')}</button>}
            {onPractice && <button type="button" onClick={onPractice} className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[14px] font-black text-white/80"><Sparkles size={15} />{t('tut.toPractice')}</button>}
            <button type="button" onClick={() => go(0)} className="mt-1 text-[12px] font-bold text-white/45">{t('tut.again')}</button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[11px] font-black tracking-[0.12em] text-[#c9b4ff]">{t('tut.lesson', { n: step + 1, total: LESSONS.length })}</p>
          <h2 className="mt-0.5 text-[20px] font-black tracking-[-0.04em] text-white">{t(`tut.${lesson.key}.title`)}</h2>
          <p className="mt-1 min-h-[72px] break-keep text-[13px] leading-6 text-white/70">{offPath ? t(`tut.${lesson.key}.stuck`) : t(`tut.${lesson.key}.lead`)}</p>
          <div className="mx-auto mt-3 max-w-[340px]">
            <PaintStage key={`${step}-${round}`} ref={ctl} board={lesson.board} live={!cleared[step]} clock={() => clockNow() - clock}
              hint={hint} label={t('boardLabel')}
              onChange={() => setDirs(ctl.current?.pushes().map((p) => p.d) ?? [])} onSolved={solved} />
          </div>
          <p className="mt-2 text-center text-[11.5px] font-bold text-white/45">{t('tut.how')}</p>
          <div className="mt-3 flex items-center gap-1.5">
            {cleared[step] ? (
              <button type="button" onClick={() => go(step + 1)} className="pa-cta pa-pop flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[14px] font-black text-white">
                <Check size={16} />{step === LESSONS.length - 1 ? t('tut.finish') : t('tut.next')}<ChevronRight size={16} />
              </button>
            ) : (
              <>
                <button type="button" onClick={() => ctl.current?.undo()} disabled={dirs.length === 0} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[13px] font-black text-white/70 disabled:opacity-35"><Undo2 size={14} />{t('undo')}</button>
                <button type="button" onClick={() => ctl.current?.restart()} disabled={dirs.length === 0} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[13px] font-black text-white/70 disabled:opacity-35"><RotateCcw size={14} />{t('restart')}</button>
                <button type="button" onClick={() => go(step + 1)} className="rounded-2xl px-3 py-3 text-[12px] font-bold text-white/40">{t('tut.skip')}</button>
              </>
            )}
          </div>
          {cleared[step] && <p className="pa-pop mt-2 text-center text-[12.5px] font-black text-[#ffd6f0]">{t(`tut.${lesson.key}.done`)}</p>}
        </>
      )}
    </section>
  );
}

/** The ? button in the header: the tutorial in a window, over whatever is on screen. */
export function PaintHelp({ t, onOpen }: { t: T; onOpen?: (open: boolean) => void }) {
  const [open, set] = useState(false);
  const setOpen = useCallback((v: boolean) => { set(v); onOpen?.(v); }, [onOpen]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, setOpen]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t('helpOpen')} title={t('helpOpen')}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-white/70 hover:text-white">
        <CircleHelp size={16} />
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/65 p-2 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={t('helpTitle')} onClick={() => setOpen(false)}>
          <div className="pa-rise max-h-[94vh] w-full max-w-[460px] overflow-y-auto rounded-[26px] bg-[#0d1233] shadow-[0_20px_60px_rgba(0,0,0,0.6)]" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0d1233]/95 px-4 pb-1 pt-3">
              <h2 className="text-[15px] font-black text-white">{t('helpTitle')}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('close')} className="flex h-8 w-8 items-center justify-center rounded-lg text-white/55"><X size={18} /></button>
            </div>
            <div className="p-2 pt-0">
              <PaintTutorial t={t} onClose={() => setOpen(false)} />
              <ul className="mt-2 grid grid-cols-1 gap-1 px-2 pb-2 text-[11.5px] leading-5 text-white/60">
                {(['k1', 'k2', 'k3', 'k4'] as const).map((k) => <li key={k} className="flex gap-1.5"><span className="text-[#ffd76a]">✦</span><span className="break-keep">{t(`helpKeys.${k}`)}</span></li>)}
              </ul>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
