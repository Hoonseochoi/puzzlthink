"use client";

// A number lock for any 퍼즐 크라임 episode (bible EP.2 18-5 「숫자 넣기」): the keypad, the last five tries above it (wrong
// ones struck through in red), a warning instead of a try when the same number is entered again, the shape of a date
// lock ("월일 4자리"), and the 「규칙」 button. Tries are kept in this browser per run and lock; the server checks the code.
import { useEffect, useState } from 'react';
import { BookOpen, Delete, LockOpen } from 'lucide-react';
import type { LockSpec } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { Padlock, type LockFeedback } from './Locks';
import { say, sayAll } from '@/lib/missingStudy/say';

const SHAPE: Record<NonNullable<LockSpec['shape']>, string> = { year: '연도 4자리 (예: 1998)', mmdd: '월일 4자리 (예: 1225)', yymmdd: '6자리 YYMMDD (예: 981225)' };
type Tried = { code: string; ok: boolean };

function useTried(key: string): [Tried[], (t: Tried) => void] {
  // read once on mount (a lock screen is mounted per run and lock)
  const [list, setList] = useState<Tried[]>(() => { try { return typeof window === 'undefined' ? [] : JSON.parse(localStorage.getItem(key) ?? '[]') as Tried[]; } catch { return []; } });
  const add = (t: Tried) => setList((p) => {
    const next = [t, ...p.filter((x) => x.code !== t.code)].slice(0, 20);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* optional */ }
    return next;
  });
  return [list, add];
}

export function NumberLock({ spec, run, onSubmit, onRules, penaltyNote }: {
  spec: LockSpec; run: string; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void;
  /** The line under a wrong try ("맞지 않아요"; EP.1 adds "+30초"). */
  penaltyNote?: string;
}) {
  const len = spec.length ?? 4;
  const [value, setValue] = useState('');
  const [state, setState] = useState<LockFeedback>('idle');
  const [again, setAgain] = useState(false);
  const [tried, addTried] = useTried(`puzzlthink:crime-tries:${run}:${spec.id}`);
  useEffect(() => { if (state === 'wrong' || state === 'slow') { const t = window.setTimeout(() => { setState('idle'); setValue(''); }, 900); return () => window.clearTimeout(t); } }, [state]);
  useEffect(() => { if (again) { const t = window.setTimeout(() => { setAgain(false); setValue(''); }, 1300); return () => window.clearTimeout(t); } }, [again]);

  const send = async (code: string) => {
    if (tried.some((x) => x.code === code && !x.ok)) { setAgain(true); play('wrong'); buzz(20); return; }
    setState('busy');
    const r = await onSubmit(code);
    setState(r);
    if (r === 'wrong') { addTried({ code, ok: false }); play('wrong'); buzz([60, 40, 60]); }
    if (r === 'open') { addTried({ code, ok: true }); play('unlock'); buzz([20, 40, 80]); }
  };
  const press = (d: string) => {
    if (state !== 'idle' || again) return;
    play('type'); buzz(5);
    const v = (value + d).slice(0, len);
    setValue(v);
    if (v.length === len) void send(v);
  };
  const back = () => { if (state === 'idle') { setValue((v) => v.slice(0, -1)); play('tap'); } };

  return (
    <div className="flex flex-col items-center gap-3">
      <Padlock state={state} />
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {spec.shape && <p className="rounded-full bg-white/8 px-3 py-1 text-[11.5px] font-black text-[#ffd98a] ring-1 ring-white/10">{sayAll(SHAPE)[spec.shape]}</p>}
      {/* the last tries: wrong ones struck through */}
      {tried.length > 0 && <div className="flex flex-wrap justify-center gap-1.5" aria-label={say('최근 넣은 번호')}>
        {tried.slice(0, 5).map((x) => <span key={x.code} className={`rounded-md px-2 py-0.5 font-mono text-[12px] font-black ${x.ok ? 'bg-[#1f7a4d]/40 text-[#8ff0c0]' : 'bg-[#ff7a7a]/12 text-[#ff9a9a] line-through decoration-2'}`}>{x.code}</span>)}
      </div>}
      <div className={`flex justify-center gap-2 ${state === 'wrong' ? 'ms-shake' : ''}`}>
        {Array.from({ length: len }, (_, i) => (
          <span key={i} className={`flex h-14 w-12 items-center justify-center rounded-xl border-2 font-mono text-[26px] font-black ${state === 'open' ? 'border-[#8ff0c0] text-[#8ff0c0]' : state === 'wrong' ? 'border-[#ff7a7a] text-[#ff9a9a]' : i === value.length ? 'border-[#e0a43a] text-white' : 'border-white/15 text-white'}`}>{value[i] ?? ''}</span>
        ))}
      </div>
      <div className="grid w-full max-w-[300px] grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <Key key={d} onPress={() => press(d)}>{d}</Key>)}
        {onRules ? <Key onPress={() => { play('tap'); onRules(); }} label={say('규칙')}><BookOpen size={20} /></Key> : <div />}
        <Key onPress={() => press('0')}>0</Key>
        <Key onPress={back} label={say('지우기')}><Delete size={22} /></Key>
      </div>
      <p className={`min-h-[18px] text-[12px] font-black ${again ? 'text-[#ffd98a]' : state === 'wrong' ? 'text-[#ff9a9a]' : state === 'open' ? 'text-[#8ff0c0]' : 'text-white/50'}`}>
        {again ? say('이미 넣어 본 번호예요') : state === 'open' ? <span className="inline-flex items-center gap-1"><LockOpen size={13} />{say('열렸다')}</span>
          : state === 'wrong' ? (penaltyNote ?? say('맞지 않아요')) : state === 'slow' ? say('잠깐, 천천히 다시') : state === 'busy' ? say('확인 중…') : ''}
      </p>
    </div>
  );
}

function Key({ children, onPress, label }: { children: React.ReactNode; onPress: () => void; label?: string }) {
  return (
    <button type="button" onClick={onPress} aria-label={label}
      className="flex h-[58px] items-center justify-center rounded-2xl bg-white/[0.07] font-mono text-[26px] font-black text-white shadow-[inset_0_-3px_0_rgba(0,0,0,.35)] ring-1 ring-white/10 transition active:translate-y-0.5 active:bg-[#e0a43a]/30">
      {children}
    </button>
  );
}
