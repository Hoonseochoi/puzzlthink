"use client";

// EP.3: a seized device as a phone (home screen → app) and a place on the desk, both showing the cards that sit there
// (Clue.at). What a device holds, what its apps are called and which step is done where all come from the server's
// reveals (Device3, Place3, Ep3Reveal.steps); this file only draws them. A step that is done in an app or a place shows
// as one button at the top of it (a lock to open, a paper to fill in).
import { useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen, CalendarDays, ChevronLeft, ChevronRight, FileText, HeartPulse, Image as ImageIcon, List, Lock, Mail, MessageCircle,
  MessagesSquare, Mic, Moon, NotebookPen, Phone, Search, Ship, ShieldCheck, Sparkles, Star, StickyNote, Stethoscope, Terminal,
  Trash2, Video, Watch, Wifi, X,
} from 'lucide-react';
import type { CharId, Clue, Device3, Icon3, Place3 } from '@/lib/missingStudy/types';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { play } from '@/lib/missingStudy/sfx';
import { Portrait } from '../missingStudy/Cast';
import { HeldPicture } from './Locks3';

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

export function Icon3View({ icon, size = 22 }: { icon: Icon3; size?: number }) {
  const I = ICONS[icon] ?? FileText;
  return <I size={size} />;
}

/** A step done here, as the screen's top button. */
export type Action3 = { id: string; title: string; kind: string; hot?: boolean };

function ActionButton({ a, onGo }: { a: Action3; onGo: (id: string) => void }) {
  const lock = a.kind === 'digits' || a.kind === 'pattern';
  const look = a.kind === 'look';
  return <button type="button" onClick={() => { play('open'); onGo(a.id); }}
    className={`ms-press flex w-full items-center gap-3 rounded-2xl p-3 text-left ${a.hot ? 'ms-hot bg-[#7fd8ff] text-[#0b1220]' : 'bg-[#101c30] text-white ring-1 ring-[#7fd8ff]/40'}`}>
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-black/15">{lock ? <Lock size={17} /> : look ? <ChevronRight size={18} /> : <NotebookPen size={17} />}</span>
    <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-black">{a.title}</span>
      <span className="block text-[11.5px] font-bold opacity-70">{lock ? '잠겨 있어요 · 눌러서 열기' : look ? '눌러서 진행' : '서류 · 눌러서 쓰기'}</span></span>
    <ChevronRight size={18} />
  </button>;
}

/** One card as the app shows it: a chat, a picture with its words, or a record. */
/** `me`: whose phone it is (a chat's own messages sit on the right, under that name). */
export function Item3({ c, fresh, onOpen, me }: { c: Clue; fresh: boolean; onOpen: (c: Clue) => void; me?: CharId }) {
  const { CHAR } = useEpisode();
  return (
    <div className={`rounded-2xl bg-white/[0.05] p-3 ring-1 ${fresh ? 'ring-[#ff5a5a]/60' : 'ring-white/10'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[14px] font-black">{fresh && <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5a5a]" />}{c.title}</p>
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
export function DeviceView({ device, cards, fresh, target, actions, startApp, clock, onAction, onOpenCard, onSeen, onClose }: {
  device: Device3; cards: Clue[]; fresh: Set<string>; target: string | null; actions: Record<string, Action3[]>; startApp?: string | null; clock: string;
  onAction: (id: string) => void; onOpenCard: (c: Clue) => void; onSeen: (ids: string[]) => void; onClose: () => void;
}) {
  const { CHAR } = useEpisode();
  const [app, setApp] = useState<string | null>(startApp ?? null);
  const inApp = (a: string) => cards.filter((c) => c.at === `${device.id}/${a}`);
  const open = app ? device.apps.find((a) => a.id === app) ?? null : null;
  const here = open ? inApp(open.id) : [];
  const ids = here.map((c) => c.id).join(' ');
  // what an open app shows counts as seen (its red dot goes)
  useEffect(() => { if (ids) onSeen(ids.split(' ')); }, [ids, onSeen]);
  const wide = device.kind !== 'phone';
  return (
    <div className="fixed inset-0 z-[91] flex items-center justify-center bg-black/80 p-3" onClick={onClose}>
      <div className={`relative flex h-[min(820px,94dvh)] w-full flex-col overflow-hidden bg-[#0a0f1a] text-white shadow-2xl ring-1 ring-white/15 ${wide ? 'max-w-[520px] rounded-[18px]' : 'max-w-[400px] rounded-[38px] ring-[6px] ring-[#1c2433]'}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-5 pb-1 pt-3 text-[11.5px] font-black text-white/70">
          <span className="font-mono">{clock}</span><span className="flex-1 truncate text-center">{device.name ?? CHAR[device.owner]?.name} · {device.label}</span>
          <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-7 w-7 place-items-center rounded-full bg-white/10"><X size={14} /></button>
        </div>
        {!open ? <div className="flex-1 overflow-y-auto px-5 pb-6 pt-4">
          <div className="flex items-center gap-2"><Portrait id={device.owner} size={34} /><p className="text-[13px] font-black text-white/70">{device.name ?? `${CHAR[device.owner]?.name}의`} {device.label}</p></div>
          <div className="mt-5 grid grid-cols-4 gap-x-3 gap-y-5">{device.apps.map((a) => {
            const n = inApp(a.id).filter((c) => fresh.has(c.id)).length;
            const hot = target === `${device.id}/${a.id}` || (actions[a.id]?.length ?? 0) > 0;
            const locked = !!a.lock && (actions[a.id] ?? []).some((x) => x.id === a.lock);
            return <button key={a.id} type="button" aria-label={a.name} onClick={() => { play('tap'); setApp(a.id); }} className="ms-press flex flex-col items-center gap-1.5">
              <span className={`relative grid h-[58px] w-[58px] place-items-center rounded-[16px] text-white shadow-lg ${target === `${device.id}/${a.id}` ? 'ms-hot-glow ring-2 ring-[#7fd8ff]' : ''}`} style={{ background: a.color ?? TINT[a.icon] ?? '#3a4458' }}>
                <Icon3View icon={a.icon} size={26} />
                {locked && <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-black/80"><Lock size={11} /></span>}
                {(n > 0 || hot) && <span className="absolute -right-1 -top-1 grid min-h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ff3b3b] px-1 text-[10.5px] font-black">{n > 0 ? n : ''}</span>}
              </span>
              <span className="w-full truncate text-center text-[11px] font-bold text-white/85">{a.name}</span>
            </button>;
          })}</div>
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
      </div>
    </div>
  );
}

/** A place opened: its picture, the step done there, the cards found there, and anything else (the statements). */
export function PlaceView({ place, cards, fresh, actions, children, onAction, onOpenCard, onSeen, onClose, art }: {
  place: Place3; cards: Clue[]; fresh: Set<string>; actions: Action3[]; children?: ReactNode; art: string;
  onAction: (id: string) => void; onOpenCard: (c: Clue) => void; onSeen: (ids: string[]) => void; onClose: () => void;
}) {
  const ids = cards.map((c) => c.id).join(' ');
  useEffect(() => { if (ids) onSeen(ids.split(' ')); }, [ids, onSeen]);
  return (
    <div className="fixed inset-0 z-[91] flex items-end justify-center bg-black/75" onClick={onClose}>
      <div className="ms-sheet relative flex max-h-[94dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[26px] bg-[#0b1220] text-white ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        {place.bg && <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ with no text in it */}
          <img src={`${art}/${place.bg}.webp`} alt="" className="absolute inset-x-0 top-0 h-40 w-full object-cover opacity-45" />
          <span className="absolute inset-x-0 top-0 h-40 bg-[linear-gradient(180deg,transparent,#0b1220)]" />
        </>}
        <div className={`relative flex items-center gap-2 px-4 pb-2 ${place.bg ? 'pt-24' : 'pt-4'}`}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><Icon3View icon={place.icon} size={18} /></span>
          <div className="min-w-0 flex-1"><p className="text-[17px] font-black">{place.label}</p>{place.note && <p className="text-[11.5px] font-bold text-white/55">{place.note}</p>}</div>
          <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button>
        </div>
        <div className="relative flex-1 space-y-2.5 overflow-y-auto px-4 pb-[max(env(safe-area-inset-bottom),20px)] pt-2">
          {actions.map((a) => <ActionButton key={a.id} a={a} onGo={onAction} />)}
          {children}
          {cards.map((c) => <Item3 key={c.id} c={c} fresh={fresh.has(c.id)} onOpen={onOpenCard} />)}
          {!actions.length && !cards.length && !children && <p className="py-10 text-center text-[13px] font-bold text-white/40">아직 여기서 할 일은 없어요.</p>}
        </div>
      </div>
    </div>
  );
}
