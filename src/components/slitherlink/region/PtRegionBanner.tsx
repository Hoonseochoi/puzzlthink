// 「퍼즐띵크 지역대전」 as a full-width link card on the hub pages (/games, /originals). Server-safe (no hooks): the
// war's night board, its mark, the three games as chips and the way in. Home has its own live card (RegionHero).
import { ChevronRight, Swords } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PtRegionMark } from '@/components/SlitherRegionIcons';

const COPY = {
  ko: { kicker: 'EVENT · 매주 새 시즌', title: '퍼즐띵크 지역대전', desc: '안개 슬리더·슬리더링크·3개의 문이 섞인 한 장의 지도. 칸의 기록을 넘으면 우리 지역 색, 5칸을 한 줄로 이으면 +5점.', games: ['안개 슬리더', '슬리더링크', '3개의 문'], go: '참전하기' },
  en: { kicker: 'EVENT · a new season every week', title: 'PUZZLTHINK Region War', desc: "Fog Slither, Slitherlink and 3 Doors mixed on one map. Beat a cell's record to paint it your region's colour; five in a row is +5.", games: ['Fog Slither', 'Slitherlink', '3 Doors'], go: 'Join' },
} as const;
const CHIP = ['#ffb547', '#a99bff', '#ff6b86'];

export default function PtRegionBanner({ locale, className = '' }: { locale: string; className?: string }) {
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return (
    <Link href="/region-war" data-testid="pt-region-banner"
      className={`group relative flex items-center gap-3.5 overflow-hidden rounded-[22px] p-4 text-white ring-1 ring-[#8f7cff]/45 transition hover:-translate-y-0.5 sm:gap-5 sm:p-5 ${className}`}
      style={{ background: 'radial-gradient(70% 120% at 90% 0%, rgba(255,107,134,.28) 0%, transparent 55%), radial-gradient(80% 120% at 0% 100%, rgba(255,181,71,.22) 0%, transparent 60%), linear-gradient(150deg, #2c2170 0%, #0d0a24 70%)' }}>
      <span className="shrink-0"><PtRegionMark size={72} id="ptm-hub" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-mono text-[10px] font-black tracking-[0.16em] text-[#ffd36b]">{c.kicker}</span>
        <span className="mt-1 flex items-center gap-1 text-[19px] font-black leading-tight tracking-[-0.04em] sm:text-[24px]">{c.title}<ChevronRight size={18} className="shrink-0 opacity-70 transition group-hover:translate-x-0.5" /></span>
        <span className="mt-1 block break-keep text-[12.5px] font-bold leading-5 text-white/70">{c.desc}</span>
        <span className="mt-2 flex flex-wrap gap-1.5">
          {c.games.map((g, i) => <span key={g} className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-black" style={{ color: CHIP[i], boxShadow: `inset 0 0 0 1px ${CHIP[i]}55` }}>{g}</span>)}
        </span>
      </span>
      <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-black text-[#2c1a6b] sm:flex"><Swords size={14} />{c.go}</span>
    </Link>
  );
}
