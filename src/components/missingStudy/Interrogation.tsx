"use client";

// 진술: a suspect's statement sheet, visual-novel style. The witness stands in the room; their lines are listed under
// them. Pick a line, then hold up one of your cards against it. The server says whether the card contradicts the line
// (ms_present): if it does, the witness reacts (new face, new words) and the line is broken, sometimes handing over a
// card or a follow-up line; if not, a brush-off and +10 s. EP.2 adds a guide: a three-step walkthrough the first time,
// a question under the picked line, a line on why a card missed, and a hint button; and when a broken line brings out
// a new one (the witness changes their story), that new line is picked and marked, so the questioning presses on.
// EP.3 is gentle: a wrong card costs nothing and gets one soft line (the server says whether the line can be broken at all).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, FileSearch, Lightbulb, MessageSquareQuote, X } from 'lucide-react';
import type { Clue, Expr, Reaction, StatementView } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { HalfBody, Portrait } from './Cast';
import { SceneBg } from './Scenes';
import { ClueTile } from './ClueCard';
import { CardFilter, type CardFilterState, passes } from './CardFilter';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { say, sayX } from '@/lib/missingStudy/say';

export type PresentOutcome = { status: 'broken'; react: Reaction; gives?: Clue | null } | { status: 'wrong'; brush: string; soft?: string } | { status: 'slow' | 'none' };

/** EP.2's lines carry their own quote marks; the sheet adds its own, so drop one pair. */
const unquote = (t: string) => t.replace(/^"([^]*)"$/, '$1');

type Playing = { kind: 'react'; lines: string[]; expr: Expr; gives?: Clue | null } | { kind: 'brush'; lines: string[]; soft?: boolean };

export function Interrogation({ sheet, cards, onPresent, onClose, onOpenCard, guide, heard, lies, initialLine, picks, backdrop, gentle }: {
  sheet: StatementView; cards: Clue[];
  onPresent: (line: string, card: string) => Promise<PresentOutcome>;
  onClose: () => void; onOpenCard: (id: string) => void;
  /** EP.2's guide: the walkthrough (shown until seen), and the hint button. */
  guide?: { first: boolean; onSeen: () => void; onHint: () => void };
  /** EP.2: the lines the player has already seen (marked 「새 진술」 until then). */
  heard?: string[];
  /** EP.2: the lines said so far that can still be turned (the server's count); the header shows it instead of every
   *  line still standing, true ones included. */
  lies?: number;
  /** EP.2's candidates strip: the line the player tapped, picked already. */
  initialLine?: string | null;
  /** EP.2: per line, five of the player's cards to choose from with a right one among them (the server's pick); the
   *  card picker lights them up first. [] = no card that turns this line is held yet. */
  picks?: Record<string, string[]>;
  /** EP.3: the room behind the speaker (a picture URL); default the police room. */
  backdrop?: string;
  /** EP.3: a wrong card costs no time (no 「+10초」 anywhere). */
  gentle?: boolean;
}) {
  const { CHAR } = useEpisode();
  const who = sheet.who, ch = CHAR[who];
  const [sel, setSel] = useState<string | null>(() => (initialLine && sheet.lines.some((l) => l.id === initialLine && !l.broken) ? initialLine : null));
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [play_, setPlay] = useState<Playing | null>(null);
  const [at, setAt] = useState(0);
  const [stamp, setStamp] = useState(false);
  const [shake, setShake] = useState(false);
  const [coach, setCoach] = useState(!!guide?.first);
  // the lines there were when a card was held up: a line that appears after the break is the witness's new story
  const before = useRef<string[]>(sheet.lines.map((l) => l.id));
  const [turned, setTurned] = useState<string | null>(null);
  // (on a first visit every line is new, so nothing is marked)
  const isNew = (id: string) => turned === id || (!!heard && sheet.lines.some((l) => heard.includes(l.id)) && !heard.includes(id));
  const line = sheet.lines.find((l) => l.id === sel);
  // the face: a playing reaction's, else the selected line's, else the first unbroken line's
  const face: Expr = play_?.kind === 'react' ? play_.expr : play_?.kind === 'brush' ? 'smile' : (line?.broken ? line.react?.expr : line?.expr) ?? sheet.lines.find((l) => !l.broken)?.expr ?? 'neutral';
  const open = lies ?? sheet.lines.filter((l) => !l.broken).length;
  const sorted = useMemo(() => [...cards].sort((a, b) => (a.num ?? 0) - (b.num ?? 0)), [cards]);
  // the picker: the witness's own cards first, then the rest, under a kind / person filter (public card fields only)
  const [filter, setFilter] = useState<CardFilterState>({ kind: null, who: null });
  const shown = sorted.filter(passes(filter));
  const theirsAll = filter.who ? [] : shown.filter((c) => (c.about ?? []).includes(who));
  const others0 = filter.who ? shown : shown.filter((c) => !(c.about ?? []).includes(who));
  // the five lit cards of the line picked (EP.2), shown first and left out of the lists under them
  const pickIds = line && picks ? picks[line.id] : undefined;
  const lit = pickIds ? pickIds.map((id) => sorted.find((c) => c.id === id)).filter((c): c is Clue => !!c) : [];
  const litIds = new Set(lit.map((c) => c.id));
  const theirs = theirsAll.filter((c) => !litIds.has(c.id));
  const others = others0.filter((c) => !litIds.has(c.id));
  useEffect(() => { if (!stamp) return; const t = window.setTimeout(() => setStamp(false), 1100); return () => window.clearTimeout(t); }, [stamp]);
  useEffect(() => { if (!shake) return; const t = window.setTimeout(() => setShake(false), 500); return () => window.clearTimeout(t); }, [shake]);

  const present = async (card: string) => {
    if (!line || busy) return;
    setBusy(true); setPicking(false);
    before.current = sheet.lines.map((l) => l.id);
    const r = await onPresent(line.id, card);
    setBusy(false);
    if (r.status === 'broken') { setStamp(true); play('stamp'); buzz([30, 60, 30]); setPlay({ kind: 'react', lines: r.react.lines, expr: r.react.expr, gives: r.gives }); setAt(0); return; }
    // a soft word: no shake, said as a note (in brackets), not in the witness's voice
    if (r.status === 'wrong' && r.soft) { play('tap'); setPlay({ kind: 'brush', lines: [`(${r.soft})`], soft: true }); setAt(0); return; }
    if (r.status === 'wrong') { setShake(true); play('wrong'); buzz([50, 30, 50]); setPlay({ kind: 'brush', lines: [r.brush] }); setAt(0); }
  };
  const advance = () => {
    if (!play_) return;
    play('tap');
    if (at + 1 < play_.lines.length) { setAt(at + 1); return; }
    const done = play_;
    setPlay(null); setAt(0);
    if (done.kind === 'react' && guide) {
      // the story changed: pick the new line, ready for the next card
      const next = sheet.lines.find((l) => !l.broken && !before.current.includes(l.id));
      if (next) { setSel(next.id); setTurned(next.id); } else setSel(null);
    }
    if (done.kind === 'react' && done.gives) onOpenCard(done.gives.id);
  };

  return (
    <div className="fixed inset-0 z-[94] flex flex-col overflow-hidden bg-[#0d0a08] text-[#f3e7d0]">
      {/* eslint-disable-next-line @next/next/no-img-element -- an episode's own room, a fixed webp under public/ */}
      <div className="absolute inset-0 opacity-60">{backdrop ? <img src={backdrop} alt="" className="h-full w-full object-cover" /> : <SceneBg bg="police" />}</div>
      <div className="absolute inset-0 bg-[radial-gradient(80%_55%_at_50%_30%,transparent,rgba(13,10,8,.85))]" />
      <header className="relative z-10 flex items-center gap-2 px-2 pb-1 pt-[max(env(safe-area-inset-top),8px)]">
        <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 active:scale-95" aria-label={say('진술 닫기')}><ChevronLeft size={22} /></button>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-black tracking-[0.2em] text-[#e0a43a]">{say('진술 · 대질')}</p>
          <p className="truncate text-[15px] font-black">{ch.name} <span className="text-[12px] font-bold text-[#f3e7d0]/55">{ch.role}</span></p>
        </div>
        <span className="rounded-full bg-black/40 px-3 py-1 text-[11.5px] font-black text-[#ffd98a] ring-1 ring-[#ffd98a]/30">{lies === undefined ? say('남은 진술 {0}', open) : open ? say('뒤집을 거짓 {0}', open) : say('거짓 없음')}</span>
      </header>

      {/* the witness */}
      <div className="relative z-0 flex min-h-0 flex-1 items-end justify-center">
        <span key={face} className={`ms-fade ${shake ? 'ms-shake' : ''} ${play_ ? '' : 'ms-bob'}`}><HalfBody id={who} expr={face} height={300} /></span>
        {stamp && <span className="ms-pop pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 -rotate-12 rounded-xl border-[5px] border-[#e0383a] bg-black/30 px-5 py-1 text-[38px] font-black tracking-widest text-[#ff5a5a] shadow-[0_0_30px_rgba(224,56,58,.6)]">{say('모순')}</span>}
      </div>

      {/* statement lines, or the reaction playing */}
      <div className="relative z-10 mx-3 mb-[max(env(safe-area-inset-bottom),12px)] rounded-3xl bg-[#140f0b]/94 p-3 ring-1 ring-white/10 backdrop-blur">
        {play_ ? (
          <button type="button" onClick={advance} className="block w-full text-left" aria-label={say('다음')}>
            <p className="mb-1.5 flex items-center gap-2"><Portrait id={who} expr={face} size={36} /><span className="rounded-full px-3 py-0.5 text-[12px] font-black text-[#2b2118]" style={{ background: ch.color }}>{ch.name}</span>
              {play_.kind === 'brush' && !play_.soft && <span className="ml-auto text-[11.5px] font-black text-[#ff9a9a]">{say('+10초')}</span>}</p>
            <p key={at} className={`ms-type min-h-[3.2em] text-[15.5px] font-bold leading-relaxed ${play_.lines[at].startsWith('(') ? 'italic text-[#f3e7d0]/70' : 'text-white'}`}>{play_.lines[at]}</p>
            {guide && play_.kind === 'brush' && <p className="mt-1.5 rounded-xl bg-[#e0383a]/15 px-2.5 py-1.5 text-[12px] font-bold leading-snug text-[#ffc4c4]">{sayX('그 카드는 이 말과 부딪치지 않아요. 말 속의 {0} 중 하나가 거짓임을 보여 주는 카드를 찾아보세요.', <b>{say('시각 · 장소 · 물건')}</b>)}</p>}
            <p className="mt-1 text-right text-[11px] font-black text-white/40">{say('눌러서 계속 ▸')}</p>
          </button>
        ) : <>
          <p className="mb-2 flex items-center gap-1.5 px-1 text-[12px] font-black text-[#f3e7d0]/60"><MessageSquareQuote size={14} />{say('말과 어긋나는 단서를 내밀어 보세요')}{guide && <button type="button" onClick={() => { play('tap'); guide.onHint(); }} className="ms-press ml-auto inline-flex items-center gap-1 rounded-full bg-[#ffe29a]/12 px-2.5 py-1 text-[11.5px] font-black text-[#ffe29a] ring-1 ring-[#ffe29a]/35"><Lightbulb size={12} />{say('힌트')}</button>}</p>
          <ul className="max-h-[34dvh] space-y-1.5 overflow-y-auto overscroll-contain">
            {sheet.lines.map((l) => {
              const on = sel === l.id;
              return <li key={l.id}><button type="button" onClick={() => { play('tap'); if (l.broken && l.react) { setPlay({ kind: 'react', lines: l.react.lines, expr: l.react.expr }); setAt(0); return; } setSel(on ? null : l.id); }}
                className={`ms-press relative w-full rounded-2xl px-3.5 py-2.5 text-left text-[14px] font-bold leading-snug transition ${l.broken ? 'bg-white/5 text-[#f3e7d0]/45' : on ? 'bg-[#f9f2e4] text-[#2b2118] ring-4 ring-[#e0a43a]' : 'bg-white/10 text-white'}`}>
                {!l.broken && guide && isNew(l.id) && <span className={`mb-0.5 block text-[10.5px] font-black tracking-wide ${on ? 'text-[#b8292c]' : 'text-[#ffd98a]'}`}>{turned === l.id ? say('말을 바꿨다 · 새 진술') : say('새 진술')}</span>}
                <span className={l.broken ? 'line-through decoration-[#e0383a] decoration-2' : ''}>“{unquote(l.text)}”</span>
                {l.broken && <span className="ml-2 inline-block -rotate-6 rounded border-2 border-[#e0383a]/80 px-1 text-[10px] font-black text-[#ff7a7a] no-underline">{say('뒤집힘')}</span>}
              </button></li>;
            })}
          </ul>
          {guide && line && !line.broken && <p className="ms-fade-up mt-2 px-1 text-center text-[12.5px] font-black text-[#ffd98a]">{say('이 말이 거짓이라면, 무엇이 그걸 증명할까?')}</p>}
          <button type="button" disabled={!line || line.broken || busy} onClick={() => { setPicking(true); play('open'); }}
            className="ms-press mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#b8292c] py-3.5 text-[15px] font-black text-white disabled:opacity-35">
            <FileSearch size={17} />{line && !line.broken ? say('이 말에 단서 내밀기') : say('진술 한 줄을 고르세요')}
          </button>
        </>}
      </div>

      {coach && guide && <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm">
        <div className="ms-zoom-in w-full max-w-[360px] rounded-3xl bg-[#231a14] p-5 ring-1 ring-[#e0a43a]/40">
          <p className="text-[11px] font-black tracking-[0.24em] text-[#e0a43a]">{say('진술 · 대질 하는 법')}</p>
          <ol className="mt-3 space-y-2.5">
            {[[say('진술 한 줄을 고른다'), say('의심스러운 말을 누르세요.')], [say('이 말이 거짓이라면?'), say('시각 · 장소 · 물건 중 무엇이 그 말과 어긋나는지 떠올려요.')], [say('증거 카드를 내민다'), say('맞으면 「모순」! 말이 뒤집히고 새 이야기가 나와요. 틀리면 +10초.')]].map(([t, d], i) => (
              <li key={t} className="flex gap-2.5"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e0a43a] text-[12px] font-black text-[#2b2118]">{i + 1}</span>
                <span><b className="block text-[14px] font-black text-white">{t}</b><span className="text-[12.5px] font-bold leading-snug text-[#f3e7d0]/70">{d}</span></span></li>))}
          </ol>
          <p className="mt-3 rounded-xl bg-white/[.06] px-3 py-2 text-[12px] font-bold leading-snug text-[#f3e7d0]/70">{say('맞설 카드가 아직 없으면 방을 더 살펴보세요. 목표 줄과 💡 힌트가 어디를 볼지 알려 줘요.')}</p>
          <button type="button" onClick={() => { play('tap'); setCoach(false); guide.onSeen(); }} className="ms-press mt-4 w-full rounded-2xl bg-[#e0a43a] py-3 text-[14.5px] font-black text-[#2b2118]">{say('알겠어요')}</button>
        </div>
      </div>}

      {picking && line && <div className="fixed inset-0 z-[95] flex flex-col bg-black/85 backdrop-blur-sm" onClick={() => setPicking(false)}>
        <div className="ms-sheet mt-auto max-h-[82dvh] w-full overflow-y-auto rounded-t-[28px] bg-[#231a14] p-3 pb-[max(env(safe-area-inset-bottom),16px)]" onClick={(e) => e.stopPropagation()}>
          <div className="mb-2 flex items-start gap-2 px-1">
            <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug text-[#f3e7d0]/80"><b className="text-[#ffd98a]">{ch.name}</b> “{unquote(line.text)}”</p>
            <button type="button" onClick={() => setPicking(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label={say('닫기')}><X size={16} /></button>
          </div>
          <p className="mb-2 px-1 text-[11.5px] font-bold text-[#f3e7d0]/50">{sayX('이 말과 어긋나는 단서 한 장{0}', gentle ? '' : say(' · 틀리면 +10초'))}</p>
          {pickIds && (lit.length ? <div className="mb-3 rounded-2xl bg-[#ffd98a]/[.07] p-2 ring-1 ring-[#ffd98a]/35">
            <p className="mb-1.5 px-1 text-[12px] font-black text-[#ffd98a]">{sayX('이 중에 이 말과 부딪치는 단서가 있다 {0}', <span className="font-mono text-[#f3e7d0]/45">{lit.length}</span>)}</p>
            <div className="grid grid-cols-2 gap-2">{lit.map((c) => <div key={c.id} className="ms-hot-glow rounded-2xl outline outline-2 outline-offset-1 outline-[#ffd98a]"><ClueTile clue={c} no={c.num ?? 0} onOpen={() => void present(c.id)} /></div>)}</div>
          </div> : <p className="mb-3 rounded-xl bg-white/[.06] px-3 py-2 text-[12px] font-bold leading-snug text-[#f3e7d0]/70">{say('이 말을 깰 단서는 아직 손에 없다. 방을 더 살펴보자.')}</p>)}
          {sorted.length ? <>
            <CardFilter cards={sorted} value={filter} onChange={setFilter} />
            {theirs.length > 0 && <><p className="mb-1.5 mt-1 px-1 text-[12px] font-black text-[#ffd98a]">{sayX('{0}에 관한 단서 {1}', ch.name, <span className="font-mono text-[#f3e7d0]/45">{theirs.length}</span>)}</p>
              <div className="grid grid-cols-2 gap-2">{theirs.map((c) => <ClueTile key={c.id} clue={c} no={c.num ?? 0} onOpen={() => void present(c.id)} />)}</div></>}
            {others.length > 0 && <>{theirs.length > 0 && <p className="mb-1.5 mt-4 px-1 text-[12px] font-black text-[#f3e7d0]/60">{sayX('그 밖의 단서 {0}', <span className="font-mono text-[#f3e7d0]/40">{others.length}</span>)}</p>}
              <div className="grid grid-cols-2 gap-2">{others.map((c) => <ClueTile key={c.id} clue={c} no={c.num ?? 0} onOpen={() => void present(c.id)} />)}</div></>}
            {!shown.length && <p className="py-8 text-center text-[13px] font-bold text-[#f3e7d0]/50">{say('이 조건의 단서가 없어요.')}</p>}
          </> : <p className="py-10 text-center text-[13px] font-bold text-[#f3e7d0]/50">{say('아직 모은 단서가 없어요.')}</p>}
        </div>
      </div>}
    </div>
  );
}
