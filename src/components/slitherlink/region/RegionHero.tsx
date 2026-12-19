"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronRight, Swords } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type Glance, SIZE, THRONE, fetchGlance, teamName, teamOf } from '@/lib/regionWar';
import { SkinPattern, useHeroSkin } from '../../BannerSkin';
import { PtRegionMark } from '../../SlitherRegionIcons';

/** The board in miniature: each cell its region's neon colour, empty cells the dark board, the throne gold-framed. */
function MiniBoard({ owners, className }: { owners: Glance['owners']; className: string }) {
  const u = 10, m = 2, w = SIZE * u + m * 2;
  return (
    <svg viewBox={`0 0 ${w} ${w}`} className={`block shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,.45)] ${className}`} aria-hidden>
      <rect width={w} height={w} rx="6" fill="#0a0817" stroke="#8f7cff" strokeOpacity=".45" strokeWidth="1" />
      {Array.from({ length: SIZE * SIZE }, (_, i) => {
        const t = teamOf(owners?.[i] ?? null);
        const x = m + (i % SIZE) * u, y = m + Math.floor(i / SIZE) * u;
        return t ? <rect key={i} x={x + 0.9} y={y + 0.9} width={u - 1.8} height={u - 1.8} rx="1.6" fill={t.color} />
          : <circle key={i} cx={x + u / 2} cy={y + u / 2} r=".9" fill="#ffffff" fillOpacity=".22" />;
      })}
      {(() => { const x = m + (THRONE % SIZE) * u, y = m + Math.floor(THRONE / SIZE) * u; return <rect x={x + 0.4} y={y + 0.4} width={u - 0.8} height={u - 0.8} rx="1.8" fill="none" stroke="#ffd36b" strokeWidth="1.1" />; })()}
    </svg>
  );
}

/** "2일 5시간" / "3시간 12분" left in the season. */
function left(ms: number, en: boolean) {
  const d = Math.floor(ms / 86_400_000), h = Math.floor((ms % 86_400_000) / 3_600_000), mi = Math.floor((ms % 3_600_000) / 60_000);
  if (en) return d ? `${d}d ${h}h left` : `${h}h ${mi}m left`;
  return d ? `${d}일 ${h}시간 남음` : `${h}시간 ${mi}분 남음`;
}

/**
 * The home page's 「오늘의 추천」 card for 「퍼즐띵크 지역대전」 (app and web), one tap target to the war's page: the time
 * left in the season, the live board in miniature (rw_glance), the leading region (cells plus line bonus) and a 「참전하기」
 * button. Owner 12/17: half its old height, so 「새로 나온 게임」 (NewGamesBanner) fits under it.
 */
export default function RegionHero({ web = false, todayLabel, onOpen }: { web?: boolean; todayLabel: string; onOpen?: () => void }) {
  const locale = useLocale();
  const skin = useHeroSkin('region'); // the week's background (src/lib/bannerSkins.ts)
  const en = locale === 'en';
  const [glance, setGlance] = useState<Glance | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    let alive = true;
    fetchGlance().then(({ data }) => { if (alive && data) { setGlance(data); setNow(Date.now()); } });
    return () => { alive = false; };
  }, []);
  const leader = glance?.leader ? teamOf(glance.leader.team) : null;
  const taken = glance?.owners?.filter(Boolean).length ?? 0;
  return (
    <Link href="/region-war" onClick={onOpen} data-testid="region-hero"
      className={`group relative block overflow-hidden rounded-[22px] text-white active:scale-[.985] ${web ? 'p-3.5 transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(0,0,0,.22)] lg:rounded-[26px] lg:px-6 lg:py-5' : 'p-3'}`}
      style={{ background: skin.bg }}>
      <SkinPattern look={skin.look} />
      <span className="home-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <span className="relative flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-black tracking-[0.12em]">🔥 {todayLabel}</span>
        <span className="rounded-full bg-[#ff1f6b] px-2 py-1 text-[10px] font-black tracking-[0.08em]">EVENT</span>
        {glance && now > 0 && <span className="rounded-full bg-black/30 px-2 py-1 text-[10px] font-black text-[#ffd36b]">{left(Math.max(0, new Date(glance.ends_at).getTime() - now), en)}</span>}
        {glance && <span className="ml-auto whitespace-nowrap text-[10px] font-black text-white/55">{en ? `${taken}/121 cells` : `${taken}/121칸 차지`}</span>}
      </span>
      <span className={`relative mt-2 flex items-center gap-2.5 ${web ? 'lg:mt-3 lg:gap-4' : ''}`}>
        <MiniBoard owners={glance?.owners ?? null} className={web ? 'h-[60px] w-[60px] lg:h-[92px] lg:w-[92px]' : 'h-[60px] w-[60px]'} />
        <span className="min-w-0 flex-1">
          <b className={`flex items-center break-keep font-black leading-[1.08] tracking-[-0.04em] drop-shadow-sm ${web ? 'text-[17px] lg:text-[28px]' : 'text-[17px]'}`}>
            <PtRegionMark size={web ? 26 : 22} id="ptm-hero" />
            <span className="ml-1 min-w-0">{en ? 'PUZZLTHINK Region War' : <>퍼즐띵크<br className={web ? 'lg:hidden' : ''} /> 지역대전</>}</span>
            <ChevronRight size={16} className="shrink-0 opacity-70 transition group-hover:translate-x-0.5" />
          </b>
          {web && <span className="mt-1 hidden truncate text-[13px] font-bold text-white/80 lg:block">{en ? 'Fog Slither, Slitherlink and 3 Doors on one map: beat a cell\'s record to paint it, five in a row for a bonus.' : '안개 슬리더·슬리더링크·3개의 문이 섞인 지도, 기록을 넘으면 우리 색, 5칸 한 줄이면 보너스!'}</span>}
          <span className={`mt-1 flex min-w-0 items-center gap-1.5 text-[11px] font-black ${web ? 'lg:mt-1.5 lg:text-[12.5px]' : ''}`}>
            {leader ? <><i className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: leader.color, boxShadow: `0 0 8px ${leader.color}` }} />
              <span className="truncate">{en ? `1st: ${teamName(leader.id, locale)} · ${glance?.leader?.score} pts` : `1위 ${teamName(leader.id, locale)} · ${glance?.leader?.score}점`}</span></>
              : <span className="truncate text-white/70">{en ? 'The board is empty: take the first cell!' : '아직 빈 판이에요. 첫 칸의 주인이 되어 보세요!'}</span>}
          </span>
        </span>
        <span className={`flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-2 text-[12.5px] font-black text-[#2c1a6b] shadow-[0_6px_16px_rgba(0,0,0,.25)] ${web ? 'lg:gap-1.5 lg:px-5 lg:py-2.5 lg:text-[14px]' : ''}`}>
          <Swords size={13} />{en ? 'Join' : '참전하기'}
        </span>
      </span>
    </Link>
  );
}
