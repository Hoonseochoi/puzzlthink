// 퍼즐 크라임 EP.1 trailer: the 21 s vertical ad, at the top of /puzzle-crime and the EP.1 page. Plays on tap (with
// controls), loads only its poster and metadata until then. Silent: the cut has no sound.
import { Lock } from 'lucide-react';
import { PUZZLE_CRIME_ART } from '@/lib/puzzleCrime';
import { SITE_URL } from '@/lib/seo';

export const TRAILER = {
  src: `${PUZZLE_CRIME_ART}/trailer-ep1.mp4`,
  poster: `${PUZZLE_CRIME_ART}/trailer-ep1-poster.jpg`,
  seconds: 22,
  uploaded: '2026-11-29',
};

/** schema.org VideoObject for the trailer (put it in the page's JSON-LD graph). */
export function trailerJsonLd(locale: string) {
  const en = locale === 'en';
  return {
    '@type': 'VideoObject',
    name: en ? 'Puzzle Crime EP.1 — official trailer' : '퍼즐 크라임 EP.1 공식 트레일러 — 사라진 퍼즐 작가의 서재',
    description: en
      ? 'A new kind of mystery puzzle: unlock a phone with a Slitherlink, fill a Nonogram, link colours, open locks and combine evidence to find the culprit.'
      : '신개념 추리퍼즐 퍼즐 크라임. 슬리더링크로 휴대폰 잠금을 풀고, 노노그램과 컬러 잇기로 비밀번호를 찾고, 단서를 조합해 범인을 밝히는 모바일 방탈출 게임.',
    thumbnailUrl: `${SITE_URL}${TRAILER.poster}`,
    contentUrl: `${SITE_URL}${TRAILER.src}`,
    uploadDate: TRAILER.uploaded,
    duration: `PT${TRAILER.seconds}S`,
  };
}

export default function Trailer({ locale, className = '' }: { locale: string; className?: string }) {
  const en = locale === 'en';
  return (
    <section id="trailer" aria-labelledby="pc-trailer" className={`relative scroll-mt-32 overflow-hidden bg-[radial-gradient(90%_70%_at_50%_0%,#3a1410_0%,#0b0a0e_70%)] px-4 pb-6 pt-5 text-[#eceae4] ${className}`}>
      <div className="mx-auto flex max-w-[420px] items-center justify-between gap-2">
        <h2 id="pc-trailer" className="flex items-center gap-2 text-[15px] font-black tracking-[-0.02em]">
          <span className="rounded-[5px] bg-[#d0473f] px-1.5 py-[3px] font-mono text-[9.5px] font-black tracking-[0.16em] text-white">TRAILER</span>
          {en ? 'Puzzle Crime EP.1' : '퍼즐 크라임 EP.1 트레일러'}
        </h2>
        {/* the game itself is still locked (supporters-first playtest): the trailer is for everyone */}
        <span className="flex items-center gap-1 rounded-full bg-[#ffb547]/15 px-2 py-[3px] font-mono text-[9.5px] font-black tracking-[0.1em] text-[#ffb547] ring-1 ring-[#ffb547]/40"><Lock size={10} strokeWidth={2.8} />OPEN SOON</span>
      </div>
      <p className="mx-auto mt-1 max-w-[420px] text-[11px] font-bold text-white/45">{en ? '22 s · no sound · the game opens to everyone soon' : '22초 · 소리 없음 · 게임은 곧 모두에게 열려요'}</p>
      <div className="mx-auto mt-3 w-full max-w-[340px] overflow-hidden rounded-[22px] bg-black shadow-[0_18px_50px_rgba(0,0,0,.6)] ring-1 ring-white/10">
        <video
          className="block aspect-[9/16] w-full bg-black object-cover"
          src={TRAILER.src} poster={TRAILER.poster}
          controls playsInline muted preload="metadata"
          aria-label={en ? 'Puzzle Crime EP.1 trailer' : '퍼즐 크라임 EP.1 트레일러 영상'}
        />
      </div>
    </section>
  );
}
