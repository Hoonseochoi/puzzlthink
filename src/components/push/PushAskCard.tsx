"use client";

// The ask card itself: one line on what the member gets, 「알림 받기」 and 「나중에」 the same size and weight, no reward.
// Only a tap on 알림 받기 opens the browser's own dialog. On an iPhone in Safari, where notifications work only from the
// home screen, it shows how to get there instead. Who, when and how often: PushAsk and src/lib/push/askRules.ts.
import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, BellRing, Share, SquarePlus } from 'lucide-react';
import { spotStyle, useAdClearSpot } from '@/components/useAdClearSpot';
import { Link } from '@/i18n/routing';
import { afterAsk, ASK_PLACES, type AskAnswer, type AskPlace } from '@/lib/push/askRules';
import { markVisit, readAsk, writeAsk } from '@/lib/push/askState';
import { countPush, enablePush, type PushMe, setPush } from '@/lib/push/device';
import { hours } from './pushText';

const COPY = {
  ko: {
    ask: {
      'map-taken': ['방금 차지한 맵을 뺏기면 알려 드릴까요?', '다른 사람이 내 맵을 가져가면 알림을 보내 드려요.'],
      'my-maps': ['내 맵을 뺏기면 알려 드릴까요?', '다른 사람이 내 맵을 가져가면 알림을 보내 드려요.'],
      'cube-done': ['내일 큐브가 열리면 알려 드릴까요?', '하루에 한 번만 보내고, 그날 이미 풀었으면 보내지 않아요.'],
      'maps-done': ['내일 새 맵이 열리면 알려 드릴까요?', '하루에 한 번만 보내고, 그날 이미 풀었으면 보내지 않아요.'],
      'region-try': ['지역대전 마감을 알려 드릴까요?', '끝나는 날 저녁과 결과가 나왔을 때, 한 시즌에 두 번이에요.'],
    } satisfies Record<AskPlace, [string, string]>,
    yes: '알림 받기', later: '나중에', wait: '켜는 중이에요…', ok: '확인', settings: '알림 설정',
    onTitle: '알림을 켰어요', onBody: '언제든 알림 설정에서 끌 수 있어요.',
    noTitle: '알림이 막혀 있어요', noBody: '다시 묻지 않을게요. 받고 싶어지면 알림 설정에서 켜는 방법을 볼 수 있어요.',
    failTitle: '지금은 켜지 못했어요', failBody: '잠시 뒤에 알림 설정에서 다시 켜 주세요.',
    howBody: '아이폰과 아이패드에서는 홈 화면에 추가한 PUZZLTHINK에서 알림을 받을 수 있어요.',
    how1: ['Safari의', '공유 버튼을 눌러요'], how2: ['', '홈 화면에 추가를 골라요'], how3: '홈 화면에서 열고, 기록실의 알림 설정에서 켜요',
  },
  en: {
    ask: {
      'map-taken': ['Want to know if someone takes the map you just won?', 'We’ll send a notification when someone takes your map.'],
      'my-maps': ['Want to know when a map of yours is taken?', 'We’ll send a notification when someone takes your map.'],
      'cube-done': ['Want a note when tomorrow’s cube opens?', 'Once a day at most, and never if you already played that day.'],
      'maps-done': ['Want a note when tomorrow’s maps open?', 'Once a day at most, and never if you already played that day.'],
      'region-try': ['Want a note before the region war ends?', 'On its last evening and when the result is in: twice a season.'],
    } satisfies Record<AskPlace, [string, string]>,
    yes: 'Notify me', later: 'Later', wait: 'Turning on…', ok: 'OK', settings: 'Notification settings',
    onTitle: 'Notifications are on', onBody: 'You can turn them off any time in notification settings.',
    noTitle: 'Notifications are blocked', noBody: 'We won’t ask again. If you change your mind, notification settings shows how to turn them on.',
    failTitle: 'That didn’t work just now', failBody: 'Please try again in notification settings in a moment.',
    howBody: 'On iPhone and iPad, notifications work in the PUZZLTHINK you add to your home screen.',
    how1: ['Tap the', 'Share button in Safari'], how2: ['', 'Choose Add to Home Screen'], how3: 'Open it from there and turn it on in Records → Notification settings',
  },
} as const;

type Step = 'ask' | 'busy' | 'on' | 'no' | 'fail';

export default function PushAskCard({ uid, locale, place, me, howto, onSeen, onClose }: {
  uid: string; locale: 'ko' | 'en'; place: AskPlace; me: PushMe; howto: boolean; onSeen: () => void; onClose: () => void;
}) {
  const c = COPY[locale];
  const kind = ASK_PLACES[place];
  const [title, body] = c.ask[place];
  const [step, setStep] = useState<Step>('ask');
  const ref = useRef<HTMLDivElement>(null);
  const told = useRef(false);
  const spot = useAdClearSpot(true, ref, true);
  const seen = !!spot.at;

  const note = (answer: AskAnswer) => { writeAsk(afterAsk(readAsk(), place, answer, me, Date.now())); countPush(answer, place, kind); };
  useEffect(() => {
    if (!seen || told.current) return;
    told.current = true;
    markVisit(); note('shown'); onSeen();
  }); // once, the moment it is really on screen
  useEffect(() => {
    if (step !== 'on') return;
    const id = window.setTimeout(onClose, 9000);
    return () => window.clearTimeout(id);
  }, [step, onClose]);

  const yes = async () => {
    setStep('busy');
    const r = await enablePush(uid, me.key, locale); // the browser's dialog, straight from this tap
    if (r === 'ok' && await setPush(uid, kind, true, place, locale)) { note('yes'); setStep('on'); return; }
    if (r === 'dismissed') { note('dismissed'); onClose(); return; }
    note(r === 'refused' ? 'refused' : 'failed');
    setStep(r === 'refused' ? 'no' : 'fail');
  };
  const later = () => { note('later'); onClose(); };

  const button = 'flex min-h-[46px] w-full items-center justify-center rounded-[14px] px-3 text-[14.5px] font-black transition active:scale-[.98] disabled:opacity-60';
  const asking = step === 'ask' || step === 'busy';
  const Icon = step === 'on' ? BellRing : step === 'no' || step === 'fail' ? BellOff : Bell;
  const head = step === 'on' ? c.onTitle : step === 'no' ? c.noTitle : step === 'fail' ? c.failTitle : title;
  const text = step === 'on' ? c.onBody : step === 'no' ? c.noBody : step === 'fail' ? c.failBody : howto ? c.howBody : body;
  return (
    <div ref={ref} role="dialog" aria-label={head} aria-hidden={!seen} data-push-ask={place} style={spotStyle(spot)}
      className={`fixed inset-x-3 z-[60] mx-auto max-w-md rounded-[22px] bg-[#17201e] p-4 text-white shadow-[0_18px_50px_rgba(0,0,0,.45)] ring-1 ring-white/20 transition-opacity duration-200 ${seen ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`}>
      <div className="flex items-start gap-3" aria-live="polite">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#17201e]"><Icon size={21} strokeWidth={2.4} /></span>
        <div className="min-w-0 flex-1">
          <p className="break-keep text-[15.5px] font-black leading-[1.35] tracking-[-0.02em]">{head}</p>
          <p className="mt-1 break-keep text-[13px] leading-[1.55] text-white/80">{text}</p>
          {asking && !howto && <p className="mt-1 break-keep text-[12px] leading-[1.5] text-white/60">{hours(me, locale)}</p>}
        </div>
      </div>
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
          <button type="button" onClick={yes} disabled={step === 'busy'} className={`${button} bg-white text-[#17201e] hover:bg-white/90`}>{step === 'busy' ? c.wait : c.yes}</button>
        </div>
      ) : (
        <div className={`mt-3.5 grid gap-2 ${asking ? '' : 'grid-cols-2'}`}>
          {!asking && <Link href="/notifications" onClick={onClose} className={`${button} bg-white/15 text-white ring-1 ring-inset ring-white/30 hover:bg-white/20`}>{c.settings}</Link>}
          <button type="button" onClick={() => { if (asking) note('howto'); onClose(); }} className={`${button} bg-white text-[#17201e] hover:bg-white/90`}>{c.ok}</button>
        </div>
      )}
    </div>
  );
}
