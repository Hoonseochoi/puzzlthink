"use client";

// The card of HalfNewsPopup: a few of the new shapes, one of them cut open again and again, the HELL shapes among them and their icon.
import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight, Flame, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { countPromo } from '@/lib/promoEvents';
import { halver, unpackRings } from '@/lib/half/geometry';
import { HALF_SOLO_EVENT, type HalfNews } from '@/lib/halfNews';
import HalfThumb from './HalfThumb';
import { HfIconStone } from './HalfIcons';

const COPY = {
  ko: { kicker: '퍼즐하프 솔로', title: (n: number) => `신기한 도형 ${n}개가 새로 나왔어요!`, body: '세상의 신기한 물건들을 모았어요. 자르면 속도 보여요.', hell: (n: number) => `그중 ${n}개는 HELL 도형이에요`, icon: '50.0 : 50.0이면 「찬란한 반반」 아이콘', go: '솔로 하러 가기', close: '닫기' },
  en: { kicker: 'Puzzle Half Solo', title: (n: number) => `${n} curious new shapes are here!`, body: 'Odd and wonderful things from all over. Cut one and see what is inside.', hell: (n: number) => `${n} of them are HELL shapes`, icon: 'Cut one at 50.0 : 50.0 for the Radiant Half icon', go: 'Play solo', close: 'Close' },
} as const;

export default function HalfNewsCard({ news, inGame, onShown, onClose }: { news: HalfNews; inGame: boolean; onShown: () => void; onClose: () => void }) {
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'], shown = useRef(false), [open, setOpen] = useState(0);
  useEffect(() => { if (!shown.current) { shown.current = true; onShown(); countPromo('row_shown', 'half-news'); } }, [onShown]);
  useEffect(() => { // one after the other is cut open
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setOpen((v) => v + 1), 1300); return () => window.clearInterval(id);
  }, []);
  const close = () => { countPromo('banner_click', 'half-news-close'); onClose(); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  const go = (e: React.MouseEvent) => {
    countPromo('banner_click', 'half-news');
    // the lobby is open under this card: it takes the word itself; the entry screen reads the address
    if (inGame && document.querySelector('[data-half-lobby]')) { e.preventDefault(); window.dispatchEvent(new Event(HALF_SOLO_EVENT)); }
    onClose();
  };
  const shapes = news.shapes.slice(0, 6);
  return (
    <div className="fixed inset-0 z-[215] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="half-news-title" onClick={close}>
      <div data-half-news className="hall-pop hf-bg relative my-auto w-full max-w-[360px] overflow-hidden rounded-[28px] text-center text-white shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ring-white/20" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} aria-label={c.close} className="absolute right-3 top-3 z-20 rounded-full bg-black/40 p-1.5 text-white/80 hover:text-white"><X size={18} /></button>
        <div className="px-5 pb-4 pt-6">
          <p className="text-[12px] font-black text-[#ffb3a6]">{c.kicker}</p>
          <h2 id="half-news-title" className="mt-1.5 break-keep text-[23px] font-black leading-tight tracking-[-0.04em]">{c.title(news.n)}</h2>
          {shapes.length > 0 && <div className="mt-3 grid grid-cols-3 gap-1" aria-hidden>{shapes.map((s, i) => <span key={s.idx} className="relative mx-auto block h-[98px] w-[98px]">{[false, true].map((cut) => <HalfThumb key={String(cut)} rings={s.rings} skin={s.skin} art={s.art} seed={s.idx} size={98} cut={cut ? halver(unpackRings(s.rings), 1.2 + i * 0.35) : undefined} className={`absolute inset-0 transition-opacity duration-300 ${(open % shapes.length === i) === cut ? '' : 'opacity-0'}`} />)}</span>)}</div>}
          <p className="mt-2 break-keep text-[13.5px] font-medium leading-[21px] text-white/75">{c.body}</p>
          {news.hell > 0 && <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[linear-gradient(100deg,rgba(255,90,31,.34),rgba(120,20,60,.4))] px-3.5 py-3 text-left"><HfIconStone id="hfnews" name="" size={50} tier="radiant" /><span className="min-w-0"><span className="flex items-center gap-1 text-[14px] font-black text-[#ffd84a]"><Flame size={15} fill="#ff5a1f" />{c.hell(news.hell)}</span><span className="mt-0.5 block break-keep text-[12px] font-bold leading-[17px] text-white/80">{c.icon}</span></span></div>}
          <Link href="/puzzle-half?mode=solo#play" onClick={go} data-half-news-go className="hf-cta mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black">{c.go}<ArrowRight size={17} /></Link>
          <button type="button" onClick={close} className="mt-1 w-full rounded-2xl py-2.5 text-[12.5px] font-bold text-white/55 hover:text-white/85">{c.close}</button>
        </div>
      </div>
    </div>
  );
}
