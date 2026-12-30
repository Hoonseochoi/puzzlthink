"use client";

import { useTranslations } from 'next-intl';
import { Eye, FlipHorizontal2, Timer } from 'lucide-react';
import InlineSteps from '@/components/ui/InlineSteps';
import type { StoneOwner } from '@/lib/blindGomoku';
import BlindStone from './BlindStone';
import { STONE_VARS } from './stoneArt';

type Mini = [row: number, col: number, owner: StoneOwner];

/** A 5×5 corner of the board for the tutorial cards. `line` draws the winning line on the truth side. */
function MiniBoard({ stones, revealed = false, line, mark, small = false }: { stones: Mini[]; revealed?: boolean; small?: boolean; line?: [number, number, number, number]; mark?: [number, number] }) {
  const at = (n: number) => 10 + n * 20;
  return (
    <div className={`bg-board shrink-0 !rounded-[12px] ${small ? '!w-[108px]' : '!w-[150px]'}`} data-open={revealed || undefined} style={STONE_VARS}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={at(i)} y1="10" x2={at(i)} y2="90" stroke="#0e3c33" strokeOpacity=".75" strokeWidth=".7" /><line x1="10" y1={at(i)} x2="90" y2={at(i)} stroke="#0e3c33" strokeOpacity=".75" strokeWidth=".7" /></g>)}
      </svg>
      {stones.map(([r, c, owner]) => (
        <span key={`${r}${c}`} className="absolute h-[16%] w-[16%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${at(c)}%`, top: `${at(r)}%` }}>
          <BlindStone owner={revealed ? owner : undefined} />
        </span>
      ))}
      {mark && <span className="absolute h-[16%] w-[16%] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border-2 border-dashed border-[#ffd166]" style={{ left: `${at(mark[1])}%`, top: `${at(mark[0])}%` }} />}
      {line && revealed && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <line x1={at(line[1])} y1={at(line[0])} x2={at(line[3])} y2={at(line[2])} stroke="#ff334d" strokeWidth="3" strokeLinecap="round" />
          <line x1={at(line[1])} y1={at(line[0])} x2={at(line[3])} y2={at(line[2])} stroke="#fff4cb" strokeWidth=".9" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

// A small game: black (you) builds the long diagonal, white answers around it.
const GAME: Mini[] = [
  [0, 0, 'black'], [0, 1, 'white'], [1, 1, 'black'], [2, 1, 'white'],
  [2, 2, 'black'], [1, 3, 'white'], [3, 3, 'black'], [4, 2, 'white'],
];
const FINAL: Mini[] = [...GAME, [4, 4, 'black']];

export function BlindGomokuTutorialSteps() {
  const t = useTranslations('BlindGomokuTutorial');
  const steps = [
    {
      title: t('s1Title'), desc: t('s1Desc'),
      visual: (
        <div className="flex items-center gap-4" style={STONE_VARS}>
          {(['black', 'white'] as const).map((owner) => (
            <div key={owner} className="flex items-center gap-2">
              <span className="h-12 w-12"><BlindStone owner={owner} /></span><span className="text-white/40">→</span><span className="h-12 w-12"><BlindStone /></span>
            </div>
          ))}
        </div>
      ),
    },
    { title: t('s2Title'), desc: t('s2Desc'), visual: <MiniBoard stones={GAME.slice(0, 4)} mark={[2, 2]} /> },
    { title: t('s3Title'), desc: t('s3Desc'), visual: <MiniBoard stones={GAME} mark={[4, 4]} /> },
    {
      title: t('s4Title'), desc: t('s4Desc'),
      visual: (
        <div className="flex items-center gap-3">
          <MiniBoard stones={GAME} revealed />
          <div className="flex flex-col items-center gap-1 text-[#ffe6a1]"><Eye size={18} /><span className="flex items-center gap-1 font-mono text-xs font-black"><Timer size={12} />5s</span><span className="font-mono text-[10px] text-white/40">×2</span></div>
        </div>
      ),
    },
    { title: t('s5Title'), desc: t('s5Desc'), visual: <MiniBoard stones={FINAL} revealed line={[0, 0, 4, 4]} /> },
    {
      title: t('s6Title'), desc: t('s6Desc'),
      visual: (
        <div className="flex items-center gap-3">
          <MiniBoard small stones={FINAL} />
          <FlipHorizontal2 size={18} className="shrink-0 text-[#ffd166]" />
          <MiniBoard small stones={FINAL} revealed line={[0, 0, 4, 4]} />
        </div>
      ),
    },
  ];
  return <InlineSteps steps={steps} />;
}
