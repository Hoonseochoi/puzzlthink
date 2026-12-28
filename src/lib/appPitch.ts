/**
 * "Get the app" on the website: who is told about the Google Play app, and how often. One memory for every place that
 * says it, so nobody gets two in a row: the launch popup (playApp/AppLaunchPopup) and the after-game card on Android
 * (InstallBanner, where the home-screen install used to be).
 *  - Who: Android, outside the app, in a country the app is released in (STORE_COUNTRIES). The home-screen (PWA) version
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

/**
 * Countries the app is released in on Google Play. ONE LINE to change when Google approves more: the app is in review for
 * the US, Canada and Australia, so then ['KR', 'US', 'CA', 'AU'].
 */
export const STORE_COUNTRIES: readonly StoreCountry[] = ['KR'];

type StoreCountry = keyof typeof IN_COUNTRY;
/** The pages are static, so the phone's time zone tells the country (the browser's "en-US" is used all over the world). */
const IN_COUNTRY = {
  // A Korean page or browser counts too.
  KR: (tz: string) => tz === 'Asia/Seoul' || document.documentElement.lang === 'ko' || /^ko\b/i.test(navigator.language || ''),
  US: (tz: string) => /^US\/|^America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Louisville|Indianapolis|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)$|^Pacific\/Honolulu$/.test(tz),
  CA: (tz: string) => /^Canada\/|^America\/(Toronto|Montreal|Vancouver|Edmonton|Calgary|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Yellowknife|Iqaluit|Rankin_Inlet|Resolute|Inuvik|Cambridge_Bay|Dawson|Dawson_Creek|Fort_Nelson|Creston|Swift_Current|Thunder_Bay|Nipigon|Rainy_River|Atikokan|Blanc-Sablon|Pangnirtung)$/.test(tz),
  AU: (tz: string) => /^Australia\//.test(tz),
} as const;

/** Whether this visitor is in a country the app is released in. */
export function inStoreCountry(): boolean {
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* the language decides */ }
  return STORE_COUNTRIES.some((c) => IN_COUNTRY[c](tz));
}

/** Opened as the home-screen web app. */
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Whether this visitor is pointed to the Play Store at all. */
export const isStoreVisitor = () => isAndroid() && !isPlayApp() && inStoreCountry();

export const markedInstalled = () => { try { return !!localStorage.getItem(INSTALLED_KEY); } catch { return false; } };
/** Sent on this page when "이미 설치했어요" is tapped, so the header's shortcut goes at once. */
export const INSTALLED_EVENT = 'puzzlthink:app-installed';
export function markInstalled() {
  try { localStorage.setItem(INSTALLED_KEY, '1'); } catch { /* private mode: it may come back */ }
  window.dispatchEvent(new Event(INSTALLED_EVENT));
}
export function restPitch() { try { localStorage.setItem(REST_KEY, String(Date.now())); } catch { /* private mode */ } }
/** Whether a pitch may show now. False without storage: it could never be turned off. */
export function pitchDue(now = Date.now()): boolean {
  try { return !localStorage.getItem(INSTALLED_KEY) && now - (Number(localStorage.getItem(REST_KEY)) || 0) >= REST_MS; } catch { return false; }
}

let launchFirst = false;
/**
 * Whether the app launch popup has this page load: the one-time announcements (퍼즐 크라임, the share event) then wait for the
 * next one, so an Android visitor gets one popup at a time and this one first. True until the page is loaded again.
 */
export function launchPopupFirst(): boolean {
  return (launchFirst ||= isStoreVisitor() && pitchDue());
}

let announced = false;
/** An opening announcement (퍼즐스테이지) was on this page load: the share event then waits for the next one. */
export const markAnnounced = () => { announced = true; };
export const wasAnnounced = () => announced;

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
