"use client";

// EP.3: the partner's notebook. 「궁금한 점」 is the progress: each question gets its answer as the evidence that answers
// it is found, a line is broken or a sheet is solved; a question a sheet answers offers 「추리하기」 once its evidence is
// in. A nudge is there only when asked for. The timeline and the people fill themselves from what has been read.
import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Circle, Lightbulb, Sparkles, X } from 'lucide-react';
import type { Ask3, CharId, Clue, StatementView } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';

/** A question as the desk sees it now. */
export type AskView = Ask3 & {
  act: number;
  /** Answered (and the answer to write, if there is one). */
  done: boolean; answer?: string;
  /** 「추리하기」 can be pressed. */
  deduce: boolean;
  /** Of the evidence it needs, how much is found. */
  have: number; need: number;
};

type Tab = 'ask' | 'time' | 'people';

export function Notebook3({ asks, act, acts, goals, cards, statements, people, fresh, onDeduce, nudge, onOpenCard, onClose, start }: {
  asks: AskView[]; act: number; acts: Record<number, string>; goals: Record<number, string>;
  cards: Clue[]; statements: StatementView[]; people: CharId[]; fresh: Set<string>;
  onDeduce: (a: AskView) => void; nudge: (a: AskView) => string; onOpenCard: (c: Clue) => void; onClose: () => void; start?: Tab;
}) {
  const { CHAR } = useEpisode();
  const [tab, setTab] = useState<Tab>(start ?? 'ask');
  const [hint, setHint] = useState<string | null>(null);
  const [showAct, setShowAct] = useState(act);
  const nowAsks = asks.filter((a) => a.act === showAct);
  // what can be worked out now first, then the act's own questions, then the ones that only fill in more
  const open = nowAsks.filter((a) => !a.done).sort((a, b) => Number(b.deduce) - Number(a.deduce) || Number(!!a.extra) - Number(!!b.extra));
  const done = nowAsks.filter((a) => a.done);
  const [showDone, setShowDone] = useState(false);
  const timeline = useMemo(() => cards.flatMap((c) => (c.timeline ?? []).map((t) => ({ ...t, card: c })))
    .sort((a, b) => a.at.localeCompare(b.at)), [cards]);
  const pastActs = [...new Set(asks.map((a) => a.act))].sort();

  const row = (a: AskView) => (
    <div key={a.id} data-ask={a.id} data-done={a.done ? '1' : '0'} className={`rounded-2xl p-3 ring-1 ${a.done ? 'bg-white/[0.03] ring-white/5' : a.deduce ? 'bg-[#13233b] ring-[#7fd8ff]/60' : 'bg-[#101c30] ring-white/10'}`}>
      <div className="flex items-start gap-2">
        {a.done ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#8ff0c0]" /> : <Circle size={17} className="mt-0.5 shrink-0 text-white/35" />}
        <div className="min-w-0 flex-1">
          <p className={`break-keep text-[14px] font-black leading-snug ${a.done ? 'text-white/60' : ''}`}>{a.q}{a.extra && <span className="ml-1 text-[11px] font-bold text-white/40">(더 알아보기)</span>}</p>
          {a.done && a.answer && <p className="mt-1 break-keep text-[13px] font-bold leading-snug text-[#8ff0c0]">{a.answer}</p>}
          {!a.done && a.need > 0 && <p className="mt-1 text-[11.5px] font-bold text-white/45">관련 증거 {a.have}/{a.need}</p>}
        </div>
      </div>
      {!a.done && <div className="mt-2 flex gap-1.5">
        {a.deduce && <button type="button" data-deduce={a.id} onClick={() => { play('open'); onDeduce(a); }} className="ms-press ms-hot flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#7fd8ff] py-2 text-[13px] font-black text-[#0b1220]"><Sparkles size={14} />추리하기</button>}
        <button type="button" data-nudge={a.id} onClick={() => { play('tap'); setHint(nudge(a)); }} className={`ms-press flex items-center justify-center gap-1 rounded-xl bg-white/[0.06] py-2 text-[12px] font-black text-[#ffd56a] ${a.deduce ? 'px-3' : 'flex-1'}`}><Lightbulb size={13} />귀띔</button>
      </div>}
    </div>
  );

  return (
    <div data-notebook className="fixed inset-0 z-[93] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="ms-sheet flex max-h-[94dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[26px] bg-[#0b1220] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 pb-2 pt-4">
          <p className="flex-1 text-[17px] font-black">서윤 수첩</p>
          <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button>
        </div>
        <div className="flex gap-1 px-4 pb-2">{([['ask', '궁금한 점'], ['time', '타임라인'], ['people', '인물']] as [Tab, string][]).map(([t, l]) =>
          <button key={t} type="button" data-tab={t} onClick={() => { play('tap'); setTab(t); }} className={`ms-press flex-1 rounded-full py-1.5 text-[12.5px] font-black ${tab === t ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-white/[0.06] text-white/70'}`}>{l}</button>)}
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-[max(env(safe-area-inset-bottom),18px)] pt-1">
          {tab === 'ask' && <>
            {pastActs.length > 1 && <div className="mb-2 flex gap-1">{pastActs.map((n) => <button key={n} type="button" onClick={() => setShowAct(n)} className={`rounded-full px-2.5 py-1 text-[11px] font-black ${showAct === n ? 'bg-white/15 text-white' : 'text-white/45'}`}>{n}막 {acts[n]}</button>)}</div>}
            <div data-act-goal={showAct} className="mb-2 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/10">
              <p className="flex items-center gap-2 text-[12px] font-black text-[#7fd8ff]"><span className="flex-1">{showAct}막 · {acts[showAct]}</span><span className="font-mono text-white/50">{done.length}/{nowAsks.length}</span></p>
              {goals[showAct] && <p className="mt-1 break-keep text-[13.5px] font-bold leading-snug text-white/85">{goals[showAct]}</p>}
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#7fd8ff]" style={{ width: `${nowAsks.length ? (done.length / nowAsks.length) * 100 : 0}%` }} /></div>
            </div>
            {hint && <div className="ms-fade-up mb-2 flex items-start gap-2 rounded-2xl bg-[#1a1408] p-3 ring-1 ring-[#ffd56a]/40">
              <Portrait id="seoyun" size={30} /><p className="min-w-0 flex-1 break-keep text-[13px] font-bold leading-snug text-white/85">{hint}</p>
              <button type="button" aria-label="닫기" onClick={() => setHint(null)} className="text-white/40"><X size={14} /></button></div>}
            <div className="grid gap-2">{open.map(row)}</div>
            {open.length === 0 && nowAsks.length > 0 && <p className="py-3 text-center text-[12.5px] font-bold text-white/50">이 막의 궁금한 점은 다 풀었어요.</p>}
            {done.length > 0 && <button type="button" data-done-fold onClick={() => setShowDone((v) => !v)} className="ms-press mt-3 flex w-full items-center gap-1 px-1 py-1.5 text-[12px] font-black text-white/50">
              <ChevronRight size={14} className={showDone ? 'rotate-90' : ''} />풀린 것 {done.length}</button>}
            {(showDone || !open.length) && <div className="grid gap-2">{done.map(row)}</div>}
            {nowAsks.length === 0 && <p className="py-8 text-center text-[13px] font-bold text-white/45">아직 적어 둔 게 없어요. 둘러봐요.</p>}
          </>}
          {tab === 'time' && (timeline.length ? <ol className="relative ml-2 border-l border-white/15">{timeline.map((t, i) =>
            <li key={i} className="mb-2.5 ml-3"><button type="button" onClick={() => onOpenCard(t.card)} className="text-left">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-[#7fd8ff]" />
              <span className="font-mono text-[12px] font-black text-[#7fd8ff]">{t.at.slice(5, 10).replace('-', '/')} {t.at.slice(11)}</span>
              <span className="block break-keep text-[13px] font-bold leading-snug text-white/85">{t.text}</span></button></li>)}</ol>
            : <p className="py-8 text-center text-[13px] font-bold text-white/45">시각이 적힌 증거를 찾으면 여기에 줄을 서요.</p>)}
          {tab === 'people' && <div className="grid gap-2">{people.map((id) => {
            const mine = cards.filter((c) => c.about.includes(id));
            const sh = statements.find((s) => s.who === id);
            const broken = sh?.lines.filter((l) => l.broken).length ?? 0;
            return <div key={id} className="rounded-2xl bg-[#101c30] p-3 ring-1 ring-white/10">
              <div className="flex items-center gap-2.5"><Portrait id={id} size={38} />
                <div className="min-w-0 flex-1"><p className="text-[14px] font-black">{CHAR[id]?.name} <span className="text-[11.5px] font-bold text-white/50">{CHAR[id]?.role}</span></p>
                  <p className="text-[11.5px] font-bold text-white/50">증거 {mine.length}{sh ? ` · 진술 깬 줄 ${broken}` : ''}</p></div></div>
              {mine.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{mine.map((c) => <button key={c.id} type="button" onClick={() => onOpenCard(c)} className="ms-press flex items-center gap-0.5 rounded-full bg-white/[0.07] px-2 py-1 text-[11.5px] font-bold text-white/80">{fresh.has(c.id) && <span className="h-1.5 w-1.5 rounded-full bg-[#ffe29a]" />}{c.title}<ChevronRight size={11} /></button>)}</div>}
            </div>;
          })}</div>}
        </div>
      </div>
    </div>
  );
}
