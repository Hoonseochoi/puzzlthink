/**
 * "Get the app" on the website: who is told about the Google Play app, and how often. One memory for every place that
 * says it, so nobody gets two in a row: the launch popup (playApp/AppLaunchPopup) and the after-game card on Android
 * (InstallBanner, where the home-screen install used to be).
 *  - Who: Android, outside the app, Korean visitors (the app is released in Korea only). The home-screen (PWA) version
 *    counts as outside.
 *  - Seeing or closing any of them, or going to the store, rests them all for 3 days. "이미 설치했어요" ends them on this device; so
 *    does opening the app once, which shares its storage with Chrome.
 *  - Chrome can also say whether the app is installed (getInstalledRelatedApps: related_applications in the manifest and
 *    the app's asset_statements).
 */
import { isAndroid } from './appTester';
import { PLAY_APP_PACKAGE, isPlayApp } from './playApp';

const REST_KEY = 'puzzlthink:app-pitch-rest';
/** Also what the closed test's popup wrote for "이미 설치했어요": those members have the app. */
const INSTALLED_KEY = 'puzzlthink:app-tester-installed';
const REST_MS = 3 * 24 * 3600_000;

/** Korean page, Korean browser or Korean time zone. */
export function koreanVisitor(): boolean {
  if (document.documentElement.lang === 'ko' || /^ko\b/i.test(navigator.language || '')) return true;
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Seoul'; } catch { return false; }
}

/** Whether this visitor is pointed to the Play Store at all (instead of the home-screen install). */
export const isStoreVisitor = () => isAndroid() && !isPlayApp() && koreanVisitor();

export const markedInstalled = () => { try { return !!localStorage.getItem(INSTALLED_KEY); } catch { return false; } };
export function markInstalled() { try { localStorage.setItem(INSTALLED_KEY, '1'); } catch { /* private mode: it may come back */ } }
export function restPitch() { try { localStorage.setItem(REST_KEY, String(Date.now())); } catch { /* private mode */ } }
/** Whether a pitch may show now. False without storage: it could never be turned off. */
export function pitchDue(now = Date.now()): boolean {
  try { return !localStorage.getItem(INSTALLED_KEY) && now - (Number(localStorage.getItem(REST_KEY)) || 0) >= REST_MS; } catch { return false; }
}

type RelatedApp = { platform?: string; id?: string };
let installed: Promise<boolean> | null = null;
/** Whether Chrome sees the Play app on this phone. False where the browser cannot tell, or takes over 2 seconds. */
export function hasPlayApp(): Promise<boolean> {
  return (installed ??= (async () => {
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<RelatedApp[]> };
    if (typeof nav.getInstalledRelatedApps !== 'function') return false;
    const asked = nav.getInstalledRelatedApps().then((apps) => apps.some((a) => a.platform === 'play' && a.id === PLAY_APP_PACKAGE), () => false);
    return Promise.race([asked, new Promise<boolean>((done) => { window.setTimeout(() => done(false), 2000); })]);
  })().catch(() => false));
}
