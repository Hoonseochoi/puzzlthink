"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronRight, Swords } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type Glance, SIZE, THRONE, fetchGlance, teamName, teamOf } from '@/lib/regionWar';

/** The board in miniature: each cell its region's neon colour, empty cells the dark board, the throne gold-framed. */
function MiniBoard({ owners, size }: { owners: Glance['owners']; size: number }) {
  const u = 10, m = 2, w = SIZE * u + m * 2;
  return (
    <svg viewBox={`0 0 ${w} ${w}`} width={size} height={size} className="block shrink-0 drop-shadow-[0_8px_18px_rgba(0,0,0,.45)]" aria-hidden>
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
 * The home page's 「오늘의 게임」 hero for 슬리더링크 지역대항전 (app and web): the live board in miniature (rw_glance),
 * the time left in the season, the leading region and a 「참전하기」 button to the war's page.
 */
export default function RegionHero({ web = false, todayLabel, onOpen }: { web?: boolean; todayLabel: string; onOpen?: () => void }) {
  const locale = useLocale();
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
    <div className={`relative overflow-hidden text-white ${web ? 'flex flex-col justify-center gap-3 rounded-[26px] p-4 sm:p-5 lg:min-h-[384px] lg:flex-row lg:items-center lg:gap-8 lg:rounded-[32px] lg:p-9' : 'rounded-[26px] p-4'}`}
      style={{ background: 'radial-gradient(110% 90% at 0% 0%, rgba(255,31,107,.35) 0%, transparent 55%), radial-gradient(90% 80% at 100% 100%, rgba(0,205,253,.28) 0%, transparent 60%), linear-gradient(135deg, #2c1a6b 0%, #0c0a22 100%)' }}
      data-testid="region-hero">
      <span className="pointer-events-none absolute inset-0 opacity-35 [background-image:radial-gradient(rgba(255,255,255,.55)_1px,transparent_1.4px)] [background-size:14px_14px] [mask-image:linear-gradient(115deg,transparent_25%,#000_95%)]" />
      <span className="home-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <div className={`relative min-w-0 ${web ? 'lg:flex-1' : ''}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-black tracking-[0.12em]">🔥 {todayLabel}</span>
          <span className="rounded-full bg-[#ff1f6b] px-2 py-1 text-[10px] font-black tracking-[0.08em]">EVENT</span>
          {glance && now > 0 && <span className="rounded-full bg-black/30 px-2 py-1 text-[10px] font-black text-[#ffd36b]">{left(Math.max(0, new Date(glance.ends_at).getTime() - now), en)}</span>}
        </div>
        <div className={`mt-2.5 flex items-center gap-3 ${web ? 'lg:block' : ''}`}>
          <div className="min-w-0 flex-1">
            <Link href="/slitherlink/region" onClick={onOpen} className="flex items-center gap-1">
              <b className={`block break-keep font-black leading-[1.08] tracking-[-0.04em] drop-shadow-sm ${web ? 'text-[24px] lg:text-[44px]' : 'text-[24px]'}`}>
                {en ? 'Slitherlink Region Clash' : <>슬리더링크<br />지역대항전</>}
              </b>
              <ChevronRight size={web ? 24 : 20} className="shrink-0 opacity-70" />
            </Link>
            <span className={`mt-1.5 block break-keep font-bold text-white/80 ${web ? 'text-[12px] leading-[16px] lg:text-[15px] lg:leading-normal' : 'text-[11.5px] leading-[15px]'}`}>
              {en ? 'One board per cell: solve it faster than its record and paint it your region\'s colour.' : '칸마다 맵 하나, 기록보다 빨리 풀면 우리 지역 색으로 채워져요.'}
            </span>
          </div>
          <span className={`${web ? 'lg:hidden' : ''}`}><MiniBoard owners={glance?.owners ?? null} size={web ? 96 : 108} /></span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-black">
          {leader ? <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: leader.color, boxShadow: `0 0 8px ${leader.color}` }} />
            {en ? `1st: ${teamName(leader.id, locale)} · ${glance?.leader?.score} pts` : `1위 ${teamName(leader.id, locale)} · ${glance?.leader?.score}점`}</span>
            : <span className="text-white/70">{en ? 'The board is empty: take the first cell!' : '아직 빈 판이에요. 첫 칸의 주인이 되어 보세요!'}</span>}
          {glance && <span className="text-white/55">{en ? `${taken}/121 cells taken` : `${taken}/121칸 차지`}</span>}
        </div>
        <Link href="/slitherlink/region" onClick={onOpen}
          className={`mt-3 flex items-center justify-center gap-1.5 rounded-2xl bg-white px-3 py-3 text-[13.5px] font-black text-[#2c1a6b] active:scale-[.98] ${web ? 'max-w-[440px]' : ''}`}>
          <Swords size={15} />{en ? 'Join the clash' : '참전하기'}
        </Link>
      </div>
      {web && <span className="relative hidden shrink-0 lg:block"><MiniBoard owners={glance?.owners ?? null} size={250} /></span>}
    </div>
  );
}
