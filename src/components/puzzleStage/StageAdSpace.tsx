"use client";

// PUZZLSTAGE 의 광고 자리는 모두 여기 있어요. 새 광고 단위는 없고, 사이트의 다른 게임이 쓰는 것을 그대로 써요.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import AdSlot from '@/components/AdSlot';
import ResultAd from '@/components/ResultAd';

/** 스위치: true 면 실제 광고가 나와요. false 로 바꾸고 배포하면 점선 칸만 보이고 광고는 안 불러요. */
export const STAGE_ADS: boolean = true;

/** 광고를 껐을 때의 점선 칸. 광고를 켜면 모두 사라져요. 휴대폰 무대 맨 위 칸은 실제 광고가 없어서 그만큼 무대가 넓어져요. */
export default function StageAdSpace({ size, dark = false, className = '' }: { size: string; dark?: boolean; className?: string }) {
  const ko = useLocale() !== 'en';
  if (STAGE_ADS) return null;
  return (
    <div aria-hidden className={`flex-col items-center justify-center ${className}`}>
      <div className={`flex items-center justify-center rounded-xl border border-dashed text-[11px] font-bold ${size} ${dark ? 'border-white/15 text-white/25' : 'border-black/15 text-black/30'}`}>{ko ? '광고 자리' : 'Ad space'}</div>
    </div>
  );
}

/** 결과의 큰 배너 (`result` 단위): 칸을 먼저 잡고 0.5초 뒤에 불러요. 결과가 열릴 때마다 새 광고예요.
 *  다시 하기까지는 16px (오너가 정한 값): 아래 줄이 가진 위 여백(4px, 넓은 창 20px)은 음수 여백으로 지워요. 이 사이에는 아무것도 넣지 마세요. */
export function StageResultAd() {
  return STAGE_ADS ? <ResultAd tone="light" className="-mb-1 mt-1 [@media(min-width:1180px)_and_(pointer:fine)]:-mb-5" /> : null;
}

/** 음반 고르는 화면의 배너 (`lobby` 단위): 랭킹 칸과 「만들어 보세요」 사이예요 (오너 12/28: 맨 아래에 있을 때는 거의 안 보였어요).
 *  「무대 오르기」에서는 랭킹 칸만큼(200px 넘게) 떨어지고, 위아래 단추와는 40px을 둬요. 화면에 들어올 때만 불러요. 넓은 창에는 옆 광고가 있어서 안 나와요. */
export function StageHomeAd({ hide }: { hide: string }) {
  return STAGE_ADS ? <AdSlot placement="lobby" thin size="mx-auto h-[100px] w-[320px] max-w-full" margin="0px" className={`-mx-5 mb-10 mt-8 ${hide}`} /> : null;
}

/** 마우스를 쓰는 넓은 창에서만 (구글은 고정 광고를 PC에서만 허락해요). 1180px 은 오른쪽 줄이 생기는 너비예요. */
const WIDE = '(min-width: 1180px) and (hover: hover) and (pointer: fine)';
/** 맞는 것 중 첫 번째. `from`: 음반 넘기는 화살표에서 150px 떨어지는 창 너비, `tall`: 창 높이. */
const SIZES = [
  { from: 1304, tall: 630, cls: 'w-[300px] h-[600px]' },
  { from: 1180, tall: 630, cls: 'w-[160px] h-[600px]' },
  { from: 1304, tall: 290, cls: 'w-[300px] h-[250px]' },
] as const;
type Size = (typeof SIZES)[number];

/** PC 옆 광고 (`stickySide` 단위): 한 번 부르면 화면이 바뀌어도 그대로 두고, 쉬어야 할 때는 가리기만 해요.
 *  치는 중에는 새로 부르지 않아요. */
export function StageSideAd({ dark, playing, rest }: { dark: boolean; playing: boolean; /** 연습과 결과: 가려요 */ rest: boolean }) {
  const [size, setSize] = useState<Size | null>(null), [fits, setFits] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia(WIDE), room = (s: Size) => wide.matches && window.innerWidth >= s.from && window.innerHeight >= s.tall;
    const check = () => {
      const pick = size ?? (playing || rest ? null : SIZES.find(room) ?? null);
      setSize(pick); setFits(!!pick && room(pick));
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [size, playing, rest]);
  return size && <div className={fits && !rest ? '' : 'hidden'}><AdSlot placement="stickySide" tone={dark ? 'dark' : 'light'} size={size.cls} keepInFocus /></div>;
}
