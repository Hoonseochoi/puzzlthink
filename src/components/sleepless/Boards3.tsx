"use client";

// EP.3: the 「추리판」 tab (owner 12/15: as many theory boards as the player suspects; fill them, compare them, and hand
// in one with 「최종 제출」, judged once). A board is the report's questions (who, how, when, why …) with an answer and
// evidence cards in each. 모아 marks a slot by its links: green where a held link backs the answer, red where one goes
// against it, grey 「검수 반영」 where 모아 is holding a link back. Nothing is graded until the one board is handed in.
// The questions, options and links come from the reveals; the boards live in this browser until one is sent.
import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Columns3, Copy, Gavel, Lightbulb, Plus, Search, Trash2, X } from 'lucide-react';
import type { Clue, Link3, ReportField2 } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';

export type Board3 = { id: string; name?: string; answers: Record<string, string>; evidence: Record<string, string[]> };
export type BoardView3 = { mode: 'list' } | { mode: 'edit'; id: string } | { mode: 'pick'; id: string; field: string; slot: number } | { mode: 'compare' } | { mode: 'submit'; id: string };

const newId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const emptyBoard = (): Board3 => ({ id: newId(), answers: {}, evidence: {} });

type Marks = { fit: Link3[]; clash: Link3[]; held: Link3[] };
function marksOf(links: Link3[], field: string, option: string | undefined): Marks {
  if (!option) return { fit: [], clash: [], held: [] };
  const hit = (l: Link3, k: 'fits' | 'clashes') => (l[k] ?? []).some((x) => x.field === field && x.option === option);
  return {
    fit: links.filter((l) => !l.held && hit(l, 'fits')),
    clash: links.filter((l) => !l.held && hit(l, 'clashes')),
    held: links.filter((l) => l.held && (hit(l, 'fits') || hit(l, 'clashes'))),
  };
}
function MarkChips({ m }: { m: Marks }) {
  if (!m.fit.length && !m.clash.length && !m.held.length) return null;
  return <span className="flex shrink-0 items-center gap-1 text-[10.5px] font-black">
    {m.fit.length > 0 && <span data-mark="fit" className="rounded-full bg-[#8ff0c0]/15 px-1.5 text-[#8ff0c0]">● {m.fit.length}</span>}
    {m.clash.length > 0 && <span data-mark="clash" className="rounded-full bg-[#ff6b6b]/15 px-1.5 text-[#ff8b8b]">● {m.clash.length}</span>}
    {m.held.length > 0 && <span data-mark="held" className="rounded-full bg-white/10 px-1.5 text-white/45">▫ {m.held.length}</span>}
  </span>;
}

export function Boards3({ fields: all, cards, links, boards, setBoards, view, setView, picks, busy, onSubmit, onHint }: {
  /** The report's questions so far (null: the case has not given any yet). */
  fields: ReportField2[] | null; cards: Clue[]; links: Link3[];
  boards: Board3[]; setBoards: (f: (b: Board3[]) => Board3[]) => void;
  view: BoardView3; setView: (v: BoardView3) => void;
  picks?: Record<string, string[]> | null; busy: boolean;
  onSubmit: (b: Board3) => void; onHint: () => void;
}) {
  const [q, setQ] = useState('');
  const held = new Set(cards.map((c) => c.id));
  const fields = (all ?? []).filter((x) => !x.after || held.has(x.after));
  const whoField = fields.find((f) => f.options.some((o) => o.who));
  const nameOf = (b: Board3, i: number) => {
    if (b.name) return b.name;
    const o = whoField?.options.find((x) => x.id === b.answers[whoField.id]);
    return o ? `${o.label} 가설` : `가설 ${i + 1}`;
  };
  const usable = cards.filter((c) => !c.side);
  const title = (id: string) => usable.find((c) => c.id === id)?.title ?? id;
  const put = (id: string, f: (b: Board3) => Board3) => setBoards((p) => p.map((b) => (b.id === id ? f(b) : b)));
  const ready = (b: Board3) => fields.filter((x) => !x.bonus).every((x) => b.answers[x.id]);

  if (!fields.length) return <div data-boards className="mx-auto grid w-full max-w-[560px] place-items-center px-6 py-16 text-center">
    <div><p className="text-[16px] font-black">아직 추리판이 비어 있어요</p><p className="mt-1.5 break-keep text-[12.5px] font-bold text-white/55">증거가 조금 더 모이면 칸이 열려요. 그동안 현장과 폰을 둘러봐요.</p></div></div>;

  // ── one board ──
  if (view.mode === 'edit' || view.mode === 'pick' || view.mode === 'submit') {
    const i = boards.findIndex((b) => b.id === view.id);
    const b = boards[i];
    if (!b) return null;
    if (view.mode === 'pick') {
      const f = fields.find((x) => x.id === view.field);
      const pickIds = picks?.[view.field];
      const words = q.trim().toLowerCase();
      // search everything a card says (its lines carry device names and times), not only the title
      const list = usable.filter((c) => !words || `${c.title} ${c.summary} ${c.meta ?? ''} ${(c.lines ?? []).join(' ')}`.toLowerCase().includes(words));
      const first = pickIds?.length ? list.filter((c) => pickIds.includes(c.id)) : [];
      const rest = list.filter((c) => !first.includes(c));
      const choose = (card: string) => { play('tap'); put(b.id, (x) => { const ev = [...(x.evidence[view.field] ?? [])]; ev[view.slot] = card; return { ...x, evidence: { ...x.evidence, [view.field]: ev.filter(Boolean) } }; }); setQ(''); setView({ mode: 'edit', id: b.id }); };
      return <div key={`pick-${view.field}-${view.slot}`} ref={(el) => { el?.closest('[data-ep3-scroll]')?.scrollTo?.({ top: 0 }); }} data-board-pick={view.field} className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
        <div className="flex items-center gap-2"><button type="button" aria-label="판으로" onClick={() => setView({ mode: 'edit', id: b.id })} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
          <p className="min-w-0 flex-1 truncate text-[15px] font-black">{f?.label} · 증거 고르기</p></div>
        <label className="mt-2 flex h-9 items-center gap-1.5 rounded-full bg-white/[0.06] px-3"><Search size={13} className="text-white/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="찾기" aria-label="증거 찾기" className="min-w-0 flex-1 bg-transparent text-[13px] font-bold outline-none placeholder:text-white/30" /></label>
        <div className="mt-2">{[...first, ...rest].map((c) => <button key={c.id} type="button" data-pick-card={c.id} onClick={() => choose(c.id)} className="ms-press flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left">
          <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-bold">{c.title}</span><span className="block truncate text-[11px] font-bold text-white/40">{c.summary}</span></span>
        </button>)}{!list.length && <p className="py-6 text-center text-[12.5px] font-bold text-white/40">맞는 카드가 없어요.</p>}</div>
      </div>;
    }
    if (view.mode === 'submit') return <div data-board-submit className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
      <div className="flex items-center gap-2"><button type="button" aria-label="판으로" onClick={() => setView({ mode: 'edit', id: b.id })} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
        <p className="flex-1 text-[16px] font-black">이 판으로 낼까요?</p></div>
      <p className="mt-2 break-keep text-[12.5px] font-bold text-white/60">최종 제출은 한 번뿐이에요. 낸 판대로 결말이 이어져요.</p>
      <div className="mt-3 space-y-2">{fields.map((x) => { const o = x.options.find((y) => y.id === b.answers[x.id]); return <div key={x.id} className="rounded-2xl bg-white/[.06] p-3 ring-1 ring-white/10">
        <p className="text-[11px] font-black text-white/50">{x.label}</p><p className="text-[14.5px] font-black">{o?.label ?? (x.bonus ? '(비워 둠)' : '— 고르지 않음')}</p>
        {(b.evidence[x.id] ?? []).length > 0 && <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#ffe29a]">증거: {(b.evidence[x.id] ?? []).map(title).join(' · ')}</p>}</div>; })}</div>
      <button type="button" data-final-submit onClick={() => onSubmit(b)} disabled={!ready(b) || busy} className="ms-press mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#b8292c] py-3.5 text-[15px] font-black text-white disabled:opacity-40"><Gavel size={16} />{busy ? '보내는 중…' : '최종 제출'}</button>
    </div>;
    return <div data-board={b.id} className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="판 목록" onClick={() => setView({ mode: 'list' })} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
        <p className="min-w-0 flex-1 truncate text-[16px] font-black">{nameOf(b, i)}</p>
        <button type="button" onClick={onHint} className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-[#ffd56a]"><Lightbulb size={13} />힌트</button>
      </div>
      <div className="mt-3 space-y-2.5">{fields.map((f) => {
        const ans = b.answers[f.id];
        const ev = b.evidence[f.id] ?? [];
        return <section key={f.id} data-slot={f.id} className="rounded-2xl bg-[#101c30] p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-2"><p className="flex-1 text-[11.5px] font-black tracking-[0.08em] text-[#d4b06a]">{f.bonus ? 'BONUS · ' : ''}{f.label}</p><MarkChips m={marksOf(links, f.id, ans)} /></div>
          <p className="mt-0.5 break-keep text-[14px] font-black leading-snug">{f.q}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{f.options.map((o) => <button key={o.id} type="button" data-option={o.id} onClick={() => { play('tap'); put(b.id, (x) => { const answers = { ...x.answers }; if (answers[f.id] === o.id) delete answers[f.id]; else answers[f.id] = o.id; return { ...x, answers }; }); }}
            className={`ms-press flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-black ring-1 ${ans === o.id ? 'bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]' : 'bg-white/[.05] text-white/85 ring-white/10'}`}>
            {o.who && <Portrait id={o.who} size={20} />}{o.label}</button>)}</div>
          {f.slots > 0 && <div className="mt-2 grid gap-1.5">{Array.from({ length: f.slots }, (_, k) => { const id = ev[k]; return <div key={k} className="flex items-center gap-1">
            <button type="button" data-slot-card={`${f.id}:${k}`} onClick={() => { play('tap'); setView({ mode: 'pick', id: b.id, field: f.id, slot: k }); }} className={`flex min-w-0 flex-1 items-center rounded-xl border border-dashed px-3 py-2 text-left text-[12.5px] font-black ${id ? 'border-[#d4b06a]/70 text-white' : 'border-white/15 text-white/40'}`}>
              <span className="truncate">{id ? title(id) : `근거 ${k + 1}`}</span></button>
            {id && <button type="button" aria-label="빼기" onClick={() => put(b.id, (x) => ({ ...x, evidence: { ...x.evidence, [f.id]: (x.evidence[f.id] ?? []).filter((_, j) => j !== k) } }))} className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={13} /></button>}
          </div>; })}</div>}
          {(() => { const m = marksOf(links, f.id, ans); const say = [...m.clash, ...m.fit]; return say.length > 0 && <div className="mt-2 space-y-1">{say.map((l) => <p key={l.id} className={`break-keep text-[12px] font-bold leading-snug ${m.clash.includes(l) ? 'text-[#ff8b8b]' : 'text-[#8ff0c0]'}`}>✦ {l.text}</p>)}</div>; })()}
        </section>;
      })}</div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { play('tap'); const c = { ...emptyBoard(), answers: { ...b.answers }, evidence: JSON.parse(JSON.stringify(b.evidence)) as Board3['evidence'] }; setBoards((p) => [...p, c]); setView({ mode: 'edit', id: c.id }); }} className="ms-press flex items-center justify-center gap-1 rounded-xl bg-white/10 py-2.5 text-[12.5px] font-black"><Copy size={14} />복사해서 새 판</button>
        <button type="button" onClick={() => { if (window.confirm('이 판을 지울까요?')) { setBoards((p) => p.filter((x) => x.id !== b.id)); setView({ mode: 'list' }); } }} className="ms-press flex items-center justify-center gap-1 rounded-xl bg-white/10 py-2.5 text-[12.5px] font-black text-white/70"><Trash2 size={14} />지우기</button>
      </div>
      <button type="button" data-board-submit-go onClick={() => { play('open'); setView({ mode: 'submit', id: b.id }); }} disabled={!ready(b)} className="ms-press mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#d4b06a] py-3 text-[14px] font-black text-[#1d160f] disabled:opacity-40"><Check size={15} />이 판으로 최종 제출…</button>
    </div>;
  }

  // ── side by side ──
  if (view.mode === 'compare') return <div data-board-compare className="w-full px-3 pb-8 pt-3">
    <div className="mx-auto flex max-w-[560px] items-center gap-2"><button type="button" aria-label="판 목록" onClick={() => setView({ mode: 'list' })} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
      <p className="flex-1 text-[16px] font-black">나란히 보기</p></div>
    <div className="mt-3 overflow-x-auto"><table className="min-w-full border-separate border-spacing-1 text-left">
      <thead><tr><th className="w-20" />{boards.map((b, i) => <th key={b.id} className="min-w-[120px] rounded-lg bg-white/[0.06] px-2 py-1.5 text-[12px] font-black">{nameOf(b, i)}</th>)}</tr></thead>
      <tbody>{fields.map((f) => <tr key={f.id}><td className="align-top text-[11px] font-black text-white/50">{f.label}</td>
        {boards.map((b) => { const o = f.options.find((x) => x.id === b.answers[f.id]); const m = marksOf(links, f.id, b.answers[f.id]); return <td key={b.id} className={`rounded-lg px-2 py-1.5 align-top ring-1 ${m.clash.length ? 'bg-[#ff6b6b]/[0.06] ring-[#ff6b6b]/40' : 'bg-white/[0.03] ring-white/[0.06]'}`}>
          <p className="text-[12.5px] font-black">{o?.label ?? '—'}</p><MarkChips m={m} /></td>; })}</tr>)}
        <tr><td className="text-[11px] font-black text-white/50">합</td>{boards.map((b) => { const t = fields.reduce((a, f) => { const m = marksOf(links, f.id, b.answers[f.id]); return { fit: a.fit + m.fit.length, clash: a.clash + m.clash.length }; }, { fit: 0, clash: 0 });
          return <td key={b.id} className="px-2 py-1 text-[11.5px] font-black"><span className="text-[#8ff0c0]">● {t.fit}</span> <span className="text-[#ff8b8b]">● {t.clash}</span></td>; })}</tr>
      </tbody></table></div>
    <p className="mx-auto mt-2 max-w-[560px] break-keep text-[11.5px] font-bold text-white/45">초록은 모아가 이어 준 기록이 받치는 칸, 빨강은 어긋나는 칸이에요. 어느 판이 맞는지는 직접 골라요.</p>
  </div>;

  // ── the list ──
  return <div data-boards className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
    <p className="break-keep text-[12.5px] font-bold text-white/60">의심하는 대로 판을 여러 장 만들어 봐요. 낼 때는 한 장만, 한 번만 내요.</p>
    <div className="mt-3 grid gap-2">{boards.map((b, i) => {
      const filled = fields.filter((f) => b.answers[f.id]).length;
      const t = fields.reduce((a, f) => { const m = marksOf(links, f.id, b.answers[f.id]); return { fit: a.fit + m.fit.length, clash: a.clash + m.clash.length }; }, { fit: 0, clash: 0 });
      const who = whoField?.options.find((o) => o.id === b.answers[whoField.id])?.who;
      return <button key={b.id} type="button" data-board-item={b.id} onClick={() => { play('tap'); setView({ mode: 'edit', id: b.id }); }} className="ms-press flex items-center gap-3 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-white/10">
        {who ? <Portrait id={who} size={38} /> : <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-white/10 text-[15px] font-black text-white/50">?</span>}
        <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-black">{nameOf(b, i)}</span>
          <span className="block text-[11.5px] font-bold text-white/50">칸 {filled}/{fields.length} · <span className="text-[#8ff0c0]">● {t.fit}</span> <span className="text-[#ff8b8b]">● {t.clash}</span></span></span>
        <ChevronRight size={17} className="text-white/35" />
      </button>;
    })}</div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button type="button" data-board-new onClick={() => { play('tap'); const b = emptyBoard(); setBoards((p) => [...p, b]); setView({ mode: 'edit', id: b.id }); }} className="ms-press flex items-center justify-center gap-1 rounded-xl bg-[#7fd8ff] py-3 text-[13px] font-black text-[#0b1220]"><Plus size={15} />새 판</button>
      <button type="button" data-board-compare-go disabled={boards.length < 2} onClick={() => { play('tap'); setView({ mode: 'compare' }); }} className="ms-press flex items-center justify-center gap-1 rounded-xl bg-white/10 py-3 text-[13px] font-black disabled:opacity-40"><Columns3 size={15} />나란히 보기</button>
    </div>
  </div>;
}
