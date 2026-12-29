"use client";

import './wallgo/wallgo.css';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import type { Variant } from '@/lib/wallgo';
import InlineSteps from './ui/InlineSteps';
import { WallPage } from './wallgo/WallTable';
import WallScene, { type SceneSpec } from './wallgo/WallScene';

const STEPS = 4;
const square = (c0: number, r0: number, c1: number, r1: number) => Array.from({ length: (c1 - c0 + 1) * (r1 - r0 + 1) }, (_, i): [number, number] => [c0 + (i % (c1 - c0 + 1)), r0 + Math.floor(i / (c1 - c0 + 1))]);

/** The four steps on the board itself: the aim, a turn, the wall break, the count. */
const SCENES: Record<Variant, SceneSpec[]> = {
  1: [
    { cols: 5, rows: 3, land: [[0, square(0, 0, 2, 1)]], pieces: [[0, 1, 1], [1, 4, 0], [2, 3, 2]], walls: [{ d: 'v', at: [3, 0] }, { d: 'h', at: [0, 2] }, { d: 'h', at: [1, 2] }, { d: 'h', at: [2, 2] }, { d: 'v', at: [3, 1], by: 0 }] },
    { cols: 5, rows: 3, paths: [{ by: 0, via: [[0, 2], [0, 1], [1, 1], [2, 1]] }], pieces: [[0, 2, 1], [1, 4, 2]], walls: [{ d: 'v', at: [3, 1], by: 0 }] },
    { cols: 5, rows: 3, paths: [{ by: 0, via: [[1, 1], [2, 1], [3, 1]] }], pieces: [[0, 3, 1]], walls: [{ d: 'v', at: [2, 0] }, { d: 'v', at: [2, 2] }, { d: 'v', at: [2, 1], gone: true }, { d: 'v', at: [4, 1], by: 0 }] },
    { cols: 5, rows: 3, land: [[0, square(0, 0, 2, 1)], [1, square(3, 0, 4, 1)], [2, square(0, 2, 4, 2)]], pieces: [[0, 1, 1], [1, 4, 0], [2, 2, 2]], walls: [{ d: 'v', at: [3, 0] }, { d: 'v', at: [3, 1] }, ...[0, 1, 2, 3, 4].map((c) => ({ d: 'h' as const, at: [c, 2] as [number, number] }))] },
  ],
  2: [],
};
const first: SceneSpec = SCENES[1][1], aim = SCENES[1];
SCENES[2] = [
  { ...aim[0], pieces: [[0, 1, 1, 'square'], [1, 4, 0, 'circle'], [2, 3, 2, 'square']] },
  { ...first, paths: [{ by: 0, via: [[0, 0], [1, 0], [2, 0]] }, { by: 0, via: [[1, 2], [2, 2], [2, 1]] }], pieces: [[0, 2, 0, 'square'], [0, 2, 1, 'circle'], [1, 4, 2, 'square']] },
  { ...aim[2], pieces: [[0, 3, 1, 'square']] },
  { ...aim[3], pieces: [[0, 1, 1, 'square'], [1, 4, 0, 'circle'], [2, 2, 2, 'square']] },
];

/** The words of a step: 벽바둑 II has its own where its rules differ ("v2" + Key). */
function useSteps(variant: Variant) {
  const t = useTranslations('WallGo');
  const word = (key: string) => { const two = `v2${key[0].toUpperCase()}${key.slice(1)}`; return variant === 2 && t.has(two) ? t(two) : t(key); };
  return Array.from({ length: STEPS }, (_, i) => ({ label: word(`tutorial${i + 1}Label`), title: word(`tutorial${i + 1}Title`), desc: word(`tutorial${i + 1}Desc`), visual: <WallScene variant={variant} spec={SCENES[variant][i]} /> }));
}

export default function WallGoTutorial({ onClose, variant = 1 }: { onClose: () => void; variant?: Variant }) {
  const t = useTranslations('WallGo');
  const steps = useSteps(variant), [at, setAt] = useState(0), step = steps[at];
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="wgl-tour" role="dialog" aria-label={t('howToPlay')}>
        <WallPage variant={variant}>
          <div key={at} className="wgl-tour-step">
            <p>{step.label}</p>
            {step.visual}
            <h2>{step.title}</h2>
            <p>{step.desc}</p>
          </div>
          <div className="wgl-tour-foot">
            <button type="button" onClick={onClose} className="wgl-btn">{t('tutorialSkip')}</button>
            <span aria-hidden>{steps.map((s, i) => <i key={s.title} data-on={i === at ? '' : undefined} />)}</span>
            <button type="button" onClick={() => (at === STEPS - 1 ? onClose() : setAt(at + 1))} className="wgl-btn" data-main="">{t(at === STEPS - 1 ? 'tutorialStart' : 'tutorialNext')}</button>
          </div>
        </WallPage>
      </motion.div>
    </AnimatePresence>
  );
}

/** The same tutorial laid out on the page (entry screen). */
export function WallGoTutorialSteps({ variant = 1 }: { variant?: Variant }) {
  return <InlineSteps tone="light" steps={useSteps(variant)} />;
}
