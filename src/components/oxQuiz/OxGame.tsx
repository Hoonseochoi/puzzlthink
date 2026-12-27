"use client";

// OX:실력과운 — the lobby (stage 1: the prototype's own; the shared title screen, ranking and practice come in stage 2).
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, CircleHelp, Play } from 'lucide-react';
import GameBackLink from '@/components/ui/GameBackLink';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useLocale } from 'next-intl';
import { useBackLayer } from '@/components/puzzleHalf/HalfScreen';
import { markRulesSeen, rulesSeen } from '@/lib/oxApi';
import { STAGES } from '@/lib/ox/rules';
import { OxLogo, OxMark, OxScene, type World } from './OxArt';
import OxRun from './OxRun';
import { wakeOxSound } from './oxSound';
import './ox.css';

export default function OxGame() {
  const t = useTranslations('OxQuiz'), en = useLocale() === 'en';
  const [run, setRun] = useState<{ fresh: boolean } | null>(null), [rules, setRules] = useState<{ then: boolean } | null>(null);
  useBackLayer(!!run);
  useEffect(() => { if (new URLSearchParams(window.location.search).has('go')) setRun({ fresh: false }); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- a reload during a run goes straight back to it
  const start = (fresh: boolean) => { wakeOxSound(); if (!rulesSeen()) { setRules({ then: true }); return; } window.history.replaceState(null, '', fresh && window.location.search.includes('at=') ? `${window.location.search}&go` : '?go'); setRun({ fresh }); };
  const close = () => { window.history.replaceState(null, '', window.location.pathname); setRun(null); };
  return (
    <main className="ox-lobby">
      <header className="ox-lobby-bar"><GameBackLink href="/ox-quiz" className="ox-lobby-back"><ArrowLeft size={17} />PUZZLTHINK</GameBackLink><span><button type="button" aria-label={t('rules')} onClick={() => setRules({ then: false })}><CircleHelp size={17} /></button><LanguageSwitcher compact dark /></span></header>
      <section className="ox-lobby-hero"><p className="ox-lobby-tag">{t('tag')}</p><h1><OxLogo en={en} className="ox-logo" /></h1><p className="ox-lobby-lead">{t('lead')}</p>
        <button type="button" className="ox-lobby-go" onClick={() => start(true)} data-ox-start><Play size={20} fill="currentColor" />{t('start')}</button><p className="ox-lobby-void">{t('voidRule')}</p></section>
      <ol className="ox-lobby-worlds" aria-label={t('worlds')}>{STAGES.map((s) => { const w = s.id as World; return <li key={w} data-w={w}><OxScene world={w} /><span className="ox-lobby-marks"><OxMark world={w} kind="O" /><OxMark world={w} kind="X" /></span><b>{t(`level.${w}`)}</b><small>{t('nQuestions', { n: s.to - s.from + 1 })}</small></li>; })}</ol>
      {rules && <div className="ox-ask" onClick={() => setRules(null)}><section role="dialog" aria-modal="true" aria-label={t('rules')} onClick={(e) => e.stopPropagation()} data-ox-rules><h2>{t('rulesTitle')}</h2><ul>{(['one', 'two', 'three', 'out', 'leave'] as const).map((k) => <li key={k} data-strong={k === 'out' || k === 'leave' || undefined}>{t(`rule.${k}`)}</li>)}</ul><button type="button" className="ox-ask-stay" data-ox-ok onClick={() => { markRulesSeen(); const then = rules.then; setRules(null); if (then) start(true); }}>{t(rules.then ? 'goNow' : 'gotIt')}</button></section></div>}
      {run && <OxRun fresh={run.fresh} onClose={close} />}
    </main>
  );
}
