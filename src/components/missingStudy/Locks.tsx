"use client";

// Code locks: a brass padlock over a big thumb keypad (digits), a typed answer (word) and a colour keypad.
// Wrong codes shake the lock (+30 s on the clock, said on the lock); a right one springs the shackle.
import { useEffect, useState } from 'react';
import { Delete, Lock, LockOpen } from 'lucide-react';
import type { LockSpec } from '@/lib/missingStudy/types';
import { VAULT_COLORS } from '@/lib/missingStudy/puzzles';
import { buzz, play } from '@/lib/missingStudy/sfx';

export type LockFeedback = 'idle' | 'busy' | 'wrong' | 'open' | 'slow';

export function Padlock({ state, small }: { state: LockFeedback; small?: boolean }) {
  const open = state === 'open';
  return (
    <svg viewBox="0 0 60 70" className={`${small ? 'h-12' : 'h-20'} w-auto ${state === 'wrong' ? 'ms-shake' : ''}`} aria-hidden>
      <path d={open ? 'M17 30 L17 18 C17 8 43 8 43 18 L43 22' : 'M17 30 L17 18 C17 8 43 8 43 18 L43 30'} fill="none" stroke="#c9ccd4" strokeWidth="6" strokeLinecap="round"
        className={open ? 'ms-shackle' : ''} />
      <rect x="8" y="28" width="44" height="36" rx="7" fill={state === 'wrong' ? '#c0483e' : '#e0a43a'} stroke="#2b2118" strokeWidth="2" style={{ transition: 'fill .2s' }} />
      <rect x="12" y="32" width="36" height="5" rx="2.5" fill="#fff" opacity=".25" />
      <circle cx="30" cy="45" r="4.4" fill="#2b2118" /><path d="M30 46 L30 55" stroke="#2b2118" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

function Slots({ value, length, state }: { value: string; length: number; state: LockFeedback }) {
  return (
    <div className={`flex justify-center gap-2 ${state === 'wrong' ? 'ms-shake' : ''}`}>
      {Array.from({ length }, (_, i) => (
        <div key={i} className={`flex h-14 w-12 items-center justify-center rounded-xl border-2 font-mono text-[28px] font-black transition
          ${state === 'open' ? 'border-[#8ff0c0] bg-[#8ff0c0]/15 text-[#8ff0c0]' : state === 'wrong' ? 'border-[#ff7a7a] bg-[#ff7a7a]/10 text-[#ff9a9a]' : i === value.length ? 'border-[#e0a43a] bg-white/5 text-white' : 'border-white/15 bg-white/[0.04] text-white'}`}>
          {value[i] ?? ''}
        </div>
      ))}
    </div>
  );
}

const NOTE: Record<LockFeedback, string> = {
  idle: '', busy: '확인 중…', wrong: '맞지 않아요 · +30초', open: '열렸다!', slow: '잠깐, 천천히 다시 눌러 보세요',
};

/** The lock UI for code kinds. `submit` returns the result state. */
export function CodeLock({ spec, onSubmit, wrongs }: { spec: LockSpec; onSubmit: (code: string) => Promise<LockFeedback>; wrongs: number }) {
  const [value, setValue] = useState('');
  const [state, setState] = useState<LockFeedback>('idle');
  const len = spec.length ?? 4;
  useEffect(() => { if (state === 'wrong' || state === 'slow') { const t = window.setTimeout(() => { setState('idle'); setValue(''); }, 900); return () => window.clearTimeout(t); } }, [state]);
  const send = async (code: string) => {
    setState('busy');
    const r = await onSubmit(code);
    setState(r);
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); }
  };
  const press = (d: string) => {
    if (state !== 'idle') return;
    play('type'); buzz(5);
    const v = (value + d).slice(0, len);
    setValue(v);
    if (spec.kind !== 'word' && v.length === len) void send(v);
  };
  const back = () => { if (state === 'idle') { setValue((v) => v.slice(0, -1)); play('tap'); } };

  return (
    <div className="flex flex-col items-center gap-3">
      <Padlock state={state} />
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {spec.kind === 'word' ? (
        <form className="flex w-full max-w-[300px] gap-2" onSubmit={(e) => { e.preventDefault(); if (value.trim() && state === 'idle') void send(value); }}>
          <input value={value} onChange={(e) => setValue(e.target.value.slice(0, 12))} placeholder={spec.placeholder} autoComplete="off" enterKeyHint="done"
            className={`h-14 min-w-0 flex-1 rounded-xl border-2 bg-white/5 px-4 text-[20px] font-black text-white outline-none placeholder:text-white/25 focus:border-[#e0a43a] ${state === 'wrong' ? 'ms-shake border-[#ff7a7a]' : state === 'open' ? 'border-[#8ff0c0]' : 'border-white/15'}`} />
          <button type="submit" disabled={!value.trim() || state !== 'idle'} className="h-14 rounded-xl bg-[#e0a43a] px-5 text-[15px] font-black text-[#2b2118] transition active:scale-95 disabled:opacity-40">확인</button>
        </form>
      ) : spec.kind === 'colors' ? (
        <>
          <div className={`flex justify-center gap-2 ${state === 'wrong' ? 'ms-shake' : ''}`}>
            {Array.from({ length: len }, (_, i) => { const k = Number(value[i]); const c = VAULT_COLORS[k - 1];
              return <div key={i} className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-[18px] font-black ${state === 'open' ? 'border-[#8ff0c0]' : i === value.length ? 'border-[#e0a43a]' : 'border-white/15'}`} style={{ background: c ? c.hex : 'rgba(255,255,255,.04)' }}>{c ? <span className="text-white drop-shadow">{c.shape}</span> : null}</div>; })}
          </div>
          <div className="grid w-full max-w-[320px] grid-cols-5 gap-2">
            {VAULT_COLORS.map((c) => <button key={c.id} type="button" onClick={() => press(String(c.id))} aria-label={c.name}
              className="flex aspect-square flex-col items-center justify-center rounded-2xl text-white shadow-[inset_0_-4px_0_rgba(0,0,0,.25)] transition active:translate-y-0.5 active:scale-95" style={{ background: c.hex }}>
              <span className="text-[18px] drop-shadow">{c.shape}</span><span className="text-[10px] font-black">{c.name}</span>
            </button>)}
          </div>
          <button type="button" onClick={back} className="flex items-center gap-1 rounded-full border border-white/15 px-4 py-2 text-[12px] font-bold text-white/70 active:scale-95"><Delete size={14} />하나 지우기</button>
        </>
      ) : (
        <>
          <Slots value={value} length={len} state={state} />
          <div className="grid w-full max-w-[300px] grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <Key key={d} onPress={() => press(d)}>{d}</Key>)}
            <div />
            <Key onPress={() => press('0')}>0</Key>
            <Key onPress={back} label="지우기"><Delete size={22} /></Key>
          </div>
        </>
      )}
      <p className={`min-h-[18px] text-[12px] font-black ${state === 'wrong' ? 'text-[#ff9a9a]' : state === 'open' ? 'text-[#8ff0c0]' : 'text-white/50'}`}>
        {state === 'open' ? <span className="inline-flex items-center gap-1"><LockOpen size={13} />{NOTE.open}</span> : NOTE[state] || (wrongs >= 3 ? <span className="inline-flex items-center gap-1 text-[#ffd98a]"><Lock size={12} />틀린 횟수 {wrongs} · 막히면 힌트를 써 보세요</span> : wrongs ? <span className="inline-flex items-center gap-1"><Lock size={12} />틀린 횟수 {wrongs}</span> : '')}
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
