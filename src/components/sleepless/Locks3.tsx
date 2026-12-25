"use client";

// The case's puzzle screens (퍼즐 크라임 EP.3). Each one draws what an earlier step's reveal sent (Reveal.ep3) and
// sends the player's answer as one word; the server says right or wrong. No answer is known here.
//   MatchLock     each item given one person
//   HeldPicture   a card the player holds, drawn large
//   LookLock      a step with no code (it opens once what it needs is met)
import { useContext, useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { CharId, LockSpec, Match3 } from '@/lib/missingStudy/types';
import type { LockFeedback } from '@/lib/missingStudy/useCrimeRun';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { CardArtContext } from '@/lib/missingStudy/cardArt';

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