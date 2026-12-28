// 무나님's own words on reaching floor 100 of 퍼즐의 탑, left as a comment under the muna-tower-100 post on
// 2026-12-28 and carried here word for word at the owner's request; only the paragraph break is ours, and the
// English is our translation. Same card as killer-speech, one floor later.
import type { Loc } from '../masters-kit';

const SPEECH_KO = [
  '좋은 컨텐츠 즐길수 있어서 영광이었습니다 제가 슬리더 링크를 그리 잘하지 못해서 좋아하지 않는 편인데 생각보다 많이...자주... 나와서 아 이건 내가 극복안하면 이 탑을 못오르겠구나라는 생각으로 임했습니다. 그렇다보니 막힌다면 시간 끌지 말고 바로 재시작을 하기도 했습니다.',
  '1등분 보다는 약간 양으로 밀어붙인 감이 없잖아 있지만 나름대로 포기 하지 않고 계속 달리다보니 이런 댓글도 적을수 있는것같아서 기쁩니다 감사합니다!',
];

const SPEECH_EN = [
  "It was an honour to get to enjoy content this good. I'm not all that good at Slitherlink, so it isn't a favourite of mine — and it turned up more, and more often, than I expected. So I went in thinking: if I don't get past this, I'm not getting up this tower. Whenever I got stuck, I didn't drag it out; I just restarted straight away.",
  'I will admit I pushed through more by sheer volume than by polish, but I kept running at it without giving up, and now I get to write a comment like this one. That makes me happy. Thank you!',
];

/** 무나님's 소감 as a letter card, the same one 킬러님's words are in. */
export function MunaSpeech({ loc }: { loc: Loc }) {
  const ko = loc === 'ko';
  const paras = ko ? SPEECH_KO : SPEECH_EN;
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-[#f5c451]/30 bg-[radial-gradient(120%_60%_at_50%_0%,rgba(245,196,81,.14),transparent_60%),rgba(255,255,255,.03)] px-5 pb-6 pt-7 sm:px-8">
      <span aria-hidden className="pointer-events-none absolute -top-5 right-4 select-none font-serif text-[110px] leading-none text-[#f5c451]/20">”</span>
      <p className="relative text-[11px] font-black tracking-[0.3em] text-[#f5c451]">{ko ? '퍼즐의 탑 100층 · 두 번째 달성자' : 'PUZZLE TOWER FLOOR 100 · THE SECOND'}</p>
      <blockquote className="relative mt-4 space-y-4 break-keep text-[15px] leading-8 text-white/85">
        {paras.map((t, i) => <p key={i}>{t}</p>)}
      </blockquote>
      <figcaption className="relative mt-5 text-right text-[13.5px] font-black text-[#ffe9a8]">— {ko ? '무나, 퍼즐의 탑 두 번째 정복자' : '무나, second to conquer Puzzle Tower'}</figcaption>
      {!ko && <p className="relative mt-1.5 text-right text-[11.5px] text-white/40">Translated from Korean.</p>}
    </figure>
  );
}
