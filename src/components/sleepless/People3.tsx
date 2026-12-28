"use client";

// EP.3: the 「인물」 tab (owner 12/15: evidence gathered person by person, crime-scene style). On top, the relation map:
// the people round a circle, a plain line for a tie everyone sees, 「?」 for a tie not known yet, a dashed gold line for
// one the two of them suspect, and a red line once it is known. Under it, one face per person; a face opens that person's file:
// their statements (said so far, the broken ones marked), the devices that are theirs, and every card about them,
// newest first. 「모든 증거」 opens every card in one list (the old 증거함). Who is in the case, the ties and what the
// cards say all come from the data (the episode's characters and the reveals), so a different cast or culprit only
// changes the data.
import { useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, FolderOpen, Lock, MessageSquareQuote, Smartphone } from 'lucide-react';
import type { CharId, Clue, Device3, StatementView, Tie3 } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { kindOf } from '../missingStudy/ClueCard';
import { Portrait } from '../missingStudy/Cast';
import EvidenceAd from '../missingStudy/EvidenceAd';

export function RelationMap3({ people, ties, outside = [] }: { people: CharId[]; ties: Tie3[]; outside?: { id: string; name: string }[] }) {
  const { CHAR } = useEpisode();
  const [pick, setPick] = useState<string | null>(null);
  const cast = people as string[];
  // off-stage people show once a tie reaches them, on an inner ring
  const inner = outside.filter((o) => ties.some((t) => t.a === o.id || t.b === o.id));
  const nameOf = (id: string) => CHAR[id as CharId]?.name ?? outside?.find((o) => o.id === id)?.name ?? id;
  const pos = (id: string) => {
    const i = cast.indexOf(id);
    if (i >= 0) { const a = (Math.PI * 2 * i) / Math.max(cast.length, 1) - Math.PI / 2; return { x: 50 + 38 * Math.cos(a), y: 50 + 38 * Math.sin(a) }; }
    const k = inner.findIndex((o) => o.id === id);
    const a = (Math.PI * 2 * k) / Math.max(inner.length, 1) - Math.PI / 2 + Math.PI / Math.max(cast.length, 1);
    return { x: 50 + 15 * Math.cos(a), y: 50 + 15 * Math.sin(a) };
  };
  const on = (id: string) => cast.includes(id) || inner.some((o) => o.id === id);
  const shown = ties.filter((t) => on(t.a) && on(t.b));
  const picked = shown.find((t) => t.id === pick) ?? null;
  const tieText = (t: Tie3) => (t.state === 'cleared' ? `${t.hidden ?? t.surface ?? ''} · 아니었어요` : t.state === 'known' ? t.hidden ?? t.surface ?? '' : t.state === 'suspect' ? `${t.surface ?? ''}${t.surface ? ' · ' : ''}설마…?` : t.state === 'unknown' ? `${t.surface ?? ''}${t.surface ? ' · ' : ''}?` : t.surface ?? '');
  return (
    <section data-relations className="rounded-2xl bg-[#0d1626] p-2 ring-1 ring-white/10">
      <p className="px-1 pb-1 text-[11.5px] font-black text-white/55">관계도</p>
      <div className="relative mx-auto aspect-square w-full max-w-[340px]">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          {shown.map((t) => {
            const p = pos(t.a); const q = pos(t.b);
            const known = t.state === 'known'; const sus = t.state === 'suspect'; const unk = t.state === 'unknown'; const off = t.state === 'cleared';
            return <g key={t.id} data-tie={t.id} data-tie-state={t.state} onClick={() => { play('tap'); setPick(t.id === pick ? null : t.id); }} className="cursor-pointer">
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="transparent" strokeWidth={6} />
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={known ? '#ff6b6b' : sus ? '#ffe29a' : unk ? 'rgba(255,255,255,.35)' : off ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.28)'}
                strokeWidth={known ? 1.1 : 0.7} strokeDasharray={sus ? '2 1.4' : unk ? '1 1.4' : off ? '0.6 1.8' : undefined} />
              {(unk || sus) && <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 + 1.4} textAnchor="middle" fontSize={4} fontWeight={900} fill={sus ? '#ffe29a' : 'rgba(255,255,255,.6)'}>?</text>}
            </g>;
          })}
        </svg>
        {people.map((id) => { const p = pos(id); return <span key={id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <Portrait id={id} size={40} /><span className="mt-0.5 rounded bg-black/60 px-1 text-[10px] font-black">{CHAR[id]?.name}</span></span>; })}
        {inner.map((o) => { const p = pos(o.id); return <span key={o.id} data-outside={o.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#1b2740] ring-1 ring-white/25" aria-label={o.name}>
            {/* someone off the cast has no portrait: a figure, never a bare letter — a letter reads as a missing picture */}
            <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px] fill-white/55"><circle cx="12" cy="8.2" r="3.9" /><path d="M4.2 21c0-4.3 3.5-6.9 7.8-6.9s7.8 2.6 7.8 6.9z" /></svg>
          </span>
          <span className="mt-0.5 rounded bg-black/60 px-1 text-[9.5px] font-black text-white/70">{o.name}</span></span>; })}
      </div>
      {picked ? <p data-tie-note className="mx-1 mb-1 break-keep rounded-xl bg-white/[0.06] px-3 py-2 text-[12.5px] font-bold leading-snug">
        <span className="font-black">{nameOf(picked.a)} · {nameOf(picked.b)}</span> — {tieText(picked)}
        {picked.note && picked.state !== 'suspect' && <span className="mt-0.5 block text-[12px] text-[#7fd8ff]">✦ {picked.note}</span>}</p>
        : <p className="px-1 pb-1 text-[11px] font-bold text-white/40">{shown.length ? '선을 누르면 무슨 사이인지 보여요. 「?」는 아직 모르는 사이예요.' : '관계는 증거가 나오면 이어져요.'}</p>}
    </section>
  );
}

/** How a card was won (redesign §3): 원본 solved on one's own, 사본 the answer hint was used, 일부 the puzzle was passed by. */
export type Grade3 = 'orig' | 'copy' | 'part';
export const GRADE3: Record<Grade3, { label: string; cls: string }> = {
  orig: { label: '원본', cls: 'bg-[#8ff0c0]/15 text-[#8ff0c0]' },
  copy: { label: '사본', cls: 'bg-white/10 text-white/60' },
  part: { label: '일부', cls: 'bg-[#ff8b8b]/12 text-[#ff8b8b]' },
};

export function People3({ people, ties, outside, cards, fresh, sheets, devices, solved, who, onWho, gradeOf, onAll, onTalk, onOpenCard, onDevice, onBrief }: {
  people: CharId[]; ties: Tie3[]; outside?: { id: string; name: string }[];
  /** Found cards, in the order they were found. */
  cards: Clue[]; fresh: Set<string>; sheets: StatementView[];
  /** Devices handed over so far, and the locks opened. */
  devices: Device3[]; solved: Set<string>;
  /** The person whose file is open (null: the map and the faces). */
  who: CharId | null; onWho: (w: CharId | null) => void;
  gradeOf?: (cardId: string) => Grade3 | null;
  onAll: () => void; onTalk: (w: CharId) => void; onOpenCard: (c: Clue) => void; onDevice: (id: string) => void;
  /** Open the opening briefing again (what was known on the way in, and who everybody is). */
  onBrief?: () => void;
}) {
  const { CHAR } = useEpisode();
  const about = (id: CharId) => cards.filter((c) => c.about.includes(id));
  // a tie can reach someone who is not in the cast list (an off-stage name), so fall back the same way the map does
  const nameOf = (id: string) => CHAR[id as CharId]?.name ?? outside?.find((o) => o.id === id)?.name ?? id;
  if (who) {
    const c = CHAR[who];
    const mine = [...about(who)].reverse();
    const sh = sheets.find((x) => x.who === who);
    const devs = devices.filter((d) => d.owner === who);
    return (
      <div data-person={who} className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="인물로" onClick={() => { play('tap'); onWho(null); }} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
          <Portrait id={who} size={52} />
          <div className="min-w-0 flex-1"><p className="text-[18px] font-black">{c?.name}</p><p className="text-[12px] font-bold text-white/55">{c?.role}{c?.age ? ` · ${c.age}` : ''}</p></div>
        </div>
        {c?.blurb && <p className="mt-2 break-keep text-[13px] font-bold text-white/70">{c.blurb}</p>}

        {/* 여기까지 알아낸 것 (오너 12/28: 「끊어서 플레이하면 다 잊어버리거든요」). 이 사람에게 걸린 선을
            드러난 것과 아직 모르는 것으로 나눠 쌓아 둬요. 결론은 여기서도 말하지 않아요 — 조각만 모아 놔요. */}
        {(() => {
          const mineTies = ties.filter((t) => t.a === who || t.b === who);
          const other = (t: Tie3) => (t.a === who ? t.b : t.a);
          const open = mineTies.filter((t) => t.state === 'known' && t.hidden);
          const hazy = mineTies.filter((t) => t.state === 'suspect' || t.state === 'unknown');
          if (!mineTies.length) return null;
          return <section data-known-so-far className="mt-4 rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10">
            <p className="text-[12px] font-black text-white/55">여기까지 알아낸 것 <span className="font-mono text-white/35">{open.length}/{mineTies.length}</span></p>
            {open.map((t) => <div key={t.id} data-known-tie={t.id} className="mt-2 border-l-2 border-[#ff9a9a]/60 pl-2.5">
              <p className="text-[11.5px] font-black text-[#ff9a9a]">{nameOf(other(t))}</p>
              <p className="break-keep text-[13px] font-bold leading-snug text-white/85">{t.hidden}</p>
            </div>)}
            {!open.length && <p className="mt-1.5 text-[12.5px] font-bold text-white/40">아직 이 사람에 대해 드러난 사이가 없어요.</p>}
            {hazy.length > 0 && <p className="mt-2.5 flex flex-wrap gap-1 border-t border-white/[0.07] pt-2">
              {hazy.map((t) => <span key={t.id} data-hazy-tie={t.id} className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-bold text-white/45">
                {nameOf(other(t))} · {t.state === 'suspect' ? '뭔가 있어요' : '?'}</span>)}
            </p>}
          </section>;
        })()}

        <p className="mt-4 flex items-center gap-1.5 text-[12px] font-black text-white/55"><MessageSquareQuote size={14} />진술</p>
        {sh ? <button type="button" data-person-talk={who} onClick={() => { play('tap'); onTalk(who); }} className="ms-press mt-1.5 w-full rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-[#ffd56a]/30">
          {sh.lines.slice(-3).map((l) => <span key={l.id} className={`block break-keep text-[13px] font-bold leading-snug ${l.broken ? 'text-white/40 line-through decoration-[#ff6b6b]/70' : 'text-white/85'}`}>「{l.text}」</span>)}
          <span className="mt-1.5 flex items-center gap-1 text-[11.5px] font-black text-[#ffd56a]">진술 {sh.lines.length} · 깬 줄 {sh.lines.filter((l) => l.broken).length}<ChevronRight size={13} /></span>
        </button> : <p className="mt-1.5 text-[12.5px] font-bold text-white/40">아직 들은 말이 없어요.</p>}

        {devs.length > 0 && <>
          <p className="mt-4 flex items-center gap-1.5 text-[12px] font-black text-white/55"><Smartphone size={14} />기기</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{devs.map((d) => { const locked = !!d.lock && !solved.has(d.lock); return <button key={d.id} type="button" data-person-device={d.id} onClick={() => onDevice(d.id)}
            className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black">{locked && <Lock size={11} />}{d.label}</button>; })}</div>
        </>}

        <p className="mt-4 text-[12px] font-black text-white/55">증거 {mine.length}</p>
        <div className="mt-1">{mine.map((x) => { const k = kindOf(x.kind); return <button key={x.id} type="button" data-person-card={x.id} onClick={() => onOpenCard(x)}
          className={`ms-press flex w-full items-center gap-2 rounded-xl px-2 py-[7px] text-left ${fresh.has(x.id) ? 'bg-[#ffd56a]/[0.07]' : ''}`}>
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: `${k.tint}33`, color: k.tint }}><k.icon size={13} /></span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-white/90">{x.title}</span>
          {(() => { const g = gradeOf?.(x.id); return g ? <span data-grade={g} className={`shrink-0 rounded-full px-1.5 py-[1px] text-[10px] font-black ${GRADE3[g].cls}`}>{GRADE3[g].label}</span> : null; })()}
          {fresh.has(x.id) && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ffe29a]" />}
        </button>; })}
          {!mine.length && <p className="py-4 text-[12.5px] font-bold text-white/40">아직 이 사람에 대한 증거가 없어요.</p>}</div>
        {/* the evidence banner closes the person's file, below their last card (../missingStudy/EvidenceAd) */}
        {mine.length > 0 && <EvidenceAd gap="end" />}
      </div>
    );
  }
  return (
    <div data-people className="mx-auto w-full max-w-[560px] px-4 pb-8 pt-3">
      <RelationMap3 people={people} ties={ties} outside={outside} />
      {onBrief && <button type="button" data-open-brief onClick={onBrief}
        className="ms-press mt-3 flex w-full items-center gap-2 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-white/10">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#7fd8ff]/15 text-[#7fd8ff]"><FileText size={16} /></span>
        <span className="min-w-0 flex-1"><span className="block text-[13px] font-black">사건 개요 다시 보기</span>
          <span className="block truncate text-[11px] font-bold text-white/45">아침에 확실했던 것과, 여섯 사람</span></span>
        <ChevronRight size={15} className="shrink-0 text-white/35" /></button>}
      <div className="mt-3 grid grid-cols-3 gap-2">{people.map((id) => {
        const n = about(id).length; const f = about(id).filter((x) => fresh.has(x.id)).length;
        return <button key={id} type="button" data-face={id} onClick={() => { play('tap'); onWho(id); }} className={`ms-press relative flex flex-col items-center gap-1 rounded-2xl bg-[#101c30] p-2.5 ring-1 ${f ? 'ring-[#ffe29a]/40' : 'ring-white/10'}`}>
          {f > 0 && <span className="ms-twinkle absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ffe29a]" />}
          <Portrait id={id} size={40} /><span className="text-[12.5px] font-black">{CHAR[id]?.name}</span>
          <span className="text-[10.5px] font-bold text-white/45">증거 {n}</span>
        </button>;
      })}</div>
      <button type="button" data-all-cards onClick={() => { play('tap'); onAll(); }} className="ms-press mt-3 flex w-full items-center gap-2 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-white/10">
        <FolderOpen size={17} className="text-[#ffd56a]" /><span className="flex-1 text-[14px] font-black">모든 증거</span><span className="font-mono text-[12px] text-white/45">{cards.length}</span><ChevronRight size={16} className="text-white/40" />
      </button>
    </div>
  );
}
