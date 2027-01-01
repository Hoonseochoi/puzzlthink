import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Geist, Geist_Mono } from 'next/font/google';
import GoogleAnalyticsTag from '@/components/GoogleAnalyticsTag';
import GlobalHeader from '@/components/GlobalHeader';
import { AuthProvider } from '@/components/AuthProvider';
import HallCelebration from '@/components/HallCelebration';
import HardClearCelebration from '@/components/HardClearCelebration';
import { GuestPieceToast } from '@/components/GuestPieceCard';
import HellClearCelebration from '@/components/hell/HellClearCelebration';
import IconUnlock from '@/components/IconUnlock';
import PieceNews from '@/components/PieceNews';
import PerkHost from '@/components/HallPerks';
import SupporterThanks from '@/components/SupporterThanks';
import ReportReplies from '@/components/ReportReplies';
import StageLaunchPopup from '@/components/puzzleStage/StageLaunchPopup';
import CrownLost from '@/components/CrownLost';
import ColumnSubjectPopup from '@/components/ColumnSubjectPopup';
import TowerTributePopup from '@/components/puzzleTower/TowerTributePopup';
import { ShareEventPopup } from '@/components/ShareEvent';
import TdColumnPopup from '@/components/threeDoors/TdColumnPopup';
import HalfNewsPopup from '@/components/puzzleHalf/HalfNewsPopup';
import PlayTimeTracker from '@/components/PlayTimeTracker';
import OpenResultCelebration from '@/components/OpenResultCelebration';
import VsIntro from '@/components/match/VsIntro';
import OpenInvitePopup from '@/components/OpenInvite';
import NicknamePrompt from '@/components/NicknamePrompt';
import AccountNotice from '@/components/AccountNotice';
import { AppTesterPopup } from '@/components/AppTesterInvite';
import GlobalFooter from '@/components/GlobalFooter';
import MobileTabBar from '@/components/MobileTabBar';
import InstallBanner from '@/components/InstallBanner';
import OnlinePing from '@/components/OnlinePing';
import LiveIsland from '@/components/LiveIsland';
import RoomChat from '@/components/RoomChat';
import FocusLayer from '@/components/focus/FocusLayer';
import ResultTickets from '@/components/ResultTickets';
import RoomHostNotice from '@/components/RoomHostNotice';
import RoomNext from '@/components/RoomNext';
import LiarQueueListener from '@/components/hiddenWordLiar/LiarQueue';
import LanguageHint from '@/components/LanguageHint';
import Island from '@/components/Island';
import PushAsk from '@/components/push/PushAsk';
import { routing } from '@/i18n/routing';
import { pickMessages } from '@/i18n/clientMessages';
import { SHELL_NAMESPACES } from '@/i18n/routeNamespaces';
import { GA_ID } from '@/lib/analytics';
import '../globals.css';
import { ADSENSE_CLIENT } from '@/lib/adsense';
import { CHUNK_GUARD } from '@/lib/chunkGuard';
import { GAMES } from '@/lib/gameCatalog';
import { hiddenGameRoutes, playAppCss, playAppHeadScript } from '@/lib/playApp';
import PlayAppGuard from '@/components/playApp/PlayAppGuard';
import AppLaunchPopup from '@/components/playApp/AppLaunchPopup';
import { AppReviewPopup } from '@/components/playApp/AppReviewAsk';
import AppWelcomeGift from '@/components/playApp/AppWelcomeGift';

// Google Play app mode (src/lib/playApp.ts): decided before the first paint; the stylesheet is inert on the web.
const PLAY_APP_SCRIPT = playAppHeadScript(ADSENSE_CLIENT);
const PLAY_APP_CSS = playAppCss(hiddenGameRoutes(GAMES));

// Search-console ownership tags. These codes are public (they sit in the page HTML); an env var overrides.
const GOOGLE_VERIFY = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const NAVER_VERIFY = process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || 'daac49e52f997a9e91b9d086787f073f54eb3b65'; // Naver Search Advisor (public value)

export const metadata: Metadata = {
  metadataBase: new URL('https://www.puzzlthink.com'),
  applicationName: 'PUZZLTHINK',
  title: { default: 'PUZZLTHINK', template: '%s' },
  creator: 'PUZZLTHINK',
  publisher: 'PUZZLTHINK',
  category: 'games',
  formatDetection: { telephone: false },
  appleWebApp: { capable: true, title: 'PUZZLTHINK', statusBarStyle: 'default' },
  ...(GOOGLE_VERIFY || NAVER_VERIFY ? {
    verification: {
      ...(GOOGLE_VERIFY ? { google: GOOGLE_VERIFY } : {}),
      ...(NAVER_VERIFY ? { other: { 'naver-site-verification': NAVER_VERIFY } } : {}),
    },
  } : {}),
};

/**
 * Right after a deploy a browser can ask for a new /_next/static file a moment before it is served everywhere, get
 * a 404, and keep that 404 for a year (the static files are cached `immutable`, and so are their 404s): the page
 * then shows "couldn't load" on every visit. When a static file fails to load, fetch it again past the cache
 * (which replaces the stuck 404) and, if it is there now, reload once. sessionStorage stops it from looping.
 */
const STATIC_HEAL = String.raw`(function(){
var bad={},timer=0;
function add(u){if(!u||u.indexOf('/_next/static/')<0)return;bad[u]=1;clearTimeout(timer);timer=setTimeout(heal,400)}
function scan(){try{performance.getEntriesByType('resource').forEach(function(x){if(x.responseStatus===404)add(x.name)})}catch(e){}}
function heal(){scan();var list=Object.keys(bad).filter(function(u){try{if(sessionStorage.getItem('ptk-heal:'+u))return false;sessionStorage.setItem('ptk-heal:'+u,'1')}catch(e){}return true});bad={};
if(!list.length)return;Promise.all(list.map(function(u){return fetch(u,{cache:'reload'}).then(function(r){return r.ok}).catch(function(){return false})})).then(function(ok){if(ok.indexOf(true)>=0)location.reload()})}
addEventListener('error',function(e){var t=e.target;if(t&&t!==window)add(t.src||t.href)},true);
addEventListener('unhandledrejection',function(e){var m=String(e.reason&&e.reason.message||'').match(/https?:[^\s'"]+\/_next\/static\/[^\s'"]+/);if(m)add(m[0])});
addEventListener('load',function(){setTimeout(function(){scan();if(Object.keys(bad).length)heal()},1500)});
})();`;

export const viewport: Viewport = { themeColor: '#f3f0e8' };

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as 'en' | 'ko')) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Runs before the app's own scripts so it sees their load errors. AdSense later inserts its own script at
            the top of <head>, which React then compares with this one: suppressHydrationWarning keeps that quiet. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: STATIC_HEAL }} />
        {/* Before the app's scripts too: a client chunk that fails to load leaves the server HTML as it is instead of
            the whole-page error document (src/lib/chunkGuard.ts). */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: CHUNK_GUARD }} />
        {/* Sets <html data-app="play"> inside the Google Play app and adds the AdSense script everywhere else. */}
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: PLAY_APP_SCRIPT }} />
        <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: PLAY_APP_CSS }} />
        {/* Here and not in `metadata`: a page's own `alternates` replaces the layout's. */}
        {locale === 'ko' && <link rel="alternate" type="application/rss+xml" title="PUZZLTHINK 새 글" href="/rss.xml" />}
        {ADSENSE_CLIENT && <meta name="google-adsense-account" content={ADSENSE_CLIENT} />}
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-[#f3f0e8] font-sans text-[#17201e] antialiased`}>
        {/* Only the shell's message namespaces: each route adds its own with <RouteMessages> (src/i18n/routeNamespaces.ts).
            In development every namespace, so a new page reads its text before the namespace script has run. */}
        <NextIntlClientProvider messages={process.env.NODE_ENV === 'production' ? pickMessages(messages, SHELL_NAMESPACES) : messages}>
          <AuthProvider>
          <Island name="InstallBanner"><InstallBanner /></Island>
          <Island name="GlobalHeader"><GlobalHeader /></Island>
          {/* Each part fails on its own (src/components/Island.tsx): one that throws shows nothing there and the rest of
              the page stays. Code that fails to load is src/lib/chunkGuard.ts's: the server HTML stays as it is. */}
          <Island name="page">{children}</Island>
          <Island name="GlobalFooter"><GlobalFooter /></Island>
          <Island name="MobileTabBar"><MobileTabBar /></Island>
          <Island name="LanguageHint"><LanguageHint /></Island>
          <Island name="HallCelebration"><HallCelebration /></Island>
          <Island name="HardClearCelebration"><HardClearCelebration /></Island>
          <Island name="HellClearCelebration"><HellClearCelebration /></Island>
          <Island name="GuestPieceToast"><GuestPieceToast /></Island>
          <Island name="IconUnlock"><IconUnlock /></Island>
          <Island name="PieceNews"><PieceNews /></Island>
          <Island name="PerkHost"><PerkHost /></Island>
          <Island name="SupporterThanks"><SupporterThanks /></Island>
          <Island name="ReportReplies"><ReportReplies /></Island>
          <Island name="StageLaunchPopup"><StageLaunchPopup /></Island>
          <Island name="CrownLost"><CrownLost /></Island>
          <Island name="ColumnSubjectPopup"><ColumnSubjectPopup /></Island>
          <Island name="TowerTributePopup"><TowerTributePopup /></Island>
          <Island name="ShareEventPopup"><ShareEventPopup /></Island>
          <Island name="TdColumnPopup"><TdColumnPopup /></Island>
          <Island name="HalfNewsPopup"><HalfNewsPopup /></Island>
          <Island name="PlayTimeTracker"><PlayTimeTracker /></Island>
          <Island name="OpenResultCelebration"><OpenResultCelebration /></Island>
          <Island name="VsIntro"><VsIntro /></Island>
          <Island name="OpenInvitePopup"><OpenInvitePopup /></Island>
          <Island name="AccountNotice"><AccountNotice /></Island>
          <Island name="NicknamePrompt"><NicknamePrompt /></Island>
          <Island name="AppTesterPopup"><AppTesterPopup /></Island>
          <Island name="AppLaunchPopup"><AppLaunchPopup /></Island>
          <Island name="AppWelcomeGift"><AppWelcomeGift /></Island>
          <Island name="OnlinePing"><OnlinePing /></Island>
          <Island name="LiveIsland"><LiveIsland /></Island>
          <Island name="RoomChat"><RoomChat /></Island>
          <Island name="FocusLayer"><FocusLayer /></Island>
          <Island name="ResultTickets"><ResultTickets /></Island>
          <Island name="RoomHostNotice"><RoomHostNotice /></Island>
          <Island name="RoomNext"><RoomNext /></Island>
          <Island name="LiarQueueListener"><LiarQueueListener /></Island>
          <Island name="PlayAppGuard"><PlayAppGuard /></Island>
          <Island name="AppReviewPopup"><AppReviewPopup /></Island>
          <Island name="PushAsk"><PushAsk /></Island>
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
      {GA_ID && <GoogleAnalyticsTag gaId={GA_ID} />}
    </html>
  );
}
