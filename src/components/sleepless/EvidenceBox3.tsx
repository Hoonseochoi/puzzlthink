"use client";

// EP.3: the 증거함, every card found so far in one place, opened from the top bar of any screen (the desk, a phone, a
// place). Built to be looked up quickly while playing: what was just found sits first, then this act's cards, and the
// earlier acts stay folded. Each card is one line (its kind, its title); a tap opens it large. Cards are sorted by
// where they were found (a phone, a room), by whom they are about, or by the time they speak of; a search box filters
// by words. What a card says and where it sits come from the server's reveals; the desk hands the groups' names in.
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, FolderOpen, Search, X } from 'lucide-react';
import type { CharId, Clue } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { kindOf } from '../missingStudy/ClueCard';
import { Portrait } from '../missingStudy/Cast';

type By = 'where' | 'who' | 'time';
type Group = { key: string; label: string; who?: CharId; cards: Clue[] };

/** The first time a card speaks of ('YYYY-MM-DD HH:mm'), for sorting by time. */
const firstAt = (c: Clue) => (c.timeline ?? []).map((t) => t.at).sort()[0] ?? null;
const clockOf = (at: string) => at.slice(11) || at.slice(5).replace('-', '/');

export function EvidenceBox3({ cards, fresh, people, whereOf, actOf, act, acts, pins, onOpenCard, onClose, inline }: {
  /** Drawn in a tab (the 「인물」 tab's 「전체」) instead of over everything. */
  inline?: boolean;
  /** Found cards, in the order they were found. */
  cards: Clue[]; fresh: Set<string>; people: CharId[];
  /** Where a card was found, as a group: a device, a room, a place, or the notebook itself. */
  whereOf: (c: Clue) => { key: string; label: string };
  /** The act a card was found in, the act now, and the acts' names. */
  actOf: (c: Clue) => number; act: number; acts: Record<number, string>;
  pins: Record<string, CharId>;
  onOpenCard: (c: Clue) => void; onClose: () => void;
}) {
  const { CHAR } = useEpisode();
  const [by, setBy] = useState<By>('where');
  const [q, setQ] = useState('');
  const [openActs, setOpenActs] = useState<number[]>([]);

  const group = (list: Clue[]): Group[] => {
    const out: Group[] = [];
    if (by === 'where') {
      for (const c of list) {
        const w = whereOf(c);
        const g = out.find((x) => x.key === w.key);
        if (g) g.cards.push(c); else out.push({ key: w.key, label: w.label, cards: [c] });
      }
    } else if (by === 'who') {
      for (const id of people) {
        const mine = list.filter((c) => c.about.includes(id));
        if (mine.length) out.push({ key: id, label: CHAR[id]?.name ?? id, who: id, cards: mine });
      }
      const rest = list.filter((c) => !c.about.some((id) => people.includes(id)));
      if (rest.length) out.push({ key: '-', label: '그 밖', cards: rest });
    } else {
      const timed = list.filter((c) => firstAt(c)).sort((a, b) => firstAt(a)!.localeCompare(firstAt(b)!));
      if (timed.length) out.push({ key: 't', label: '시각순', cards: timed });
      const rest = list.filter((c) => !firstAt(c));
      if (rest.length) out.push({ key: '-', label: '시각 없는 것', cards: rest });
    }
    return out;
  };

  const words = q.trim().toLowerCase();
  const hits = useMemo(() => (words ? cards.filter((c) => `${c.title} ${c.summary} ${c.meta ?? ''}`.toLowerCase().includes(words)) : []), [cards, words]);
  // the last few not opened yet sit on top; older ones go back to their act
  const fresh1 = [...cards].reverse().filter((c) => fresh.has(c.id)).slice(0, 6);
  const top = new Set(fresh1.map((c) => c.id));
  const rest = cards.filter((c) => !top.has(c.id));
  const nowCards = rest.filter((c) => actOf(c) >= act);
  const past = [...new Set(rest.map(actOf).filter((n) => n < act))].sort((a, b) => b - a);

  const row = (c: Clue, note?: string) => {
    const k = kindOf(c.kind);
    const pin = pins[c.id];
    return <button key={c.id} type="button" data-box-card={c.id} onClick={() => onOpenCard(c)}
      className={`ms-press flex w-full items-center gap-2 rounded-xl px-2 py-[7px] text-left ${top.has(c.id) ? 'bg-[#ffd56a]/[0.07]' : ''}`}>
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: `${k.tint}33`, color: k.tint }}><k.icon size={13} /></span>
      <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-white/90">{c.title}</span>
      {note && <span className="max-w-[38%] shrink-0 truncate text-[11px] font-bold text-white/40">{note}</span>}
      {pin && <Portrait id={pin} size={18} />}
    </button>;
  };
  const noteFor = (c: Clue) => (by === 'where' ? undefined : by === 'time' ? (firstAt(c) ? clockOf(firstAt(c)!) : undefined) : whereOf(c).label);
  const groups = (list: Clue[]) => group(list).map((g) => <section key={g.key} data-box-group={g.key} className="mb-1.5">
    <p className="flex items-center gap-1.5 px-1 pb-0.5 pt-1.5 text-[11.5px] font-black text-white/50">
      {g.who && <Portrait id={g.who} size={16} />}<span className="min-w-0 flex-1 truncate">{g.label}</span><span className="font-mono text-[10.5px] text-white/35">{g.cards.length}</span></p>
    <div>{g.cards.map((c) => row(c, noteFor(c)))}</div>
  </section>);

  return (
    <div data-box className={inline ? 'flex h-full justify-center' : 'fixed inset-0 z-[93] flex items-end justify-center bg-black/70'} onClick={inline ? undefined : onClose}>
      <div className={`flex w-full max-w-[560px] flex-col overflow-hidden text-white ${inline ? 'h-full' : 'ms-sheet max-h-[94dvh] rounded-t-[26px] bg-[#0b1220] ring-1 ring-white/10'}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 pb-2 pt-4">
          {inline ? <button type="button" aria-label="인물로" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><ChevronLeft size={16} /></button> : <FolderOpen size={18} className="text-[#ffd56a]" />}
          <p className="flex-1 text-[17px] font-black">{inline ? '모든 증거' : '증거함'} <span className="font-mono text-[13px] text-white/45">{cards.length}</span></p>
          {!inline && <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button>}
        </div>
        <div className="flex items-center gap-1.5 px-4 pb-2">
          <label className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5">
            <Search size={13} className="shrink-0 text-white/40" />
            <input data-box-search value={q} onChange={(e) => setQ(e.target.value)} placeholder="찾기" aria-label="증거 찾기" className="min-w-0 flex-1 bg-transparent text-[12.5px] font-bold text-white outline-none placeholder:text-white/30" />
            {q && <button type="button" aria-label="지우기" onClick={() => setQ('')} className="text-white/40"><X size={12} /></button>}
          </label>
          <div className="flex shrink-0 rounded-full bg-white/[0.06] p-0.5">{([['where', '장소·기기'], ['who', '사람'], ['time', '시간']] as [By, string][]).map(([t, l]) =>
            <button key={t} type="button" data-box-by={t} onClick={() => { play('tap'); setBy(t); }} className={`rounded-full px-2.5 py-1 text-[11.5px] font-black ${by === t ? 'bg-[#ffd56a] text-[#1d160f]' : 'text-white/60'}`}>{l}</button>)}</div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-[max(env(safe-area-inset-bottom),18px)] pt-1">
          {words ? <>
            <p className="px-1 pb-1 text-[11.5px] font-black text-white/50">맞는 카드 {hits.length}</p>
            {hits.map((c) => row(c, whereOf(c).label))}
            {!hits.length && <p className="py-8 text-center text-[12.5px] font-bold text-white/40">맞는 카드가 없어요.</p>}
          </> : <>
            {fresh1.length > 0 && <section data-box-new className="mb-2 rounded-2xl bg-[#ffd56a]/[0.04] p-1 ring-1 ring-[#ffd56a]/20">
              <p className="px-1.5 pb-0.5 pt-1 text-[11.5px] font-black text-[#ffd56a]">새로 찾은 것 {fresh1.length}</p>
              {fresh1.map((c) => row(c, whereOf(c).label))}
            </section>}
            {nowCards.length > 0 && <div data-box-act={act}>
              <p className="px-1 pt-1 text-[12px] font-black text-white/80">{act}막 · {acts[act]}</p>
              {groups(nowCards)}
            </div>}
            {past.map((n) => {
              const list = rest.filter((c) => actOf(c) === n);
              const isOpen = openActs.includes(n);
              return <div key={n} data-box-act={n} className="mt-1 border-t border-white/[0.06] pt-1">
                <button type="button" data-box-fold={n} onClick={() => { play('tap'); setOpenActs((p) => (isOpen ? p.filter((x) => x !== n) : [...p, n])); }}
                  className="ms-press flex w-full items-center gap-1.5 rounded-xl px-1 py-2 text-left text-[12px] font-black text-white/60">
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}<span className="flex-1">{n}막 · {acts[n]}</span><span className="font-mono text-[11px] text-white/35">{list.length}</span>
                </button>
                {isOpen && groups(list)}
              </div>;
            })}
            {cards.length === 0 && <p className="py-10 text-center text-[13px] font-bold text-white/45">아직 모은 증거가 없어요. 장면의 빛나는 곳을 눌러 봐요.</p>}
          </>}
        </div>
      </div>
    </div>
  );
}
