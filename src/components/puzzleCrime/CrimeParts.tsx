// 퍼즐 크라임 look: evidence tape, the case-file card of an episode and the "후원자 먼저 공개" badge. Server components (no state),
// shared by /puzzle-crime, the /originals hero and the home originals row.
import { Heart, Unlock, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { castArt, PUZZLE_CRIME_ART, PUZZLE_CRIME_NAME, type PuzzleCrimeEpisode } from '@/lib/puzzleCrime';
import PuzzleCrimePlay from './PuzzleCrimePlay';

const TAPE_KO = 'CRIME SCENE · DO NOT CROSS · 퍼즐 크라임 · ';
const TAPE_EN = 'CRIME SCENE · DO NOT CROSS · PUZZLE CRIME · ';

/** A strip of yellow evidence tape across its (overflow-hidden) parent. */
export function CrimeTape({ locale, className = '', rotate = -4 }: { locale: string; className?: string; rotate?: number }) {
  const text = (locale === 'en' ? TAPE_EN : TAPE_KO).repeat(6);
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute -inset-x-10 flex h-[26px] items-center overflow-hidden whitespace-nowrap bg-[#f5c400] shadow-[0_6px_18px_rgba(0,0,0,.45)] ${className}`} style={{ transform: `rotate(${rotate}deg)` }}>
      <span className="pc-tape font-mono text-[11px] font-black tracking-[0.28em] text-[#111]">{text}</span>
    </div>
  );
}

/** An episode open to its supporters first (stage 'testing'; owner 11/30, and since 12/12 「EARLY ACCESS」 and 「후원자 우선
 *  공개」 instead of 「테스트중」). Its door lets in its supporters and the owner (ms_episode_cfg), everyone else sees it locked. */
export function TestingBadge({ locale, className = '' }: { locale: string; className?: string }) {
  const en = locale === 'en';
  return (
    <span className={`inline-flex shrink-0 flex-col items-end gap-1 ${className}`}>
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#2a1a05]/85 px-2.5 py-1 text-[10.5px] font-black tracking-[0.12em] text-[#ffcf6e] ring-1 ring-[#f0a531]/60 backdrop-blur-sm">
        <Sparkles size={11} />EARLY ACCESS
      </span>
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#1b1206]/80 px-2.5 py-1 text-[11px] font-black tracking-[0.02em] text-[#ffe29a] ring-1 ring-[#e8c77a]/70 backdrop-blur-sm">
        <Heart size={11} className="fill-current" />{en ? 'Supporters first' : '후원자 우선 공개'}
      </span>
    </span>
  );
}

/** The episode's access label. Since 11/29 EP.1 is open to every signed-in member: "NOW OPEN · 회원 무료 공개" (the name is kept for its callers). */
export function SupporterFirstBadge({ locale, className = '', reviewFirst }: { locale: string; className?: string; /** this episode's reviewers play first */ reviewFirst?: number }) {
  return (
    <span className={`inline-flex shrink-0 flex-col items-end gap-1 ${className}`}>
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#06251a]/85 px-2.5 py-1 text-[10.5px] font-black tracking-[0.12em] text-[#7dffc0] ring-1 ring-[#3fd67a]/60 backdrop-blur">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3fd67a] motion-reduce:animate-none" />NOW OPEN
      </span>
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#1b1206]/80 px-2.5 py-1 text-[11px] font-black tracking-[0.02em] text-[#ffe29a] ring-1 ring-[#e8c77a]/70 backdrop-blur">
        <Unlock size={11} />{reviewFirst ? (locale === 'en' ? `EP.${reviewFirst} reviewers first` : `EP.${reviewFirst} 후기 작성자 먼저`) : locale === 'en' ? 'Free for members' : '회원 무료 공개'}
      </span>
    </span>
  );
}

/** The series wordmark: PUZZLE CRIME in tracked caps over the Korean name. */
export function PuzzleCrimeWordmark({ locale, as: Tag = 'p', size = 'lg' }: { locale: string; as?: 'h1' | 'h2' | 'p'; size?: 'lg' | 'md' }) {
  const name = PUZZLE_CRIME_NAME[locale === 'en' ? 'en' : 'ko'];
  return (
    <Tag className="leading-none">
      <span className={`block font-mono font-black tracking-[0.42em] text-[#e8c77a] ${size === 'lg' ? 'text-[11px]' : 'text-[10px]'}`}>PUZZLE · CRIME</span>
      <span className={`mt-2 block font-black tracking-[-0.06em] text-white [text-shadow:0_4px_24px_rgba(0,0,0,.6)] ${size === 'lg' ? 'text-[52px] sm:text-[72px]' : 'text-[38px] sm:text-[48px]'}`}>{name}</span>
    </Tag>
  );
}

/**
 * One episode as a manila case file: CASE No., title, logline, the people involved as round photos, time and status,
 * then the play button (gated). `art` adds the scene photo on top.
 */
export function CaseFileCard({ locale, episode, art = true, headingLevel = 'h3' }: { locale: string; episode: PuzzleCrimeEpisode; art?: boolean; headingLevel?: 'h2' | 'h3' }) {
  const en = locale === 'en';
  const e = en ? episode.en : episode.ko;
  const H = headingLevel;
  return (
    <article className="relative overflow-hidden rounded-[22px] bg-[#16110c] ring-1 ring-[#e8c77a]/25">
      {art && (
        <div className="relative aspect-[16/10] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp */}
          <img src={episode.cover.src} alt={en ? episode.cover.en : episode.cover.ko} width={episode.cover.w} height={episode.cover.h} loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: episode.cover.focus ?? '50% 42%' }} />
          <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(22,17,12,0)_40%,#16110c_100%)]" />
          <span className="absolute left-3 top-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[10px] font-black tracking-[0.2em] text-[#e8c77a] ring-1 ring-[#e8c77a]/40">EVIDENCE #{String(episode.no).padStart(3, '0')}</span>
          {episode.stage === 'testing' ? <TestingBadge locale={locale} className="absolute right-3 top-3" /> : <SupporterFirstBadge locale={locale} reviewFirst={episode.reviewFirst} className="absolute right-3 top-3" />}
        </div>
      )}
      {/* the file: manila paper, a clip tab and a stamp */}
      <div className="relative mx-3 mb-3 rounded-[14px] bg-[linear-gradient(170deg,#efe2c4,#e2d0a8)] p-4 text-[#2b2118] shadow-[0_10px_24px_rgba(0,0,0,.35)] sm:p-5" style={{ marginTop: art ? -28 : 12 }}>
        <span className="absolute -top-2.5 left-5 rounded-t-md bg-[#e2d0a8] px-3 pt-1 font-mono text-[9.5px] font-black tracking-[0.18em] text-[#7a5a2a]">CASE No. {String(episode.no).padStart(3, '0')}</span>
        <span className="pc-stamp absolute right-3 top-3 rotate-[8deg] rounded-[6px] border-2 border-[#b3261e]/80 px-1.5 py-0.5 font-mono text-[10px] font-black tracking-[0.14em] text-[#b3261e]/85">{en ? 'OPEN CASE' : '미해결'}</span>
        <p className="font-mono text-[10.5px] font-black tracking-[0.2em] text-[#7a5a2a]">EP.{episode.no}</p>
        <H className="mt-1 break-keep pr-16 text-[21px] font-black leading-[1.2] tracking-[-0.04em] sm:text-[24px]">{en ? e.title : `「${e.title}」`}</H>
        <p className="mt-2 break-keep text-[13px] font-bold leading-[1.65] text-[#2b2118]/75">{e.logline}</p>
        <ul className="mt-3 grid grid-cols-5 gap-1" aria-label={en ? 'People in the case' : '사건 관계자'}>
          {episode.cast.map((p, i) => (
            <li key={p.id} className="flex min-w-0 flex-col items-center text-center">
              <span className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp */}
                <img src={castArt(p.id)} alt="" width={48} height={48} loading="lazy" decoding="async" className={`h-12 w-12 rounded-full ${i === 0 ? 'ring-2 ring-[#b3261e]/75' : 'ring-1 ring-[#2b2118]/20'}`} />
                {i === 0 && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-[#b3261e] px-1 font-mono text-[8px] font-black leading-[12px] tracking-[0.08em] text-white">{en ? episode.firstTag.en : episode.firstTag.ko}</span>}
              </span>
              <span className="mt-1.5 w-full truncate text-[11px] font-black leading-tight">{en ? p.en : p.ko}</span>
              <span className="w-full truncate text-[9.5px] font-bold leading-tight text-[#2b2118]/55">{en ? p.roleEn : p.roleKo}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10.5px] font-black text-[#7a5a2a]">
          <span>{en ? `${episode.minutes} min` : `${episode.minutes}분`}</span><span>{en ? '1 player' : '1인'}</span><span>{en ? 'Free · mobile browser' : '무료 · 모바일 브라우저'}</span>
        </p>
      </div>
      <div className="px-3 pb-4"><PuzzleCrimePlay episode={episode} tone="card" /></div>
    </article>
  );
}

/** Next episode placeholder: a sealed file. */
export function SealedFile({ locale, no }: { locale: string; no: number }) {
  const en = locale === 'en';
  return (
    <div className="relative flex min-h-[120px] flex-col items-center justify-center overflow-hidden rounded-[22px] bg-[repeating-linear-gradient(135deg,#120e0a_0_12px,#17120d_12px_24px)] border border-dashed border-white/15 p-5 text-center">
      <p className="font-mono text-[10.5px] font-black tracking-[0.24em] text-white/35">CASE No. {String(no).padStart(3, '0')}</p>
      <p className="mt-1 text-[15px] font-black text-white/60">{en ? `EP.${no} — sealed` : `EP.${no} — 봉인된 사건`}</p>
      <p className="mt-1 text-[11.5px] font-bold text-white/35">{en ? 'In the works' : '다음 사건 준비 중'}</p>
    </div>
  );
}

/** A link styled as the series' small banner (home originals row). */
export function PuzzleCrimeStrip({ locale, className = '' }: { locale: string; className?: string }) {
  const en = locale === 'en';
  return (
    <Link href="/puzzle-crime" className={`relative block overflow-hidden rounded-[18px] bg-[#0b0a0e] ring-1 ring-[#e8c77a]/35 transition active:scale-[.985] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp */}
      <img src={`${PUZZLE_CRIME_ART}/key-night.webp`} alt="" width={760} height={1353} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] opacity-70" />
      <span className="absolute inset-0 bg-[linear-gradient(90deg,#0b0a0e_20%,rgba(11,10,14,.35))]" />
      <span className="relative flex min-h-[92px] flex-col justify-center gap-1 p-3.5">
        <span className="font-mono text-[9.5px] font-black tracking-[0.32em] text-[#e8c77a]">PUZZLE · CRIME</span>
        <b className="text-[20px] font-black leading-none tracking-[-0.05em] text-white">{PUZZLE_CRIME_NAME[en ? 'en' : 'ko']}</b>
        <span className="text-[11px] font-bold text-white/70">{en ? 'Mobile escape room · EP.1 The Missing Puzzle Maker’s Study' : '모바일 웹 방탈출 · EP.1 「사라진 퍼즐 작가의 서재」'}</span>
      </span>
      <SupporterFirstBadge locale={locale} className="absolute right-2.5 top-2.5 !px-2 !py-0.5 !text-[10px]" />
    </Link>
  );
}
