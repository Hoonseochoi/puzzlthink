// 「플레이 미리보기」 on /puzzle-crime: real phone screenshots of EP.1 in a swipeable row (CSS scroll-snap, no JS), plus a
// short muted gameplay loop that only loads once it scrolls into view (PreviewLoop). Every shot shows a puzzle in
// progress, never a solution, a code, the culprit or an ending.
import PreviewLoop from './PreviewLoop';
import { PUZZLE_CRIME_ART } from '@/lib/puzzleCrime';

const SHOTS = [
  { file: 'phone-slitherlink', ko: '휴대폰 잠금은 슬리더링크로 푼다', en: 'The phone lock is a Slitherlink' },
  { file: 'study-evidence', ko: '서재 곳곳을 눌러 증거를 모은다', en: 'Tap around the study to collect evidence' },
  { file: 'memo-nonogram', ko: '메모 속 노노그램에 비밀번호가 숨어 있다', en: 'A Nonogram in a memo hides a passcode' },
  { file: 'secure-folder-colorlink', ko: '같은 색을 이어 보안 폴더를 연다', en: 'Link the colours to open the secure folder' },
  { file: 'evidence-combine', ko: '단서 두 장을 맞대어 추리한다', en: 'Put two clues together to deduce' },
  { file: 'accusation', ko: '증거를 골라 범인을 지목한다', en: 'Name the culprit, with evidence' },
] as const;

const COPY = {
  ko: { title: '플레이 미리보기', lead: '실제 게임 화면이에요. 퍼즐은 풀던 중인 모습만, 정답과 범인은 숨겼어요.', loop: '플레이 영상 (소리 없음)', swipe: '옆으로 넘겨 보세요' },
  en: { title: 'Play preview', lead: 'Real screens from the game. Puzzles are shown mid-solve; answers and the culprit stay hidden.', loop: 'Gameplay clip (no sound)', swipe: 'Swipe to see more' },
} as const;

export default function PlayPreview({ locale }: { locale: string }) {
  const en = locale === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const base = `${PUZZLE_CRIME_ART}/preview`;
  return (
    <section className="mt-12" aria-labelledby="play-preview">
      <div className="flex items-end justify-between gap-3">
        <h2 id="play-preview" className="text-[22px] font-black tracking-[-0.04em]">{c.title}</h2>
        <span className="pb-1 text-[11.5px] font-bold text-white/40 sm:hidden">{c.swipe} →</span>
      </div>
      <p className="mt-1 break-keep text-[13.5px] text-white/55">{c.lead}</p>
      <ul className="-mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:thin]">
        <li className="w-[218px] shrink-0 snap-start sm:w-[236px]">
          <PreviewLoop src={`${base}/loop`} poster={`${base}/loop-poster.webp`} label={c.loop} />
          <p className="mt-2 break-keep text-[12.5px] font-black leading-5 text-[#e8c77a]">{c.loop}</p>
        </li>
        {SHOTS.map((s, i) => (
          <li key={s.file} className="w-[218px] shrink-0 snap-start sm:w-[236px]">
            <figure>
              <div className="overflow-hidden rounded-[26px] bg-[#16110c] p-[5px] ring-1 ring-[#e8c77a]/25 shadow-[0_18px_40px_rgba(0,0,0,.45)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- fixed, pre-sized webp screenshots below the fold */}
                <img src={`${base}/${s.file}.webp`} alt={en ? s.en : s.ko} width={432} height={935} loading="lazy" decoding="async" className="block h-auto w-full rounded-[21px]" />
              </div>
              <figcaption className="mt-2 flex gap-2 break-keep text-[12.5px] font-bold leading-5 text-white/75">
                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-[#f5c400] px-1 font-mono text-[11px] font-black text-[#111]">{i + 1}</span>
                {en ? s.en : s.ko}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
