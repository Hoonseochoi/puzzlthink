'use client';
// 밀어내는 게이지의 멈춘 그림: 결과와 소개 화면에서 써요. 무대의 것은 stageDuelDraw.ts 가 매 프레임 그려요.
import { MINE, THEIRS } from './stageDuelDraw';

export default function StageDuelBar({ share, lead, moving = false, className = '' }: { share: number; /** 내가 몇 점 앞섰는지 */ lead?: number; /** 소개: 혼자 밀고 밀려요 */ moving?: boolean; className?: string }) {
  const at = `${(share * 100).toFixed(1)}%`, text = lead ? `+${Math.abs(lead).toLocaleString('en-US')}` : '';
  return (
    <div aria-hidden className={`relative h-7 overflow-hidden rounded-lg ${className}`} style={{ background: `linear-gradient(90deg,${THEIRS[1]},${THEIRS[0]})` }}>
      {moving && <style>{'@keyframes stage-tug{0%,100%{width:50%}18%{width:61%}34%{width:42%}52%{width:35%}70%{width:74%}84%{width:66%}}@media (prefers-reduced-motion:no-preference){.stage-tug{animation:stage-tug 7s cubic-bezier(.5,0,.3,1) infinite}}'}</style>}
      <div className={`absolute inset-y-0 left-0 ${moving ? 'stage-tug' : ''}`} style={{ width: at, background: `linear-gradient(90deg,${MINE[0]},${MINE[1]})` }}>
        <i className="absolute -inset-y-1 -right-[7px] w-[3px] rotate-[14deg] bg-white shadow-[0_0_14px_4px_rgba(255,255,255,.7)]" />
        {!!lead && lead > 0 && <b className="absolute inset-y-0 right-4 flex items-center text-[15px] font-black italic tabular-nums text-[#04231f]">{text}</b>}
      </div>
      {!!lead && lead < 0 && <b className="absolute inset-y-0 flex items-center text-[15px] font-black italic tabular-nums text-[#3b0413]" style={{ left: `calc(${at} + 16px)` }}>{text}</b>}
    </div>);
}
