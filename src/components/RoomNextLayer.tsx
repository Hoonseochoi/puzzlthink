"use client";

// The pop-ups of 「다른 게임 고르기」: the host's game picker, 「○○(으)로 넘어가요」, the offer to follow for someone left in the
// old room, and the wait in a new room whose host is not there yet. What they do lives in src/lib/roomNext.ts.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Loader2, LockKeyhole, Users, X } from 'lucide-react';
import { useBackClose } from '@/hooks/useBackClose';
import { nextCatalog, gamesFor } from '@/lib/roomNextGames';
import { CLAIM_MS, roomNextActions, type NextTarget, type RoomNext } from '@/lib/roomNext';
import { isOpenRoom } from '@/lib/openRooms';
import { PLAY_APP_HIDDEN_GAMES } from '@/lib/playApp';
import { Picture } from './GamePicture';
import { usePlayApp } from './playApp/usePlayApp';

/** 로 after a vowel or ㄹ, 으로 after any other final consonant (and after Latin letters or digits, a guess: 로). */
const ro = (name: string) => {
  const code = name.trim().charCodeAt(name.trim().length - 1) - 0xac00;
  const last = code >= 0 && code < 11172 ? code % 28 : 0;
  return last === 0 || last === 8 ? '로' : '으로';
};
const COPY = {
  ko: {
    title: '다른 게임 고르기', desc: (n: number) => `지금 있는 ${n}명이 같이 넘어가요`, top: '친구와 많이 하는 게임', rest: '다른 게임', close: '닫기',
    people: (a: number, b: number) => (a === b ? `${a}명` : `${a}~${b}명`), watch: (n: number) => `${n}명은 구경`,
    login: '로그인 필요', signedOut: (n: number) => `로그인 안 한 사람이 ${n}명 있어요. 「로그인 필요」 게임은 로그인해야 들어갈 수 있어요.`,
    making: '새 방을 만들고 있어요', go: (name: string) => `${name}${ro(name)} 넘어가요`,
    left: (name: string) => `친구들이 ${name}${ro(name)} 갔어요`, follow: '따라가기',
    wait: '방장을 기다리고 있어요', waitDesc: '방장이 들어오면 대기실이 열려요', claim: '내가 방장 하기', claimDesc: '방장이 아직 안 왔어요. 기다리거나 방장을 맡을 수 있어요',
  },
  en: {
    title: 'Pick another game', desc: (n: number) => `All ${n} of you go there together`, top: 'Friends play these most', rest: 'More games', close: 'Close',
    people: (a: number, b: number) => (a === b ? `${a} players` : `${a}–${b} players`), watch: (n: number) => `${n} watching`,
    login: 'Sign-in needed', signedOut: (n: number) => `${n} here ${n === 1 ? 'is' : 'are'} not signed in. Games marked “Sign-in needed” open only after signing in.`,
    making: 'Making the new room', go: (name: string) => `Moving to ${name}`,
    left: (name: string) => `Your friends went to ${name}`, follow: 'Follow',
    wait: 'Waiting for the host', waitDesc: 'The lobby opens when the host arrives', claim: 'Be the host', claimDesc: 'The host is not here yet. Wait, or take over as host',
  },
};
type Copy = typeof COPY.ko;

function Picker({ snap, c }: { snap: RoomNext; c: Copy }) {
  const tc = useTranslations('Common');
  const app = usePlayApp();
  const box = useRef<HTMLElement>(null);
  const close = useCallback(() => roomNextActions()?.setPicking(false), []);
  useBackClose(true, close);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key !== 'Tab' || !box.current) return; // Tab stays inside, as in FriendSheet
      const all = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled)')];
      const first = all[0], last = all[all.length - 1];
      if (!first) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key, true);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key, true); document.body.style.overflow = overflow; before?.focus?.(); };
  }, [close]);

  const people = snap.people.length;
  const games = gamesFor({ seated: snap.seated, people, signedOut: snap.signedOut, hostOut: snap.hostOut }, snap.channel).filter(({ game }) => !(app && PLAY_APP_HIDDEN_GAMES.includes(game.id)));
  const pick = ({ game, kind }: (typeof games)[number]) => {
    void roomNextActions()?.pick({ game: game.id, kind }, async () => {
      const { GAME_MODES } = await import('./gameModes');
      const { create } = GAME_MODES[game.id].rooms[kind.v];
      let code = await create();
      // A number this tab once had as an open match would make the new room an open one.
      for (let i = 0; i < 5 && isOpenRoom(code); i += 1) code = await create();
      return code;
    });
  };
  const group = (title: string, list: typeof games) => list.length > 0 && (
    <section className="mt-4 first:mt-1">
      <h4 className="text-[13px] font-black tracking-[-0.03em]">{title}</h4>
      <ul className="mt-2 grid grid-cols-3 gap-x-2.5 gap-y-3 sm:grid-cols-5">
        {list.map((item) => (
          <li key={item.game.id}>
            <button type="button" data-next-game={item.game.id} onClick={() => pick(item)} className="block w-full rounded-[18px] text-center outline-offset-2 transition active:scale-[.97]">
              <Picture game={item.game} radius="rounded-[18px]" />
              <span className="mt-1.5 line-clamp-2 break-keep text-[12.5px] font-black leading-[1.25] tracking-[-0.04em]">{tc(item.game.id)}</span>
              <span className="mt-0.5 block text-[11px] font-bold leading-[1.35] text-black/60">{c.people(item.kind.min, item.kind.max)}{people > item.kind.max && <> · {c.watch(people - item.kind.max)}</>}</span>
              {item.shut && <span className="mt-0.5 inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-bold leading-[1.35] text-[#9a4b00]"><LockKeyhole size={10} />{c.login}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
      <section ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={c.title} data-room-picker onClick={(e) => e.stopPropagation()} className="flex max-h-[86svh] w-full max-w-2xl flex-col rounded-t-[26px] bg-[#f9f7f1] text-[#17201e] shadow-2xl outline-none sm:rounded-[26px]">
        <header className="flex items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
          <div className="min-w-0"><h3 className="text-[20px] font-black tracking-[-0.05em]">{c.title}</h3><p className="mt-0.5 text-[12.5px] font-bold text-black/60">{c.desc(people)}</p></div>
          <button type="button" onClick={close} aria-label={c.close} className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-black/55 hover:text-black"><X size={18} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),20px)] sm:px-5">
          {games.some((g) => g.shut) && <p className="mb-3 break-keep rounded-xl bg-[#fff0d6] px-3 py-2 text-[12px] font-bold leading-[1.5] text-[#7a3c00]">{c.signedOut(snap.signedOut)}</p>}
          {group(c.top, games.filter((g) => g.top))}
          {group(c.rest, games.filter((g) => !g.top))}
        </div>
      </section>
    </div>
  );
}

/** 「○○(으)로 넘어가요」: everyone sees it for a moment, then the page changes (RoomNext). */
function Moving({ target, c }: { target: NextTarget | null; c: Copy }) {
  const tc = useTranslations('Common');
  return (
    <div role="status" data-room-moving className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">
      <div className="flex w-full max-w-[280px] flex-col items-center rounded-[26px] bg-[#f9f7f1] px-5 py-6 text-center text-[#17201e] shadow-2xl">
        {target ? <Picture game={nextCatalog(target.game)} className="w-28" /> : <Loader2 size={28} className="animate-spin" />}
        <p className="mt-4 break-keep text-[18px] font-black leading-[1.35] tracking-[-0.04em]">{target ? c.go(tc(target.game)) : c.making}</p>
      </div>
    </div>
  );
}

const BAR = 'fixed inset-x-0 z-[86] flex justify-center px-3';

/** The others moved on while this browser was away. */
function LeftBehind({ target, c }: { target: NextTarget; c: Copy }) {
  const tc = useTranslations('Common');
  return (
    <div className={`${BAR} bottom-[calc(env(safe-area-inset-bottom)+76px)]`}>
      <div role="status" data-room-left className="flex w-full max-w-[420px] items-center gap-2 rounded-[18px] bg-[#f9f7f1] py-2 pl-4 pr-1.5 text-[#17201e] shadow-[0_12px_40px_rgba(0,0,0,.55)]">
        <p className="min-w-0 flex-1 break-keep text-[13.5px] font-black leading-[1.35] tracking-[-0.03em]">{c.left(tc(target.game))}</p>
        <button type="button" data-room-follow onClick={() => roomNextActions()?.follow()} className="flex h-11 shrink-0 items-center gap-1 rounded-full bg-[#17201e] px-4 text-[13px] font-black text-white active:scale-[.98]">{c.follow}<ArrowRight size={14} /></button>
        <button type="button" onClick={() => roomNextActions()?.stay()} aria-label={c.close} className="flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-black/50 hover:text-black"><X size={16} /></button>
      </div>
    </div>
  );
}

/** Here before the host: nobody becomes the host by arriving first. Much later a friend may take over. */
function HostWait({ since, c }: { since: number; c: Copy }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), Math.max(0, since + CLAIM_MS + 100 - Date.now()));
    return () => window.clearTimeout(timer);
  }, [since]);
  return (
    <div className={`${BAR} bottom-[calc(env(safe-area-inset-bottom)+76px)]`}>
      <div role="status" data-room-hostwait className="flex w-full max-w-[420px] items-center gap-3 rounded-[18px] bg-[#f9f7f1] py-3 pl-4 pr-3 text-[#17201e] shadow-[0_12px_40px_rgba(0,0,0,.55)]">
        <Users size={18} className="shrink-0 text-black/55" />
        <p className="min-w-0 flex-1 break-keep text-[13.5px] font-black leading-[1.35] tracking-[-0.03em]">{c.wait}<span className="mt-0.5 block text-[12px] font-bold text-black/60">{late ? c.claimDesc : c.waitDesc}</span></p>
        {late && <button type="button" data-room-claim onClick={() => roomNextActions()?.claim()} className="h-11 shrink-0 rounded-full bg-[#17201e] px-4 text-[13px] font-black text-white active:scale-[.98]">{c.claim}</button>}
      </div>
    </div>
  );
}

export default function RoomNextLayer({ snap }: { snap: RoomNext }) {
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'];
  if (snap.moving) return <Moving target={snap.moving.target} c={c} />;
  if (snap.picking) return <Picker snap={snap} c={c} />;
  if (snap.left) return <LeftBehind target={snap.left} c={c} />;
  if (snap.arrived && snap.phase === 'none' && snap.people.length > 0 && !snap.hostOnline) return <HostWait since={snap.arrived.at} c={c} />;
  return null;
}
