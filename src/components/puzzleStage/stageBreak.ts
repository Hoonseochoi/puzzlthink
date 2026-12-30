'use client';
// 한 곡이 끝난 뒤의 전면 광고 (오너 12/28). 구글의 H5 게임 광고(Ad Placement API)로만 띄워요: 우리 광고 칸을 키워서 화면을 덮는 것은 규정 위반이에요.
//   https://developers.google.com/ad-placement/apis/adbreak · /docs/ad-rate · /docs/signup
//
// 켜기 전에: 애드센스에서 H5 게임 광고를 신청해 승인을 받아야 해요 (승인이 꼭 되는 것은 아니에요). 승인 뒤 STAGE_BREAK 를 true 로 바꾸고 배포해요.
// 시험: 스크립트 태그에 data-adbreak-test="on" 을 붙인 따로 만든 페이지에서만. 우리 광고 번호로 시험하지 않아요.
//
//  · 스크립트는 사이트 머리에서 이미 한 번 불러요 (src/lib/playApp.ts). 여기서 또 부르지 않아요.
//  · 광고가 준비된 판에만 「결과 보기」 화면을 거쳐요. 구글은 사람이 누른 순간에 부르라고 하고, 두드리던 손가락이 광고를 누르는 일도 막아요.
//  · 준비가 안 됐거나, 막혔거나, 앱 안이면 곧장 결과예요. 연습, 일시정지, 그만두기에는 부르지 않아요.
import { ADSENSE_CLIENT } from '@/lib/adsense';
import { isPlayApp } from '@/lib/playApp';
import { perkTier } from '@/lib/perks';
import { hush, unlock } from './stageAudio';

/** 스위치. 꺼져 있으면 구글에 아무것도 보내지 않고 화면도 그대로예요. */
export const STAGE_BREAK: boolean = false;
/** 광고와 광고 사이의 가장 짧은 시간 (ms). 구글의 기본값도 120초예요 (가장 짧게는 30초). 뜸하게 하려면 여기만 늘려요. */
const EVERY = 120_000;
/** 부른 뒤 이만큼 기다려도 광고가 시작되지 않으면 결과로 가요 (ms). */
const WAIT = 2_000;

let asked = false, ready = false, last = -Infinity;
const push = (o: Record<string, unknown>) => { (window.adsbygoogle = window.adsbygoogle || []).push(o); };

/** 첫 화면에서 한 번: 광고를 미리 받아 둬요. 준비되면 ready. */
export function prepareBreak() {
  if (!STAGE_BREAK || perkTier() || asked || !ADSENSE_CLIENT || isPlayApp()) return;
  asked = true;
  try { push({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { ready = true; } }); } catch { /* 광고 차단기 */ }
}
export const breakReady = () => STAGE_BREAK && !perkTier() && ready && performance.now() - last > EVERY;

/** 「결과 보기」를 누른 순간에 불러요. 광고가 나오든 안 나오든 done 은 꼭 한 번 불려요. */
export function showBreak(done: () => void) {
  let over = false, began = false;
  const finish = () => { if (over) return; over = true; window.clearTimeout(timer); done(); };
  const timer = window.setTimeout(() => { if (!began) finish(); }, WAIT);
  try {
    push({
      type: 'next', name: 'song_end',
      beforeAd: () => { began = true; last = performance.now(); hush(); },
      afterAd: () => { void unlock(); finish(); },
      adBreakDone: finish,
    });
  } catch { finish(); }
}
