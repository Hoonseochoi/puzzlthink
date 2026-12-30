"use client";

import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Stone } from '../StoneAvatar';
import { homeClick } from './homeClick';

const STEP = {
  1: { box: 'w-[44px]', stone: 28, h: 'h-[28px]', skin: 'from-[#ffe48a] to-[#dba526]' },
  2: { box: 'w-[38px]', stone: 24, h: 'h-[23px]', skin: 'from-[#f4f6f9] to-[#b3bac6]' },
  3: { box: 'w-[38px]', stone: 24, h: 'h-[20px]', skin: 'from-[#f5cda6] to-[#c07f4a]' },
} as const;

/**
 * Beside the home's title (owner 12/30): 누적 종합 랭킹's first three on a small podium that rises from behind the banner (its last 10px are
 * under the banner, so the rounded corner shows no gap).
 * A tap opens the whole board in 기록실. The names come with home_board(); its place is kept from the first paint, so
 * nothing moves when they arrive.
 */
export default function HomeTotalPodium({ rows }: { rows?: { name: string; stone: string | null }[] }) {
  const t = useTranslations('HomeToday');
  return (
    <div className="-mb-2.5 -mt-2 mr-5 h-[84px] w-[120px] shrink-0 origin-bottom-right lg:mr-7 lg:mt-0 lg:scale-[1.18]">
      {!!rows?.length && (
        <Link href={{ pathname: '/records', hash: 'total' }} data-total-podium onClick={() => homeClick('rank', 'total')} aria-label={t('totalLabel', { names: rows.map((r) => r.name).join(', ') })}
          className="flex h-full flex-col justify-end transition active:scale-[.97]">
          <span aria-hidden className="mb-[3px] flex items-center justify-center text-[10px] font-black leading-[12px] tracking-[-0.03em] text-black/60">{t('totalPodium')}<ChevronRight size={10} strokeWidth={3} /></span>
          <span aria-hidden className="flex items-end">
            {([2, 1, 3] as const).map((place) => {
              const row = rows[place - 1], s = STEP[place];
              return (
                <span key={place} className={`flex flex-col items-center ${s.box}`}>
                  {row && <>
                    {/* the icon home_board sent: no look-up of everyone's icons, covers or borders on the home page */}
                    <Stone name={row.name} size={s.stone} stone={row.stone} cover={false} border={0} />
                    <span className="w-full truncate px-0.5 text-center text-[9.5px] font-black leading-[12px] tracking-[-0.05em]">{row.name}</span>
                  </>}
                  <span className={`flex w-full items-start justify-center rounded-t-[5px] pt-[2px] bg-gradient-to-b text-[8.5px] font-black leading-none text-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,.7)] ${s.h} ${s.skin}`}>{place}</span>
                </span>
              );
            })}
          </span>
        </Link>
      )}
    </div>
  );
}
