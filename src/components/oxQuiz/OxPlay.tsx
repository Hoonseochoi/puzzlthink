"use client";

// The question itself: the clock, the sentence, and the two pads (five tickets on the last one). Every world dresses the same
// parts in its own material (ox.css); the places stay put, so a thumb learns them once.
import { useEffect, useState, type CSSProperties } from 'react';
import { STAGES, percents, picksOf, type Pick } from '@/lib/ox/rules';
import { accText } from '@/lib/ox/share';
import type { OxAnswer, OxMark, OxQuestion, OxSoloMe } from '@/lib/oxApi';
import { OxClock, OxMark as Shape, type World } from './OxArt';
import OxBurst from './OxBurst';
import type { OxT } from './OxRun';

/** The twenty, in their five groups. */
export function OxPips({ marks, now }: { marks: OxMark[]; now: number }) {
  return <ol className="ox-pips" aria-hidden>{STAGES.map((s) => <li key={s.id} style={{ flex: s.to - s.from + 1 }}>{Array.from({ length: s.to - s.from + 1 }, (_, i) => { const n = s.from + i, m = marks[n - 1]; return <i key={n} data-s={m ? (m.ok ? 'ok' : 'no') : n === now ? 'now' : undefined} />; })}</li>)}</ol>;
}

/** 솔로: the share of right answers with the bonus for how many, and the place or what is missing for one. */
export function OxSoloBar({ t, me }: { t: OxT; me: OxSoloMe | null }) {
  return <p className="ox-solobar" data-ox-solobar><b>{me?.acc == null ? '—' : accText(me.acc)}{!!me?.bonus && <i data-ox-bonus={me.bonus}>+{accText(me.bonus)}</i>}</b><span>{t('soloN', { n: me?.n ?? 0 })}</span><span className="ox-solobar-rank">{!me ? '' : me.rank ? t('soloRank', { n: me.rank, all: me.players }) : me.need > 0 ? t('soloNeed', { n: me.need }) : ''}</span></p>;
}

/** A share that climbs to its number while the pad fills. */
function Climb({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = performance.now(), ms = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 760; let id = 0;
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); setN(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [to]);
  return <>{n}%</>;
}

// What the others chose is not known here until the answer is locked: it arrives with the answer and fills the pads then.
export default function OxPlay({ t, en, world, q, secs, pick, answer, phase, streak, onPick }: {
  t: OxT; en: boolean; world: World; q: OxQuestion; secs: number; pick: Pick | null; answer: OxAnswer | null; phase: 'live' | 'lock' | 'hit'; streak: number; onPick: (p: Pick) => void;
}) {
  const last = !!q.choices, picks = picksOf(last), text = en ? q.text.en : q.text.ko, pct = phase === 'hit' && answer ? percents(answer.shares.counts) : null;
  const hint = phase !== 'live' ? t('hintWait') : t(pick === null ? 'hintPick' : 'hintLock');
  return (
    <div className="ox-play" data-phase={phase} data-last={last || undefined} data-hot={secs <= 3 || undefined}>
      <div className="ox-clock" role="timer" aria-label={t('secs', { n: secs })}><OxClock world={world} n={phase === 'hit' ? secs : Math.max(phase === 'live' ? 1 : 0, secs)} /></div>
      <div className="ox-slab"><p className="ox-topic">{t('q', { n: q.idx })}<span>{t(`topic.${q.topic}`)}</span></p><h2 data-long={text.length > (en ? 84 : 40) || undefined}>{text}</h2></div>
      <div className={last ? 'ox-five' : 'ox-pads'} role="group" aria-label={text}>
        {picks.map((p, i) => {
          const state = phase === 'hit' && answer ? (p === answer.answer ? 'right' : p === answer.pick ? 'wrong' : 'off') : pick === p ? 'on' : pick !== null ? 'dim' : undefined, share = pct?.[i];
          return (
            <button key={p} type="button" className="ox-pad" data-pick={p} data-state={state} aria-pressed={pick === p} disabled={phase !== 'live'} onClick={(e) => { onPick(p); e.currentTarget.blur(); }} style={{ '--share': (share ?? 0) / 100 } as CSSProperties}>
              <i className="ox-fill" aria-hidden />
              {last ? <><b className="ox-no">{p}</b><span className="ox-choice">{en ? q.choices?.[i].en : q.choices?.[i].ko}</span></> : <><Shape world={world} kind={p as 'O' | 'X'} className="ox-shape" /><span className="ox-word">{t(p === 'O' ? 'o' : 'x')}</span></>}
              <span className="ox-share">{share === undefined ? ' ' : <Climb to={share} />}</span>
            </button>);
        })}
      </div>
      <p className="ox-hint" role="status" data-on={pick !== null || undefined}>{hint}</p>
      {phase === 'hit' && answer && <OxBurst t={t} world={world} ok={answer.ok} late={answer.pick === null} streak={streak} />}
    </div>
  );
}
