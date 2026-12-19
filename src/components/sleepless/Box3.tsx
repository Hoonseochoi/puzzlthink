"use client";

// EP.3 v4 (owner 12/18: "tap, look, combine; not an exam"): the evidence box is where the case is reasoned out. Every
// card found sits here, newest first; the cards a case is built on sit on top and the background folds away. Each card
// has a ＋ that puts it in the tray: two in the tray and 「합치기」 asks the server (ms_pair) whether they say something
// together. A right pair opens a new fact (and sometimes a card, a tie or the next step); a wrong one only says
// "연결되지 않아요", with nothing counted. 모아 is a hint button here: she names cards to look at together, never what
// they mean. The warrant opens from here when the case allows it.
import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileSignature, Link2, Plus, Search, Sparkles, X } from 'lucide-react';
import type { Clue } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { kindOf } from '../missingStudy/ClueCard';
import EvidenceAd, { EVIDENCE_AD_EVERY, adAfter } from '../missingStudy/EvidenceAd';

export type Fact3 = { id: string; text: string; cards: string[] };

export function Box3({ cards, fresh, side, facts, cardOf, made, total, busy, onOpenCard, onPair, tray, setTray, onHint, warrant }: {
  /** Found cards, in the order they were found. */
  cards: Clue[]; fresh: Set<string>;
  /** Background cards: folded under 「배경」. */
  side: (c: Clue) => boolean;
  /** What pairs made so far showed, newest last. */
  facts: Fact3[]; cardOf: (id: string) => Clue | undefined;
  /** Pairs made / pairs that have opened so far. */
  made: number; total: number; busy: boolean;
  onOpenCard: (c: Clue) => void;
  onPair: (a: string, b: string) => void;
  tray: string[]; setTray: (f: (t: string[]) => string[]) => void;
  onHint: () => void;
  warrant: (() => void) | null;
}) {
  const [q, setQ] = useState('');
  const [showSide, setShowSide] = useState(false);
  const [showFacts, setShowFacts] = useState(false);
  const words = q.trim().toLowerCase();
  const hits = useMemo(() => (words ? cards.filter((c) => `${c.title} ${c.summary} ${c.meta ?? ''} ${(c.lines ?? []).join(' ')}`.toLowerCase().includes(words)) : []), [cards, words]);
  const newest = [...cards].reverse();
  const keyCards = newest.filter((c) => !side(c));
  const sideCards = newest.filter((c) => side(c));

  const toggle = (id: string) => {
    play('tap');
    setTray((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length >= 2 ? [t[1], id] : [...t, id]));
  };
  const row = (c: Clue) => {
    const k = kindOf(c.kind);
    const inTray = tray.includes(c.id);
    return <div key={c.id} data-box-card={c.id} className={`flex items-center gap-1 rounded-xl ${inTray ? 'bg-[#7fd8ff]/[0.12] ring-1 ring-[#7fd8ff]/50' : fresh.has(c.id) ? 'bg-[#ffd56a]/[0.06]' : ''}`}>
      <button type="button" onClick={() => onOpenCard(c)} className="ms-press flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `${k.tint}33`, color: k.tint }}><k.icon size={14} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-black text-white/90">{c.title}</span>
          <span className="block truncate text-[11px] font-bold text-white/45">{c.summary}</span>
        </span>
        {fresh.has(c.id) && <span className="shrink-0 rounded-full bg-[#ffd56a] px-1.5 py-[1px] text-[9px] font-black text-[#1d160f]">NEW</span>}
      </button>
      <button type="button" data-tray-add={c.id} aria-label={inTray ? '합치기에서 빼기' : '합치기에 넣기'} onClick={() => toggle(c.id)}
        className={`ms-press mr-1.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${inTray ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-white/[0.08] text-white/70'}`}>
        {inTray ? <X size={15} /> : <Plus size={16} />}
      </button>
    </div>;
  };

  return (
    <div data-box3 className="flex h-full flex-col">
      <div className="mx-auto w-full max-w-[560px] px-4 pt-3">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-[17px] font-black">증거 <span className="font-mono text-[13px] text-white/45">{cards.length}</span></p>
          <span data-pair-count className="flex items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11.5px] font-black text-[#7fd8ff]"><Link2 size={13} />이어진 것 {made}{total > made ? ` / ${total}` : ''}</span>
        </div>
        <p className="mt-1 break-keep text-[12px] font-bold text-white/50">같이 보면 뭔가 말해 줄 것 같은 두 장을 ＋로 골라 합쳐 봐요.</p>
        <label className="mt-2 flex h-9 items-center gap-1.5 rounded-full bg-white/[0.06] px-3">
          <Search size={13} className="shrink-0 text-white/40" />
          <input data-box-search value={q} onChange={(e) => setQ(e.target.value)} placeholder="찾기" aria-label="증거 찾기" className="min-w-0 flex-1 bg-transparent text-[13px] font-bold outline-none placeholder:text-white/30" />
          {q && <button type="button" aria-label="지우기" onClick={() => setQ('')} className="text-white/40"><X size={13} /></button>}
        </label>
      </div>

      <div className="mx-auto w-full max-w-[560px] flex-1 overflow-y-auto px-3 pb-4 pt-2">
        {words ? <>
          <p className="px-1 pb-1 text-[11.5px] font-black text-white/50">맞는 카드 {hits.length}</p>
          {hits.map(row)}
          {!hits.length && <p className="py-8 text-center text-[12.5px] font-bold text-white/40">맞는 카드가 없어요.</p>}
        </> : <>
          {facts.length > 0 && <section data-facts className="mb-2 rounded-2xl bg-[#7fd8ff]/[0.05] p-1 ring-1 ring-[#7fd8ff]/20">
            <button type="button" onClick={() => { play('tap'); setShowFacts((v) => !v); }} className="ms-press flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-[12px] font-black text-[#7fd8ff]">
              {showFacts ? <ChevronDown size={14} /> : <ChevronRight size={14} />}<span className="flex-1">이어진 것 {facts.length}</span>
              {!showFacts && <span className="max-w-[60%] truncate text-[11.5px] font-bold text-white/55">{facts[facts.length - 1].text}</span>}
            </button>
            {showFacts && [...facts].reverse().map((f) => <div key={f.id} data-fact={f.id} className="mx-1 mb-1 rounded-xl bg-black/20 px-2.5 py-2">
              <p className="break-keep text-[13px] font-bold leading-snug text-white/90">{f.text}</p>
              <p className="mt-1 flex flex-wrap gap-1">{f.cards.map((id) => { const c = cardOf(id); return c ? <button key={id} type="button" onClick={() => onOpenCard(c)} className="ms-press rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-bold text-white/70">{c.title}</button> : null; })}</p>
            </div>)}
          </section>}
          {keyCards.map((c, i) => <Fragment key={c.id}>{row(c)}{adAfter(i, keyCards.length, EVIDENCE_AD_EVERY.rows) && <EvidenceAd />}</Fragment>)}
          {sideCards.length > 0 && <div className="mt-2 border-t border-white/[0.06] pt-1">
            <button type="button" data-box-side onClick={() => { play('tap'); setShowSide((v) => !v); }} className="ms-press flex w-full items-center gap-1.5 rounded-xl px-1 py-2 text-left text-[12px] font-black text-white/55">
              {showSide ? <ChevronDown size={14} /> : <ChevronRight size={14} />}<span className="flex-1">배경 기록</span><span className="font-mono text-[11px] text-white/35">{sideCards.length}</span>
            </button>
            {showSide && sideCards.map(row)}
          </div>}
          {cards.length === 0 && <p className="py-10 text-center text-[13px] font-bold text-white/45">아직 모은 증거가 없어요. 「현장」의 빛나는 곳을 눌러 봐요.</p>}
        </>}
      </div>

      <div className="mx-auto w-full max-w-[560px] px-3 pb-2">
        {tray.length > 0 ? <div data-tray className="flex items-center gap-1.5 rounded-2xl bg-[#101c30] p-2 ring-1 ring-[#7fd8ff]/40">
          {/* a tap on a picked card takes it out again */}
          {[0, 1].map((i) => { const c = tray[i] ? cardOf(tray[i]) : undefined; return c
            ? <button key={i} type="button" data-tray-chip={c.id} aria-label={`${c.title} 빼기`} onClick={() => { play('tap'); setTray((t) => t.filter((x) => x !== c.id)); }} className={`ms-press flex min-w-0 flex-1 items-center gap-1 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-black bg-white/[0.08] text-white`}><span className="min-w-0 flex-1 truncate">{c.title}</span><X size={13} className="shrink-0 text-white/50" /></button>
            : <span key={i} className="min-w-0 flex-1 truncate rounded-xl border border-dashed border-white/20 px-2.5 py-2 text-[12.5px] font-black text-white/35">한 장 더</span>; })}
          <button type="button" data-pair-go disabled={tray.length < 2 || busy} onClick={() => onPair(tray[0], tray[1])}
            className="ms-press shrink-0 rounded-xl bg-[#7fd8ff] px-3.5 py-2 text-[13.5px] font-black text-[#0b1220] disabled:opacity-40">합치기</button>
        </div> : <div className="flex gap-2">
          <button type="button" data-moa-hint onClick={onHint} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] py-2.5 text-[13px] font-black text-[#ffd56a]"><Sparkles size={15} />모아에게 묻기</button>
          {warrant && <button type="button" data-warrant onClick={warrant} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#ff9a9a]/15 py-2.5 text-[13px] font-black text-[#ffb3b3] ring-1 ring-[#ff9a9a]/40"><FileSignature size={15} />영장 청구</button>}
        </div>}
      </div>
    </div>
  );
}
