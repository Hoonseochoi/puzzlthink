"use client";

// EP.3 number locks that are not phones, each drawn as the thing it is, so nine number locks never feel like one:
//   safe   a hotel-cabin safe: steel door, red LED readout, round steel keys
//   deck   a deck keypad: hazard-striped frame, rubber keys, two status lamps, no readout
//   sms    a verification-code screen: six underlined boxes, a light number pad, a running timer
//   album  a hidden album's passcode sheet: six dots, round glass keys
//   memo   a locked note: yellow paper header, four dots
// The server checks the code; the skin is sent with the reveal (ep3.keypads), never decided here.
import { useEffect, useState } from 'react';
import { Delete, Lock, MessageSquare, StickyNote } from 'lucide-react';
import type { LockSpec } from '@/lib/missingStudy/types';
import type { LockFeedback } from '@/lib/missingStudy/useCrimeRun';
import { buzz, play } from '@/lib/missingStudy/sfx';

export type Keypad3 = 'safe' | 'deck' | 'sms' | 'album' | 'memo';
type Tried = { code: string; ok: boolean };

function useTried(key: string): [Tried[], (t: Tried) => void] {
  const [list, setList] = useState<Tried[]>(() => { try { return typeof window === 'undefined' ? [] : JSON.parse(localStorage.getItem(key) ?? '[]') as Tried[]; } catch { return []; } });
  const add = (t: Tried) => setList((p) => {
    const next = [t, ...p.filter((x) => x.code !== t.code)].slice(0, 20);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* optional */ }
    return next;
  });
  return [list, add];
}

/** Shared entry logic: digits in, a try when full, a wrong try clears after a beat, the same wrong number warns instead. */
function useEntry(spec: LockSpec, run: string, onSubmit: (code: string) => Promise<LockFeedback>) {
  const len = spec.length ?? 4;
  const [value, setValue] = useState('');
  const [state, setState] = useState<LockFeedback>('idle');
  const [again, setAgain] = useState(false);
  const [tried, addTried] = useTried(`puzzlthink:crime-tries:${run}:${spec.id}`);
  useEffect(() => { if (state === 'wrong' || state === 'slow') { const t = window.setTimeout(() => { setState('idle'); setValue(''); }, 1000); return () => window.clearTimeout(t); } }, [state]);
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
  return { len, value, state, again, tried, press, back };
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function TriedRow({ tried, dark = true }: { tried: Tried[]; dark?: boolean }) {
  if (!tried.length) return null;
  return <div className="flex flex-wrap justify-center gap-1.5" aria-label="최근 넣은 번호">
    {tried.slice(0, 5).map((x) => <span key={x.code} className={`rounded-md px-2 py-0.5 font-mono text-[12px] font-black ${x.ok ? 'bg-[#1f7a4d]/40 text-[#8ff0c0]'
      : dark ? 'bg-[#ff7a7a]/12 text-[#ff9a9a] line-through decoration-2' : 'bg-[#d33]/10 text-[#c33] line-through decoration-2'}`}>{x.code}</span>)}
  </div>;
}

function Status({ again, state, dark = true }: { again: boolean; state: LockFeedback; dark?: boolean }) {
  const text = again ? '이미 넣어 본 번호예요' : state === 'open' ? '열렸다' : state === 'wrong' ? '맞지 않아요' : state === 'slow' ? '잠깐, 천천히 다시' : state === 'busy' ? '확인 중…' : '';
  const tone = again ? (dark ? 'text-[#ffd98a]' : 'text-[#a06a00]') : state === 'wrong' ? (dark ? 'text-[#ff9a9a]' : 'text-[#c33]') : state === 'open' ? (dark ? 'text-[#8ff0c0]' : 'text-[#1f7a4d]') : dark ? 'text-white/50' : 'text-black/45';
  return <p className={`min-h-[18px] text-center text-[12px] font-black ${tone}`}>{text}</p>;
}

export function KeypadLock({ skin, spec, run, onSubmit }: { skin: Keypad3; spec: LockSpec; run: string; onSubmit: (code: string) => Promise<LockFeedback> }) {
  const e = useEntry(spec, run, onSubmit);
  const shake = e.state === 'wrong' ? 'ms-shake' : '';
  const prompt = spec.prompt ? <p className="text-center text-[13px] font-bold leading-snug text-white/75">{spec.prompt}</p> : null;

  if (skin === 'safe') {
    const shown = e.state === 'wrong' ? 'Err' : e.state === 'open' ? 'OPEn' : e.again ? '----' : Array.from({ length: e.len }, (_, i) => e.value[i] ?? '-').join('');
    return <div className="flex flex-col items-center gap-3" data-keypad="safe">
      {prompt}
      <div className={`w-full max-w-[310px] rounded-[22px] bg-[linear-gradient(160deg,#5b616b,#2b3038_55%,#1d2127)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_10px_30px_rgba(0,0,0,.5)] ring-1 ring-black/60 ${shake}`}>
        <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-black tracking-[.25em] text-white/40"><span>ELECTRONIC SAFE</span><span className={`h-1.5 w-1.5 rounded-full ${e.state === 'open' ? 'bg-[#4dff9a] shadow-[0_0_6px_#4dff9a]' : e.state === 'wrong' ? 'bg-[#ff4d4d] shadow-[0_0_6px_#ff4d4d]' : 'bg-white/20'}`} /></div>
        <div className="mb-4 rounded-md bg-black px-3 py-2 text-right font-mono text-[30px] font-black tracking-[.35em] text-[#ff4d4d] shadow-[inset_0_2px_6px_rgba(0,0,0,.9)] [text-shadow:0_0_8px_rgba(255,77,77,.7)]" aria-live="polite">{shown}</div>
        <div className="grid grid-cols-3 gap-3 px-2">
          {DIGITS.map((d) => <button key={d} type="button" onClick={() => e.press(d)} className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#d9dde3,#8a9099_60%,#5c626b)] font-mono text-[22px] font-black text-[#1b1e22] shadow-[0_3px_0_#15181c] active:translate-y-0.5 active:shadow-none">{d}</button>)}
          <button type="button" onClick={e.back} aria-label="지우기" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#3a3f47] text-[13px] font-black text-white/70 shadow-[0_3px_0_#15181c] active:translate-y-0.5">CLR</button>
          <button type="button" onClick={() => e.press('0')} className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#d9dde3,#8a9099_60%,#5c626b)] font-mono text-[22px] font-black text-[#1b1e22] shadow-[0_3px_0_#15181c] active:translate-y-0.5 active:shadow-none">0</button>
          <div />
        </div>
      </div>
      <TriedRow tried={e.tried} /><Status again={e.again} state={e.state} />
    </div>;
  }

  if (skin === 'deck') {
    return <div className="flex flex-col items-center gap-3" data-keypad="deck">
      {prompt}
      <div className={`w-full max-w-[300px] rounded-2xl bg-[repeating-linear-gradient(135deg,#f2c230_0_14px,#1a1a1a_14px_28px)] p-[10px] shadow-[0_10px_30px_rgba(0,0,0,.5)] ${shake}`}>
        <div className="rounded-xl bg-[#2a2d31] p-4 shadow-[inset_0_2px_8px_rgba(0,0,0,.7)]">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] font-black tracking-[.3em] text-white/45">KEYPAD</span>
            <span className="flex gap-2">
              <span className={`h-3 w-3 rounded-full ${e.state === 'wrong' ? 'bg-[#ff3b3b] shadow-[0_0_10px_#ff3b3b]' : 'bg-[#5a1a1a]'}`} />
              <span className={`h-3 w-3 rounded-full ${e.state === 'open' ? 'bg-[#3bff7a] shadow-[0_0_10px_#3bff7a]' : 'bg-[#1a4a2a]'}`} />
            </span>
          </div>
          {/* no readout on a deck keypad: one small lamp per key pressed */}
          <div className="mb-4 flex justify-center gap-2.5" aria-label={`${e.value.length}자리 눌림`}>
            {Array.from({ length: e.len }, (_, i) => <span key={i} className={`h-2 w-6 rounded-sm ${i < e.value.length ? 'bg-[#f2c230] shadow-[0_0_6px_#f2c230]' : 'bg-white/10'}`} />)}
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {DIGITS.map((d) => <button key={d} type="button" onClick={() => e.press(d)} className="flex h-[52px] items-center justify-center rounded-lg bg-[#45494f] font-mono text-[22px] font-black text-[#d8dadd] shadow-[inset_0_-4px_0_rgba(0,0,0,.45),inset_0_1px_0_rgba(255,255,255,.15)] active:translate-y-0.5 active:bg-[#55595f]">{d}</button>)}
            <button type="button" onClick={e.back} aria-label="지우기" className="flex h-[52px] items-center justify-center rounded-lg bg-[#3a3d42] font-mono text-[20px] font-black text-white/60 shadow-[inset_0_-4px_0_rgba(0,0,0,.45)] active:translate-y-0.5">✱</button>
            <button type="button" onClick={() => e.press('0')} className="flex h-[52px] items-center justify-center rounded-lg bg-[#45494f] font-mono text-[22px] font-black text-[#d8dadd] shadow-[inset_0_-4px_0_rgba(0,0,0,.45),inset_0_1px_0_rgba(255,255,255,.15)] active:translate-y-0.5">0</button>
            <div className="flex h-[52px] items-center justify-center rounded-lg bg-[#3a3d42] font-mono text-[20px] font-black text-white/25">#</div>
          </div>
        </div>
      </div>
      <TriedRow tried={e.tried} /><Status again={e.again} state={e.state} />
    </div>;
  }

  if (skin === 'sms') {
    return <SmsPad e={e} prompt={spec.prompt} shake={shake} />;
  }

  // album · memo: a phone's own passcode sheet (dots), dark glass for the album, yellow paper for the memo
  const memo = skin === 'memo';
  return <div className="flex flex-col items-center gap-3" data-keypad={skin}>
    <div className={`w-full max-w-[320px] overflow-hidden rounded-[26px] ${memo ? 'bg-[#fbf6e4]' : 'bg-[linear-gradient(180deg,#1c1f2b,#0c0e15)] ring-1 ring-white/10'}`}>
      {memo
        ? <div className="flex items-center gap-2 bg-[#f6d860] px-4 py-3 text-[#4a3a00]"><StickyNote size={17} /><span className="text-[14px] font-black">잠긴 메모</span></div>
        : <div className="flex flex-col items-center gap-1 pt-5"><Lock size={22} className="text-white/70" /><span className="text-[14px] font-black text-white">앨범 암호</span></div>}
      <div className="px-5 pb-5 pt-3">
        {spec.prompt && <p className={`mb-3 text-center text-[12.5px] font-bold leading-snug ${memo ? 'text-[#5b5030]' : 'text-white/65'}`}>{spec.prompt}</p>}
        <div className={`mb-4 flex justify-center gap-3.5 ${shake}`}>
          {Array.from({ length: e.len }, (_, i) => <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 ${e.state === 'open' ? 'border-[#2fbf71] bg-[#2fbf71]'
            : e.state === 'wrong' ? 'border-[#e04848] bg-[#e04848]' : i < e.value.length ? (memo ? 'border-[#4a3a00] bg-[#4a3a00]' : 'border-white bg-white') : memo ? 'border-[#4a3a00]/50' : 'border-white/60'}`} />)}
        </div>
        <div className="grid grid-cols-3 gap-x-5 gap-y-3 px-2">
          {DIGITS.map((d) => <button key={d} type="button" onClick={() => e.press(d)} className={`mx-auto flex h-[60px] w-[60px] items-center justify-center rounded-full text-[26px] font-semibold active:scale-95 ${memo ? 'bg-[#efe6c6] text-[#3a3000]' : 'bg-white/12 text-white backdrop-blur'}`}>{d}</button>)}
          <div />
          <button type="button" onClick={() => e.press('0')} className={`mx-auto flex h-[60px] w-[60px] items-center justify-center rounded-full text-[26px] font-semibold active:scale-95 ${memo ? 'bg-[#efe6c6] text-[#3a3000]' : 'bg-white/12 text-white'}`}>0</button>
          <button type="button" onClick={e.back} aria-label="지우기" className={`mx-auto flex h-[60px] w-[60px] items-center justify-center ${memo ? 'text-[#3a3000]' : 'text-white/80'}`}><Delete size={24} /></button>
        </div>
      </div>
    </div>
    <TriedRow tried={e.tried} /><Status again={e.again} state={e.state} />
  </div>;
}

function SmsPad({ e, prompt, shake }: { e: ReturnType<typeof useEntry>; prompt?: string; shake: string }) {
  // the timer only sets the scene: the code never expires
  const [left, setLeft] = useState(179);
  useEffect(() => { const t = window.setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 179)), 1000); return () => window.clearInterval(t); }, []);
  return <div className="flex flex-col items-center gap-3" data-keypad="sms">
    <div className="w-full max-w-[330px] overflow-hidden rounded-[22px] bg-white text-[#1b1d22]">
      <div className="flex items-center gap-2 border-b border-black/8 px-4 py-3"><MessageSquare size={16} className="text-[#3478f6]" /><span className="text-[14px] font-black">본인 확인</span></div>
      <div className="px-5 pb-4 pt-4">
        <p className="text-[13px] font-bold text-black/70">{prompt ?? '문자로 받은 인증번호를 넣어 주세요.'}</p>
        <div className={`mt-4 flex justify-between gap-2 ${shake}`}>
          {Array.from({ length: e.len }, (_, i) => <span key={i} className={`flex h-12 flex-1 items-end justify-center border-b-[3px] pb-1 font-mono text-[24px] font-black ${e.state === 'open' ? 'border-[#1f9d5a] text-[#1f9d5a]'
            : e.state === 'wrong' ? 'border-[#e04848] text-[#e04848]' : i === e.value.length ? 'border-[#3478f6]' : 'border-black/15'}`}>{e.value[i] ?? ''}</span>)}
        </div>
        <p className="mt-2 text-right font-mono text-[12px] font-bold text-[#e04848]">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</p>
      </div>
      <div className="grid grid-cols-3 gap-px bg-black/10">
        {DIGITS.map((d) => <button key={d} type="button" onClick={() => e.press(d)} className="h-[54px] bg-[#f4f5f7] text-[24px] font-semibold active:bg-[#dde0e5]">{d}</button>)}
        <div className="bg-[#f4f5f7]" />
        <button type="button" onClick={() => e.press('0')} className="h-[54px] bg-[#f4f5f7] text-[24px] font-semibold active:bg-[#dde0e5]">0</button>
        <button type="button" onClick={e.back} aria-label="지우기" className="flex h-[54px] items-center justify-center bg-[#f4f5f7] active:bg-[#dde0e5]"><Delete size={22} /></button>
      </div>
    </div>
    <TriedRow tried={e.tried} /><Status again={e.again} state={e.state} />
  </div>;
}
