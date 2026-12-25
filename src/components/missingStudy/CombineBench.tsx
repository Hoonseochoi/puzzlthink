"use client";

// The 조합 tab of 퍼즐 크라임 (EP.1's 사건 노트 and EP.2's 증거함): the one place where cards are combined.
//   - the sealed ??? cards: each one's number is the sum of the two card numbers that open it, with a one-word topic;
//   - the cards that can still take part in a combination (the server's `combinable`), number first, so the player
//     matches by sum. EP.2 also shows each card's topics (`topics`, sent by the server for an episode that has them),
//     so matching by topic tells what goes together; EP.1 never gets them (one of its topics is the 결정적 증거);
//   - pick two: the bar adds them up and only asks the server when the sum is an open ??? number, so a wrong pair is
//     caught here (no penalty, no guessing against the server);
//   - what combining has found.
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Lock, Puzzle, Sparkles } from 'lucide-react';
import type { CharId, Clue, Sealed } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { ClueTile } from './ClueCard';
import { CardFilter, type CardFilterState, passes } from './CardFilter';
import { say, sayX } from '@/lib/missingStudy/say';

export type CombineOutcome = { status: 'made' | 'again' | 'none' | 'slow'; id?: string };

export function CombineBench({ cards, fresh, pins = {}, sealed, combinable, topics, tried = [], onCombine, onOpen, place }: {
  /** The run's cards (deductions included: they are listed under what combining found). */
  cards: Clue[]; fresh: string[]; pins?: Record<string, CharId>; sealed: Sealed[];
  /** Held cards still in an unmade combination (server); unknown yet: every card that is not a deduction. */
  combinable?: string[];
  /** EP.2: per card, the topics of the combinations it can still take part in. */
  topics?: Record<string, string[]>;
  /** Pairs already tried ("a+b", sorted): shown as such, never sent again. */
  tried?: string[];
  onCombine: (a: string, b: string) => Promise<CombineOutcome>;
  onOpen: (id: string) => void;
  /** Where the combine bar sits: over EP.1's dock, or at the bottom of EP.2's sheet. */
  place: 'dock' | 'sheet';
}) {
  const [picks, setPicks] = useState<string[]>([]);
  const [targetKey, setTarget] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<CardFilterState>({ kind: null, who: null });
  const listRef = useRef<HTMLElement>(null);
  // choosing a ??? card brings the cards to pick from into view
  useEffect(() => { if (targetKey !== null) window.setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }, [targetKey]);

  // two ??? cards may carry the same number (two pairs with the same sum): the topic tells them apart
  const keyOf = (x: Sealed) => `${x.n}:${x.topic}`;
  const targetCard = targetKey !== null ? sealed.find((x) => keyOf(x) === targetKey) : undefined;
  const target = targetCard?.n ?? null;
  const numOf = (id: string) => cards.find((c) => c.id === id)?.num ?? 0;
  const titleOf = (id: string) => cards.find((c) => c.id === id)?.title ?? id;
  const sum = picks.length === 2 ? numOf(picks[0]) + numOf(picks[1]) : null;
  const hit = sum !== null ? sealed.find((x) => x.n === sum && !x.made) : undefined;
  const pair = picks.length === 2 ? [...picks].sort().join('+') : null;
  const wasTried = !!pair && tried.includes(pair);
  const made = cards.filter((c) => c.from);
  // the opened card behind a ??? tile; tiles with the same number each show their own one
  const madeCard = (x: Sealed) => made.filter((c) => c.num === x.n)[sealed.filter((y) => y.made && y.n === x.n).indexOf(x)];
  const shut = sealed.filter((x) => !x.made).length;
  const targetTopic = targetCard?.topic;
  const pickable = cards.filter((c) => !c.from && c.kind !== 'deduction' && (!combinable || combinable.includes(c.id)))
    .sort((p, q) => Number(!!targetTopic && !!topics?.[q.id]?.includes(targetTopic)) - Number(!!targetTopic && !!topics?.[p.id]?.includes(targetTopic)) || (p.num ?? 0) - (q.num ?? 0));
  const shown = pickable.filter(passes(filter));
  // two cards in the notebook that add up to the ??? number at all? (only sums: never which pair is right)
  const reachable = (n: number) => { const ns = pickable.map((c) => c.num ?? 0); for (let a = 0; a < ns.length; a++) for (let b = a + 1; b < ns.length; b++) if (ns[a] + ns[b] === n) return true; return false; };
  const pick = (id: string) => { play('tap'); setNote(null); setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p.slice(-1), id])); };
  const run = async () => {
    if (picks.length !== 2 || busy || !hit || wasTried) return;
    setBusy(true);
    const r = await onCombine(picks[0], picks[1]);
    setBusy(false);
    if (r.status === 'made' || r.status === 'again') { setPicks([]); setTarget(null); setNote(r.status === 'made' ? { text: say('새 추리 카드!') } : { text: say('이미 만든 추리예요') }); if (r.id) onOpen(r.id); return; }
    setNote(r.status === 'slow' ? { text: say('잠깐, 천천히 다시.') } : { text: say('두 단서는 이어지지 않는다 · +10초'), bad: true });
  };
  const bar = picks.length > 0 || target !== null;

  return <div className="space-y-5">
    <section>
      <h3 className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#ffd98a]"><Lock size={14} strokeWidth={2.8} />{sayX('봉인된 추리 {0}', <span className="text-white/45">{sayX('남은 {0}장', shut)}</span>)}</h3>
      <p className="mb-2.5 text-[11.5px] font-bold leading-relaxed text-white/60">{sayX('두 단서의 번호를 더하면 ??? 카드의 번호가 돼요.{0} ??? 카드를 누르거나, 아래에서 두 장을 바로 골라도 돼요.', topics ? say(' 주제가 같은 단서끼리 이어질 수 있어요.') : '')}</p>
      {sealed.length ? <div className="grid grid-cols-4 gap-1.5">
        {sealed.map((x) => {
          const card = x.made ? madeCard(x) : undefined;
          const on = targetCard === x;
          return <button key={keyOf(x)} type="button" aria-pressed={on} aria-label={x.made ? say('{0}번 · {1}', x.n, card?.title ?? say('열림')) : say('{0}번 봉인된 추리 · {1}', x.n, x.topic)}
            onClick={() => { if (x.made) { if (card) onOpen(card.id); return; } setTarget(on ? null : keyOf(x)); setPicks([]); setNote(null); play('flip'); }}
            className={`ms-press relative flex aspect-[4/5] flex-col items-center justify-center overflow-hidden rounded-xl p-1 text-center shadow-[0_6px_14px_rgba(0,0,0,.35)] transition ${x.made ? 'bg-[#f9f2e4] text-[#2b2118]' : on ? 'bg-[#b8292c] text-white ring-4 ring-[#ffd98a]' : 'bg-[#2a1f18] text-[#f3e7d0] ring-1 ring-[#b8292c]/50 [background-image:repeating-linear-gradient(135deg,rgba(184,41,44,.12)_0_6px,transparent_6px_12px)]'}`}>
            <span className={`font-mono text-[17px] font-black leading-none ${x.made ? 'text-[#b8292c]' : ''}`}>{x.n}</span>
            {x.made ? <span className="mt-1 line-clamp-2 text-[9.5px] font-black leading-tight">{card?.title ?? say('열림')}</span>
              : <><span className="mt-0.5 text-[15px] font-black leading-none opacity-70">???</span><span className={`mt-1 max-w-full truncate rounded-full px-1.5 py-0.5 text-[9px] font-black ${on ? 'bg-white/20' : 'bg-white/10 text-[#ffd98a]'}`}>{x.topic}</span></>}
            {x.made && <Check size={12} className="absolute right-1 top-1 text-[#2f9e6a]" strokeWidth={3} />}
          </button>;
        })}
      </div> : <p className="rounded-2xl bg-white/5 py-8 text-center text-[12.5px] font-bold text-white/50">{say('조사가 진행되면 ??? 카드가 나타나요.')}</p>}
    </section>

    <section ref={listRef} className="scroll-mt-2">
      <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-black text-[#ffd98a]"><Puzzle size={14} strokeWidth={2.8} />
        {target !== null ? <><span className="font-mono">{target}</span> = ? + ?{targetTopic && <span className="rounded-full bg-white/10 px-1.5 text-[11px]">{targetTopic}</span>}</> : say('조합할 수 있는 단서')}
        <span className="text-white/45">{sayX('{0}장 · 번호순', pickable.length)}</span></h3>
      {target !== null && pickable.length > 0 && !reachable(target) && <p className="mb-2.5 break-keep rounded-2xl bg-[#e0a43a]/15 px-3 py-2.5 text-[12px] font-bold leading-relaxed text-[#ffd98a]">{sayX('지금 모은 단서로는 합이 {0}인 두 장을 만들 수 없어요. 아직 모으지 못한 단서가 있어요.{1}', target, place === 'dock' ? say(' 휴대폰 속 대화방이나 앱은 열어 본 화면의 단서만 노트에 들어와요.') : '')}</p>}
      {pickable.length > 0 && <CardFilter cards={pickable} value={filter} onChange={setFilter} />}
      {shown.length ? <div className="grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3">{shown.map((c) => {
        const on = picks.includes(c.id);
        const tops = topics?.[c.id] ?? [];
        const match = !!targetTopic && tops.includes(targetTopic);
        return <div key={c.id} className={`relative flex flex-col gap-1 rounded-2xl ${on ? 'ring-4 ring-[#b8292c]' : match ? 'ring-2 ring-[#ffd98a]' : ''}`}>
          <ClueTile clue={c} no={c.num ?? 0} fresh={fresh.includes(c.id)} pinned={pins[c.id]} onOpen={() => pick(c.id)} />
          {tops.length > 0 && <div className="flex flex-wrap gap-1 px-0.5 pb-0.5">{tops.map((t) => <span key={t} className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${t === targetTopic ? 'bg-[#ffd98a] text-[#2b2118]' : 'bg-white/10 text-[#ffd98a]'}`}>#{t}</span>)}</div>}
          {on && <span className="pointer-events-none absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#b8292c] text-[12px] font-black text-white">{picks.indexOf(c.id) + 1}</span>}
        </div>;
      })}</div>
        : pickable.length ? <p className="rounded-2xl bg-white/5 py-6 text-center text-[12.5px] font-bold text-white/50">{say('이 조건의 단서가 없어요.')}</p>
        : <p className="rounded-2xl bg-white/5 py-6 text-center text-[12.5px] font-bold leading-relaxed text-white/55">{sayX('지금은 조합할 수 있는 단서가 없어요.{0}더 살펴보면 ??? 카드와 단서가 늘어나요.', <br />)}</p>}
    </section>

    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-black text-[#ffd98a]"><Sparkles size={14} />{sayX('조합으로 밝혀낸 것 {0}', <span className="text-white/45">{sayX('{0}개', made.length)}</span>)}</h3>
      {made.length ? <div className="space-y-2">{made.map((c) => <button key={c.id} type="button" onClick={() => onOpen(c.id)} className="ms-press block w-full rounded-2xl bg-[#f9f2e4] p-3 text-left text-[#2b2118] shadow-[0_6px_16px_rgba(0,0,0,.3)]">
        {c.from && <span className="flex flex-wrap items-center gap-1 text-[11px] font-black text-[#b8292c]">
          <span className="max-w-[40%] truncate rounded bg-white px-1.5 py-0.5 ring-1 ring-[#b8292c]/30">{numOf(c.from[0]) || ''} {titleOf(c.from[0])}</span>+<span className="max-w-[40%] truncate rounded bg-white px-1.5 py-0.5 ring-1 ring-[#b8292c]/30">{numOf(c.from[1]) || ''} {titleOf(c.from[1])}</span>{c.num && <span className="font-mono">= {c.num}</span>}
        </span>}
        <span className="mt-1.5 flex items-start gap-1.5"><ArrowRight size={15} className="mt-0.5 shrink-0 text-[#b8292c]" /><span><b className="block text-[13.5px] leading-snug">{c.title}</b><span className="mt-0.5 block text-[11px] font-bold leading-snug text-[#2b2118]/55">{c.summary}</span></span></span>
      </button>)}</div>
        : <p className="rounded-2xl bg-white/5 py-6 text-center text-[12.5px] font-bold text-white/50">{say('아직 연 ??? 카드가 없어요.')}</p>}
    </section>

    {bar && <div className={place === 'dock' ? 'h-[170px]' : 'h-2'} aria-hidden />}
    {bar && <div className={place === 'dock' ? 'fixed inset-x-0 bottom-[150px] z-[76] flex justify-center px-4' : 'sticky bottom-0 z-10 -mx-3 bg-[#1f1914]/95 px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 backdrop-blur'}>
      <div className={`w-full max-w-[420px] rounded-2xl bg-[#140f0b]/95 p-3 ring-1 ring-[#b8292c]/60 backdrop-blur ${place === 'sheet' ? 'mx-auto' : ''} ${note?.bad ? 'ms-shake' : ''}`}>
        <p className="flex items-center justify-center gap-1.5 text-center text-[13px] font-black text-[#f3e7d0]">
          <span className="flex max-w-[38%] items-center gap-1 truncate rounded bg-white/10 px-2 py-1">{picks[0] ? <><b className="font-mono text-[#ffd98a]">{numOf(picks[0])}</b><span className="truncate">{titleOf(picks[0])}</span></> : say('단서 1')}</span>+
          <span className="flex max-w-[38%] items-center gap-1 truncate rounded bg-white/10 px-2 py-1">{picks[1] ? <><b className="font-mono text-[#ffd98a]">{numOf(picks[1])}</b><span className="truncate">{titleOf(picks[1])}</span></> : say('단서 2')}</span>
          =<b className="font-mono text-[15px] text-[#ffd98a]">{sum ?? (target ?? '?')}</b>
        </p>
        <p className={`mt-1 text-center text-[12px] font-black ${note?.bad || (sum !== null && !hit) ? 'text-[#ff9a9a]' : 'text-[#f3e7d0]/70'}`}>
          {note ? note.text : wasTried ? say('이미 해 본 조합이에요') : sum === null ? (target !== null ? say('더해서 {0}번 ??? 카드가 되는 두 장을 고르세요', target) : say('두 장을 고르면 번호를 더해 봐요')) : hit ? say('{0}번 ??? 카드와 맞아요', hit.n) : target !== null && sum !== target ? say('합 {0} · {1}번이 아니에요', sum, target) : say('합 {0} · 이 번호의 ??? 카드는 없어요', sum)}
        </p>
        <button type="button" disabled={!hit || busy || wasTried} onClick={run} className="ms-press mt-2 w-full rounded-xl bg-[#b8292c] py-3 text-[14px] font-black text-white disabled:opacity-35">{hit ? say('{0}번 ??? 열기', hit.n) : say('조합하기')}</button>
      </div>
    </div>}
  </div>;
}
