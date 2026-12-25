"use client";

// EP.3 (owner 12/18: "tap, look, combine; not an exam"; 12/20: "combine the EP.2 way, not hard"): the evidence box is
// where the case is reasoned out. Every card found sits here, newest first; the cards a case is built on sit on top and
// the background folds away. Putting cards together works like EP.2's sealed cards: once the player holds both cards
// of a pair, the server lists it (pair_slots) and it shows on top as a slot, with its topic, a question and its two
// cards; 「합치기」 opens it (ms_pair) and the new fact shows. No guessing across cards. 「서윤에게 묻기」 is the hint button here: for
// a pair not showing yet she names its two cards, then where each turns up; never what they mean. The warrant opens
// from here when the case allows it.
import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileSignature, Link2, Search, Sparkles, X } from 'lucide-react';
import type { Clue } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { kindOf } from '../missingStudy/ClueCard';
import EvidenceAd, { EVIDENCE_AD_EVERY, adAfter } from '../missingStudy/EvidenceAd';

export type Fact3 = { id: string; text: string; cards: string[] };
/** A pair ready to put together: its two cards, its topic and the question it answers. */
export type Slot3 = { id: string; cards: [string, string]; title: string; ask?: string };

export function Box3({ cards, fresh, side, facts, cardOf, made, total, busy, onOpenCard, onPair, slots, more, onHint, warrant }: {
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
  /** Pairs ready and not made yet (both cards held), and how many are still hidden. */
  slots: Slot3[]; more: number;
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

  const inSlot = useMemo(() => new Set(slots.flatMap((x) => x.cards)), [slots]);
  const row = (c: Clue) => {
    const k = kindOf(c.kind);
    return <div key={c.id} data-box-card={c.id} className={`flex items-center gap-1 rounded-xl ${fresh.has(c.id) ? 'bg-[#ffd56a]/[0.06]' : ''}`}>
      <button type="button" onClick={() => onOpenCard(c)} className="ms-press flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `${k.tint}33`, color: k.tint }}><k.icon size={14} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-black text-white/90">{c.title}</span>
          <span className="block truncate text-[11px] font-bold text-white/45">{c.summary}</span>
        </span>
        {inSlot.has(c.id) && <Link2 size={14} className="shrink-0 text-[#7fd8ff]" aria-label="합칠 수 있어요" />}
        {fresh.has(c.id) && <span className="shrink-0 rounded-full bg-[#ffd56a] px-1.5 py-[1px] text-[9px] font-black text-[#1d160f]">NEW</span>}
      </button>
    </div>;
  };
  // a pair ready to put together: the topic, the question, both cards (tap one to read it), then 「합치기」
  const slot = (x: Slot3) => {
    const [a, b] = x.cards.map((id) => cardOf(id));
    const chip = (c: Clue | undefined, id: string) => c
      ? <button type="button" data-slot-card={id} onClick={() => onOpenCard(c)} className="ms-press min-w-0 flex-1 rounded-xl bg-black/25 px-2.5 py-2 text-left ring-1 ring-white/10">
          <span className="block truncate text-[12.5px] font-black text-white/90">{c.title}</span>
          <span className="block truncate text-[10.5px] font-bold text-white/45">{c.summary}</span>
        </button>
      : <span className="min-w-0 flex-1" />;
    return <div key={x.id} data-slot={x.id} className="ms-fade-up mb-2 rounded-2xl bg-[#7fd8ff]/[0.08] p-2.5 ring-1 ring-[#7fd8ff]/40">
      <p className="flex items-center gap-1.5 text-[13.5px] font-black text-[#7fd8ff]"><Link2 size={14} />{x.title}</p>
      {x.ask && <p className="mt-0.5 break-keep text-[12px] font-bold leading-snug text-white/65">{x.ask}</p>}
      <div className="mt-2 flex items-stretch gap-1.5">
        {chip(a, x.cards[0])}<span className="self-center text-[14px] font-black text-white/40">＋</span>{chip(b, x.cards[1])}
      </div>
      <button type="button" data-slot-go={x.id} disabled={busy} onClick={() => onPair(x.cards[0], x.cards[1])}
        className="ms-press mt-2 w-full rounded-xl bg-[#7fd8ff] py-2 text-[13.5px] font-black text-[#0b1220] disabled:opacity-40">합치기</button>
    </div>;
  };

  return (
    <div data-box3 className="flex h-full flex-col">
      <div className="mx-auto w-full max-w-[560px] px-4 pt-3">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-[17px] font-black">증거 <span className="font-mono text-[13px] text-white/45">{cards.length}</span></p>
          <span data-pair-count className="flex items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11.5px] font-black text-[#7fd8ff]"><Link2 size={13} />이어진 것 {made}{total > made ? ` / ${total}` : ''}</span>
        </div>
        <p className="mt-1 break-keep text-[12px] font-bold text-white/50">같이 볼 두 장이 모이면 맨 위에 칸이 생겨요. 두 장을 읽고 합쳐 봐요.</p>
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
          {slots.length > 0 && <section data-slots className="mb-1">
            <p className="px-1 pb-1.5 text-[11.5px] font-black text-[#7fd8ff]">합칠 수 있어요 <span className="font-mono text-white/40">{slots.length}</span></p>
            {slots.map(slot)}
          </section>}
          {more > 0 && <p data-pair-more className="mb-2 px-1 text-[11.5px] font-bold text-white/40">아직 숨은 연결 {more}개 · 증거를 더 찾으면 칸이 생겨요</p>}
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
        <div className="flex gap-2">
          <button type="button" data-ask-guide onClick={onHint} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] py-2.5 text-[13px] font-black text-[#ffd56a]"><Sparkles size={15} />서윤에게 묻기</button>
          {warrant && <button type="button" data-warrant onClick={warrant} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#ff9a9a]/15 py-2.5 text-[13px] font-black text-[#ffb3b3] ring-1 ring-[#ff9a9a]/40"><FileSignature size={15} />영장 청구</button>}
        </div>
      </div>
    </div>
  );
}
