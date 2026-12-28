"use client";

// 퍼즐스테이지 오픈 팝업 (owner 12/28: 퍼즐 크라임 팝업 대신, 「모든 유저들 접속하면 한번씩」 「찬란하게」). Everybody sees it once per
// browser, member or guest. Not on a game page (never in the middle of a match) nor on reading pages (a full-screen card
// over an article is what an ad reviewer or a search visitor sees first): there it waits for the next ordinary page.
// It also waits while another dialog is up. Motion is CSS only and stops under reduced motion.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight, X } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { isGamePath } from '@/lib/siteBus';
import { launchPopupFirst } from '@/lib/appPitch';
import { countPromo } from '@/lib/promoEvents';
import KakaoShareButton from '@/components/ui/KakaoShareButton';

const SEEN_KEY = 'pt_stage_open_popup_v1';
/** The opening release turns this on and points HREF at /puzzle-stage. Until then only `?stage-popup=1` shows the card. */
const STAGE_POPUP = false;
const HREF = '/puzzlstage' as const;
const SKIP = ['/recap', '/puzzle-stage', '/puzzlstage', '/missing-study', '/puzzle-crime', '/puzzle-mansion', '/puzzle-contest',
  '/devlog', '/guides', '/game-theory', '/lab', '/job', '/board-games', '/survival-games', '/about', '/contact', '/privacy-policy', '/terms', '/notifications'];

export default function StageLaunchPopup() {
  const pathname = usePathname(), en = useLocale() === 'en';
  const [show, setShow] = useState(false);
  const skip = isGamePath(pathname) || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || pathname.endsWith('/guide');

  useEffect(() => {
    const peek = new URLSearchParams(window.location.search).get('stage-popup') === '1';
    if (skip || (!peek && (!STAGE_POPUP || launchPopupFirst()))) return;
    try { if (!peek && localStorage.getItem(SEEN_KEY)) return; } catch { return; }
    let tries = 0;
    const id = window.setInterval(() => {
      // another card is open (thank-you, nickname, app install): try again in a moment, give up after ~40 s
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) { if (++tries > 26) window.clearInterval(id); return; }
      window.clearInterval(id);
      try { if (!peek) localStorage.setItem(SEEN_KEY, '1'); } catch { /* optional */ }
      setShow(true);
    }, 1500);
    return () => window.clearInterval(id);
  }, [skip]);

  useEffect(() => {
    if (!show) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setShow(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [show]);

  if (!show || skip) return null;
  const close = () => setShow(false);
  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto overflow-x-hidden bg-[#0a0220]/85 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="stage-open-title" onClick={close}>
      <style href="stage-popup" precedence="low">{CSS}</style>
      <div className="hall-pop stp relative my-auto w-full max-w-[372px]" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden className="stp-glow" />
        <div className="relative overflow-hidden rounded-[30px] p-[3px]">
          <span aria-hidden className="stp-edge" />
          <div className="relative overflow-hidden rounded-[27px] text-center text-white" style={{ background: BG }}>
            <button type="button" onClick={close} aria-label={en ? 'Close' : '닫기'} className="absolute right-2.5 top-2.5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white/85 hover:text-white"><X size={19} /></button>
            <Art />
            <div className="relative z-10 -mt-1 px-5 pb-4">
              <p className="mx-auto w-fit rounded-full bg-[linear-gradient(100deg,#ffe45c,#ffb03a_40%,#ff6fb1)] px-3.5 py-1 text-[11.5px] font-black tracking-[.02em] text-[#2a0850] shadow-[0_0_22px_rgba(255,190,80,.6)]">{en ? 'PUZZLTHINK ORIGINAL' : '퍼즐띵크 오리지널 대작'}</p>
              <h2 id="stage-open-title" className={`stp-title mt-2.5 break-keep font-black leading-[1.08] tracking-[-0.05em] ${en ? 'text-[27px] max-[359px]:text-[22px]' : 'text-[36px] max-[359px]:text-[31px]'}`}>{en ? 'PUZZLSTAGE is open!' : '퍼즐스테이지 오픈!'}</h2>
              <p className="mt-2 break-keep text-[14.5px] font-bold leading-[21px] text-white/90">{en ? 'A rhythm game where you tap go stones to the beat. Hit a 100 combo and the stage bursts into fever.' : '음악에 맞춰 바둑알을 두드리는 리듬게임이에요. 100콤보를 이으면 무대가 피버로 터져요!'}</p>
              <Link href={HREF} onClick={() => { countPromo('banner_click', 'stage-popup'); close(); }}
                className="stp-cta relative mt-4 flex h-[54px] w-full items-center justify-center gap-2 overflow-hidden rounded-[17px] text-[17px] font-black tracking-[-0.03em] text-[#2a0850] shadow-[0_10px_34px_rgba(255,120,190,.55)] transition active:scale-[.98]">
                {en ? 'Take the stage' : '무대 오르기'}<ArrowRight size={19} strokeWidth={2.8} />
              </Link>
              <KakaoShareButton className="mt-2 w-full !rounded-[15px] !py-3 !text-[13px]" label={en ? 'Share on KakaoTalk' : '친구에게 공유하기'}
                get={() => ({
                  title: en ? 'PUZZLSTAGE is open' : '퍼즐스테이지 오픈!',
                  description: en ? 'Tap go stones to the beat. A free rhythm game in your browser.' : '음악에 맞춰 바둑알을 두드리는 리듬게임. 설치 없이 무료!',
                  url: en ? `/en${HREF}` : HREF, imageUrl: '/puzzle-stage/stage-og.jpg', buttonTitle: en ? 'Play' : '플레이하기', kind: 'play',
                })} />
              <button type="button" onClick={close} className="mt-1 h-10 w-full rounded-[14px] text-[12.5px] font-bold text-white/65 hover:text-white">{en ? 'Maybe later' : '나중에 할게요'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const BG = 'radial-gradient(90% 46% at 50% 26%, rgba(255,64,196,.75), transparent 72%), radial-gradient(60% 34% at 0% 0%, rgba(40,220,255,.6), transparent 74%), radial-gradient(60% 34% at 100% 2%, rgba(255,176,40,.6), transparent 74%), linear-gradient(180deg, #2a0a78 0%, #5a10a6 40%, #1a0650 72%, #12043a 100%)';
/** The covers fanned behind the stone: song, x, y, tilt, size, glow. */
const FAN: [string, number, number, number, number, string][] = [
  ['orange-summer', -150, -52, -19, 92, '#ff9a3a'], ['kings-gambit', 58, -52, 19, 92, '#ffe45c'], ['velocity-of-hammer', -104, -84, -9, 104, '#37e6ff'], ['puzzle-panic', 0, -84, 9, 104, '#ff5cae'], ['our-galaxy', -56, -108, 0, 112, '#b98bff'],
];
const NOTES: [number, string, number][] = [[0, '#5ff0ff', 0], [2, '#ffe45c', .3], [1, '#ff5cae', .6], [3, '#8dff6a', .9], [0, '#ffe45c', 1.2], [2, '#ff5cae', 1.5], [3, '#5ff0ff', 1.8], [1, '#b98bff', 2.1]];
/** Confetti: x %, colour, seconds, delay, tilt. */
const CONFETTI: [number, string, number, number, number][] = [
  [4, '#ffe45c', 4.6, 0, 20], [11, '#ff5cae', 5.4, 1.7, 70], [18, '#37e6ff', 4.2, 3.1, 130], [26, '#8dff6a', 5.1, .8, 40], [34, '#fff', 4.8, 2.4, 95], [43, '#ffb03a', 5.7, 3.6, 10], [52, '#b98bff', 4.4, 1.2, 60], [60, '#ffe45c', 5.3, 2.9, 150], [68, '#ff5cae', 4.7, .4, 35], [76, '#37e6ff', 5.6, 2, 110], [84, '#fff', 4.3, 3.4, 80], [90, '#ffb03a', 5.2, 1.4, 25], [96, '#8dff6a', 4.9, 2.6, 140],
];
const SPARKS: [number, number, number, string, number][] = [[9, 16, 10, '#fff', 0], [24, 7, 8, '#ffe45c', .6], [80, 13, 11, '#fff', 1.2], [92, 40, 8, '#5ff0ff', 1.8], [6, 52, 9, '#ff9bd6', .9], [70, 5, 7, '#ff9bd6', 2.2], [38, 14, 6, '#5ff0ff', 1.5], [88, 68, 9, '#ffe45c', .3], [14, 78, 8, '#fff', 2]];
/** Fireworks: x %, y %, colour, delay. */
const BURSTS: [number, number, string, number][] = [[15, 26, '#ffe45c', 0], [86, 22, '#37e6ff', .9], [28, 9, '#ff5cae', 1.7], [72, 40, '#8dff6a', 2.4]];

function Art() {
  return (
    <div aria-hidden className="relative h-[264px] overflow-hidden [mask-image:linear-gradient(180deg,#000_82%,transparent)]">
      <span className="stp-rays" />
      {([['8%', '#37e6ff', '-26deg', '-2deg', 0], ['50%', '#ffe45c', '14deg', '-14deg', -2], ['92%', '#ff5cd0', '26deg', '2deg', -4]] as const).map(([left, c, a, b, d]) => (
        <span key={left} className="stp-beam" style={{ left, background: `linear-gradient(180deg, ${c}, ${c}00 84%)`, animationDelay: `${d}s`, ['--a' as string]: a, ['--b' as string]: b }} />))}
      {BURSTS.map(([x, y, c, d]) => <span key={x} className="stp-burst" style={{ left: `${x}%`, top: `${y}%`, background: `repeating-conic-gradient(${c} 0 6deg, transparent 6deg 30deg)`, animationDelay: `${d}s` }} />)}
      <span className="stp-road">{NOTES.map(([lane, c, at]) => <i key={`${lane}-${at}`} className="stp-note" style={{ left: lane * 66 + 9, background: `radial-gradient(circle at 36% 30%, #fff, ${c} 42%, ${c} 70%, #2a0850)`, boxShadow: `0 0 20px 4px ${c}`, animationDelay: `${at - 2.4}s` }} />)}</span>
      <span className="absolute left-1/2 top-[132px] h-0 w-0">
        {FAN.map(([id, x, y, tilt, size, glow], i) => (
          <span key={id} className="stp-float absolute" style={{ animationDelay: `${-i * .9}s` }}>
            <span className="stp-cover" style={{ left: x, top: y, width: size, height: size, transform: `rotate(${tilt}deg)`, ['--g' as string]: glow }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- small fixed covers */}
              <img src={`/puzzle-stage/${id}-s.webp`} alt="" decoding="async" />
            </span>
          </span>))}
        <span className="absolute" style={{ left: -50, top: -20, width: 100, height: 100 }}>
          <span className="stp-ring" /><span className="stp-ring [animation-delay:-1.2s]" /><span className="stp-halo" />
          {/* eslint-disable-next-line @next/next/no-img-element -- the game's icon */}
          <img src="/puzzle-stage/mark.webp" alt="" className="stp-beat relative h-full w-full drop-shadow-[0_8px_18px_rgba(20,0,60,.75)]" />
        </span>
      </span>
      {CONFETTI.map(([x, c, dur, at, tilt]) => <i key={x} className="stp-conf" style={{ left: `${x}%`, background: c, animationDuration: `${dur}s`, animationDelay: `${-at}s`, ['--r' as string]: `${tilt}deg` }} />)}
      {SPARKS.map(([x, y, s, c, d]) => <i key={`${x}-${y}`} className="stp-spark" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: c, animationDelay: `${-d}s` }} />)}
    </div>
  );
}

const CSS = `
.stp-glow{position:absolute;inset:-34px;border-radius:70px;background:conic-gradient(#ff3fa4,#ffb03a,#ffe45c,#8dff6a,#37e6ff,#8b6bff,#ff3fa4);filter:blur(38px);opacity:.55;animation:stp-breathe 3s ease-in-out infinite alternate}
@keyframes stp-breathe{from{opacity:.38}to{opacity:.68}}
.stp-edge{position:absolute;left:50%;top:50%;width:900px;height:900px;margin:-450px 0 0 -450px;background:conic-gradient(#ff3fa4,#ffb03a,#ffe45c,#8dff6a,#37e6ff,#8b6bff,#ff3fa4);animation:stp-spin 5s linear infinite}
@keyframes stp-spin{to{transform:rotate(360deg)}}
.stp-rays{position:absolute;left:50%;top:132px;width:900px;height:900px;margin:-450px 0 0 -450px;opacity:.85;mix-blend-mode:screen;background:repeating-conic-gradient(#ff3fa4 0 5deg,transparent 5deg 15deg,#ffcf3f 15deg 20deg,transparent 20deg 30deg,#37e6ff 30deg 35deg,transparent 35deg 45deg,#a06bff 45deg 50deg,transparent 50deg 60deg);-webkit-mask-image:radial-gradient(closest-side,#000 6%,rgba(0,0,0,.55) 30%,transparent 66%);mask-image:radial-gradient(closest-side,#000 6%,rgba(0,0,0,.55) 30%,transparent 66%);animation:stp-spin 40s linear infinite}
.stp-beam{position:absolute;top:-8%;width:80px;margin-left:-40px;height:130%;transform-origin:50% 0;mix-blend-mode:screen;clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);opacity:.8;animation:stp-sway 5s ease-in-out infinite alternate}
@keyframes stp-sway{from{transform:rotate(var(--a))}to{transform:rotate(var(--b))}}
.stp-burst{position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;-webkit-mask-image:radial-gradient(closest-side,transparent 46%,#000 50%,#000 88%,transparent);mask-image:radial-gradient(closest-side,transparent 46%,#000 50%,#000 88%,transparent);opacity:0;animation:stp-burst 3.2s ease-out infinite backwards}
@keyframes stp-burst{0%{transform:scale(.08);opacity:0}8%{opacity:1}38%{transform:scale(1);opacity:.75}56%,100%{transform:scale(1.16);opacity:0}}
.stp-road{position:absolute;left:50%;bottom:-14px;width:270px;height:300px;margin-left:-135px;transform-origin:50% 100%;transform:perspective(280px) rotateX(64deg);background:linear-gradient(180deg,rgba(20,4,58,0),rgba(20,4,58,.85) 42%,rgba(12,2,40,.95));border:solid;border-width:0 4px;border-image:linear-gradient(180deg,transparent,#37e6ff 45%,#ff5cd0) 1;overflow:hidden}
.stp-road:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 64px,rgba(255,255,255,.4) 64px 66px)}
.stp-note{position:absolute;top:0;width:48px;height:48px;border-radius:50%;opacity:0;animation:stp-run 2.4s linear infinite}
@keyframes stp-run{0%{transform:translateY(20px);opacity:0}18%{opacity:1}86%{transform:translateY(236px);opacity:1}94%,100%{transform:translateY(254px) scale(1.5);opacity:0}}
.stp-cover{position:absolute;display:block;border-radius:10%;overflow:hidden;box-shadow:0 12px 30px rgba(10,0,40,.6),0 0 0 2px rgba(255,255,255,.9),0 0 30px var(--g)}
.stp-cover img{width:100%;height:100%;object-fit:cover;display:block}
.stp-float{animation:stp-float 4s ease-in-out infinite alternate}
@keyframes stp-float{from{transform:translateY(-3px)}to{transform:translateY(5px)}}
.stp-halo{position:absolute;inset:-12%;border-radius:50%;background:conic-gradient(#ff3fa4,#ffb03a,#ffe45c,#8dff6a,#37e6ff,#8b6bff,#ff3fa4);-webkit-mask-image:radial-gradient(closest-side,transparent 84%,#000 86%);mask-image:radial-gradient(closest-side,transparent 84%,#000 86%);animation:stp-spin 5s linear infinite}
.stp-ring{position:absolute;inset:-12%;border-radius:50%;border:3px solid #fff;opacity:0;animation:stp-ring 2.4s ease-out infinite}
@keyframes stp-ring{0%{transform:scale(.9);opacity:.9}70%,100%{transform:scale(2.1);opacity:0}}
.stp-beat{animation:stp-beat .6s ease-out infinite}
@keyframes stp-beat{0%{transform:scale(1.08)}60%,100%{transform:scale(1)}}
.stp-conf{position:absolute;top:-6%;width:6px;height:11px;border-radius:1.5px;animation:stp-fall 5s linear infinite}
@keyframes stp-fall{0%{transform:translateY(0) rotate(var(--r)) rotateX(0);opacity:1}80%{opacity:1}100%{transform:translateY(290px) rotate(calc(var(--r) + 220deg)) rotateX(900deg);opacity:0}}
.stp-spark{position:absolute;clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%);animation:stp-tw 2.4s ease-in-out infinite}
@keyframes stp-tw{0%,100%{transform:scale(.2);opacity:0}50%{transform:scale(2.2);opacity:1}}
.stp-title{background:linear-gradient(100deg,#fff 0%,#fff3a8 16%,#ffb8e2 34%,#fff 50%,#a9f4ff 66%,#e3c8ff 82%,#fff 100%) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 rgba(60,0,110,.8)) drop-shadow(0 0 16px rgba(255,92,208,.85));animation:stp-sheen 4s linear infinite}
@keyframes stp-sheen{to{background-position:-200% 0}}
.stp-cta{background:linear-gradient(100deg,#ffe45c,#ffb03a 34%,#ff6fb1 72%,#b98bff)}
.stp-cta:after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.75) 50%,transparent 60%);transform:translateX(-100%);animation:stp-shine 2.6s ease-in-out infinite}
@keyframes stp-shine{0%,40%{transform:translateX(-100%)}80%,100%{transform:translateX(100%)}}
@media (prefers-reduced-motion:reduce){.stp *,.stp *:after{animation:none!important}.stp-note,.stp-spark{opacity:1}.stp-cta:after{display:none}}`;
