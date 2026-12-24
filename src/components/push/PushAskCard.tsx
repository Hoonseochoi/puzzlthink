"use client";

// The ask card itself: one line on what the member gets, 「알림 받기」 and 「나중에」 the same size and weight, no reward.
// Only a tap on 알림 받기 opens the browser's own dialog. On an iPhone in Safari, where notifications work only from the
// home screen, it shows how to get there instead. The two ad kinds (new games, the next episode) carry the words of the
// consent on the card, and the button says that it agrees (정보통신망법 제50조). On a result the card stays below the result's
// own buttons and never within 150px of an ad; on a full-screen result it is drawn into that screen's PushSlot.
// Who, when and how often: PushAsk and src/lib/push/askRules.ts.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { Bell, BellOff, BellRing, Share, SquarePlus } from 'lucide-react';
import { modalOpen, spotStyle, useAdClearSpot } from '@/components/useAdClearSpot';
import { Link } from '@/i18n/routing';
import { afterAsk, ASK_PLACES, type AskAnswer, type AskPlace, isAd } from '@/lib/push/askRules';
import { markVisit, readAsk, writeAsk } from '@/lib/push/askState';
import { countPush, enablePush, type PushMe, setPush } from '@/lib/push/device';
import { AD_CONSENT, AD_WHAT, adWording, adWords, hours, kstDate } from './pushText';

const COPY = {
  ko: {
    ask: {
      'map-taken': ['이 맵을 뺏기면 알려 드릴까요?', '다른 사람이 내 맵을 가져가면 알림을 보내 드려요.'],
      'my-maps': ['내 맵을 뺏기면 알려 드릴까요?', '다른 사람이 내 맵을 가져가면 알림을 보내 드려요.'],
      'cube-done': ['내일 큐브가 열리면 알려 드릴까요?', '하루에 한 번만 보내고, 그날 이미 풀었으면 보내지 않아요.'],
      'maps-done': ['내일 새 맵이 열리면 알려 드릴까요?', '하루에 한 번만 보내고, 그날 이미 풀었으면 보내지 않아요.'],
      'region-try': ['지역대전 마감을 알려 드릴까요?', '끝나는 날 저녁과 결과가 나왔을 때, 한 시즌에 두 번이에요.'],
      'new-done': ['새 게임이 나오면 알려 드릴까요?', '{game}처럼 새로 나온 게임이 있을 때만, 한 달에 두 번까지예요.'],
      'episode-done': ['다음 편이 나오면 알려 드릴까요?', '퍼즐 크라임 다음 편이 모두에게 열리면 한 번 알려 드려요.'],
    } satisfies Record<AskPlace, [string, string]>,
    mapMoved: '방금 차지한 맵을 뺏기면 알려 드릴까요?', newBody: '새로 나온 게임이 있을 때만, 한 달에 두 번까지예요.',
    yes: '알림 받기', agree: '동의하고 받기', agreed: (what: string, day: string) => `PUZZLTHINK: ${day}에 광고성 정보(${what}) 수신동의가 처리됐어요. 언제든 알림 설정에서 끌 수 있어요.`, later: '나중에', wait: '켜는 중이에요…', ok: '확인', settings: '알림 설정',
    onTitle: '알림을 켰어요', onBody: '언제든 알림 설정에서 끌 수 있어요.',
    noTitle: '알림이 막혀 있어요', noBody: '다시 묻지 않을게요. 받고 싶어지면 알림 설정에서 켜는 방법을 볼 수 있어요.',
    failTitle: '지금은 켜지 못했어요', failBody: '잠시 뒤에 알림 설정에서 다시 켜 주세요.',
    howBody: '아이폰과 아이패드에서는 홈 화면에 추가한 PUZZLTHINK에서 알림을 받을 수 있어요.',
    how1: ['Safari의', '공유 버튼을 눌러요'], how2: ['', '홈 화면에 추가를 골라요'], how3: '홈 화면에서 열고, 기록실의 알림 설정에서 켜요',
  },
  en: {
    ask: {
      'map-taken': ['Want to know if someone takes this map?', 'We’ll send a notification when someone takes your map.'],
      'my-maps': ['Want to know when a map of yours is taken?', 'We’ll send a notification when someone takes your map.'],
      'cube-done': ['Want a note when tomorrow’s cube opens?', 'Once a day at most, and never if you already played that day.'],
      'maps-done': ['Want a note when tomorrow’s maps open?', 'Once a day at most, and never if you already played that day.'],
      'region-try': ['Want a note before the region war ends?', 'On its last evening and when the result is in: twice a season.'],
      'new-done': ['Want to know when a new game comes out?', 'Only when there is a new game like {game}, twice a month at most.'],
      'episode-done': ['Want to know when the next episode is out?', 'One notification, when the next Puzzle Crime episode opens to everyone.'],
    } satisfies Record<AskPlace, [string, string]>,
    mapMoved: 'Want to know if someone takes the map you just won?', newBody: 'Only when there is a new game, twice a month at most.',
    yes: 'Notify me', agree: 'Agree & notify me', agreed: (what: string, day: string) => `PUZZLTHINK: your consent to advertising messages (${what}) was processed on ${day}. You can turn it off any time in notification settings.`, later: 'Later', wait: 'Turning on…', ok: 'OK', settings: 'Notification settings',
    onTitle: 'Notifications are on', onBody: 'You can turn them off any time in notification settings.',
    noTitle: 'Notifications are blocked', noBody: 'We won’t ask again. If you change your mind, notification settings shows how to turn them on.',
    failTitle: 'That didn’t work just now', failBody: 'Please try again in notification settings in a moment.',
    howBody: 'On iPhone and iPad, notifications work in the PUZZLTHINK you add to your home screen.',
    how1: ['Tap the', 'Share button in Safari'], how2: ['', 'Choose Add to Home Screen'], how3: 'Open it from there and turn it on in Records → Notification settings',
  },
} as const;

/** The button right under a result's ad: 다시 하기 and its row (ResultAd: nothing ever stands between the two). */
const RESULT_BUTTONS = '.result-ad + *';

type Step = 'ask' | 'busy' | 'on' | 'no' | 'fail';

export default function PushAskCard({ uid, locale, place, me, howto, game, moved, slot, onSeen, onClose }: {
  uid: string; locale: 'ko' | 'en'; place: AskPlace; me: PushMe; howto: boolean;
  /** the game just finished (new-done) */
  game: string | null;
  /** the player has left the result it is about */
  moved: boolean;
  /** draw it in here instead of over the page */
  slot: HTMLElement | null;
  onSeen: () => void; onClose: () => void;
}) {
  const c = COPY[locale];
  const kind = ASK_PLACES[place];
  const ad = isAd(kind) ? kind : null;
  const tc = useTranslations('Common');
  const name = game && tc.has(game) ? tc(game) : '';
  const title = place === 'map-taken' && moved ? c.mapMoved : c.ask[place][0];
  const body = place === 'new-done' && !name ? c.newBody : c.ask[place][1].replace('{game}', name);
  const [step, setStep] = useState<Step>('ask');
  const ref = useRef<HTMLDivElement>(null);
  const told = useRef(false);
  const spot = useAdClearSpot(!slot, ref, true, moved ? '' : RESULT_BUTTONS, true);
  const inView = useInView(!!slot, ref);
  const seen = slot ? inView : !!spot.at;

  const note = (answer: AskAnswer) => { writeAsk(afterAsk(readAsk(), place, answer, me, Date.now())); countPush(answer, place, kind); };
  useEffect(() => {
    if (!seen || told.current) return;
    told.current = true;
    markVisit(); note('shown'); onSeen();
  }); // once, the moment it is really on screen
  useEffect(() => {
    if (step !== 'on' || ad) return; // the notice of a consent stays until it is closed
    const id = window.setTimeout(onClose, 9000);
    return () => window.clearTimeout(id);
  }, [step, ad, onClose]);

  const yes = async () => {
    setStep('busy');
    const r = await enablePush(uid, me.key, locale); // the browser's dialog, straight from this tap
    if (r === 'ok' && await setPush(uid, kind, true, place, locale, ad ? adWording(ad, [ad], locale) : undefined)) { note('yes'); setStep('on'); return; }
    if (r === 'dismissed') { note('dismissed'); onClose(); return; }
    note(r === 'refused' ? 'refused' : 'failed');
    setStep(r === 'refused' ? 'no' : 'fail');
  };
  const later = () => { note('later'); onClose(); };

  const button = 'flex min-h-[46px] w-full items-center justify-center rounded-[14px] px-3 text-[14.5px] font-black transition active:scale-[.98] disabled:opacity-60';
  const asking = step === 'ask' || step === 'busy';
  const Icon = step === 'on' ? BellRing : step === 'no' || step === 'fail' ? BellOff : Bell;
  const head = step === 'on' ? c.onTitle : step === 'no' ? c.noTitle : step === 'fail' ? c.failTitle : title;
  const text = step === 'on' ? (ad ? c.agreed(AD_WHAT[locale][ad], kstDate(null, locale)) : c.onBody) : step === 'no' ? c.noBody : step === 'fail' ? c.failBody : howto ? c.howBody : body;
  const where = slot ? 'relative mt-4 mb-10 w-full' : `fixed inset-x-3 z-[60] mx-auto max-w-md transition-opacity duration-200 ${seen ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`;
  const card = (
    <div ref={ref} role="dialog" aria-label={head} aria-hidden={!slot && !seen} data-push-ask={place} style={slot ? undefined : spotStyle(spot)}
      className={`rounded-[22px] bg-[#17201e] p-4 text-left text-white shadow-[0_18px_50px_rgba(0,0,0,.45)] ring-1 ring-white/20 ${where}`}>
      <div className="flex items-start gap-3" aria-live="polite">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#17201e]"><Icon size={21} strokeWidth={2.4} /></span>
        <div className="min-w-0 flex-1">
          <p className="break-keep text-[15.5px] font-black leading-[1.35] tracking-[-0.02em]">{head}</p>
          <p className="mt-1 break-keep text-[13px] leading-[1.55] text-white/80">{text}</p>
          {asking && !howto && !ad && <p className="mt-1 break-keep text-[12px] leading-[1.5] text-white/60">{hours(me, locale)}</p>}
        </div>
      </div>
      {asking && ad && (
        <div data-push-consent={ad} className="mt-3 rounded-[14px] bg-white/[0.08] px-3.5 py-2.5">
          <p className="text-[12.5px] font-black text-white/90">{AD_CONSENT[locale]}</p>
          <p className="mt-0.5 break-keep text-[12px] leading-[1.6] text-white/75">{adWords([ad], locale)}</p>
        </div>
      )}
      {asking && howto && (
        <ol className="mt-3 space-y-1.5 rounded-[14px] bg-white/[0.08] px-3.5 py-3 text-[13px] font-bold leading-[1.5]">
          <li className="flex flex-wrap items-center gap-1.5"><b className="text-white/55">1</b>{c.how1[0]}<Share size={15} className="text-[#7fb4ff]" />{c.how1[1]}</li>
          <li className="flex flex-wrap items-center gap-1.5"><b className="text-white/55">2</b><SquarePlus size={15} className="text-[#7fb4ff]" />{c.how2[1]}</li>
          <li className="flex gap-1.5"><b className="text-white/55">3</b><span className="break-keep">{c.how3}</span></li>
        </ol>
      )}
      {asking && !howto ? (
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <button type="button" onClick={later} disabled={step === 'busy'} className={`${button} bg-white/15 text-white ring-1 ring-inset ring-white/30 hover:bg-white/20`}>{c.later}</button>
          <button type="button" onClick={yes} disabled={step === 'busy'} className={`${button} bg-white text-[#17201e] hover:bg-white/90`}>{step === 'busy' ? c.wait : ad ? c.agree : c.yes}</button>
        </div>
      ) : (
        <div className={`mt-3.5 grid gap-2 ${asking ? '' : 'grid-cols-2'}`}>
          {!asking && <Link href="/notifications" onClick={onClose} className={`${button} bg-white/15 text-white ring-1 ring-inset ring-white/30 hover:bg-white/20`}>{c.settings}</Link>}
          <button type="button" onClick={() => { if (asking) note('howto'); onClose(); }} className={`${button} bg-white text-[#17201e] hover:bg-white/90`}>{c.ok}</button>
        </div>
      )}
    </div>
  );
  return slot ? createPortal(card, slot) : card;
}

/** In a slot: seen once most of the card is on screen with no dialog over it. */
function useInView(on: boolean, ref: React.RefObject<HTMLElement | null>): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!on || seen) return;
    const id = window.setInterval(() => {
      const r = ref.current?.getBoundingClientRect();
      if (r && r.height > 0 && !modalOpen() && Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) >= r.height * 0.6) setSeen(true);
    }, 400);
    return () => window.clearInterval(id);
  }, [on, seen, ref]);
  return seen;
}
