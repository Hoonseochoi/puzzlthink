'use client';
// 「퍼즐띵크 지역대전」 as a full-width link card on the hub pages (/games, /originals): the war's lit map with the eight
// games standing on it (RegionArt), their names as chips and the way in. The 2027 sky comes with the browser's clock,
// since the stored page can be days old.
import { ChevronRight, Swords } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { EIGHT, NY27_END, NY27_FROM, type CellGame } from '@/lib/regionWar';
import { useNow } from '@/lib/useNow';
import { GAME_COLOR, GameMark } from './GameMark';
import RegionArt, { RegionArtStyle } from './RegionArt';

const NAMES: Record<'ko' | 'en', Record<CellGame, string>> = {
  ko: { slither: '슬리더링크', fog: '안개 슬리더', lightup: '라이트업', nonogram: '노노그램', snug: '퍼즐 스너그', colorlink: '컬러 잇기', td: '3개의 문', hexslither: '육각 슬리더링크' },
  en: { slither: 'Slitherlink', fog: 'Fog Slither', lightup: 'Light Up', nonogram: 'Nonogram', snug: 'Puzzle Snug', colorlink: 'Color Link', td: '3 Doors', hexslither: 'Hex Slitherlink' },
};
const COPY = {
  ko: { kicker: 'EVENT · 매주 새 시즌', title: '퍼즐띵크 지역대전', desc: '여덟 게임이 한 지도에. 기록을 넘으면 우리 지역 색, 금빛 칸은 3점, 5칸 한 줄이면 +5점.', go: '참전하기', ny: '2027 새해 시즌', nyTitle: '2027 새해 지역대전' },
  en: { kicker: 'EVENT · a new season every week', title: 'PUZZLTHINK Region War', desc: "Eight games on one map. Beat a record to paint the cell your region's colour; gold cells are worth 3, five in a row is +5.", go: 'Join', ny: '2027 New Year season', nyTitle: '2027 New Year Region War' },
} as const;

export default function PtRegionBanner({ locale, className = '' }: { locale: string; className?: string }) {
  const l = locale === 'en' ? 'en' : 'ko', c = COPY[l], now = useNow(), ny = now >= NY27_FROM && now < NY27_END;
  return (
    <Link href="/region-war" data-testid="pt-region-banner"
      className={`group relative flex min-h-[190px] items-center sm:min-h-[278px] overflow-hidden rounded-[22px] bg-[#150a30] p-4 text-white ring-1 ring-[#ffd257]/45 transition hover:-translate-y-0.5 sm:p-5 ${className}`}>
      <RegionArtStyle />
      <RegionArt id="rwhub" shape="wide" newYear={ny} className="absolute inset-0 h-full w-full translate-x-[17%] sm:translate-x-0" />
      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,#150a30_0%,#150a30_17%,rgba(17,8,40,.72)_40%,transparent_60%)] sm:bg-[linear-gradient(90deg,rgba(13,8,34,.93)_0%,rgba(13,8,34,.72)_42%,transparent_72%)]" />
      <span className="relative block w-[52%] sm:w-[54%]">
        <span className="block font-mono text-[10px] font-black tracking-[0.12em] text-[#ffd36b]">{ny ? c.ny : c.kicker}</span>
        <span className="mt-1 flex items-center gap-1 break-keep text-[19px] font-black leading-tight tracking-[-0.04em] sm:text-[24px]">{ny ? c.nyTitle : c.title}<ChevronRight size={18} className="shrink-0 opacity-70 transition group-hover:translate-x-0.5" /></span>
        <span className="mt-1 block break-keep text-[12px] font-bold leading-[17px] text-white/80">{c.desc}</span>
        <span className="mt-2 hidden flex-wrap gap-1 sm:flex">
          {EIGHT.map((g) => <span key={g} className="flex items-center gap-1 rounded-full bg-black/45 px-1.5 py-0.5 text-[10px] font-black" style={{ color: GAME_COLOR[g] }}><GameMark game={g} size={12} />{NAMES[l][g]}</span>)}
        </span>
        <span className="mt-2.5 flex w-fit items-center gap-1.5 rounded-full bg-[#ffd257] px-3.5 py-1.5 text-[13px] font-black text-[#3a1500] sm:px-4 sm:py-2"><Swords size={14} />{c.go}</span>
      </span>
    </Link>
  );
}
