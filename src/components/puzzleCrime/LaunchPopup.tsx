"use client";

// 퍼즐 크라임 open to every member (owner, 11/29; EP.2 too since 12/17): a one-time announcement on the site, once per browser. Not on game pages
// (never in the middle of a match) nor on the 퍼즐 크라임 pages themselves, and it waits while another dialog is up
// (the supporter thank-you or early-access cards). Never on reading pages either (devlog, guides, wikis, policies):
// a full-screen card over an article is what an ad reviewer or a search visitor sees first.
//
// Owner 12/18: a signed-in member gets their own first popup, once per account in this browser: EP.2 「퍼즐 저택
// 살인사건」, or — once they have finished EP.2 (ms_records('ep2').runs > 0) — 퍼즐의 탑. Signed-out visitors keep the
// 퍼즐 크라임 card above (once per browser).
import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { PUZZLE_CRIME_ART } from '@/lib/puzzleCrime';
import { launchPopupFirst } from '@/lib/appPitch';
import { countPromo } from '@/lib/promoEvents';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import { useAuth } from '@/components/AuthProvider';
import { getSupabase } from '@/lib/supabase';

// The tower picture only loads when its card shows (this popup sits on every page).
const TowerArt = lazy(() => import('@/components/puzzleTower/TowerArt'));
const TOWER_BG = 'radial-gradient(70% 110% at 88% 8%, rgba(245,196,81,.22) 0%, transparent 50%), radial-gradient(80% 120% at 8% 100%, rgba(120,80,255,.38) 0%, transparent 60%), linear-gradient(160deg, #1d2470 0%, #0b1038 55%, #060a24 100%)';

const SEEN_KEY = 'pc_open_popup_v1';
const MEMBER_KEY = 'pt_member_popup_v1'; // + ':' + the member's id (kept in this browser only)
type Kind = 'crime' | 'ep2' | 'tower';
const SKIP = ['/recap', '/missing-study', '/puzzle-crime', '/puzzle-mansion',
  '/devlog', '/guides', '/game-theory', '/lab', '/job', '/board-games', '/survival-games', '/about', '/contact', '/privacy-policy', '/terms', '/notifications'];

export default function PuzzleCrimeLaunchPopup() {
  const pathname = usePathname();
  const en = useLocale() === 'en';
  const [show, setShow] = useState<Kind | null>(null);
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const skip = isGamePath(pathname) || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || pathname.endsWith('/guide');

  useEffect(() => {
    if (skip || !ready || launchPopupFirst()) return;
    const key = uid ? `${MEMBER_KEY}:${uid}` : SEEN_KEY;
    try { if (localStorage.getItem(key)) return; } catch { return; }
    let alive = true;
    let kind: Kind | null = uid ? null : 'crime';
    if (uid) {
      const supabase = getSupabase();
      if (!supabase) kind = 'ep2';
      else supabase.rpc('ms_records', { p_episode: 'ep2' }).then(({ data }) => {
        kind = Number((data as { runs?: number } | null)?.runs ?? 0) > 0 ? 'tower' : 'ep2';
      }, () => { kind = 'ep2'; });
    }
    let tries = 0;
    const id = window.setInterval(() => {
      tries++;
      // another card is open (thank-you, nickname, early access, app install) or the EP.2 check hasn't answered yet:
      // try again in a moment, give up after ~40 s
      if (!kind || document.querySelector('[role="dialog"][aria-modal="true"]')) { if (tries > 20) window.clearInterval(id); return; }
      window.clearInterval(id);
      if (!alive) return;
      try { localStorage.setItem(key, '1'); localStorage.setItem(SEEN_KEY, '1'); } catch { /* optional */ }
      setShow(kind);
    }, 2000);
    return () => { alive = false; window.clearInterval(id); };
  }, [skip, ready, uid]);

  if (!show || skip) return null;
  const close = () => setShow(null);
  if (show === 'ep2') return <Ep2Card en={en} close={close} />;
  if (show === 'tower') return <TowerCard en={en} close={close} />;
  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="pc-open-title" onClick={close}>
      <div className="hall-pop relative my-auto w-full max-w-sm overflow-hidden rounded-[28px] bg-[#0b0a0e] text-center text-white shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ring-[#e8c77a]/40" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} aria-label={en ? 'Close' : '닫기'} className="absolute right-3 top-3 z-10 rounded-full bg-black/50 p-1.5 text-white/75 hover:text-white"><X size={18} /></button>
        <div className="relative h-[210px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed poster */}
          <img src={en ? '/puzzle-mansion/bg/intro.webp' : `${PUZZLE_CRIME_ART}/trailer-ep1-poster.jpg`} alt="" className="h-full w-full object-cover object-[50%_30%]" decoding="async" />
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
            {en ? 'Open the locks, get into every phone, and name the culprit with evidence. “Murder at the Puzzle Mansion” is fully in English and free for every member.' : '휴대폰 잠금은 퍼즐로, 범인은 증거로. 모바일 방탈출 EP.1 「사라진 퍼즐 작가의 서재」와 EP.2 「퍼즐 저택 살인사건」을 회원이면 누구나 무료로 플레이할 수 있어요.'}
          </p>
          <Link href={en ? '/puzzle-mansion' : '/missing-study'} onClick={() => { countPromo('banner_click', 'launch-popup'); close(); }}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] py-3.5 text-[15px] font-black text-[#1b1206] shadow-[0_10px_30px_rgba(232,176,74,.35)] transition hover:brightness-105">
            <Sparkles size={16} />{en ? 'Take the case' : '지금 도전하기'}<ArrowRight size={16} />
          </Link>
          <KakaoShareButton className="mt-2 w-full !rounded-[14px] !py-3 !text-[13px]" label={en ? 'Share with a friend on KakaoTalk' : '친구에게 공유하기'}
            get={() => ({
              title: en ? 'Puzzle Crime EP.2 — Murder at the Puzzle Mansion' : '신개념 추리퍼즐, 퍼즐 크라임 EP.1',
              description: en ? 'A puzzle on every door. Three hours to name the killer. Free in your browser.' : '휴대폰 잠금은 퍼즐로, 범인은 증거로. 사라진 퍼즐 작가를 찾아 주세요. 휴대폰 브라우저에서 무료!',
              url: en ? '/en/puzzle-mansion' : '/missing-study', // EP.1 is in Korean only
              imageUrl: en ? '/puzzle-mansion/og-en.jpg' : `${PUZZLE_CRIME_ART}/trailer-ep1-poster.jpg`,
              buttonTitle: en ? 'Play' : '플레이하기',
              kind: 'play',
            })} />
          <button type="button" onClick={close} className="mt-2 w-full rounded-[14px] py-2.5 text-[12px] font-bold text-white/50 hover:text-white/80">{en ? 'Maybe later' : '나중에 할게요'}</button>
        </div>
      </div>
    </div>
  );
}

/** The frame both member cards share: a dark card over a dimmed page, closed by the X, the backdrop or "나중에". */
function Card({ en, close, label, ring, bg, children }: { en: boolean; close: () => void; label: string; ring: string; bg?: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby={label} onClick={close}>
      <div className={`hall-pop relative my-auto w-full max-w-sm overflow-hidden rounded-[28px] text-center text-white shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ${ring}`} style={{ background: bg ?? '#0b0a0e' }} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} aria-label={en ? 'Close' : '닫기'} className="absolute right-3 top-3 z-10 rounded-full bg-black/50 p-1.5 text-white/75 hover:text-white"><X size={18} /></button>
        {children}
        <button type="button" onClick={close} className="mb-4 mt-1 w-full rounded-[14px] py-2.5 text-[12px] font-bold text-white/50 hover:text-white/80">{en ? 'Maybe later' : '나중에 할게요'}</button>
      </div>
    </div>
  );
}

/** EP.2 「퍼즐 저택 살인사건」 for a member who hasn't finished it. */
function Ep2Card({ en, close }: { en: boolean; close: () => void }) {
  return (
    <Card en={en} close={close} label="pc-ep2-title" ring="ring-[#ffb547]/45">
      <div className="relative h-[220px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed poster */}
        <img src="/puzzle-mansion/bg/intro.webp" alt="" className="h-full w-full object-cover object-[50%_35%]" decoding="async" />
        <span className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0b0a0e]/15 to-[#0b0a0e]" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#2a1503]/90 px-3 py-1 font-mono text-[10px] font-black tracking-[0.2em] text-[#ffd98a] ring-1 ring-[#ffb547]/60">PUZZLE CRIME · EP.2</span>
      </div>
      <div className="relative px-6">
        <p className="font-mono text-[10.5px] font-black tracking-[0.2em] text-[#ffb547]">{en ? 'FREE FOR EVERY MEMBER' : '회원 무료 공개'}</p>
        <h2 id="pc-ep2-title" className="mt-1.5 break-keep text-[24px] font-black leading-tight tracking-[-0.04em] text-[#ffe29a]">{en ? 'Murder at the Puzzle Mansion' : '「퍼즐 저택 살인사건」'}</h2>
        <p className="mt-2 break-keep text-[14px] font-bold leading-6 text-white/85">{en ? 'Puzzle Crime EP.2 is open to you now.' : '퍼즐 크라임 EP.2, 지금 바로 플레이할 수 있어요!'}</p>
        <p className="mt-1.5 break-keep text-[12.5px] leading-5 text-white/60">{en ? 'A mansion cut off by snow, a puzzle lock on every door. Solve the locks, gather the evidence and name the killer.' : '폭설에 갇힌 저택, 방마다 퍼즐 자물쇠. 자물쇠를 풀고 증거를 모아 범인을 지목하세요.'}</p>
        <Link href="/puzzle-mansion" onClick={() => { countPromo('banner_click', 'member-popup-ep2'); close(); }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#ffe29a,#e8a03a)] py-3.5 text-[15px] font-black text-[#1b1206] shadow-[0_10px_30px_rgba(232,160,58,.35)] transition hover:brightness-105">
          <Sparkles size={16} />{en ? 'Enter the mansion' : '저택으로 들어가기'}<ArrowRight size={16} />
        </Link>
      </div>
    </Card>
  );
}

/** 퍼즐의 탑 for a member who has finished EP.2. */
function TowerCard({ en, close }: { en: boolean; close: () => void }) {
  return (
    <Card en={en} close={close} label="pt-open-title" ring="ring-[#f5c451]/40" bg={TOWER_BG}>
      <div className="relative mx-auto mt-5 h-[210px] w-[210px]">
        <Suspense fallback={null}><TowerArt id="popup" /></Suspense>
      </div>
      <div className="relative px-6">
        <p className="font-mono text-[10.5px] font-black tracking-[0.2em] text-[#c9d4ff]">PUZZLTHINK <span className="text-[#f5c451]">ORIGINAL</span> · NEW</p>
        <h2 id="pt-open-title" className="mt-1.5 bg-[linear-gradient(180deg,#fffbe8,#f5c451_60%,#d08f22)] bg-clip-text text-[28px] font-black leading-tight tracking-[-0.04em] text-transparent">{en ? 'Puzzle Tower' : '퍼즐의 탑'}</h2>
        <p className="mt-2 break-keep text-[14px] font-bold leading-6 text-white/85">{en ? 'Done with the mansion? Your next case is the tower.' : 'EP.2를 끝내셨군요! 다음 도전은 탑이에요.'}</p>
        <p className="mt-1.5 break-keep text-[12.5px] leading-5 text-white/65">{en ? '100 floors, 30 games, one game per floor and no hints. How high can you climb?' : '100층, 30가지 게임. 한 층에 한 판, 힌트 없이 실력만으로 어디까지 오를 수 있을까요?'}</p>
        <Link href="/puzzle-tower" onClick={() => { countPromo('banner_click', 'member-popup-tower'); close(); }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#ffe9a8,#f5b83d)] py-3.5 text-[15px] font-black text-[#2a1903] shadow-[0_10px_30px_rgba(245,184,61,.35)] transition hover:brightness-105">
          <Sparkles size={16} />{en ? 'Climb the tower' : '탑 오르기'}<ArrowRight size={16} />
        </Link>
      </div>
    </Card>
  );
}
