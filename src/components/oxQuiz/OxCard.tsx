"use client";

// A stage opening: its number, its name, what waits there, over the world that has just opened (OxRun, Sky). It goes on by
// itself; only after a reload, or when nobody was looking, does it wait for a tap. No ad here: there is no pause to read one.
import { STAGES } from '@/lib/ox/rules';
import { OxMark, type World } from './OxArt';
import type { OxT } from './OxRun';

export default function OxCard({ t, world, idx, held, onGo }: { t: OxT; world: World; idx: number; held: boolean; onGo: () => void }) {
  const last = world === 6, s = STAGES[Math.min(5, world) - 1];
  return (
    <div className="ox-card" data-ox-card={idx}>
      <div className="ox-card-top">
        <div className="ox-card-art" aria-hidden>{last ? [1, 2, 3, 4, 5].map((n) => <i key={n} style={{ '--k': n - 3 } as React.CSSProperties}>{n}</i>) : <><OxMark world={world} kind="O" /><OxMark world={world} kind="X" /></>}</div>
        <p className="ox-card-n">{last ? t('q', { n: 20 }) : `${t('stageN', { n: world })} · ${t('range', { a: s.from, b: s.to })}`}</p>
        <h2>{t(`level.${world}`)}</h2>
        <p className="ox-card-w">{t(`world.${world}`)}</p>
        <p className="ox-card-say">{t(`say.${world}`)}</p>
        {idx > 1 && <p className="ox-card-score">{t('passedN', { n: idx - 1 })}</p>}
        {held && <><button type="button" className="ox-go" onClick={onGo} data-ox-enter>{t('goOn')}</button><p className="ox-card-rest">{t('voidRule')}</p></>}
      </div>
    </div>
  );
}
