"use client";

// 오늘의 큐브 shared: the KakaoTalk card 「오늘 큐브 1분 12초」 with a button that opens the cube page. The link carries
// only the time (?beat=72, whole seconds), so a friend sees 「친구 기록 1분 12초, 이겨 보세요」 above the start button.
// The card's picture is the page's own preview image (cachedOg), drawn once per deploy, never per share.
import { useLocale, useTranslations } from 'next-intl';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import { beatUrl, cubeDayLabel, cubeSpoken, kstDay } from '@/lib/cube/daily';

export function CubeKakaoButton({ ms, day, className = '' }: { ms: number; day: string; className?: string }) {
  const t = useTranslations('PuzzleCube');
  const en = useLocale() === 'en';
  return (
    <KakaoShareButton label={t('shareKakao')} className={`w-full !rounded-2xl !py-3.5 !text-[14px] ${className}`} get={() => {
      const time = cubeSpoken(ms, en);
      return {
        title: day === kstDay(Date.now()) ? t('cardTitle', { time }) : t('cardTitleDay', { date: cubeDayLabel(day, en), time }),
        description: t('cardDesc'),
        url: beatUrl(en ? 'en' : 'ko', ms),
        buttonTitle: t('cardButton'),
        kind: 'play',
      };
    }} />
  );
}
