// From a game's guide to the 취업띵크 set that asks for the same thinking. Korean only, and hidden in the Play app like
// the section's other links.
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { GameId } from '@/lib/gameCatalog';

const TO: Partial<Record<GameId, { href: string; name: string; why: string }>> = {
  propositionGo: { href: '/job/gsat/syllogism', name: 'GSAT 명제 문제 풀기', why: '명제를 이어 결론을 내는 힘은 적성검사의 삼단논법에도 그대로 쓰여요.' },
  starbattle: { href: '/job/gsat/condition', name: 'GSAT 조건추리 문제 풀기', why: '들어갈 수 없는 칸을 지워 자리를 정하는 방법은 적성검사의 조건추리와 같아요.' },
  binairo: { href: '/job/gsat/condition', name: 'GSAT 조건추리 문제 풀기', why: '조건으로 칸을 하나씩 확정하는 방법은 적성검사의 조건추리와 같아요.' },
  gyulhap: { href: '/job/gsat/figure', name: 'GSAT 도형추리 문제 풀기', why: '도형의 속성을 하나씩 나눠 보는 눈은 적성검사의 도형추리에도 필요해요.' },
};

export default function JobGuideLink({ game, locale, tone = 'dark' }: { game: GameId; locale: string; tone?: 'dark' | 'light' }) {
  const to = locale === 'ko' ? TO[game] : undefined;
  if (!to) return null;
  return (
    <p data-play-hide="articles" className={`mt-10 break-keep border-t pt-5 text-sm leading-7 ${tone === 'dark' ? 'border-white/10 text-white/60' : 'border-black/10 text-black/60'}`}>
      {to.why} <Link href={to.href} className={`inline-flex items-center gap-1 font-black underline underline-offset-4 ${tone === 'dark' ? 'text-white/90' : 'text-[#17201e]'}`}>{to.name}<ArrowRight size={14} /></Link>
    </p>
  );
}
