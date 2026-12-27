"use client";

// A stage opening: its number, its name, what waits there, over the world that has just opened (OxRun, Sky). It goes on by
// itself; only after a reload, or when nobody was looking, does it wait for a tap. No ad here: there is no pause to read one.
// The last world is an event: the room goes dark, the cards are dealt, and it says how few came this far today (real counts).
import { STAGES, type Beat } from '@/lib/ox/rules';
import type { OxMode, OxSoloMe } from '@/lib/oxApi';
import { OxMark, type World } from './OxArt';
import type { OxT } from './OxRun';

export default function OxCard({ t, world, idx, held, mode, me, beat, onGo }: { t: OxT; world: World; idx: number; held: boolean; mode: OxMode; me: OxSoloMe | null; beat: Beat | null; onGo: () => void }) {
  const last = world === 6, finale = world === 5, s = STAGES[Math.min(5, world) - 1];
  if (mode.kind === 'solo') return (
    <div className="ox-card" data-ox-card="solo"><div className="ox-card-top">
      <div className="ox-card-art" aria-hidden><OxMark world={world} kind="O" /><OxMark world={world} kind="X" /></div>
      <h2>{t('solo')}</h2><p className="ox-card-say">{t('soloSay')}</p>{me && me.need > 0 && <p className="ox-card-score">{t('soloNeed', { n: me.need })}</p>}
    </div></div>);
  return (
    <div className="ox-card" data-ox-card={idx} data-finale={finale || undefined}>
      {finale && <div className="ox-deal" aria-hidden>{[-2, -1, 0, 1, 2].map((k) => <i key={k} style={{ '--k': k } as React.CSSProperties} />)}</div>}
      <div className="ox-card-top">
        <div className="ox-card-art" aria-hidden>{last ? [1, 2, 3, 4, 5].map((n) => <i key={n} style={{ '--k': n - 3 } as React.CSSProperties}>{n}</i>) : <><OxMark world={world} kind="O" /><OxMark world={world} kind="X" /></>}</div>
        <p className="ox-card-n">{last ? t('q', { n: 20 }) : `${t('stageN', { n: world })} · ${t('range', { a: s.from, b: s.to })}`}</p>
        <h2>{t(`level.${world}`)}</h2>
        <p className="ox-card-w">{t(`world.${world}`)}</p>
        <p className="ox-card-say">{t(`say.${world}`)}</p>
        {idx > 1 && mode.kind === 'daily' && <p className="ox-card-score">{beat && idx >= 13 ? t(beat.past === 0 ? 'hereFirst' : 'hereN', { n: beat.past + 1, all: beat.players + 1 }) : t('passedN', { n: idx - 1 })}</p>}
        {held && <><button type="button" className="ox-go" onClick={onGo} data-ox-enter>{t('goOn')}</button>{mode.kind === 'daily' && <p className="ox-card-rest">{t('voidRule')}</p>}</>}
      </div>
    </div>
  );
}
