"use client";

// The card of TdColumnPopup: the 붉은 궁전 door, which one player has ever stood at, opening on a 퍼띵 바둑알.
// The numbers are the column's (src/content/game-theory/data/three-doors-runs.ts).
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PEOPLE_SAW, STARTED } from '@/content/game-theory/data/three-doors-runs';
import { countPromo } from '@/lib/promoEvents';
import { TD_COLUMN_PATH } from '@/lib/tdColumnPopup';
import { Door, PutStone, THEMES, TdRoom } from './TdArt';
import { TD_CSS } from './tdStyle';

const PALACE = THEMES.find((t) => t.id === 'palace')!;
const SEEN_BY = PEOPLE_SAW[PALACE.from];
const RUNS = STARTED.toLocaleString('en-US');

export default function TdColumnCard({ en, onShown, onClose }: { en: boolean; onShown: () => void; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const shown = useRef(false);
  useEffect(() => {
    if (!shown.current) { shown.current = true; onShown(); countPromo('row_shown', 'td-column-popup'); }
  }, [onShown]);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(true), 1100);
    return () => window.clearTimeout(timer);
  }, []);
  const close = () => { countPromo('banner_click', 'td-column-popup-close'); onClose(); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="td-column-title" onClick={close}>
      <style>{TD_CSS}</style>
      <div data-td-column-popup className="hall-pop relative my-auto w-full max-w-[340px] overflow-hidden rounded-[28px] bg-[#0f0709] text-center text-white shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ring-[#e0a94a]/45" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} aria-label={en ? 'Close' : '닫기'} className="absolute right-3 top-3 z-20 rounded-full bg-black/50 p-1.5 text-white/80 hover:text-white"><X size={18} /></button>
        <div className="td-stage h-[218px]" aria-hidden>
          <TdRoom theme={PALACE} />
          <div className="absolute inset-x-0 bottom-5 mx-auto flex items-end justify-center gap-3">
            {[0, 1, 2].map((v) => (
              <div key={v} className={v === 1 ? 'w-[108px]' : 'w-[78px] opacity-55'}>
                <Door theme={PALACE} v={v} state={v === 1 && open ? 'open' : 'idle'} reveal={v === 1 && open}
                  inside={v === 1 ? <div className="relative w-[64%]"><span className="td-burst" /><PutStone size={120} className="relative h-auto w-full" /></div> : null} />
              </div>
            ))}
          </div>
          <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#0f0709]" />
        </div>
        <div className="relative px-6 pb-4">
          <p className="text-[12px] font-black text-[#ffcf7a]">{en ? 'Three Doors: the record to 27 December' : '3개의 문, 12월 27일까지의 기록'}</p>
          <h2 id="td-column-title" className="mt-1.5 break-keep text-[23px] font-black leading-tight tracking-[-0.04em]">
            {en ? <>Only {SEEN_BY} person has ever<br />seen this door</> : <>이 문을 본 사람은<br />지금까지 단 {SEEN_BY}명</>}
          </h2>
          <p className="mt-2.5 break-keep text-[13.5px] leading-6 text-white/70">
            {en ? `First place took 16 runs. The keenest player has 2,020. We counted all ${RUNS} runs, and drew the doors you have not met yet.` : `1등은 16판 만에, 가장 많이 한 분은 2,020판. ${RUNS}판을 모두 세고, 아직 못 본 문까지 전부 담았어요.`}
          </p>
          <Link href={TD_COLUMN_PATH} onClick={() => { countPromo('banner_click', 'td-column-popup'); onClose(); }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#ffe29a,#e0a03a)] py-3.5 text-[15px] font-black text-[#2a1305] shadow-[0_10px_30px_rgba(224,160,58,.3)] transition hover:brightness-105">
            <BookOpen size={16} />{en ? 'Read the column' : '칼럼 보기'}<ArrowRight size={16} />
          </Link>
          <button type="button" onClick={close} className="mt-1 w-full rounded-[14px] py-2.5 text-[12.5px] font-bold text-white/55 hover:text-white/85">{en ? 'Close' : '닫기'}</button>
        </div>
      </div>
    </div>
  );
}
