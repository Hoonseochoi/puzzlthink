"use client";

// The culprit's moves: moments when someone acts on the phone the player holds. Each ends with its card in the
// notebook. Caught in time it is free; caught late (after the countdown) the card is still there, for +30 s.
//   text    a message arrives (a banner; caught as it shows)
//   delete  a message arrives and is deleted after a few seconds: capture it, or read it later in the notification log
//   lock    a remote lock of an app is requested: back it up before the countdown ends, or find the request record later
//   call    an incoming call: answer it, or play the voicemail later
//   scene   something happens in the room (EP.2: the lawyer by the fireplace, his phone left on a table): act before the
//           countdown ends, or pick it up later
import { useEffect, useRef, useState } from 'react';
import { BellRing, Camera, Eye, FolderLock, Hand, Phone, PhoneOff, ShieldAlert } from 'lucide-react';
import type { WatchView } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { Portrait } from './Cast';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { say, sayX } from '@/lib/missingStudy/say';

export function WatchMoment({ ev, onCatch }: { ev: WatchView; onCatch: (late: boolean) => void }) {
  const { CHAR } = useEpisode();
  const total = ev.show.seconds ?? 0;
  const [left, setLeft] = useState(total);
  const [phase, setPhase] = useState<'live' | 'late' | 'talk' | 'done'>('live');
  const [line, setLine] = useState(0);
  const caught = useRef(false);
  const who = ev.show.from;
  const take = (late: boolean) => { if (caught.current) return; caught.current = true; setPhase('done'); onCatch(late); };

  // a text message is caught as it lands
  useEffect(() => { if (ev.kind === 'text') { play('clue'); buzz([20, 40, 20]); const t = window.setTimeout(() => take(false), 4200); return () => window.clearTimeout(t); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // the countdown of a timed move
  useEffect(() => {
    if (ev.kind === 'text' || phase !== 'live') return;
    if (ev.kind === 'call') { play('open'); buzz([200, 120, 200, 120, 200]); }
    const t = window.setInterval(() => setLeft((s) => {
      if (s <= 1) { window.clearInterval(t); setPhase('late'); play('wrong'); return 0; }
      if (s <= 4) buzz(15);
      return s - 1;
    }), 1000);
    return () => window.clearInterval(t);
  }, [phase === 'live']); // eslint-disable-line react-hooks/exhaustive-deps
  // a call answered (or its voicemail): the lines play one by one, then the card
  const listen = (late: boolean) => {
    setPhase('talk'); setLine(0); play('tap');
    let i = 0;
    const t = window.setInterval(() => { i++; if (i >= ev.show.lines.length) { window.clearInterval(t); window.setTimeout(() => take(late), 900); } else setLine(i); }, 1300);
  };

  if (ev.kind === 'text') return (
    <div className="ms-toast pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),10px)] z-[112] flex justify-center px-3">
      <div className="flex w-full max-w-[400px] items-start gap-3 rounded-2xl bg-[#f6f3ee] p-3 text-[#1d1d22] shadow-[0_14px_40px_rgba(0,0,0,.55)] ring-2 ring-[#2f9e8f]">
        {who && <span className="shrink-0 overflow-hidden rounded-full bg-[#e7f4f1]"><Portrait id={who} size={40} /></span>}
        <div className="min-w-0"><p className="text-[11px] font-black text-[#2f9e8f]">{sayX('{0} · 지금', ev.show.title)}</p>{ev.show.lines.map((l) => <p key={l} className="text-[13.5px] font-bold leading-snug">{l}</p>)}</div>
      </div>
    </div>
  );

  const bar = total ? <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#ff5a5a] transition-[width] duration-1000 ease-linear" style={{ width: `${(left / total) * 100}%` }} /></div> : null;

  if (ev.kind === 'call') return (
    <div className="fixed inset-0 z-[112] flex flex-col items-center bg-[linear-gradient(180deg,#0f2436,#07121c)] px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-[max(env(safe-area-inset-top),40px)] text-white">
      <p className="text-[12px] font-black tracking-[0.3em] text-white/55">{phase === 'live' ? say('수신 전화') : phase === 'late' ? say('부재중 전화') : say('통화 중')}</p>
      <span className={`mt-6 overflow-hidden rounded-full bg-white/10 ring-4 ring-white/15 ${phase === 'live' ? 'ms-wiggle' : ''}`}>{who && <Portrait id={who} size={120} expr={phase === 'talk' ? 'nervous' : 'neutral'} />}</span>
      <p className="mt-4 text-[26px] font-black">{ev.show.title}</p>
      <p className="text-[13px] font-bold text-white/55">{ev.show.sub ?? say('휴대전화')}{phase === 'live' ? say(' · {0}초', left) : ''}</p>
      <div className="mt-8 min-h-[120px] w-full max-w-[340px] text-center">
        {phase === 'talk' && ev.show.lines.slice(0, line + 1).map((l, i) => <p key={i} className={`ms-fade-up text-[15px] font-bold leading-relaxed ${l.startsWith('(') ? 'italic text-white/60' : 'text-white'}`}>{l}</p>)}
        {phase === 'late' && <p className="ms-fade-up text-[13.5px] font-bold leading-relaxed text-[#ffd98a]">{ev.show.late}</p>}
      </div>
      <div className="mt-auto flex w-full max-w-[340px] justify-around">
        {phase === 'live' && <>
          <button type="button" onClick={() => { setPhase('late'); play('tap'); }} className="flex flex-col items-center gap-2 text-[12px] font-black"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e0383a]"><PhoneOff size={26} /></span>{say('거절')}</button>
          <button type="button" onClick={() => listen(false)} className="flex flex-col items-center gap-2 text-[12px] font-black"><span className="ms-blink flex h-16 w-16 items-center justify-center rounded-full bg-[#35c46a]"><Phone size={26} /></span>{say('받기')}</button>
        </>}
        {phase === 'late' && <button type="button" onClick={() => listen(true)} className="ms-press w-full rounded-2xl bg-white/12 py-3.5 text-[14px] font-black ring-1 ring-white/20">{say('음성 사서함 듣기 · +30초')}</button>}
      </div>
    </div>
  );

  // scene: a moment in the room, told as narration and what someone says, with a countdown and one thing to do
  if (ev.kind === 'scene') return (
    <div className="fixed inset-0 z-[112] flex items-center justify-center bg-black/70 p-5 backdrop-blur-[2px]">
      <div className="ms-zoom-in w-full max-w-[360px] rounded-3xl bg-[#231a14] p-4 text-[#f3ece0] shadow-[0_20px_60px_rgba(0,0,0,.6)] ring-2 ring-[#d4b06a]/70">
        <p className="flex items-center gap-1.5 text-[12px] font-black text-[#ffd98a]"><Eye size={15} />{ev.show.title}{phase === 'live' && total ? <span className="ml-auto font-mono">{sayX('{0}초', left)}</span> : null}</p>
        <div className="mt-2.5 space-y-2">{ev.show.lines.map((l) => l.startsWith('(')
          ? <p key={l} className="text-[13px] font-bold italic leading-snug text-white/60">{l}</p>
          : <div key={l} className="flex items-end gap-1.5">{who && <Portrait id={who} size={28} />}<p className="max-w-[82%] rounded-2xl rounded-bl-md bg-white/10 px-3 py-2 text-[13.5px] font-bold leading-snug">{l}</p></div>)}
        </div>
        {phase === 'live' && bar}
        {phase === 'live' && <button type="button" onClick={() => { play('unlock'); buzz([20, 40, 80]); take(false); }} className="ms-press mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d4b06a] py-3.5 text-[15px] font-black text-[#1d160f]">
          <Hand size={17} />{ev.show.action ?? say('지금')}</button>}
        {phase === 'late' && <>
          <p className="mt-3 text-[13px] font-bold leading-relaxed text-[#ffd98a]">{ev.show.late}</p>
          <button type="button" onClick={() => { play('flip'); take(true); }} className="ms-press mt-3 w-full rounded-2xl bg-white/12 py-3.5 text-[14px] font-black ring-1 ring-white/20">{say('뒤늦게 챙긴다 · +30초')}</button>
        </>}
      </div>
    </div>
  );

  // delete / lock: a card over the screen with a countdown
  const lock = ev.kind === 'lock';
  return (
    <div className="fixed inset-0 z-[112] flex items-center justify-center bg-black/70 p-5 backdrop-blur-[2px]">
      <div className={`ms-zoom-in w-full max-w-[360px] rounded-3xl p-4 shadow-[0_20px_60px_rgba(0,0,0,.6)] ring-2 ${lock ? 'bg-[#1b1f2a] text-white ring-[#ff5a5a]/70' : 'bg-[#e3ecea] text-[#1d1d22] ring-[#2f9e8f]'}`}>
        <p className={`flex items-center gap-1.5 text-[12px] font-black ${lock ? 'text-[#ff8a8a]' : 'text-[#2f9e8f]'}`}>{lock ? <ShieldAlert size={15} /> : <BellRing size={15} />}{ev.show.title}{phase === 'live' && total ? <span className="ml-auto font-mono">{sayX('{0}초', left)}</span> : null}</p>
        <div className="mt-2.5 space-y-2">
          {lock ? ev.show.lines.map((l) => <p key={l} className="text-[14px] font-bold leading-snug">{l}</p>)
            : ev.show.lines.map((l) => <div key={l} className="flex items-end gap-1.5">{who && <Portrait id={who} size={28} />}<p className={`max-w-[82%] rounded-2xl rounded-bl-md px-3 py-2 text-[13.5px] font-bold leading-snug ${phase === 'live' ? 'bg-white' : 'bg-white/60 italic text-black/40'}`}>{phase === 'live' ? l : say('삭제된 메시지입니다.')}</p></div>)}
        </div>
        {phase === 'live' && bar}
        {phase === 'live' && <button type="button" onClick={() => { play('unlock'); buzz([20, 40, 80]); take(false); }} className={`ms-press mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-white ${lock ? 'bg-[#e0383a]' : 'bg-[#2f9e8f]'}`}>
          {ev.show.action ? ev.show.action : lock ? <><FolderLock size={17} />{say('지금 백업')}</> : <><Camera size={17} />{say('지우기 전에 캡처')}</>}
        </button>}
        {phase === 'late' && <>
          <p className={`mt-3 text-[13px] font-bold leading-relaxed ${lock ? 'text-[#ffd98a]' : 'text-[#6a4c10]'}`}>{ev.show.late}</p>
          <button type="button" onClick={() => { play('flip'); take(true); }} className={`ms-press mt-3 w-full rounded-2xl py-3.5 text-[14px] font-black ${lock ? 'bg-white/12 text-white ring-1 ring-white/20' : 'bg-white text-[#1d1d22] ring-1 ring-black/10'}`}>{sayX('{0} · +30초', lock ? say('요청 기록 확인') : say('알림 기록 보기'))}</button>
        </>}
        {who && <p className={`mt-3 text-center text-[10.5px] font-bold ${lock ? 'text-white/35' : 'text-black/35'}`}>{sayX('누군가 이 휴대폰을 지켜보고 있다 · {0}', CHAR[who]?.name)}</p>}
      </div>
    </div>
  );
}
