"use client";

// Evidence cards. Each kind has its own face so a card reads at a glance: a letter with a postmark, a photo print,
// a thermal receipt, a bank SMS, chat bubbles, a step graph, a parking ticket, a map pin, a log page.
import { type ReactNode, useContext, useEffect, useState } from 'react';
import { CardArtContext } from '@/lib/missingStudy/cardArt';
import { BookOpen, Car, Globe, Link2, Footprints, Image as ImageIcon, Mail, MapPin, MessageCircle, MessageSquareText, Mic, Newspaper, NotebookPen, Receipt, Search, Sparkles, CarTaxiFront, CalendarDays, Smartphone, Stamp, Waves } from 'lucide-react';
import type { CharId, Clue, ClueKind } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { Portrait } from './Cast';
import { PhotoArt } from './PhotoArt';
import { crimeLang, say, sayAll } from '@/lib/missingStudy/say';

const KIND: Record<ClueKind, { label: string; icon: typeof Mail; tint: string }> = {
  letter: { label: '편지', icon: Mail, tint: '#c9884a' },
  photo: { label: '사진', icon: ImageIcon, tint: '#4aa3c8' },
  receipt: { label: '영수증', icon: Receipt, tint: '#8a8a8a' },
  sms: { label: '문자', icon: MessageSquareText, tint: '#3aa6a0' },
  chat: { label: '톡톡', icon: MessageCircle, tint: '#e0a43a' },
  health: { label: '헬스', icon: Footprints, tint: '#ff6b8a' },
  parking: { label: '주차', icon: Car, tint: '#3f8cff' },
  map: { label: '지도', icon: MapPin, tint: '#35c46a' },
  memo: { label: '메모', icon: NotebookPen, tint: '#d8b13a' },
  log: { label: '일지', icon: BookOpen, tint: '#9a8f7c' },
  object: { label: '물건', icon: Search, tint: '#b07a45' },
  feed: { label: '피드', icon: Smartphone, tint: '#a46bff' },
  taxi: { label: '택시', icon: CarTaxiFront, tint: '#f0b93b' },
  calendar: { label: '달력', icon: CalendarDays, tint: '#d0473f' },
  web: { label: '검색 기록', icon: Globe, tint: '#5a6b8a' },
  voice: { label: '녹음', icon: Mic, tint: '#7a5cc8' },
  news: { label: '기사', icon: Newspaper, tint: '#5c5650' },
  postcard: { label: '엽서', icon: Stamp, tint: '#c0663a' },
  tide: { label: '물때', icon: Waves, tint: '#2f7fa8' },
  deduction: { label: '추리', icon: Link2, tint: '#b8292c' },
};

export const kindOf = (k: ClueKind) => sayAll(KIND)[k];

function Who({ ids }: { ids: CharId[] }) {
  const { CHAR } = useEpisode();
  return <div className="flex -space-x-2">{ids.slice(0, 3).map((id) => <span key={id} className="rounded-full bg-[#f3e7d0] ring-2 ring-[#f9f2e4]"><Portrait id={id} size={22} title={CHAR[id]?.name} /></span>)}</div>;
}

/** The big face, for the notebook viewer and the "새 단서" reveal. */
export function ClueFace({ clue, no, titleOf }: { clue: Clue; no?: number; titleOf?: (id: string) => string }) {
  const k = sayAll(KIND)[clue.kind];
  return (
    <div className="relative overflow-hidden rounded-[18px] bg-[#f9f2e4] text-[#2b2118] shadow-[0_18px_40px_rgba(0,0,0,.45)] ring-1 ring-black/10">
      {/* evidence-bag header: zip seal, red EVIDENCE strip with the item number */}
      <div className="h-2.5 bg-[repeating-linear-gradient(90deg,#d9d2c4_0_3px,#bfb6a5_3px_5px)]" />
      <div className="flex items-center justify-between bg-[#b8292c] px-4 py-1 font-mono text-[10.5px] font-black tracking-[0.18em] text-white"><span>{say('EVIDENCE · 증거물')}</span><span>No.{String(clue.num ?? no ?? 0).padStart(2, '0')}</span></div>
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-2.5" style={{ background: `linear-gradient(180deg, ${k.tint}22, transparent)` }}>
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-black text-white" style={{ background: k.tint }}><k.icon size={12} />{k.label}{clue.bonus && <><Sparkles size={11} />{say('보너스')}</>}</span>
        <Who ids={clue.about} />
      </div>
      <div className="px-4 pb-4">
        <h3 className="text-[18px] font-black leading-snug tracking-tight">{clue.title}</h3>
        {clue.meta && <p className="mt-0.5 text-[11.5px] font-bold text-[#2b2118]/50">{clue.meta}</p>}
        {/* a close-up picture: above the card's text, or under it for a letter (its words come first) */}
        {clue.pic && clue.kind !== 'letter' && <CardPic pic={clue.pic} hands={clue.picHands} />}
        {!clue.pic && clue.heldPic && <HeldPic card={clue.id} />}
        <div className="mt-3"><Body clue={clue} titleOf={titleOf} /></div>
        {clue.pic && clue.kind === 'letter' && <CardPic pic={clue.pic} />}
        <p className="mt-3 border-t border-dashed border-[#2b2118]/20 pt-2.5 text-[13px] font-bold leading-relaxed text-[#2b2118]/80">{clue.summary}</p>
      </div>
    </div>
  );
}

function Body({ clue, titleOf = (id) => id }: { clue: Clue; titleOf?: (id: string) => string }) {
  switch (clue.kind) {
    case 'letter': return <div className="relative rounded-lg bg-[#fffaf0] p-3 pr-16 font-serif text-[14px] leading-7 text-[#3a2c22] shadow-inner ring-1 ring-[#e3d3b4]">
      {clue.stamp && <Postmark text={clue.stamp} />}
      {clue.lines?.map((l, i) => <p key={i}><LetterLine text={l} /></p>)}
    </div>;
    case 'photo': case 'feed': return <>
      {clue.art && <div className="overflow-hidden rounded-md bg-white p-1.5 pb-5 shadow ring-1 ring-black/10 [transform:rotate(-1.2deg)]"><PhotoArt art={clue.art} text={clue.artText} className="aspect-[4/3] w-full overflow-hidden rounded-sm" /></div>}
      <Lines lines={clue.lines} />
    </>;
    case 'receipt': return <div className="mx-auto max-w-[240px] bg-white px-4 py-3 font-mono text-[12px] leading-6 text-[#333] shadow ring-1 ring-black/5 [clip-path:polygon(0_0,100%_0,100%_96%,92%_100%,84%_96%,76%_100%,68%_96%,60%_100%,52%_96%,44%_100%,36%_96%,28%_100%,20%_96%,12%_100%,4%_96%,0_100%)]">
      {clue.lines?.map((l, i) => <p key={i} className={i === 0 ? 'text-center font-black' : 'text-center text-[11px]'}>{l}</p>)}
      <div className="my-1 border-t border-dashed border-[#999]" />
      {clue.rows?.map(([a, b]) => <p key={a} className="flex justify-between"><span>{a}</span><span>{b}</span></p>)}
    </div>;
    case 'sms': return <div className="space-y-1.5">
      {clue.rows?.map(([a, b]) => <div key={a + b} className="rounded-2xl rounded-bl-md bg-[#e8f3f2] px-3 py-2 text-[12.5px] font-bold leading-snug ring-1 ring-[#3aa6a0]/20"><span className="mr-1.5 font-mono text-[11px] text-[#3aa6a0]">{a}</span>{b}</div>)}
      <Lines lines={clue.lines} />
    </div>;
    case 'chat': return <div className="space-y-2 rounded-xl bg-[#efe6d6] p-3">
      {clue.chat?.map((m, i) => <Bubble key={i} m={m} />)}
      <Lines lines={clue.lines} />
    </div>;
    case 'health': return <>
      {clue.bars && <div className="rounded-xl bg-[#fff0f3] p-3 ring-1 ring-[#ff6b8a]/25">
        <div className="flex h-24 items-end gap-1">
          {clue.bars.map((v, i) => <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div className="w-full rounded-t-[4px]" style={{ height: `${Math.max(3, (v / Math.max(...clue.bars!, 8)) * 76)}px`, background: i === clue.mark ? '#d0473f' : '#ff9fb2' }} />
            <span className="text-[8.5px] font-bold text-[#2b2118]/50">{clue.barLabels?.[i]}</span>
          </div>)}
        </div>
        {clue.mark !== undefined && <p className="mt-1 text-center text-[11px] font-black text-[#d0473f]">{say('06:00 ~ 09:00 걸음 0')}</p>}
      </div>}
      <Lines lines={clue.lines} />
    </>;
    case 'parking': return <div className="relative rounded-lg bg-[#eaf2ff] p-3 font-mono text-[12.5px] ring-1 ring-[#3f8cff]/30">
      <p className="mb-1 text-[11px] font-black tracking-widest text-[#3f8cff]">{say('바로주차 · PARKING TICKET')}</p>
      {clue.rows?.map(([a, b]) => <p key={a} className="flex gap-2 border-b border-dashed border-[#3f8cff]/25 py-1"><span className="w-[84px] shrink-0 font-black">{a}</span><span className="font-sans font-bold">{b}</span></p>)}
      {clue.stamp && <span className="absolute -right-1 top-6 rotate-12 rounded-md border-[3px] border-[#d0473f] px-2 py-0.5 font-sans text-[18px] font-black text-[#d0473f]/80">{clue.stamp}</span>}
    </div>;
    case 'map': return <>
      {/* a map with its own picture (EP.2's floor plan) shows that, not the stock road map */}
      {!clue.pic && <MiniMap />}
      {clue.rows?.map(([a, b]) => <p key={a} className="mt-1 flex gap-2 text-[12.5px]"><span className="w-12 shrink-0 font-mono font-black text-[#35c46a]">{a}</span><span className="font-bold">{b}</span></p>)}
      <Lines lines={clue.lines} />
    </>;
    case 'log': return <div className="rounded-lg bg-[#fbf6ec] p-3 font-serif ring-1 ring-[#d8c8a8] [background-image:repeating-linear-gradient(#fbf6ec_0_23px,#e7dcc6_23px_24px)]">
      {clue.rows?.map(([a, b], i) => <p key={i} className="flex gap-2 text-[13px] leading-6"><span className={`${crimeLang() === 'en' ? 'w-[102px]' : 'w-[84px]'} shrink-0 font-mono text-[11.5px] font-black text-[#7a6a54]`}>{a}</span><span className={b.startsWith('(') ? 'italic text-[#2b2118]/45' : 'font-bold'}>{b}</span></p>)}
      <Lines lines={clue.lines} />
    </div>;
    case 'calendar': return <div className="overflow-hidden rounded-lg ring-1 ring-black/10">
      <div className="bg-[#d0473f] py-1 text-center text-[12px] font-black text-white">{calendarHead(clue.rows)}</div>
      {clue.rows?.map(([a, b]) => <p key={a} className="flex gap-3 border-b border-black/5 bg-white px-3 py-1.5 text-[13px]"><span className="font-mono font-black text-[#d0473f]">{a}</span><span className="font-bold">{b}</span></p>)}
    </div>;
    case 'taxi': return <div className="space-y-1.5">
      {clue.rows?.map(([a, b]) => <div key={a} className="rounded-xl bg-[#fff6dc] px-3 py-2 ring-1 ring-[#f0b93b]/40"><p className="font-mono text-[11.5px] font-black text-[#a07818]">{a}</p><p className="text-[12.5px] font-bold">{b}</p></div>)}
    </div>;
    case 'web': return <div className="overflow-hidden rounded-lg bg-white ring-1 ring-black/10">
      <div className="flex items-center gap-1.5 bg-[#e9edf3] px-3 py-1.5 text-[11px] font-bold text-[#5a6b8a]"><span className="h-2 w-2 rounded-full bg-[#ff5f57]" /><span className="h-2 w-2 rounded-full bg-[#febc2e]" /><span className="h-2 w-2 rounded-full bg-[#28c840]" /><span className="ml-1">{say('방문 기록')}</span></div>
      {clue.rows?.map(([a, b]) => <p key={a} className="flex gap-2 border-b border-black/5 px-3 py-1.5 text-[12.5px]"><span className={`${crimeLang() === 'en' ? 'w-[76px]' : 'w-11'} shrink-0 font-mono font-black text-[#5a6b8a]`}>{a}</span><span className="font-bold">{b}</span></p>)}
      <Lines lines={clue.lines} />
    </div>;
    case 'voice': return <div className="rounded-xl bg-[#211b2e] p-3 text-[#efe9ff]">
      <svg viewBox="0 0 120 16" className="mb-2 h-5 w-full" aria-hidden>{Array.from({ length: 40 }, (_, i) => { const h = 2 + ((i * 37) % 11); return <rect key={i} x={i * 3} y={8 - h / 2} width="1.6" height={h} rx=".8" fill="#a993ff" opacity={0.45 + ((i * 7) % 5) / 10} />; })}</svg>
      {clue.rows?.map(([a, b]) => <p key={a} className="flex gap-2 border-t border-white/10 py-1.5 text-[12.5px] leading-snug"><span className="w-11 shrink-0 font-mono text-[11px] font-black text-[#a993ff]">{a}</span><span className={b.startsWith('[') && !b.includes('"') ? 'italic text-white/60' : 'font-bold'}>{b}</span></p>)}
      {clue.lines?.map((l, i) => <p key={i} className={`py-0.5 text-[13px] leading-snug ${l.startsWith('[') && !l.includes('"') ? 'italic text-white/55' : 'font-bold'}`}>{l}</p>)}
    </div>;
    case 'news': return <div className="rounded-sm bg-[#f3efe6] p-3 font-serif text-[#2b2620] shadow-inner ring-1 ring-black/10">
      {clue.lines?.map((l, i) => <p key={i} className={i === 0 ? 'mb-1.5 border-b-2 border-[#2b2620] pb-1 text-[15px] font-black leading-snug' : 'mt-1 text-[12.5px] leading-relaxed'}>{l}</p>)}
    </div>;
    case 'postcard': return <div className="relative rounded-md bg-[#fbf3e3] p-3 pr-14 font-serif text-[#3a2c22] shadow ring-1 ring-[#e0cfa8] [background-image:linear-gradient(90deg,transparent_62%,#e7d6b5_62%,#e7d6b5_62.6%,transparent_62.6%)]">
      <span className="absolute right-2 top-2 flex h-11 w-9 items-center justify-center border-2 border-dashed border-[#c0663a]/60 font-sans text-[10px] font-black text-[#c0663a]">{say('우표')}</span>
      {clue.rows?.map(([a, b]) => <p key={a} className="flex gap-2 text-[12.5px] leading-6"><b className="w-12 shrink-0 font-sans text-[11.5px]">{a}</b><span>{b}</span></p>)}
      {clue.lines?.map((l, i) => <p key={i} className="text-[14px] leading-7">{l}</p>)}
    </div>;
    case 'tide': return <div className="overflow-hidden rounded-lg bg-[#eaf6fb] ring-1 ring-[#2f7fa8]/30">
      <svg viewBox="0 0 120 18" className="block h-6 w-full" preserveAspectRatio="none" aria-hidden><path d="M0 12 C 15 4 30 4 45 10 S 75 16 90 8 S 110 4 120 8 L120 18 L0 18Z" fill="#2f7fa8" opacity=".35" /><path d="M0 14 C 20 8 35 9 55 13 S 90 16 120 11 L120 18 L0 18Z" fill="#2f7fa8" opacity=".5" /></svg>
      {clue.rows?.map(([a, b]) => <p key={a} className={`flex gap-2 border-t border-[#2f7fa8]/15 px-3 py-1.5 text-[12.5px] ${/최고|705|712/.test(b) ? 'bg-[#2f7fa8]/10 font-black' : 'font-bold'}`}><span className="w-[72px] shrink-0 font-mono text-[11px] font-black text-[#2f7fa8]">{a}</span><span>{b}</span></p>)}
      <Lines lines={clue.lines} />
    </div>;
    case 'deduction': return <div className="rounded-xl bg-[#fff6f2] p-3 ring-1 ring-[#b8292c]/25">
      {clue.from && <p className="mb-2 flex flex-wrap items-center gap-1 text-[11px] font-black text-[#b8292c]"><span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-[#b8292c]/30">{titleOf(clue.from[0])}</span>+<span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-[#b8292c]/30">{titleOf(clue.from[1])}</span></p>}
      {clue.lines?.map((l, i) => <p key={i} className="text-[14px] font-black leading-snug">{l}</p>)}
    </div>;
    case 'memo': return <div className="rounded-md bg-[#fff3b8] p-3 text-[14px] font-bold leading-7 text-[#4a3a14] shadow-[2px_3px_0_rgba(0,0,0,.08)] [transform:rotate(.6deg)]">{clue.lines?.map((l, i) => <p key={i}>{l.includes('~~') ? <Struck text={l} /> : l}</p>)}</div>;
    default: return <Lines lines={clue.lines} />;
  }
}

/** A handwritten line whose first syllable is written a little larger (as a pen starts a line). Text between ** is
 *  pressed hard and bold (EP.2's invitation: the front door reads those). */
export function LetterLine({ text }: { text: string }) {
  if (text.includes('~~')) return <Struck text={text} />;
  if (text.includes('**')) return <>{text.split('**').map((part, i) => (i % 2 ? <b key={i} className="text-[1.15em] font-black text-[#7a1d12]">{part}</b> : <span key={i}>{part}</span>))}</>;
  if (!/^[가-힣]/.test(text)) return <>{text}</>;
  return <><span className="text-[1.2em] font-bold leading-none">{text[0]}</span>{text.slice(1)}</>;
}

/** A picture the server keeps for this card (EP.2): asked for when the card is opened in a game that can ask. */
function HeldPic({ card }: { card: string }) {
  const load = useContext(CardArtContext);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { let alive = true; if (load) void load(card).then((u) => { if (alive) setSrc(u); }); return () => { alive = false; }; }, [load, card]);
  if (!load) return null;
  // eslint-disable-next-line @next/next/no-img-element -- a data URL from the server
  return src ? <img src={src} alt="" className="mt-3 aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-black/10" /> : <div className="mt-3 aspect-[4/3] w-full animate-pulse rounded-lg bg-black/5" />;
}

function CardPic({ pic, hands }: { pic: string; hands?: Clue['picHands'] }) {
  // a clock painted without hands gets them here, so the time it shows always matches the story
  const [h, m] = (hands?.at ?? '0:0').split(':').map(Number);
  const deg = (turn: number) => (turn * 360 - 90) * (Math.PI / 180);
  const hourA = deg(((h % 12) + m / 60) / 12), minA = deg(m / 60);
  const cy = hands?.y ?? 0;
  return <div className="relative mt-3">
    {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
    <img src={`/puzzle-mansion/ev/${pic}.webp`} alt="" className="aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-black/10" />
    {hands && <svg viewBox="0 0 100 75" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <line x1={hands.x} y1={cy} x2={hands.x + hands.r * 0.52 * Math.cos(hourA)} y2={cy + hands.r * 0.52 * Math.sin(hourA)} stroke="#1d160f" strokeWidth={hands.r * 0.075} strokeLinecap="round" />
      <line x1={hands.x} y1={cy} x2={hands.x + hands.r * 0.8 * Math.cos(minA)} y2={cy + hands.r * 0.8 * Math.sin(minA)} stroke="#1d160f" strokeWidth={hands.r * 0.045} strokeLinecap="round" />
      <circle cx={hands.x} cy={cy} r={hands.r * 0.06} fill="#7a5a2a" />
    </svg>}
  </div>;
}

/** A calendar card's red strip: the month its first date is in ('MM/DD …' → MM월), or plainly "달력" when the date is written another way (as in English). */
function calendarHead(rows: Clue['rows']) {
  const month = /^(\d{1,2})\//.exec(rows?.[0]?.[0] ?? '')?.[1];
  return month ? say('{0}월', Number(month)) : say('달력');
}

/** Text between ~~ is crossed out (EP.2's notepad rubbing: the words the chairman struck through). */
function Struck({ text }: { text: string }) {
  return <>{text.split('~~').map((part, i) => (i % 2 ? <s key={i} className="decoration-2">{part}</s> : <span key={i}>{part}</span>))}</>;
}

function Lines({ lines }: { lines?: string[] }) {
  if (!lines?.length) return null;
  return <ul className="mt-2 space-y-1">{lines.map((l, i) => <li key={i} className="flex gap-2 text-[13px] leading-snug"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#2b2118]/40" />{l.includes('~~') ? <span><Struck text={l} /></span> : l}</li>)}</ul>;
}

export function Bubble({ m }: { m: NonNullable<Clue['chat']>[number] }) {
  if (m.from === 'sys') return <p className="text-center text-[10.5px] font-bold text-[#2b2118]/45">{m.text}</p>;
  const me = m.from === 'me';
  return (
    <div className={`flex items-end gap-1.5 ${me ? 'flex-row-reverse' : ''}`}>
      {!me && <Portrait id={m.from as CharId} size={28} />}
      <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-[13px] font-bold leading-snug ${m.deleted ? 'bg-white/60 italic text-[#2b2118]/45 ring-1 ring-dashed ring-[#2b2118]/20' : me ? 'rounded-br-md bg-[#c6f1df]' : 'rounded-bl-md bg-white'}`}>
        {m.deleted ? say('삭제된 메시지입니다.') : m.text}
      </div>
      <div className={`flex flex-col text-[9.5px] font-bold text-[#2b2118]/45 ${me ? 'items-end' : ''}`}>
        {m.unread && <span className="font-black text-[#2f9e8f]">1</span>}
        <span>{m.t}</span>
      </div>
    </div>
  );
}

function Postmark({ text }: { text: string }) {
  const { town } = useEpisode();
  return <svg viewBox="0 0 60 60" className="absolute right-2 top-2 h-14 w-14 -rotate-12 opacity-80" aria-hidden>
    <circle cx="30" cy="30" r="25" fill="none" stroke="#c0483e" strokeWidth="2.4" />
    <circle cx="30" cy="30" r="18" fill="none" stroke="#c0483e" strokeWidth="1" />
    <text x="30" y="27" fontSize="7" fontWeight="900" fill="#c0483e" textAnchor="middle">{town}</text>
    <text x="30" y="37" fontSize="9" fontWeight="900" fill="#c0483e" textAnchor="middle">{text}</text>
    {[0, 1, 2].map((i) => <path key={i} d={`M58 ${22 + i * 8} Q64 ${20 + i * 8} 70 ${22 + i * 8}`} stroke="#c0483e" strokeWidth="1.4" fill="none" />)}
  </svg>;
}

export function MiniMap({ children, pin = true }: { children?: ReactNode; pin?: boolean }) {
  return <svg viewBox="0 0 100 70" className="w-full rounded-lg ring-1 ring-black/10" aria-hidden>
    <rect width="100" height="70" fill="#e6efdc" />
    <path d="M70 0 C66 20 74 40 64 70 L100 70 L100 0Z" fill="#9fd3ea" />
    <path d="M0 40 C20 36 40 46 60 40 C70 38 74 50 82 54" fill="none" stroke="#fff" strokeWidth="2.6" />
    <path d="M30 0 L28 70" stroke="#fff" strokeWidth="1.8" />
    <circle cx="26" cy="44" r="2" fill="#2b2118" /><text x="26" y="40" fontSize="4" fontWeight="800" textAnchor="middle" fill="#2b2118">{say('솔밭동')}</text>
    {pin && <><path d="M82 46 C78 46 78 50 82 56 C86 50 86 46 82 46Z" fill="#d0473f" /><circle cx="82" cy="49" r="1.2" fill="#fff" /></>}
    <text x="82" y="62" fontSize="4" fontWeight="900" textAnchor="middle" fill="#1e5a74">{say('해송리')}</text>
    {children}
  </svg>;
}

/** A small tile for the notebook grid. */
export function ClueTile({ clue, no, fresh, pinned, onOpen, dim }: { clue: Clue; no: number; fresh?: boolean; pinned?: CharId; onOpen: () => void; dim?: boolean }) {
  const k = sayAll(KIND)[clue.kind];
  return (
    <button type="button" onClick={onOpen} className={`ms-press group relative flex h-full min-h-[96px] w-full flex-col overflow-hidden rounded-2xl bg-[#f9f2e4] p-3 pt-6 text-left text-[#2b2118] shadow-[0_6px_16px_rgba(0,0,0,.3)] ring-1 ring-black/5 ${dim ? 'opacity-40' : ''}`}>
      <span className="absolute inset-x-0 top-0 flex h-4 items-center justify-between bg-[#b8292c] px-2.5 font-mono text-[9px] font-black tracking-[0.16em] text-white"><span>EVIDENCE</span><span className="text-[11px] tracking-[0.08em]">No.{String(clue.num ?? no).padStart(2, '0')}</span></span>
      <span className="flex items-center gap-1">
        <span className="inline-flex items-center gap-1 self-start rounded-full px-2 py-0.5 text-[10px] font-black text-white" style={{ background: k.tint }}><k.icon size={10} />{k.label}{clue.bonus && ' ✦'}</span>
      </span>
      <span className="mt-1.5 line-clamp-2 text-[13px] font-black leading-snug">{clue.title}</span>
      <span className="mt-0.5 line-clamp-2 text-[11px] font-bold leading-snug text-[#2b2118]/55">{clue.summary}</span>
      {fresh && <span className="absolute right-2 top-6 h-2.5 w-2.5 rounded-full bg-[#d0473f] ring-2 ring-[#f9f2e4]" />}
      {pinned && <span className="absolute bottom-1.5 right-1.5 rounded-full bg-[#d0473f] p-0.5 shadow"><Portrait id={pinned} size={22} /></span>}
    </button>
  );
}
