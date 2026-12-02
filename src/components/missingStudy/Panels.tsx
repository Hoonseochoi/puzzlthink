"use client";

// The intro letter, the 사건 노트 (cards + suspect board with pins), the hint sheet, the 신고 (accusation) and the
// ending scenes with the result card.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, ChevronLeft, Clock, FileSearch, Lightbulb, Lock, Pin, Puzzle, RotateCcw, Search, Siren, Sparkles, Trophy, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ArtId, CharId, Clue, EndingScene, Expr, HintTarget, ReportField, Sealed, StatementView } from '@/lib/missingStudy/types';
import { CHAR, EPISODE, LOCK } from '@/lib/missingStudy/episode1';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { clock, type Evidence, type MsResult, type RankRow, type ReportAnswers, type Why, msRanking } from '@/lib/missingStudy/client';
import { HalfBody, Portrait } from './Cast';
import { ClueFace, ClueTile, LetterLine } from './ClueCard';
import { type Peek, Timeline } from './Timeline';
import { SeasideArt, SceneBg } from './Scenes';
import { Pic, SCENE } from './Art';
import { PhotoArt } from './PhotoArt';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { CodeLock, type LockFeedback } from './Locks';
import { EndingShelf, GRADE_NEED, GradeSeal, gradeLine } from './Records';
import { Stone } from '@/components/StoneAvatar';
import { checkNewIcons } from '@/components/IconUnlock';
import { useIconLabel } from '@/components/useIconLabel';
import { ResultReview } from './Reviews';
import { CardFilter, type CardFilterState, passes } from './CardFilter';
import { TrueRankingBoard } from './TrueRanking';

// ── Intro ───────────────────────────────────────────────────────────────────────────────────────────────────────

export function Intro({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const L = EPISODE.letter;
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-5 overflow-y-auto px-5 py-6">
      <div className="pointer-events-none absolute inset-0"><Pic src={SCENE.intro} eager className="h-full w-full object-cover opacity-60" /><div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,15,11,.55),rgba(20,15,11,.35)_40%,rgba(20,15,11,.9))]" /></div>
      <div className="relative w-full max-w-[340px] rounded-[6px] bg-[#d9c08c] px-4 pb-3 pt-5 text-[#3a2a14] shadow-[0_14px_30px_rgba(0,0,0,.5)] [transform:rotate(-1deg)]">
        <span className="absolute -top-3 left-4 rounded-t-md bg-[#d9c08c] px-3 pt-1 font-mono text-[10px] font-black tracking-[0.2em]">CASE FILE</span>
        <span className="absolute right-3 top-3 rotate-[8deg] rounded border-2 border-[#b8292c] px-1.5 font-mono text-[11px] font-black text-[#b8292c]">실종</span>
        <p className="font-mono text-[11px] font-black tracking-[0.18em] text-[#3a2a14]/70">사건 파일 No.01</p>
        <p className="mt-0.5 text-[19px] font-black">사라진 퍼즐 작가</p>
        <p className="mt-1 text-[11.5px] font-bold text-[#3a2a14]/70">실종자: 윤도하 (68) · 마지막 목격: 11/14(토) 06:00 · 신고자: 관리인</p>
      </div>
      <p className="relative text-center text-[13px] font-bold leading-relaxed text-[#f3e7d0]/80 [text-shadow:0_1px_3px_rgba(0,0,0,.8)]">퍼즐 작가 <b className="text-[#ffd98a]">윤도하</b>가 마지막 퍼즐집 출간 사흘 전에 사라졌다.<br />사람들은 말한다. “요즘 깜빡깜빡하셨으니, 산책하다 길을 잃으셨겠지.”</p>
      {!open ? (
        <button type="button" onClick={() => { setOpen(true); play('open'); buzz(15); }} className="ms-press ms-float relative w-full max-w-[320px]" aria-label="편지 뜯기">
          <span className="relative block w-full drop-shadow-[0_20px_30px_rgba(0,0,0,.5)]">
            <Pic src="evidence/prop-envelope.webp" eager className="block w-full" fallback={<>
          <svg viewBox="0 0 160 104" className="w-full drop-shadow-[0_20px_30px_rgba(0,0,0,.5)]" aria-hidden>
            <rect x="2" y="2" width="156" height="100" rx="6" fill="#efe2c6" stroke="#c9b38a" />
            <path d="M2 8 L80 58 L158 8" fill="none" stroke="#c9b38a" strokeWidth="1.4" />
            <rect x="118" y="12" width="28" height="32" rx="2" fill="#4aa3c8" stroke="#fff" strokeWidth="2" strokeDasharray="2 1.4" />
            <path d="M124 34 C126 26 138 25 141 30 C138 36 128 37 124 34Z" fill="#fff" opacity=".8" />
            <circle cx="112" cy="40" r="15" fill="none" stroke="#c0483e" strokeWidth="1.6" opacity=".8" />
            <text x="112" y="38" fontSize="5" fontWeight="900" fill="#c0483e" textAnchor="middle" opacity=".85">솔밭</text>
            <text x="112" y="45" fontSize="6" fontWeight="900" fill="#c0483e" textAnchor="middle" opacity=".85">11.13</text>
            <text x="20" y="80" fontSize="8" fontWeight="800" fill="#5a4030">오래된 독자님께</text>
            <text x="20" y="92" fontSize="5.5" fill="#7a6a54">보낸 사람 · 윤도하</text>
          </svg>
            </>} />
            <span className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 -rotate-12 flex-col items-center text-center font-black leading-none text-[#c0483e]/85" style={{ left: '70%', top: '42%' }}><span className="text-[10px]">솔밭</span><span className="text-[12px]">11.13</span></span>
            <span className="pointer-events-none absolute text-left" style={{ left: '13%', top: '58%', width: '52%' }}><b className="block font-serif text-[15px] text-[#5a4030]">오래된 독자님께</b><span className="text-[11px] text-[#7a6a54]">보낸 사람 · 윤도하</span></span>
          </span>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e0a43a] px-5 py-3 text-[15px] font-black text-[#2b2118] shadow-[0_8px_24px_rgba(224,164,58,.4)]">편지 뜯기</span>
        </button>
      ) : (
        <div className="ms-letter w-full max-w-[360px] rounded-[6px] bg-[#fbf4e4] p-5 pr-16 font-serif text-[#3a2c22] shadow-[0_20px_50px_rgba(0,0,0,.5)] [background-image:repeating-linear-gradient(#fbf4e4_0_27px,#eadfc8_27px_28px)] relative">
          <span className="absolute right-3 top-3 -rotate-12 rounded-full border-2 border-[#c0483e]/70 px-2 py-2 text-center text-[10px] font-black leading-tight text-[#c0483e]/80">솔밭<br />11.13</span>
          {L.body.map((l, i) => <p key={i} className="text-[15px] leading-[28px]"><LetterLine text={l} /></p>)}
          <p className="mt-1 text-right text-[15px] leading-[28px]">— {L.from}</p>
          {L.ps && <p className="mt-2 text-[14px] font-bold leading-[28px] text-[#8a3a2a]">추신. {L.ps}</p>}
          <p className="mt-2 font-sans text-[11px] font-bold text-[#7a6a54]">소인: {L.postmark}</p>
        </div>
      )}
      {open && <button type="button" onClick={onDone} className="ms-press ms-fade-up relative flex items-center gap-2 rounded-full bg-[#e0a43a] px-6 py-3.5 text-[15px] font-black text-[#2b2118]">서재 문 앞으로 <ArrowRight size={18} /></button>}
    </div>
  );
}

export function DoorScene({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 overflow-y-auto px-5 py-4">
      <div className="pointer-events-none absolute inset-0"><Pic src={SCENE.door} eager className="h-full w-full object-cover opacity-70" /><div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,15,11,.2),rgba(20,15,11,.75)_55%,rgba(20,15,11,.95))]" /></div>
      <div className="h-6 shrink-0 min-[700px]:h-28" />
      <div className="relative flex w-full flex-col items-center gap-3">{children}</div>
    </div>
  );
}

// ── Notebook ────────────────────────────────────────────────────────────────────────────────────────────────────

export type CombineOutcome = { status: 'made' | 'again' | 'none' | 'slow'; id?: string };
// 조합 by numbers: every card has a number; each deduction waits as a sealed ??? card numbered with the sum of the two
// cards that open it. The combine bar adds the two picks up and only asks the server when the sum is an open ??? number,
// so a wrong pair is caught here (no penalty, no guessing against the server). Deduction cards never combine again.
export function Notebook({ clues, fresh, pins, sealed = [], combinable, onOpen, onCombine, canReport, onReport, peek, statements = [], onTalk, heard = [] }: {
  clues: Clue[]; fresh: string[]; pins: Record<string, CharId>; sealed?: Sealed[]; onOpen: (id: string) => void;
  /** Held cards still in an unmade combination (from the server). The 조합 picker shows only these, so a card whose
   *  combinations are all made drops out and the player can work by elimination. Unknown yet: show every card. */
  combinable?: string[];
  /** 진술 sheets reached so far; tapping a suspect on the board opens theirs. */
  statements?: StatementView[]; onTalk?: (who: CharId) => void;
  /** Statement lines already seen: a sheet with others gets a "새 진술" badge. */
  heard?: string[];
  /** 타임라인: which deduction conclusions are uncovered, and paying a hint to uncover one. */
  peek?: Peek;
  onCombine: (a: string, b: string) => Promise<CombineOutcome>;
  canReport: boolean; onReport: () => void;
}) {
  const ep = useEpisode();
  const [tab, setTab] = useState<'cards' | 'time' | 'combo' | 'board'>('cards');
  const [linking, setLinking] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const titleOf = (id: string) => clues.find((c) => c.id === id)?.title ?? id;
  const [target, setTarget] = useState<number | null>(null);
  const [filter, setFilter] = useState<CardFilterState>({ kind: null, who: null });
  const pickerRef = useRef<HTMLElement>(null);
  // choosing a ??? card brings the cards to pick from into view (they sit under the sealed grid)
  useEffect(() => { if (target !== null) window.setTimeout(() => pickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }, [target]);
  const pick = (id: string) => { play('tap'); setNote(null); setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p.slice(-1), id])); };
  const numOf = (id: string) => clues.find((c) => c.id === id)?.num ?? 0;
  const sum = picks.length === 2 ? numOf(picks[0]) + numOf(picks[1]) : null;
  const hit = sum !== null ? sealed.find((x) => x.n === sum && !x.made) : undefined;
  const madeNum = (n: number) => clues.find((c) => c.from && c.num === n);
  // the 조합 tab is a workbench: its cards are always picked, never opened, so the combine bar is always up there
  const picking = linking || tab === 'combo';
  // the combine bar: always up while linking on the 단서 tab; on the 조합 tab only once a card is picked, so it never hides the list
  const bar = linking || (tab === 'combo' && (picks.length > 0 || target !== null));
  const run = async () => {
    if (picks.length !== 2 || busy || !hit) return;
    setBusy(true);
    const r = await onCombine(picks[0], picks[1]);
    setBusy(false);
    if (r.status === 'made' || r.status === 'again') { setPicks([]); setLinking(false); setTarget(null); if (r.id) onOpen(r.id); return; }
    setNote(r.status === 'slow' ? { text: '잠깐, 천천히 다시.' } : { text: '두 단서는 이어지지 않는다 · +10초', bad: true });
  };
  const suspects = ep.characters.filter((c) => c.suspect);
  const made = clues.filter((c) => c.from);
  const pickable = [...clues.filter((c) => !c.from && (!combinable || combinable.includes(c.id)))].sort((p, q) => (p.num ?? 0) - (q.num ?? 0));
  // does the notebook hold two cards that add up to the ??? number at all? (only sums: never which pair is right)
  const reachable = (n: number) => { const ns = pickable.map((c) => c.num ?? 0); for (let a = 0; a < ns.length; a++) for (let b = a + 1; b < ns.length; b++) if (ns[a] + ns[b] === n) return true; return false; };
  const shown = clues.filter(passes(filter));
  const shownPickable = pickable.filter(passes(filter));
  const shut = sealed.filter((x) => !x.made).length;
  const noOf = (id: string) => clues.findIndex((c) => c.id === id) + 1;
  const tile = (c: Clue, tap: () => void) => <div key={c.id} className={`relative h-full rounded-2xl ${picking && picks.includes(c.id) ? 'ring-4 ring-[#b8292c]' : ''}`}>
    <ClueTile clue={c} no={noOf(c.id)} fresh={fresh.includes(c.id)} pinned={pins[c.id]} dim={linking && !!c.from} onOpen={tap} />
    {picking && picks.includes(c.id) && <span className="pointer-events-none absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#b8292c] text-[12px] font-black text-white">{picks.indexOf(c.id) + 1}</span>}
  </div>;
  // four tabs on a 360px phone: short labels (the board reads 용의자), 타임라인 right after the cards it is built from
  const unheard = (who: CharId) => statements.find((x) => x.who === who)?.lines.some((l) => !l.broken && !heard.includes(l.id)) ?? false;
  const boardNew = statements.some((x) => unheard(x.who));
  const TABS = { cards: `단서 ${clues.length}`, time: '타임라인', combo: `조합 ${made.length}/${sealed.length}`, board: '용의자' } as const;
  return (
    <div className="flex h-full flex-col">
      <div className="mx-3 mt-2 flex shrink-0 gap-1 rounded-2xl bg-black/30 p-1">
        {(['cards', 'time', 'combo', 'board'] as const).map((t) => <button key={t} type="button" onClick={() => { if (t !== tab) { setTab(t); setLinking(false); setPicks([]); setNote(null); setTarget(null); } play('tap'); }} aria-pressed={tab === t} className={`flex min-w-0 flex-1 items-center justify-center gap-0.5 whitespace-nowrap rounded-xl px-0.5 py-2.5 text-[13px] font-black tracking-tight transition ${tab === t ? 'bg-[#e0a43a] text-[#2b2118]' : 'text-[#f3e7d0]/65'}`}>{t === 'time' && <Clock size={13} strokeWidth={2.8} className="shrink-0" />}{t === 'combo' && <Puzzle size={13} strokeWidth={2.8} className="shrink-0" />}{TABS[t]}{t === 'board' && boardNew && <span className="ml-0.5 h-2 w-2 shrink-0 rounded-full bg-[#ff5a5a] ring-2 ring-[#1a1410]" aria-label="새 진술" />}</button>)}
      </div>
      <div className={`min-h-0 flex-1 overflow-y-auto px-3 pt-3 ${bar ? 'pb-[260px]' : 'pb-28'}`}>
        {tab === 'cards' ? (
          clues.length ? <>
            <button type="button" onClick={() => { setLinking(!linking); setPicks([]); setNote(null); play('tap'); }}
              className={`ms-press mb-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-black ${linking ? 'bg-[#b8292c] text-white' : 'bg-white/8 text-[#f3e7d0] ring-1 ring-[#b8292c]/60'}`}>
              🔗 {linking ? '번호를 더해 ??? 카드를 열 두 장을 고르세요' : '증거 조합 — 두 단서의 번호를 더해 ??? 카드 열기'}
            </button>
            <CardFilter cards={clues} value={filter} onChange={setFilter} />
            {shown.length ? <div className="grid grid-cols-2 gap-2.5">{shown.map((c) => tile(c, () => (linking && !c.from ? pick(c.id) : onOpen(c.id))))}</div>
              : <p className="rounded-2xl bg-white/5 py-8 text-center text-[12.5px] font-bold text-[#f3e7d0]/50">이 조건의 단서가 없어요.</p>}
          </>
            : <p className="py-16 text-center text-[13px] font-bold text-[#f3e7d0]/50">아직 모은 단서가 없어요. 서재를 둘러보세요.</p>
        ) : tab === 'time' ? (
          <Timeline clues={clues} fresh={fresh} onOpen={onOpen} peek={peek} />
        ) : tab === 'combo' ? (
          <div className="space-y-5">
            <section>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#ffd98a]"><Lock size={14} strokeWidth={2.8} />봉인된 추리 <span className="text-[#f3e7d0]/45">남은 {shut}장</span></h3>
              <p className="mb-2.5 text-[11.5px] font-bold leading-relaxed text-[#f3e7d0]/60">두 단서의 번호를 더하면 ??? 카드의 번호가 돼요. ??? 카드를 누른 뒤, 더해서 그 번호가 되는 두 장을 고르세요. 서재와 휴대폰이 열릴수록 ??? 카드가 늘어나요.</p>
              {sealed.length ? <div className="grid grid-cols-4 gap-1.5">
                {sealed.map((x) => {
                  const card = x.made ? madeNum(x.n) : undefined;
                  const on = target === x.n;
                  return <button key={x.n} type="button" aria-pressed={on} aria-label={x.made ? `${x.n}번 · ${card?.title ?? '열림'}` : `${x.n}번 봉인된 추리 · ${x.topic}`}
                    onClick={() => { if (x.made) { if (card) onOpen(card.id); return; } setTarget(on ? null : x.n); setPicks([]); setNote(null); play('flip'); }}
                    className={`ms-press relative flex aspect-[4/5] flex-col items-center justify-center overflow-hidden rounded-xl p-1 text-center shadow-[0_6px_14px_rgba(0,0,0,.35)] transition ${x.made ? 'bg-[#f9f2e4] text-[#2b2118]' : on ? 'bg-[#b8292c] text-white ring-4 ring-[#ffd98a]' : 'bg-[#2a1f18] text-[#f3e7d0] ring-1 ring-[#b8292c]/50 [background-image:repeating-linear-gradient(135deg,rgba(184,41,44,.12)_0_6px,transparent_6px_12px)]'}`}>
                    <span className={`font-mono text-[17px] font-black leading-none ${x.made ? 'text-[#b8292c]' : ''}`}>{x.n}</span>
                    {x.made ? <span className="mt-1 line-clamp-2 text-[9.5px] font-black leading-tight">{card?.title ?? '열림'}</span>
                      : <><span className="mt-0.5 text-[15px] font-black leading-none opacity-70">???</span><span className={`mt-1 max-w-full truncate rounded-full px-1.5 py-0.5 text-[9px] font-black ${on ? 'bg-white/20' : 'bg-white/10 text-[#ffd98a]'}`}>{x.topic}</span></>}
                    {x.made && <Check size={12} className="absolute right-1 top-1 text-[#2f9e6a]" strokeWidth={3} />}
                  </button>;
                })}
              </div> : <p className="rounded-2xl bg-white/5 py-8 text-center text-[12.5px] font-bold text-[#f3e7d0]/50">서재 문을 열면 ??? 카드가 나타나요.</p>}
            </section>
            {target !== null && <section ref={pickerRef} className="ms-fade-up scroll-mt-2">
              <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-black text-[#ffd98a]"><Puzzle size={14} strokeWidth={2.8} /><span className="font-mono">{target}</span> = ? + ? <span className="text-[#f3e7d0]/45">· 번호순</span></h3>
              {pickable.length > 0 && !reachable(target) && <p className="mb-2.5 break-keep rounded-2xl bg-[#e0a43a]/15 px-3 py-2.5 text-[12px] font-bold leading-relaxed text-[#ffd98a]">지금 노트의 단서로는 합이 {target}인 두 장을 만들 수 없어요. 아직 모으지 못한 단서가 있어요. 휴대폰 속 대화방이나 앱은 열어 본 화면의 단서만 노트에 들어와요.</p>}
              {pickable.length > 0 && <CardFilter cards={pickable} value={filter} onChange={setFilter} />}
              {shownPickable.length ? <div className="grid grid-cols-2 gap-2.5">{shownPickable.map((c) => tile(c, () => pick(c.id)))}</div>
                : pickable.length ? <p className="rounded-2xl bg-white/5 py-6 text-center text-[12.5px] font-bold text-[#f3e7d0]/50">이 조건의 단서가 없어요.</p>
                : <p className="rounded-2xl bg-white/5 py-6 text-center text-[12.5px] font-bold leading-relaxed text-[#f3e7d0]/55">아직 모으지 못한 단서가 있어요.<br />서재와 휴대폰을 더 살펴보세요.</p>}
            </section>}
            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-black text-[#ffd98a]"><Sparkles size={14} />조합으로 밝혀낸 것 <span className="text-[#f3e7d0]/45">{made.length}개</span></h3>
              {made.length ? <div className="space-y-2">{made.map((c) => <button key={c.id} type="button" onClick={() => onOpen(c.id)} className="ms-press block w-full rounded-2xl bg-[#f9f2e4] p-3 text-left text-[#2b2118] shadow-[0_6px_16px_rgba(0,0,0,.3)]">
                <span className="flex flex-wrap items-center gap-1 text-[11px] font-black text-[#b8292c]">
                  <span className="max-w-[40%] truncate rounded bg-white px-1.5 py-0.5 ring-1 ring-[#b8292c]/30">{numOf(c.from![0]) || ''} {titleOf(c.from![0])}</span>+<span className="max-w-[40%] truncate rounded bg-white px-1.5 py-0.5 ring-1 ring-[#b8292c]/30">{numOf(c.from![1]) || ''} {titleOf(c.from![1])}</span>{c.num && <span className="font-mono">= {c.num}</span>}
                </span>
                <span className="mt-1.5 flex items-start gap-1.5"><ArrowRight size={15} className="mt-0.5 shrink-0 text-[#b8292c]" /><span><b className="block text-[13.5px] leading-snug">{c.title}</b><span className="mt-0.5 block text-[11px] font-bold leading-snug text-[#2b2118]/55">{c.summary}</span></span></span>
              </button>)}</div>
                : <p className="rounded-2xl bg-white/5 py-6 text-center text-[12.5px] font-bold text-[#f3e7d0]/50">아직 연 ??? 카드가 없어요.</p>}
            </section>
          </div>
        ) : (
          <div className="rounded-[22px] p-3 shadow-inner ring-4 ring-[#5a3a22] [background:radial-gradient(circle_at_20%_30%,#c79a62_0_1px,transparent_1.5px)_0_0/7px_7px,radial-gradient(circle_at_70%_60%,#a87a45_0_1px,transparent_1.5px)_0_0/9px_9px,#b9894f]">
            <p className="mb-3 rounded-md bg-[#fbf6ec] px-3 py-2 text-[12px] font-bold text-[#2b2118]/70 shadow [transform:rotate(-.6deg)]">사진을 누르면 그 사람의 <b className="text-[#b8292c]">진술</b>을 들을 수 있어요. 단서 카드를 열고 <Pin size={11} className="inline text-[#b8292c]" /> 핀으로 붙이면 여기 실로 이어져요.</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-5">
              {suspects.map((s, i) => {
                const mine = clues.filter((c) => pins[c.id] === s.id);
                const sheet = statements.find((x) => x.who === s.id);
                const left = sheet ? sheet.lines.filter((l) => !l.broken).length : 0;
                return <div key={s.id} className="relative">
                  {/* the red thread from the photo down through every pinned card */}
                  {mine.length > 0 && <span className="absolute left-1/2 top-16 w-[2px] -translate-x-1/2 bg-[#b8292c] shadow-[0_1px_1px_rgba(0,0,0,.4)]" style={{ height: `${mine.length * 34 + 52}px` }} />}
                  <button type="button" disabled={!sheet} onClick={() => sheet && onTalk?.(s.id)} aria-label={sheet ? `${s.name} 진술 듣기` : `${s.name} · 아직 진술 없음`}
                    className="ms-press relative mx-auto block w-[118px] bg-[#fdfaf3] p-1.5 pb-5 text-left shadow-[0_6px_12px_rgba(0,0,0,.35)] disabled:cursor-default" style={{ transform: `rotate(${[-3, 2.5, -1.5, 3][i % 4]}deg)` }}>
                    <span className="absolute left-1/2 top-[-5px] h-3 w-3 -translate-x-1/2 rounded-full bg-[#c0392b] shadow-[0_2px_2px_rgba(0,0,0,.5)] ring-1 ring-[#7a1f17]" />
                    <div className="overflow-hidden bg-[#d9d2c4]" style={{ background: `linear-gradient(160deg, ${s.color}55, #2a2520)` }}><Portrait id={s.id} size={106} expr={mine.length >= 3 ? 'nervous' : 'neutral'} /></div>
                    <p className="mt-1 text-center font-mono text-[11px] font-black text-[#2b2118]">{s.name}</p>
                    {sheet && <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#b8292c] px-2 py-0.5 text-[10px] font-black text-white shadow">진술{left ? ` ${left}` : ' ✓'}</span>}
                    {sheet && unheard(s.id) && <span className="ms-pop absolute -right-2 -top-2 rounded-full bg-[#ff5a5a] px-1.5 py-0.5 text-[10px] font-black text-white shadow ring-2 ring-[#fdfaf3]">새 진술</span>}
                  </button>
                  <p className="relative mx-auto mt-1.5 w-fit rounded-sm bg-[#fbf6ec] px-1.5 text-center text-[10.5px] font-bold leading-snug text-[#2b2118]/80 shadow-sm">{s.role}{s.age ? ` · ${s.age}` : ''}</p>
                  <div className="relative mt-2 space-y-1.5">
                    {mine.map((c, j) => <button key={c.id} type="button" onClick={() => onOpen(c.id)} className="ms-press relative block w-full bg-[#fbf6ec] px-2 py-1.5 text-left text-[11px] font-black leading-tight text-[#2b2118] shadow-[0_3px_6px_rgba(0,0,0,.3)]" style={{ transform: `rotate(${j % 2 ? 1.2 : -1}deg)` }}>
                      <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#2f74b5] ring-1 ring-black/30" />{c.title}
                    </button>)}
                  </div>
                </div>;
              })}
            </div>
            <div className="mt-5 flex justify-center gap-4 rounded-md bg-[#fbf6ec]/90 p-2 shadow">{ep.characters.filter((c) => !c.suspect).map((c) => <div key={c.id} className="flex items-center gap-2"><span className="overflow-hidden rounded-md" style={{ background: `${c.color}44` }}><Portrait id={c.id} size={44} expr="smile" /></span><span><b className="block text-[12.5px] text-[#2b2118]">{c.name}</b><span className="text-[10.5px] text-[#2b2118]/60">{c.role}</span></span></div>)}</div>
          </div>
        )}
      </div>
      {bar && <div className="fixed inset-x-0 bottom-[150px] z-[76] flex justify-center px-4">
        <div className={`w-full max-w-[420px] rounded-2xl bg-[#140f0b]/95 p-3 ring-1 ring-[#b8292c]/60 backdrop-blur ${note?.bad ? 'ms-shake' : ''}`}>
          <p className="flex items-center justify-center gap-1.5 text-center text-[13px] font-black text-[#f3e7d0]">
            <span className="flex max-w-[38%] items-center gap-1 truncate rounded bg-white/10 px-2 py-1">{picks[0] ? <><b className="font-mono text-[#ffd98a]">{numOf(picks[0])}</b><span className="truncate">{titleOf(picks[0])}</span></> : '단서 1'}</span>+
            <span className="flex max-w-[38%] items-center gap-1 truncate rounded bg-white/10 px-2 py-1">{picks[1] ? <><b className="font-mono text-[#ffd98a]">{numOf(picks[1])}</b><span className="truncate">{titleOf(picks[1])}</span></> : '단서 2'}</span>
            =<b className="font-mono text-[15px] text-[#ffd98a]">{sum ?? (target ?? '?')}</b>
          </p>
          <p className={`mt-1 text-center text-[12px] font-black ${note?.bad || (sum !== null && !hit) ? 'text-[#ff9a9a]' : 'text-[#f3e7d0]/70'}`}>
            {note ? note.text : sum === null ? (target !== null ? `더해서 ${target}이 되는 두 장을 고르세요` : '두 장을 고르면 번호를 더해 봐요') : hit ? `${hit.n}번 ??? 카드와 맞아요` : target !== null && sum !== target ? `${sum} — ${target}이 아니에요` : `${sum}번 ??? 카드는 없어요`}
          </p>
          <button type="button" disabled={!hit || busy} onClick={run} className="ms-press mt-2 w-full rounded-xl bg-[#b8292c] py-3 text-[14px] font-black text-white disabled:opacity-35">{hit ? `${hit.n}번 ??? 열기` : '조합하기'}</button>
        </div>
      </div>}
      <div className="pointer-events-none fixed inset-x-0 bottom-[76px] z-[75] flex justify-center px-4">
        <button type="button" disabled={!canReport} onClick={onReport} className="ms-press pointer-events-auto flex w-full max-w-[420px] items-center justify-center gap-2 rounded-2xl bg-[#d0473f] py-4 text-[16px] font-black text-white shadow-[0_12px_30px_rgba(208,71,63,.45)] disabled:bg-[#5a4a40] disabled:text-white/50 disabled:shadow-none">
          <Siren size={19} />{canReport ? '신고하기 — 범인을 지목한다' : '휴대폰을 열면 신고할 수 있어요'}
        </button>
      </div>
    </div>
  );
}

/** The big card, flipped in, with pin buttons. */
export function ClueViewer({ clue, no, pinned, onPin, onClose, titleOf, extra }: { clue: Clue; no?: number; pinned?: CharId; onPin: (who: CharId | null) => void; onClose: () => void; titleOf?: (id: string) => string; extra?: ReactNode }) {
  const suspects = useEpisode().characters.filter((c) => c.suspect);
  const order = [...suspects].sort((a, b) => Number(clue.about.includes(b.id)) - Number(clue.about.includes(a.id)));
  return (
    <div className="fixed inset-0 z-[95] flex flex-col items-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="ms-card-flip my-auto w-full max-w-[400px]" onClick={(e) => e.stopPropagation()}>
        <div className={`${extra ? 'max-h-[44dvh]' : 'max-h-[66dvh]'} overflow-y-auto rounded-[18px]`}><ClueFace clue={clue} no={no} titleOf={titleOf} /></div>
        {extra}
        <div className="mt-3 rounded-2xl bg-[#231a14] p-3 ring-1 ring-white/10">
          <p className="mb-2 flex items-center gap-1 text-[12px] font-black text-[#f3e7d0]/70"><Pin size={12} />누구에 관한 단서일까? 핀으로 붙이기</p>
          <div className="grid grid-cols-4 gap-2">{order.map((s) => <button key={s.id} type="button" onClick={() => { onPin(pinned === s.id ? null : s.id); play('tap'); buzz(8); }}
            className={`ms-press flex flex-col items-center rounded-2xl p-1.5 ${pinned === s.id ? 'bg-[#e0a43a] text-[#2b2118]' : 'bg-white/5 text-[#f3e7d0]'}`}>
            <Portrait id={s.id} size={40} expr={pinned === s.id ? 'nervous' : 'neutral'} /><span className="mt-0.5 text-[10.5px] font-black">{s.name}</span></button>)}</div>
        </div>
        <button type="button" onClick={onClose} className="mt-3 w-full rounded-2xl bg-white/10 py-3.5 text-[14px] font-black text-white">닫기</button>
      </div>
    </div>
  );
}

/**
 * 결정적 증거, step 1: on the 유서 card once the phone is open, the player writes the two words the author would never
 * have got wrong (checked on the server, lock 'forgery'). The 감정 card it opens is then matched against each suspect's
 * own writing in the notebook (step 2, a deduction).
 */
/** The 유서 감정, step by step (what to do, never which words). */
const FORGERY_STEPS = [
  '유서를 작가가 직접 쓴 다른 글과 견주어, 작가라면 틀리지 않았을 낱말 두 개를 찾는다.',
  '두 낱말을 유서에 적힌 그대로 넣으면 감정 카드가 나온다.',
  '감정 카드를 용의자들이 직접 쓴 글과 조합해, 유서를 쓴 손을 찾는다.',
];
export function ForgeryPanel({ solved, wrongs, onSubmit, onHint }: { solved: boolean; wrongs: number; onSubmit: (code: string) => Promise<LockFeedback>; onHint: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3 rounded-2xl bg-[#1d1511] p-3 ring-1 ring-[#b8292c]/50">
      <p className="flex items-center gap-1.5 text-[12px] font-black tracking-wide text-[#ff9a8a]"><FileSearch size={14} />결정적 증거 · 유서 감정</p>
      {solved ? <>
          <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-[#8ff0c0]">감정을 마쳤다. 이제 이 유서를 쓴 손을 찾을 차례. 감정 카드를 용의자의 글과 맞대 보세요.</p>
          <p className="mt-1.5 break-keep text-[12px] font-bold leading-relaxed text-[#f3e7d0]/65">용의자가 직접 쓴 글은 휴대폰 속 대화에 있어요. 대화방을 열어 본 글만 사건 노트에 들어오니, 아직 열지 않은 방이 있다면 열어 보세요. 그다음 「조합」 탭에서 감정 카드와 맞춰요.</p>
        </>
        : !open ? <>
          <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-[#f3e7d0]/80">정말 작가가 쓴 글일까? 작가라면 틀리지 않았을 낱말이 있다.</p>
          <ol className="mt-2 space-y-1">{FORGERY_STEPS.map((t, i) => <li key={t} className="flex gap-2 text-[12px] font-bold leading-snug text-[#f3e7d0]/70"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#b8292c]/60 text-[10.5px] font-black text-white">{i + 1}</span>{t}</li>)}</ol>
          <div className="mt-2.5 flex gap-2">
            <button type="button" onClick={() => { setOpen(true); play('flip'); }} className="ms-press flex-1 rounded-xl bg-[#b8292c] py-3 text-[13.5px] font-black text-white">틀린 글자를 짚는다</button>
            <button type="button" onClick={onHint} className="ms-press shrink-0 rounded-xl bg-white/10 px-3 text-[12px] font-black text-[#ffd98a]">힌트 <span className="text-[#8ff0c0]">① 무료</span></button>
          </div>
        </> : <div className="ms-fade-up mt-2">
          <CodeLock spec={LOCK.forgery} wrongs={wrongs} onSubmit={onSubmit} />
          <button type="button" onClick={onHint} className={`mx-auto block rounded-full bg-white/10 px-4 py-2 text-[12px] font-black text-[#ffd98a] ${wrongs >= 2 ? 'animate-pulse ring-2 ring-[#ffd98a]' : ''}`}>힌트 보기 <span className="text-[#8ff0c0]">· ① 무료</span></button>
        </div>}
    </div>
  );
}

/** "새 단서" toast: a small card that slides in at the top and flies to the notebook. */
export function NewClueToast({ clue, bonus }: { clue: Clue; bonus?: boolean }) {
  return (
    <div className="ms-toast pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),10px)] z-[110] flex justify-center px-4">
      <div className="flex w-full max-w-[380px] items-center gap-3 rounded-2xl bg-[#f9f2e4] p-3 text-[#2b2118] shadow-[0_14px_40px_rgba(0,0,0,.5)] ring-2 ring-[#e0a43a]">
        <span className="ms-card-spin flex h-11 w-9 shrink-0 items-center justify-center rounded-md bg-[#e0a43a] text-white shadow"><Search size={16} /></span>
        <div className="min-w-0"><p className="text-[11px] font-black text-[#d0473f]">{bonus ? '숨은 단서 발견 · 돋보기 +1' : '새 단서'}</p><p className="truncate text-[14px] font-black">{clue.title}</p></div>
        {bonus && <Sparkles className="ml-auto shrink-0 text-[#e0a43a]" size={20} />}
      </div>
    </div>
  );
}

// ── Hints ───────────────────────────────────────────────────────────────────────────────────────────────────────

const TARGET_NAME: Partial<Record<HintTarget, string>> = { door: '서재 문', lockbox: '책 속 금고', phone: '휴대폰 패턴', map: '지도', parking: '바로주차', album: '숨긴 앨범', vault: '보안 폴더', scrap: '스크랩 ★', seadoor: '바다문 ●○', laptop: '노트북 ☆', proof99: '99번 ◇', floor: '바닥 금고', warning: '잠긴 메모', forgery: '유서 감정', decisive: '결정적 증거', testimony: '진술 · 모순', report: '신고 (추리)' };

export function HintSheet({ target, setTarget, open, texts, tokens, member, pieces, busy, error, onBuy, onClose }: {
  target: HintTarget; setTarget: (t: HintTarget) => void; open: HintTarget[]; texts: string[]; tokens: number; member: boolean; pieces: number | null;
  busy: boolean; error: string | null; onBuy: (tier: number, pay: 'token' | 'piece') => void; onClose: () => void;
}) {
  const { id: episode, LOCK: locks, hintFree } = useEpisode();
  // EP.1's chips have their own short names; a later episode names a target by its lock's title
  const nameOf = (t: HintTarget) => (episode === 'ep1' ? TARGET_NAME[t] : locks[t]?.title ?? (t === 'report' ? '신고' : t === 'testimony' ? '진술' : t));
  const next = texts.length + 1;
  const free = locks[target]?.freeHints ?? hintFree[target] ?? 0;
  const costOf = (tier: number) => (tier <= free ? 0 : tier);
  const cost = costOf(next);
  const short = Math.max(0, cost - tokens);
  return (
    <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="ms-sheet w-full max-w-[460px] rounded-t-[28px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-[#f3e7d0] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" />
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[17px] font-black"><Lightbulb size={18} className="text-[#ffd56a]" />힌트</p>
          <Magnifiers n={tokens} />
        </div>
        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">{open.map((t) => <button key={t} type="button" onClick={() => setTarget(t)} className={`shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-black ${t === target ? 'bg-[#e0a43a] text-[#2b2118]' : 'bg-white/8 text-[#f3e7d0]/70 ring-1 ring-white/10'}`}>{nameOf(t)}</button>)}</div>
        <ol className="mt-3 space-y-2">
          {[1, 2, 3].map((tier) => {
            const got = texts[tier - 1];
            return <li key={tier} className={`rounded-2xl p-3.5 ${got ? 'bg-[#f9f2e4] text-[#2b2118]' : 'bg-white/5 ring-1 ring-white/10'}`}>
              <p className={`flex items-center justify-between text-[12px] font-black ${got ? 'text-[#8a5c12]' : 'text-[#f3e7d0]/60'}`}>
                <span>{['①', '②', '③'][tier - 1]} {['어디를 볼까', '무엇을 할까', '정답'][tier - 1]}</span><span>{costOf(tier) ? `돋보기 ${tier}개` : '무료'}</span>
              </p>
              {got ? <p className="ms-fade-up mt-1 text-[14px] font-bold leading-relaxed">{got}</p> : tier === next ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" disabled={busy || short > 0} onClick={() => onBuy(tier, 'token')} className="ms-press flex-1 rounded-xl bg-[#e0a43a] py-3 text-[13.5px] font-black text-[#2b2118] disabled:opacity-35">{cost ? `돋보기 ${cost}개로 보기` : '무료로 보기'}</button>
                  {short > 0 && (member ? <button type="button" disabled={busy || (pieces !== null && pieces < short)} onClick={() => onBuy(tier, 'piece')} className="ms-press flex-1 rounded-xl bg-white/10 py-3 text-[13px] font-black text-white ring-1 ring-white/20 disabled:opacity-35">모자란 {short}개를 피스 {short}개로{pieces !== null ? ` (보유 ${pieces})` : ''}</button>
                    : <p className="w-full text-[11.5px] font-bold text-[#f3e7d0]/55">돋보기가 모자라요. 잠금을 풀거나 숨은 단서를 찾으면 늘어나요. (로그인하면 피스로 살 수 있어요)</p>)}
                </div>
              ) : <p className="mt-1 text-[12px] text-[#f3e7d0]/35">앞 단계를 먼저 보세요</p>}
            </li>;
          })}
        </ol>
        {error && <p className="mt-2 text-center text-[12px] font-black text-[#ff9a9a]">{error}</p>}
        <p className="mt-3 text-center text-[11px] font-bold text-[#f3e7d0]/45">남은 돋보기는 하나에 50점. 힌트 없이 풀수록 점수가 높아요.</p>
      </div>
    </div>
  );
}

export function Magnifiers({ n }: { n: number }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-[13px] font-black text-[#ffd98a] ring-1 ring-[#ffd98a]/30"><Search size={14} strokeWidth={3} />{n}</span>;
}

// ── Report (신고) ────────────────────────────────────────────────────────────────────────────────────────────────
// Ace Attorney style: every answer needs evidence from the notebook. The server judges both, using only cards this
// run actually holds, so an answer cannot be guessed into the true ending.

type Draft = Partial<ReportAnswers> & { evidence?: Evidence };
type Step = 'nature' | 'culprit' | 'motive' | 'place' | 'drawer' | 'confirm';
const QUESTIONS: Record<Exclude<Step, 'confirm'>, { q: string; slots: number; label: string; need?: string }> = {
  nature: { q: '작가에게 무슨 일이 일어났는가?', slots: 2, label: '사건의 성격' },
  culprit: { q: '이 일을 꾸민 사람은 누구인가?', slots: 1, label: '범인', need: '결정적 증거 1장 · 정황만으로는 못 박을 수 없다' },
  motive: { q: '왜 그랬는가?', slots: 1, label: '동기' },
  place: { q: '작가는 지금 어디에 있는가?', slots: 1, label: '장소' },
  drawer: { q: '보너스: 서재 서랍을 억지로 연 사람은?', slots: 1, label: '보너스 · 서랍' },
};

/** The two things the 계획 answer claims, one card for each (the order does not matter). */
const NATURE_SLOTS = ['자살이 아니라는 근거', '미리 꾸민 계획이라는 근거'];

/** picks: per field, the held cards the server offers for it (ms_picks); a field without a list offers every card.
 *  decisive: the 결정적 증거 deduction's id. The soft warnings below use only what the screen already says (the culprit
 *  needs the 결정적 증거; one card cannot fill both slots): never whether a card is right. */
export function Report({ clues, picks, decisive, draft, setDraft, onSubmit, onBack, busy, onHint }: { clues: Clue[]; picks?: Partial<Record<Exclude<Step, 'confirm'>, string[]>> | null; decisive?: string; draft: Draft; setDraft: (d: Draft) => void; onSubmit: () => void; onBack: () => void; busy: boolean; onHint: () => void }) {
  const R = EPISODE.report;
  const short = draft.nature === 'lost' || draft.nature === 'suicide';
  const order: Step[] = short ? ['nature', 'confirm'] : ['nature', 'culprit', 'motive', 'place', 'drawer', 'confirm'];
  const [i, setI] = useState(0);
  const [picker, setPicker] = useState<{ key: Exclude<Step, 'confirm'>; slot: number } | null>(null);
  const step = order[Math.min(i, order.length - 1)];
  const ev = draft.evidence ?? {};
  const titleOf = (id?: string) => clues.find((c) => c.id === id)?.title;
  const slotIds = (k: Exclude<Step, 'confirm'>): (string | undefined)[] => (k === 'nature' ? [ev.nature?.[0], ev.nature?.[1]] : [ev[k] as string | undefined]);
  const setEvidence = (k: Exclude<Step, 'confirm'>, slot: number, id: string | undefined) => {
    const next: Evidence = { ...ev };
    if (k === 'nature') { const n = [ev.nature?.[0] ?? '', ev.nature?.[1] ?? '']; n[slot] = id ?? ''; next.nature = n; } else next[k] = id;
    setDraft({ ...draft, evidence: next });
  };
  const opts = step === 'nature' ? R.nature : step === 'confirm' ? [] : R[step];
  const answer = step === 'confirm' ? undefined : (draft[step] as string | undefined);
  const filled = step === 'confirm' || slotIds(step).every(Boolean);
  const canNext = step === 'confirm' || (!!answer && filled);
  const pick = (id: string) => { setDraft({ ...draft, [step]: id }); play('tap'); buzz(10); };
  const offered = (k: Exclude<Step, 'confirm'>) => { const ids = picks?.[k]; return ids ? clues.filter((c) => ids.includes(c.id)) : clues; };
  const slotName = (k: Exclude<Step, 'confirm'>, slot: number) => (k === 'nature' && draft.nature === 'plan' ? NATURE_SLOTS[slot] : undefined);
  const hasDecisive = !!decisive && clues.some((c) => c.id === decisive);
  const warnOf = (k: Exclude<Step, 'confirm'>): string | null => {
    if (k === 'culprit' && decisive && draft.culprit) {
      if (!hasDecisive) return '아직 결정적 증거를 찾지 못했어요. 이 증거만으로는 부족할 수 있어요.';
      if (ev.culprit && ev.culprit !== decisive) return '이 증거만으로는 부족할 수 있어요. 범인 칸에는 결정적 증거가 필요해요.';
    }
    if (k === 'nature' && ev.nature?.[0] && ev.nature[0] === ev.nature[1]) return '같은 증거를 두 칸에 낼 수는 없어요.';
    return null;
  };
  const pickerClues = picker ? offered(picker.key) : [];
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 px-3 pt-2">
        <button type="button" onClick={() => (i ? setI(i - 1) : onBack())} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10" aria-label="뒤로"><ChevronLeft /></button>
        <div className="flex flex-1 gap-1">{order.map((_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${k <= i ? 'bg-[#d0473f]' : 'bg-white/15'}`} />)}</div>
        <button type="button" onClick={onHint} className="flex h-11 items-center gap-1 rounded-full bg-white/10 px-3 text-[12px] font-black text-[#ffd98a]"><Lightbulb size={14} />힌트</button>
      </div>
      {step !== 'confirm' ? (
        <div key={step} className="ms-fade-up min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">
          <p className="text-[11px] font-black tracking-[0.2em] text-[#d0473f]">신고 · {QUESTIONS[step].label}</p>
          <h2 className="mt-1 text-[21px] font-black leading-snug text-[#f3e7d0]">{QUESTIONS[step].q}</h2>
          {step === 'culprit' && draft.culprit && REACT[draft.culprit] && <div key={draft.culprit} className="ms-fade-up mt-3 flex items-end gap-2 rounded-3xl bg-black/30 p-2 pr-3 ring-1 ring-white/10">
            <span className="ms-shake shrink-0"><Portrait id={draft.culprit as CharId} expr={REACT[draft.culprit].expr} size={88} /></span>
            <p className="mb-2 rounded-2xl rounded-bl-md bg-[#f9f2e4] px-3 py-2 text-[13px] font-bold leading-snug text-[#2b2118]">{REACT[draft.culprit].line}</p>
          </div>}
          {(step === 'culprit' || step === 'drawer') ? (
            <div className="mt-4 grid grid-cols-2 gap-3">{opts.map((o) => { const on = answer === o.id; return (
              <button key={o.id} type="button" onClick={() => pick(o.id)} className={`ms-press relative overflow-hidden rounded-3xl p-2 pb-3 text-center ${on ? 'bg-[#f9f2e4] text-[#2b2118] ring-4 ring-[#d0473f]' : 'bg-white/5 text-[#f3e7d0] ring-1 ring-white/10'} ${o.who ? '' : 'col-span-2 py-4'}`}>
                {o.who && <span className="mx-auto block w-fit rounded-2xl" style={{ background: `${CHAR[o.who].color}2a` }}><Portrait id={o.who} expr={on ? 'nervous' : 'neutral'} size={104} /></span>}
                <span className="mt-1 block text-[14px] font-black">{o.label}</span>
                {on && <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#d0473f] text-white"><Check size={16} strokeWidth={3} /></span>}
              </button>); })}</div>
          ) : (
            <div className="mt-4 space-y-2">{opts.map((o) => { const on = answer === o.id; return (
              <button key={o.id} type="button" onClick={() => pick(o.id)} className={`ms-press flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ${on ? 'bg-[#f9f2e4] text-[#2b2118] ring-4 ring-[#d0473f]' : 'bg-white/5 text-[#f3e7d0] ring-1 ring-white/10'}`}>
                {step === 'place' && <span className="h-14 w-20 shrink-0 overflow-hidden rounded-xl"><PlaceThumb id={o.id} /></span>}
                <span className="min-w-0 flex-1"><b className="block text-[15px] leading-snug">{o.label}</b>{o.sub && <span className={`text-[12px] font-bold ${on ? 'text-[#2b2118]/55' : 'text-[#f3e7d0]/50'}`}>{o.sub}</span>}</span>
                {on && <Check className="shrink-0 text-[#d0473f]" strokeWidth={3} />}
              </button>); })}</div>
          )}
          {/* evidence slots */}
          <div className="mt-5 rounded-3xl bg-[#1d1511] p-3 ring-1 ring-[#b8292c]/40">
            <p className="mb-2 text-[12px] font-black tracking-wide text-[#ff9a8a]">근거 제시 · {QUESTIONS[step].need ?? `사건 노트에서 ${QUESTIONS[step].slots}장`}</p>
            <div className="space-y-2">{slotIds(step).map((id, k) => (
              <button key={k} type="button" onClick={() => { setPicker({ key: step, slot: k }); play('flip'); }}
                className={`ms-press flex w-full items-center gap-2 rounded-2xl p-3 text-left text-[13.5px] font-black ${id ? 'bg-[#f9f2e4] text-[#2b2118]' : 'border border-dashed border-[#f3e7d0]/30 text-[#f3e7d0]/60'}`}>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#b8292c] text-[11px] text-white">{k + 1}</span>
                <span className="min-w-0 flex-1 truncate">{slotName(step, k) && <span className={`block text-[10.5px] font-black ${id ? 'text-[#b8292c]' : 'text-[#ff9a8a]'}`}>{slotName(step, k)}</span>}{id ? titleOf(id) ?? id : '증거물을 고르세요'}</span>
              </button>))}</div>
            {step === 'nature' && draft.nature === 'plan' && <p className="mt-2 break-keep text-[11.5px] font-bold leading-snug text-[#f3e7d0]/55">이 답은 두 가지를 말해요. 스스로 떠난 게 아니라는 것, 그리고 누군가 미리 꾸몄다는 것. 칸마다 그 하나를 보여 주는 증거를 내세요.</p>}
            {warnOf(step) && <p key={warnOf(step)} className="ms-fade-up mt-2 flex items-start gap-1.5 rounded-xl bg-[#e0a43a]/15 px-3 py-2 text-[12px] font-bold leading-snug text-[#ffd98a]"><Lightbulb size={14} className="mt-0.5 shrink-0" />{warnOf(step)}</p>}
          </div>
        </div>
      ) : (
        <div className="ms-fade-up min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4 text-[#f3e7d0]">
          <p className="text-[11px] font-black tracking-[0.2em] text-[#d0473f]">최종 확인</p>
          <h2 className="mt-1 text-[22px] font-black">이대로 신고할까요?</h2>
          <div className="mt-4 space-y-2">{order.filter((k): k is Exclude<Step, 'confirm'> => k !== 'confirm').map((k, n) => {
            const list = k === 'nature' ? R.nature : R[k];
            const label = list.find((o) => o.id === draft[k])?.label;
            return <button key={k} type="button" onClick={() => setI(n)} className="w-full rounded-2xl bg-white/5 p-3 text-left ring-1 ring-white/10">
              <span className="text-[11.5px] font-bold text-[#f3e7d0]/55">{QUESTIONS[k].label}</span>
              <span className="block text-[14px] font-black">{label ?? (k === 'drawer' ? '건너뜀' : '—')}</span>
              <span className="mt-1 flex flex-wrap gap-1">{slotIds(k).filter(Boolean).map((id, j) => <span key={`${id}-${j}`} className="rounded bg-[#b8292c]/25 px-1.5 py-0.5 text-[11px] font-black text-[#ffb3a8]">📎 {titleOf(id)}</span>)}</span>
              {warnOf(k) && <span className="mt-1.5 flex items-start gap-1 text-[11.5px] font-bold leading-snug text-[#ffd98a]"><Lightbulb size={12} className="mt-0.5 shrink-0" />{warnOf(k)}</span>}
            </button>;
          })}</div>
          <p className="mt-3 text-[12px] font-bold text-[#f3e7d0]/50">신고는 한 번뿐이에요. 고른 답과 근거에 따라 결말이 달라집니다.</p>
        </div>
      )}
      <div className="shrink-0 px-4 pb-[max(env(safe-area-inset-bottom),14px)] pt-2">
        {step !== 'confirm' ? <div className="flex gap-2">
          {step === 'drawer' && <button type="button" onClick={() => { setDraft({ ...draft, drawer: undefined, evidence: { ...ev, drawer: undefined } }); setI(i + 1); }} className="rounded-2xl bg-white/10 px-4 text-[13px] font-black text-[#f3e7d0]">건너뛰기</button>}
          <button type="button" disabled={!canNext} onClick={() => { setI(i + 1); play('flip'); }} className="ms-press flex-1 rounded-2xl bg-[#e0a43a] py-4 text-[16px] font-black text-[#2b2118] disabled:opacity-35">다음</button>
        </div>
          : <button type="button" disabled={busy || !draft.nature} onClick={() => { play('stamp'); buzz([40, 30, 120]); onSubmit(); }} className="ms-press flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d0473f] py-4 text-[17px] font-black text-white shadow-[0_12px_30px_rgba(208,71,63,.45)] disabled:opacity-40"><Siren size={20} />이 추리로 신고한다</button>}
      </div>
      {picker && <div className="fixed inset-0 z-[96] flex items-end justify-center bg-black/75" onClick={() => setPicker(null)}>
        <div className="ms-sheet max-h-[78dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)]" onClick={(e) => e.stopPropagation()}>
          <p className="mb-1 text-[16px] font-black text-[#f3e7d0]">📎 근거로 낼 증거물 · {QUESTIONS[picker.key].label} {picker.slot + 1}{slotName(picker.key, picker.slot) ? <span className="block text-[12.5px] text-[#ff9a8a]">{slotName(picker.key, picker.slot)}</span> : null}</p>
          {picks?.[picker.key] && <p className="mb-3 text-[12px] font-bold text-[#f3e7d0]/55">{QUESTIONS[picker.key].label}에 관련된 증거만 모았어요. 모두 맞는 증거는 아니에요.</p>}
          {pickerClues.length ? <div className="grid grid-cols-2 gap-2.5">{pickerClues.map((c, n) => <ClueTile key={c.id} clue={c} no={n + 1} onOpen={() => { setEvidence(picker.key, picker.slot, c.id); setPicker(null); play('tap'); }} />)}</div>
            : <p className="py-10 text-center text-[13px] text-[#f3e7d0]/55">{picks?.[picker.key] ? '이 주제의 증거를 아직 모으지 못했어요.' : '모은 단서가 없어요.'}</p>}
          {slotIds(picker.key)[picker.slot] && <button type="button" onClick={() => { setEvidence(picker.key, picker.slot, undefined); setPicker(null); }} className="mt-3 w-full rounded-2xl bg-white/10 py-3 text-[13px] font-black text-[#f3e7d0]">이 칸 비우기</button>}
        </div>
      </div>}
    </div>
  );
}

/** A turning point: one line, full screen, on black, until tapped. */
export function MomentCutIn({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <button type="button" onClick={onClose} className="ms-cutin fixed inset-0 z-[118] flex flex-col items-center justify-center bg-[#07050a]/95 px-8 text-center" aria-label="계속">
      <span className="ms-cutin-strip mb-6 h-px w-40 bg-[#b8292c]" />
      <p className="ms-cutin-line break-keep text-[24px] font-black leading-relaxed text-[#fff1e6] [text-shadow:0_0_24px_rgba(184,41,44,.6)]">{text}</p>
      <span className="mt-8 text-[11px] font-black tracking-[0.3em] text-white/40">눌러서 계속</span>
    </button>
  );
}

function PlaceThumb({ id }: { id: string }) {
  const art: Record<string, ArtId> = { airport: 'lounge', store: 'convenience', seaside: 'seaside-house' };
  if (art[id]) return <PhotoArt art={art[id]} className="h-full w-full" />;
  return <svg viewBox="0 0 80 56" className="h-full w-full" aria-hidden><rect width="80" height="56" fill="#cfe8c0" /><path d="M0 44 C20 36 40 50 80 40 L80 56 L0 56Z" fill="#8fbf6a" /><path d="M10 56 C24 44 44 44 60 30 C66 26 72 26 80 24" fill="none" stroke="#e8d6aa" strokeWidth="5" />{[[8, 8], [28, 4], [52, 10], [66, 2]].map(([x, y]) => <path key={x} d={`M${x + 6} ${y} L${x} ${y + 20} L${x + 12} ${y + 20}Z`} fill="#2f6b4a" />)}</svg>;
}

/** What each suspect blurts out when pointed at (no answers in it). */
const REACT: Record<string, { expr: Expr; line: string }> = {
  jaemin: { expr: 'shock', line: '저요? 삼촌을요? 저… 그날 밤엔 택시 타고 집에 갔다고요!' },
  mikyung: { expr: 'angry', line: '전 그 시간에 공항에 있었어요. 원고 때문에 사람을 데려가요?' },
  haneul: { expr: 'sad', line: '새벽 내내 라이브 중이었는데요… 312명이 봤어요.' },
  no: { expr: 'nervous', line: '…제가요? 저는 그냥 관리인일 뿐인데요.' },
};

// ── Ending ──────────────────────────────────────────────────────────────────────────────────────────────────────

export function EndingPlayer({ result, onDone }: { result: MsResult; onDone: () => void }) {
  const { id: episode, CHAR: people } = useEpisode();
  const scenes: EndingScene[] = useMemo(() => {
    // EP.2 puts the bonus scene (or the scene for a bonus missed) among the scenes, before 「그 후」; EP.1 plays it last
    const at = result.script.bonusAt;
    const extra = result.bonus_script ?? (at !== undefined ? result.script.nobonus : undefined);
    const all = at !== undefined
      ? [...result.script.scenes.slice(0, at), ...(extra ? [extra] : []), ...result.script.scenes.slice(at)]
      : [...result.script.scenes, ...(result.bonus_script ? [result.bonus_script] : [])];
    // EP.1's BAD END opens on whoever was wrongly accused (its one scene is written for any of them; later episodes
    // write each wrong ending for its own person)
    const who = result.answers?.culprit as CharId | null | undefined;
    if (result.ending !== 'bad' || !who || !people[who]?.suspect || !all[0]?.cast?.length || episode !== 'ep1') return all;
    return [{ ...all[0], cast: all[0].cast.map((c) => ({ ...c, id: who })) }, ...all.slice(1)];
  }, [result, people, episode]);
  const [i, setI] = useState(0);
  const [line, setLine] = useState(0);
  const sc = scenes[i];
  const advance = () => {
    play('tap');
    if (line + 1 < sc.lines.length) setLine(line + 1);
    else if (i + 1 < scenes.length) { setI(i + 1); setLine(0); play('whoosh'); }
    else onDone();
  };
  const ln = sc.lines[line];
  const speaker = ln?.who;
  return (
    <button type="button" onClick={advance} className="relative flex h-full w-full flex-col overflow-hidden text-left" aria-label="다음">
      <div key={i} className="ms-fade absolute inset-0"><SceneBg bg={sc.bg} /></div>
      {i === 0 && line === 0 && <div className="ms-title-card pointer-events-none absolute inset-x-0 top-[18%] z-20 text-center">
        <p className="text-[11px] font-black tracking-[0.4em] text-[#ffd98a]">{result.script.sub}</p>
        <p className="mt-1 text-[34px] font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,.6)]">「{result.script.title}」</p>
      </div>}
      <div className="relative z-10 mt-auto flex items-end justify-center gap-2 px-4">
        {sc.cast?.map((c) => <span key={c.id} className={`transition duration-300 ${speaker && speaker !== c.id ? 'opacity-60 saturate-50' : 'ms-bob'}`}><HalfBody id={c.id} expr={c.expr as Expr} height={330} /></span>)}
      </div>
      <div className="relative z-20 mx-3 mb-[max(env(safe-area-inset-bottom),14px)] rounded-3xl bg-[#140f0b]/92 p-4 ring-1 ring-white/10 backdrop-blur">
        {speaker && <p className="mb-1 flex items-center gap-2"><Portrait id={speaker} expr={(sc.cast?.find((c) => c.id === speaker)?.expr ?? 'neutral') as Expr} size={40} /><span className="inline-block rounded-full px-3 py-0.5 text-[12px] font-black text-[#2b2118]" style={{ background: people[speaker]?.color ?? "#d4b06a" }}>{people[speaker]?.name ?? ""}</span></p>}
        <p key={`${i}-${line}`} className={`ms-type text-[16px] font-bold leading-relaxed ${speaker ? 'text-white' : 'text-[#f3e7d0]/90 italic'}`}>{ln?.text}</p>
        <p className="mt-2 text-right text-[11px] font-black text-white/40">눌러서 계속 ▸</p>
      </div>
    </button>
  );
}

/** The result's five fields, and what each one's outcome says (the server's ms_why: never which card would count). */
const FIELDS: { k: ReportField; label: string }[] = [
  { k: 'nature', label: '사건의 성격 (근거 2장)' }, { k: 'culprit', label: '범인 (결정적 증거)' }, { k: 'motive', label: '동기' },
  { k: 'place', label: '장소' }, { k: 'drawer', label: '보너스: 서랍' },
];
const WHY: Record<Why, { text: string; tone: string }> = {
  ok: { text: '인정', tone: 'bg-[#2f9e6a]/15 text-[#1f7a4d]' },
  weak: { text: '증거가 약했어요', tone: 'bg-[#e0a43a]/25 text-[#8a5c12]' },
  none: { text: '증거를 내지 않았어요', tone: 'bg-[#e0a43a]/25 text-[#8a5c12]' },
  answer: { text: '다른 답일 수 있어요', tone: 'bg-[#c0483e]/15 text-[#a3352d]' },
  skip: { text: '건너뜀', tone: 'bg-black/5 text-[#2b2118]/45' },
};

export function ResultCard({ result, member, skipped, onReplay, onRanking, onRedo, onExplain }: { result: MsResult; member: boolean; skipped?: boolean; onReplay: () => void; onRanking: () => void;
  /** 수사만 다시 (a member's run short of TRUE): go on from the investigation with everything kept. */
  onRedo?: () => void;
  /** TRUE END: the 사건 해설 again. */
  onExplain?: () => void }) {
  const tone = result.ending === 'true' ? '#ffd98a' : result.ending === 'normal' ? '#9fc4ff' : '#ff9a9a';
  const g = result.grade;
  const capped = !!skipped || !!g?.capped; // 증거 수사를 건너뛴 판: B까지 (the server's flag; the browser's own note before it)
  const col = result.collection;
  const unseen = col ? col.total - col.seen : null;
  // the detective icons this run earned (granted on the server as it finished): pc-clear and the grade icon on the
  // ranked first run, pc-true on the first TRUE END. Shown here, then the site's "새 아이콘" popup. The ranking icons
  // follow within 5 minutes (refresh_ms_tops), so the popup brings those.
  const earned = (result.icons ?? []).filter((i) => (result.ranked && (i === 'pc-clear' || i === `pc-${g?.grade.toLowerCase()}`))
    || (i === 'pc-true' && result.ending === 'true' && result.first_ending));
  const iconLabel = useIconLabel();
  useEffect(() => { if (member && earned.length) checkNewIcons(1800); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const why = result.why ?? null;
  const weak = why ? FIELDS.filter(({ k }) => why[k] === 'weak' || why[k] === 'none').length : 0;
  return (
    <div className="flex h-full flex-col items-center overflow-y-auto px-4 pb-10 pt-6 text-[#f3e7d0]">
      <div className="w-full max-w-[400px] shrink-0 overflow-hidden rounded-[28px] bg-[#f9f2e4] text-[#2b2118] shadow-[0_24px_60px_rgba(0,0,0,.55)]">
        <div className="relative h-40 overflow-hidden"><Pic src={SCENE['seaside-banner']} fallback={<SeasideArt dim={result.ending !== 'true'} />} eager className="absolute inset-0 h-full w-full object-cover" style={result.ending !== 'true' ? { filter: 'brightness(.6) saturate(.6)' } : undefined} />
          <span className="ms-stamp absolute right-4 top-4 rotate-[-12deg] rounded-md border-[3px] px-2 py-0.5 text-[20px] font-black tracking-wider" style={{ borderColor: result.ending === 'true' || result.ending === 'normal' ? '#b8292c' : '#4a2a26', color: result.ending === 'true' || result.ending === 'normal' ? '#b8292c' : '#4a2a26', background: 'rgba(255,250,240,.75)' }}>{result.ending === 'true' || result.ending === 'normal' ? '사건 종결' : '미제'}</span>
          {g && <span className="absolute bottom-3 left-4 flex items-end gap-2"><GradeSeal grade={g.grade} size={62} stamp /><span className="mb-1 rounded-full bg-[#140f0b]/75 px-2 py-0.5 text-[10px] font-black tracking-[0.2em] text-[#ffd98a]">탐정 등급</span></span>}
        </div>
        <div className="p-5">
          <p className="text-[11px] font-black tracking-[0.3em]" style={{ color: result.ending === 'true' ? '#b07a12' : result.ending === 'normal' ? '#2f62d8' : '#c0483e' }}>{result.script.sub}</p>
          <p className="text-[26px] font-black">「{result.script.title}」</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Stat icon={<Trophy size={15} />} label="점수" value={String(result.score)} />
            <Stat icon={<Clock size={15} />} label="시간" value={clock(result.time_ms)} />
            <Stat icon={<Search size={15} />} label="남은 돋보기" value={String(result.tokens)} />
          </div>
          {g && <div className="mt-3 rounded-2xl bg-white p-3 ring-1 ring-black/5">
            <p className="flex items-center gap-2 text-[13px] font-black"><GradeSeal grade={g.grade} size={22} />{g.grade}등급 <span className="font-mono text-[12px] font-bold text-[#2b2118]/55">{gradeLine(g)}</span></p>
            {capped && <p className="mt-1.5 break-keep text-[12px] font-bold text-[#2b2118]/60">증거 수사를 건너뛴 판이에요. 등급은 B까지, 시간에 +30분이 더해졌어요.</p>}
            {!capped && g.next && g.need.length > 0 && <p className="mt-1.5 break-keep text-[12px] font-bold text-[#2b2118]/60"><b className="text-[#8a5c12]">{g.next}등급까지</b> {g.need.map((n) => GRADE_NEED[n]).join(' · ')}</p>}
            {!g.next && !capped && <p className="mt-1.5 text-[12px] font-black text-[#8a5c12]">최고 등급이에요. 완벽한 수사!</p>}
          </div>}
          {why ? <div className="mt-4">
            <ul className="space-y-1.5 text-[13px] font-bold">{FIELDS.map(({ k, label }) => {
              const w: Why = why[k] ?? (result.checks?.[k] ? 'ok' : 'skip');
              return <li key={k} className="flex items-center gap-2">
                {w === 'ok' ? <Check size={16} className="shrink-0 text-[#2f9e6a]" strokeWidth={3} /> : w === 'skip' ? <span className="w-4 shrink-0 text-center text-[#2b2118]/35">–</span> : <X size={16} className="shrink-0 text-[#c0483e]" strokeWidth={3} />}
                <span className="min-w-0 flex-1">{label}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black ${WHY[w].tone}`}>{WHY[w].text}</span>
              </li>;
            })}</ul>
            {weak > 0 && <p className="mt-2.5 break-keep rounded-2xl bg-[#e0a43a]/15 p-3 text-[12px] font-bold leading-relaxed text-[#6b4a10]">답은 맞혔는데 증거가 약했던 칸이 <b>{weak}개</b> 있어요. 그 답을 더 확실하게 보여 줄 증거를 찾아보세요.</p>}
          </div> : <ul className="mt-4 space-y-1 text-[13px] font-bold">
            {FIELDS.map(({ k, label }) => <Row key={k} ok={!!result.checks?.[k]} label={label} />)}
          </ul>}
          {col && <div className="mt-4">
            <p className="mb-1.5 flex items-baseline justify-between text-[12px] font-black text-[#2b2118]/70"><span>엔딩 컬렉션{!member && <span className="ml-1 font-bold text-[#2b2118]/45">(이번 플레이)</span>}</span><span className="font-mono text-[14px] text-[#2b2118]">{col.seen}<span className="text-[#2b2118]/40"> / {col.total}</span></span></p>
            <EndingShelf collection={col} current={result.ending} fresh={result.first_ending} light />
          </div>}
          {earned.length > 0 && <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#2b2118] p-3 text-[#f3e7d0]">
            <span className="flex -space-x-2">{earned.map((i) => <Stone key={i} name="" size={44} icon={i} />)}</span>
            <p className="min-w-0 text-[12.5px] font-black leading-snug"><span className="text-[#ffd98a]">{earned.map(iconLabel).join(' · ')}</span> 아이콘을 얻었어요<br /><span className="text-[11px] font-bold text-[#f3e7d0]/55">프로필 아이콘으로 쓸 수 있어요</span></p>
          </div>}
          {result.ranked && result.rank && <p className="mt-3 rounded-2xl bg-[#e0a43a]/20 p-3 text-center text-[14px] font-black text-[#8a5c12]">랭킹 {result.rank}위에 올랐어요</p>}
          {!member && <p className="mt-3 rounded-2xl bg-black/5 p-3 text-center text-[12px] font-bold text-[#2b2118]/60">로그인하고 처음 푼 기록이 랭킹에 올라가요. 엔딩 컬렉션과 명탐정 아이콘도 로그인해야 쌓여요.</p>}
          {member && !result.ranked && <p className="mt-3 text-center text-[12px] font-bold text-[#2b2118]/55">랭킹에는 처음 푼 기록만 올라가요.</p>}
        </div>
      </div>
      {/* 후기: stars and a short review (the sheet opens once by itself), the coffee and KakaoTalk share buttons; never blocks the card */}
      <ResultReview ending={result.ending} grade={g?.grade} />
      {/* 한 번 더: a nudge toward the endings not seen yet */}
      {result.ending !== 'true' && <div className="mt-4 w-full max-w-[400px] rounded-[22px] bg-[#231a14] p-4 text-center ring-1 ring-[#e0a43a]/40">
        <p className="text-[15px] font-black">{member && unseen ? <>아직 못 본 엔딩 <span className="text-[#ffd98a]">{unseen}개</span></> : '다른 결말도 있어요'}</p>
        {onRedo ? <>
          <p className="mt-1 break-keep text-[12px] font-bold leading-relaxed text-[#f3e7d0]/60">푼 잠금과 단서는 그대로 두고 수사만 다시 할 수 있어요. 증거를 다시 맞춰 신고해 보세요.</p>
          <button type="button" onClick={onRedo} className="ms-press mt-3 flex w-full flex-col items-center justify-center rounded-2xl bg-[#e0a43a] py-3 text-[#2b2118]">
            <span className="flex items-center gap-1.5 text-[15px] font-black"><Search size={16} />수사만 다시 하기</span>
            <span className="text-[11px] font-black text-[#2b2118]/60">잠금 · 단서 · 추리 그대로 · 시간 이어서 +5분</span>
          </button>
          <button type="button" onClick={onReplay} className="ms-press mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white/10 py-3 text-[13.5px] font-black text-[#f3e7d0]"><RotateCcw size={15} />처음부터 다시 하기</button>
          <p className="mt-2 break-keep text-[11px] font-bold text-[#f3e7d0]/45">다시 해도 본 엔딩과 등급 기록은 남아요. 랭킹에는 처음 푼 기록만 올라가요.</p>
        </> : <>
          <p className="mt-1 break-keep text-[12px] font-bold leading-relaxed text-[#f3e7d0]/60">처음부터 다시 하며 아무도 눈여겨보지 않은 사람을 떠올려 보세요.{member ? ' 다시 해도 본 엔딩과 등급 기록은 남아요.' : ''}</p>
          <button type="button" onClick={onReplay} className="ms-press mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#e0a43a] py-3.5 text-[15px] font-black text-[#2b2118]"><RotateCcw size={16} />한 번 더 수사하기</button>
        </>}
      </div>}
      {onExplain && <button type="button" onClick={onExplain} className="ms-press mt-4 flex w-full max-w-[400px] items-center justify-center gap-1.5 rounded-2xl bg-[#231a14] py-3.5 text-[14px] font-black text-[#ffd98a] ring-1 ring-[#e0a43a]/40"><BookOpen size={16} />사건 해설 다시 보기</button>}
      {result.ending === 'true' && member && !!unseen && <p className="mt-4 max-w-[360px] text-center text-[12.5px] font-bold text-[#f3e7d0]/55">진실에 닿았어요. 아직 못 본 엔딩이 {unseen}개 남았어요.</p>}
      <div className="mt-4 flex w-full max-w-[400px] gap-2">
        <button type="button" onClick={onRanking} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white/10 py-3.5 text-[14px] font-black"><Trophy size={16} style={{ color: tone }} />랭킹</button>
        {result.ending === 'true' && <button type="button" onClick={onReplay} className="ms-press flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#e0a43a] py-3.5 text-[14px] font-black text-[#2b2118]"><RotateCcw size={16} />처음부터</button>}
      </div>
    </div>
  );
}
function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="rounded-2xl bg-white p-2.5 ring-1 ring-black/5"><p className="flex items-center justify-center gap-1 text-[10.5px] font-black text-[#2b2118]/50">{icon}{label}</p><p className="font-mono text-[20px] font-black">{value}</p></div>;
}
function Row({ ok, label }: { ok: boolean; label: string }) {
  return <li className="flex items-center gap-2">{ok ? <Check size={16} className="text-[#2f9e6a]" strokeWidth={3} /> : <X size={16} className="text-[#c0483e]" strokeWidth={3} />}{label}</li>;
}

export function RankingSheet({ onClose }: { onClose: () => void }) {
  const t = useTranslations('PuzzleCrimeRanking');
  const [tab, setTab] = useState<'all' | 'true'>('all');
  const [rows, setRows] = useState<RankRow[] | null>(null);
  const { id: episode } = useEpisode();
  useEffect(() => { msRanking(episode, 30).then(({ data }) => setRows(data ?? [])); }, [episode]);
  return <RankingFrame onClose={onClose} title={tab === 'all' ? '명탐정 랭킹' : t('title')}
    sub={tab === 'all' ? '회원마다 처음 끝까지 푼 기록 하나 · 점수 높은 순, 같으면 빠른 순' : t('rule')}>
    {/* 종합 랭킹 (ms_ranking, first runs) | 추리 랭킹 (ms_true_ranking: TRUE END only, 첫 플레이 | 재도전) */}
    <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-black/30 p-1" role="tablist">
      {(['all', 'true'] as const).map((k) => (
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
          className={`rounded-xl px-2 py-2 text-[12.5px] font-black transition ${tab === k ? 'bg-[#e0a43a] text-[#2b2118]' : 'text-[#f3e7d0]/60'}`}>
          {k === 'all' ? t('tabAll') : t('tabTrue')}
        </button>
      ))}
    </div>
    {tab === 'all' ? <RankingList rows={rows} /> : <TrueRankingBoard />}
  </RankingFrame>;
}
function RankingFrame({ children, onClose, title, sub }: { children: ReactNode; onClose: () => void; title: string; sub: string }) {
  return <div className="fixed inset-0 z-[97] flex items-end justify-center bg-black/70" onClick={onClose}>
    <div className="ms-sheet max-h-[80dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-[#f3e7d0]" onClick={(e) => e.stopPropagation()}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[17px] font-black"><Trophy size={18} className="text-[#ffd98a]" />{title}</p>
          <p className="mt-0.5 break-keep text-[11.5px] font-bold text-[#f3e7d0]/50">{sub}</p>
        </div>
        <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label="닫기"><X size={17} /></button>
      </div>
      {children}
    </div>
  </div>;
}
const MEDAL = ['#f2c53d', '#c9d2dc', '#d39a62'];
const ENDING_CHIP = (e: string) => e === 'true' ? { bg: '#ffd98a', label: 'TRUE' } : e === 'normal' ? { bg: '#9fc4ff', label: 'NORMAL' } : { bg: '#ff9a9a', label: 'BAD' };
export function RankingList({ rows, light }: { rows: RankRow[] | null; light?: boolean }) {
  if (!rows) return <p className="py-6 text-center text-[13px] opacity-60">불러오는 중…</p>;
  if (!rows.length) return <p className="py-6 text-center text-[13px] opacity-60">아직 기록이 없어요. 첫 번째 탐정이 되어 보세요.</p>;
  return <ol className="space-y-1.5">{rows.map((r, i) => {
    const chip = ENDING_CHIP(r.ending);
    const gap = i > 0 && r.rank > rows[i - 1].rank + 1;
    return <li key={`${r.rank}-${r.nickname}`}>
      {gap && <p className="py-1 text-center text-[13px] font-black leading-none opacity-40" aria-hidden>⋮</p>}
      <div className={`flex items-center gap-2 rounded-2xl px-2.5 py-2.5 ${r.is_me ? 'bg-[#e0a43a]/25 ring-2 ring-[#e0a43a]' : light ? 'bg-black/[0.04]' : 'bg-white/5'}`}>
        <span className="flex w-7 shrink-0 justify-center font-mono text-[15px] font-black">{r.rank <= 3 ? <span className="flex h-6 w-6 items-center justify-center rounded-full text-[12px] text-[#2b2118]" style={{ background: MEDAL[r.rank - 1] }}>{r.rank}</span> : r.rank}</span>
        {r.grade ? <GradeSeal grade={r.grade} size={26} /> : <span className="h-[26px] w-[26px] shrink-0" />}
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="truncate text-[14px] font-black">{r.nickname}</span>
          {r.is_me && <span className="shrink-0 rounded-full bg-[#e0a43a] px-1.5 py-px text-[9.5px] font-black text-[#2b2118]">나</span>}
        </span>
        <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-black" style={{ background: chip.bg, color: '#2b2118' }}>{chip.label}</span>
        <span className="flex w-[52px] shrink-0 flex-col items-end leading-tight">
          <span className="font-mono text-[14px] font-black">{r.score}</span>
          <span className="font-mono text-[10.5px] opacity-60">{clock(r.time_ms)}</span>
        </span>
      </div>
    </li>;
  })}</ol>;
}


/** The deduction cut-in (detective-anime style): speed lines, the accused's eyes in a strip, the line. */
export function DeductionCutIn({ who }: { who: CharId }) {
  const rays = Array.from({ length: 36 }, (_, i) => i);
  return (
    <div className="ms-cutin fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#0c0806]">
      <svg viewBox="-50 -50 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {rays.map((i) => { const a = (i / rays.length) * Math.PI * 2, b = a + 0.05; return <path key={i} d={`M ${Math.cos(a) * 14} ${Math.sin(a) * 14} L ${Math.cos(a) * 90} ${Math.sin(a) * 90} L ${Math.cos(b) * 90} ${Math.sin(b) * 90} Z`} fill={i % 2 ? '#3a1210' : '#1a0a08'} />; })}
      </svg>
      <div className="ms-cutin-strip relative w-full overflow-hidden border-y-4 border-[#f3e7d0] bg-[#1a0a08]" style={{ height: 120 }}>
        {/* 420 px portrait: the eyes sit at about (210, 200); centre them in the 120 px strip */}
        <div className="absolute" style={{ left: 'calc(50% - 210px)', top: -128 }}><Portrait id={who} expr="angry" size={420} /></div>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#1a0a08,transparent_25%,transparent_75%,#1a0a08)]" />
      </div>
      <p className="ms-cutin-line relative mt-6 text-center text-[30px] font-black leading-tight text-[#fff6e6] drop-shadow-[0_4px_0_#b8292c]">범인은 —<br />바로 당신이야.</p>
    </div>
  );
}
