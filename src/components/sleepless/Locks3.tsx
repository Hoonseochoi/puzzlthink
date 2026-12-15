"use client";

// The draft's puzzle screens (퍼즐 크라임 EP.3). Each one draws what an earlier lock's reveal sent (Reveal.ep3: the
// board, the sheet, the options) and sends the player's answer as one word; the server says right or wrong. No answer
// is known here.
//   BoardLock   the 시간선 보드: cards put into the gaps of a time line, or into 「설명 안 되는 것」
//   MatchLock   each item given one person
//   ChoiceLock  one option of a few
//   LookLock    a step with no code (it opens once what it needs is met)
//   FormLock    a sheet of questions, one option each (or a few)
//   SlideLock   one row of records slid against another (a clock running fast or slow)
//   PatternLock3 a phone's 3×3 pattern, with what the glass and the wallpaper show
import { useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleHelp, Info, RotateCcw, X } from 'lucide-react';
import type { Board3, CharId, Choice3, Form3, LockSpec, Match3, Pattern3, Slide3 } from '@/lib/missingStudy/types';
import type { LockFeedback, Tried } from '@/lib/missingStudy/useCrimeRun';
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
    // with a card in hand, a tap on a placed card puts the new one beside it (the gap below takes the tap)
    return <button key={id} type="button" onClick={() => { if (inGap && pick) return; if (inGap) back(id); else setPick(pick === id ? null : id); }}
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
        <p className="mb-2 flex items-center gap-1.5 text-[12px] font-black text-white/80"><Portrait id={board.laneWho ?? 'serin'} size={22} />{board.lane}</p>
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

export function ChoiceLock({ choice, onSubmit }: { choice: Choice3; onSubmit: (code: string) => Promise<Tried> }) {
  const [sel, setSel] = useState<string | null>(null);
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [said, setSaid] = useState<{ who: CharId; text: string } | null>(null);
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2200); return () => window.clearTimeout(t); } }, [fb]);
  const send = async () => {
    if (!sel) return;
    setFb('busy');
    const { fb: r, react } = await onSubmit(sel);
    setFb(r);
    // the server's word on the pick; an older server still sends the words with the sheet
    if (r === 'wrong') { play('wrong'); buzz([30, 50, 30]); setSaid(react ?? choice.reacts?.find((x) => x.option === sel) ?? null); }
  };
  return (
    <div className="text-white">
      <p className="break-keep text-[13px] font-bold leading-relaxed text-white/75">{choice.lead}</p>
      {choice.pics?.length ? <div className="mt-3 grid gap-2">{choice.pics.map((p) => <HeldPicture key={p.card} card={p.card} label={p.label} />)}</div> : null}
      <div className="mt-3 grid gap-2">{choice.options.map((o) => <button key={o.id} type="button" onClick={() => { setSel(o.id); setSaid(null); play('tap'); }}
        className={`ms-press rounded-2xl px-3 py-3 text-left text-[14px] font-black ${sel === o.id ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-[#0d1626] ring-1 ring-white/10'}`}>{o.label}</button>)}</div>
      <button type="button" disabled={!sel || fb === 'busy'} onClick={send} className="ms-press mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-35"><Check size={16} />이거예요</button>
      {said ? <Said {...said} /> : <Verdict fb={fb} wrong="서윤: 그건 원래 그랬던 것 같은데." />}
    </div>
  );
}

/** A held card's picture from the server (ms_art), with a caption; nothing when the card has none. */
export function HeldPicture({ card, label }: { card: string; label: string }) {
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

/** Someone's word under a sheet (a wrong answer's reaction). */
function Said({ who, text }: { who: CharId; text: string }) {
  const { CHAR } = useEpisode();
  return <div className="ms-fade-up mt-3 flex items-start gap-2 rounded-2xl bg-[#101c30] p-2.5 ring-1 ring-[#7fd8ff]/35">
    <Portrait id={who} size={32} /><p className="flex-1 break-keep text-[13px] font-bold leading-relaxed text-[#dff6ff]"><b className="mr-1 text-[#7fd8ff]">{who === 'moa' ? '✦ ' : ''}{CHAR[who]?.name}</b>{text}</p>
  </div>;
}

function Panel({ title, lines, pic, hot, glow }: { title: string; lines: string[]; pic?: string; hot?: number[]; glow?: boolean }) {
  return <div className={`rounded-2xl bg-[#0d1626] p-3 transition ${glow ? 'ms-hot-glow ring-2 ring-[#7fd8ff]' : 'ring-1 ring-white/10'}`}>
    {pic && <div className="mb-2"><HeldPicture card={pic} label={title} /></div>}
    {!pic && <p className="mb-1.5 text-[12px] font-black text-[#7fd8ff]">{title}</p>}
    <ul className="space-y-1">{lines.map((l, i) => <li key={i} className={`break-keep text-[12.5px] font-bold leading-snug ${hot?.includes(i) ? 'rounded-md bg-[#ffb84d]/20 px-1.5 text-[#ffcf85]' : 'text-white/85'}`}>{l}</li>)}</ul>
  </div>;
}

export function FormLock({ spec, form, run, onSubmit }: { spec: LockSpec; form: Form3; run: string; onSubmit: (code: string) => Promise<Tried> }) {
  const [sel, setSel] = usePlaced<Record<string, string[]>>(`puzzlthink:sleepless:form:${run}:${spec.id}`, {});
  const [more, setMore] = useState(false);
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [said, setSaid] = useState<{ who: CharId; text: string } | null>(null);
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2200); return () => window.clearTimeout(t); } }, [fb]);
  const choose = (q: Form3['questions'][number], id: string) => {
    play('tap');
    const now = (form.reacts ?? []).find((x) => x.now && x.q === q.id && x.option === id);
    setSaid(now ? { who: now.who, text: now.text } : null);
    setSel((p) => {
      const cur = p[q.id] ?? [];
      const n = q.pick ?? 1;
      if (n === 1) return { ...p, [q.id]: [id] };
      return { ...p, [q.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-n) };
    });
  };
  const ready = form.questions.every((q) => (sel[q.id]?.length ?? 0) === (q.pick ?? 1));
  const send = async () => {
    setFb('busy');
    const { fb: r, react } = await onSubmit(form.questions.map((q) => [...(sel[q.id] ?? [])].sort().join('+')).join('-'));
    setFb(r);
    if (r === 'wrong') {
      play('wrong'); buzz([30, 50, 30]);
      const k = react ?? (form.reacts ?? []).find((x) => !x.now && sel[x.q]?.includes(x.option));
      setSaid(k ? { who: k.who, text: k.text } : null);
    }
  };
  return (
    <div className="text-white">
      {form.form && <p className="mb-2 rounded-xl bg-[#0b1a2a] px-3 py-2 text-[12px] font-black text-[#bfeaff] ring-1 ring-[#7fd8ff]/30">📄 {form.form}</p>}
      <p className="break-keep text-[13px] font-bold leading-relaxed text-white/75">{form.lead}</p>
      {(form.info ?? []).length > 0 && <div className="mt-3 grid gap-2">{form.info!.map((p) => (more && form.more?.replaces === p.title
        ? <div key={p.title} className="ms-fade-up"><Panel title={form.more.title} lines={form.more.lines} glow /></div>
        : <Panel key={p.title} {...p} glow={(form.glows ?? []).some((g) => g.panel === p.title && sel[g.q]?.includes(g.option))} />))}</div>}
      {form.more && !(more && form.more.replaces) && <div className="mt-2">
        {more ? <div className="ms-fade-up"><Panel title={form.more.title} lines={form.more.lines} /></div>
          : <button type="button" onClick={() => { play('open'); setMore(true); }} className="ms-press flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[13px] font-black text-[#7fd8ff] ring-1 ring-[#7fd8ff]/30"><Info size={15} />{form.more.button}</button>}
      </div>}
      <div className="mt-3 space-y-2.5">{form.questions.map((q, i) => <div key={q.id} className="rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10">
        <p className="break-keep text-[13.5px] font-black leading-snug"><span className="mr-1.5 font-mono text-[#7fd8ff]">{i + 1}</span>{q.q}{(q.pick ?? 1) > 1 && <span className="ml-1.5 rounded-full bg-[#7fd8ff]/15 px-1.5 py-[1px] text-[10.5px] text-[#7fd8ff]">{q.pick}개</span>}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{q.options.map((o) => {
          const on = sel[q.id]?.includes(o.id);
          return <button key={o.id} type="button" onClick={() => choose(q, o.id)} className={`ms-press flex items-center gap-1.5 rounded-full py-1.5 text-[12.5px] font-black ${o.who ? 'pl-1 pr-3' : 'px-3'} ${on ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-white/[0.07] text-white/85 ring-1 ring-white/10'}`}>
            {o.who && <Portrait id={o.who} size={24} />}{o.label}
          </button>;
        })}</div>
      </div>)}</div>
      {said && <Said {...said} />}
      <button type="button" disabled={!ready || fb === 'busy'} onClick={send} className="ms-press mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-35"><Check size={16} />이대로 적기</button>
      <Verdict fb={fb} wrong={form.wrong ?? '서윤: 음… 하나쯤 다시 보자.'} />
    </div>
  );
}

/** Minutes in a slide's time ('HH:MM' + day, or 'MM-DD HH:MM'). */
const slideMin = (t: string, day = 0) => {
  const m = /^(\d\d)-(\d\d) (\d\d):(\d\d)$/.exec(t);
  if (m) return ((+m[1] * 31 + +m[2]) * 24 + +m[3]) * 60 + +m[4];
  const [h, mi] = t.split(':').map(Number);
  return (day * 24 + h) * 60 + mi;
};
const pad = (n: number) => String(n).padStart(2, '0');
const slideFmt = (t: string, day: number | undefined, shift: number) => {
  const v = slideMin(t, day) + shift;
  const hm = `${pad(Math.floor(v / 60) % 24)}:${pad(((v % 60) + 60) % 60)}`;
  const d = /^(\d\d)-\d\d /.exec(t);
  // a dated time keeps its month (a slide never crosses one) and shows the day the minutes landed on
  return d ? `${d[1]}-${pad(Math.floor(v / 1440) - +d[1] * 31)} ${hm}` : hm;
};

export function SlideLock({ spec, slide, run, onSubmit }: { spec: LockSpec; slide: Slide3; run: string; onSubmit: (code: string) => Promise<Tried> }) {
  const [shift, setShift] = usePlaced<number>(`puzzlthink:sleepless:slide:${run}:${spec.id}`, 0);
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [said, setSaid] = useState<{ who: CharId; text: string } | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2200); return () => window.clearTimeout(t); } }, [fb]);
  const rows = [
    ...slide.fixed.rows.map((r) => ({ ...r, moving: false, at: slideMin(r.t, r.day), shown: r.t })),
    ...slide.moving.rows.map((r) => ({ ...r, moving: true, at: slideMin(r.t, r.day) + shift, shown: slideFmt(r.t, r.day, shift) })),
  ].sort((a, b) => a.at - b.at || Number(a.moving) - Number(b.moving));
  const label = (v: number) => (Math.abs(v) >= 60 && v % 30 === 0 && slide.step >= 30 ? `${v > 0 ? '+' : '−'}${Math.abs(v) / 60}시간` : `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}분`);
  const move = (d: number) => { play('tap'); setSaid(null); setShift((v) => Math.max(slide.min, Math.min(slide.max, v + d))); };
  const send = async () => {
    setFb('busy');
    const { fb: r, react } = await onSubmit(shift < 0 ? `m${-shift}` : shift > 0 ? `p${shift}` : 'z0');
    setFb(r);
    if (r === 'wrong') { play('wrong'); buzz([30, 50, 30]); const k = react ?? (slide.reacts ?? []).find((x) => x.value === shift); setSaid(k ? { who: k.who, text: k.text } : null); }
  };
  return (
    <div className="text-white">
      {slide.form && <p className="mb-2 rounded-xl bg-[#0b1a2a] px-3 py-2 text-[12px] font-black text-[#bfeaff] ring-1 ring-[#7fd8ff]/30">📄 {slide.form}</p>}
      <p className="break-keep text-[13px] font-bold leading-relaxed text-white/75">{slide.lead}</p>
      <div className="mt-2 flex items-center gap-3 text-[11.5px] font-black">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#f4efe2]" />{slide.fixed.label}</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#ffb84d]" />{slide.moving.label} (움직임)</span>
      </div>
      <div className="mt-2 space-y-1 rounded-2xl bg-[#0d1626] p-2.5 ring-1 ring-white/10">{rows.map((r, i) => (
        <div key={`${r.moving ? 'm' : 'f'}${i}${r.t}`} onClick={r.zoom ? () => { play('open'); setZoom(zoom === `${r.moving}${r.t}` ? null : `${r.moving}${r.t}`); } : undefined} role={r.zoom ? 'button' : undefined} className={`${r.zoom ? 'cursor-pointer ' : ''}flex flex-wrap items-start gap-2 rounded-xl px-2 py-1.5 transition ${r.moving ? 'ml-6 bg-[#ffb84d]/12 ring-1 ring-[#ffb84d]/35' : 'mr-6 bg-white/[0.06]'}`}>
          <span className={`w-[78px] shrink-0 font-mono text-[12px] font-black ${r.moving ? 'text-[#ffcf85]' : 'text-[#7fd8ff]'}`}>{r.shown}</span>
          <span className="min-w-0 flex-1 break-keep text-[12.5px] font-bold leading-snug text-white/85"><span className="mr-1 text-[11px] opacity-80">{r.src}</span>{r.text}{r.moving && shift !== 0 && <span className="ml-1 font-mono text-[10.5px] text-white/40">(원래 {r.t})</span>}{r.zoom && <span className="ml-1 text-[10.5px] text-[#7fd8ff]">🔍</span>}</span>
          {r.zoom && zoom === `${r.moving}${r.t}` && <p className="ms-fade-up mt-1 w-full break-keep rounded-lg bg-black/30 px-2 py-1.5 text-[12px] font-bold leading-snug text-[#f4efe2]">{r.zoom}</p>}
        </div>))}
      </div>
      <div className="sticky bottom-[-18px] z-10 -mx-4 mt-3 border-t border-white/10 bg-[#0b1220]/95 px-4 pb-3 pt-2 backdrop-blur">
        <p className="text-center text-[12px] font-black text-white/70">{slide.moving.label} 줄 통째로 <b className="font-mono text-[15px] text-[#ffcf85]">{label(shift)}</b></p>
        <div className="mt-1.5 flex items-center gap-2">
          <button type="button" onClick={() => move(-slide.step)} disabled={shift <= slide.min} aria-label="앞으로" className="ms-press grid h-11 w-11 place-items-center rounded-xl bg-white/10 disabled:opacity-30"><ChevronLeft size={20} /></button>
          <input type="range" min={slide.min} max={slide.max} step={slide.step} value={shift} onChange={(e) => { setSaid(null); setShift(() => Number(e.target.value)); }} className="h-2 flex-1 accent-[#ffb84d]" aria-label="밀기" />
          <button type="button" onClick={() => move(slide.step)} disabled={shift >= slide.max} aria-label="뒤로" className="ms-press grid h-11 w-11 place-items-center rounded-xl bg-white/10 disabled:opacity-30"><ChevronRight size={20} /></button>
        </div>
        <button type="button" disabled={fb === 'busy'} onClick={send} className="ms-press mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-3 text-[14.5px] font-black text-[#0b1220] disabled:opacity-35"><Check size={16} />이 시계로 적기</button>
      </div>
      {said && <Said {...said} />}
      <Verdict fb={fb} wrong="서윤: 아직 같은 순간끼리 안 맞아." />
    </div>
  );
}

const DOT3 = (n: number) => ({ x: 20 + ((n - 1) % 3) * 40, y: 20 + Math.floor((n - 1) / 3) * 40 });

export function PatternLock3({ pattern, onSubmit }: { pattern: Pattern3; onSubmit: (code: string) => Promise<LockFeedback> }) {
  const [path, setPath] = useState<number[]>([]);
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [tilt, setTilt] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const box = useRef<SVGSVGElement>(null);
  const drawing = useRef(false);
  const add = (n: number) => setPath((p) => (p.includes(n) ? p : (buzz(6), [...p, n])));
  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 120, y = ((e.clientY - r.top) / r.height) * 120;
    return [1, 2, 3, 4, 5, 6, 7, 8, 9].find((k) => { const p = DOT3(k); return Math.hypot(p.x - x, p.y - y) < 15; }) ?? 0;
  };
  const finish = async () => {
    drawing.current = false;
    if (path.length < 4) { setPath([]); if (path.length > 1) { play('wrong'); setSaid('점을 넷 이상 한 번에 이어요'); } return; }
    setFb('busy');
    const r = await onSubmit(path.join(''));
    setFb(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') {
      play('wrong'); buzz([60, 40, 60]);
      const smudged = (pattern.smudge ?? []).map((s) => s.dot).sort().join('');
      setSaid(pattern.close && smudged && [...path].sort().join('') === smudged ? pattern.close : null);
    }
    window.setTimeout(() => { setFb('idle'); setPath([]); }, 900);
  };
  const pts = path.map(DOT3);
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-[radial-gradient(ellipse_at_top,#1b2b4a,#070b14_70%)] p-4 ring-1 ring-white/10">
      <p className="text-[12px] font-black tracking-[0.18em] text-white/55">{pattern.owner}</p>
      <p className="font-mono text-[40px] font-black leading-none text-white/90">{pattern.time}</p>
      <svg ref={box} viewBox="0 0 120 120" className={`mt-2 w-[250px] touch-none select-none ${fb === 'wrong' ? 'ms-shake' : ''}`}
        onPointerDown={(e) => { if (fb !== 'idle') return; drawing.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); setPath([]); setSaid(null); const n = at(e); if (n) add(n); }}
        onPointerMove={(e) => { if (drawing.current) { const n = at(e); if (n) add(n); } }}
        onPointerUp={() => { if (drawing.current) void finish(); }}>
        {/* the wallpaper's small lights beside some dots; tilted to the light, the glass shows where a finger kept pressing */}
        {(pattern.glints ?? []).map((n) => { const p = DOT3(n); return <g key={`s${n}`} opacity=".9"><circle cx={p.x + 6} cy={p.y - 6} r="1.6" fill="#fff6d0" /><circle cx={p.x + 6} cy={p.y - 6} r="3.6" fill="#fff6d0" opacity=".18" /></g>; })}
        {tilt && (pattern.smudge ?? []).map((s) => { const p = DOT3(s.dot); return <circle key={`m${s.dot}`} cx={p.x} cy={p.y} r={3.5 + s.size * 1.5} fill="#f3d9a8" opacity={0.18 + s.size * 0.08} />; })}
        {pts.length > 1 && <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={fb === 'wrong' ? '#ff7a7a' : fb === 'open' ? '#8ff0c0' : '#ffffff'} strokeOpacity=".85" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => { const p = DOT3(k); const on = path.includes(k);
          return <g key={k}><circle cx={p.x} cy={p.y} r="13" fill="transparent" /><circle cx={p.x} cy={p.y} r={on ? 6 : 4.5} fill={on ? '#fff' : 'rgba(255,255,255,.55)'} /></g>; })}
      </svg>
      {pattern.smudge && <button type="button" onClick={() => { play('tap'); setTilt((v) => !v); }} className="ms-press rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15">{tilt ? '바로 보기' : '빛에 기울여 보기'}</button>}
      {said && <p className="ms-fade-up text-center text-[13px] font-black text-[#ffe29a]">✦ {said}</p>}
      {fb === 'wrong' && !said && <p className="ms-shake text-center text-[13px] font-black text-[#ff9a9a]">패턴이 맞지 않아요</p>}
    </div>
  );
}
