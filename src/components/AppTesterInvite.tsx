"use client";

import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { BadgeCheck, Ban, Check, DoorOpen, Download, Loader2, Lock, Smartphone, Sparkles, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { usePlayApp } from './playApp/usePlayApp';
import { TesterStone } from './TesterIcons';
import { checkNewIcons } from './IconUnlock';
import { refreshStoneChoices } from './StoneAvatar';
import { usePathname } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import { isStoreVisitor, markInstalled, markedInstalled } from '@/lib/appPitch';
import { PLAY_STORE_URL, PLAY_TESTER_RECRUIT_OPEN } from '@/lib/playApp';
import { countPromo } from '@/lib/promoEvents';
import { type SignupSource, markSignupSource } from '@/lib/signupSource';
import {
  EMAIL_RE, type TesterStatus, dismissPopup, inviteEmail, isIOS, joinTester, leaveTester, loadTester, markPending,
  maskEmail, popupDue, subscribeTester, takePending, testerSnapshot,
} from '@/lib/appTester';

/**
 * Google Play 앱 테스터 (src/lib/appTester.ts). The closed test is over and the app is public on the Play Store since
 * 2026-12-21, so sign-up is closed (PLAY_TESTER_RECRUIT_OPEN) and the invitations below show nothing:
 *  - <AppTesterPopup />    once after sign-in (layout), never on a game page.
 *  - <AppTesterCard />     the result screen (ResultActions).
 *  - <AppTesterStrip />    the home page and the icon collection.
 * What members who joined still have:
 *  - <AppTesterSettings /> the records page: the joined state and the withdraw control, inside the app too.
 *  - <HeaderTesterButton full /> the phone menu on Android: the app's store page, until "이미 설치했어요".
 * And for everyone, because only the app hosts 히든 워드 open rooms (APP_ONLY_OPEN in src/lib/openRooms.ts; anyone can
 * join them): <AppOnlyOpenCard /> stands where a website visitor would open such a room, and <AppHostBanner /> leads the
 * 히든 워드 entry screens. iPhone/iPad and computers get the plain line that rooms are opened in the Android app.
 * The launch popup for everyone on Android is playApp/AppLaunchPopup.
 */

type Tone = 'dark' | 'light';
const LOADING: TesterStatus = { kind: 'loading' };

function useTester() {
  const auth = useAuth();
  const uid = auth.user?.id ?? null;
  const status = useSyncExternalStore(subscribeTester, () => testerSnapshot(uid), () => LOADING);
  useEffect(() => { if (uid) loadTester(uid); }, [uid]);
  return { ...auth, uid, status };
}

/** The TESTER icon a member gets on joining (pt-tester), drawn as on their profile. */
function TesterIcon({ size }: { size: number }) {
  const id = useId().replace(/:/g, '');
  return <TesterStone id={`ati-${id}`} name="TESTER" size={size} tier="tester" />;
}

const ICONS = [DoorOpen, Sparkles, null, Smartphone];

function Benefits({ tone, compact }: { tone: Tone; compact?: boolean }) {
  const t = useTranslations('AppTester');
  const lines = [t('benefitOpen'), t('benefit1'), t('benefit2'), t('benefit3')];
  return (
    <ul className={compact ? 'mt-2 flex flex-wrap gap-1.5' : 'mt-4 space-y-2'}>
      {lines.map((line, i) => {
        const Icon = ICONS[i];
        return compact
          ? <li key={i} className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-bold ${tone === 'dark' ? 'bg-white/10 text-white/75' : 'bg-[#5b45c9]/8 text-[#4a39a8]'}`}>{Icon ? <Icon size={11} /> : <TesterIcon size={14} />}{line}</li>
          : <li key={i} className="flex items-center gap-2.5 text-sm font-bold">{Icon ? <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#5b45c9] text-white"><Icon size={14} /></span> : <span className="flex h-7 w-7 shrink-0 items-center justify-center"><TesterIcon size={28} /></span>}<span className="break-keep">{line}</span></li>;
      })}
    </ul>
  );
}

/** "동의하고 참여" with the consent text right at the button (or "로그인하고 참여" when signed out). */
function Consent({ tone, source, onJoined, later, head }: {
  tone: Tone; source: SignupSource; onJoined?: () => void; later?: React.ReactNode;
  /** Slim layout (home strip): this text sits left of the button on one row. */
  head?: React.ReactNode;
}) {
  const t = useTranslations('AppTester');
  const { user, uid, signIn } = useTester();
  const google = inviteEmail(user);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'invalid' | 'failed' | null>(null);
  const dark = tone === 'dark';
  const muted = dark ? 'text-white/55' : 'text-black/50';
  const primary = `inline-flex ${head ? 'shrink-0 px-3.5 py-2 text-[12px]' : 'flex-1 px-4 py-2.5 text-[13px]'} items-center justify-center gap-1.5 rounded-full bg-[#5b45c9] font-black text-white shadow-[0_6px_18px_rgba(91,69,201,.35)] transition active:scale-[.98] disabled:opacity-40`;
  const row = head ? 'flex items-center gap-3' : 'flex gap-2';
  const note = `break-keep leading-4 ${muted} ${head ? 'mt-1.5 text-[10.5px]' : 'mt-2 text-[11px]'}`;

  if (!user || !uid) {
    return (
      <div className={head ? '' : 'mt-3'}>
        <div className={row}>
          {head}
          <button type="button" className={primary} onClick={() => { markSignupSource(source); markPending(); signIn(); }}>{t('loginJoin')}</button>
          {later}
        </div>
        <p className={note}>{t('loginNote')}</p>
      </div>
    );
  }

  const email = google ?? typed.trim();
  const join = async () => {
    if (!google && !EMAIL_RE.test(email)) { setError('invalid'); return; }
    setBusy(true); setError(null);
    const e = await joinTester(uid, google ? null : email);
    setBusy(false);
    if (e) { setError(e); return; }
    refreshStoneChoices();
    checkNewIcons(400); // the TESTER icon's "새 아이콘" celebration
    onJoined?.();
  };
  return (
    <div className={head ? '' : 'mt-3'}>
      {head && !google && <div className="mb-2">{head}</div>}
      {!google && (
        <label className={`mb-2 block text-[11px] font-bold ${muted}`}>{t('emailLabel')}
          <input type="email" inputMode="email" autoComplete="email" value={typed} onChange={(e) => { setTyped(e.target.value); setError(null); }} placeholder="name@gmail.com"
            className={`mt-1 w-full rounded-xl border px-3 py-2.5 text-sm font-bold outline-none ${dark ? 'border-white/15 bg-white/10 text-white placeholder:text-white/30 focus:border-[#b9a8ff]' : 'border-black/15 bg-white focus:border-[#5b45c9]'}`} />
          <span className="mt-1 block break-keep font-normal">{t('emailNote')}</span>
        </label>
      )}
      <div className={google ? row : 'flex gap-2'}>
        {google && head}
        <button type="button" className={primary} disabled={busy || (!google && !typed.trim())} onClick={join}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}{t('join')}
        </button>
        {later}
      </div>
      <p className={note}>
        {t('consent', { email: google ? maskEmail(google) : t('typedEmail') })}
      </p>
      {error && <p className="mt-1.5 text-[11px] font-bold text-[#e5484d]">{t(error === 'invalid' ? 'invalid' : 'failed')}</p>}
    </div>
  );
}

/** The joined state; on Android outside the app, with the way to the store. */
function Joined({ tone, email }: { tone: Tone; email: string }) {
  const t = useTranslations('AppTester');
  const app = usePlayApp();
  const store = useStoreVisitor();
  const muted = tone === 'dark' ? 'text-white/60' : 'text-black/55';
  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-black"><BadgeCheck size={16} className="text-[#3ddc97]" />{t('doneTitle')}</p>
      <p className={`mt-1 break-keep text-[12px] leading-5 ${muted}`}>{t('doneEmail', { email })}</p>
      {!app && <p className={`mt-1 break-keep text-[12px] leading-5 ${muted}`}>{t('released')}</p>}
      {store && <StoreLink source="app-tester-records" className="mt-2 bg-[#3ddc97] text-[#06231a]" />}
    </div>
  );
}

/** "앱 받기": the app's page on the Play Store. */
function StoreLink({ source, className }: { source: string; className: string }) {
  const t = useTranslations('AppTester');
  return <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => countPromo('app_click', source)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-black transition active:scale-[.98] ${className}`}><Download size={14} />{t('getApp')}</a>;
}

const noop = () => () => {};
/** Android in Korea, outside the app: read after hydration (the server and the first client render say false). */
const useStoreVisitor = () => useSyncExternalStore(noop, isStoreVisitor, () => false);

const box = (tone: Tone) => tone === 'dark'
  ? 'rounded-[16px] border border-[#b9a8ff]/30 bg-gradient-to-b from-[#7c5cff]/18 to-white/[0.03] p-4 text-left text-white'
  : 'rounded-[20px] border border-[#5b45c9]/20 bg-white p-4 text-left text-[#17201e] shadow-[0_10px_30px_rgba(91,69,201,.08)]';

function Eyebrow({ tone }: { tone: Tone }) {
  const t = useTranslations('AppTester');
  return <p className={`flex items-center gap-1 text-[10px] font-black tracking-[0.14em] ${tone === 'dark' ? 'text-[#c9bcff]' : 'text-[#5b45c9]'}`}><Smartphone size={12} />{t('eyebrow')}</p>;
}

/**
 * The compact invitation (result screen, home). Shown while the member has not joined; after a tap here it turns
 * into "신청 완료" in place. Signed out: "로그인하고 참여".
 */
function Compact({ tone, source, slim, className = '' }: { tone: Tone; source: SignupSource; slim?: boolean; className?: string }) {
  const t = useTranslations('AppTester');
  const { ready, configured, user, status } = useTester();
  const app = usePlayApp();
  const [justJoined, setJustJoined] = useState(false);
  const [ios] = useState(isIOS);
  if (app || !ready || !configured || ios) return null;
  if (status.kind === 'joined') {
    if (!justJoined) return null; // joined before: the records page has it
    return <div className={`${box(tone)} ${className}`}><Joined tone={tone} email={status.email} /></div>;
  }
  if (user && status.kind !== 'not') return null; // loading, or the feature is not live yet
  if (!PLAY_TESTER_RECRUIT_OPEN) return null; // recruitment is closed: nothing for members who have not joined
  if (slim) {
    const head = (
      <span className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center"><TesterIcon size={40} /></span>
        <span className="min-w-0"><b className="block break-keep text-[13.5px] font-black leading-[18px] tracking-[-0.02em]">{t('stripTitle')}</b><span className="block break-keep text-[11px] font-bold leading-4 text-[#5b45c9]">{t('stripSub')}</span></span>
      </span>
    );
    return <div className={`${box(tone)} !rounded-[18px] !px-3.5 !py-3 ${className}`}><Consent tone={tone} source={source} head={head} onJoined={() => setJustJoined(true)} /></div>;
  }
  return (
    <div className={`${box(tone)} ${className}`}>
      <Eyebrow tone={tone} />
      <p className="mt-1 break-keep text-[15px] font-black leading-5 tracking-[-0.02em]">{t('title')}</p>
      <Benefits tone={tone} compact />
      <Consent tone={tone} source={source} onJoined={() => setJustJoined(true)} />
    </div>
  );
}

export function AppTesterCard({ className }: { className?: string }) {
  return <Compact tone="dark" source="result" className={className} />;
}

export function AppTesterStrip({ className }: { className?: string }) {
  return <Compact tone="light" source="other" slim className={className} />;
}

/** Game pages (and their rooms): the popup never covers a game in progress. */
function onGamePage(path: string) {
  return path !== '/' && ['/hell', ...GAMES.map((g) => g.href)].some((href) => href !== '/' && (path === href || path.startsWith(`${href}/`)));
}

// Read once per page load: "로그인하고 참여" was tapped just before the sign-in redirect.
let pendingOnce: boolean | null = null;
const pendingAfterSignIn = () => (pendingOnce ??= takePending());

/** Once after sign-in (or right after "로그인하고 참여"), off game pages. */
export function AppTesterPopup() {
  const t = useTranslations('AppTester');
  const { user, nicknameSet, status } = useTester();
  const app = usePlayApp();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const eligible = PLAY_TESTER_RECRUIT_OPEN && !!user && !app && !isIOS() && status.kind === 'not' && nicknameSet !== false
    && (pendingAfterSignIn() || (popupDue() && !onGamePage(path)));
  useEffect(() => {
    if (!eligible || open) return;
    const timer = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(timer);
  }, [eligible, open]);
  if (!open || (status.kind !== 'not' && status.kind !== 'joined')) return null;

  const later = () => { dismissPopup(); setOpen(false); };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('title')} data-tester-recruit className="fixed inset-0 z-[65] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4">
      <section className="w-full max-w-md rounded-t-[24px] bg-[#f9f7f1] p-5 text-[#17201e] shadow-2xl sm:rounded-[24px] sm:p-6">
        {status.kind === 'joined' ? (
          <>
            <Joined tone="light" email={status.email} />
            <button type="button" onClick={() => setOpen(false)} className="mt-4 flex w-full items-center justify-center rounded-full bg-[#17201e] py-3 text-sm font-black text-white">{t('ok')}</button>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><Eyebrow tone="light" /><h3 className="mt-1.5 break-keep text-xl font-black leading-7 tracking-[-0.03em]">{t('title')}</h3></div>
              <div className="flex shrink-0 items-start">
                <span className="mt-1 drop-shadow-[0_6px_14px_rgba(91,69,201,.35)]"><TesterIcon size={72} /></span>
                <button type="button" onClick={later} className="-mr-2 -mt-1 rounded-md p-2 text-black/35 hover:text-black" aria-label={t('later')}><X size={16} /></button>
              </div>
            </div>
            <p className="mt-1 break-keep text-[13px] leading-5 text-black/55">{t('lead')}</p>
            <Benefits tone="light" />
            <Consent tone="light" source="other"
              later={<button type="button" onClick={later} className="shrink-0 rounded-full px-4 py-2.5 text-[13px] font-bold text-black/45 hover:text-black">{t('later')}</button>} />
          </>
        )}
      </section>
    </div>,
    document.body,
  );
}

/** Records page: the member's tester status, the withdraw control, or the invitation. */
export function AppTesterSettings({ className = '' }: { className?: string }) {
  const t = useTranslations('AppTester');
  const { uid, status } = useTester();
  const app = usePlayApp();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!uid || status.kind === 'loading' || status.kind === 'unavailable') return null;
  if (status.kind === 'not') {
    if (left) return <p className={`rounded-[20px] border border-black/10 bg-white p-4 text-xs font-bold text-black/55 ${className}`}>{t('withdrawn')}</p>;
    return app ? null : <Compact tone="light" source="records" className={className} />;
  }
  const leave = async () => {
    setBusy(true); setFailed(false);
    const ok = await leaveTester(uid);
    setBusy(false);
    if (ok) { setLeft(true); refreshStoneChoices(); window.dispatchEvent(new Event('puzzlthink:icons-changed')); } else setFailed(true);
  };
  return (
    <div className={`${box('light')} ${className}`}>
      <Eyebrow tone="light" />
      <div className="mt-1.5"><Joined tone="light" email={status.email} /></div>
      <div className="mt-3 border-t border-black/[0.07] pt-3">
        {confirm ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="break-keep text-[12px] font-bold text-black/60">{t('withdrawConfirm')}</p>
            <button type="button" disabled={busy} onClick={leave} className="inline-flex items-center gap-1 rounded-full bg-[#e5484d] px-3.5 py-1.5 text-[12px] font-black text-white disabled:opacity-40">{busy ? <Loader2 size={12} className="animate-spin" /> : <Ban size={12} />}{t('withdraw')}</button>
            <button type="button" onClick={() => setConfirm(false)} className="rounded-full px-3 py-1.5 text-[12px] font-bold text-black/45">{t('cancel')}</button>
          </div>
        ) : <button type="button" onClick={() => setConfirm(true)} className="text-[12px] font-bold text-black/45 underline underline-offset-2 hover:text-black">{t('withdrawAsk')}</button>}
        {failed && <p className="mt-1.5 text-[11px] font-bold text-[#e5484d]">{t('failed')}</p>}
      </div>
    </div>
  );
}

// ── The app for members who joined ───────────────────────────────────────────────────────────────────────────────

/** Whether the phone menu offers "앱 받기": members who joined, on Android outside the app, until "이미 설치했어요". */
export function useTesterHeader() {
  const { status } = useTester();
  const store = useStoreVisitor();
  return store && status.kind === 'joined' && !markedInstalled();
}

/** "앱 받기" in the phone menu (the header itself always shows 개발자 응원하기). */
export function HeaderTesterButton() {
  const t = useTranslations('AppTester');
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return (
    <div>
      <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => countPromo('app_click', 'app-tester-menu')}
        className="flex w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#5b45c9] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#4a39a8]"><Download size={15} />{t('headerInstall')}</a>
      <button type="button" onClick={() => { markInstalled(); setGone(true); }} className="mx-auto mt-1.5 block text-[11px] font-bold text-black/45 underline underline-offset-2 hover:text-black">{t('installDone')}</button>
    </div>
  );
}

/** "앱 전용" tag. */
function HostTag({ tone }: { tone: Tone }) {
  const t = useTranslations('AppTester');
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black tracking-[0.06em] ${tone === 'dark' ? 'bg-[#7c5cff]/25 text-[#d9ceff]' : 'bg-[#5b45c9]/10 text-[#5b45c9]'}`}><Lock size={10} />{t('hostTag')}</span>;
}

/**
 * What a website visitor gets where they would open a 히든 워드 open room (entry screens, the result screens after an AI
 * or friend game): rooms are opened in the app. Android in Korea: "앱 받기". Everyone else: the plain line that rooms are
 * opened in the Android app and that they can join rooms others open. Nothing inside the app.
 * `compact`: result screens, only for members who joined the closed test (they have the app), and no store button there:
 * the after-game card (InstallBanner) is the one pitch on a result.
 */
export function AppOnlyOpenCard({ tone = 'dark', compact = false, className = '', id }: { tone?: Tone; compact?: boolean; className?: string; id?: string }) {
  const t = useTranslations('AppTester');
  const { status } = useTester();
  const app = usePlayApp();
  const store = useStoreVisitor();
  if (app || (compact && status.kind !== 'joined')) return null;
  const line = (text: string) => <p className={`mt-1.5 break-keep text-[12px] leading-5 ${tone === 'dark' ? 'text-white/60' : 'text-black/55'}`}>{text}</p>;
  return (
    <div id={id} data-app-only-open className={`${box(tone)} scroll-mt-24 ${className}`}>
      <HostTag tone={tone} />
      <p className={`mt-1.5 break-keep font-black leading-5 tracking-[-0.02em] ${compact ? 'text-[14px]' : 'text-[15px]'}`}>{t('title')}</p>
      {line(t(store ? 'hostHow' : 'hostAndroidOnly'))}
      {store && !compact && <StoreLink source="app-host" className="mt-3 bg-[#5b45c9] text-white shadow-[0_6px_18px_rgba(91,69,201,.35)]" />}
    </div>
  );
}

/**
 * Top of the 히든 워드 / 확장판 entry screens. Website: for members who joined the closed test, the one phrase with the tag
 * and a jump to the card where rooms are opened (off Android, the plain line instead). App: the first time, "앱에서는 히든
 * 워드 오픈 대전 방을 열 수 있어요"; afterwards nothing.
 */
export function AppHostBanner({ tone = 'dark', target, className = '' }: { tone?: Tone; target: string; className?: string }) {
  const t = useTranslations('AppTester');
  const app = usePlayApp();
  const store = useStoreVisitor();
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    if (!app) return;
    try {
      if (localStorage.getItem(WELCOME_KEY)) return;
      localStorage.setItem(WELCOME_KEY, '1');
      // eslint-disable-next-line react-hooks/set-state-in-effect -- shown once, the first time this device opens it in the app
      setWelcome(true);
    } catch { /* storage is optional: no welcome */ }
  }, [app]);
  const { status } = useTester();
  const dark = tone === 'dark';
  if (!app && status.kind !== 'joined') return null;
  if (app) {
    if (!welcome) return null;
    return <p data-host-welcome className={`flex items-center gap-1.5 break-keep rounded-full px-3 py-2 text-[12px] font-black ${dark ? 'bg-[#7c5cff]/20 text-[#e1d8ff]' : 'bg-[#5b45c9]/10 text-[#4a39a8]'} ${className}`}><DoorOpen size={14} className="shrink-0" />{t('appWelcome')}</p>;
  }
  return (
    <a href={`#${target}`} data-host-banner className={`flex items-center gap-3 rounded-[14px] border px-3.5 py-3 transition ${dark ? 'border-[#b9a8ff]/35 bg-[#7c5cff]/12 text-white hover:bg-[#7c5cff]/20' : 'border-[#5b45c9]/20 bg-white text-[#17201e]'} ${className}`}>
      <DoorOpen size={18} className={`shrink-0 ${dark ? 'text-[#c9bcff]' : 'text-[#5b45c9]'}`} />
      <span className="min-w-0 flex-1">
        <HostTag tone={tone} />
        <b className="mt-1 block break-keep text-[13.5px] font-black leading-[18px]">{t('title')}</b>
        {!store && <span className={`mt-0.5 block break-keep text-[11.5px] leading-4 ${dark ? 'text-white/55' : 'text-black/50'}`}>{t('hostAndroidOnly')}</span>}
      </span>
      {store && <span className={`shrink-0 text-[12px] font-black ${dark ? 'text-[#c9bcff]' : 'text-[#5b45c9]'}`}>{t('hostMore')} ↓</span>}
    </a>
  );
}
const WELCOME_KEY = 'puzzlthink:hw-host-welcome';
