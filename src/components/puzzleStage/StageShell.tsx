'use client';
// PUZZLSTAGE 화면의 겉: 고른 음반의 색으로 물드는 바탕과, PC 오른쪽의 광고 줄. 혼자 하는 화면(StageApp)과 대결 방(StageDuelRoom)이 같이 써요.
import type { ReactNode } from 'react';
import { SONGS, type Song } from '@/lib/stage/songs';
import StageAdSpace, { STAGE_ADS, StageSideAd } from './StageAdSpace';
import { paintOf } from './stagePaint';

/** PC: 화면 오른쪽 한 줄은 어느 화면에서든 광고 자리예요 (오너 12/28). 화면이 바뀌어도 그대로 있어서 정식 때 광고를 다시 부르지 않고, 레일과는 150px 넘게 떨어져요. */
export const WIDE_PAD = '[@media(min-width:1180px)_and_(pointer:fine)]:pr-[324px]', WIDE_HIDE = '[@media(min-width:1180px)_and_(pointer:fine)]:hidden';
/** key="side" 를 꼭 붙여요: 화면이 바뀌어도 같은 광고가 남아요. 광고를 켜면 연습에는 없고, 결과에서는 큰 배너에 자리를 내줘요 (한 화면에 하나). */
export function SideAd({ screen = '' }: { screen?: string }) {
  const dark = screen === 'practice' || screen === 'play', result = screen === 'result' || screen === 'clear';
  return (
    <aside className={`fixed inset-y-0 right-0 z-[10000] hidden w-[324px] items-center justify-center ${STAGE_ADS && result ? '' : '[@media(min-width:1180px)_and_(pointer:fine)]:flex'} ${dark ? 'bg-[#07090f]' : 'bg-white/45'}`}>
      {STAGE_ADS && <StageSideAd dark={dark} playing={screen === 'play'} rest={result || screen === 'practice'} />}
      <StageAdSpace dark={dark} size="w-[300px] h-[250px] [@media(min-height:680px)]:h-[600px]" className="flex" />
    </aside>
  );
}

/** 바탕은 고른 음반의 색이에요. 음반마다 한 장씩 겹쳐 두고 흐리기만 바꿔서, 넘길 때 색이 부드럽게 이어져요 */
export function StageFloor({ song, className = '', children }: { song: Song; className?: string; children: ReactNode }) {
  return (
    <main className={`relative isolate min-h-[100dvh] break-keep text-(--ink) ${className} ${WIDE_PAD}`} style={paintOf(song)}>
      {SONGS.map((s) => <div key={s.id} aria-hidden className={`absolute inset-0 -z-10 bg-gradient-to-b from-(--sky) via-(--paper) to-(--sand) transition-opacity duration-500 ${s === song ? '' : 'opacity-0'}`} style={paintOf(s)} />)}
      {children}
    </main>);
}
