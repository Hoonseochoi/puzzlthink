"use client";

// EP.3 (draft): a locked phone drawn as its lock screen. The wallpaper is a held card's picture from the server
// (ms_art); the words on it, the widget, the notification and what 「긴급」 opens all come with an earlier reveal
// (Phone3). The keypad sends the code like any digits lock. Nothing here knows an answer.
import { useContext, useEffect, useState } from 'react';
import { ChevronLeft, Delete, Lightbulb, Lock, Stethoscope, X } from 'lucide-react';
import type { LockSpec, Phone3 } from '@/lib/missingStudy/types';
import type { LockFeedback, Tried } from '@/lib/missingStudy/useCrimeRun';
import { CardArtContext } from '@/lib/missingStudy/cardArt';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { Portrait } from '../missingStudy/Cast';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PhoneLock({ spec, phone, onSubmit, onClose, onHint, inline }: {
  spec: LockSpec; phone: Phone3; onSubmit: (code: string) => Promise<Tried>; onClose: () => void; onHint: () => void;
  /** Drawn in a tab (the 「폰」 tab) instead of over everything. */
  inline?: boolean;
}) {
  const { CHAR } = useEpisode();
  const len = spec.length ?? 6;
  const [code, setCode] = useState('');
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [sos, setSos] = useState(false);
  const [tip, setTip] = useState(!!phone.tip);
  // someone's word on a wrong code, and how many plain wrong codes so far (「긴급」 blinks after a few)
  const [said, setSaid] = useState<{ who: NonNullable<Phone3['reacts']>[number]['who']; text: string } | null>(null);
  const [misses, setMisses] = useState(0);
  const [flash, setFlash] = useState(false);
  const wall = useWall(phone.wall);

  useEffect(() => {
    if (fb !== 'wrong' && fb !== 'slow') return;
    const t = window.setTimeout(() => { setFb('idle'); setCode(''); }, 1300);
    return () => window.clearTimeout(t);
  }, [fb]);

  const press = async (k: string) => {
    if (fb === 'busy' || fb === 'wrong' || fb === 'slow' || code.length >= len) return;
    play('tap'); setTip(false);
    const next = code + k;
    setCode(next);
    if (next.length < len) return;
    setFb('busy');
    const { fb: r, react: told } = await onSubmit(next);
    setFb(r);
    if (r !== 'wrong') return;
    play('wrong'); buzz([30, 50, 30]);
    const sorted = next.split('').sort().join('');
    // the server's word on the code; an older server still sends the words with the lock screen
    const react = told ?? (phone.reacts ?? []).find((x) => x.code === next || (x.digits && x.digits === sorted));
    setSaid(react ? { who: react.who, text: react.text } : null);
    if (react) return;
    const n = misses + 1;
    setMisses(n);
    if (phone.flashAfter && n % phone.flashAfter === 0) { setFlash(true); window.setTimeout(() => setFlash(false), 1600); }
  };
  const back = () => { if (fb === 'idle' && code) { play('tap'); setCode(code.slice(0, -1)); } };

  return (
    <div className={`${inline ? 'h-full' : 'fixed inset-0 z-[93]'} flex justify-center bg-black text-white`}>
      <div className="relative flex h-full w-full max-w-[480px] flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the server */}
        {wall && <img src={wall} alt="" className="ms-fade absolute inset-0 h-full w-full object-cover" />}
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.35)_0%,rgba(0,0,0,.05)_30%,rgba(0,0,0,.55)_58%,rgba(0,0,0,.82)_100%)]" />
        {(phone.marks ?? []).map((m) => <p key={m.text} className="pointer-events-none absolute inset-x-0 text-center font-mono text-[12px] font-black tracking-[0.3em] text-[#e9d9ff] [text-shadow:0_0_10px_#b48cff,0_0_22px_#7c4dff]" style={{ top: `${m.top}%` }}>{m.text}</p>)}

        {/* the game's own bar over the phone */}
        <div className={`relative z-10 flex items-center gap-2 px-3 ${inline ? 'pt-2' : 'pt-[max(env(safe-area-inset-top),10px)]'}`}>
          <button type="button" onClick={onClose} aria-label="닫기" className="ms-press grid h-10 w-10 place-items-center rounded-full bg-black/40 backdrop-blur"><ChevronLeft size={22} /></button>
          <p className="flex-1 truncate text-[13px] font-black text-white/80">{spec.title}</p>
          <button type="button" onClick={onHint} className="ms-press flex items-center gap-1 rounded-full bg-black/40 px-3 py-2 text-[12px] font-black text-[#ffd56a] backdrop-blur"><Lightbulb size={14} />힌트</button>
        </div>

        {said && <button type="button" onClick={() => setSaid(null)} className="ms-fade-up absolute inset-x-3 top-14 z-20 flex items-start gap-2.5 rounded-2xl bg-[#101c30]/90 p-3 text-left ring-1 ring-[#58c8e8]/40 backdrop-blur">
          <Portrait id={said.who} size={38} />
          <span className="min-w-0 flex-1"><span className="block text-[11.5px] font-black text-[#58c8e8]">✦ {CHAR[said.who]?.name}</span>
            <span className="mt-0.5 block break-keep text-[14px] font-bold leading-snug">{said.text}</span></span>
        </button>}

        {!said && tip && phone.tip && <button type="button" onClick={() => setTip(false)} className="ms-fade-up absolute inset-x-3 top-14 z-20 flex items-start gap-2.5 rounded-2xl bg-[#101c30]/90 p-3 text-left ring-1 ring-[#7fd8ff]/35 backdrop-blur">
          <Portrait id={phone.tip.who} expr={phone.tip.expr} size={38} />
          <span className="min-w-0 flex-1"><span className="block text-[11.5px] font-black text-[#7fd8ff]">{CHAR[phone.tip.who]?.name}</span>
            <span className="mt-0.5 block break-keep text-[14px] font-bold leading-snug">{phone.tip.text}</span></span>
        </button>}

        <div className="relative z-10 mt-auto px-5 pb-[max(env(safe-area-inset-bottom),14px)]">
          <div className="text-center">
            <p className="flex items-center justify-center gap-1 text-[13px] font-bold text-white/85"><Lock size={12} className="opacity-80" />{phone.date}</p>
            <p className={`${inline ? 'text-[40px]' : 'text-[52px]'} font-light leading-none tracking-tight`}>{phone.time}</p>
          </div>
          {(phone.widget || phone.notif) && <div className="mt-3 grid gap-2">
            {phone.widget && <div className="flex items-center justify-between rounded-2xl bg-white/15 px-3.5 py-2 backdrop-blur-md"><span className="text-[12px] font-bold text-white/80">{phone.widget.title}</span><span className="text-[15px] font-black">{phone.widget.value}</span></div>}
            {phone.notif && <div className="rounded-2xl bg-white/15 px-3.5 py-2 backdrop-blur-md"><p className="text-[11px] font-black text-white/60">{phone.notif.app}</p><p className="text-[12.5px] font-bold">{phone.notif.text}</p></div>}
          </div>}

          <div className={`mt-4 flex justify-center gap-3 ${fb === 'wrong' ? 'ms-shake' : ''}`} aria-label={`${code.length} / ${len}`}>
            {Array.from({ length: len }, (_, i) => <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 border-white ${i < code.length ? 'bg-white' : ''}`} />)}
          </div>
          <p className="mt-1.5 h-5 text-center text-[12.5px] font-bold text-[#ffb4b4]">{fb === 'wrong' ? (phone.wrong ?? '맞지 않아요') : fb === 'slow' ? '잠깐만요, 천천히 다시.' : ''}</p>

          <div className={`mx-auto mt-1 grid max-w-[300px] grid-cols-3 gap-x-5 ${inline ? 'gap-y-2' : 'gap-y-2.5'}`}>
            {KEYS.map((k) => <Key key={k} k={k} onPress={press} small={inline} />)}
            <span />
            <Key k="0" onPress={press} small={inline} />
            <button type="button" onClick={back} aria-label="지우기" className={`ms-press grid ${inline ? 'h-[54px]' : 'h-[62px]'} place-items-center rounded-full text-white/85 active:bg-white/10`}><Delete size={24} /></button>
          </div>

          {phone.emergency && <button type="button" onClick={() => { play('open'); setTip(false); setSaid(null); setSos(true); }}
            className={`ms-press mt-3 ${flash ? 'ms-hot-glow ring-4 ring-white/80' : ''} flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e5484d] ${inline ? 'py-3' : 'py-3.5'} text-[16px] font-black text-white shadow-[0_8px_24px_rgba(229,72,77,.35)]`}>
            <Stethoscope size={18} />긴급
          </button>}
        </div>

        {sos && phone.emergency && <div className="absolute inset-0 z-20 flex flex-col bg-black/70 backdrop-blur-sm" onClick={() => setSos(false)}>
          <div className="ms-sheet mt-auto rounded-t-[26px] bg-[#f6f4f0] p-5 pb-[max(env(safe-area-inset-bottom),18px)] text-[#1b1b1f]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#e5484d] text-white"><Stethoscope size={18} /></span>
              <p className="flex-1 text-[18px] font-black">{phone.emergency.title}</p>
              <button type="button" onClick={() => setSos(false)} aria-label="의료 정보 닫기" className="ms-press grid h-9 w-9 place-items-center rounded-full bg-black/10"><X size={17} /></button>
            </div>
            <ul className="mt-3 divide-y divide-black/10 rounded-2xl bg-white px-4 ring-1 ring-black/5">
              {phone.emergency.lines.map((l) => <li key={l} className="break-keep py-2.5 text-[14.5px] font-bold leading-snug">{l}</li>)}
            </ul>
            <button type="button" onClick={() => setSos(false)} className="ms-press mt-3 w-full rounded-2xl bg-[#1b1b1f] py-3 text-[14.5px] font-black text-white">잠금 화면으로</button>
          </div>
        </div>}
      </div>
    </div>
  );
}

function Key({ k, onPress, small }: { k: string; onPress: (k: string) => void; small?: boolean }) {
  return <button type="button" onClick={() => onPress(k)} className={`ms-press grid ${small ? 'h-[54px]' : 'h-[62px]'} place-items-center rounded-full bg-white/15 text-[27px] font-normal backdrop-blur-md active:bg-white/35`}>{k}</button>;
}

/** The wallpaper: a held card's picture, or nothing yet. */
function useWall(card?: string) {
  const load = useContext(CardArtContext);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (load && card) void load(card).then((u) => { if (alive) setSrc(u); });
    return () => { alive = false; };
  }, [load, card]);
  return src;
}
