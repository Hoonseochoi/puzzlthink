"use client";

// The 신고 of an episode whose report is a list of fields (EP.2, bible 12): each question with its options and evidence
// slots, one screen at a time, then a summary to confirm. The server judges answers and evidence (ms_report2); this
// screen only collects them. Evidence is any held case card (side stories are left out).
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Gavel, Lightbulb, X } from 'lucide-react';
import type { Clue, ReportField2 } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from './Cast';
import { say, sayX } from '@/lib/missingStudy/say';

export type Draft2 = { answers: Record<string, string>; evidence: Record<string, string[]> };

export function Report2({ fields: all, cards, draft, setDraft, onSubmit, onBack, busy, onHint, picks, heading: named, note = say('한 번 신고하면 사건이 끝나요. 정오의 장면과 「그 후」가 이어져요.') }: {
  fields: ReportField2[]; cards: Clue[]; draft: Draft2; setDraft: (d: Draft2) => void;
  onSubmit: () => void; onBack: () => void; busy: boolean; onHint: () => void;
  /** Per field, the held cards it offers (ms_picks: its evidence and some wrong ones). Owner 12/12: every held card
   *  was too many to choose from; the rest stay behind 「다른 카드도 보기」. Null: every card, as before. */
  picks?: Record<string, string[]> | null;
  /** The screen's name and the line under 「이대로 …할까요?」 (EP.3 calls it a warrant). */
  heading?: string; note?: string;
}) {
  const heading = named ?? say('신고');
  const [step, setStep] = useState(0);
  // a bonus question that would give a turn away waits until its card is held
  const fields = all.filter((x) => !x.after || cards.some((c) => c.id === x.after));
  const [picking, setPicking] = useState<number | null>(null);
  const [allCards, setAllCards] = useState(false);
  const f = fields[step] as ReportField2 | undefined;
  const confirm = step >= fields.length;
  const ev = (id: string) => draft.evidence[id] ?? [];
  const setAns = (id: string, v: string) => { play('tap'); setDraft({ ...draft, answers: { ...draft.answers, [id]: v } }); };
  const setEv = (id: string, slot: number, card: string | null) => {
    const list = [...ev(id)];
    if (card) list[slot] = card; else list.splice(slot, 1);
    setDraft({ ...draft, evidence: { ...draft.evidence, [id]: list.filter(Boolean) } });
  };
  const usable = cards.filter((c) => !c.side);
  const pickIds = f && picks ? picks[f.id] : undefined;
  const short = pickIds?.length ? usable.filter((c) => pickIds.includes(c.id)) : null;
  const title = (id: string) => usable.find((c) => c.id === id)?.title ?? id;
  const required = fields.filter((x) => !x.bonus);
  const ready = required.every((x) => draft.answers[x.id]);

  return (
    <div className="fixed inset-0 z-[92] flex flex-col bg-[#15110d] text-[#f3ece0]">
      <header className="flex items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        <button type="button" onClick={() => (step ? setStep(step - 1) : onBack())} aria-label={say('뒤로')} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/8"><ArrowLeft size={18} /></button>
        <p className="flex flex-1 items-center gap-1.5 text-[15px] font-black"><Gavel size={16} className="text-[#d4b06a]" />{heading}</p>
        <button type="button" onClick={onHint} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/8 px-3 py-1.5 text-[12px] font-black"><Lightbulb size={13} className="text-[#ffd56a]" />{say('힌트')}</button>
        <button type="button" onClick={onBack} aria-label={say('닫기')} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/8"><X size={17} /></button>
      </header>
      <div className="flex gap-1 px-4">{fields.map((x, i) => <span key={x.id} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-[#d4b06a]' : i === step ? 'bg-white' : 'bg-white/15'}`} />)}<span className={`h-1 flex-1 rounded-full ${confirm ? 'bg-white' : 'bg-white/15'}`} /></div>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-28 pt-4">
        {!confirm && f ? <>
          <p className="text-[11px] font-black tracking-[0.2em] text-[#d4b06a]">{f.bonus ? 'BONUS' : `${step + 1} / ${required.length}`} · {f.label}</p>
          <h2 className="mt-1 break-keep text-[20px] font-black leading-snug">{f.q}</h2>
          <div className="mt-3 grid gap-2">{f.options.map((o) => (
            <button key={o.id} type="button" onClick={() => setAns(f.id, o.id)} className={`ms-press flex items-center gap-3 rounded-2xl p-3 text-left ring-1 ${draft.answers[f.id] === o.id ? 'bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]' : 'bg-white/[.06] ring-white/10'}`}>
              {o.who && <span className="overflow-hidden rounded-full"><Portrait id={o.who} size={40} /></span>}
              <span className="text-[14.5px] font-black">{o.label}</span>
            </button>))}
          </div>
          <p className="mt-5 text-[12px] font-black text-white/60">{sayX('증거 {0}장{1}', f.slots, f.need ? ` · ${f.need}` : '')}</p>
          <div className="mt-2 grid gap-2">{Array.from({ length: f.slots }, (_, i) => {
            const id = ev(f.id)[i];
            return <button key={i} type="button" onClick={() => { play('tap'); setAllCards(false); setPicking(i); }} className={`flex items-center justify-between rounded-xl border-2 border-dashed px-3 py-3 text-left text-[13px] font-black ${id ? 'border-[#d4b06a] text-white' : 'border-white/15 text-white/40'}`}>
              <span className="truncate">{id ? title(id) : say('증거 카드 {0} 고르기', i + 1)}</span>{id && <span onClick={(e) => { e.stopPropagation(); setEv(f.id, i, null); }} className="ml-2 rounded-full bg-white/10 p-1"><X size={12} /></span>}
            </button>;
          })}</div>
        </> : <>
          <h2 className="text-[20px] font-black">{!named ? say('이대로 신고할까요?') : say('이대로 낼까요?')}</h2>
          <p className="mt-1 text-[12.5px] font-bold text-white/55">{note}</p>
          <div className="mt-4 space-y-2">{fields.map((x) => {
            const o = x.options.find((y) => y.id === draft.answers[x.id]);
            return <div key={x.id} className="rounded-2xl bg-white/[.06] p-3 ring-1 ring-white/10">
              <p className="text-[11px] font-black text-white/50">{x.label}</p>
              <p className="text-[14.5px] font-black">{o?.label ?? (x.bonus ? say('(비워 둠)') : say('— 고르지 않음'))}</p>
              {ev(x.id).length > 0 && <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#ffe29a]">{sayX('증거: {0}', ev(x.id).map(title).join(' · '))}</p>}
            </div>;
          })}</div>
        </>}
      </main>
      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,#15110d_35%)] px-4 pb-[max(env(safe-area-inset-bottom),14px)] pt-6">
        {!confirm ? <button type="button" onClick={() => { play('tap'); setStep(step + 1); }} disabled={!f?.bonus && !draft.answers[f?.id ?? '']} className="ms-press flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white py-3.5 text-[15px] font-black text-[#1d160f] disabled:opacity-40">{f?.bonus && !draft.answers[f.id] ? say('건너뛰기') : say('다음')}<ArrowRight size={16} /></button>
          : <button type="button" onClick={onSubmit} disabled={!ready || busy} className="ms-press flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#b8292c] py-3.5 text-[15px] font-black text-white disabled:opacity-40"><Check size={16} />{!named ? (busy ? say('신고하는 중…') : say('신고하기')) : (busy ? say('보내는 중…') : say('{0}하기', heading))}</button>}
      </div>
      {picking !== null && f && <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/70" onClick={() => setPicking(null)}>
        <div className="ms-sheet max-h-[78dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[26px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)]" onClick={(e) => e.stopPropagation()}>
          <p className="text-[15px] font-black">{sayX('{0} · 증거 {1}', f.label, picking + 1)}</p>
          {short && <p className="mt-1 text-[11.5px] font-bold text-white/50">{sayX('이 질문의 후보 {0}장 · 이 중에 증거가 있다', short.length)}</p>}
          <div className="mt-3 grid gap-1.5">{(short && !allCards ? short : usable).map((c) => (
            <button key={c.id} type="button" onClick={() => { setEv(f.id, picking, c.id); setPicking(null); play('flip'); }} className={`flex min-w-0 items-center justify-between rounded-xl px-3 py-2.5 text-left ring-1 ${ev(f.id).includes(c.id) ? 'bg-[#d4b06a]/20 ring-[#d4b06a]/50' : 'bg-white/[.05] ring-white/10'}`}>
              <span className="min-w-0"><span className="block truncate text-[13.5px] font-black">{c.title}</span><span className="block truncate text-[11.5px] font-bold text-white/50">{c.summary}</span></span>
              {c.kind === 'deduction' && <span className="ml-2 shrink-0 rounded-full bg-[#b8292c] px-2 py-0.5 text-[10px] font-black">{say('추리')}</span>}
            </button>))}
          </div>
          {short && <button type="button" onClick={() => { play('tap'); setAllCards((v) => !v); }} className="mt-3 w-full rounded-xl py-2 text-[12px] font-black text-white/55 ring-1 ring-white/10">{allCards ? say('후보만 보기') : say('다른 카드도 보기 ({0}장)', usable.length)}</button>}
        </div>
      </div>}
    </div>
  );
}
