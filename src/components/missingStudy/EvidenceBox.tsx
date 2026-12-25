"use client";

// The evidence box of a 퍼즐 크라임 episode with many cards (EP.2, bible 18-5): three tabs.
//   증거함   case cards only. Person chips (전체 · each person · 미분류) with counts: a card files itself when it plainly
//            belongs to someone (card.file); every other card waits in 미분류 for the player (filing is a tool, never
//            a hint: nothing marks a "right" filing). Views: 얻은 순 / 시간순 / 막별; kind filters; ★ marks; a second
//            look at an object is stacked on its card ("재조사 +1"). Cards are only opened and starred here.
//   조합     the one place to combine (./CombineBench): the sealed ??? cards, the cards that can still take part with
//            their numbers and topics; pick two, the sum has to be an open ??? number; tried pairs stay tried.
//   관계도   the side stories (card.side) and who they tie together.
//   수첩     the rulebook, the chairman's words, the timeline (passed in).
// Filing, stars and tried pairs are kept in this browser (the run's save); the server checks every combination.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Archive, BookOpen, Puzzle, Star, Users, X } from 'lucide-react';
import type { Character, CharId, Clue, Sealed } from '@/lib/missingStudy/types';
import { play } from '@/lib/missingStudy/sfx';
import { ClueTile } from './ClueCard';
import { Portrait } from './Cast';
import { CombineBench } from './CombineBench';
import EvidenceAd, { EVIDENCE_AD_EVERY, adAfter } from './EvidenceAd';
import { crimeLang, say, sayAll, sayX } from '@/lib/missingStudy/say';

export type BoxCard = { clue: Clue; no: number; act: number };
export type Kind = 'object' | 'doc' | 'phone' | 'talk' | 'deduction';
const KINDS: { id: Kind; label: string }[] = [{ id: 'object', label: '물건' }, { id: 'doc', label: '문서' }, { id: 'phone', label: '폰' }, { id: 'talk', label: '진술' }, { id: 'deduction', label: '추리' }];
/** Which filter a card falls under. */
export function kindOf(c: Clue): Kind {
  if (c.kind === 'deduction') return 'deduction';
  if (c.meta && /^(진술|Statement)/.test(c.meta)) return 'talk';
  if (c.kind === 'sms' || c.kind === 'chat' || (c.meta && /폰|phone\b/i.test(c.meta) && !/landline/i.test(c.meta))) return 'phone';
  if (['letter', 'memo', 'log', 'calendar', 'receipt', 'postcard', 'news', 'web'].includes(c.kind)) return 'doc';
  return 'object';
}
const firstAt = (c: Clue) => [...(c.timeline ?? [])].map((e) => e.at).sort()[0] ?? '9999';

export function EvidenceBox({ cards, fresh, recent = [], people, files, stars, tried, sealed = [], combinable, topics, words = [], rules, timeline, map, onOpen, onStar, onCombine, onReport, reportOpen = true, onClose, tab: tab0 = 'box' }: {
  cards: BoxCard[]; fresh: string[];
  /** The cards of the latest find: the only ones that glow, with a NEW tag, scrolled into view. Older unread cards
   *  (fresh) keep just the calm red dot. */
  recent?: string[];
  people: Character[]; files: Record<string, CharId>; stars: string[]; tried: string[]; sealed?: Sealed[];
  /** Held cards still in an unmade combination, and each one's topics (the server's, for the 조합 tab). */
  combinable?: string[]; topics?: Record<string, string[]>;
  /** The chairman's words (회장의 말) collected so far, and how many there are. */
  words?: Clue[];
  rules: ReactNode; timeline: ReactNode;
  /** EP.2: the relationship map drawn above the side stories (in place of the row of faces). */
  map?: ReactNode;
  onOpen: (c: Clue) => void; onStar: (id: string) => void;
  onCombine: (a: string, b: string) => Promise<'made' | 'again' | 'none' | 'slow'>;
  onReport: () => void; onClose: () => void; tab?: 'box' | 'combo' | 'map' | 'note';
  /** false until the 신고 opens (EP.2): the button shows as shut. */
  reportOpen?: boolean;
}) {
  const [tab, setTab] = useState(tab0);
  const [who, setWho] = useState<CharId | 'all' | 'none'>('all');
  const [view, setView] = useState<'got' | 'time' | 'act'>('got');
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [starOnly, setStarOnly] = useState(false);
  /** Stacks opened in place (a card's second looks listed under it). */
  const [opened, setOpened] = useState<string[]>([]);

  const filed = (c: Clue): CharId | null => c.file ?? files[c.id] ?? null;
  const caseCards = cards.filter((x) => !x.clue.side);
  // second looks: stacked on their card
  const stacks = useMemo(() => { const m = new Map<string, BoxCard[]>(); for (const x of caseCards) if (x.clue.stack) m.set(x.clue.stack, [...(m.get(x.clue.stack) ?? []), x]); return m; }, [caseCards]);
  const held = new Set(caseCards.map((x) => x.clue.id));
  const top = caseCards.filter((x) => !(x.clue.stack && held.has(x.clue.stack)));
  const counts = useMemo(() => { const m = new Map<string, number>(); for (const x of top) { const k = filed(x.clue) ?? 'none'; m.set(k, (m.get(k) ?? 0) + 1); } return m; }, [top]); // eslint-disable-line react-hooks/exhaustive-deps
  let shown = top.filter((x) => (who === 'all' || (who === 'none' ? !filed(x.clue) : filed(x.clue) === who)) && (!kinds.length || kinds.includes(kindOf(x.clue))) && (!starOnly || stars.includes(x.clue.id)));
  if (view === 'time') shown = [...shown].sort((a, b) => firstAt(a.clue).localeCompare(firstAt(b.clue)));
  const groups: { label: string | null; list: BoxCard[] }[] = view === 'act'
    ? [1, 2, 3].map((n) => ({ label: say('{0}막', n), list: shown.filter((x) => x.act === n) })).filter((g) => g.list.length)
    : [{ label: null, list: shown }];

  const sides = cards.filter((x) => x.clue.side);
  const isRecent = (id: string) => recent.includes(id) || (stacks.get(id) ?? []).some((y) => recent.includes(y.clue.id));
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { listRef.current?.querySelector('[data-recent]')?.scrollIntoView({ block: 'center' }); }, []);
  const open = sealed.filter((x) => !x.made).length;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="ms-sheet flex max-h-[92dvh] w-full max-w-[560px] flex-col rounded-t-[28px] bg-[#1f1914] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-center gap-1 p-3 pb-2">
          {([['box', say('증거함'), Archive], ['combo', say('조합'), Puzzle], ['map', say('관계도'), Users], ['note', say('수첩'), BookOpen]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" onClick={() => { play('tap'); setTab(id); }} className={`ms-press relative inline-flex min-w-0 flex-1 items-center justify-center gap-1 rounded-xl py-2.5 text-[13px] font-black ${tab === id ? 'bg-[#d4b06a] text-[#1d160f]' : 'bg-white/[.06] text-white/70'}`}><Icon size={14} className={crimeLang() === 'en' ? 'hidden shrink-0 min-[460px]:block' : 'shrink-0'} />{label}
              {id === 'combo' && open > 0 && <span className={`rounded-full px-1.5 font-mono text-[10px] ${tab === id ? 'bg-[#1d160f]/15' : 'bg-[#b8292c] text-white'}`}>{open}</span>}</button>
          ))}
          <button type="button" onClick={onClose} aria-label={say('닫기')} className="ms-press ml-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[.06]"><X size={17} /></button>
        </div>

        {tab === 'box' && <>
          {/* who: chips with counts. The header rows are shrink-0: a sideways-scrolling row has no minimum height in the
              sheet's column, so on a short phone it was squeezed under the filter row (owner's Android, 12/03) */}
          <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-2">
            {[{ id: 'all' as const, label: say('전체'), n: top.length }, ...people.map((p) => ({ id: p.id, label: p.name, n: counts.get(p.id) ?? 0 })), { id: 'none' as const, label: say('미분류'), n: counts.get('none') ?? 0 }].map((c) => (
              <button key={c.id} type="button" onClick={() => { play('tap'); setWho(c.id); }} className={`ms-press inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-black ring-1 ${who === c.id ? 'bg-white text-[#1d160f] ring-white' : 'bg-white/[.06] text-white/75 ring-white/10'}`}>
                {c.id !== 'all' && c.id !== 'none' && <span className="overflow-hidden rounded-full"><Portrait id={c.id} size={18} /></span>}{c.label}<span className="opacity-60">{c.n}</span>
              </button>
            ))}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 px-3 pb-2">
            <span className="inline-flex overflow-hidden rounded-lg ring-1 ring-white/10">{([['got', say('얻은 순')], ['time', say('시간순')], ['act', say('막별')]] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setView(id)} className={`px-2.5 py-1 text-[11.5px] font-black ${view === id ? 'bg-white/15 text-white' : 'text-white/55'}`}>{label}</button>))}</span>
            {sayAll(KINDS).map((k) => <button key={k.id} type="button" onClick={() => setKinds((p) => (p.includes(k.id) ? p.filter((x) => x !== k.id) : [...p, k.id]))}
              className={`rounded-lg px-2 py-1 text-[11.5px] font-black ring-1 ${kinds.includes(k.id) ? 'bg-[#d4b06a]/25 text-[#ffe29a] ring-[#d4b06a]/50' : 'text-white/55 ring-white/10'}`}>{k.label}</button>)}
            <button type="button" onClick={() => setStarOnly((v) => !v)} aria-pressed={starOnly} className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[11.5px] font-black ring-1 ${starOnly ? 'bg-[#ffd56a]/20 text-[#ffd56a] ring-[#ffd56a]/50' : 'text-white/55 ring-white/10'}`}><Star size={11} className={starOnly ? 'fill-current' : ''} />{say('핵심')}</button>
          </div>
          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-1.5">
            {!shown.length && <p className="mt-8 text-center text-[13px] font-bold text-white/45">{top.length ? say('여기에 맞는 카드가 없어요.') : say('아직 모은 증거가 없어요.')}</p>}
            {groups.map((g) => <section key={g.label ?? 'all'}>
              {g.label && <p className="mb-1.5 mt-2 text-[11px] font-black tracking-[0.2em] text-white/45">{g.label}</p>}
              <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">{g.list.flatMap((x, i) => {
                const more = stacks.get(x.clue.id) ?? [];
                const open = opened.includes(x.clue.id);
                return [x, ...(open ? more : [])].map((y, k) => {
                  const isNew = k ? recent.includes(y.clue.id) : isRecent(y.clue.id);
                  return <div key={y.clue.id} data-recent={isNew || undefined} className={`relative flex flex-col gap-1 ${k ? 'rounded-2xl border-l-4 border-[#d4b06a] pl-1' : ''} ${isNew ? 'ms-hot-glow rounded-2xl' : ''}`}>
                    {isNew && <span className="absolute -top-1.5 left-2 z-10 rounded-full bg-[#ff5a4e] px-1.5 py-px text-[9.5px] font-black leading-[15px] tracking-[0.08em] text-white shadow-[0_2px_8px_rgba(255,90,78,.5)]">NEW</span>}
                    <ClueTile clue={y.clue} no={y.no} fresh={fresh.includes(y.clue.id)} onOpen={() => onOpen(y.clue)} />
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => onStar(y.clue.id)} aria-label={say('핵심 표시')} aria-pressed={stars.includes(y.clue.id)} className={`grid h-7 w-7 place-items-center rounded-lg ${stars.includes(y.clue.id) ? 'bg-[#ffd56a] text-[#1d160f]' : 'bg-white/[.06] text-white/60'}`}><Star size={13} className={stars.includes(y.clue.id) ? 'fill-current' : ''} /></button>
                      {!k && more.length > 0 && <button type="button" onClick={() => setOpened((p) => (open ? p.filter((id) => id !== x.clue.id) : [...p, x.clue.id]))} className="ml-auto h-7 rounded-lg bg-[#d4b06a] px-2 text-[10.5px] font-black text-[#1d160f]">{x.clue.stackLabel ?? say('재조사')} +{more.length}</button>}
                    </div>
                  </div>;
                }).concat(adAfter(i, g.list.length, EVIDENCE_AD_EVERY.wideGrid) ? [<div key={`ad-${x.clue.id}`} className="ad-row col-span-full"><EvidenceAd /></div>] : []);
              })}</div>
            </section>)}
          </div>
          {/* the report, and where combining now lives */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 p-3 pb-[max(env(safe-area-inset-bottom),12px)]">
            <button type="button" onClick={() => { play('tap'); setTab('combo'); }} className="ms-press inline-flex min-w-0 items-center gap-1.5 truncate rounded-full bg-white/[.06] px-3 py-1.5 text-[12px] font-black text-[#ffe29a] ring-1 ring-[#d4b06a]/35"><Puzzle size={13} />{open ? say('봉인된 추리 {0}장 · 조합 탭에서', open) : say('조합 탭')}</button>
            <button type="button" onClick={onReport} aria-disabled={!reportOpen} className={`ms-press shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-black ${reportOpen ? 'bg-white text-[#1d160f]' : 'bg-white/10 text-white/45'}`}>{reportOpen ? say('신고하기') : say('신고 · 아직')}</button>
          </div>
        </>}

        {tab === 'combo' && <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-1">
          <CombineBench cards={caseCards.map((x) => x.clue)} fresh={fresh} pins={files} sealed={sealed} combinable={combinable} topics={topics} tried={tried} place="sheet"
            onCombine={async (a, b) => ({ status: await onCombine(a, b) })} onOpen={(id) => { const c = cards.find((x) => x.clue.id === id)?.clue; if (c) onOpen(c); }} />
        </div>}

        {tab === 'map' && <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          <p className="text-[12.5px] font-bold leading-6 text-white/60">{say('사건과 상관없는 곁가지 이야기는 여기에 모인다. 사람 사이의 선은 단서가 모일수록 이름이 바뀐다.')}</p>
          {map ? <div className="mt-3">{map}</div> : <>
          <div className="mt-3 grid grid-cols-5 gap-2">{people.map((p) => <div key={p.id} className="flex flex-col items-center gap-1"><span className="overflow-hidden rounded-full ring-2" style={{ boxShadow: `0 0 0 2px ${p.color}` }}><Portrait id={p.id} size={48} /></span><span className="text-[11px] font-black">{p.name}</span></div>)}</div>
          </>}
          <p className="mb-1.5 mt-4 text-[11px] font-black tracking-[0.2em] text-white/45">{sayX('곁가지 {0}', sides.length)}</p>
          {sides.length ? <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">{sides.map((x) => <ClueTile key={x.clue.id} clue={x.clue} no={x.no} fresh={fresh.includes(x.clue.id)} onOpen={() => onOpen(x.clue)} />)}</div>
            : <p className="text-[12.5px] font-bold text-white/40">{say('아직 찾은 곁가지가 없어요.')}</p>}
        </div>}

        {tab === 'note' && <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          {rules}
          <EvidenceAd />
          <p className="mb-1.5 mt-5 text-[11px] font-black tracking-[0.2em] text-white/45">{sayX('회장의 말 {0}/7', words.length)}</p>
          {words.length ? <div className="space-y-1.5">{words.map((w) => <button key={w.id} type="button" onClick={() => onOpen(w)} className="block w-full rounded-xl bg-[#f6eedd] px-3 py-2.5 text-left font-serif text-[13px] leading-6 text-[#33271d]">{w.summary}</button>)}</div>
            : <p className="text-[12.5px] font-bold text-white/40">{say('아직 모은 말이 없어요.')}</p>}
          {words.length >= 7 && <p className="mt-2 text-[12.5px] font-black text-[#ffe29a]">{say('일곱 마디가 모두 같은 단어를 가리키고 있다.')}</p>}
          <p className="mb-1.5 mt-5 text-[11px] font-black tracking-[0.2em] text-white/45">{say('타임라인')}</p>
          {timeline}
        </div>}
      </div>
    </div>
  );
}
