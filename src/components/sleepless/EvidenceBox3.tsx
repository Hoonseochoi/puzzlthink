"use client";

// EP.3: the 증거함, every card found so far in one place, opened from the top bar of any screen (the desk, a phone, a
// place). Cards are grouped by where they were found or by whom they are about, and a tap opens the card again. What a
// card says and where it sits come from the server's reveals; the desk hands the groups' names in.
import { useState } from 'react';
import { FolderOpen, MapPin, Users, X } from 'lucide-react';
import type { CharId, Clue } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { ClueTile } from '../missingStudy/ClueCard';
import { Portrait } from '../missingStudy/Cast';

type By = 'where' | 'who';
type Group = { key: string; label: string; who?: CharId; cards: Clue[] };

export function EvidenceBox3({ cards, fresh, people, whereOf, pins, onOpenCard, onClose }: {
  /** Found cards, in the order they were found. */
  cards: Clue[]; fresh: Set<string>; people: CharId[];
  /** Where a card was found, as a group: a device, a room, a place, or the notebook itself. */
  whereOf: (c: Clue) => { key: string; label: string };
  pins: Record<string, CharId>;
  onOpenCard: (c: Clue) => void; onClose: () => void;
}) {
  const { CHAR } = useEpisode();
  const [by, setBy] = useState<By>('where');
  const no = (c: Clue) => cards.indexOf(c) + 1;

  const groups: Group[] = [];
  if (by === 'where') {
    for (const c of cards) {
      const w = whereOf(c);
      const g = groups.find((x) => x.key === w.key);
      if (g) g.cards.push(c); else groups.push({ key: w.key, label: w.label, cards: [c] });
    }
  } else {
    for (const id of people) {
      const mine = cards.filter((c) => c.about.includes(id));
      if (mine.length) groups.push({ key: id, label: CHAR[id]?.name ?? id, who: id, cards: mine });
    }
    const rest = cards.filter((c) => !c.about.some((id) => people.includes(id)));
    if (rest.length) groups.push({ key: '-', label: '그 밖', cards: rest });
  }
  const newCount = cards.filter((c) => fresh.has(c.id)).length;

  return (
    <div data-box className="fixed inset-0 z-[93] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="ms-sheet flex max-h-[94dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[26px] bg-[#0b1220] text-white ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 pb-2 pt-4">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#ffd56a]/15 text-[#ffd56a]"><FolderOpen size={18} /></span>
          <div className="min-w-0 flex-1"><p className="text-[17px] font-black">증거함</p>
            <p className="text-[11.5px] font-bold text-white/55">모은 증거 {cards.length}{newCount ? ` · 새로 찾은 것 ${newCount}` : ''}</p></div>
          <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button>
        </div>
        <div className="flex gap-1 px-4 pb-2">{([['where', '찾은 곳', MapPin], ['who', '사람별', Users]] as [By, string, typeof MapPin][]).map(([t, l, I]) =>
          <button key={t} type="button" data-box-by={t} onClick={() => { play('tap'); setBy(t); }} className={`ms-press flex flex-1 items-center justify-center gap-1 rounded-full py-1.5 text-[12.5px] font-black ${by === t ? 'bg-[#ffd56a] text-[#1d160f]' : 'bg-white/[0.06] text-white/70'}`}><I size={13} />{l}</button>)}
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-[max(env(safe-area-inset-bottom),18px)] pt-1">
          {groups.map((g) => <section key={g.key} data-box-group={g.key} className="mb-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-black text-white/75">
              {g.who ? <Portrait id={g.who} size={22} /> : <MapPin size={13} className="text-[#ffd56a]" />}
              <span className="min-w-0 flex-1 truncate">{g.label}</span><span className="font-mono text-[11px] text-white/45">{g.cards.length}</span></p>
            <div className="grid grid-cols-2 gap-2">{g.cards.map((c) => <ClueTile key={c.id} clue={c} no={no(c)} fresh={fresh.has(c.id)} pinned={pins[c.id]} onOpen={() => onOpenCard(c)} />)}</div>
          </section>)}
          {cards.length === 0 && <p className="py-10 text-center text-[13px] font-bold text-white/45">아직 모은 증거가 없어요. 장면의 빛나는 곳을 눌러 봐요.</p>}
        </div>
      </div>
    </div>
  );
}
