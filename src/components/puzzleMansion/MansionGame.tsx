"use client";

// 「퍼즐 저택 살인사건」 — 퍼즐 크라임 EP.2, PUZZLTHINK ORIGINAL. The house of puzzles: the invitation → the front door
// (code) → the house, opened act by act (three acts; their titles come from the server), the evidence box, the
// report at noon. The server (ms_* RPCs, episode 'ep2') checks every code and sends what each lock reveals; this file
// draws the screens on top of the shared run (lib/missingStudy/useCrimeRun) and the shared pieces of
// components/missingStudy (cards, hints, locks), inside <EpisodeProvider episode={EPISODE2}>.
// Built in phases behind its own door (ms_episode_cfg 'ep2'): phase 1 is the invitation, the front door and the map.
import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, Archive, Clock, KeyRound, Lightbulb, Lock, Mail, RotateCcw, Snowflake, Volume2, VolumeX, X } from 'lucide-react';
import { useWallet } from '@/lib/pieceWallet';
import type { Clue, HintTarget, Room } from '@/lib/missingStudy/types';
import { EpisodeProvider } from '@/lib/missingStudy/episodeContext';
import { EPISODE2, LOCK2 } from '@/lib/missingStudy/episode2';
import { clock } from '@/lib/missingStudy/client';
import { useCrimeRun } from '@/lib/missingStudy/useCrimeRun';
import { isMuted, play, setMuted } from '@/lib/missingStudy/sfx';
import { CodeLock, type LockFeedback } from '../missingStudy/Locks';
import { LetterLine, ClueTile } from '../missingStudy/ClueCard';
import { ClueViewer, HintSheet, Magnifiers } from '../missingStudy/Panels';
import { MS_CSS } from '../missingStudy/motion';
import { MANSION_ART } from './Cast';

const INK = '#15110d', GOLD = '#d4b06a';
type Screen = 'intro' | 'porch' | 'house';

export default function MansionGame({ onExit }: { onExit: () => void }) {
  return <EpisodeProvider episode={EPISODE2}><Mansion onExit={onExit} /></EpisodeProvider>;
}

function Mansion({ onExit }: { onExit: () => void }) {
  const [toastText, setToast] = useState<{ key: number; text: string } | null>(null);
  const toast = useCallback((text: string) => setToast({ key: Date.now(), text }), []);
  const run = useCrimeRun(EPISODE2.id, { onReveal: (_lock, r) => { if (r.toast) window.setTimeout(() => { toast(`${r.toast} · 돋보기 +1`); play('token'); }, 500); } });
  const { st, save, setSave } = run;
  const wallet = useWallet(run.member && !!st?.member);
  const [muted, setMute] = useState(() => (typeof window === 'undefined' ? false : isMuted()));
  const [box, setBox] = useState(false);
  const [viewer, setViewer] = useState<Clue | null>(null);
  const [hintFor, setHintFor] = useState<HintTarget | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);

  const inside = !!st?.solved.includes('door');
  const screen: Screen = inside ? 'house' : save.letter ? 'porch' : 'intro';
  // the cards this run can show: the public ones and whatever the server revealed
  const registry = useMemo(() => {
    const m = new Map<string, Clue>();
    for (const c of EPISODE2.clues) m.set(c.id, c);
    for (const r of Object.values(st?.reveals ?? {})) for (const c of r?.clues ?? []) m.set(c.id, c);
    for (const c of st?.deductions ?? []) m.set(c.id, c);
    return m;
  }, [st?.reveals, st?.deductions]);
  const cards = save.clues.map((id) => registry.get(id)).filter((c): c is Clue => !!c);
  const act = EPISODE2.acts[0];

  const readLetter = () => { play('flip'); setSave((p) => ({ ...p, letter: true, clues: p.clues.includes('invite') ? p.clues : ['invite', ...p.clues], fresh: p.clues.includes('invite') ? p.fresh : [...p.fresh, 'invite'] })); };
  const tryDoor = async (code: string): Promise<LockFeedback> => {
    const r = await run.tryLock('door', code);
    if (r.error) toast(r.error);
    return r.fb;
  };
  const openCard = (c: Clue) => { play('flip'); setViewer(c); setSave((p) => (p.fresh.includes(c.id) ? { ...p, fresh: p.fresh.filter((x) => x !== c.id) } : p)); };
  const buyHint = async (tier: number, pay: 'token' | 'piece') => {
    if (!hintFor) return;
    setHintBusy(true); setHintError(null);
    const err = await run.buyHint(hintFor, tier, pay);
    setHintBusy(false);
    if (err) setHintError(err); else play('clue');
  };
  const openTargets: HintTarget[] = inside ? [] : ['door'];

  if (run.locked) return <Shell><Notice title="아직 열리지 않은 사건이에요" body="퍼즐 저택은 준비 중이에요. 문이 열리면 이 페이지에서 바로 시작할 수 있어요." /></Shell>;
  if (run.error) return <Shell><Notice title="잠시 문제가 있어요" body={run.error} /></Shell>;

  return (
    <Shell bg={screen === 'house' ? 'hall' : 'intro'}>
      {/* top bar: the act, the story clock, magnifiers, play time */}
      <header className="relative z-10 flex items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        <button type="button" onClick={onExit} aria-label="나가기" className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/8 ring-1 ring-white/12"><ArrowLeft size={18} /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-black tracking-[0.18em]" style={{ color: GOLD }}>PUZZLE CRIME · EP.2</p>
          <p className="truncate text-[14px] font-black">{inside ? (act.title ? `${act.no}막 · ${act.title}` : `${act.no}막`) : '퍼즐 저택 살인사건'}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1 font-mono text-[12px] font-bold ring-1 ring-white/12" title="이야기 시각 · 정오에 경찰이 도착한다"><Snowflake size={13} className="text-[#a8c8e8]" />{EPISODE2.clock.start}</span>
        {st && <Magnifiers n={st.tokens} />}
        {st && <span className="hidden items-center gap-1 font-mono text-[12px] font-bold text-white/60 min-[380px]:inline-flex"><Clock size={13} />{clock(run.clockMs)}</span>}
      </header>

      <main className="relative z-0 min-h-0 flex-1 overflow-y-auto px-4 pb-28">
        {!st ? <p className="mt-24 text-center text-[13px] font-bold text-white/50">저택으로 가는 길…</p>
          : screen === 'intro' ? <Invitation onRead={readLetter} />
          : screen === 'porch' ? <Porch onSubmit={tryDoor} wrongs={st.wrongs.door ?? 0} onHint={() => { setHintError(null); setHintFor('door'); }} onLetter={() => openCard(registry.get('invite')!)} />
          : <HouseMap act={act.no} onRoom={(r) => { play('tap'); toast(r.key ? `${r.name} · 잠겨 있다` : `${r.name} · 조사는 곧 열려요`); }} />}
      </main>

      {/* bottom: the evidence box, a hint, the menu */}
      {st && <nav className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-2 bg-[linear-gradient(180deg,transparent,rgba(10,8,6,.92)_40%)] px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
        <button type="button" onClick={() => { play('tap'); setBox(true); }} className="ms-press relative inline-flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-[14px] font-black text-[#1d160f] sm:flex-none sm:px-8" style={{ background: GOLD }}>
          <Archive size={17} />증거함 <span className="rounded-full bg-black/15 px-2 text-[12px]">{cards.length}</span>
          {save.fresh.length > 0 && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#e5483e] ring-2 ring-[#15110d]" />}
        </button>
        <button type="button" onClick={() => { setHintError(null); setHintFor(openTargets[0] ?? 'door'); }} disabled={!openTargets.length} aria-label="힌트" className="ms-press grid h-[50px] w-[50px] place-items-center rounded-2xl bg-white/8 ring-1 ring-white/12 disabled:opacity-35"><Lightbulb size={19} className="text-[#ffd56a]" /></button>
        <button type="button" onClick={() => { const m = !muted; setMuted(m); setMute(m); }} aria-label={muted ? '소리 켜기' : '소리 끄기'} className="ms-press grid h-[50px] w-[50px] place-items-center rounded-2xl bg-white/8 ring-1 ring-white/12">{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
        <button type="button" onClick={() => setConfirmRestart(true)} aria-label="처음부터" className="ms-press grid h-[50px] w-[50px] place-items-center rounded-2xl bg-white/8 ring-1 ring-white/12"><RotateCcw size={17} /></button>
      </nav>}

      {box && <EvidenceBox cards={cards} fresh={save.fresh} onOpen={openCard} onClose={() => setBox(false)} />}
      {viewer && <ClueViewer clue={viewer} no={save.clues.indexOf(viewer.id) + 1} pinned={save.pins[viewer.id]} titleOf={(id) => registry.get(id)?.title ?? id}
        onPin={(who) => setSave((p) => { const pins = { ...p.pins }; if (who) pins[viewer.id] = who; else delete pins[viewer.id]; return { ...p, pins }; })} onClose={() => setViewer(null)} />}
      {hintFor && st && <HintSheet target={hintFor} setTarget={(t) => { setHintFor(t); setHintError(null); }} open={openTargets.length ? openTargets : [hintFor]} texts={st.hints[hintFor] ?? []}
        tokens={st.tokens} member={st.member} pieces={wallet?.pieces ?? null} busy={hintBusy} error={hintError} onBuy={buyHint} onClose={() => setHintFor(null)} />}
      {confirmRestart && <div className="fixed inset-0 z-[97] grid place-items-center bg-black/70 p-6" onClick={() => setConfirmRestart(false)}>
        <div className="ms-zoom-in w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
          <p className="text-[16px] font-black">처음부터 다시 할까요?</p>
          <p className="mt-1.5 text-[12.5px] font-bold text-white/55">지금까지 연 자물쇠와 모은 카드가 사라져요.</p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setConfirmRestart(false)} className="ms-press flex-1 rounded-2xl bg-white/10 py-3 text-[14px] font-black">계속하기</button>
            <button type="button" onClick={async () => { setConfirmRestart(false); if (await run.restart()) { play('whoosh'); toast('새 수사를 시작했어요'); } }} className="ms-press flex-1 rounded-2xl py-3 text-[14px] font-black text-[#1d160f]" style={{ background: GOLD }}>처음부터</button>
          </div>
        </div>
      </div>}
      {run.askResume && st && <div className="fixed inset-0 z-[97] grid place-items-center bg-black/70 p-6">
        <div className="ms-zoom-in w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10">
          <p className="text-[16px] font-black">이어서 수사할까요?</p>
          <p className="mt-1.5 text-[12.5px] font-bold text-white/55">자물쇠 {st.solved.length}개 · 카드 {cards.length}장 · {clock(st.active_ms + st.penalty_ms)}</p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={async () => { if (await run.restart()) play('whoosh'); }} className="ms-press flex-1 rounded-2xl bg-white/10 py-3 text-[14px] font-black">처음부터</button>
            <button type="button" onClick={() => { run.setAskResume(false); play('tap'); }} className="ms-press flex-1 rounded-2xl py-3 text-[14px] font-black text-[#1d160f]" style={{ background: GOLD }}>이어하기</button>
          </div>
        </div>
      </div>}
      {toastText && <div key={toastText.key} className="ms-toast pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),64px)] z-[120] flex justify-center px-4" onAnimationEnd={() => setToast(null)}>
        <p className="rounded-full bg-[#f6efe2] px-4 py-2.5 text-[13px] font-black text-[#1d160f] shadow-[0_10px_30px_rgba(0,0,0,.5)]">{toastText.text}</p>
      </div>}
    </Shell>
  );
}

/** The frame of every screen: the night-blue gradient, a room picture behind it (public/puzzle-mansion/bg, no text in
 *  any of them) and the snow. */
function Shell({ children, bg }: { children: React.ReactNode; bg?: string }) {
  return (
    <div className="ms-root fixed inset-0 z-[70] flex flex-col overflow-hidden break-keep text-[#f3ece0]" style={{ background: `radial-gradient(120% 70% at 50% 0%, #2b3340 0%, ${INK} 62%)` }}>
      <style>{MS_CSS}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
      {bg && <img key={bg} src={`${MANSION_ART}/bg/${bg}.webp`} alt="" aria-hidden className="ms-fade pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30" />}
      {bg && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(21,17,13,.55),rgba(21,17,13,.82)_55%,#15110d)]" />}
      <Snow />
      {children}
    </div>
  );
}

/** Falling snow, drawn once in CSS (no timer). */
function Snow() {
  return <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(2px_2px_at_20px_30px,#fff,transparent),radial-gradient(1.5px_1.5px_at_90px_120px,#fff,transparent),radial-gradient(2px_2px_at_160px_60px,#fff,transparent),radial-gradient(1px_1px_at_230px_160px,#fff,transparent)] [background-size:260px_200px] motion-safe:animate-[pm-snow_14s_linear_infinite]">
    <style>{'@keyframes pm-snow { from { background-position: 0 0; } to { background-position: 40px 400px; } }'}</style>
  </div>;
}

function Notice({ title, body }: { title: string; body: string }) {
  return <div className="m-auto max-w-[340px] p-6 text-center"><Lock className="mx-auto" style={{ color: GOLD }} /><p className="mt-3 text-[17px] font-black">{title}</p><p className="mt-2 text-[13px] font-bold leading-6 text-white/60">{body}</p></div>;
}

// ── 1. The invitation ──────────────────────────────────────────────────────────────────────────────────────────────
function Invitation({ onRead }: { onRead: () => void }) {
  const [open, setOpen] = useState(false);
  const L = EPISODE2.letter;
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-5 py-6">
      <p className="ms-fade text-center text-[12.5px] font-bold leading-6 text-white/65">12월 23일 아침, 밤새 내린 눈으로 길이 끊긴 안개봉 중턱.<br />초대장 한 장을 들고 고개에서 눈길을 걸어 올라왔다.</p>
      {!open ? (
        <button type="button" onClick={() => { play('flip'); setOpen(true); }} className="ms-press ms-zoom group relative flex flex-col items-center">
          <span className="relative block h-[200px] w-[300px] max-w-[86vw] rounded-[6px] bg-[#efe4cf] shadow-[0_24px_60px_rgba(0,0,0,.55)] [background-image:linear-gradient(155deg,transparent_49.5%,#d9c9ab_50%,transparent_50.5%),linear-gradient(25deg,transparent_49.5%,#d9c9ab_50%,transparent_50.5%)]">
            <span className="absolute left-1/2 top-[46%] grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#8a1f1a] text-[20px] font-black text-[#f3d9a8] shadow-[inset_0_-3px_6px_rgba(0,0,0,.35)]">★</span>
            <span className="absolute bottom-3 left-4 font-serif text-[13px] font-bold text-[#5a4030]">탐정님께</span>
            <span className="absolute right-3 top-3 -rotate-12 rounded-full border-2 border-[#3d5a8a]/60 px-2 py-2 text-center text-[9.5px] font-black leading-tight text-[#3d5a8a]/75">안개봉<br />12.21</span>
          </span>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-[15px] font-black text-[#1d160f]" style={{ background: GOLD }}><Mail size={16} />초대장 뜯기</span>
        </button>
      ) : (
        <div className="ms-letter ms-fade-up w-full max-w-[380px] rounded-[6px] bg-[#f6eedd] p-5 font-serif text-[#33271d] shadow-[0_20px_50px_rgba(0,0,0,.5)] [background-image:repeating-linear-gradient(#f6eedd_0_27px,#e6d9bf_27px_28px)]">
          {L.body.map((l, i) => <p key={i} className={`text-[14.5px] leading-[28px] ${i === L.body.length - 1 ? 'mt-2 text-right' : ''}`}><LetterLine text={l} /></p>)}
          <p className="text-right text-[14.5px] leading-[28px]">{L.from} <span className="ml-1 inline-grid h-6 w-6 -rotate-6 place-items-center rounded-[4px] border-2 border-[#b3261e]/75 align-middle font-sans text-[9px] font-black text-[#b3261e]/80">崔</span></p>
          <p className="mt-2 text-[14px] font-bold leading-[28px] text-[#7a2a1e]"><LetterLine text={`추신. ${L.ps}`} /></p>
          <p className="mt-2 font-sans text-[11px] font-bold text-[#7a6a54]">소인: {L.postmark}</p>
        </div>
      )}
      {open && <button type="button" onClick={onRead} className="ms-press ms-fade-up inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-black text-[#1d160f]" style={{ background: GOLD }}>현관 앞으로</button>}
    </div>
  );
}

// ── 2. The front door ──────────────────────────────────────────────────────────────────────────────────────────────
function Porch({ onSubmit, wrongs, onHint, onLetter }: { onSubmit: (code: string) => Promise<LockFeedback>; wrongs: number; onHint: () => void; onLetter: () => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-6">
      <div className="ms-fade relative w-full max-w-[380px] overflow-hidden rounded-[22px] p-4 ring-1 ring-white/10" style={{ background: 'linear-gradient(180deg,#3a2c20,#1e1712)' }}>
        <p className="text-[11px] font-black tracking-[0.2em]" style={{ color: GOLD }}>현관 · 퍼즐 자물쇠</p>
        <p className="mt-1.5 text-[13px] font-bold leading-6 text-white/70">묵직한 참나무 문에 회장이 만든 네 칸짜리 퍼즐 자물쇠가 달려 있다. 문 옆 머릿돌에는 눈이 소복이 쌓였다.</p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onLetter} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[12px] font-black ring-1 ring-white/15"><Mail size={13} />초대장 다시 보기</button>
          <button type="button" onClick={onHint} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[12px] font-black ring-1 ring-white/15"><Lightbulb size={13} className="text-[#ffd56a]" />힌트 ① 무료</button>
        </div>
      </div>
      <div className="w-full max-w-[380px]"><CodeLock spec={LOCK2.door} wrongs={wrongs} onSubmit={onSubmit} /></div>
    </div>
  );
}

// ── 3. The house ───────────────────────────────────────────────────────────────────────────────────────────────────
const FLOORS: { floor: Room['floor']; label: string }[] = [{ floor: 2, label: '2층' }, { floor: 1, label: '1층' }, { floor: 0, label: '밖' }];

function HouseMap({ act, onRoom }: { act: number; onRoom: (r: Room) => void }) {
  return (
    <div className="mx-auto w-full max-w-[520px] py-3">
      <p className="ms-fade text-[12.5px] font-bold leading-6 text-white/65">현관 너머로 괘종시계 소리가 들린다. 정오에 제설차와 함께 경찰이 온다. 그 전에, 이 집에서 무슨 일이 있었는지 밝혀야 한다.</p>
      {FLOORS.map(({ floor, label }) => (
        <section key={floor} className="mt-4">
          <p className="mb-1.5 text-[11px] font-black tracking-[0.2em] text-white/45">{label}</p>
          <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
            {EPISODE2.rooms.filter((r) => r.floor === floor).map((r) => {
              const later = r.act > act;
              return (
                <button key={r.id} type="button" disabled={later} onClick={() => onRoom(r)}
                  className={`ms-press relative flex min-h-[74px] flex-col justify-between rounded-2xl p-3 text-left ring-1 ${later ? 'bg-white/[.03] text-white/30 ring-white/8' : 'bg-white/[.07] ring-white/15'}`}>
                  <span className="text-[13.5px] font-black leading-tight">{later ? '???' : r.name}</span>
                  <span className="flex items-center gap-1 text-[10.5px] font-bold text-white/45">
                    {later ? <><Lock size={11} />{r.act}막</> : r.key ? <><KeyRound size={11} style={{ color: GOLD }} />{r.peek ? '문틈으로만' : '잠김'}</> : '살펴보기'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// ── The evidence box (phase 1: one list; the three tabs and the filing come in phase 2) ─────────────────────────────
function EvidenceBox({ cards, fresh, onOpen, onClose }: { cards: Clue[]; fresh: string[]; onOpen: (c: Clue) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="ms-sheet max-h-[86dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-[#1f1914] p-4 pb-[max(env(safe-area-inset-bottom),16px)] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[17px] font-black"><Archive size={18} style={{ color: GOLD }} />증거함</p>
          <button type="button" onClick={onClose} aria-label="닫기" className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/8"><X size={17} /></button>
        </div>
        {cards.length ? <div className="mt-3 grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">{cards.map((c, i) => <ClueTile key={c.id} clue={c} no={i + 1} fresh={fresh.includes(c.id)} onOpen={() => onOpen(c)} />)}</div>
          : <p className="mt-8 text-center text-[13px] font-bold text-white/45">아직 모은 증거가 없어요.</p>}
      </div>
    </div>
  );
}

