"use client";

// 알림 설정 (/notifications): the four switches, always there whatever the ask cards do. New-game news is advertising
// (정보통신망법 제50조): its own box with the required words, off until it is turned on here, and every answer to it is
// confirmed with who, what and the date. Signed out, a device that gets notifications can still turn them off: the key is
// the id of the message it came from (?m=) or this device's own push address (push_peek, push_stop).
import { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Box, Flag, Loader2, Megaphone, Share, ShieldAlert, SquarePlus } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import { isPlayApp } from '@/lib/playApp';
import type { PushKind } from '@/lib/push/askRules';
import { currentSub, enablePush, pushButtons, pushDenied, type PushMe, pushMe, pushOffered, pushSupport, setPush } from '@/lib/push/device';
import { getSupabase } from '@/lib/supabase';
import { hours } from './pushText';

const COPY = {
  ko: {
    steal: ['내 맵을 뺏겼을 때', '다른 사람이 내 맵을 가져가면 알려 드려요. 여러 개면 하나로 모아 보내요.'],
    daily: ['오늘의 큐브와 새 맵', '최근에 한 오늘의 게임이 열리면 하루 한 번 알려 드려요. 이미 풀었으면 보내지 않아요.'],
    region: ['지역대전 마감과 결과', '끝나는 날 저녁과 결과가 나왔을 때 알려 드려요.'],
    news: ['새 게임 소식', '새 게임이 나왔을 때 보내 드려요. 한 달에 두 번까지예요.'],
    consent: '[선택] 광고성 정보 수신동의',
    wording: '보내는 사람: PUZZLTHINK. 내용: 새 게임 소식 등 광고성 정보. 방법: 알림을 켠 기기로 보내는 웹·앱 푸시. 동의하지 않아도 게임과 다른 알림은 그대로 쓸 수 있어요. 언제든 이 스위치나 알림에 있는 ‘광고성 정보 수신거부’ 버튼으로 무료로 그만 받을 수 있어요.',
    noButtons: '이 브라우저는 알림에 수신거부 버튼을 넣을 수 없어서, 새 게임 소식은 이 기기로 보내지 않아요.',
    allOff: '모두 끄기', on: '켜짐', off: '꺼짐',
    soon: '알림 기능을 준비하고 있어요. 조금만 기다려 주세요.', failed: '바꾸지 못했어요. 잠시 뒤에 다시 해 주세요.', load: '불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.',
    signIn: '로그인하면 알림을 켤 수 있어요.', signedOut: '로그인하지 않아도 이 기기로 오는 알림을 여기서 끌 수 있어요. 다시 켜려면 로그인해 주세요.',
    notHere: '이 기기로는 아직 알림이 오지 않아요.', addHere: '이 기기에서도 받기',
    denied: '브라우저에서 PUZZLTHINK 알림이 막혀 있어요', none: '이 브라우저에서는 알림을 받을 수 없어요. 크롬, 엣지, 파이어폭스나 사파리에서 열어 주세요.',
    how: {
      android: '주소창 왼쪽의 아이콘을 누르고, 권한에서 알림을 허용으로 바꾼 다음 새로고침해 주세요.',
      desktop: '주소창 왼쪽의 아이콘을 누르고, 알림을 허용으로 바꾼 다음 새로고침해 주세요.',
      ios: '아이폰의 설정 앱에서 알림 → PUZZLTHINK → 알림 허용을 켜 주세요.',
      app: '휴대폰의 설정 앱에서 애플리케이션 → PUZZLTHINK(없으면 Chrome) → 알림을 켜 주세요.',
    },
    iosTitle: '홈 화면에 추가하면 알림을 받을 수 있어요', ios: ['Safari의', '공유 버튼을 눌러요', '홈 화면에 추가를 골라요', '홈 화면에서 PUZZLTHINK를 열고 로그인한 다음, 이 화면에서 켜요'],
    dismissed: '브라우저 창에서 ‘허용’을 눌러야 알림을 켤 수 있어요.',
    result: '처리 결과 안내', sender: '보낸 곳', date: '처리한 날', what: '처리 내용', agreed: '광고성 정보 수신동의', withdrawn: '광고성 정보 수신동의 철회(수신거부)', ok: '확인',
  },
  en: {
    steal: ['When a map of mine is taken', 'We tell you when someone takes your map. Several at once come as one message.'],
    daily: ['Today’s cube and new maps', 'Once a day when the daily game you last played opens. Never if you already played it.'],
    region: ['Region war: last day and result', 'On its last evening, and when the result is in.'],
    news: ['New-game news', 'When a new game comes out. Twice a month at most.'],
    consent: '[Optional] Consent to advertising messages',
    wording: 'Sender: PUZZLTHINK. Content: advertising messages such as new-game news. How: web and app push to the devices you turned notifications on for. The games and the other notifications work the same without it. You can stop at any time, free of charge, with this switch or the “Stop advertising messages” button on the notification.',
    noButtons: 'This browser cannot put an opt-out button on a notification, so new-game news is not sent to this device.',
    allOff: 'Turn all off', on: 'On', off: 'Off',
    soon: 'Notifications are on their way. Please check back soon.', failed: 'That did not go through. Please try again in a moment.', load: 'Could not load. Please open this again in a moment.',
    signIn: 'Sign in to turn notifications on.', signedOut: 'You can turn off the notifications of this device here without signing in. To turn them on again, sign in.',
    notHere: 'This device does not get notifications yet.', addHere: 'Notify this device too',
    denied: 'Notifications from PUZZLTHINK are blocked in this browser', none: 'This browser cannot receive notifications. Please open PUZZLTHINK in Chrome, Edge, Firefox or Safari.',
    how: {
      android: 'Tap the icon at the left of the address bar, allow notifications under Permissions, then reload the page.',
      desktop: 'Click the icon at the left of the address bar, allow notifications, then reload the page.',
      ios: 'Open the Settings app, then Notifications → PUZZLTHINK → Allow Notifications.',
      app: 'Open your phone’s Settings, then Apps → PUZZLTHINK (or Chrome) → Notifications.',
    },
    iosTitle: 'Add PUZZLTHINK to your home screen to get notifications', ios: ['Tap the', 'Share button in Safari', 'Choose Add to Home Screen', 'Open PUZZLTHINK from the home screen, sign in, and turn them on here'],
    dismissed: 'Notifications turn on once you choose “Allow” in the browser’s window.',
    result: 'Your choice was processed', sender: 'Sender', date: 'Date', what: 'Processed', agreed: 'Consent to advertising messages', withdrawn: 'Consent to advertising messages withdrawn', ok: 'OK',
  },
} as const;

const KINDS = ['steal', 'daily', 'region'] as const;
const ICONS = { steal: ShieldAlert, daily: Box, region: Flag, news: Megaphone };
type On = Record<PushKind, boolean>;
type View = { state: 'load' } | { state: 'error' } | { state: 'none' } | { state: 'member'; me: PushMe } | { state: 'device'; key: string; on: On };
const onOf = (v: View): On | null => (v.state === 'device' ? v.on : v.state === 'member' ? { steal: !!v.me.steal, daily: !!v.me.daily, region: !!v.me.region, news: !!v.me.news } : null);
const dayText = (iso: string | null, en: boolean) => new Date(iso ?? Date.now()).toLocaleDateString(en ? 'en-US' : 'ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });

export default function PushSettings() {
  const locale = useLocale() === 'en' ? 'en' : 'ko'; const en = locale === 'en';
  const c = COPY[locale];
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const message = useSearchParams().get('m');
  const [view, setView] = useState<View>({ state: 'load' });
  const [busy, setBusy] = useState<PushKind | 'here' | 'all' | null>(null);
  const [say, setSay] = useState<string | null>(null);
  const [told, setTold] = useState<{ agree: boolean; day: string } | null>(null);
  const [device, setDevice] = useState<{ support: 'ok' | 'ios-install' | 'none'; denied: boolean; buttons: boolean; how: 'android' | 'desktop' | 'ios' | 'app' } | null>(null);

  const load = useCallback(async (): Promise<View> => {
    if (uid) { const me = await pushMe(uid, true); return me ? { state: 'member', me } : { state: 'error' }; }
    const key = message || (await currentSub())?.endpoint;
    if (!key) return { state: 'none' };
    const { data } = await getSupabase()?.rpc('push_peek', { p_key: key }) ?? {};
    return data ? { state: 'device', key, on: data as On } : { state: 'none' };
  }, [uid, message]);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    const ua = navigator.userAgent;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what this browser can do is known only here
    setDevice({ support: pushSupport(), denied: pushDenied(), buttons: pushButtons(), how: isPlayApp() ? 'app' : /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'desktop' });
    void load().then((v) => { if (live) setView(v); });
    return () => { live = false; };
  }, [ready, load]);

  if (view.state === 'load' || !device) return <p className="mt-10 flex justify-center"><Loader2 size={18} className="animate-spin text-black/40" /></p>;
  if (view.state === 'error') return <p className="mt-8 text-sm font-bold text-black/60">{c.load}</p>;
  const on = onOf(view);
  const any = !!on && Object.values(on).some(Boolean);
  if (view.state === 'none') return <div className="mt-7"><Panel><p className="break-keep text-sm leading-6 text-black/70">{c.signIn}</p><div className="mt-3"><AuthButton source="other" /></div></Panel></div>;
  if (view.state === 'member' && !pushOffered(view.me) && !any) return <div className="mt-7"><Panel><p className="break-keep text-sm leading-6 text-black/70">{c.soon}</p></Panel></div>;

  const me = view.state === 'member' ? view.me : null;
  const here = !!me?.here && !device.denied;
  const canHere = device.support === 'ok' && !device.denied;
  const turnHere = async (): Promise<boolean> => {
    if (!uid || !me || here) return true;
    if (!canHere) return me.devices > 0; // another device of theirs gets it
    const r = await enablePush(uid, me.key, locale);
    if (r === 'ok') return true;
    if (r === 'refused') setDevice({ ...device, denied: true });
    setSay(r === 'dismissed' ? c.dismissed : r === 'failed' ? c.failed : null);
    return false;
  };
  const change = async (kind: PushKind, to: boolean) => {
    setBusy(kind); setSay(null);
    let ok = false; let at: string | null = null;
    if (view.state === 'device') {
      if (!to) { const { data } = await getSupabase()?.rpc('push_stop', { p_key: view.key, p_kind: kind, p_place: 'settings', p_locale: locale }) ?? {}; const r = data as { ok?: boolean; at?: string } | null; ok = !!r?.ok; at = r?.at ?? null; }
    } else if (uid && (!to || await turnHere())) {
      ok = await setPush(uid, kind, to, 'settings', locale, kind === 'news' ? `${c.consent} ${c.wording}` : undefined);
    } else { setBusy(null); return; }
    const next = await load();
    if (next.state === 'member') at = next.me.newsAt;
    // the message key stays good after everything is off; a push address does not, and says so with "none"
    if (ok) setView(next.state === 'none' && view.state === 'device' ? { ...view, on: { ...view.on, [kind]: false } } : next);
    if (!ok) setSay(c.failed); else if (kind === 'news') setTold({ agree: to, day: dayText(at, en) });
    setBusy(null);
  };
  const allOff = async () => {
    if (!on) return;
    setBusy('all'); setSay(null);
    const news = on.news; let ok = true;
    if (view.state === 'device') {
      const { data } = await getSupabase()?.rpc('push_stop', { p_key: view.key, p_kind: 'all', p_place: 'settings', p_locale: locale }) ?? {};
      ok = !!(data as { ok?: boolean } | null)?.ok;
      if (ok) setView({ ...view, on: { steal: false, daily: false, region: false, news: false } });
    } else if (uid) {
      for (const k of [...KINDS, 'news'] as const) if (on[k]) ok = await setPush(uid, k, false, 'settings', locale, k === 'news' ? c.consent : undefined) && ok;
      setView(await load());
    }
    if (!ok) setSay(c.failed); else if (news) setTold({ agree: false, day: dayText(null, en) });
    setBusy(null);
  };

  const locked = (kind: PushKind) => !!busy || (!on?.[kind] && (view.state === 'device' || (!canHere && !me?.devices)));
  const row = (kind: PushKind) => <Row key={kind} kind={kind} title={c[kind][0]} body={c[kind][1]} on={!!on?.[kind]} busy={busy === kind} disabled={locked(kind)} label={on?.[kind] ? c.on : c.off} onChange={(v) => void change(kind, v)} />;
  return (
    <div className="mt-7 space-y-3" data-push-settings={view.state}>
      {view.state === 'device' && <Panel><p className="break-keep text-sm leading-6 text-black/70">{c.signedOut}</p><div className="mt-3"><AuthButton source="other" /></div></Panel>}
      {me && device.denied && <Panel tone="warn"><p className="break-keep text-sm font-black">{c.denied}</p><p className="mt-1 break-keep text-[13px] leading-6 text-black/70">{c.how[device.how]}</p></Panel>}
      {me && device.support === 'none' && <Panel tone="warn"><p className="break-keep text-[13px] font-bold leading-6 text-black/75">{c.none}</p></Panel>}
      {me && device.support === 'ios-install' && (
        <Panel tone="warn">
          <p className="break-keep text-sm font-black">{c.iosTitle}</p>
          <ol className="mt-2 space-y-1 text-[13px] font-bold leading-6 text-black/75">
            <li className="flex flex-wrap items-center gap-1.5">1. {c.ios[0]}<Share size={14} />{c.ios[1]}</li>
            <li className="flex flex-wrap items-center gap-1.5">2. <SquarePlus size={14} />{c.ios[2]}</li>
            <li className="break-keep">3. {c.ios[3]}</li>
          </ol>
        </Panel>
      )}
      {me && any && canHere && !here && (
        <Panel tone="warn">
          <p className="break-keep text-sm font-bold">{c.notHere}</p>
          <button type="button" disabled={!!busy} onClick={async () => { setBusy('here'); setSay(null); if (await turnHere()) setView(await load()); setBusy(null); }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#17201e] px-4 py-2.5 text-[13px] font-black text-white disabled:opacity-50">{busy === 'here' && <Loader2 size={13} className="animate-spin" />}{c.addHere}</button>
        </Panel>
      )}
      <div className="divide-y divide-black/[0.07] rounded-[22px] border border-black/10 bg-white">{KINDS.map(row)}</div>
      <div className="rounded-[22px] border border-black/10 bg-white">
        {row('news')}
        <div className="border-t border-black/[0.07] px-4 py-3.5 sm:px-5">
          <p className="text-[12.5px] font-black text-black/75">{c.consent}</p>
          <p className="mt-1 break-keep text-[12.5px] leading-[1.7] text-black/65">{c.wording}</p>
          {me && device.support === 'ok' && !device.buttons && <p className="mt-1.5 break-keep text-[12.5px] font-bold leading-[1.7] text-black/65">{c.noButtons}</p>}
        </div>
      </div>
      {say && <p role="status" className="break-keep rounded-2xl bg-[#ff6b4a]/10 px-4 py-3 text-[13px] font-bold leading-6 text-[#a63a1f]">{say}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
        <p className="min-w-0 flex-1 basis-60 break-keep text-[12.5px] leading-[1.7] text-black/60">{me ? hours(me, locale) : null}</p>
        {any && <button type="button" disabled={!!busy} onClick={() => void allOff()} className="rounded-full border border-black/20 bg-white px-4 py-2 text-[13px] font-bold text-black/75 hover:bg-black/[0.04] disabled:opacity-50">{c.allOff}</button>}
      </div>
      {told && (
        <div role="dialog" aria-modal="true" aria-label={c.result} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-5" onClick={() => setTold(null)}>
          <div className="w-full max-w-sm rounded-[24px] bg-[#f9f7f1] p-5 text-[#17201e] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-[17px] font-black">{c.result}</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13.5px] leading-6">
              <dt className="text-black/55">{c.sender}</dt><dd className="font-bold">PUZZLTHINK</dd>
              <dt className="text-black/55">{c.what}</dt><dd className="break-keep font-bold">{told.agree ? c.agreed : c.withdrawn}</dd>
              <dt className="text-black/55">{c.date}</dt><dd className="font-bold">{told.day}</dd>
            </dl>
            <button type="button" autoFocus onClick={() => setTold(null)} className="mt-4 w-full rounded-full bg-[#17201e] py-3 text-sm font-black text-white">{c.ok}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Panel({ tone = 'plain', children }: { tone?: 'plain' | 'warn'; children: React.ReactNode }) {
  return <div className={`rounded-[22px] border p-4 sm:p-5 ${tone === 'warn' ? 'border-[#e8a33c]/50 bg-[#fdf6e6]' : 'border-black/10 bg-white'}`}>{children}</div>;
}

function Row({ kind, title, body, on, busy, disabled, label, onChange }: { kind: PushKind; title: string; body: string; on: boolean; busy: boolean; disabled: boolean; label: string; onChange: (v: boolean) => void }) {
  const Icon = ICONS[kind];
  return (
    <div className="flex items-start gap-3 px-4 py-4 sm:px-5">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17201e]/[0.07] text-[#17201e]"><Icon size={17} /></span>
      <div className="min-w-0 flex-1">
        <p className="break-keep text-[15px] font-black leading-6">{title}</p>
        <p className="mt-0.5 break-keep text-[12.5px] leading-[1.65] text-black/65">{body}</p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={`${title}: ${label}`} disabled={disabled} data-push-kind={kind} onClick={() => onChange(!on)}
        className={`relative mt-1 h-[30px] w-[52px] shrink-0 rounded-full transition disabled:opacity-40 ${on ? 'bg-[#1f9d61]' : 'bg-black/25'}`}>
        <span className={`absolute left-[3px] top-[3px] flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-transform ${on ? 'translate-x-[22px]' : ''}`}>{busy && <Loader2 size={12} className="animate-spin text-black/50" />}</span>
      </button>
    </div>
  );
}
