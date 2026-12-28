import { useLocale } from 'next-intl';

/** 광고 자리. 시험판에서는 자리만 비워 두고 광고는 부르지 않아요.
 *  정식 공개 때 바꿔 끼울 것: PC 오른쪽 AdSlot(stickySide), 첫 화면 AdSlot(lobby), 무대 맨 위 ScreenTopAd, 결과 ResultAd(puzzle). 크기는 그 부품들과 같아요. */
export default function StageAdSpace({ size, dark = false, className = '' }: { size: string; dark?: boolean; className?: string }) {
  const ko = useLocale() !== 'en';
  return (
    <div aria-hidden className={`flex-col items-center justify-center ${className}`}>
      <div className={`flex items-center justify-center rounded-xl border border-dashed text-[11px] font-bold ${size} ${dark ? 'border-white/15 text-white/25' : 'border-black/15 text-black/30'}`}>{ko ? '광고 자리' : 'Ad space'}</div>
    </div>
  );
}
