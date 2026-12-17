"use client";

// 퍼즐 크라임 open to every member (owner, 11/29; EP.2 too since 12/17): a one-time announcement on the site, once per browser. Not on game pages
// (never in the middle of a match) nor on the 퍼즐 크라임 pages themselves, and it waits while another dialog is up
// (the supporter thank-you or early-access cards). Never on reading pages either (devlog, guides, wikis, policies):
// a full-screen card over an article is what an ad reviewer or a search visitor sees first.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { PUZZLE_CRIME_ART } from '@/lib/puzzleCrime';
import { countPromo } from '@/lib/promoEvents';
import KakaoShareButton from '@/components/ui/KakaoShareButton';

const SEEN_KEY = 'pc_open_popup_v1';
const SKIP = ['/missing-study', '/puzzle-crime', '/puzzle-mansion',
  '/devlog', '/guides', '/game-theory', '/lab', '/board-games', '/survival-games', '/about', '/contact', '/privacy-policy', '/terms'];

export default function PuzzleCrimeLaunchPopup() {
  const pathname = usePathname();
  const en = useLocale() === 'en';
  const [show, setShow] = useState(false);
  const skip = isGamePath(pathname) || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || pathname.endsWith('/guide');

  useEffect(() => {
    if (skip) return;
    try { if (localStorage.getItem(SEEN_KEY)) return; } catch { return; }
    let tries = 0;
    const id = window.setInterval(() => {
      tries++;
      // another card is open (thank-you, early access, app install): try again in a moment, give up after ~40 s
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) { if (tries > 20) window.clearInterval(id); return; }
      window.clearInterval(id);
      try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* optional */ }
      setShow(true);
    }, 2000);
    return () => window.clearInterval(id);
  }, [skip]);

  if (!show || skip) return null;
  const close = () => setShow(false);
  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="pc-open-title" onClick={close}>
      <div className="hall-pop relative my-auto w-full max-w-sm overflow-hidden rounded-[28px] bg-[#0b0a0e] text-center text-white shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ring-[#e8c77a]/40" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} aria-label={en ? 'Close' : '닫기'} className="absolute right-3 top-3 z-10 rounded-full bg-black/50 p-1.5 text-white/75 hover:text-white"><X size={18} /></button>
        <div className="relative h-[210px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed poster */}
          <img src={`${PUZZLE_CRIME_ART}/trailer-ep1-poster.jpg`} alt="" className="h-full w-full object-cover object-[50%_30%]" decoding="async" />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0b0a0e]/20 to-[#0b0a0e]" />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#06251a]/90 px-3 py-1 font-mono text-[10px] font-black tracking-[0.2em] text-[#7dffc0] ring-1 ring-[#3fd67a]/60">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3fd67a] motion-reduce:animate-none" />NOW OPEN
          </span>
        </div>
        <div className="relative px-6 pb-6">
          <p className="font-mono text-[10.5px] font-black tracking-[0.2em] text-[#c9b6ff]">PUZZLTHINK <span className="text-[#ffe29a]">ORIGINAL</span></p>
          <h2 id="pc-open-title" className="mt-1.5 break-keep text-[25px] font-black leading-tight tracking-[-0.04em] text-[#ffe29a]">{en ? 'Puzzle Crime is open!' : '퍼즐 크라임 오픈!'}</h2>
          <p className="mt-2 break-keep text-[14px] font-bold leading-6 text-white/85">{en ? 'A new kind of mystery puzzle. Take on the case!' : '신개념 추리퍼즐, 퍼즐 크라임에 도전하세요!'}</p>
          <p className="mt-1.5 break-keep text-[12.5px] leading-5 text-white/60">
            {en ? 'Unlock the phone with puzzles, name the culprit with evidence. EP.1 “The Missing Puzzle Maker’s Study” and EP.2 “Murder at the Puzzle Mansion” are free for every member.' : '휴대폰 잠금은 퍼즐로, 범인은 증거로. 모바일 방탈출 EP.1 「사라진 퍼즐 작가의 서재」와 EP.2 「퍼즐 저택 살인사건」을 회원이면 누구나 무료로 플레이할 수 있어요.'}
          </p>
          <Link href="/missing-study" onClick={() => { countPromo('banner_click', 'launch-popup'); close(); }}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] py-3.5 text-[15px] font-black text-[#1b1206] shadow-[0_10px_30px_rgba(232,176,74,.35)] transition hover:brightness-105">
            <Sparkles size={16} />{en ? 'Take the case' : '지금 도전하기'}<ArrowRight size={16} />
          </Link>
          <KakaoShareButton className="mt-2 w-full !rounded-[14px] !py-3 !text-[13px]" label={en ? 'Share with a friend on KakaoTalk' : '친구에게 공유하기'}
            get={() => ({
              title: en ? 'Puzzle Crime EP.1 — a new kind of mystery puzzle' : '신개념 추리퍼즐, 퍼즐 크라임 EP.1',
              description: en ? 'Unlock the phone with puzzles, name the culprit with evidence. Free in your phone browser.' : '휴대폰 잠금은 퍼즐로, 범인은 증거로. 사라진 퍼즐 작가를 찾아 주세요. 휴대폰 브라우저에서 무료!',
              url: '/missing-study',
              imageUrl: `${PUZZLE_CRIME_ART}/trailer-ep1-poster.jpg`,
              buttonTitle: en ? 'Play' : '플레이하기',
              kind: 'play',
            })} />
          <button type="button" onClick={close} className="mt-2 w-full rounded-[14px] py-2.5 text-[12px] font-bold text-white/50 hover:text-white/80">{en ? 'Maybe later' : '나중에 할게요'}</button>
        </div>
      </div>
    </div>
  );
}
