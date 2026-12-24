"use client";

// 산타의 빙판 배달 tutorial: four little boards. 1 one push slides him all the way; 2 a tree stops him a cell short;
// 3 two houses, bump each one; 4 thin ice breaks behind him, so the order matters (right first and he is stuck).
// Each board shows the next push of its answer while the player follows it; any other push hides the hint.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Check, ChevronRight, CircleHelp, RotateCcw, Sparkles, Swords, Undo2, X } from 'lucide-react';
import { prepare, replay, slide, textToDirs, type Dir } from '@/lib/ice/engine';
import { LESSONS } from '@/lib/ice/lessons';
import { TUTORIAL_KEY } from '@/lib/iceApi';
import IceStage, { type IceCtl, type StageInfo } from './IceStage';

type T = ReturnType<typeof useTranslations<'IceDelivery'>>;
const clockNow = () => performance.now();


export default function IceTutorial({ t, onPractice, onChallenge, onClose }: {
  t: T; onPractice?: () => void; onChallenge?: () => void; onClose?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [cleared, setCleared] = useState<boolean[]>(() => LESSONS.map(() => false));
  const [clock, setClock] = useState(0);
  const [round, setRound] = useState(0);
  const [info, setInfo] = useState<StageInfo>({ pushes: 0, delivered: 0, houses: 0, done: false });
  const [dirs, setDirs] = useState<Dir[]>([]);
  const ctl = useRef<IceCtl>(null);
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
    const m = prepare(lesson.board), s = replay(lesson.board, dirs).state, d = ans[dirs.length];
    const r = slide(m, s, d);
    return { cell: r.delivered >= 0 ? m.houses[r.delivered] : r.state.p, dir: d };
  }, [finished, cleared, step, lesson, dirs]);
  const offPath = !finished && !cleared[step] && !hint && dirs.length > 0;

  return (
    <section className="rounded-[24px] border border-white/10 bg-[#0b1634]/85 p-3.5 sm:p-5">
      <ol className="mb-3 flex items-center gap-1.5">
        {LESSONS.map((l, i) => (
          <li key={l.key} className="flex-1">
            <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined} aria-label={t(`tut.${l.key}.title`)}
              className={`h-1.5 w-full rounded-full transition ${cleared[i] ? 'bg-[#ff7a7e]' : i === step ? 'bg-white/60' : 'bg-white/12'}`} />
          </li>
        ))}
      </ol>

      {finished ? (
        <div className="ice-rise py-6 text-center">
          <Sparkles size={34} className="mx-auto text-[#ffd76a]" />
          <h2 className="mt-2 text-[22px] font-black tracking-[-0.04em] text-white">{t('tut.doneTitle')}</h2>
          <p className="mx-auto mt-1 max-w-[340px] break-keep text-[13px] leading-6 text-white/60">{t('tut.doneLead')}</p>
          <div className="mx-auto mt-5 flex max-w-[360px] flex-col gap-2">
            {onClose && <button type="button" onClick={onClose} className="ice-cta flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-white"><Check size={17} />{t('tut.backToGame')}</button>}
            {onChallenge && <button type="button" onClick={onChallenge} className="ice-cta flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-white"><Swords size={17} />{t('tut.toChallenge')}</button>}
            {onPractice && <button type="button" onClick={onPractice} className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[14px] font-black text-white/80"><Sparkles size={15} />{t('tut.toPractice')}</button>}
            <button type="button" onClick={() => go(0)} className="mt-1 text-[12px] font-bold text-white/45">{t('tut.again')}</button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[11px] font-black tracking-[0.12em] text-[#ff9aa0]">{t('tut.lesson', { n: step + 1, total: LESSONS.length })}</p>
          <h2 className="mt-0.5 text-[20px] font-black tracking-[-0.04em] text-white">{t(`tut.${lesson.key}.title`)}</h2>
          <p className="mt-1 min-h-[48px] break-keep text-[13px] leading-6 text-white/70">{offPath ? t(`tut.${lesson.key}.stuck`) : t(`tut.${lesson.key}.lead`)}</p>
          <div className="mx-auto mt-3 max-w-[360px]">
            <IceStage key={`${step}-${round}`} ref={ctl} board={lesson.board} look="snow" live={!cleared[step]} clock={() => clockNow() - clock}
              hint={hint} label={t('boardLabel')}
              onChange={(i) => { setInfo(i); setDirs(ctl.current?.pushes().map((p) => p.d) ?? []); }} onDone={solved} />
          </div>
          <p className="mt-2 text-center text-[11.5px] font-bold text-white/45">{t('tut.how')}</p>
          <div className="mt-3 flex items-center gap-1.5">
            {cleared[step] ? (
              <button type="button" onClick={() => go(step + 1)} className="ice-cta ice-pop flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[14px] font-black text-white">
                <Check size={16} />{step === LESSONS.length - 1 ? t('tut.finish') : t('tut.next')}<ChevronRight size={16} />
              </button>
            ) : (
              <>
                <button type="button" onClick={() => ctl.current?.undo()} disabled={info.pushes === 0} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[13px] font-black text-white/70 disabled:opacity-35"><Undo2 size={14} />{t('undo')}</button>
                <button type="button" onClick={() => go(step)} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.05] py-3 text-[13px] font-black text-white/70"><RotateCcw size={14} />{t('restart')}</button>
                <button type="button" onClick={() => go(step + 1)} className="rounded-2xl px-3 py-3 text-[12px] font-bold text-white/40">{t('tut.skip')}</button>
              </>
            )}
          </div>
          {cleared[step] && <p className="ice-pop mt-2 text-center text-[12.5px] font-black text-[#ffd6d6]">{t(`tut.${lesson.key}.done`)}</p>}
        </>
      )}
    </section>
  );
}

/** The ? button in the header: the tutorial in a window, over whatever is on screen. */
export function IceHelp({ t }: { t: T }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t('helpOpen')} title={t('helpOpen')}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-white/70 hover:text-white">
        <CircleHelp size={16} />
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/65 p-2 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={t('helpTitle')} onClick={() => setOpen(false)}>
          <div className="ice-rise max-h-[94vh] w-full max-w-[460px] overflow-y-auto rounded-[26px] bg-[#0b1634] shadow-[0_20px_60px_rgba(0,0,0,0.6)]" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0b1634]/95 px-4 pb-1 pt-3">
              <h2 className="text-[15px] font-black text-white">{t('helpTitle')}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('close')} className="flex h-8 w-8 items-center justify-center rounded-lg text-white/55"><X size={18} /></button>
            </div>
            <div className="p-2 pt-0">
              <IceTutorial t={t} onClose={() => setOpen(false)} />
              <ul className="mt-2 grid grid-cols-1 gap-1 px-2 pb-2 text-[11.5px] leading-5 text-white/60">
                {(['k1', 'k2', 'k3', 'k4'] as const).map((k) => <li key={k} className="flex gap-1.5"><span className="text-[#ff8f8f]">❄</span><span className="break-keep">{t(`helpKeys.${k}`)}</span></li>)}
              </ul>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
