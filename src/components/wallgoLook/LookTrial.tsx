"use client";

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import type { ModeId, Variant } from '@/lib/wallgo';
import WallGoGame from '../WallGoGame';
import { TitleGateContext, type TitleGate } from '../titleScreen/TitleActions';
import { useLookCopy } from './copy';
import LookPlay, { type LookStage, LookStageContext } from './LookPlay';
import LookTitle, { type TitleWords } from './LookTitle';
import { type SceneId, trialScene } from './scenes';
import { LOOKS, type LookId, type WallGoTrial } from './types';
import './look.css';

type Open = { mode: ModeId; scene: SceneId | null };

/**
 * /wallgo-look: the three looks over the real game, to try on a phone before one is picked. Switching the look keeps the
 * game going. Games here are never saved, sent or counted (WallGoGame's `trial`), and the ads are blanks of their size.
 * ?look=rise|print|lamp &v=1|2 &scene=mid|end &bare=1 (no switcher) open a given screen.
 */
export default function LookTrial({ words }: { words: Record<Variant, TitleWords> }) {
  const c = useLookCopy(), tg = useTranslations('GameGate');
  const [look, setLook] = useState<LookId>('rise');
  const [variant, setVariant] = useState<Variant>(1);
  const [open, setOpen] = useState<Open | null>(null);
  const [round, setRound] = useState(0); // a new game each time a scene is opened
  const [auto, setAuto] = useState(0);
  const [bare, setBare] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search), l = q.get('look') as LookId, s = q.get('scene');
    /* eslint-disable react-hooks/set-state-in-effect -- read from the URL once */
    if (LOOKS.includes(l)) setLook(l);
    const v: Variant = q.get('v') === '2' ? 2 : 1;
    setVariant(v); setBare(q.has('bare'));
    if (s === 'mid' || s === 'end') setOpen({ mode: trialScene(s, v).mode, scene: s });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const show = (next: Open | null, v: Variant = variant) => { setVariant(v); setOpen(next); setAuto(0); setRound((n) => n + 1); window.scrollTo({ top: 0 }); };
  const scene = open?.scene ? trialScene(open.scene, variant) : null;
  const gate = useMemo<TitleGate>(() => ({
    solo: false, options: [{ label: tg('aiThree'), query: 'three' }, { label: tg('aiTwo'), query: 'two' }], friends: true, openRooms: null, tutorial: false, watchCta: () => {},
    start: (query) => { setOpen({ mode: query === 'two' ? 'two' : 'three', scene: null }); setAuto(0); setRound((n) => n + 1); window.scrollTo({ top: 0 }); },
  }), [tg]);
  const trial = useMemo<WallGoTrial | null>(() => (open ? { View: LookPlay, mode: open.mode, scene: open.scene ? trialScene(open.scene, variant).scene : null } : null), [open, variant]);
  const last = scene?.last ?? null;
  const stage = useMemo<LookStage>(() => ({
    look, onExit: () => { setOpen(null); window.scrollTo({ top: 0 }); }, auto: last ? { turn: last, run: auto } : null,
    adTop: <div className="wgl-ad wgl-ad-top"><span style={{ width: 320 }}>{c.ad}</span></div>,
    adBelow: <div className="wgl-ad wgl-ad-below"><span style={{ width: 320, height: 100 }}>{c.ad}</span></div>,
    adResult: <div className="wgl-ad wgl-ad-result"><span style={{ width: 300, height: 250 }}>{c.ad}</span></div>,
  }), [look, last, auto, c.ad]);
  const sceneNow = !open ? 'title' : open.scene;

  return (
    <div className="wgl-trial" data-bare={bare ? '' : undefined} style={{ '--bar': bare ? '0px' : '84px' } as CSSProperties}>
      {!bare && (
        <nav className="wgl-bar" aria-label={c.trial}>
          <div role="group">{LOOKS.map((l, i) => <button key={l} type="button" aria-pressed={look === l} onClick={() => setLook(l)}>{i + 1}. {c.looks[l]}</button>)}
            {last && <button type="button" data-go="" onClick={() => { if (auto) { show(open); window.setTimeout(() => setAuto((n) => n + 1), 400); } else setAuto((n) => n + 1); }}>{c.last}</button>}
          </div>
          <div role="group">
            {([1, 2] as Variant[]).map((v) => <button key={v} type="button" aria-pressed={variant === v} onClick={() => show(open?.scene ? { ...open, mode: trialScene(open.scene, v).mode } : open, v)}>{words[v].name}</button>)}
            <i />
            {(['title', 'mid', 'end'] as const).map((s) => <button key={s} type="button" aria-pressed={sceneNow === s} onClick={() => show(s === 'title' ? null : { mode: trialScene(s, variant).mode, scene: s })}>{c.scenes[s]}</button>)}
          </div>
        </nav>
      )}
      <LookStageContext.Provider value={stage}>
        {trial ? <WallGoGame key={`${variant}-${round}`} variant={variant} trial={trial} />
          : <TitleGateContext.Provider value={gate}><LookTitle look={look} variant={variant} words={words[variant]} /></TitleGateContext.Provider>}
      </LookStageContext.Provider>
    </div>
  );
}
