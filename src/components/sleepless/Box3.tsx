"use client";

// EP.3 (owner 12/18: "tap, look, combine; not an exam"; 12/20: "combine the EP.2 way, not hard"): the evidence box is
// where the case is reasoned out. Every card found sits here, newest first; the cards a case is built on sit on top and
// the background folds away. Putting cards together works like EP.2's sealed cards: once the player holds both cards
// of a pair, the server lists it (pair_slots) and it shows on top as a slot, with its topic, a question and its two
// cards; 「합치기」 opens it (ms_pair) and the new fact shows. No guessing across cards. 「서윤에게 묻기」 is the hint button here: for
// a pair not showing yet she names its two cards, then where each turns up; never what they mean. The warrant opens
// from here when the case allows it.
// 오너 12/28: 스물일곱 장이 한 줄로 늘어서면 「너무 난잡」해요. 카드는 사건의 부분끼리 묶여 접히고 (묶음 이름은
// 서버가 카드마다 들려 보내요), 묶음은 새것이 있거나 합칠 수 있는 게 있으면 저절로 펴져요. 찾기는 묶음을 건너뛰고
// 전부를 뒤져요. 합쳐서 나온 한 장도 여느 카드처럼 제 묶음에 들어가요 — 눌러서 언제든 다시 읽을 수 있어요.
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileSignature, Link2, Search, Sparkles, X } from 'lucide-react';
import type { Clue } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { kindOf } from '../missingStudy/ClueCard';
import EvidenceAd, { EVIDENCE_AD_EVERY, adAfter } from '../missingStudy/EvidenceAd';

/** A pair ready to put together: its two cards, its topic and the question it answers. */
export type Slot3 = { id: string; cards: [string, string]; title: string; ask?: string };

export function Box3({ cards, fresh, side, cardOf, made, total, busy, onOpenCard, onPair, slots, more, onHint, warrant }: {
  /** Found cards, in the order they were found. */
  cards: Clue[]; fresh: Set<string>;
  /** Background cards: folded under 「배경」. */
  side: (c: Clue) => boolean;
  cardOf: (id: string) => Clue | undefined;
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
  const [shut, setShut] = useState<Set<string>>(new Set());
  const words = q.trim().toLowerCase();
  const hits = useMemo(() => (words ? cards.filter((c) => `${c.title} ${c.summary} ${c.meta ?? ''} ${(c.lines ?? []).join(' ')}`.toLowerCase().includes(words)) : []), [cards, words]);
  const newest = [...cards].reverse();
  const keyCards = newest.filter((c) => !side(c));
  const sideCards = newest.filter((c) => side(c));

  const inSlot = useMemo(() => new Set(slots.flatMap((x) => x.cards)), [slots]);
  // the bundles, in the order the cards first turned up: the case's own order, so the box reads the way it was played.
  // A card with no bundle (an older run, a card added later) falls into 「그 밖」 rather than vanishing.
  const bundles = (() => {
    const m = new Map<string, Clue[]>();
    for (const c of keyCards) {
      const g = c.group ?? '그 밖';
      if (!m.has(g)) m.set(g, []);
      m.get(g)!.push(c);
    }
    return [...m.entries()];
  })();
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
        <p className="mt-1 break-keep text-[12px] font-bold text-white/50">같이 볼 두 장이 모이면 맨 위에 칸이 생겨요. 카드는 눌러서 다시 볼 수 있어요.</p>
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
          {bundles.map(([name, list]) => {
            const isNew = list.some((c) => fresh.has(c.id));
            const canPair = list.some((c) => inSlot.has(c.id));
            // shut by hand stays shut; otherwise a bundle holding something new or pairable stands open
            const open = shut.has(name) ? false : isNew || canPair || bundles.length === 1;
            return <section key={name} data-bundle={name} className="mb-1.5 rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.07]">
              <button type="button" data-bundle-btn={name} onClick={() => { play('tap'); setShut((p) => { const n = new Set(p); if (n.has(name)) n.delete(name); else n.add(name); return n; }); }}
                className="ms-press flex w-full items-center gap-1.5 px-2.5 py-2.5 text-left">
                {open ? <ChevronDown size={15} className="shrink-0 text-white/50" /> : <ChevronRight size={15} className="shrink-0 text-white/50" />}
                <span className="flex-1 truncate text-[13.5px] font-black text-white/85">{name}</span>
                {canPair && <Link2 size={13} className="shrink-0 text-[#7fd8ff]" aria-label="합칠 수 있는 카드가 있어요" />}
                {isNew && <span className="shrink-0 rounded-full bg-[#ffd56a] px-1.5 py-[1px] text-[9px] font-black text-[#1d160f]">NEW</span>}
                <span className="shrink-0 font-mono text-[11.5px] text-white/40">{list.length}</span>
              </button>
              {open && <div className="px-0.5 pb-1">{list.map(row)}</div>}
            </section>;
          })}
          {adAfter(0, bundles.length, EVIDENCE_AD_EVERY.rows) && <EvidenceAd />}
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
