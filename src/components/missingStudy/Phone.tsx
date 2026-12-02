"use client";

// The author's phone: a made-up OS ("고래 OS") with its own lock screen, home screen and apps. Nothing here copies
// a real phone or app: 톡톡 is a teal messenger, 피드 an orange photo journal with stamp-shaped stories, 바로주차 a
// blue parking pass, 소리함 a voice recorder, 물때표 a tide table, 스크랩 a saved-pages folder, 바다문 a door-lock app.
// Apps open with a zoom from their icon; the back chevron (and the system back) returns home.
import { Pic, SCENE } from './Art';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BatteryFull, Car, CarTaxiFront, ChevronLeft, DoorClosed, DoorOpen, FolderLock, Footprints, Heart, Images, Lightbulb, Lock, Mail, Map as MapIcon, MapPin, MessageCircle, MessageSquareText, Mic, Newspaper, NotebookPen, Pin, Play, Signal, Waves, Wifi } from 'lucide-react';
import type { CharId, ChatRoom, FeedPost, HintTarget, LockId, PhoneData, Reveal } from '@/lib/missingStudy/types';
import { CHAR, EPISODE, LOCK } from '@/lib/missingStudy/episode1';
import { Portrait } from './Cast';
import { PhotoArt } from './PhotoArt';
import { Bubble, LetterLine, MiniMap } from './ClueCard';
import { CodeLock, type LockFeedback } from './Locks';
import { BinairoDoor, ColorLinkVault, NonogramMemo, SlitherLock, StarScrap } from './Puzzles';
import { play } from '@/lib/missingStudy/sfx';

export type AppId = 'talk' | 'feed' | 'sms' | 'photos' | 'memo' | 'map' | 'health' | 'parking' | 'taxi' | 'vault' | 'voice' | 'tide' | 'scrap' | 'seadoor';
type Ctx = {
  phone: PhoneData;
  reveals: Partial<Record<LockId, Reveal>>;
  solved: Set<LockId>;
  wrongs: Partial<Record<LockId, number>>;
  collect: (ids: (string | undefined)[]) => void;
  tryLock: (lock: LockId, code: string) => Promise<LockFeedback>;
  hint: (t: HintTarget) => void;
  /** Cards already in the notebook: a chat or a text thread with evidence still to read shows it as unread (a phone
   *  screen's cards come into the notebook only when it is opened, in every run). */
  held?: Set<string>;
};
/** Messages whose evidence is not in the notebook yet. */
const unreadIn = (msgs: { clue?: string }[], held?: Set<string>) => (held ? msgs.filter((m) => m.clue && !held.has(m.clue)).length : 0);

const APPS: { id: AppId; name: string; color: string; icon: ReactNode; lock?: LockId }[] = [
  { id: 'talk', name: '톡톡', color: 'linear-gradient(140deg,#43c1ae,#23877a)', icon: <MessageCircle size={26} strokeWidth={2.4} /> },
  { id: 'feed', name: '피드', color: 'linear-gradient(140deg,#ffa25c,#ff6a3d)', icon: <span className="text-[22px] font-black italic">f.</span> },
  { id: 'sms', name: '문자', color: 'linear-gradient(140deg,#7ad86b,#36a85a)', icon: <MessageSquareText size={25} strokeWidth={2.4} /> },
  { id: 'photos', name: '사진첩', color: 'linear-gradient(140deg,#fff,#e8e2d6)', icon: <Images size={25} className="text-[#e0a43a]" strokeWidth={2.4} /> },
  { id: 'memo', name: '메모', color: 'linear-gradient(140deg,#ffe58a,#f4c542)', icon: <NotebookPen size={24} className="text-[#6b5414]" strokeWidth={2.4} /> },
  { id: 'map', name: '지도', color: 'linear-gradient(140deg,#d8f0c8,#7cc36a)', icon: <MapIcon size={24} className="text-[#24603a]" strokeWidth={2.4} />, lock: 'map' },
  { id: 'health', name: '헬스', color: 'linear-gradient(140deg,#fff,#ffe3ea)', icon: <Heart size={24} className="text-[#ff4d6d]" fill="#ff4d6d" /> },
  { id: 'parking', name: '바로주차', color: 'linear-gradient(140deg,#5aa2ff,#2f62d8)', icon: <span className="text-[24px] font-black">P</span>, lock: 'parking' },
  { id: 'taxi', name: '택시', color: 'linear-gradient(140deg,#ffd75a,#f0a91a)', icon: <CarTaxiFront size={25} className="text-[#3a2a06]" strokeWidth={2.4} /> },
  { id: 'vault', name: '보안 폴더', color: 'linear-gradient(140deg,#4a4f66,#23263a)', icon: <FolderLock size={24} strokeWidth={2.2} />, lock: 'vault' },
  { id: 'voice', name: '소리함', color: 'linear-gradient(140deg,#8f74ff,#5639c9)', icon: <Mic size={24} strokeWidth={2.4} /> },
  { id: 'tide', name: '물때표', color: 'linear-gradient(140deg,#5fd0e6,#2a7fb0)', icon: <Waves size={25} strokeWidth={2.4} /> },
  { id: 'scrap', name: '스크랩', color: 'linear-gradient(140deg,#f2ede2,#cfc6b4)', icon: <Newspaper size={24} className="text-[#3a3228]" strokeWidth={2.4} />, lock: 'scrap' },
  { id: 'seadoor', name: '바다문', color: 'linear-gradient(140deg,#2b4a63,#0f2436)', icon: <DoorClosed size={24} className="text-[#ffd98a]" strokeWidth={2.3} />, lock: 'seadoor' },
];

/** The phone's clock: the story's time once the phone is open (it moves with the investigation). */
const PhoneNow = createContext('16:42');

function StatusBar({ dark = true }: { dark?: boolean }) {
  const now = useContext(PhoneNow);
  return (
    <div className={`flex h-7 shrink-0 items-center justify-between px-5 text-[11px] font-black ${dark ? 'text-white' : 'text-[#1d1d22]'}`}>
      <span>{now}</span>
      <span className="flex items-center gap-1"><Signal size={12} /><Wifi size={12} /><BatteryFull size={14} /><span className="text-[10px]">34%</span></span>
    </div>
  );
}

function Wallpaper() {
  return <Pic src={SCENE.wallpaper} fallback={<WallpaperSvg />} className="absolute inset-0 h-full w-full object-cover" />;
}

function WallpaperSvg() {
  return (
    <svg viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs><linearGradient id="ms-wp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#173a5a" /><stop offset=".55" stopColor="#1f5d7a" /><stop offset="1" stopColor="#0f2436" /></linearGradient></defs>
      <rect width="100" height="200" fill="url(#ms-wp)" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${30 + i * 18} L100 ${30 + i * 18}`} stroke="#fff" strokeOpacity=".05" />)}
      {Array.from({ length: 6 }, (_, i) => <path key={`v${i}`} d={`M${i * 20} 0 L${i * 20} 200`} stroke="#fff" strokeOpacity=".05" />)}
      <path d="M18 120 C26 96 66 92 80 112 C86 106 92 104 96 102 C96 112 92 118 86 122 C92 126 96 132 96 142 C90 136 84 134 80 132 C66 150 28 146 18 120Z" fill="#9fd0f0" opacity=".28" />
      <circle cx="34" cy="116" r="2.4" fill="#0f2436" opacity=".5" />
      {[[24, 60], [70, 40], [84, 74], [12, 170], [60, 180]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r=".9" fill="#fff" opacity=".5" />)}
    </svg>
  );
}

/** The whole phone screen. `onLocked` shows the lock screen (pattern puzzle) until the phone lock is solved. */
export function PhoneScreen({ ctx, app, setApp, locked, onUnlockCode, now }: {
  ctx: Ctx | null; app: AppId | null; setApp: (a: AppId | null) => void; locked: boolean; onUnlockCode: (code: string) => void; now?: string;
}) {
  return (
    <PhoneNow.Provider value={now ?? '16:42'}>
    <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden rounded-[34px] bg-black p-[7px] shadow-[0_30px_80px_rgba(0,0,0,.7)] ring-1 ring-white/15">
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] bg-[#0f2436]">
        <div className="pointer-events-none absolute left-1/2 top-1.5 z-30 h-[18px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
        {locked || !ctx ? <LockScreen onCode={onUnlockCode} /> : app ? <AppFrame key={app} app={app} ctx={ctx} onHome={() => { setApp(null); play('whoosh'); }} /> : <Home ctx={ctx} open={(a) => { setApp(a); play('open'); }} />}
      </div>
    </div>
    </PhoneNow.Provider>
  );
}

function LockScreen({ onCode }: { onCode: (code: string) => void }) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <Wallpaper />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto">
        <StatusBar />
        <div className="mt-3 text-center text-white">
          <p className="text-[13px] font-bold text-white/70">11월 16일 월요일</p>
          <p className="font-mono text-[52px] font-black leading-none tracking-tight">16:42</p>
        </div>
        <div className="mx-4 mt-3 space-y-1.5">
          {[['톡톡', '출간팀 · 선생님 연락 되시는 분…', '#2f9e8f'], ['바로주차', '등록 차량 입차가 확인되었습니다.', '#2f62d8']].map(([a, b, c]) => (
            <div key={a} className="flex items-center gap-2 rounded-2xl bg-white/12 px-3 py-2 text-white backdrop-blur-md">
              <span className="h-5 w-5 shrink-0 rounded-md" style={{ background: c }} />
              <p className="min-w-0 flex-1 truncate text-[11.5px]"><b className="font-black">{a}</b> · {b}</p>
            </div>
          ))}
        </div>
        <div className="mx-3 mt-auto rounded-[26px] bg-black/30 px-2 pb-3 pt-3 backdrop-blur-sm">
          <p className="mb-1 text-center text-[12px] font-black text-white/85"><Lock size={12} className="mr-1 inline" />패턴을 그려 잠금 해제</p>
          <SlitherLock onSolved={onCode} solved={false} />
        </div>
      </div>
    </div>
  );
}

function Home({ ctx, open }: { ctx: Ctx; open: (a: AppId) => void }) {
  // unread: the rooms (and text threads) with evidence still to read; a notebook that is not known yet keeps the old badge
  const unread = ctx.held ? ctx.phone.chats.filter((c) => unreadIn(c.msgs, ctx.held) > 0).length : ctx.phone.chats.reduce((s, c) => s + (c.badge ?? 0), 0);
  const unreadSms = ctx.phone.sms.filter((t) => unreadIn(t.msgs, ctx.held) > 0).length;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <Wallpaper />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <StatusBar />
        <div className="mx-4 mt-2 rounded-3xl bg-white/12 p-3 text-white backdrop-blur-md">
          <p className="text-[11px] font-bold text-white/65">11월 16일 월요일 · 솔밭동 🌧 9°</p>
          <p className="mt-0.5 text-[14px] font-black">『마지막 퍼즐』 출간까지 D-1</p>
        </div>
        <div className="grid grid-cols-4 gap-x-2 gap-y-4 px-4 pt-5">
          {APPS.slice(4).map((a) => <Icon key={a.id} a={a} locked={!!a.lock && !ctx.solved.has(a.lock)} onOpen={() => open(a.id)} />)}
        </div>
        <div className="mx-3 mb-3 mt-auto grid grid-cols-4 gap-2 rounded-[26px] bg-white/15 px-3 py-3 backdrop-blur-md">
          {APPS.slice(0, 4).map((a) => <Icon key={a.id} a={a} badge={a.id === 'talk' ? unread : a.id === 'sms' ? unreadSms : undefined} onOpen={() => open(a.id)} label={false} />)}
        </div>
      </div>
    </div>
  );
}

function Icon({ a, locked, badge, onOpen, label = true }: { a: (typeof APPS)[number]; locked?: boolean; badge?: number; onOpen: () => void; label?: boolean }) {
  return (
    <button type="button" onClick={onOpen} className="ms-press flex flex-col items-center gap-1" aria-label={a.name}>
      <span className="relative flex h-[56px] w-[56px] items-center justify-center rounded-[17px] text-white shadow-[0_6px_14px_rgba(0,0,0,.35)]" style={{ background: a.color }}>
        {a.icon}
        {locked && <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#2b2118] ring-2 ring-white/80"><Lock size={11} /></span>}
        {!!badge && <span className="absolute -right-1.5 -top-1.5 min-w-[20px] rounded-full bg-[#ff4d4d] px-1.5 text-center text-[11px] font-black leading-5 text-white ring-2 ring-[#173a5a]">{badge}</span>}
      </span>
      {label && <span className="text-[11px] font-bold text-white drop-shadow">{a.name}</span>}
    </button>
  );
}

function AppFrame({ app, ctx, onHome }: { app: AppId; ctx: Ctx; onHome: () => void }) {
  const meta = APPS.find((a) => a.id === app)!;
  const [sub, setSub] = useState<string | null>(null); // AppFrame is keyed by app, so a new app starts at its list
  const lock = meta.lock && !ctx.solved.has(meta.lock) ? meta.lock : null;
  const light = app !== 'vault' && app !== 'voice';
  const back = () => { if (sub) { setSub(null); play('tap'); } else onHome(); };
  return (
    <div className={`ms-app-in relative flex min-h-0 flex-1 flex-col ${light ? 'bg-[#f6f3ee] text-[#1d1d22]' : 'bg-[#151826] text-white'}`}>
      <StatusBar dark={!light} />
      <header className="flex h-12 shrink-0 items-center gap-1 px-2">
        <button type="button" onClick={back} className="flex h-11 w-11 items-center justify-center rounded-full active:bg-black/10" aria-label="뒤로"><ChevronLeft size={26} /></button>
        <h2 className="min-w-0 flex-1 truncate text-[17px] font-black">{sub ? subTitle(app, sub, ctx.phone) : meta.name}</h2>
        {(lock || app === 'photos' || app === 'memo' || app === 'vault') && <button type="button" onClick={() => ctx.hint(lock ?? (app === 'vault' ? 'vault' : app === 'memo' && sub === 'm-warning' ? 'warning' : 'album'))}
          className={`mr-1 flex h-9 items-center gap-1 rounded-full px-3 text-[12px] font-black ${light ? 'bg-[#e0a43a]/20 text-[#8a5c12]' : 'bg-white/10 text-[#ffd56a]'}`}><Lightbulb size={14} />힌트</button>}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {lock && lock !== 'vault' && lock !== 'scrap' && lock !== 'seadoor' ? <LockedApp lock={lock} ctx={ctx} dark={false} /> : <AppBody app={app} ctx={ctx} sub={sub} setSub={setSub} />}
      </div>
    </div>
  );
}

function subTitle(app: AppId, sub: string, phone: PhoneData) {
  if (app === 'talk') return phone.chats.find((c) => c.id === sub)?.title ?? '';
  if (app === 'sms') return phone.sms.find((s) => s.id === sub)?.from ?? '';
  if (app === 'memo') return phone.memos.find((m) => m.id === sub)?.title ?? '';
  if (app === 'photos') return sub === 'hidden' ? '숨긴 앨범' : '사진';
  if (app === 'feed') return '게시물';
  if (app === 'voice') return phone.voice?.find((v) => v.id === sub)?.title ?? '';
  if (app === 'scrap') return '저장한 글';
  return '';
}

function LockedApp({ lock, ctx, dark }: { lock: LockId; ctx: Ctx; dark?: boolean }) {
  const spec = LOCK[lock];
  return (
    <div className={`flex min-h-full flex-col items-center justify-center gap-2 px-5 py-6 ${dark ? '' : 'bg-[#20243a] text-white'}`}>
      <p className="text-[15px] font-black">{spec.title}</p>
      <CodeLock spec={spec} wrongs={ctx.wrongs[lock] ?? 0} onSubmit={(code) => ctx.tryLock(lock, code)} />
    </div>
  );
}

function AppBody({ app, ctx, sub, setSub }: { app: AppId; ctx: Ctx; sub: string | null; setSub: (s: string | null) => void }) {
  const { phone } = ctx;
  switch (app) {
    case 'talk': return sub ? <ChatView room={phone.chats.find((c) => c.id === sub)!} collect={ctx.collect} /> : <ChatList chats={phone.chats} held={ctx.held} open={(id) => { setSub(id); play('tap'); }} />;
    case 'feed': return <Feed ctx={ctx} sub={sub} setSub={setSub} />;
    case 'sms': {
      const t = phone.sms.find((s) => s.id === sub);
      if (t) return <Seen ids={t.msgs.map((m) => m.clue)} collect={ctx.collect}><div className="space-y-2 p-4">{t.msgs.map((m, i) => <div key={i} className="max-w-[88%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-[13.5px] font-semibold leading-snug shadow-sm ring-1 ring-black/5"><p className="mb-0.5 font-mono text-[10.5px] text-black/40">{m.t}</p>{m.text}</div>)}</div></Seen>;
      return <ul className="divide-y divide-black/5">{phone.sms.map((s) => { const n = unreadIn(s.msgs, ctx.held); return <li key={s.id}><button type="button" onClick={() => { setSub(s.id); play('tap'); }} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-black/5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#36a85a] text-[15px] font-black text-white">{s.from[0]}</span>
        <span className="min-w-0 flex-1"><span className="flex justify-between"><b className="text-[14.5px]">{s.from}</b><span className="text-[11px] text-black/40">{s.t}</span></span><span className="flex items-center justify-between gap-2"><span className="truncate text-[12.5px] text-black/55">{s.preview}</span>{n > 0 && <span className="shrink-0 rounded-full bg-[#36a85a] px-1.5 text-[11px] font-black leading-5 text-white">{n}</span>}</span></span>
      </button></li>; })}</ul>;
    }
    case 'photos': return <Photos ctx={ctx} sub={sub} setSub={setSub} />;
    case 'memo': {
      const m = phone.memos.find((x) => x.id === sub);
      if (m && m.id === 'm-warning') return <WarningMemo ctx={ctx} />;
      if (m) return <Seen ids={[m.clue]} collect={ctx.collect}><div className="min-h-full bg-[#fff8d6] p-5">
        <p className="text-[11px] font-bold text-black/40">{m.t}</p>
        {m.body.map((l, i) => <p key={i} className="mt-2 text-[15px] font-semibold leading-7 text-[#3a2c0c]">{l}</p>)}
        {m.puzzle === 'nonogram' && <AlbumMemo ctx={ctx} />}
      </div></Seen>;
      return <div className="space-y-2 p-3">{phone.memos.map((x) => <button key={x.id} type="button" onClick={() => { setSub(x.id); play('flip'); }} className="ms-press block w-full rounded-2xl bg-white p-3.5 text-left shadow-sm ring-1 ring-black/5">
        <p className="flex items-center gap-1.5 text-[14.5px] font-black">{x.id === 'm-warning' && !ctx.solved.has('warning') && <Lock size={13} className="text-[#b8292c]" />}{x.pinned && <Pin size={13} className="text-[#e0a43a]" />}{x.title}{x.puzzle && <span className="rounded bg-[#2f74b5]/12 px-1.5 text-[10px] font-black text-[#2f74b5]">그림 퍼즐</span>}</p>
        <p className="mt-0.5 truncate text-[12px] text-black/50">{x.t} · {x.body[0]}</p>
      </button>)}</div>;
    }
    case 'map': {
      const m = ctx.reveals.map?.map;
      if (!m) return null;
      return <Seen ids={[m.clue]} collect={ctx.collect}><div className="p-3">
        <div className="relative overflow-hidden rounded-2xl ring-1 ring-black/10">
          <MiniMap pin={false} />
          {m.points.map((p) => <span key={p.t} className={`absolute -translate-x-1/2 -translate-y-full ${p.last ? 'ms-pin' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <MapPin size={p.last ? 26 : 18} className={p.last ? 'text-[#d0473f]' : 'text-[#24603a]'} fill={p.last ? '#ffd0c8' : '#d8f0c8'} />
          </span>)}
        </div>
        <ol className="mt-3 space-y-2">{m.points.map((p) => <li key={p.t} className={`flex gap-3 rounded-2xl p-3 ${p.last ? 'bg-[#fff0ec] ring-2 ring-[#d0473f]/40' : 'bg-white ring-1 ring-black/5'}`}>
          <span className="w-12 shrink-0 font-mono text-[12px] font-black text-[#24603a]">{p.t}</span>
          <span><b className="text-[14px]">{p.place}</b><span className="block text-[12.5px] text-black/55">{p.note}</span>{p.last && <span className="mt-1 inline-block rounded bg-[#d0473f] px-1.5 text-[10px] font-black text-white">마지막으로 먼 곳</span>}</span>
        </li>)}</ol>
      </div></Seen>;
    }
    case 'health': {
      const h = phone.health;
      const max = Math.max(...h.days.map((d) => d.steps));
      return <Seen ids={[...h.notes.map((n) => n.clue), 'c-health-checkup']} collect={ctx.collect}><div className="space-y-3 p-3">
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <p className="flex items-center gap-1.5 text-[13px] font-black text-[#ff4d6d]"><Footprints size={15} />걸음 수 · 손목 밴드</p>
          <div className="mt-3 flex h-32 items-end gap-3">{h.days.map((d) => <div key={d.d} className="flex flex-1 flex-col items-center gap-1">
            <span className={`text-[10.5px] font-black ${d.steps < 100 ? 'text-[#d0473f]' : 'text-black/50'}`}>{d.steps.toLocaleString()}</span>
            <div className="w-full rounded-t-lg" style={{ height: `${Math.max(4, (d.steps / max) * 96)}px`, background: d.steps < 100 ? '#d0473f' : '#ff9fb2' }} />
            <span className="text-[11px] font-bold text-black/50">{d.d}</span></div>)}</div>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <p className="text-[13px] font-black">11/14 (토) 시간대별</p>
          <div className="mt-2 flex h-16 items-end gap-[3px]">{h.hours.slice(0, 12).map((v, i) => <div key={i} className="flex-1 rounded-t-sm" style={{ height: `${Math.max(2, v * 6)}px`, background: i >= 6 && i <= 8 ? '#d0473f' : '#ffc0cc' }} />)}</div>
          <div className="mt-1 flex justify-between text-[10px] font-bold text-black/40"><span>0시</span><span>6시</span><span>12시</span></div>
          <ul className="mt-3 space-y-1.5">{h.notes.map((n) => <li key={n.t} className={`flex gap-2 text-[12.5px] ${n.clue ? 'font-black text-[#d0473f]' : 'text-black/70'}`}><span className="w-[104px] shrink-0 font-mono text-[11px]">{n.t}</span>{n.text}</li>)}</ul>
        </div>
        <div className="rounded-3xl bg-[#eef7ff] p-4 text-[12.5px] font-bold text-[#24507a] ring-1 ring-[#3f8cff]/20">🩺 11/05 정기 검진 — 기억력 검사 정상 범위</div>
      </div></Seen>;
    }
    case 'parking': {
      const p = ctx.reveals.parking?.parking;
      if (!p) return null;
      return <Seen ids={[p.clue]} collect={ctx.collect}><div className="min-h-full bg-[#eaf2ff] p-3">
        <div className="rounded-3xl bg-[#2f62d8] p-4 text-white shadow-lg"><p className="text-[11px] font-black tracking-widest text-white/70">바로주차 · 등록 차량</p><p className="mt-1 text-[20px] font-black">{p.car}</p><Car className="mt-2 opacity-80" /></div>
        <ol className="relative mt-4 space-y-3 pl-6 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-0.5 before:bg-[#2f62d8]/25">
          {p.events.map((e) => <li key={e.t} className="relative rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <span className={`absolute -left-[22px] top-4 h-3.5 w-3.5 rounded-full ring-4 ring-[#eaf2ff] ${e.kind === 'out' ? 'bg-[#d0473f]' : e.kind === 'in' ? 'bg-[#2f62d8]' : 'bg-[#35c46a] ms-blink'}`} />
            <p className="font-mono text-[12px] font-black text-[#2f62d8]">{e.t} · {e.kind === 'out' ? '출차' : e.kind === 'in' ? '입차' : '현재'}</p>
            <p className="text-[14px] font-black">{e.lot}</p>{e.note && <p className="text-[12px] text-black/50">{e.note}</p>}
          </li>)}
        </ol>
      </div></Seen>;
    }
    case 'taxi': return <Seen ids={phone.taxi.map((t) => t.clue)} collect={ctx.collect}><div className="space-y-2.5 p-3">
      <p className="px-1 text-[12px] font-bold text-black/45">이용 기록 · 가족 결제 포함</p>
      {phone.taxi.map((t) => <div key={t.t} className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-black/5">
        <p className="font-mono text-[11.5px] font-black text-[#a07818]">{t.t}</p>
        <p className="mt-1 text-[14px] font-black">{t.from} → {t.to}</p>
        <p className="mt-0.5 flex justify-between text-[12px] text-black/55"><span>{t.rider}</span><span>{t.fare}</span></p>
      </div>)}
    </div></Seen>;
    case 'vault': return <Vault ctx={ctx} />;
    case 'voice': return <Voice ctx={ctx} sub={sub} setSub={setSub} />;
    case 'tide': return <Tide ctx={ctx} />;
    case 'scrap': return <ScrapApp ctx={ctx} sub={sub} setSub={setSub} />;
    case 'seadoor': return <SeaDoor ctx={ctx} />;
  }
}

/** Collects the clues on a screen the moment it is shown. */
function Seen({ ids, collect, children }: { ids: (string | undefined)[]; collect: Ctx['collect']; children: ReactNode }) {
  const key = ids.join('|');
  useEffect(() => { collect(ids); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{children}</>;
}

function ChatList({ chats, open, held }: { chats: ChatRoom[]; open: (id: string) => void; held?: Set<string> }) {
  return (
    <ul className="pb-4">
      {chats.map((c) => <li key={c.id}><button type="button" onClick={() => open(c.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-black/5">
        <span className="relative h-12 w-12 shrink-0">
          {c.faces.length > 1 ? <><span className="absolute left-0 top-0 overflow-hidden rounded-[14px] bg-[#e7f4f1]"><Portrait id={c.faces[0]} size={32} /></span><span className="absolute bottom-0 right-0 overflow-hidden rounded-[14px] bg-[#e7f4f1] ring-2 ring-[#f6f3ee]"><Portrait id={c.faces[1]} size={32} /></span></>
            : <span className="block overflow-hidden rounded-[16px] bg-[#e7f4f1]"><Portrait id={c.faces[0]} size={48} /></span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2"><b className="truncate text-[14.5px]">{c.title}{c.group && <span className="ml-1 text-[12px] font-bold text-black/35">5</span>}</b><span className="shrink-0 text-[11px] text-black/40">{c.lastT}</span></span>
          <span className="flex items-center justify-between gap-2"><span className="truncate text-[12.5px] text-black/55">{c.last}</span>{(() => { const n = held ? unreadIn(c.msgs, held) : c.badge ?? 0; return n > 0 && <span className="shrink-0 rounded-full bg-[#2f9e8f] px-1.5 text-[11px] font-black leading-5 text-white">{n}</span>; })()}</span>
        </span>
      </button></li>)}
    </ul>
  );
}

function ChatView({ room, collect }: { room: ChatRoom; collect: Ctx['collect'] }) {
  return (
    <Seen ids={room.msgs.map((m) => m.clue)} collect={collect}>
      <div className="min-h-full space-y-2.5 bg-[#e3ecea] px-3 py-4">
        {room.msgs.map((m, i) => {
          const name = m.from !== 'me' && m.from !== 'sys' && room.group ? CHAR[m.from as CharId]?.name : null;
          return <div key={i} className={m.clue ? 'ms-fade-up' : ''}>{name && <p className="mb-0.5 ml-9 text-[11px] font-bold text-black/45">{name}</p>}<Bubble m={m} /></div>;
        })}
        <div className="mt-4 rounded-full bg-white/70 py-2 text-center text-[11.5px] font-bold text-black/40">작가의 휴대폰이라 답장은 보내지 않아요</div>
      </div>
    </Seen>
  );
}

function Feed({ ctx, sub, setSub }: { ctx: Ctx; sub: string | null; setSub: (s: string | null) => void }) {
  const { feed } = ctx.phone;
  const [story, setStory] = useState<string | null>(null);
  const post = feed.posts.find((p) => p.id === sub);
  const st = feed.stories.find((s) => s.id === story);
  if (post) return <Seen ids={[post.clue]} collect={ctx.collect}><PostView p={post} big /></Seen>;
  return (
    <div className="pb-6">
      <div className="flex items-center gap-3 px-4 pb-2 pt-1">
        <span className="overflow-hidden rounded-full bg-[#ffe7d6] ring-2 ring-[#ff6a3d]"><Portrait id="doha" size={52} /></span>
        <div><p className="text-[15px] font-black">{feed.me.name}</p><p className="text-[12px] text-black/55">{feed.me.bio}</p></div>
      </div>
      <p className="px-4 pt-2 text-[11px] font-black tracking-widest text-black/40">팔로잉 스토리</p>
      <div className="flex gap-3 overflow-x-auto px-4 py-2">
        {feed.stories.map((s) => <button key={s.id} type="button" onClick={() => { setStory(s.id); ctx.collect([s.clue]); play('flip'); }} className="ms-press flex w-[66px] shrink-0 flex-col items-center gap-1">
          <span className="rounded-[18px] border-2 border-dashed border-[#ff6a3d] p-[3px]"><span className="block overflow-hidden rounded-[14px] bg-[#fff1e8]"><Portrait id={s.who} size={54} /></span></span>
          <span className="w-full truncate text-center text-[10.5px] font-bold">{CHAR[s.who].name}</span>
        </button>)}
      </div>
      <div className="space-y-4 px-3 pt-2">{feed.posts.map((p) => <button key={p.id} type="button" onClick={() => { setSub(p.id); play('tap'); }} className="ms-press block w-full text-left"><PostView p={p} /></button>)}</div>
      {st && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-5" onClick={() => setStory(null)}>
        <div className="ms-zoom-in w-full max-w-[360px] overflow-hidden rounded-3xl bg-black ring-1 ring-white/15">
          <div className="flex items-center gap-2 p-3 text-white"><span className="overflow-hidden rounded-full bg-white/10"><Portrait id={st.who} size={32} /></span><b className="text-[13px]">{CHAR[st.who].name}</b><span className="text-[11px] text-white/55">{st.t}</span></div>
          <PhotoArt art={st.art} className="aspect-[3/4] w-full" />
          <p className="p-4 text-[15px] font-black text-white">{st.text}</p>
          <p className="pb-3 text-center text-[11px] text-white/45">눌러서 닫기</p>
        </div>
      </div>}
    </div>
  );
}

function PostView({ p, big }: { p: FeedPost; big?: boolean }) {
  return (
    <article className={`overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 ${big ? 'm-3' : ''}`}>
      <header className="flex items-center gap-2 px-3 py-2.5">
        <span className="overflow-hidden rounded-full bg-[#fff1e8]"><Portrait id={p.who} size={30} /></span>
        <span className="min-w-0 flex-1"><b className="block text-[13px]">{CHAR[p.who].name}</b>{p.place && <span className="flex items-center gap-0.5 text-[10.5px] text-black/45"><MapPin size={10} />{p.place}</span>}</span>
        <span className="text-[11px] text-black/40">{p.t}</span>
      </header>
      <div className="relative">
        <PhotoArt art={p.art} text={p.artText} className="aspect-[4/3] w-full" />
        {p.kind === 'live' && p.live && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-white">
          <div className="flex items-center gap-2 text-[11px] font-black"><Play size={14} fill="#fff" />다시보기 {p.live.from} ~ {p.live.to}<span className="ml-auto">👁 {p.live.viewers}</span></div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/25"><div className="h-full w-1/3 rounded-full bg-[#ff3b4e]" /></div>
        </div>}
      </div>
      <div className="px-3.5 py-3">
        <p className="flex items-center gap-1 text-[12.5px] font-black"><Heart size={14} className="text-[#ff6a3d]" fill="#ff6a3d" />{p.likes}</p>
        <p className={`mt-1 text-[13.5px] leading-snug ${big ? '' : 'line-clamp-2'}`}><b className="mr-1">{CHAR[p.who].name}</b>{p.caption}</p>
        {big && <p className="mt-2 rounded-xl bg-[#fff6ef] p-2.5 text-[11.5px] font-bold text-black/55">사진을 자세히 보세요. 사진 속 사람들, 물건, 번호판…</p>}
      </div>
    </article>
  );
}

/** The locked memo 「독자에게」: a cipher lock, then the author's hidden warning. */
function WarningMemo({ ctx }: { ctx: Ctx }) {
  const card = ctx.reveals.warning?.clues?.[0];
  if (ctx.solved.has('warning') && card) return <Seen ids={[card.id]} collect={ctx.collect}><div className="min-h-full bg-[#fff8d6] p-5">
    <p className="text-[11px] font-bold text-black/40">{card.meta}</p>
    {card.lines?.map((l, i) => <p key={i} className="ms-fade-up mt-2 text-[15px] font-semibold leading-7 text-[#3a2c0c]" style={{ animationDelay: `${i * 0.35}s` }}>{l}</p>)}
  </div></Seen>;
  return <div className="flex min-h-full flex-col items-center gap-3 bg-[#20243a] px-5 py-6 text-white">
    <p className="rounded-xl bg-[#fff8d6] px-4 py-2 text-[14px] font-bold text-[#3a2c0c]">그 편지, 첫 글자부터.</p>
    <LetterPeek />
    <CodeLock spec={LOCK.warning} wrongs={ctx.wrongs.warning ?? 0} onSubmit={(code) => ctx.tryLock('warning', code)} />
  </div>;
}

/** The reader's letter, opened right where the memo asks about it. */
function LetterPeek() {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" onClick={() => { setOpen(true); play('flip'); }} className="ms-press flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-[12.5px] font-black text-[#ffd98a] ring-1 ring-white/15"><Mail size={14} />받은 편지 보기</button>;
  return <div className="ms-fade-up w-full max-w-[340px] rounded-[6px] bg-[#fbf4e4] p-4 font-serif text-[#3a2c22] shadow-lg [background-image:repeating-linear-gradient(#fbf4e4_0_25px,#eadfc8_25px_26px)]">
    {EPISODE.letter.body.map((l, i) => <p key={i} className="text-[13.5px] leading-[26px]"><LetterLine text={l} /></p>)}
    <p className="text-right text-[13.5px] leading-[26px]">— {EPISODE.letter.from}</p>
    <button type="button" onClick={() => setOpen(false)} className="mt-1 w-full text-center font-sans text-[11px] font-black text-[#7a6a54]">접기</button>
  </div>;
}

/** The drawing memo: an 8×8 nonogram. What its picture opens is for the player to work out. */
function AlbumMemo({ ctx }: { ctx: Ctx }) {
  return <>
    <div className="mt-4 rounded-2xl bg-[#fbf6ec] p-3 ring-1 ring-[#e3d3b4]"><NonogramMemo solvedBefore={ctx.solved.has('album')} onSolved={() => { /* the picture is the clue */ }} /></div>
    <AlbumReading ctx={ctx} />
  </>;
}

/** Once the hidden album is open: how the picture read as its code (one line from the server, with the reveal). */
function AlbumReading({ ctx }: { ctx: Ctx }) {
  const line = ctx.solved.has('album') ? ctx.reveals.album?.explain : undefined;
  if (!line) return null;
  return <p className="ms-fade-up mt-3 flex items-start gap-2 rounded-2xl bg-[#2b2118] px-3.5 py-3 text-[12.5px] font-bold leading-relaxed text-[#f3e7d0]"><Lightbulb size={15} className="mt-0.5 shrink-0 text-[#ffd98a]" /><span><b className="block text-[11px] tracking-wide text-[#ffd98a]">그림이 비밀번호가 되는 법</b>{line}</span></p>;
}

function Photos({ ctx, sub, setSub }: { ctx: Ctx; sub: string | null; setSub: (s: string | null) => void }) {
  const hidden = ctx.reveals.album?.album;
  const open = ctx.solved.has('album');
  const [view, setView] = useState<string | null>(null);
  const shot = [...ctx.phone.photos, ...(hidden ?? [])].find((x) => x.id === view);
  if (sub === 'hidden' && !open) return <LockedApp lock="album" ctx={ctx} />;
  if (sub === 'hidden' && hidden) return <Seen ids={hidden.map((h) => h.clue)} collect={ctx.collect}><div className="grid grid-cols-1 gap-3 p-3">
    <AlbumReading ctx={ctx} />
    {hidden.map((h) => <button key={h.id} type="button" onClick={() => setView(h.id)} className="ms-press overflow-hidden rounded-2xl bg-white text-left shadow ring-1 ring-black/5"><PhotoArt art={h.art} className="aspect-[4/3] w-full" /><p className="p-3 text-[13px] font-bold">{h.caption}<span className="ml-1 text-black/40">· {h.t}</span></p></button>)}
  </div>{shot && <PhotoZoom photo={shot} onClose={() => setView(null)} />}</Seen>;
  return (
    <div className="p-2">
      <div className="grid grid-cols-3 gap-1">
        {ctx.phone.photos.map((p) => <button key={p.id} type="button" onClick={() => setView(p.id)} className="ms-press aspect-square overflow-hidden rounded-md"><PhotoArt art={p.art} className="h-full w-full" /></button>)}
      </div>
      <button type="button" onClick={() => { setSub('hidden'); play('tap'); }} className="ms-press mt-3 flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-sm ring-1 ring-black/5">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2b2118] text-white">{open ? <Images size={22} /> : <Lock size={20} />}</span>
        <span><b className="block text-[14.5px]">숨긴 앨범</b><span className="text-[12px] text-black/50">{open ? `사진 ${hidden?.length ?? 0}장` : '잠김'}</span></span>
      </button>
      {shot && <PhotoZoom photo={shot} onClose={() => setView(null)} />}
    </div>
  );
}

function PhotoZoom({ photo, onClose }: { photo: { art: import('@/lib/missingStudy/types').ArtId; caption: string; t: string }; onClose: () => void }) {
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4" onClick={onClose}>
    <div className="ms-zoom-in w-full max-w-[400px] overflow-hidden rounded-2xl bg-white"><PhotoArt art={photo.art} className="aspect-[4/3] w-full" /><p className="p-3 text-[13.5px] font-bold text-[#1d1d22]">{photo.caption} <span className="text-black/40">· {photo.t}</span></p></div>
  </div>;
}

function Vault({ ctx }: { ctx: Ctx }) {
  const open = ctx.solved.has('vault');
  const items = ctx.reveals.vault?.vault;
  const [boardDone, setBoardDone] = useState(false);
  const spec = useMemo(() => LOCK.vault, []);
  if (open && items) return <Seen ids={items.map((i) => i.clue)} collect={ctx.collect}><div className="space-y-3 p-3">
    {items.map((v) => <div key={v.id} className="ms-fade-up overflow-hidden rounded-2xl bg-white text-[#1d1d22] shadow-lg"><PhotoArt art={v.art} className="aspect-[4/3] w-full" />
      <div className="p-3"><p className="text-[14px] font-black">{v.title}</p>{v.text?.map((t, i) => <p key={i} className="text-[12.5px] font-semibold text-black/65">{t}</p>)}</div></div>)}
  </div></Seen>;
  return (
    <div className="space-y-4 px-4 py-4">
      <ColorLinkVault solvedBefore={false} onSolved={() => setBoardDone(true)} />
      <div className={`rounded-3xl bg-white/5 p-4 ring-1 ring-white/10 transition ${boardDone ? '' : 'opacity-70'}`}>
        <CodeLock spec={spec} wrongs={ctx.wrongs.vault ?? 0} onSubmit={(code) => ctx.tryLock('vault', code)} />
      </div>
    </div>
  );
}

/** 소리함: recordings as transcripts. A [bracket] line is a sound, not a word. */
function Voice({ ctx, sub, setSub }: { ctx: Ctx; sub: string | null; setSub: (s: string | null) => void }) {
  const memos = ctx.phone.voice ?? [];
  const m = memos.find((x) => x.id === sub);
  if (m) return <Seen ids={[m.clue]} collect={ctx.collect}><div className="min-h-full bg-[#171326] px-4 pb-6 pt-2 text-white">
    <div className="rounded-3xl bg-white/5 p-4 ring-1 ring-white/10">
      <p className="font-mono text-[11px] font-black text-[#a993ff]">{m.t} · {m.len}</p>
      <svg viewBox="0 0 120 22" className="mt-2 h-9 w-full" aria-hidden>{Array.from({ length: 60 }, (_, i) => { const h = 2 + ((i * 53 + m.id.length * 7) % 17); return <rect key={i} x={i * 2} y={11 - h / 2} width="1.1" height={h} rx=".5" fill="#a993ff" className="ms-blink" style={{ animationDelay: `${(i % 12) * 0.08}s` }} opacity={0.4 + ((i * 7) % 6) / 10} />; })}</svg>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/15"><div className="h-full w-full origin-left rounded-full bg-[#a993ff] ms-fade-up" /></div>
    </div>
    <p className="mt-4 px-1 text-[11px] font-black tracking-widest text-white/40">받아쓰기</p>
    <ol className="mt-2 space-y-2">{m.lines.map((l, i) => <li key={i} className="ms-fade-up flex gap-3 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/5" style={{ animationDelay: `${i * 0.12}s` }}>
      <span className="w-12 shrink-0 font-mono text-[11.5px] font-black text-[#a993ff]">{l.t}</span>
      <span className={`text-[13.5px] leading-snug ${l.text.startsWith('[') && !l.text.includes('"') ? 'italic text-white/55' : 'font-bold'}`}>{l.text}</span>
    </li>)}</ol>
  </div></Seen>;
  return <div className="min-h-full bg-[#171326] p-3 text-white">
    <p className="px-1 pb-2 text-[12px] font-bold text-white/45">녹음 {memos.length}개</p>
    <ul className="space-y-2">{memos.map((x) => <li key={x.id}><button type="button" onClick={() => { setSub(x.id); play('tap'); }} className="ms-press flex w-full items-center gap-3 rounded-2xl bg-white/5 p-3.5 text-left ring-1 ring-white/10">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5639c9]"><Play size={16} fill="#fff" /></span>
      <span className="min-w-0 flex-1"><b className="block truncate text-[14.5px]">{x.title}</b><span className="text-[11.5px] text-white/50">{x.t} · {x.len}</span></span>
    </button></li>)}</ul>
  </div>;
}

/** 물때표: high tides of one shore, with the line where the rock path goes under. */
function Tide({ ctx }: { ctx: Ctx }) {
  const d = ctx.phone.tide;
  if (!d) return null;
  const max = Math.max(...d.rows.map((r) => r.cm)), min = Math.min(...d.rows.map((r) => r.cm)) - 40;
  const line = 690;
  return <Seen ids={[d.clue]} collect={ctx.collect}><div className="min-h-full bg-[#eaf6fb] p-3">
    <div className="rounded-3xl bg-gradient-to-b from-[#2a7fb0] to-[#1d5f86] p-4 text-white shadow-lg">
      <p className="text-[11px] font-black tracking-widest text-white/70">물때표 · {d.place}</p>
      <p className="mt-0.5 text-[18px] font-black">만조 시각과 높이</p>
      <div className="relative mt-3 flex h-28 items-end gap-1.5">
        <span className="absolute inset-x-0 z-10 border-t-2 border-dashed border-[#ffd98a]" style={{ bottom: `${((line - min) / (max - min)) * 100}%` }}><span className="absolute -top-[9px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#1d5f86] px-2 text-[9.5px] font-black text-[#ffd98a] ring-1 ring-[#ffd98a]/60">갯바위 길 690cm</span></span>
        {d.rows.map((r) => <div key={r.d} className="flex h-full flex-1 flex-col items-center justify-end">
          <div className={`w-full rounded-t-md ${r.cm >= line ? 'bg-[#ffd98a]' : 'bg-white/55'}`} style={{ height: `${Math.max(6, ((r.cm - min) / (max - min)) * 100)}%` }} />
        </div>)}
      </div>
    </div>
    <ul className="mt-3 space-y-1.5">{d.rows.map((r) => <li key={r.d} className={`flex items-center gap-3 rounded-2xl p-3 ${r.hi ? 'bg-white ring-2 ring-[#2a7fb0]/50' : 'bg-white/70 ring-1 ring-black/5'}`}>
      <span className="w-[78px] shrink-0 font-mono text-[12px] font-black text-[#2a7fb0]">{r.d}</span>
      <span className="font-mono text-[14px] font-black">{r.t}</span>
      <span className={`ml-auto text-right text-[12.5px] font-black ${r.cm >= line ? 'text-[#b8292c]' : 'text-black/55'}`}>{r.cm}cm{r.note && <span className="block text-[10.5px] font-bold text-black/45">{r.note}</span>}</span>
    </li>)}</ul>
    {d.notes.map((n) => <p key={n} className="mt-2 rounded-2xl bg-[#fff7e0] p-3 text-[12px] font-bold leading-relaxed text-[#6a4c10] ring-1 ring-[#e0a43a]/30">{n}</p>)}
  </div></Seen>;
}

/** 스크랩: locked with a star battle until solved; then the saved pages. */
function ScrapApp({ ctx, sub, setSub }: { ctx: Ctx; sub: string | null; setSub: (s: string | null) => void }) {
  const items = ctx.reveals.scrap?.scraps;
  if (!ctx.solved.has('scrap') || !items) return <div className="flex min-h-full flex-col gap-3 bg-[#20243a] px-4 py-5 text-white">
    <p className="text-center text-[15px] font-black">스크랩 · 잠김</p>
    <p className="text-center text-[12px] font-bold text-white/60">{LOCK.scrap.prompt}</p>
    <StarScrap onSolved={(code) => { void ctx.tryLock('scrap', code); }} />
  </div>;
  const page = items.find((x) => x.id === sub);
  if (page) return <Seen ids={[page.clue]} collect={ctx.collect}><article className="min-h-full bg-[#f3efe6] px-5 pb-8 pt-4 font-serif text-[#2b2620]">
    <p className="font-sans text-[11px] font-black tracking-wide text-black/45">{page.src} · {page.t}</p>
    <h3 className="mt-2 border-b-2 border-[#2b2620] pb-2 text-[20px] font-black leading-snug">{page.title}</h3>
    {page.body.map((b, i) => <p key={i} className={`mt-3 text-[14.5px] leading-7 ${b.startsWith('[') || b.startsWith('(') ? 'font-sans text-[12.5px] font-bold text-black/50' : ''}`}>{b}</p>)}
  </article></Seen>;
  return <ul className="divide-y divide-black/5 bg-[#f6f3ee]">{items.map((x) => <li key={x.id}><button type="button" onClick={() => { setSub(x.id); play('flip'); }} className="flex w-full items-start gap-3 px-4 py-3.5 text-left active:bg-black/5">
    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9e3d6] text-[#3a3228]"><Newspaper size={18} /></span>
    <span className="min-w-0 flex-1"><b className="line-clamp-2 text-[14px] leading-snug">{x.title}</b><span className="text-[11.5px] text-black/45">{x.src} · {x.t}</span></span>
  </button></li>)}</ul>;
}

/** 바다문: the sea house's door lock. Locked behind a binairo; then the slots and the entry log. */
function SeaDoor({ ctx }: { ctx: Ctx }) {
  const door = ctx.reveals.seadoor?.door;
  if (!ctx.solved.has('seadoor') || !door) return <div className="flex min-h-full flex-col gap-3 bg-[#0f2436] px-4 py-5 text-white">
    <p className="text-center text-[15px] font-black">바다문 · 해송리 바다 집</p>
    <p className="text-center text-[12px] font-bold text-white/60">{LOCK.seadoor.prompt}</p>
    <BinairoDoor onSolved={(code) => { void ctx.tryLock('seadoor', code); }} />
  </div>;
  return <Seen ids={[door.clue]} collect={ctx.collect}><div className="min-h-full bg-[#eef3f7] p-3">
    <div className="rounded-3xl bg-[#0f2436] p-4 text-white shadow-lg">
      <p className="text-[11px] font-black tracking-widest text-[#ffd98a]">바다문 · 도어락</p>
      <p className="mt-0.5 text-[19px] font-black">{door.house}</p>
      <ul className="mt-2 space-y-0.5">{door.slots.map((x) => <li key={x} className="text-[12px] font-bold text-white/70">{x}</li>)}</ul>
    </div>
    <ol className="relative mt-4 space-y-2 pl-6 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-0.5 before:bg-[#0f2436]/20">
      {door.events.map((e) => <li key={e.t + e.kind} className={`relative flex items-center gap-2 rounded-2xl p-3 shadow-sm ring-1 ring-black/5 ${e.kind === 'now' ? 'bg-[#fff0ec] ring-2 ring-[#d0473f]/40' : 'bg-white'}`}>
        <span className={`absolute -left-[22px] top-4 h-3.5 w-3.5 rounded-full ring-4 ring-[#eef3f7] ${e.kind === 'open' ? 'bg-[#35c46a]' : e.kind === 'lock' ? 'bg-[#2b4a63]' : 'bg-[#d0473f] ms-blink'}`} />
        {e.kind === 'open' ? <DoorOpen size={17} className="shrink-0 text-[#2f9e6a]" /> : <DoorClosed size={17} className="shrink-0 text-[#2b4a63]" />}
        <span className="w-[92px] shrink-0 whitespace-nowrap font-mono text-[12px] font-black text-[#2b4a63]">{e.t}</span>
        <span className="text-[13.5px] font-black">{e.kind === 'open' ? '열림' : e.kind === 'lock' ? '잠김' : ''} <span className="font-bold text-black/55">· {e.who}</span></span>
      </li>)}
    </ol>
  </div></Seen>;
}

export type PhoneCtx = Ctx;
