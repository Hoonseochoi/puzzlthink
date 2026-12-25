"use client";

// The 사건 노트's 타임라인 tab: every moment the held cards mention (Clue.timeline), in time order and by day, so the
// evidence reads as a story. Moments at the same minute stack in one bracket, which is where two cards disagree.
// A person filter shows one person's day at a time (their movements and alibi). The tab only lays out what the
// player holds: the episode's data decides what a card says, nothing here knows the answer.
// A deduction's conclusion is covered here (the two cards it came from stay visible) until the player pays a hint
// to uncover it, so reading the timeline stays the player's own reasoning.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Clock, Link2, Lock, Moon, Search, Users } from 'lucide-react';
import type { CharId, Clue, TimelineEvent } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from './Cast';
import { kindOf } from './ClueCard';
import { say, sayAll, sayX } from '@/lib/missingStudy/say';

/** Which conclusions are uncovered (ms_peek), and paying to uncover one. buy answers an error line, or null. */
export type Peek = {
  ids: string[];
  /** The case is over: nothing is covered any more. */
  all: boolean;
  tokens: number;
  /** Signed in with a member run: can pay 피스 when out of 돋보기. */
  member: boolean;
  pieces: number | null;
  buy: (clue: string, pay: 'token' | 'piece') => Promise<string | null>;
};
type Ctx = { peek?: Peek; byId: Map<string, { clue: Clue; no: number }>; onOpen: (id: string) => void };
const TimelineCtx = createContext<Ctx>({ byId: new Map(), onOpen: () => {} });

type Moment = TimelineEvent & {
  key: string;
  clue: Clue;
  /** The card's number in the notebook (its order of finding). */
  no: number;
  /** Position inside the card's own list, to keep a card's moments in the order it gives them. */
  idx: number;
  /** 'YYYY-MM-DD', or '' when the date cannot be read. */
  day: string;
  /** Minutes after midnight, or null for a day-only moment. */
  min: number | null;
};
type Slot = { min: number | null; items: Moment[] };
type Day = { day: string; slots: Slot[]; count: number; fresh: boolean };

const AT = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** A long quiet stretch inside a day gets a "N시간 뒤" marker, so the gaps in someone's night stand out. */
const GAP_MIN = 120;

function parse(at: string): { day: string; min: number | null } {
  const m = AT.exec(at.trim());
  if (!m) return { day: '', min: null };
  const [, y, mo, d, h, mi] = m;
  return { day: `${y}-${mo}-${d}`, min: h === undefined ? null : Number(h) * 60 + Number(mi) };
}
const dayLabel = (day: string) => {
  if (!day) return { short: say('날짜 미상'), long: say('날짜 미상') };
  const [y, m, d] = day.split('-').map(Number);
  const w = sayAll(WEEK)[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { short: `${m}/${d} ${w}`, long: say('{0}월 {1}일 {2}요일', m, d, w) };
};
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const partOf = (min: number) => {
  const h = Math.floor(min / 60);
  return h < 6 ? say('새벽') : h < 12 ? say('오전') : h < 18 ? say('오후') : h < 21 ? say('저녁') : say('밤');
};
const isNight = (min: number) => min < 6 * 60 || min >= 21 * 60;
const gapLabel = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return say('{0}{1}{2} 뒤', h ? say('{0}시간', h) : '', h && m ? ' ' : '', m ? say('{0}분', m) : '');
};
const dayId = (day: string) => `ms-tl-${day || 'unknown'}`;

export function Timeline({ clues, fresh, onOpen, peek }: { clues: Clue[]; fresh: string[]; onOpen: (id: string) => void; peek?: Peek }) {
  const { CHAR, characters } = useEpisode();
  const [who, setWho] = useState<CharId | null>(null);
  const ctx = useMemo<Ctx>(() => ({ peek, onOpen, byId: new Map(clues.map((clue, i) => [clue.id, { clue, no: i + 1 }])) }), [peek, onOpen, clues]);

  // every moment of every held card, in time order (day-only first in its day; at the same minute, evidence before
  // the deductions drawn from it, then by notebook order)
  const all = useMemo(() => {
    const out: Moment[] = [];
    clues.forEach((clue, i) => clue.timeline?.forEach((e, idx) => {
      if (!e?.at || !e.text) return;
      out.push({ ...e, ...parse(e.at), key: `${clue.id}#${idx}`, clue, no: i + 1, idx });
    }));
    const rank = (m: Moment) => [m.day ? 0 : 1, m.day, m.min ?? -1, m.clue.kind === 'deduction' ? 1 : 0, m.no, m.idx] as const;
    return out.sort((a, b) => {
      const ra = rank(a), rb = rank(b);
      for (let k = 0; k < ra.length; k++) if (ra[k] !== rb[k]) return ra[k] < rb[k] ? -1 : 1;
      return 0;
    });
  }, [clues]);

  const counts = useMemo(() => {
    const c = new Map<CharId, number>();
    for (const m of all) for (const id of new Set(m.who ?? [])) c.set(id, (c.get(id) ?? 0) + 1);
    return c;
  }, [all]);

  const days = useMemo(() => {
    const out: Day[] = [];
    // one person's moments, plus the moments about no one in particular (a weather alert) at the same minute as one
    // of theirs, so what they said still sits next to what can check it
    const at = (m: Moment) => `${m.day} ${m.min}`;
    const theirs = who ? new Set(all.filter((x) => x.who?.includes(who) && x.min !== null).map(at)) : null;
    for (const m of who ? all.filter((x) => x.who?.includes(who) || (!x.who?.length && theirs!.has(at(x)))) : all) {
      let d = out[out.length - 1];
      if (!d || d.day !== m.day) out.push(d = { day: m.day, slots: [], count: 0, fresh: false });
      const s = d.slots[d.slots.length - 1];
      if (s && s.min === m.min) s.items.push(m); else d.slots.push({ min: m.min, items: [m] });
      d.count++;
      if (fresh.includes(m.clue.id)) d.fresh = true;
    }
    return out;
  }, [all, who, fresh]);

  if (!all.length) return <Empty />;

  const person = who ? CHAR[who] : null;
  const cards = new Set(all.map((m) => m.clue.id)).size;
  const jump = (day: string) => { play('tap'); document.getElementById(dayId(day))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  return (
    <TimelineCtx.Provider value={ctx}>
      {/* the filter stays in reach while the days scroll under it */}
      {/* -top-3: a sticky box stops inside the scroll area's padding, so pull it up over the pt-3 */}
      <div className="sticky -top-3 z-10 -mx-3 -mt-3 bg-[#1a1410]/95 px-3 pb-2 pt-3 shadow-[0_8px_14px_-10px_rgba(0,0,0,.8)] backdrop-blur">
        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={say('사람별로 보기')}>
          <Chip on={!who} onClick={() => { setWho(null); play('tap'); }} count={all.length}>
            <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white/15"><Users size={13} /></span>{say('전체')}</Chip>
          {characters.map((c) => <Chip key={c.id} on={who === c.id} dim={!counts.get(c.id)} count={counts.get(c.id) ?? 0}
            onClick={() => { setWho(who === c.id ? null : c.id); play('tap'); }}>
            <span className="overflow-hidden rounded-full" style={{ background: `${c.color}55` }}><Portrait id={c.id} size={22} /></span>{c.name}
          </Chip>)}
        </div>
        {days.length > 1 && <div className="-mx-3 flex gap-1 overflow-x-auto px-3 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={say('날짜로 이동')}>
          {days.map((d) => <button key={d.day} type="button" onClick={() => jump(d.day)}
            className="ms-press relative shrink-0 rounded-md bg-[#d9c08c]/90 px-2 py-1 font-mono text-[11px] font-black text-[#3a2a14] shadow-[0_2px_0_rgba(0,0,0,.35)]">
            {dayLabel(d.day).short}<span className="ml-1 font-sans text-[10px] text-[#3a2a14]/55">{d.count}</span>
            {d.fresh && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#d0473f] ring-2 ring-[#1a1410]" />}
          </button>)}
        </div>}
      </div>

      {person ? (
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-white/6 p-2.5 ring-1 ring-white/10">
          <span className="overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, ${person.color}66, #2a2520)` }}><Portrait id={person.id} size={48} /></span>
          <span className="min-w-0 flex-1">
            <b className="block text-[15px] leading-tight">{person.name}<span className="ml-1.5 text-[11.5px] font-bold text-[#f3e7d0]/55">{person.role}</span></b>
            <span className="mt-0.5 block text-[11.5px] font-bold leading-snug text-[#f3e7d0]/60">{days.reduce((n, d) => n + d.count, 0) ? say('이 사람이 나오는 순간만 시간 순서로 모았어요.') : say('아직 이 사람이 나오는 기록이 없어요. 단서를 더 모아 보세요.')}</span>
          </span>
        </div>
      ) : (
        <p className="mt-2 px-1 text-[11.5px] font-bold leading-relaxed text-[#f3e7d0]/55">{sayX('단서 {0}장에서 찾은 순간 {1}개. 같은 시각의 기록은 한데 묶였어요. 사람을 고르면 그 사람의 움직임만 볼 수 있어요.', cards, all.length)}</p>
      )}

      <div className="mt-3 space-y-5">
        {days.map((d) => <DayPage key={d.day} d={d} fresh={fresh} who={who} onOpen={onOpen} />)}
      </div>
    </TimelineCtx.Provider>
  );
}

function Chip({ on, dim, count, onClick, children }: { on: boolean; dim?: boolean; count: number; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`ms-press flex h-9 shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12.5px] font-black transition ${on ? 'bg-[#e0a43a] text-[#2b2118]' : `bg-white/8 text-[#f3e7d0] ring-1 ring-white/12 ${dim ? 'opacity-45' : ''}`}`}>
      {children}
      <span className={`min-w-[18px] rounded-full px-1 text-center text-[10.5px] ${on ? 'bg-[#2b2118]/15' : 'bg-white/10 text-[#f3e7d0]/70'}`}>{count}</span>
    </button>
  );
}

function DayPage({ d, fresh, who, onOpen }: { d: Day; fresh: string[]; who: CharId | null; onOpen: (id: string) => void }) {
  const label = dayLabel(d.day);
  return (
    <section id={dayId(d.day)} className="scroll-mt-[96px]" aria-label={label.long}>
      {/* a case-file tab on top of the day's page */}
      <div className="flex items-end justify-between px-1">
        <span className="rounded-t-lg bg-[#d9c08c] px-3 pb-1 pt-1.5 text-[13px] font-black text-[#3a2a14]">{label.long}</span>
        <span className="pb-1 text-[11px] font-bold text-[#f3e7d0]/45">{sayX('기록 {0}', d.count)}</span>
      </div>
      <div className="rounded-[16px] rounded-tl-none bg-[#fbf6ec] px-2 py-2 text-[#2b2118] shadow-[0_10px_24px_rgba(0,0,0,.35)] ring-1 ring-[#d8c8a8]">
        {d.slots.map((s, i) => {
          // a day-only slot always comes first, so the slot before a timed one is the previous time (if any)
          const before = i > 0 ? d.slots[i - 1].min : null;
          const gap = before !== null && s.min !== null ? s.min - before : 0;
          return <div key={s.min ?? 'day'}>
            {gap >= GAP_MIN && <Gap text={gapLabel(gap)} />}
            <SlotRow s={s} first={i === 0} last={i === d.slots.length - 1} fresh={fresh} who={who} onOpen={onOpen} />
          </div>;
        })}
      </div>
    </section>
  );
}

const GRID = 'grid grid-cols-[46px_16px_minmax(0,1fr)] gap-x-1.5';

function Gap({ text }: { text: string }) {
  return (
    <div className={GRID} aria-hidden>
      <span />
      <span className="relative flex justify-center"><span className="h-full w-0 border-l-2 border-dotted border-[#2b2118]/25" /></span>
      <span className="py-1 text-[10.5px] font-bold text-[#2b2118]/40">⋯ {text}</span>
    </div>
  );
}

function SlotRow({ s, first, last, fresh, who, onOpen }: { s: Slot; first: boolean; last: boolean; fresh: string[]; who: CharId | null; onOpen: (id: string) => void }) {
  const night = s.min !== null && isNight(s.min);
  // two or more cards about the same minute: bracket them, that is where accounts get compared
  const clash = new Set(s.items.map((m) => m.clue.id)).size > 1 && s.min !== null;
  return (
    <div className={GRID}>
      <div className="pt-2 text-right">
        {s.min === null
          ? <p className="text-[11px] font-black leading-tight text-[#7a6a54]">{say('하루 중')}</p>
          : <>
            <p className="font-mono text-[13.5px] font-black leading-tight tracking-tight">{hhmm(s.min)}</p>
            <p className={`mt-0.5 inline-flex items-center gap-0.5 text-[9.5px] font-bold ${night ? 'text-[#4a5a8a]' : 'text-[#2b2118]/45'}`}>{night && <Moon size={9} strokeWidth={3} />}{partOf(s.min)}</p>
          </>}
      </div>
      {/* the rail: one line through the day, a dot per time */}
      <div className="relative flex justify-center">
        <span className={`absolute w-[2px] bg-[#2b2118]/15 ${first ? 'top-3' : 'top-0'} ${last ? 'h-3' : 'bottom-0'}`} />
        <span className={`relative mt-[11px] h-3 w-3 rounded-full ring-2 ring-[#fbf6ec] ${s.min === null ? 'border-2 border-[#9a8f7c] bg-[#fbf6ec]' : clash ? 'bg-[#b8292c]' : night ? 'bg-[#4a5a8a]' : 'bg-[#c9884a]'}`} />
      </div>
      <div className="min-w-0 py-1">
        {clash
          ? <div className="rounded-[14px] border-2 border-dashed border-[#b8292c]/45 bg-[#b8292c]/[.04] p-1.5">
            <p className="mb-1 flex items-center gap-1 px-1 text-[10.5px] font-black text-[#b8292c]"><Clock size={11} strokeWidth={3} />{sayX('같은 시각 · {0}건', s.items.length)}</p>
            <div className="space-y-1.5">{s.items.map((m) => <Entry key={m.key} m={m} fresh={fresh.includes(m.clue.id)} who={who} onOpen={onOpen} />)}</div>
          </div>
          : <div className="space-y-1.5">{s.items.map((m) => <Entry key={m.key} m={m} fresh={fresh.includes(m.clue.id)} who={who} onOpen={onOpen} />)}</div>}
      </div>
    </div>
  );
}

function Entry({ m, fresh, who, onOpen }: { m: Moment; fresh: boolean; who: CharId | null; onOpen: (id: string) => void }) {
  const { peek } = useContext(TimelineCtx);
  const { CHAR } = useEpisode();
  const ded = m.clue.kind === 'deduction';
  if (ded && peek && !peek.all && !peek.ids.includes(m.clue.id)) return <Covered m={m} fresh={fresh} peek={peek} />;
  // the filtered person is already in the header; show the others who share the moment
  const faces = (m.who ?? []).filter((id) => id !== who && CHAR[id]);
  return (
    <div className={`relative rounded-xl px-2.5 py-2 ${ded ? 'border-l-[4px] border-[#b8292c] bg-[#fff1ec] shadow-[0_2px_6px_rgba(184,41,44,.15)] ring-1 ring-[#b8292c]/25' : 'bg-white shadow-[0_1px_3px_rgba(0,0,0,.08)] ring-1 ring-black/5'}`}>
      {ded && <p className="mb-0.5 flex items-center gap-1 text-[10px] font-black tracking-[0.12em] text-[#b8292c]"><Link2 size={11} strokeWidth={3} />{say('추리 · 결론')}</p>}
      <p className={`pr-3 text-[13.5px] leading-snug ${ded ? 'font-black' : 'font-bold'}`}>{m.text}</p>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <Source clue={m.clue} no={m.no} onOpen={onOpen} />
        {faces.length > 0 && <span className="flex shrink-0 -space-x-1.5">{faces.slice(0, 4).map((id) => <span key={id} className="overflow-hidden rounded-full ring-2 ring-white" style={{ background: `${CHAR[id].color}55` }}><Portrait id={id} size={22} title={CHAR[id].name} /></span>)}</span>}
      </div>
      {fresh && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#d0473f] ring-2 ring-white" aria-label={say('새 단서')} />}
    </div>
  );
}

/** The chip naming a card; tapping it opens the card. */
function Source({ clue, no, onOpen }: { clue: Clue; no: number; onOpen: (id: string) => void }) {
  const k = kindOf(clue.kind);
  return (
    <button type="button" onClick={() => onOpen(clue.id)} aria-label={say('{0} 단서 열기', clue.title)}
      className="ms-press inline-flex min-h-[28px] min-w-0 max-w-full items-center gap-1 rounded-full py-1 pl-1.5 pr-2 text-[10.5px] font-black text-[#2b2118]/80 ring-1"
      style={{ background: `${k.tint}1c`, ['--tw-ring-color' as string]: `${k.tint}66` }}>
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-white" style={{ background: k.tint }}><k.icon size={10} strokeWidth={2.6} /></span>
      <span className="shrink-0 font-mono text-[9.5px] text-[#2b2118]/50">No.{String(clue.num ?? no).padStart(2, '0')}</span>
      <span className="truncate">{clue.title}</span>
    </button>
  );
}

/** A deduction whose conclusion is still covered: redaction bars, the two cards it came from, and a hint to uncover. */
function Covered({ m, fresh, peek }: { m: Moment; fresh: boolean; peek: Peek }) {
  const { byId, onOpen } = useContext(TimelineCtx);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pay: 'token' | 'piece' = peek.tokens >= 1 ? 'token' : 'piece';
  const can = pay === 'token' || peek.member;
  // bars about as long as the hidden line (≈22 characters a line), never the words themselves
  const n = Math.min(3, Math.ceil(m.text.length / 22));
  const lines = Array.from({ length: n }, (_, i) => (i < n - 1 ? 100 : Math.max(35, ((m.text.length % 22 || 22) / 22) * 100)));
  const from = (m.clue.from ?? []).map((id) => byId.get(id)).filter((x): x is { clue: Clue; no: number } => !!x);
  const go = async () => {
    if (busy) return;
    setBusy(true); setErr(null);
    const e = await peek.buy(m.clue.id, pay);
    setBusy(false);
    if (e) setErr(e); else setAsk(false);
  };
  return (
    <div className="relative rounded-xl border-l-[4px] border-[#b8292c] bg-[repeating-linear-gradient(135deg,#fff3ee_0_9px,#fbe8e1_9px_18px)] px-2.5 py-2 ring-1 ring-[#b8292c]/25">
      <p className="flex items-center gap-1 text-[10px] font-black tracking-[0.12em] text-[#b8292c]"><Lock size={11} strokeWidth={3} />{say('추리 · 결론은 가려 뒀어요')}</p>
      <div className="mt-1.5 space-y-1.5" role="img" aria-label={say('가려진 결론')}>
        {lines.map((w, i) => <span key={i} className="block h-[13px] rounded-[3px] bg-[#2b2118]/80" style={{ width: `${w}%` }} />)}
      </div>
      {from.length > 0 && <>
        <p className="mt-2.5 text-[11px] font-bold leading-snug text-[#2b2118]/60">{say('이 두 단서를 이 시각에 놓고 직접 추리해 보세요.')}</p>
        <div className="mt-1 space-y-1">
          {from.map((f, i) => <div key={f.clue.id} className="flex min-w-0 items-center gap-1"><span className="w-3 shrink-0 text-center text-[12px] font-black text-[#b8292c]">{i > 0 ? '+' : ''}</span><Source clue={f.clue} no={f.no} onOpen={onOpen} /></div>)}
        </div>
      </>}
      {!ask ? (
        <button type="button" disabled={!can} onClick={() => { setAsk(true); setErr(null); play('tap'); }}
          className="ms-press mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2b2118] py-2.5 text-[12.5px] font-black text-[#ffd98a] disabled:opacity-40">
          <Search size={13} strokeWidth={3} />{sayX('결론 보기 · {0}', pay === 'token' ? say('돋보기 1개') : say('피스 1개'))}
        </button>
      ) : (
        <div className="ms-fade-up mt-2.5 rounded-lg bg-[#2b2118] p-2.5 text-center text-[#f3e7d0]">
          <p className="text-[12px] font-bold leading-snug">{pay === 'token'
            ? <>{say('돋보기 1개를 써서 결론을 볼까요?')}<span className="mt-0.5 block text-[10.5px] text-[#f3e7d0]/55">{sayX('남은 돋보기 {0}개 · 남은 돋보기는 하나에 50점', peek.tokens)}</span></>
            : <>{sayX('돋보기가 없어요. 피스 1개로 볼까요?{0}', peek.pieces !== null && <span className="mt-0.5 block text-[10.5px] text-[#f3e7d0]/55">{sayX('보유 피스 {0}개', peek.pieces)}</span>)}</>}</p>
          <div className="mt-2 flex gap-1.5">
            <button type="button" onClick={() => { setAsk(false); play('tap'); }} className="ms-press flex-1 rounded-md bg-white/10 py-2 text-[12px] font-black">{say('그만두기')}</button>
            <button type="button" disabled={busy} onClick={go} className="ms-press flex-1 rounded-md bg-[#e0a43a] py-2 text-[12px] font-black text-[#2b2118] disabled:opacity-50">{busy ? say('여는 중…') : say('결론 보기')}</button>
          </div>
        </div>
      )}
      {!can && <p className="mt-1.5 text-[10.5px] font-bold leading-snug text-[#2b2118]/55">{say('돋보기가 없어요. 잠금을 풀거나 숨은 단서를 찾으면 늘어나요. (로그인하면 피스로 볼 수 있어요)')}</p>}
      {err && <p className="mt-1.5 text-center text-[11.5px] font-black text-[#b8292c]">{err}</p>}
      {fresh && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#d0473f] ring-2 ring-white" aria-label={say('새 단서')} />}
    </div>
  );
}

function Empty() {
  return (
    <div className="mx-auto mt-6 max-w-[320px] rounded-[18px] bg-[#fbf6ec] px-5 pb-6 pt-5 text-center text-[#2b2118] shadow-[0_10px_24px_rgba(0,0,0,.35)] ring-1 ring-[#d8c8a8] [transform:rotate(-.6deg)]">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#d9c08c] text-[#3a2a14]"><Clock size={24} strokeWidth={2.6} /></span>
      <p className="mt-3 text-[15px] font-black leading-snug">{sayX('단서를 모으면 여기{0}시간 순서로 쌓여요', <br />)}</p>
      <p className="mt-2 text-[12px] font-bold leading-relaxed text-[#2b2118]/60">{say('단서에 적힌 시각이 날짜별로 정리돼요. 같은 시각의 기록은 나란히 놓이니, 서로 어긋나는 곳을 찾아보세요.')}</p>
      <div className="mx-auto mt-4 w-[200px] space-y-2 opacity-40" aria-hidden>
        {[70, 52, 84].map((w, i) => <div key={i} className="flex items-center gap-2"><span className="w-9 font-mono text-[10px] font-black">--:--</span><span className="h-2 w-2 rounded-full bg-[#c9884a]" /><span className="h-2 rounded-full bg-[#2b2118]/25" style={{ width: `${w}%` }} /></div>)}
      </div>
    </div>
  );
}
