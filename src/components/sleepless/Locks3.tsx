"use client";

// The draft's puzzle screens (퍼즐 크라임 EP.3). Each one draws what an earlier lock's reveal sent (Reveal.ep3: the
// board, the sheet, the options) and sends the player's answer as one word; the server says right or wrong. No answer
// is known here.
//   BoardLock   the 시간선 보드: cards put into the gaps of a time line, or into 「설명 안 되는 것」
//   MatchLock   each item given one person
//   ChoiceLock  one option of a few
//   LookLock    a step with no code (it opens once what it needs is met)
import { useContext, useEffect, useState } from 'react';
import { ArrowRight, Check, CircleHelp, RotateCcw, X } from 'lucide-react';
import type { Board3, CharId, Choice3, LockSpec, Match3 } from '@/lib/missingStudy/types';
import type { LockFeedback } from '@/lib/missingStudy/useCrimeRun';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { CardArtContext } from '@/lib/missingStudy/cardArt';

/** A gap's letter in the code ('x' is the 「설명 안 되는 것」 box). */
const gapCode = (g: number | 'x') => (g === 'x' ? 'x' : String.fromCharCode(97 + g));

function usePlaced<T>(key: string, empty: T): [T, (f: (p: T) => T) => void] {
  const [v, setV] = useState<T>(() => { try { const raw = typeof window === 'undefined' ? null : localStorage.getItem(key); return raw ? JSON.parse(raw) as T : empty; } catch { return empty; } });
  const set = (f: (p: T) => T) => setV((p) => { const n = f(p); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* optional */ } return n; });
  return [v, set];
}

function Verdict({ fb, wrong }: { fb: LockFeedback; wrong: string }) {
  if (fb === 'wrong') return <p className="ms-shake mt-2 text-center text-[13px] font-black text-[#ff9a9a]">{wrong}</p>;
  if (fb === 'slow') return <p className="mt-2 text-center text-[12.5px] font-bold text-white/60">잠깐만요, 한 번에 하나씩 확인해요.</p>;
  if (fb === 'open') return <p className="ms-pop mt-2 text-center text-[13px] font-black text-[#8ff0c0]">맞았어요</p>;
  return null;
}

export function BoardLock({ spec, board, run, onSubmit }: { spec: LockSpec; board: Board3; run: string; onSubmit: (code: string) => Promise<LockFeedback> }) {
  const { CHAR } = useEpisode();
  const [placed, setPlaced] = usePlaced<Record<string, number | 'x'>>(`puzzlthink:sleepless:board:${run}:${spec.id}`, {});
  const coach = board.coach;
  // a first visit (nothing placed yet) starts with the walk-through card in hand and its gap glowing
  const fresh = Object.keys(placed).length === 0;
  const [pick, setPick] = useState<string | null>(fresh && coach ? coach.card : null);
  const [coached, setCoached] = useState(false);
  const [fb, setFb] = useState<LockFeedback>('idle');
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2200); return () => window.clearTimeout(t); } }, [fb]);
  useEffect(() => {
    if (!fresh || !coach) return;
    const t = window.setTimeout(() => document.getElementById(`board-gap-${coach.gap}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
    return () => window.clearTimeout(t);
  }, [fresh, coach]);
  const coaching = !!coach && fresh;
  const rank = (id: string) => { const i = board.order?.indexOf(id) ?? -1; return i < 0 ? 99 : i; };
  const tray = board.cards.filter((c) => placed[c.id] === undefined).sort((a, b) => rank(a.id) - rank(b.id));
  const clashes = (board.clash ?? []).filter((k) => placed[k.card] === k.gap);
  const put = (g: number | 'x') => {
    if (!pick) return;
    // a card landing on a machine record turns red (and someone speaks up, below)
    const clash = (board.clash ?? []).some((k) => k.card === pick && k.gap === g);
    setCoached(!!coach && fresh && pick === coach.card && g === coach.gap);
    setPlaced((p) => ({ ...p, [pick]: g })); setPick(null);
    if (clash) { play('wrong'); buzz([20, 40, 20]); } else { play('tap'); buzz(8); }
  };
  const back = (id: string) => { setPlaced((p) => { const n = { ...p }; delete n[id]; return n; }); play('tap'); };
  const ready = board.cards.every((c) => placed[c.id] !== undefined);
  const send = async () => {
    setFb('busy');
    const r = await onSubmit(board.cards.map((c) => gapCode(placed[c.id])).join('-'));
    setFb(r); if (r === 'wrong') { play('wrong'); buzz([30, 50, 30]); }
  };
  const cardChip = (id: string, inGap: boolean) => {
    const c = board.cards.find((x) => x.id === id)!;
    const red = inGap && clashes.some((k) => k.card === id);
    return <button key={id} type="button" onClick={() => (inGap ? back(id) : setPick(pick === id ? null : id))}
      className={`ms-press flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-bold leading-snug ${red ? 'bg-[#4a1418] text-[#ffd4d4] ring-2 ring-[#ff5a5a]' : pick === id ? 'bg-[#7fd8ff] text-[#0b1220] ring-2 ring-white' : 'bg-[#f4efe2] text-[#1d2433]'}`}>
      <span className="shrink-0 rounded-md bg-black/10 px-1.5 py-0.5 text-[11px] font-black">{c.src}</span>
      <span className="min-w-0 flex-1 break-keep">{c.who && <b className="mr-1">{CHAR[c.who]?.name}</b>}{c.text}</span>
      {inGap && <X size={14} className="mt-0.5 shrink-0 opacity-60" />}
    </button>;
  };
  const gap = (g: number) => {
    const here = board.cards.filter((c) => placed[c.id] === g);
    const red = clashes.some((k) => k.gap === g);
    const glow = coaching && coach?.gap === g;
    return <div key={`g${g}`} id={`board-gap-${g}`} onClick={() => put(g)} role="button" tabIndex={0}
      className={`ml-[52px] min-h-[30px] rounded-xl border border-dashed px-1.5 py-1 transition ${pick ? 'border-[#7fd8ff] bg-[#7fd8ff]/10' : 'border-white/12'} ${red ? 'border-[#ff5a5a] bg-[#ff5a5a]/10' : ''} ${glow ? 'ms-hot-glow scroll-mt-32 border-2 border-solid border-[#7fd8ff]' : ''}`}>
      {here.length ? <div className="space-y-1">{here.map((c) => cardChip(c.id, true))}</div> : pick ? <p className="py-1 text-center text-[11px] font-black text-[#7fd8ff]">여기에 놓기</p> : null}
    </div>;
  };
  return (
    <div className="text-white">
      <p className="rounded-xl bg-[#0b1a2a] px-3 py-2 text-[12px] font-black text-[#bfeaff] ring-1 ring-[#7fd8ff]/30">📄 {board.form}</p>
      <p className="mt-2 text-[11.5px] font-bold text-white/55">아래에서 카드를 고른 뒤, 들어갈 칸을 눌러요. 놓은 카드를 누르면 다시 빠져요.</p>
      <div className="mt-3 rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10">
        <p className="mb-2 flex items-center gap-1.5 text-[12px] font-black text-white/80"><Portrait id="serin" size={22} />{board.lane}</p>
        <div className="space-y-1.5">
          {gap(0)}
          {board.marks.map((m, i) => {
            const red = clashes.some((k) => k.with === i);
            return <div key={`m${i}`}>
              <div className={`flex items-start gap-2 rounded-xl px-2 py-1.5 ${red ? 'bg-[#ff5a5a]/15 ring-1 ring-[#ff5a5a]' : 'bg-white/5'}`}>
                <span className="w-[44px] shrink-0 font-mono text-[12px] font-black text-[#7fd8ff]">{m.t}</span>
                <span className="min-w-0 flex-1 break-keep text-[12.5px] font-bold text-white/85"><span className="mr-1 text-[11px] opacity-80">{m.src}</span>{m.text}</span>
              </div>
              <div className="mt-1.5">{gap(i + 1)}</div>
            </div>;
          })}
        </div>
      </div>
      {clashes.map((k) => <div key={k.card} className="ms-fade-up mt-3 flex items-start gap-2 rounded-2xl bg-[#101c30] p-2.5 ring-1 ring-[#58c8e8]/40">
        <Portrait id={k.who} size={34} /><p className="flex-1 break-keep text-[13px] font-bold leading-relaxed text-[#dff6ff]"><b className="mr-1 text-[#58c8e8]">✦ {CHAR[k.who]?.name}</b>{k.line}</p>
      </div>)}
      {/* the hand stays in view at the bottom while the board scrolls */}
      <div className="sticky bottom-[-18px] z-10 -mx-4 mt-3 border-t border-white/10 bg-[#0b1220]/95 px-4 pb-3 pt-2 backdrop-blur">
        {(coaching || coached) && coach && <div className="ms-fade-up mb-2 flex items-start gap-2 rounded-2xl bg-[#101c30] p-2.5 ring-1 ring-[#7fd8ff]/40">
          <Portrait id={coach.who} size={30} /><p className="flex-1 break-keep text-[12.5px] font-bold leading-snug text-[#dff6ff]"><b className="mr-1 text-[#7fd8ff]">{CHAR[coach.who]?.name}</b>{coaching ? coach.text : (coach.after ?? '좋아. 나머지도 그렇게.')}</p>
        </div>}
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 text-[12px] font-black text-white/70">놓을 카드 ({tray.length}){pick ? ' · 이제 칸을 눌러요' : ''}</p>
            <div className="max-h-[26dvh] space-y-1.5 overflow-y-auto">{tray.map((c) => cardChip(c.id, false))}</div>
          </div>
          <div onClick={() => put('x')} role="button" tabIndex={0} className={`w-[38%] shrink-0 self-stretch overflow-y-auto rounded-xl border-2 border-dashed p-2 max-h-[30dvh] ${pick ? 'border-[#ffd56a] bg-[#ffd56a]/10' : 'border-[#ffd56a]/35'}`}>
            <p className="mb-1 flex items-center gap-1 text-[11.5px] font-black leading-tight text-[#ffd56a]"><CircleHelp size={13} className="shrink-0" />설명 안 되는 것</p>
            <p className="mb-1.5 text-[10.5px] font-bold leading-snug text-[#ffd56a]/70">어디에도 안 맞으면 여기로 빼 둬요</p>
            <div className="space-y-1">{board.cards.filter((c) => placed[c.id] === 'x').map((c) => cardChip(c.id, true))}</div>
          </div>
        </div>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => { setPlaced(() => ({})); setPick(null); }} className="ms-press flex items-center justify-center gap-1 rounded-xl bg-white/10 px-3 py-3 text-[13px] font-black text-white/80"><RotateCcw size={14} />다시</button>
        <button type="button" disabled={!ready || fb === 'busy'} onClick={send} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-35"><Check size={16} />이대로 적기</button>
      </div>
      </div>
      <Verdict fb={fb} wrong="서윤: 음… 어딘가 앞뒤가 안 맞아. 기계 기록부터 다시 보자." />
    </div>
  );
}

export function MatchLock({ spec, match, run, onSubmit }: { spec: LockSpec; match: Match3; run: string; onSubmit: (code: string) => Promise<LockFeedback> }) {
  const { CHAR } = useEpisode();
  const [picks, setPicks] = usePlaced<Record<string, CharId>>(`puzzlthink:sleepless:match:${run}:${spec.id}`, {});
  const [open, setOpen] = useState<string | null>(null);
  const [fb, setFb] = useState<LockFeedback>('idle');
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2200); return () => window.clearTimeout(t); } }, [fb]);
  const ready = match.items.every((i) => picks[i.id]);
  const send = async () => {
    setFb('busy');
    const r = await onSubmit(match.items.map((i) => picks[i.id]).join('-'));
    setFb(r); if (r === 'wrong') { play('wrong'); buzz([30, 50, 30]); }
  };
  return (
    <div className="text-white">
      <p className="break-keep text-[13px] font-bold leading-relaxed text-white/75">{match.lead}</p>
      <div className="mt-3 space-y-2">{match.items.map((i) => <div key={i.id} className="rounded-2xl bg-[#0d1626] p-2.5 ring-1 ring-white/10">
        <button type="button" onClick={() => setOpen(open === i.id ? null : i.id)} className="ms-press flex w-full items-center gap-2 text-left">
          <span className="min-w-0 flex-1"><span className="block break-keep text-[14px] font-black">{i.label}</span>{i.sub && <span className="block text-[11.5px] font-bold text-white/50">{i.sub}</span>}</span>
          {picks[i.id] ? <span className="flex items-center gap-1 rounded-full bg-white/10 py-0.5 pl-0.5 pr-2 text-[12px] font-black"><Portrait id={picks[i.id]} size={24} />{CHAR[picks[i.id]]?.name}</span>
            : <span className="rounded-full bg-[#7fd8ff]/15 px-2.5 py-1 text-[11.5px] font-black text-[#7fd8ff]">누구?</span>}
        </button>
        {open === i.id && <div className="ms-fade-up mt-2 grid grid-cols-5 gap-1.5">{match.people.map((p) => <button key={p} type="button" onClick={() => { setPicks((x) => ({ ...x, [i.id]: p })); setOpen(null); play('tap'); }}
          className={`ms-press flex flex-col items-center rounded-xl p-1 ${picks[i.id] === p ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-white/5'}`}><Portrait id={p} size={36} /><span className="mt-0.5 text-[10.5px] font-black">{CHAR[p]?.name}</span></button>)}</div>}
      </div>)}</div>
      <button type="button" disabled={!ready || fb === 'busy'} onClick={send} className="ms-press mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-35"><Check size={16} />정리 끝</button>
      <Verdict fb={fb} wrong="모아: 음, 몇 개는 다른 분 일정 같아요." />
    </div>
  );
}

export function ChoiceLock({ choice, onSubmit }: { choice: Choice3; onSubmit: (code: string) => Promise<LockFeedback> }) {
  const [sel, setSel] = useState<string | null>(null);
  const [fb, setFb] = useState<LockFeedback>('idle');
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2200); return () => window.clearTimeout(t); } }, [fb]);
  const send = async () => {
    if (!sel) return;
    setFb('busy');
    const r = await onSubmit(sel);
    setFb(r); if (r === 'wrong') { play('wrong'); buzz([30, 50, 30]); }
  };
  return (
    <div className="text-white">
      <p className="break-keep text-[13px] font-bold leading-relaxed text-white/75">{choice.lead}</p>
      {choice.pics?.length ? <div className="mt-3 grid gap-2">{choice.pics.map((p) => <HeldPicture key={p.card} card={p.card} label={p.label} />)}</div> : null}
      <div className="mt-3 grid gap-2">{choice.options.map((o) => <button key={o.id} type="button" onClick={() => { setSel(o.id); play('tap'); }}
        className={`ms-press rounded-2xl px-3 py-3 text-left text-[14px] font-black ${sel === o.id ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-[#0d1626] ring-1 ring-white/10'}`}>{o.label}</button>)}</div>
      <button type="button" disabled={!sel || fb === 'busy'} onClick={send} className="ms-press mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-35"><Check size={16} />이거예요</button>
      <Verdict fb={fb} wrong="서윤: 그건 원래 그랬던 것 같은데." />
    </div>
  );
}

/** A held card's picture from the server (ms_art), with a caption; nothing when the card has none. */
function HeldPicture({ card, label }: { card: string; label: string }) {
  const load = useContext(CardArtContext);
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => { let alive = true; if (load) void load(card).then((u) => { if (alive) setSrc(u); }); return () => { alive = false; }; }, [load, card]);
  if (!load || src === null) return null;
  return (
    <figure className="overflow-hidden rounded-2xl bg-[#0d1626] ring-1 ring-white/10">
      {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the server */}
      {src ? <img src={src} alt="" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] w-full animate-pulse bg-white/5" />}
      <figcaption className="px-3 py-2 text-[12px] font-black text-white/70">{label}</figcaption>
    </figure>
  );
}

export function LookLock({ spec, onGo }: { spec: LockSpec; onGo: () => Promise<LockFeedback> }) {
  const [fb, setFb] = useState<LockFeedback>('idle');
  return (
    <div className="text-white">
      <p className="break-keep text-[14px] font-bold leading-relaxed text-white/80">{spec.prompt}</p>
      <button type="button" disabled={fb === 'busy' || fb === 'open'} onClick={async () => { setFb('busy'); setFb(await onGo()); }}
        className="ms-press mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-50">{fb === 'busy' ? '…' : <>진행하기<ArrowRight size={16} /></>}</button>
    </div>
  );
}
