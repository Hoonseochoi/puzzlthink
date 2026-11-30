"use client";

// 진술: a suspect's statement sheet, visual-novel style. The witness stands in the room; their lines are listed under
// them. Pick a line, then hold up one of your cards against it. The server says whether the card contradicts the line
// (ms_present): if it does, the witness reacts (new face, new words) and the line is broken, sometimes handing over a
// card or a follow-up line; if not, a brush-off and +10 s.
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, FileSearch, MessageSquareQuote, X } from 'lucide-react';
import type { Clue, Expr, Reaction, StatementView } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { HalfBody, Portrait } from './Cast';
import { SceneBg } from './Scenes';
import { ClueTile } from './ClueCard';
import { buzz, play } from '@/lib/missingStudy/sfx';

export type PresentOutcome = { status: 'broken'; react: Reaction; gives?: Clue | null } | { status: 'wrong'; brush: string } | { status: 'slow' | 'none' };

type Playing = { kind: 'react'; lines: string[]; expr: Expr; gives?: Clue | null } | { kind: 'brush'; lines: string[] };

export function Interrogation({ sheet, cards, onPresent, onClose, onOpenCard }: {
  sheet: StatementView; cards: Clue[];
  onPresent: (line: string, card: string) => Promise<PresentOutcome>;
  onClose: () => void; onOpenCard: (id: string) => void;
}) {
  const { CHAR } = useEpisode();
  const who = sheet.who, ch = CHAR[who];
  const [sel, setSel] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [play_, setPlay] = useState<Playing | null>(null);
  const [at, setAt] = useState(0);
  const [stamp, setStamp] = useState(false);
  const [shake, setShake] = useState(false);
  const line = sheet.lines.find((l) => l.id === sel);
  // the face: a playing reaction's, else the selected line's, else the first unbroken line's
  const face: Expr = play_?.kind === 'react' ? play_.expr : play_?.kind === 'brush' ? 'smile' : (line?.broken ? line.react?.expr : line?.expr) ?? sheet.lines.find((l) => !l.broken)?.expr ?? 'neutral';
  const open = sheet.lines.filter((l) => !l.broken).length;
  const sorted = useMemo(() => [...cards].sort((a, b) => (a.num ?? 0) - (b.num ?? 0)), [cards]);
  useEffect(() => { if (!stamp) return; const t = window.setTimeout(() => setStamp(false), 1100); return () => window.clearTimeout(t); }, [stamp]);
  useEffect(() => { if (!shake) return; const t = window.setTimeout(() => setShake(false), 500); return () => window.clearTimeout(t); }, [shake]);

  const present = async (card: string) => {
    if (!line || busy) return;
    setBusy(true); setPicking(false);
    const r = await onPresent(line.id, card);
    setBusy(false);
    if (r.status === 'broken') { setStamp(true); play('stamp'); buzz([30, 60, 30]); setPlay({ kind: 'react', lines: r.react.lines, expr: r.react.expr, gives: r.gives }); setAt(0); return; }
    if (r.status === 'wrong') { setShake(true); play('wrong'); buzz([50, 30, 50]); setPlay({ kind: 'brush', lines: [r.brush] }); setAt(0); }
  };
  const advance = () => {
    if (!play_) return;
    play('tap');
    if (at + 1 < play_.lines.length) { setAt(at + 1); return; }
    const done = play_;
    setPlay(null); setAt(0);
    if (done.kind === 'react' && done.gives) onOpenCard(done.gives.id);
  };

  return (
    <div className="fixed inset-0 z-[94] flex flex-col overflow-hidden bg-[#0d0a08] text-[#f3e7d0]">
      <div className="absolute inset-0 opacity-60"><SceneBg bg="police" /></div>
      <div className="absolute inset-0 bg-[radial-gradient(80%_55%_at_50%_30%,transparent,rgba(13,10,8,.85))]" />
      <header className="relative z-10 flex items-center gap-2 px-2 pb-1 pt-[max(env(safe-area-inset-top),8px)]">
        <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 active:scale-95" aria-label="진술 닫기"><ChevronLeft size={22} /></button>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-black tracking-[0.2em] text-[#e0a43a]">진술 · 대질</p>
          <p className="truncate text-[15px] font-black">{ch.name} <span className="text-[12px] font-bold text-[#f3e7d0]/55">{ch.role}</span></p>
        </div>
        <span className="rounded-full bg-black/40 px-3 py-1 text-[11.5px] font-black text-[#ffd98a] ring-1 ring-[#ffd98a]/30">남은 진술 {open}</span>
      </header>

      {/* the witness */}
      <div className="relative z-0 flex min-h-0 flex-1 items-end justify-center">
        <span key={face} className={`ms-fade ${shake ? 'ms-shake' : ''} ${play_ ? '' : 'ms-bob'}`}><HalfBody id={who} expr={face} height={300} /></span>
        {stamp && <span className="ms-pop pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 -rotate-12 rounded-xl border-[5px] border-[#e0383a] bg-black/30 px-5 py-1 text-[38px] font-black tracking-widest text-[#ff5a5a] shadow-[0_0_30px_rgba(224,56,58,.6)]">모순</span>}
      </div>

      {/* statement lines, or the reaction playing */}
      <div className="relative z-10 mx-3 mb-[max(env(safe-area-inset-bottom),12px)] rounded-3xl bg-[#140f0b]/94 p-3 ring-1 ring-white/10 backdrop-blur">
        {play_ ? (
          <button type="button" onClick={advance} className="block w-full text-left" aria-label="다음">
            <p className="mb-1.5 flex items-center gap-2"><Portrait id={who} expr={face} size={36} /><span className="rounded-full px-3 py-0.5 text-[12px] font-black text-[#2b2118]" style={{ background: ch.color }}>{ch.name}</span>
              {play_.kind === 'brush' && <span className="ml-auto text-[11.5px] font-black text-[#ff9a9a]">+10초</span>}</p>
            <p key={at} className={`ms-type min-h-[3.2em] text-[15.5px] font-bold leading-relaxed ${play_.lines[at].startsWith('(') ? 'italic text-[#f3e7d0]/70' : 'text-white'}`}>{play_.lines[at]}</p>
            <p className="mt-1 text-right text-[11px] font-black text-white/40">눌러서 계속 ▸</p>
          </button>
        ) : <>
          <p className="mb-2 flex items-center gap-1.5 px-1 text-[12px] font-black text-[#f3e7d0]/60"><MessageSquareQuote size={14} />말과 어긋나는 단서를 내밀어 보세요</p>
          <ul className="max-h-[34dvh] space-y-1.5 overflow-y-auto overscroll-contain">
            {sheet.lines.map((l) => {
              const on = sel === l.id;
              return <li key={l.id}><button type="button" onClick={() => { play('tap'); if (l.broken && l.react) { setPlay({ kind: 'react', lines: l.react.lines, expr: l.react.expr }); setAt(0); return; } setSel(on ? null : l.id); }}
                className={`ms-press relative w-full rounded-2xl px-3.5 py-2.5 text-left text-[14px] font-bold leading-snug transition ${l.broken ? 'bg-white/5 text-[#f3e7d0]/45' : on ? 'bg-[#f9f2e4] text-[#2b2118] ring-4 ring-[#e0a43a]' : 'bg-white/10 text-white'}`}>
                <span className={l.broken ? 'line-through decoration-[#e0383a] decoration-2' : ''}>“{l.text}”</span>
                {l.broken && <span className="ml-2 inline-block -rotate-6 rounded border-2 border-[#e0383a]/80 px-1 text-[10px] font-black text-[#ff7a7a] no-underline">뒤집힘</span>}
              </button></li>;
            })}
          </ul>
          <button type="button" disabled={!line || line.broken || busy} onClick={() => { setPicking(true); play('open'); }}
            className="ms-press mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#b8292c] py-3.5 text-[15px] font-black text-white disabled:opacity-35">
            <FileSearch size={17} />{line && !line.broken ? '이 말에 단서 내밀기' : '진술 한 줄을 고르세요'}
          </button>
        </>}
      </div>

      {picking && line && <div className="fixed inset-0 z-[95] flex flex-col bg-black/85 backdrop-blur-sm" onClick={() => setPicking(false)}>
        <div className="ms-sheet mt-auto max-h-[82dvh] w-full overflow-y-auto rounded-t-[28px] bg-[#231a14] p-3 pb-[max(env(safe-area-inset-bottom),16px)]" onClick={(e) => e.stopPropagation()}>
          <div className="mb-2 flex items-start gap-2 px-1">
            <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug text-[#f3e7d0]/80"><b className="text-[#ffd98a]">{ch.name}</b> “{line.text}”</p>
            <button type="button" onClick={() => setPicking(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label="닫기"><X size={16} /></button>
          </div>
          <p className="mb-2 px-1 text-[11.5px] font-bold text-[#f3e7d0]/50">이 말과 어긋나는 단서 한 장 · 틀리면 +10초</p>
          {sorted.length ? <div className="grid grid-cols-2 gap-2">{sorted.map((c) => <ClueTile key={c.id} clue={c} no={c.num ?? 0} onOpen={() => void present(c.id)} />)}</div>
            : <p className="py-10 text-center text-[13px] font-bold text-[#f3e7d0]/50">아직 모은 단서가 없어요.</p>}
        </div>
      </div>}
    </div>
  );
}
