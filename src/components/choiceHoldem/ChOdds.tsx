"use client";

// The odds panel: exact chances of each final hand for me and for the opponent, and win / carry / lose, counted from
// the cards I can see (choiceHoldemOdds). A strip above the controls; tap it for the full sheet with the unseen cards.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp, Percent } from 'lucide-react';
import { CH_CATS, type ChView } from '@/lib/choiceHoldem';
import { type OddsScene, unseenCounts } from '@/lib/choiceHoldemOdds';
import type { ChCopy } from './copy';
import { CH_VARS, NUMBER_TONE } from './copy';
import { ChCard } from './ChArt';

const pct = (x: number) => (x >= 0.995 ? '100' : x > 0 && x < 0.005 ? '<1' : String(Math.round(x * 100)));

function sceneLabel(s: OddsScene, t: ChCopy) {
  switch (s.key) {
    case 'keep': return t.scene.keep(s.card!);
    case 'takeUp': return t.scene.takeUp(s.card!);
    case 'takeDown': return t.scene.takeDown;
    case 'theyUp': return t.scene.theyUp(s.card!);
    case 'theyDown': return t.scene.theyDown(s.card!);
    default: return t.scene.now;
  }
}

/** Win / carry / lose as one bar. */
function WinBar({ s, t, big = false }: { s: OddsScene; t: ChCopy; big?: boolean }) {
  const o = s.odds;
  return (
    <div className="min-w-0 flex-1">
      <div className={`flex overflow-hidden rounded-full bg-white/10 ${big ? 'h-2.5' : 'h-1.5'}`}>
        <motion.span className="h-full bg-(--accent)" initial={false} animate={{ width: `${o.win * 100}%` }} transition={{ duration: 0.5 }} />
        <motion.span className="h-full bg-[#ffd36b]" initial={false} animate={{ width: `${o.tie * 100}%` }} transition={{ duration: 0.5 }} />
        <motion.span className="h-full bg-[#ff6b7a]" initial={false} animate={{ width: `${o.lose * 100}%` }} transition={{ duration: 0.5 }} />
      </div>
      <div className={`mt-1 flex justify-between font-mono font-bold tabular-nums ${big ? 'text-[11px]' : 'text-[10px]'}`}>
        <span className="text-(--accent)">{t.oddsWin} {pct(o.win)}%</span>
        <span className="text-[#ffd36b]">{t.oddsTie} {pct(o.tie)}%</span>
        <span className="text-[#ff8a96]">{t.oddsLose} {pct(o.lose)}%</span>
      </div>
    </div>
  );
}

/** Six rows: my chance and theirs for each hand. */
function Ladder({ s, t }: { s: OddsScene; t: ChCopy }) {
  return (
    <div className="mt-2 space-y-1">
      {CH_CATS.map((cat, i) => {
        const me = s.odds.mine[i], them = s.odds.opp[i];
        return (
          <div key={cat} className="grid grid-cols-[64px_1fr_1fr] items-center gap-2 text-[10.5px]">
            <span className={`truncate font-bold ${me > 0 ? 'text-white/80' : 'text-white/30'}`}>{t.catShort[cat]}</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><motion.span className="block h-full rounded-full bg-(--accent)" initial={false} animate={{ width: `${me * 100}%` }} /></span><span className="w-7 text-right font-mono tabular-nums text-white/70">{pct(me)}</span></span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><motion.span className="block h-full rounded-full bg-[#b48cff]" initial={false} animate={{ width: `${them * 100}%` }} /></span><span className="w-7 text-right font-mono tabular-nums text-white/50">{pct(them)}</span></span>
          </div>
        );
      })}
    </div>
  );
}

/** The unseen cards: how many of each number this player has not seen yet (the card count). */
export function UnseenRow({ seen, t }: { seen: number[]; t: ChCopy }) {
  const left = unseenCounts(seen);
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-black tracking-[0.12em] text-white/40">{t.oddsLeft}</span>
      <div className="flex flex-1 justify-between gap-1">
        {[1, 2, 3, 4, 5].map((v) => (
          <span key={v} className="flex items-center gap-1">
            <ChCard v={v} size="xs" dim={left[v] === 0} />
            <span className="font-mono text-[11px] font-black tabular-nums" style={{ color: left[v] ? (v === 5 ? '#d9dce4' : NUMBER_TONE[v].stone[1]) : 'rgba(255,255,255,.25)' }}>×{left[v]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * `view` and `scenes` are what I may count from right now (chCountableView / chShownScenes): null while a card they
 * would use is still face down on my screen — then the strip waits instead of showing a number.
 */
export default function ChOdds({ view, scenes: given, t, on, onToggle }: { view: ChView | null; scenes: OddsScene[] | null; t: ChCopy; on: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false);
  const scenes = on && view && given ? given : [];
  const unseenTotal = view ? 20 - view.seen.length : 0;
  if (!on) {
    return (
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-center gap-1.5 rounded-[12px] border border-white/10 bg-white/[0.03] py-2 text-[11px] font-bold text-white/45">
        <Percent size={12} />{t.oddsOn}
      </button>
    );
  }
  if (!view || !scenes.length) {
    return (
      <div className="flex h-[46px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-white/10 bg-black/30 text-[11px] font-bold text-white/40">
        <Percent size={12} />{t.oddsDealing}
      </div>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className="group flex w-full items-center gap-2.5 rounded-[12px] border border-(--accent)/25 bg-black/40 px-3 py-2 text-left">
        <span className="flex shrink-0 flex-col items-center"><Percent size={13} className="text-(--accent)" /><span className="mt-0.5 text-[9px] font-black text-(--accent)/80">{t.odds}</span></span>
        <div className="min-w-0 flex-1 space-y-1.5">
          {scenes.slice(0, 2).map((s, i) => (
            <div key={`${s.key}-${i}`} className="flex items-center gap-2">
              {scenes.length > 1 && <span className="w-[86px] shrink-0 truncate text-[10px] font-bold text-white/55">{sceneLabel(s, t)}</span>}
              <WinBar s={s} t={t} />
            </div>
          ))}
        </div>
        <ChevronUp size={15} className="shrink-0 text-white/40 transition group-hover:text-white" />
      </button>
      {typeof document !== 'undefined' && createPortal(<AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 sm:items-center" style={CH_VARS} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              className="max-h-[86vh] w-full max-w-md overflow-y-auto rounded-t-[20px] border border-white/10 bg-[#111722] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 text-white sm:rounded-[20px]" onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
              <div className="flex items-center justify-between">
                <p className="text-sm font-black">{t.oddsTitle}</p>
                <button type="button" onClick={() => { setOpen(false); onToggle(); }} className="rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-white/50">{t.oddsOff}</button>
              </div>
              {scenes.map((s, i) => (
                <div key={`${s.key}-${i}`} className="mt-3 rounded-[14px] border border-white/10 bg-white/[0.03] p-3">
                  <p className="mb-2 text-[11px] font-black text-(--accent)">{sceneLabel(s, t)}</p>
                  <WinBar s={s} t={t} big />
                  <div className="mt-3 grid grid-cols-[64px_1fr_1fr] gap-2 text-[9.5px] font-black tracking-[0.1em] text-white/35"><span /><span>{t.oddsMine}</span><span>{t.oddsOpp}</span></div>
                  <Ladder s={s} t={t} />
                </div>
              ))}
              {view && <div className="mt-3 rounded-[14px] border border-white/10 bg-black/30 p-3"><UnseenRow seen={view.seen} t={t} /></div>}
              <p className="mt-3 break-keep text-[11px] leading-relaxed text-white/45">{t.oddsNote(unseenTotal)}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
}
