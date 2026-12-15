"use client";

// EP.3: the 「모아」 tab (owner 12/15: the player only finds; 모아 ties the evidence together by itself and points the
// way, never the answer). On top, the act's checkpoint (모아 sums up what is tied so far, with a way to the theory
// boards; nothing is graded). Then 「다음 단서」: what the case does not know yet, as directions. How much 모아 says is
// the player's choice: 조용히 (nothing), 보통 (the question, a tap shows where to look), 또렷이 (where to look, shown).
// Then the links 모아 has made, newest first: a link is shown once every card it ties is held. A link 모아 holds back
// leaves only a grey 「검수 반영」 row where it would be (a trace the player can notice). The links, the checkpoint and
// the questions all come from the reveals.
import { useState } from 'react';
import { ChevronDown, ChevronRight, Lightbulb, Link2, Network, Sparkles } from 'lucide-react';
import type { CharId, Clue, Link3 } from '@/lib/missingStudy/types';
import { Portrait } from '../missingStudy/Cast';
import { play } from '@/lib/missingStudy/sfx';
import type { AskView } from './Notebook3';

export type Guide3 = 'quiet' | 'normal' | 'clear';
const GUIDES: [Guide3, string][] = [['quiet', '조용히'], ['normal', '보통'], ['clear', '또렷이']];

export function Moa3({ links, isNew, cardOf, asks, nudge, onDeduce, guide, onGuide, checkpoint, onBoards, onHint, onOpenCard }: {
  /** The links whose cards are all held, in the order they were made. */
  links: Link3[]; isNew: (id: string) => boolean;
  cardOf: (id: string) => Clue | undefined;
  /** The open questions of the case (the draft's notebook), and where to look for each. */
  asks: AskView[]; nudge: (a: AskView) => string; onDeduce: (a: AskView) => void;
  guide: Guide3; onGuide: (g: Guide3) => void;
  checkpoint: { act: number; title?: string; lines: string[]; rows?: { who: CharId; hides: string; gap: string; held?: boolean }[] } | null;
  onBoards: () => void; onHint: () => void; onOpenCard: (c: Clue) => void;
}) {
  const [shown, setShown] = useState<string[]>([]);
  const [heldNote, setHeldNote] = useState<string | null>(null);
  const [doneOpen, setDoneOpen] = useState(false);
  const open = asks.filter((a) => !a.done).sort((a, b) => Number(b.deduce) - Number(a.deduce) || Number(!!a.extra) - Number(!!b.extra));
  const done = asks.filter((a) => a.done);
  const feed = [...links].reverse();
  return (
    <div data-moa className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
      {checkpoint && <section data-checkpoint={checkpoint.act} className="mb-3 rounded-2xl bg-[#0f1d33] p-3 ring-1 ring-[#7fd8ff]/30">
        <p className="text-[11.5px] font-black tracking-[0.12em] text-[#7fd8ff]">✦ {checkpoint.title ?? `${checkpoint.act}막 정리`}</p>
        {checkpoint.lines.map((l) => <p key={l} className="mt-1 break-keep text-[13.5px] font-bold leading-snug text-white/85">{l}</p>)}
        {checkpoint.rows?.length ? <div data-checkpoint-rows className="mt-2 grid gap-1.5">
          <div className="grid grid-cols-[34px_1fr_1fr] gap-2 px-1 text-[10.5px] font-black text-white/45"><span /><span>입 다문 것</span><span>빈 칸</span></div>
          {checkpoint.rows.map((r) => <div key={r.who} data-checkpoint-row={r.who} className="grid grid-cols-[34px_1fr_1fr] items-start gap-2 rounded-xl bg-white/[0.04] p-1.5">
            <Portrait id={r.who} size={30} />
            <p className="break-keep text-[12px] font-bold leading-snug text-white/80">{r.hides}</p>
            {r.held ? <p className="flex items-center gap-1 text-[11.5px] font-black text-white/40"><span className="rounded bg-white/10 px-1">검수 반영</span></p>
              : <p className="break-keep text-[12px] font-bold leading-snug text-[#ffe29a]/90">{r.gap}</p>}
          </div>)}
        </div> : null}
        <button type="button" data-checkpoint-boards onClick={() => { play('open'); onBoards(); }} className="ms-press mt-2.5 flex w-full items-center gap-2 rounded-xl bg-[#7fd8ff] px-3 py-2.5 text-left text-[#0b1220]">
          <Network size={16} /><span className="flex-1 text-[13.5px] font-black">추리판 열어 보기</span><ChevronRight size={16} /></button>
      </section>}

      <div className="flex items-center gap-2">
        <p className="flex-1 text-[12px] font-black text-white/55">다음 단서</p>
        <div className="flex rounded-full bg-white/[0.06] p-0.5">{GUIDES.map(([g, l]) =>
          <button key={g} type="button" data-guide={g} onClick={() => { play('tap'); onGuide(g); }} className={`rounded-full px-2.5 py-1 text-[11.5px] font-black ${guide === g ? 'bg-[#7fd8ff] text-[#0b1220]' : 'text-white/60'}`}>{l}</button>)}</div>
      </div>
      {guide === 'quiet' ? <p className="mt-1.5 text-[12.5px] font-bold text-white/40">모아는 묻기 전엔 말하지 않아요. 막히면 「보통」으로 바꿔요.</p>
        : <div className="mt-1.5 grid gap-1.5">
          {open.map((a) => {
            const say = guide === 'clear' || shown.includes(a.id);
            return <div key={a.id} data-guide-ask={a.id} className="rounded-2xl bg-[#101c30] p-3 ring-1 ring-white/10">
              <button type="button" onClick={() => { play('tap'); setShown((p) => (p.includes(a.id) ? p.filter((x) => x !== a.id) : [...p, a.id])); }} className="flex w-full items-start gap-1.5 text-left">
                {a.deduce ? <Sparkles size={14} className="mt-0.5 shrink-0 text-[#7fd8ff]" /> : <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-white/40" />}
                <span className="flex-1 break-keep text-[13.5px] font-bold leading-snug text-white/90">{a.q}</span>
                {!say && <span className="shrink-0 text-[11px] font-black text-[#7fd8ff]">어디를 볼까?</span>}
              </button>
              {say && <p className="mt-1.5 break-keep pl-5 text-[12.5px] font-bold leading-snug text-[#7fd8ff]">✦ {nudge(a)}</p>}
              {a.deduce && <button type="button" data-deduce={a.id} onClick={() => { play('open'); onDeduce(a); }} className="ms-press ml-5 mt-2 rounded-full bg-[#7fd8ff]/15 px-3 py-1.5 text-[12px] font-black text-[#7fd8ff]">정리해 보기</button>}
            </div>;
          })}
          {!open.length && <p className="text-[12.5px] font-bold text-white/45">지금 걸리는 건 없어요. 추리판을 채워 봐요.</p>}
          <button type="button" onClick={onHint} className="ms-press flex items-center gap-1 justify-self-start rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-[#ffd56a]"><Lightbulb size={13} />돋보기 힌트</button>
        </div>}
      {done.length > 0 && <>
        <button type="button" onClick={() => { play('tap'); setDoneOpen(!doneOpen); }} className="mt-2 flex items-center gap-1 text-[11.5px] font-black text-white/45">
          {doneOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}풀린 것 {done.length}</button>
        {doneOpen && done.map((a) => <p key={a.id} className="mt-1 break-keep pl-4 text-[12px] font-bold text-white/45">{a.q}{a.answer ? ` → ${a.answer}` : ''}</p>)}
      </>}

      <p className="mt-5 flex items-center gap-1.5 text-[12px] font-black text-white/55"><Link2 size={14} />모아가 엮은 것 {links.filter((l) => !l.held).length}</p>
      <div className="mt-1.5 grid gap-1.5">
        {feed.map((l) => l.held
          ? <button key={l.id} type="button" data-link={l.id} data-held onClick={() => setHeldNote(heldNote === l.id ? null : l.id)} className="rounded-2xl bg-white/[0.03] px-3 py-2.5 text-left ring-1 ring-white/[0.06]">
            <span className="flex items-center gap-2"><span className="rounded bg-white/10 px-1.5 py-[1px] text-[10px] font-black text-white/50">검수 반영</span><span className="flex-1 text-[12.5px] font-bold text-white/35">…</span></span>
            {heldNote === l.id && <span className="mt-1 block text-[11.5px] font-bold text-white/45">이 답변은 품질 검수를 거쳤어요.</span>}
          </button>
          : <div key={l.id} data-link={l.id} className={`rounded-2xl bg-[#101c30] p-3 ring-1 ${isNew(l.id) ? 'ring-[#7fd8ff]/50' : 'ring-white/10'}`}>
            <p className="break-keep text-[13.5px] font-bold leading-snug text-white/90">✦ {l.text}</p>
            <div className="mt-1.5 flex flex-wrap gap-1">{l.cards.map((id) => { const c = cardOf(id); return c ? <button key={id} type="button" onClick={() => onOpenCard(c)} className="ms-press max-w-full truncate rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-bold text-white/70">{c.title}</button> : null; })}</div>
          </div>)}
        {!feed.length && <p className="text-[12.5px] font-bold text-white/40">증거가 모이면 모아가 이어 줘요.</p>}
      </div>
    </div>
  );
}
