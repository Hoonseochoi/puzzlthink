'use client';
// 대결이 시작되기 전 1초: 나 VS 친구. 이어서 3, 2, 1.
import { RimStone } from '@/components/match/PlayerPlate';

export default function StageVersus({ names, size = 92 }: { names: readonly [string, string]; size?: number }) {
  const side = (name: string, color: string) => (
    <div className="flex w-[116px] min-w-0 flex-col items-center gap-2.5"><span className="rounded-full p-[3px]" style={{ background: color }}><RimStone name={name} size={size} /></span><b className="max-w-full truncate rounded-full bg-black/60 px-3 py-1 text-[15px] font-black" style={{ color }}>{name}</b></div>);
  return <div className="flex items-start justify-center gap-3">{side(names[0], '#38e8ff')}<b className="mt-7 text-[40px] font-black italic leading-none text-white [text-shadow:0_4px_18px_#000]">VS</b>{side(names[1], '#ff7a8f')}</div>;
}
