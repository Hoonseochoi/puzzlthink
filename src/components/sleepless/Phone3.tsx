"use client";

// EP.3: a seized device as a phone (home screen → app) and a place on the desk, both showing the cards that sit there
// (Clue.at). Back goes one step at a time, as on a real phone: an app → the home screen → out of the phone (a room → the
// plan → out of the place). Which screen is open is the desk's state, so the system back (src/lib/backStack.ts), the
// on-screen back and a swipe from the left edge all take the same step. What a device holds, what its apps are called
// and which step is done where all come from the server's reveals (Device3, Place3, Ep3Reveal.steps); this file only
// draws them. A step that is done in an app or a place shows as one button at the top of it (a lock to open, a paper to
// fill in).
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen, CalendarDays, ChevronLeft, ChevronRight, Circle, FileText, FolderOpen, HeartPulse, Image as ImageIcon, List, Lock, Mail, MessageCircle,
  MessagesSquare, Mic, Moon, NotebookPen, Phone, Search, Ship, ShieldCheck, Sparkles, Star, StickyNote, Stethoscope, Terminal,
  Trash2, Video, Watch, Wifi, X,
} from 'lucide-react';
import type { CharId, Clue, Device3, Icon3, Place3, Room3, Scene3, Spot3 } from '@/lib/missingStudy/types';
import { CardArtContext } from '@/lib/missingStudy/cardArt';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';
import { HeldPicture } from './Locks3';
import { SceneView, type SpotState } from './Scene3';
import { Art3, ArtGap } from './Art3';

const ICONS: Record<Icon3, typeof Lock> = {
  chat: MessageCircle, photo: ImageIcon, note: StickyNote, calendar: CalendarDays, phone: Phone, search: Search, mic: Mic, heart: HeartPulse,
  moon: Moon, watch: Watch, boat: Ship, star: Star, shield: ShieldCheck, wifi: Wifi, spark: Sparkles, trash: Trash2, terminal: Terminal,
  mail: Mail, doc: FileText, list: List, room: MessagesSquare, lab: Stethoscope, book: BookOpen, video: Video,
};
const TINT: Partial<Record<Icon3, string>> = {
  chat: '#f5c542', photo: '#e8668f', note: '#f0b64a', calendar: '#ef5a4c', phone: '#4fc06a', search: '#6a8cff', mic: '#ff7a59',
  heart: '#ff5a7a', moon: '#7b6cff', watch: '#3c9aa8', boat: '#2f86c9', star: '#ffb347', shield: '#5a6b85', wifi: '#8a94a6',
  spark: '#58c8e8', trash: '#8a94a6', terminal: '#2c3e50', mail: '#4a8ae8', doc: '#5aa0e8', list: '#7a8aa0',
};

/** A held card's server-kept picture (ms_art) as a URL: undefined while loading, null when there is none. */
export function useHeldSrc(card?: string | null) {
  const load = useContext(CardArtContext);
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => { let alive = true; if (load && card) void load(card).then((u) => { if (alive) setSrc(u); }); return () => { alive = false; }; }, [load, card]);
  return card && load ? src : null;
}

export function Icon3View({ icon, size = 22 }: { icon: Icon3; size?: number }) {
  const I = ICONS[icon] ?? FileText;
  return <I size={size} />;
}

/** A swipe from the left edge of a screen to the right: one step back. */
export function useEdgeSwipe(onBack: () => void) {
  const from = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      const t = e.touches[0];
      const r = e.currentTarget.getBoundingClientRect();
      from.current = t && t.clientX - r.left < 40 ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      const f = from.current; from.current = null;
      const t = e.changedTouches[0];
      if (f && t && t.clientX - f.x > 70 && Math.abs(t.clientY - f.y) < 60) { play('tap'); onBack(); }
    },
  };
}

/** The 증거함 button on a screen's top bar: every card found, from anywhere. */
export function BoxButton({ n, onOpen, light }: { n: number; onOpen: () => void; light?: boolean }) {
  return <button type="button" data-box-open aria-label="증거함" onClick={(e) => { e.stopPropagation(); play('tap'); onOpen(); }}
    className={`ms-press flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-black ${light ? 'bg-white/10 text-white/85' : 'bg-[#ffd56a]/15 text-[#ffd56a] ring-1 ring-[#ffd56a]/30'}`}>
    <FolderOpen size={14} />{light ? '증거함' : '증거'}<span className="font-mono">{n}</span></button>;
}

/** A step done here, as the screen's top button. */
export type Action3 = { id: string; title: string; kind: string; hot?: boolean };

/** What a row says it is. Everything that was not a keypad or a place to walk into used to call itself 「서류」, which
 *  made a brass panel on a cabinet door read as paperwork. A row names the thing in front of the player instead. */
const ROW_WORD: Record<string, string> = {
  digits: '잠겨 있어요 · 눌러서 열기', pattern: '잠겨 있어요 · 눌러서 열기',
  look: '눌러서 진행',
  word: '눌러서 적어요',
  zoom: '사진 · 눌러서 살펴요',
  filter: '기록 · 눌러서 추려요',
  grid: '문제지 · 눌러서 풀어요',
  slide: '눌러서 맞춰요',
  sudoku: '판 · 눌러서 맞춰요', logic: '판 · 눌러서 맞춰요', lightup: '판 · 눌러서 맞춰요', kenken: '판 · 눌러서 맞춰요',
};

function ActionButton({ a, onGo }: { a: Action3; onGo: (id: string) => void }) {
  const lock = a.kind === 'digits' || a.kind === 'pattern';
  const look = a.kind === 'look';
  return <button type="button" onClick={() => { play('open'); onGo(a.id); }}
    className={`ms-press flex w-full items-center gap-3 rounded-2xl p-3 text-left ${a.hot ? 'ms-hot bg-[#7fd8ff] text-[#0b1220]' : 'bg-[#101c30] text-white ring-1 ring-[#7fd8ff]/40'}`}>
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-black/15">{lock ? <Lock size={17} /> : look ? <ChevronRight size={18} /> : <NotebookPen size={17} />}</span>
    <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-black">{a.title}</span>
      <span className="block text-[11.5px] font-bold opacity-70">{ROW_WORD[a.kind] ?? '눌러서 살펴봐요'}</span></span>
    <ChevronRight size={18} />
  </button>;
}

/** One card as the app shows it: a chat, a picture with its words, or a record. */
/** `me`: whose phone it is (a chat's own messages sit on the right, under that name). */
export function Item3({ c, fresh, onOpen, me }: { c: Clue; fresh: boolean; onOpen: (c: Clue) => void; me?: CharId }) {
  const { CHAR } = useEpisode();
  return (
    <div className={`rounded-2xl bg-white/[0.05] p-3 ring-1 ${fresh ? 'ring-[#ffe29a]/45' : 'ring-white/10'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[14px] font-black">{fresh && <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffe29a]" />}{c.title}</p>
          {c.meta && <p className="mt-0.5 text-[11px] font-bold text-white/45">{c.meta}</p>}
        </div>
        <button type="button" onClick={() => onOpen(c)} className="ms-press shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-black text-white/70">크게</button>
      </div>
      {c.heldPic && <div className="mt-2"><HeldPicture card={c.id} label={c.summary} /></div>}
      {c.chat?.length ? <div className="mt-2 space-y-1.5">{c.chat.map((m, i) => {
        const sys = m.from === 'sys';
        const mine = m.from === 'me';
        const who = sys ? null : mine ? (me ? CHAR[me] : null) : CHAR[m.from as CharId];
        if (sys) return <p key={i} className="text-center text-[11px] font-bold text-white/45">{m.text}</p>;
        if (mine) return <div key={i} className="flex flex-col items-end">
          <p className="text-[10.5px] font-black text-white/50">{who?.name ?? '나'}{m.t ? ` · ${m.t}` : ''}</p>
          <p className={`mt-0.5 inline-block max-w-[85%] break-keep rounded-2xl rounded-tr-sm px-3 py-1.5 text-[13px] font-bold leading-snug ${m.deleted ? 'italic text-white/40 ring-1 ring-white/15' : 'bg-[#7fd8ff]/25'}`}>{m.deleted ? '삭제된 메시지예요' : m.text}</p>
        </div>;
        return <div key={i} className="flex items-start gap-2">
            <Portrait id={m.from as CharId} size={26} />
            <div className="min-w-0"><p className="text-[10.5px] font-black text-white/50">{who?.name}{m.t ? ` · ${m.t}` : ''}</p>
              <p className={`mt-0.5 inline-block break-keep rounded-2xl rounded-tl-sm px-3 py-1.5 text-[13px] font-bold leading-snug ${m.deleted ? 'italic text-white/40 ring-1 ring-white/15' : 'bg-white/10'}`}>{m.deleted ? '삭제된 메시지예요' : m.text}</p></div>
          </div>;
      })}</div> : null}
      {!c.chat?.length && (c.lines ?? []).length > 0 && <ul className="mt-2 space-y-1">{c.lines!.map((l, i) => <li key={i} className="break-keep text-[13px] font-bold leading-snug text-white/85">{l}</li>)}</ul>}
      {!c.chat?.length && !(c.lines ?? []).length && <p className="mt-1.5 break-keep text-[13px] font-bold text-white/80">{c.summary}</p>}
    </div>
  );
}

/** A device opened: the home screen with its apps, then one app. */
export function DeviceView({ device, cards, fresh, actions, app, onApp, clock, box, onAction, onOpenCard, onSeen, onClose, inline }: {
  device: Device3; cards: Clue[]; fresh: Set<string>; actions: Record<string, Action3[]>; clock: string;
  /** Drawn in a tab (the 「폰」 tab) instead of over everything: no backdrop, no ✕ (the phone's back key goes to the list). */
  inline?: boolean;
  /** The open app (null: the home screen), kept by the desk so every back takes the same step. */
  app: string | null; onApp: (app: string | null) => void;
  box: ReactNode;
  onAction: (id: string) => void; onOpenCard: (c: Clue) => void; onSeen: (ids: string[]) => void; onClose: () => void;
}) {
  // a wallpaper is a held card's picture, or a plain public picture when it is a path ('wall/…')
  const pub = device.wall?.includes('/') ? `/puzzle-contest/${device.wall}.webp` : null;
  const held = useHeldSrc(pub ? null : device.wall);
  const wall = pub ?? held;
  const { CHAR } = useEpisode();
  const setApp = (a: string | null) => onApp(a);
  const back = () => (app ? setApp(null) : onClose());
  const swipe = useEdgeSwipe(back);
  const inApp = (a: string) => cards.filter((c) => c.at === `${device.id}/${a}`);
  const open = app ? device.apps.find((a) => a.id === app) ?? null : null;
  const here = open ? inApp(open.id) : [];
  const ids = here.map((c) => c.id).join(' ');
  // what an open app shows counts as seen (its red dot goes)
  useEffect(() => { if (ids) onSeen(ids.split(' ')); }, [ids, onSeen]);
  const wide = device.kind !== 'phone';
  return (
    <div data-device-view={device.id} className={inline ? 'flex h-full justify-center p-2' : 'fixed inset-0 z-[91] flex items-center justify-center bg-black/80 p-3'} onClick={inline ? undefined : onClose}>
      <div className={`relative flex ${inline ? 'h-full' : 'h-[min(820px,94dvh)]'} w-full flex-col overflow-hidden bg-[#0a0f1a] text-white shadow-2xl ring-1 ring-white/15 ${wide ? 'max-w-[520px] rounded-[18px]' : 'max-w-[400px] rounded-[38px] ring-[6px] ring-[#1c2433]'}`} onClick={(e) => e.stopPropagation()} {...swipe}>
        <div className="flex items-center gap-2 px-5 pb-1 pt-3 text-[11.5px] font-black text-white/70">
          {/* in the 폰 tab: a way back to the list of devices (other phones), not only the system back */}
          {inline && <button type="button" data-device-list aria-label="기기 목록" onClick={() => { play('tap'); onClose(); }} className="ms-press -ml-2 flex items-center rounded-full bg-white/10 py-1 pl-1 pr-2 text-[11px] font-black text-white/80"><ChevronLeft size={14} />목록</button>}
          <span className="font-mono">{clock}</span><span className="flex-1 truncate text-center">{device.name ?? CHAR[device.owner]?.name} · {device.label}</span>
          {box}
          {!inline && <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-7 w-7 place-items-center rounded-full bg-white/10"><X size={14} /></button>}
        </div>
        {!open ? <div className="relative flex-1 overflow-y-auto px-5 pb-6 pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from the server */}
          {wall && <img src={wall} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60" />}
          {wall && <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,15,26,.55),rgba(10,15,26,.25)_40%,rgba(10,15,26,.7))]" />}
          <div className="relative">
          <div className="flex items-center gap-2"><Portrait id={device.owner} size={34} /><p className="text-[13px] font-black text-white/70">{device.name ?? `${CHAR[device.owner]?.name}의`} {device.label}</p></div>
          <div className="mt-5 grid grid-cols-4 gap-x-3 gap-y-5">{device.apps.map((a) => {
            const n = inApp(a.id).filter((c) => fresh.has(c.id)).length;
            const locked = !!a.lock && (actions[a.id] ?? []).some((x) => x.id === a.lock);
            return <button key={a.id} type="button" aria-label={a.name} onClick={() => { play('tap'); setApp(a.id); }} className="ms-press flex flex-col items-center gap-1.5">
              <span className="relative grid h-[58px] w-[58px] place-items-center rounded-[16px] text-white shadow-lg" style={{ background: a.color ?? TINT[a.icon] ?? '#3a4458' }}>
                <Icon3View icon={a.icon} size={26} />
                {locked && <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-black/80"><Lock size={11} /></span>}
                {n > 0 && <span className="ms-twinkle absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#ffe29a]" />}
              </span>
              <span className="w-full truncate text-center text-[11px] font-bold text-white/85">{a.name}</span>
            </button>;
          })}</div>
          </div>
        </div> : <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
            <button type="button" aria-label="홈" onClick={() => { play('tap'); setApp(null); }} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><ChevronLeft size={17} /></button>
            <span className="grid h-7 w-7 place-items-center rounded-lg text-white" style={{ background: open.color ?? TINT[open.icon] ?? '#3a4458' }}><Icon3View icon={open.icon} size={15} /></span>
            <p className="flex-1 text-[15px] font-black">{open.name}</p>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 pb-8">
            {(actions[open.id] ?? []).map((a) => <ActionButton key={a.id} a={a} onGo={onAction} />)}
            {here.length ? here.map((c) => <Item3 key={c.id} c={c} fresh={fresh.has(c.id)} onOpen={onOpenCard} me={device.owner} />)
              : !(actions[open.id] ?? []).length && <p className="py-10 text-center text-[13px] font-bold text-white/40">볼 게 아직 없어요.</p>}
          </div>
        </div>}
        {/* the phone's own keys: back one step, home */}
        <div className="flex items-center justify-around border-t border-white/10 bg-black/40 px-10 py-2">
          <button type="button" data-phone-back aria-label="뒤로" onClick={() => { play('tap'); back(); }} className="ms-press grid h-9 w-14 place-items-center rounded-full text-white/75"><ChevronLeft size={22} /></button>
          <button type="button" data-phone-home aria-label="홈 화면" onClick={() => { play('tap'); if (app) setApp(null); }} className="ms-press grid h-9 w-14 place-items-center rounded-full text-white/75"><Circle size={18} /></button>
        </div>
      </div>
    </div>
  );
}

/** Scene helpers the desk hands a place: a spot's state, a tap on it, and a room's evidence count. */
export type SceneHooks = { stateOf: (s: Spot3) => SpotState; onSpot: (s: Spot3) => string | null | void; count: (sc: Scene3) => { got: number; total: number } };

/** A place opened. A place that is one picture (the exam room) shows it to look around in; a place with a plan opens on
 *  the plan, and a room opened shows its picture to look around in. Cards that sit there but on no spot of the picture
 *  (a statement's record, a test sent over) are listed under it, and reading them files them. */
export function PlaceView({ place, cards, fresh, actionsAt, rowShown, room: roomId, onRoom, roomOpen, roomNew, box, children, onAction, onOpenCard, onSeen, onClose, art, hooks, inline }: {
  place: Place3; cards: Clue[]; fresh: Set<string>; actionsAt: (spot: string) => Action3[];
  /** Which of this room's actions may appear as a row under the picture. The picture is the way into a room, so a
   *  thing drawn in it is met by tapping it there; the row is only the way back afterwards. Left out, every action
   *  gets a row. The plan's own 「할 일이 있어요」 mark does not go through this — it reads actionsAt directly. */
  rowShown?: (a: Action3) => boolean;
  /** Drawn in a tab (the 「현장」 tab) instead of over everything: a back arrow in place of the ✕. */
  inline?: boolean;
  /** The open room of a place with a plan (null: the plan), kept by the desk so every back takes the same step. */
  room: string | null; onRoom: (room: string | null) => void;
  /** A room on the plan can be entered (its act has come, its hatch is found); it opened in this act and is not seen yet. */
  roomOpen: (r: Room3) => boolean; roomNew: (r: Room3) => boolean;
  box: ReactNode;
  children?: ReactNode; art: string; hooks: SceneHooks;
  onAction: (id: string) => void; onOpenCard: (c: Clue) => void; onSeen: (ids: string[]) => void; onClose: () => void;
}) {
  const map = place.map;
  const setRoomId = onRoom;
  const room = map && roomId ? map.rooms.find((r) => r.id === roomId) ?? null : null;
  const swipe = useEdgeSwipe(() => (room ? setRoomId(null) : onClose()));
  const base = `@${place.id}`;
  const spot = room ? `${base}/${room.id}` : base;
  const scene = room ? room.scene : place.scene;
  const onPic = new Set((scene?.spots ?? []).map((x) => x.card).filter(Boolean));
  const here = cards.filter((c) => c.at === spot && !onPic.has(c.id));
  const actions = actionsAt(spot).filter((a) => !rowShown || rowShown(a));
  const ids = here.map((c) => c.id).join(' ');
  useEffect(() => { if (ids) onSeen(ids.split(' ')); }, [ids, onSeen]);
  const roomPic = useHeldSrc(scene ? null : room?.card);
  const pic = scene ? null : room ? (room.pic ? `${art}/${room.pic}.webp` : roomPic ?? null) : place.bg ? `${art}/${place.bg}.webp` : null;
  const goRoom = (id: string) => { const r = map?.rooms.find((x) => x.id === id); if (r) { play('open'); setRoomId(r.id); } };
  // a door on a picture: noted as looked at, then the room
  const hooksHere: SceneHooks = { ...hooks, onSpot: (s) => (s.room ? (hooks.onSpot(s), goRoom(s.room), null) : hooks.onSpot(s)) };
  return (
    <div data-place-view={place.id} className={inline ? 'flex h-full justify-center' : 'fixed inset-0 z-[91] flex items-end justify-center bg-black/75'} onClick={inline ? undefined : onClose}>
      <div className={`relative flex w-full max-w-[560px] flex-col overflow-hidden bg-[#0b1220] text-white ${inline ? 'h-full' : 'ms-sheet max-h-[94dvh] rounded-t-[26px] ring-1 ring-white/10'}`} onClick={(e) => e.stopPropagation()} {...swipe}>
        {pic && !(map && !room) && <>
          <Art3 src={pic} className="absolute inset-x-0 top-0 h-48 w-full object-cover opacity-70" fallback={null} />
          <span className="absolute inset-x-0 top-0 h-48 bg-[linear-gradient(180deg,transparent_30%,#0b1220)]" />
        </>}
        <div className={`relative flex items-center gap-2 px-4 pb-2 ${pic && !(map && !room) ? 'pt-32' : 'pt-4'}`}>
          {room ? <button type="button" aria-label="구조도" onClick={() => { play('tap'); setRoomId(null); }} className="ms-press grid h-9 w-9 place-items-center rounded-xl bg-white/10"><ChevronLeft size={18} /></button>
            : inline ? <button type="button" data-place-back aria-label="현장으로" onClick={() => { play('tap'); onClose(); }} className="ms-press grid h-9 w-9 place-items-center rounded-xl bg-white/10"><ChevronLeft size={18} /></button>
            : <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><Icon3View icon={place.icon} size={18} /></span>}
          <div className="min-w-0 flex-1"><p className="text-[17px] font-black">{room ? room.label : place.label}</p>
            {(room ? room.note ?? place.label : place.note) && <p className="text-[11.5px] font-bold text-white/55">{room ? room.note ?? place.label : place.note}</p>}</div>
          {box}
          {!inline && <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button>}
        </div>
        <div className="relative flex-1 space-y-2.5 overflow-y-auto px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-2">
          {map && !room && <PlanView place={place} art={art} count={hooks.count} actionsAt={actionsAt} isOpen={roomOpen} isNew={roomNew} onRoom={(r) => goRoom(r.id)} />}
          {scene && <SceneView key={spot} scene={scene} art={art} stateOf={hooks.stateOf} onSpot={hooksHere.onSpot} />}
          {actions.map((a) => <ActionButton key={a.id} a={a} onGo={onAction} />)}
          {/* rooms carry panels of their own now (the cabinet's plates sit in one room, not on the plan), so
            *  children render inside a room too. The caller decides where its panel belongs by the room's address. */}
          {children}
          {here.length > 0 && scene && <p className="pt-1 text-[11.5px] font-black text-white/50">여기서 받은 기록</p>}
          {here.map((c) => <Item3 key={c.id} c={c} fresh={fresh.has(c.id)} onOpen={onOpenCard} />)}
          {!map && !scene && !actions.length && !here.length && !children && <p className="py-10 text-center text-[13px] font-bold text-white/40">아직 여기서 할 일은 없어요.</p>}
          {room && !scene && !actions.length && !here.length && !children && <p className="py-10 text-center text-[13px] font-bold text-white/40">여긴 아직 찍힌 게 없어요.</p>}
        </div>
      </div>
    </div>
  );
}

/** A place's plan: the picture with its rooms on it, and the same rooms as a row of buttons under it (easy to hit). A
 *  room with evidence not found yet glows like a spot in a picture; a room that opened in this act says NEW until it is
 *  entered; a room not open yet is dark with a lock, and never says when it opens (acts are not shown to players). */
function PlanView({ place, art, count, actionsAt, isOpen, isNew, onRoom }: {
  place: Place3; art: string; count: SceneHooks['count']; actionsAt: (spot: string) => Action3[];
  isOpen: (r: Room3) => boolean; isNew: (r: Room3) => boolean; onRoom: (r: Room3) => void;
}) {
  const map = place.map!;
  const stateOf = (r: Room3) => {
    if (!isOpen(r)) return { later: true, got: 0, total: 0, lock: false, fresh: false };
    const c = r.scene ? count(r.scene) : { got: 0, total: 0 };
    return { later: false, ...c, lock: actionsAt(`@${place.id}/${r.id}`).length > 0, fresh: isNew(r) };
  };
  const all = map.rooms.map(stateOf).reduce((a, x) => ({ got: a.got + x.got, total: a.total + x.total }), { got: 0, total: 0 });
  return <div>
    {all.total > 0 && <p className="mb-1.5 text-right text-[11.5px] font-black text-white/60">지금까지 찾은 증거 {all.got}/{all.total}</p>}
    <div className="relative overflow-hidden rounded-2xl bg-[#081226] ring-1 ring-[#7fd8ff]/25">
      <Art3 src={`${art}/${map.pic}.webp`} className="block w-full select-none" draggable={false} fallback={<ArtGap className="aspect-[3/2] w-full" label="평면도 준비 중" />} />
      {map.rooms.map((r) => {
        const st = stateOf(r);
        const left = st.total - st.got;
        const hot = left > 0 || st.lock || st.fresh;
        return <button key={r.id} type="button" data-room={r.id} data-new={st.fresh ? '1' : undefined} aria-label={st.later ? '아직 닫혀 있어요' : r.label} disabled={st.later} onClick={() => onRoom(r)}
          style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
          className={`absolute grid place-items-center rounded-md border transition ${st.later ? 'border-white/10 bg-[#050a14]/75' : hot ? 'border-dashed border-[#ffe29a]/70 bg-[#ffe29a]/10' : st.total ? 'border-[#8ff0c0]/50 bg-[#8ff0c0]/8' : 'border-white/15 bg-black/20'}`}>
          <span className={`max-w-full truncate rounded px-[3px] text-[9px] font-black leading-tight sm:text-[10.5px] ${st.later ? 'text-white/35' : 'bg-black/55 text-white'}`}>{st.later ? <Lock size={10} aria-hidden /> : r.short ?? r.label}</span>
          {hot && <span className="ms-twinkle pointer-events-none absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#ffe29a]" />}
        </button>;
      })}
    </div>
    {map.caption && <p className="mt-1.5 text-[11px] font-bold text-white/45">{map.caption}</p>}
    {/* only the rooms you can walk into. The plan above already shows the closed ones as dark, and repeating them here
      *  as 「???」 turns the screen back into the list of locked doors we replaced. */}
    <div className="mt-2.5 grid grid-cols-3 gap-1.5">{map.rooms.filter((r) => isOpen(r)).map((r) => {
      const st = stateOf(r);
      const left = st.total - st.got;
      return <button key={r.id} type="button" data-room-btn={r.id} onClick={() => onRoom(r)}
        className={`ms-press relative rounded-xl px-2 py-2 text-left text-[12px] font-black ring-1 ${left > 0 || st.lock || st.fresh ? 'bg-[#101c30] ring-[#ffe29a]/40' : 'bg-[#101c30] ring-white/10'}`}>
        {st.fresh && <span className="absolute right-1.5 top-1.5 rounded-full bg-[#ffe29a] px-1 text-[8.5px] font-black tracking-wider text-[#1d160f]">NEW</span>}
        <span className="block truncate pr-7">{r.label}</span>
        <span className={`block text-[10px] font-bold ${st.total && !left ? 'text-[#8ff0c0]' : left > 0 || st.lock ? 'text-[#ffe29a]' : 'text-white/45'}`}>{left > 0 ? `못 찾은 증거 ${left}` : st.lock ? '할 일이 있어요' : st.total ? `다 찾음 ${st.got}` : '둘러보기'}</span>
      </button>;
    })}</div>
  </div>;
}
