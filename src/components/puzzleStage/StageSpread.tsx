'use client';
// 전체 음반: 선반의 음반을 아래로 끌어내리면 작아지면서 촤라락 펼쳐지고, 하나를 누르면 그 음반이 선반 한가운데로 돌아가요.
// 펼친 만큼(0~1)을 손가락이나 시계가 정하고, 음반마다 제 차례에 떠나요. 가운데 음반이 먼저, 먼 음반이 나중이에요. 매 프레임이라 React 를 거치지 않아요.
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { useBackClose } from '@/hooks/useBackClose';
import { ratingOf } from '@/lib/stage/level';
import { SONGS, notesOf, type Diff, type Song } from '@/lib/stage/songs';
import StageCover, { StageBy } from './StageCover';
import StageRating from './StageRating';
import { getBest } from './stageStore';

export type Spread = { /** 손가락을 따라 (0~1) */ drag: (p: number) => void; /** 손을 뗐을 때: 끝까지 펼치거나 도로 접기 */ settle: (open: boolean) => void };
/** 마지막 음반은 첫 음반보다 이만큼 늦게 떠나요 (한 음반이 날아가는 시간이 1) */
const LATE = 0.7, OPEN_MS = 620, CLOSE_MS = 440;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function StageSpread({ ref, places, song, diff, from, nameOf, onPick, onGone }: { ref: Ref<Spread>; /** 선반의 음반들: 떠나고 돌아가는 자리 */ places: () => HTMLElement[]; song: Song; diff: Diff; /** 처음 펼친 만큼 */ from: number; nameOf: (s: Song) => string; onPick: (i: number) => void; onGone: () => void }) {
  const t = useTranslations('PuzzleStage'), box = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null), p = useRef(from), raf = useRef(0), mid = useRef(SONGS.indexOf(song)), gone = useRef(onGone), shelf = useRef(places);
  const way = useRef<{ x: number; y: number; k: number; w: number; d: number; order: number }[]>([]);
  useEffect(() => { gone.current = onGone; shelf.current = places; });

  /** 음반마다 떠나는 자리: 가운데와 양옆은 선반에 보이는 그 자리, 나머지는 가운데 음반 뒤에 포개 둬요 */
  const measure = useCallback(() => {
    const covers = [...(list.current?.children ?? [])] as HTMLElement[], spots = shelf.current(), now = mid.current;
    covers.forEach((li) => { (li.firstElementChild as HTMLElement).style.transform = ''; });
    way.current = covers.map((li, i) => {
      const a = li.firstElementChild!.getBoundingClientRect(), d = i - now, b = spots[Math.abs(d) <= 1 ? i : now].getBoundingClientRect();
      return { x: b.left + b.width / 2 - a.left - a.width / 2, y: b.top + b.width / 2 - a.top - a.height / 2, k: b.width / a.width, w: a.width, d: Math.abs(d) <= 1 ? d : 0, order: Math.abs(d) };
    });
  }, []);
  const paint = useCallback(() => {
    const el = box.current; if (!el || !list.current) return;
    const last = Math.max(1, ...way.current.map((c) => c.order));
    (el.firstElementChild as HTMLElement).style.opacity = String(Math.min(1, p.current * 1.5));
    ([...el.querySelectorAll('[data-late]')] as HTMLElement[]).forEach((e) => { e.style.opacity = String(Math.max(0, p.current * 2.5 - 1.5)); });
    ([...list.current.children] as HTMLElement[]).forEach((li, i) => {
      const c = way.current[i], card = li.firstElementChild as HTMLElement; if (!c) return;
      const raw = Math.max(0, Math.min(1, p.current * (1 + LATE) - (LATE * c.order) / last)), e = 1 - (1 - raw) ** 3, r = 1 - e;
      li.style.zIndex = raw < 1 ? String(60 - c.order) : '';
      // 선반에서 기울어 있던 만큼(StageShelf 의 pose 와 같은 식)에서 시작해 펴지고, 날아가는 동안 살짝 돌아요
      card.style.transform = r < 0.001 ? '' : `translate(${c.x * r}px,${c.y * r}px) scale(${1 + (c.k - 1) * r}) rotate(${Math.sin(raw * Math.PI) * (i % 2 ? 9 : -9)}deg) perspective(${900 / c.k}px) translateX(${-c.d * 9 * r}%) rotateY(${-c.d * 38 * r}deg) scale(${1 - Math.abs(c.d) * 0.16 * r})`;
    });
  }, []);
  const run = useCallback((open: boolean) => {
    cancelAnimationFrame(raf.current);
    const a = p.current, b = open ? 1 : 0, ms = calm() ? 1 : Math.max(160, (open ? OPEN_MS : CLOSE_MS) * Math.abs(b - a)); let t0 = 0;
    const step = (at: number) => {
      t0 ||= at; const q = Math.min(1, (at - t0) / ms); p.current = a + (b - a) * q; paint();
      if (q < 1) raf.current = requestAnimationFrame(step);
      else if (open) box.current?.focus({ preventScroll: true });
      else gone.current();
    };
    raf.current = requestAnimationFrame(step);
  }, [paint]);
  const close = useCallback(() => { measure(); run(false); }, [measure, run]);

  // 고른 음반이 화면 아래에 가려지는 작은 화면에서는 그만큼 내려 두고 시작해요
  useLayoutEffect(() => { const el = box.current!, li = list.current!.children[mid.current].getBoundingClientRect(); el.scrollTop = Math.max(0, li.bottom + 104 - el.clientHeight); measure(); paint(); }, [measure, paint]);
  useImperativeHandle(ref, () => ({ drag: (v) => { cancelAnimationFrame(raf.current); p.current = v; paint(); }, settle: run }), [paint, run]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useBackClose(true, close);

  const pick = (i: number) => { if (p.current < 1) return; mid.current = i; onPick(i); close(); };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const all = [...box.current!.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Tab' && at === (e.shiftKey ? 0 : all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  };
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('allAlbums', { n: SONGS.length })} onKeyDown={keys} data-stage-spread className="fixed inset-0 z-20 overflow-y-auto outline-none overflow-x-hidden overscroll-contain pb-[calc(92px+env(safe-area-inset-bottom))] pt-[calc(10px+env(safe-area-inset-top))] [@media(min-width:1180px)_and_(pointer:fine)]:pr-[324px]">
      <div aria-hidden className="fixed inset-0 bg-gradient-to-b from-(--sky) via-(--paper) to-(--sand)" style={{ opacity: 0 }} />
      {/* 화면보다 조금 길게: 짧을 때도 이 안에서만 밀려서, 뒤의 화면이 움직이거나 새로고침되지 않아요 */}
      <div className="relative mx-auto min-h-[calc(100%+1px)] max-w-[720px] px-5">
        <button data-late type="button" aria-label={t('allClose')} onClick={close} className="sticky top-0 z-[70] float-right -mr-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-md" style={{ opacity: 0 }}><X size={22} /></button>
        <h2 data-late className="mb-1 flex h-12 items-center text-lg font-black" style={{ opacity: 0 }}>{t('allAlbums', { n: SONGS.length })}</h2>
        <ul ref={list} className="grid grid-cols-3 gap-x-3 gap-y-3.5 sm:grid-cols-5">
          {SONGS.map((s, i) => { const b = getBest(`${s.id}:${diff}`), n = ratingOf(notesOf(s, diff)); return (
            <li key={s.id} className="relative">
              <div className="relative will-change-transform">
                <button type="button" aria-label={nameOf(s)} aria-current={s === song || undefined} onClick={() => pick(i)} className="relative block w-full overflow-hidden rounded-xl shadow-[0_8px_18px_rgba(40,20,60,.26)] active:brightness-90"><StageCover song={s} className="block w-full" /><StageBy song={s} small /></button>
                {s === song && <i aria-hidden data-late className="pointer-events-none absolute -inset-1 rounded-2xl border-[3px] border-(--main)" style={{ opacity: 0 }} />}
                {b && <span data-late className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-(--main) px-1.5 text-xs font-black text-white" style={{ opacity: 0 }}>{b.grade}</span>}
              </div>
              <div data-late className="mt-1.5 text-center" style={{ opacity: 0 }}><p aria-hidden className="text-balance text-xs font-black leading-tight tracking-tight">{nameOf(s)}</p><StageRating value={n} label={t('rating', { n })} size={10} /></div>
            </li>); })}
        </ul>
      </div>
    </div>
  );
}
