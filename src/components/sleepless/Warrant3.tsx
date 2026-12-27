"use client";

// EP.3: the warrant, the only answer the case asks for. Tap the face of who did it and hand over three cards — one for
// why, one for how, one for when they could. 「무엇으로」 and 「언제」 are asked here too, and the player answers them:
// they used to fill themselves in from the pairs that proved them, which handed over the cause of death and the minute
// he died before anyone had worked either out. They stay optional — a player who cannot decide still files — and only
// the face decides the ending, so nobody is locked out by getting them wrong. A weak card still files: naming the right
// person is what decides the ending, and the cards only weigh the score (the server, ms_report2, judges it).
import { useMemo, useState } from 'react';
import { Check, ChevronLeft, Search, X } from 'lucide-react';
import type { Clue, ReportField2 } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { WARRANT_SLOTS3, canFile } from '@/lib/missingStudy/episode3';
import { kindOf } from '../missingStudy/ClueCard';
import { Portrait } from '../missingStudy/Cast';

/** The three cards the warrant asks for. ms_report2 reads them as a set, not a list — it asks that every cited card
 *  is held and that at least one carries the field, then scores the field by its WEAKEST cited card.
 *  Two things follow, and `canFile` below holds both: the same card must not sit in two slots (it would read as three
 *  pieces of evidence while being one), and no slot may be left empty — because scoring by the weakest card means an
 *  empty slot would beat a weak one, so filing short would be the cleverer move. The engine's scoring is shared with
 *  EP.1 and EP.2 and is not ours to change, so the screen is where this is held. */
const SLOTS = WARRANT_SLOTS3;

export function Warrant3({ field, extra, cards, side, busy, onSubmit, onClose }: {
  /** The 「누가」 field: its options are the faces (and a two-person option). */
  field: ReportField2;
  /** 「무엇으로」 and 「언제」, each answered by the player with one card to back it. */
  extra: ReportField2[];
  cards: Clue[]; side: (c: Clue) => boolean;
  busy: boolean;
  onSubmit: (answers: Record<string, string>, evidence: Record<string, string[]>) => void;
  onClose: () => void;
}) {
  const [who, setWho] = useState<string | null>(null);
  const [ev, setEv] = useState<string[]>([]);
  const [picking, setPicking] = useState<number | null>(null);
  // the player's own answer to 「무엇으로」/「언제」, and the one card each rests on
  const [mine, setMine] = useState<Record<string, string>>({});
  const [backing, setBacking] = useState<Record<string, string>>({});
  const [forField, setForField] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const words = q.trim().toLowerCase();
  const list = useMemo(() => {
    const all = [...cards].reverse();
    const hit = words ? all.filter((c) => `${c.title} ${c.summary} ${(c.lines ?? []).join(' ')}`.toLowerCase().includes(words)) : all;
    return [...hit.filter((c) => !side(c)), ...hit.filter((c) => side(c))];
  }, [cards, side, words]);
  const title = (id: string) => cards.find((c) => c.id === id)?.title ?? id;

  if (picking !== null || forField) return (
    <div data-warrant-pick className="fixed inset-0 z-[96] flex flex-col bg-[#0b1220] text-white">
      <div className="mx-auto flex w-full max-w-[560px] items-center gap-2 px-4 pb-2 pt-[max(env(safe-area-inset-top),14px)]">
        <button type="button" aria-label="영장으로" onClick={() => { setPicking(null); setForField(null); }} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
        <p className="flex-1 text-[16px] font-black">{forField ? `${extra.find((f) => f.id === forField)?.label ?? forField} 증거 고르기` : `${SLOTS[picking!]?.label ?? `증거 ${picking! + 1}`} 증거 고르기`}</p>
      </div>
      <label className="mx-auto flex h-9 w-[calc(100%-2rem)] max-w-[528px] items-center gap-1.5 rounded-full bg-white/[0.06] px-3">
        <Search size={13} className="text-white/40" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="찾기" aria-label="증거 찾기" className="min-w-0 flex-1 bg-transparent text-[13px] font-bold outline-none placeholder:text-white/30" />
      </label>
      <div className="mx-auto w-full max-w-[560px] flex-1 overflow-y-auto px-3 pb-6 pt-2">
        {list.map((c) => { const k = kindOf(c.kind); return <button key={c.id} type="button" data-warrant-card={c.id} onClick={() => { play('tap');
            if (forField) { setBacking((p) => ({ ...p, [forField]: c.id })); setForField(null); setQ(''); return; }
            setEv((p) => { const n = [...p]; while (n.length < SLOTS.length) n.push(''); 
            // one card, one slot: picking it again moves it rather than citing it twice
            for (let k = 0; k < n.length; k += 1) if (n[k] === c.id) n[k] = '';
            n[picking!] = c.id; return n; }); setPicking(null); setQ(''); }}
          className="ms-press flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `${k.tint}33`, color: k.tint }}><k.icon size={14} /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-black">{c.title}</span><span className="block truncate text-[11px] font-bold text-white/45">{c.summary}</span></span>
          {!forField && ev.includes(c.id) && <span className="shrink-0 text-[10.5px] font-black text-[#ffd56a]">{ev[picking!] === c.id ? '이 칸' : '옮기기'}</span>}
        </button>; })}
        {!list.length && <p className="py-8 text-center text-[12.5px] font-bold text-white/40">맞는 카드가 없어요.</p>}
      </div>
    </div>
  );

  const askRow = (f: ReportField2) => {
    const pick = mine[f.id]; const card = backing[f.id];
    return <div key={f.id} data-warrant-ask={f.id} className={`rounded-xl px-3 py-2.5 ${pick ? 'bg-[#1f7a4d]/15' : 'bg-white/[0.05]'}`}>
      <p className="text-[12px] font-black text-white/60">{f.label}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {f.options.map((o) => <button key={o.id} type="button" data-warrant-opt={`${f.id}:${o.id}`}
          onClick={() => { play('tap'); setMine((p) => (p[f.id] === o.id ? (() => { const n = { ...p }; delete n[f.id]; return n; })() : { ...p, [f.id]: o.id })); }}
          className={`ms-press rounded-full px-2.5 py-1.5 text-[12.5px] font-black ring-1 ${pick === o.id ? 'bg-[#8ff0c0] text-[#06281a] ring-[#8ff0c0]' : 'bg-[#101c30] text-white/80 ring-white/15'}`}>
          {pick === o.id && <Check size={11} className="mr-1 inline align-[-1px]" />}{o.label}</button>)}
      </div>
      {pick && <div className="mt-2 flex items-center gap-2">
        <button type="button" data-warrant-ask-card={f.id} onClick={() => { play('tap'); setForField(f.id); }}
          className="ms-press min-w-0 flex-1 truncate rounded-lg bg-white/[0.07] px-2.5 py-1.5 text-left text-[12px] font-black text-white/80">
          {card ? title(card) : '이걸 보여 주는 증거 한 장'}</button>
        {card && <button type="button" aria-label={`${f.label} 증거 빼기`} onClick={() => { play('tap'); setBacking((p) => { const n = { ...p }; delete n[f.id]; return n; }); }}
          className="ms-press grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-white/50"><X size={13} /></button>}
      </div>}
    </div>;
  };

  return (
    <div data-warrant-screen className="fixed inset-0 z-[96] overflow-y-auto bg-[#0b1220] text-white">
      <div className="mx-auto w-full max-w-[520px] px-4 pb-10 pt-[max(env(safe-area-inset-top),14px)]">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-[18px] font-black">체포영장 청구</p>
          <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><X size={17} /></button>
        </div>
        <p className="mt-1 break-keep text-[12.5px] font-bold text-white/55">한 번만 낼 수 있어요. 세 칸을 다 채워야 하고, 약한 증거를 내도 지목이 맞으면 영장은 나와요 — 점수만 깎여요.</p>

        <p className="mt-5 text-[13px] font-black text-[#ffd56a]">누가</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {field.options.map((o) => <button key={o.id} type="button" data-warrant-who={o.id} onClick={() => { play('tap'); setWho(o.id); }}
            className={`ms-press flex flex-col items-center gap-1 rounded-2xl p-2 ring-1 ${who === o.id ? 'bg-[#ff9a9a]/15 ring-[#ff9a9a]' : 'bg-[#101c30] ring-white/10'} ${o.who ? '' : 'col-span-3 flex-row justify-center'}`}>
            {o.who && <Portrait id={o.who} size={44} />}
            <span className="text-center text-[12px] font-black leading-tight">{o.label}</span>
          </button>)}
        </div>

        <p className="mt-5 text-[13px] font-black text-[#ffd56a]">그 사람이 한 일을 보여 줄 증거 세 장</p>
        <div className="mt-2 grid gap-2">
          {SLOTS.map((slot, i) => <div key={slot.id} className={`flex items-center gap-2 rounded-xl pr-2 ${ev[i] ? 'bg-white/[0.08]' : 'border border-dashed border-white/25'}`}>
            <button type="button" data-warrant-slot={i} onClick={() => { play('tap'); setPicking(i); }} className="ms-press flex min-w-0 flex-1 items-center gap-2 px-3 py-3 text-left">
              <span className="w-8 shrink-0 text-[12px] font-black text-white/50">{slot.label}</span>
              <span className={`min-w-0 flex-1 truncate text-[13.5px] font-black ${ev[i] ? '' : 'text-white/40'}`}>{ev[i] ? title(ev[i]) : '증거 고르기'}</span>
            </button>
            {ev[i] && <button type="button" aria-label={`${slot.label} 증거 빼기`} data-warrant-clear={i} onClick={() => { play('tap'); setEv((p) => { const n = [...p]; n[i] = ''; return n; }); }}
              className="ms-press grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-white/50"><X size={13} /></button>}
          </div>)}
          {!canFile(who, ev) && <p className="break-keep px-1 text-[11.5px] font-bold text-white/45">{!who ? '먼저 누구인지 지목해요.' : '세 칸을 모두 채워야 청구할 수 있어요. 같은 카드는 한 칸에만 놓을 수 있어요.'}</p>}
        </div>

        {extra.length > 0 && <>
          <p className="mt-5 text-[13px] font-black text-[#ffd56a]">당신이 보기엔</p>
          <p className="mt-1 break-keep text-[11.5px] font-bold text-white/45">비워 두고 내도 영장은 나와요. 맞히면 점수가 올라가요.</p>
          <div className="mt-2 grid gap-2">{extra.map(askRow)}</div>
        </>}

        <button type="button" data-warrant-submit disabled={!canFile(who, ev) || busy} onClick={() => {
          if (!who || !canFile(who, ev)) return;
          if (!window.confirm('이대로 영장을 청구할까요? 한 번만 낼 수 있어요.')) return;
          const answers: Record<string, string> = { [field.id]: who };
          // all three are filled by now (canFile), and the judging reads them as a set
          const evidence: Record<string, string[]> = { [field.id]: ev.filter(Boolean) };
          for (const f of extra) {
            if (!mine[f.id]) continue;
            answers[f.id] = mine[f.id];
            if (backing[f.id]) evidence[f.id] = [backing[f.id]];
          }
          onSubmit(answers, evidence);
        }} className="ms-press mt-7 w-full rounded-xl bg-[#ff9a9a] py-3.5 text-[15px] font-black text-[#2a0d0d] disabled:opacity-40">{busy ? '청구하는 중…' : '영장 청구'}</button>
      </div>
    </div>
  );
}
