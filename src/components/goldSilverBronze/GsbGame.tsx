"use client";

import { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { BookOpen, LockKeyhole, Minus, Plus, RotateCcw, Smartphone, Trophy, X } from 'lucide-react';
import BugReport from '@/components/BugReport';
import PlayAreaAd from '@/components/PlayAreaAd';
import GameUpdates from '@/components/GameUpdates';
import { GOLD_SILVER_BRONZE_ROOM } from '@/hooks/useGoldSilverBronzeRoom';
import { useLocalRoom } from '@/hooks/useRealtimeRoom';
import { useEndReveal } from '@/hooks/useEndReveal';
import type { GsbLevel } from '@/lib/goldSilverBronzeAi';
import { gsbCovers } from '@/lib/goldSilverBronzePeek';
import { createGsbRoom } from '@/lib/goldSilverBronzeRoom';
import { setRoomPlaying } from '@/lib/roomChat';
import LanguageSwitcher from '../LanguageSwitcher';
import GameHeader from '../ui/GameHeader';
import { EndRevealBanner } from '../ui/EndReveal';
import { roomPlayers } from '@/components/ui/PlayerStrip';
import { PersonaRoster } from '@/components/ui/AiPersona';
import { BTN, BTN_ACCENT, INPUT, MODAL, MODAL_BACKDROP, MODAL_CLOSE, PANEL_TITLE, SHELL } from '../ui/gameUi';
import { GSB_ACCENT, GSB_ROOT_STYLE, type GsbCopy, gsbCopy } from './copy';
import { GsbStone } from './GsbArt';
import { useGsbPeek } from './GsbPeek';
import GsbTable from './GsbTable';
import GsbResult, { gsbRevealText, useGsbReport } from './GsbResult';
import GsbTutorial from './GsbTutorial';

type Mode = 'ai' | 'local' | 'tutorial';
type Opts = { mode: Mode; level: GsbLevel; size: number };

/** Reads ?mode=local|tutorial, ?difficulty=normal|hard and ?players=2..4 from the entry screen's buttons. */
function readOptions(): Opts {
  if (typeof window === 'undefined') return { mode: 'ai', level: 'hard', size: 2 };
  const q = new URLSearchParams(window.location.search);
  const mode = (['local', 'tutorial'].includes(q.get('mode') ?? '') ? q.get('mode') : 'ai') as Mode;
  const level: GsbLevel = q.get('difficulty') === 'normal' ? 'normal' : 'hard';
  const size = Math.min(4, Math.max(2, Number(q.get('players')) || 2));
  return { mode, level, size };
}

/** 금은동 in this browser: against the AI, at one phone passed around, or the coach tutorial. */
export default function GsbGame() {
  const locale = useLocale();
  const t = gsbCopy(locale);
  const [opts, setOpts] = useState<Opts>(readOptions);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [names, setNames] = useState<string[] | null>(null);
  useEffect(() => { setRoomPlaying(true); return () => setRoomPlaying(false); }, []);
  const play = (level: GsbLevel) => {
    window.history.replaceState(null, '', `${window.location.pathname}?difficulty=${level}${window.location.hash}`);
    setOpts({ mode: 'ai', level, size: 2 });
  };
  const header = (subtitle: string, again?: () => void, players?: ReturnType<typeof roomPlayers>) => (
    <GameHeader players={players} me={0} backHref="/gold-silver-bronze" backLabel={t.back} title={t.title} titleClass="font-black !text-[15px] !tracking-[0.02em] min-[400px]:!text-lg sm:!text-xl" subtitle={subtitle}>
      <button type="button" onClick={() => setRulesOpen(true)} className={BTN} aria-label={t.rules}><BookOpen size={14} /><span className="hidden sm:inline">{t.rules}</span></button>
      <GameUpdates game="gold_silver_bronze" /><BugReport /><LanguageSwitcher compact dark />
      {again && <button type="button" onClick={again} className={BTN_ACCENT} aria-label={t.again}><RotateCcw size={14} /><span className="hidden sm:inline">{t.again}</span></button>}
    </GameHeader>
  );
  return (
    <div className={SHELL} style={GSB_ROOT_STYLE}>
      {opts.mode === 'tutorial' ? (
        <>
          {header(locale === 'en' ? 'Tutorial' : '튜토리얼')}
          <main className="relative z-10 px-3 py-3 sm:px-5 sm:py-5"><GsbTutorial t={t} locale={locale} onPlay={play} /></main>
        </>
      ) : opts.mode === 'local' && !names ? (
        <>
          {header(t.localTitle)}
          <LocalSetup t={t} size={opts.size} onStart={(list) => { setOpts({ ...opts, size: list.length }); setNames(list); }} />
        </>
      ) : (
        <Match key={`${opts.mode}-${opts.level}-${opts.size}-${names?.join('|') ?? ''}`} opts={opts} names={names} t={t} locale={locale} header={header} />
      )}
      {rulesOpen && <GsbRules t={t} locale={locale} onClose={() => setRulesOpen(false)} />}
    </div>
  );
}

function Match({ opts, names, t, locale, header }: { opts: Opts; names: string[] | null; t: GsbCopy; locale: string; header: (subtitle: string, again?: () => void, players?: ReturnType<typeof roomPlayers>) => React.ReactNode }) {
  const local = opts.mode === 'local';
  const create = useCallback(() => createGsbRoom({ id: 'me', name: t.you, at: 0 }, local ? { local: true, size: opts.size, names: names ?? [] } : { solo: true, level: opts.level, size: opts.size }), [t.you, local, opts.level, opts.size, names]);
  const { state, dispatch, reset } = useLocalRoom(GOLD_SILVER_BRONZE_ROOM, create);
  const [closedKey, setClosedKey] = useState<string | null>(null);
  const finished = state?.phase === 'finished';
  const resultKey = state && finished ? `gsb-${state.gid}` : null;
  const reveal = useEndReveal(resultKey, 2400, state?.holdUntil ?? 0);
  // 어려움: the opponents' counting is covered; opening it makes this an item game (no certificate, no pieces).
  const peek = useGsbPeek(state, gsbCovers(opts.mode, opts.level), opts.level);
  useGsbReport(local ? null : state, 0, 'ai', { items: !!peek?.opened });
  const again = () => { setClosedKey(null); reset(); };
  const subtitle = local ? `${t.localTitle} · ${opts.size}` : `AI ${opts.size - 1} · ${t.levelName[opts.level]}`;
  const en = locale === 'en';
  return (
    <>
      {/* One phone: no 나 vs AI strip (every seat is a person here). */}
      {header(subtitle, again, local ? undefined : roomPlayers(state, true))}
      <main className="relative z-10 px-2.5 py-2.5 sm:px-5 sm:py-5">
        {state && <GsbTable room={state} mySeat={local ? null : 0} onAction={dispatch} t={t} locale={locale} peek={peek} />}
        {finished && reveal.showResult && closedKey === resultKey && (
          <div className="mx-auto mt-3 grid max-w-[560px] grid-cols-2 gap-2">
            <button type="button" onClick={() => setClosedKey(null)} className={`${BTN} py-3`}><Trophy size={14} />{t.showResult}</button>
            <button type="button" onClick={again} className={`${BTN_ACCENT} py-3`}><RotateCcw size={14} />{t.again}</button>
          </div>
        )}
        <PlayAreaAd className="mx-auto max-w-[560px]" />
      </main>
      {state && finished && <EndRevealBanner show={reveal.revealing} text={gsbRevealText(state, local ? null : 0, t, en)} color={GSB_ACCENT} onSkip={reveal.skip} />}
      {state && finished && reveal.showResult && closedKey !== resultKey && (
        <GsbResult room={state} mySeat={local ? null : 0} t={t} locale={locale} onAgain={again} onClose={() => setClosedKey(resultKey)} items={!!peek?.opened} />
      )}
    </>
  );
}

/** One phone, 2–4 people: how many, and their names. */
function LocalSetup({ t, size, onStart }: { t: GsbCopy; size: number; onStart: (names: string[]) => void }) {
  const [n, setN] = useState(size);
  const [names, setNames] = useState<string[]>(['', '', '', '']);
  return (
    <main className="relative z-10 mx-auto flex max-w-sm flex-col gap-4 px-4 py-8">
      <div className="flex items-center gap-2"><Smartphone size={18} className="text-(--accent)" /><h1 className="text-xl font-black">{t.localTitle}</h1></div>
      <p className={PANEL_TITLE}>{t.localPlayers}</p>
      <div className="flex items-center justify-center gap-4">
        <button type="button" onClick={() => setN(Math.max(2, n - 1))} className={`${BTN} h-12 w-12`} aria-label="−"><Minus size={16} /></button>
        <span className="w-16 text-center font-mono text-4xl font-black text-(--accent)">{n}</span>
        <button type="button" onClick={() => setN(Math.min(4, n + 1))} className={`${BTN} h-12 w-12`} aria-label="+"><Plus size={16} /></button>
      </div>
      <p className={PANEL_TITLE}>{t.localNames}</p>
      <div className="grid gap-2">
        {Array.from({ length: n }, (_, i) => (
          <input key={i} value={names[i]} maxLength={10} placeholder={`${i + 1}P`} onChange={(e) => setNames(names.map((v, j) => (j === i ? e.target.value : v)))} className={INPUT} aria-label={`${i + 1}P`} />
        ))}
      </div>
      <button type="button" onClick={() => onStart(names.slice(0, n).map((v, i) => v.trim() || `${i + 1}P`))} className={`${BTN_ACCENT} h-14 text-base`}>{t.localStart}</button>
    </main>
  );
}

/** Rules at a glance, tips, how this table differs from the show, and the AI cast. */
export function GsbRules({ t, locale, onClose }: { t: GsbCopy; locale: string; onClose: () => void }) {
  const en = locale === 'en';
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${MODAL} max-h-[85vh] max-w-md overflow-y-auto text-left text-white`} onClick={(event) => event.stopPropagation()} data-testid="gsb-rules">
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={PANEL_TITLE}>{t.rules}</p>
        <div className="mt-3 flex items-end justify-center gap-4">
          {(['gold', 'silver', 'bronze'] as const).map((c, i) => <span key={c} className="flex flex-col items-center gap-1"><GsbStone color={c} size={[46, 40, 34][i]} /><span className="font-mono text-[11px] font-black text-white/70">{t.color[c]} {3 - i}g</span></span>)}
        </div>
        <ol className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-white/75">{t.quick.map((line, i) => <li key={i} className="flex gap-3"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{line}</span></li>)}</ol>
        <ul className="mt-3 space-y-1.5 rounded-[10px] border border-(--accent)/45 bg-(--accent)/10 px-3 py-2 text-[12.5px] font-bold leading-snug text-white">{t.tips.map((line) => <li key={line} className="break-keep">★ {line}</li>)}</ul>
        <p className="mt-2 flex gap-1.5 break-keep rounded-[10px] border border-white/12 bg-black/30 px-3 py-2 text-[12px] leading-snug text-white/75"><LockKeyhole size={13} className="mt-0.5 shrink-0 text-(--accent)" />{t.hardNote}</p>
        <p className={`${PANEL_TITLE} mt-5`}>{t.siteDiff}</p>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-white/60">{t.siteDiffs.map((line) => <li key={line} className="break-keep">· {line}</li>)}</ul>
        <p className={`${PANEL_TITLE} mt-5`}>{t.aiPersonas}</p>
        <div className="mt-2"><PersonaRoster en={en} note={`${t.personaNote} ${t.tellNote}`} /></div>
        <p className="mt-3 break-keep text-[11px] leading-4 text-white/45">{t.aiNote}</p>
      </div>
    </div>
  );
}
