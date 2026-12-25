"use client";

// The card filter over a list of evidence cards (사건 노트, the 조합 picker, the 진술 picker): what kind of card it is
// (by its face) and whom it is about. Only public card fields: it never sorts by what a card proves.
import type { ReactNode } from 'react';
import { Filter } from 'lucide-react';
import type { CharId, Clue } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { say, sayAll } from '@/lib/missingStudy/say';

type Kind = 'ded' | 'msg' | 'doc' | 'photo' | 'rec';
const KINDS: { id: Kind; label: string; test: (c: Clue) => boolean }[] = [
  // a combined card (EP.1/2: from) or a written-up deduction (EP.3 pairs and notes: kind 'deduction')
  { id: 'ded', label: '추리', test: (c) => !!c.from || c.kind === 'deduction' },
  { id: 'msg', label: '대화 · 문자', test: (c) => !c.from && ['chat', 'sms', 'voice'].includes(c.kind) },
  { id: 'doc', label: '글 · 문서', test: (c) => !c.from && ['letter', 'memo', 'log', 'web', 'news', 'postcard', 'calendar', 'receipt'].includes(c.kind) },
  { id: 'photo', label: '사진 · 피드', test: (c) => !c.from && ['photo', 'feed'].includes(c.kind) },
  { id: 'rec', label: '기록 · 물건', test: (c) => !c.from && ['health', 'parking', 'map', 'taxi', 'tide', 'object'].includes(c.kind) },
];
export type CardFilterState = { kind: Kind | null; who: CharId | null };
export const passes = (f: CardFilterState) => (c: Clue) => (!f.kind || sayAll(KINDS).find((k) => k.id === f.kind)!.test(c)) && (!f.who || (c.about ?? []).includes(f.who));
/** Two short rows of chips over a card list: kind, then person (counts of the cards in the list). */
export function CardFilter({ cards, value, onChange }: { cards: Clue[]; value: CardFilterState; onChange: (f: CardFilterState) => void }) {
  const ep = useEpisode();
  const chip = (on: boolean, label: ReactNode, n: number, tap: () => void, key: string) => <button key={key} type="button" aria-pressed={on} disabled={!n && !on} onClick={() => { play('tap'); tap(); }}
    className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11.5px] font-black transition disabled:opacity-30 ${on ? 'bg-[#f9f2e4] text-[#2b2118]' : 'bg-white/8 text-[#f3e7d0]/75 ring-1 ring-white/10'}`}>{label}<span className={`font-mono text-[10.5px] ${on ? 'text-[#b8292c]' : 'text-[#f3e7d0]/45'}`}>{n}</span></button>;
  const people = ep.characters.filter((c) => cards.some((x) => (x.about ?? []).includes(c.id)));
  const byKind = cards.filter(passes({ kind: value.kind, who: null }));
  return <div className="mb-3 space-y-1.5" role="group" aria-label={say('단서 거르기')}>
    <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
      <span className="flex shrink-0 items-center pr-0.5 text-[#f3e7d0]/45"><Filter size={13} /></span>
      {chip(!value.kind, say('전체'), cards.length, () => onChange({ ...value, kind: null }), 'all')}
      {sayAll(KINDS).map((k) => chip(value.kind === k.id, k.label, cards.filter(k.test).length, () => onChange({ ...value, kind: value.kind === k.id ? null : k.id }), k.id))}
    </div>
    <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
      {chip(!value.who, say('모든 사람'), byKind.length, () => onChange({ ...value, who: null }), 'everyone')}
      {people.map((c) => chip(value.who === c.id, <><span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.name}</>, byKind.filter((x) => (x.about ?? []).includes(c.id)).length, () => onChange({ ...value, who: value.who === c.id ? null : c.id }), c.id))}
    </div>
  </div>;
}
