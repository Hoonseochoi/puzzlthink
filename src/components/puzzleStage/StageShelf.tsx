'use client';
// 음반 넘기기: 가로로 넘기면 가운데 온 음반이 골라지고, 옆 음반은 비스듬히 누워요. 미리듣기를 한 번 켜면 넘길 때마다 그 음반의 노래로 이어져요.
// 아래로 끌어내리거나 점들 옆 단추를 누르면 전체 음반이 펼쳐져요 (StageSpread).
// 소리는 누르기 전에는 나지 않아요 (브라우저도 막고, 갑자기 소리가 나면 놀라니까요).
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, LayoutGrid, Pause, Play } from 'lucide-react';
import { SHELF, previewUrl, type Diff, type Song } from '@/lib/stage/songs';
import StageCover, { StageBy } from './StageCover';
import StageSpread, { type Spread } from './StageSpread';

/** 이만큼 끌어내리면 다 펼쳐져요 (px) */
const PULL = 240;

export default function StageShelf({ song, diff, onPick, nameOf, small = false }: { /** 대결 대기실: 위아래에 자리를 내줘요 */ small?: boolean; song: Song; diff: Diff; onPick: (s: Song) => void; nameOf: (s: Song) => string }) {
  const t = useTranslations('PuzzleStage'), box = useRef<HTMLUListElement>(null), audio = useRef<HTMLAudioElement | null>(null), [on, setOn] = useState(false);
  /** 전체 음반: 펼치기 시작한 만큼. null 이면 접혀 있어요 */
  const [spread, setSpread] = useState<number | null>(null), sheet = useRef<Spread>(null), more = useRef<HTMLButtonElement>(null);
  const now = SHELF.indexOf(song), pick = useRef(onPick), here = useRef(now), hand = useRef(false);
  useEffect(() => { pick.current = onPick; here.current = now; });

  // 손가락을 따라 기울기와 크기가 바뀌어요. 매 프레임이라 React 를 거치지 않아요
  const pose = useCallback(() => {
    const el = box.current; if (!el) return 0;
    const mid = el.scrollLeft + el.clientWidth / 2; let best = 0, near = Infinity;
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      const d = (li.offsetLeft + li.offsetWidth / 2 - mid) / li.offsetWidth, a = Math.min(1.4, Math.abs(d)), card = li.firstElementChild as HTMLElement;
      card.style.transform = `perspective(900px) translateX(${-d * 9}%) rotateY(${Math.max(-1.2, Math.min(1.2, -d)) * 38}deg) scale(${1 - a * 0.16})`;
      card.style.filter = `brightness(${1 - a * 0.16})`; li.style.zIndex = String(10 - Math.round(a * 5));
      (card.firstElementChild as HTMLElement).style.transform = `translateX(${Math.max(0, 1 - a * 2.2) * 26}%)`; // 음반 알맹이
      if (Math.abs(d) < near) { near = Math.abs(d); best = i; }
    });
    return best;
  }, []);
  const go = useCallback((i: number, smooth = true) => { const el = box.current, li = el?.children[i] as HTMLElement | undefined; if (smooth) hand.current = true; if (el && li) el.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - el.clientWidth / 2, behavior: smooth ? 'smooth' : 'instant' }); }, []);

  useEffect(() => {
    const el = box.current!; let raf = 0, timer = 0, touching = false;
    // 손으로 넘겼을 때만 음반을 골라요. 위아래 내용이 바뀌면 브라우저가 줄을 저절로 밀 때가 있는데, 그때는 고른 음반으로 돌아와요
    const settle = () => {
      const i = pose();
      if (hand.current) { if (!touching) hand.current = false; pick.current(SHELF[i]); } else if (i !== here.current) { go(here.current, false); pose(); }
    };
    const grab = () => { hand.current = true; }, touch = (e: TouchEvent) => { touching = e.touches.length > 0; if (touching) grab(); else { window.clearTimeout(timer); timer = window.setTimeout(settle, 110); } };
    const scroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(pose); window.clearTimeout(timer); timer = window.setTimeout(settle, 110); };
    go(here.current, false); pose();
    // 화면 크기가 바뀌면 (돌리기, 주소창) 고른 음반을 다시 가운데로. 바뀐 자리에서 가까운 음반을 고르면 엉뚱한 음반이 돼요
    const ro = new ResizeObserver(() => { go(here.current, false); pose(); }); ro.observe(el);
    el.addEventListener('scroll', scroll, { passive: true });
    for (const k of ['touchstart', 'touchend', 'touchcancel'] as const) el.addEventListener(k, touch, { passive: true });
    for (const k of ['wheel', 'keydown', 'focusin'] as const) el.addEventListener(k, grab, { passive: true });
    return () => {
      cancelAnimationFrame(raf); window.clearTimeout(timer); ro.disconnect(); el.removeEventListener('scroll', scroll);
      for (const k of ['touchstart', 'touchend', 'touchcancel'] as const) el.removeEventListener(k, touch);
      for (const k of ['wheel', 'keydown', 'focusin'] as const) el.removeEventListener(k, grab);
    };
  }, [go, pose]);

  // 아래로 끌기: 화면이 맨 위에 있고 첫 움직임이 아래쪽일 때만 우리가 받아요. 그래야 옆으로 넘기기와 화면 내리기는 그대로고, 당겨서 새로고침은 걸리지 않아요
  useEffect(() => {
    const el = box.current!; let id = -1, x = 0, y = 0, mine = false, v = 0, last = 0, at = 0;
    const find = (l: TouchList) => [...l].find((q) => q.identifier === id);
    const down = (e: TouchEvent) => { if (e.touches.length > 1) return; const q = e.touches[0]; id = q.identifier; x = q.clientX; y = last = q.clientY; at = e.timeStamp; v = 0; mine = false; };
    const move = (e: TouchEvent) => {
      const q = find(e.touches); if (!q) return;
      const dx = q.clientX - x, dy = q.clientY - y;
      if (!mine) {
        if (!dx && !dy) return;
        if (dy <= Math.abs(dx) || window.scrollY > 1 || !e.cancelable) { id = -1; return; }
        mine = true; flushSync(() => setSpread(0));
      }
      e.preventDefault(); v = v * 0.6 + ((q.clientY - last) / Math.max(1, e.timeStamp - at)) * 0.4; last = q.clientY; at = e.timeStamp;
      sheet.current?.drag(Math.max(0, Math.min(1, dy / PULL)));
    };
    const up = (e: TouchEvent) => { if (id < 0 || find(e.touches)) return; id = -1; if (mine) { mine = false; const far = last - y > PULL * 0.3; requestAnimationFrame(() => sheet.current?.settle(e.type === 'touchend' && (v > 0.35 || (far && v > -0.2)))); } };
    el.addEventListener('touchstart', down, { passive: true }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    return () => { el.removeEventListener('touchstart', down); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', up); el.removeEventListener('touchcancel', up); };
  }, []);
  const openAll = () => { setSpread(0); requestAnimationFrame(() => requestAnimationFrame(() => sheet.current?.settle(true))); };

  // 미리듣기: 켜 두면 음반을 따라가요. 화면을 떠나거나 다른 앱으로 가면 멈춰요
  const play = useCallback((s: Song) => { const a = audio.current ?? (audio.current = new Audio()); a.loop = true; a.volume = 0.8; const src = previewUrl(s); if (!a.src.endsWith(src)) a.src = src; a.play().catch(() => setOn(false)); }, []);
  const toggle = () => { if (on) audio.current?.pause(); else play(song); setOn(!on); };
  useEffect(() => { if (on) play(song); }, [song, on, play]);
  useEffect(() => { const off = () => { if (document.hidden) { audio.current?.pause(); setOn(false); } }; document.addEventListener('visibilitychange', off); return () => { document.removeEventListener('visibilitychange', off); audio.current?.pause(); audio.current = null; }; }, []);

  const arrow = 'absolute top-[calc(50%-18px)] z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-(--ink) shadow-md disabled:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:flex';
  return (
    <>
    <div className="relative -mb-[52px]" onKeyDown={(e) => { const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (by && SHELF[now + by]) { e.preventDefault(); go(now + by); } }}>
      <ul ref={box} aria-label={t('shelf')} className={`relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-14 ${small ? 'pt-3 [--w:min(42vw,25dvh,230px)]' : 'pt-5 [--w:min(56vw,38dvh,270px)]'} [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${spread === null ? '' : 'invisible'}`} style={{ paddingInline: 'calc(50% - var(--w) / 2)' }}>
        {SHELF.map((s, i) => { const mid = i === now; return (
          <li key={s.id} className="relative w-(--w) shrink-0 snap-center">
            <div className="relative will-change-transform">
              <div aria-hidden className={`absolute inset-[3%] visible transition-opacity duration-200 ${spread === null ? '' : 'opacity-0'}`}><div className={`h-full w-full rounded-full bg-[repeating-radial-gradient(circle,#2b2b2e_0_3px,#161618_3px_6px)] ${mid && on ? 'animate-[spin_4s_linear_infinite] motion-reduce:animate-none' : ''}`}><i className="absolute inset-[33%] rounded-full" style={{ background: `conic-gradient(${s.art.main}, ${s.art.neon}, ${s.art.main})` }} /></div></div>
              <button type="button" aria-label={mid ? t(on ? 'previewOff' : 'previewOn', { name: nameOf(s) }) : nameOf(s)} aria-pressed={mid ? on : undefined} onClick={() => (mid ? toggle() : go(i))} className="relative block w-full overflow-hidden rounded-2xl shadow-[0_16px_34px_rgba(40,20,60,.3)]">
                <StageCover song={s} lazy={Math.abs(i - now) > 2} className="block w-full" /><StageBy song={s} />
                <span aria-hidden className={`absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-opacity ${mid ? '' : 'opacity-0'}`}>{mid && on ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="translate-x-[1px]" />}</span>
              </button>
            </div>
          </li>); })}
      </ul>
      <button type="button" aria-label={t('prev')} disabled={now === 0} onClick={() => go(now - 1)} className={`${arrow} left-2`}><ChevronLeft /></button>
      <button type="button" aria-label={t('next')} disabled={now === SHELF.length - 1} onClick={() => go(now + 1)} className={`${arrow} right-2`}><ChevronRight /></button>
    </div>
    <button ref={more} type="button" aria-haspopup="dialog" aria-expanded={spread !== null} onClick={openAll} className="relative z-10 mx-auto -mb-1.5 flex h-11 items-center gap-2 px-3 text-(--main) active:scale-95">
      <span aria-hidden className="flex gap-1.5">{SHELF.map((s) => <i key={s.id} className={`h-1.5 rounded-full transition-all ${s === song ? 'w-5 bg-(--main)' : 'w-1.5 bg-black/20'}`} />)}</span>
      <LayoutGrid size={18} aria-hidden /><span className="text-[13px] font-black">{t('allOpen')}</span>
    </button>
    {spread !== null && <StageSpread ref={sheet} places={() => [...(box.current?.children ?? [])] as HTMLElement[]} song={song} diff={diff} from={spread} nameOf={nameOf} onPick={(i) => { onPick(SHELF[i]); go(i, false); pose(); }} onGone={() => { setSpread(null); if (document.activeElement === document.body || document.activeElement?.closest('[data-stage-spread]')) more.current?.focus({ preventScroll: true }); }} />}
    </>
  );
}
