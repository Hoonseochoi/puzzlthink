import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin();

// Icons and the manifest were served with max-age=0, so browsers re-requested them on every page load.
// Icon links carry a content hash (?icon.<hash>.png), so a long browser cache is safe.
const LONG = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];
const DAY = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }];

// The API host (Supabase REST + realtime websocket), from the same env var the client uses.
const API = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.puzzlthink.com').host; } catch { return 'api.puzzlthink.com'; }
})();
const DEV = process.env.NODE_ENV !== 'production';

// Third parties the pages load: Google sign-in (GIS), AdSense, GA4, the Kakao share SDK, Web3Forms (bug reports,
// supporter form). AdSense pulls in many Google ad hosts, so those are allowed by wildcard.
const GOOGLE_ADS = 'https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com https://*.adtrafficquality.google https://*.google.com https://*.gstatic.com';
const GA = 'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com';
const KAKAO = 'https://t1.kakaocdn.net https://*.kakao.com';

/**
 * Enforced: nobody may frame the site (clickjacking), no <base> rewrites, no plugins. These break nothing on the
 * site: the Play Store app (TWA) opens pages as a browser tab, not a frame, and ads only frame others.
 */
const CSP_ENFORCED = ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'"].join('; ');

/**
 * Report-only for now: what a full policy would block shows up in the browser console without breaking anything.
 * Scripts keep 'unsafe-inline' because the prerendered pages carry inline scripts (React payload, next-intl, the
 * Play-app and static-heal snippets) that cannot get a per-request nonce.
 */
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ''} https://accounts.google.com ${GOOGLE_ADS} ${GA} ${KAKAO}`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' https://${API} wss://${API} https://api.web3forms.com https://accounts.google.com ${GOOGLE_ADS} ${GA} ${KAKAO}${DEV ? ' ws: http://localhost:*' : ''}`,
  `frame-src 'self' https://accounts.google.com ${GOOGLE_ADS} ${KAKAO}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self' data: blob:",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const SECURITY = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, // the browsers' default, made explicit (ad links keep their referrer origin)
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: CSP_ENFORCED },
  { key: 'Content-Security-Policy-Report-Only', value: CSP_REPORT_ONLY },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
];

const nextConfig: NextConfig = {
  /**
   * Never stream metadata into <body>. Dynamic pages (the /devlog, /lab and /game-theory hubs are force-dynamic for
   * scheduled posts) otherwise send <title>, description and canonical after </head> to every crawler not on the
   * default "HTML-limited" list, which includes Googlebot and KakaoTalk's link scraper, and drop the hreflang links.
   * Search Console then reported /ko/devlog and /ko/lab as "duplicate without user-selected canonical".
   * Prerendered pages are unaffected; their metadata is already in <head>.
   */
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY },
      { source: '/favicon.ico', headers: LONG },
      { source: '/icon.png', headers: LONG },
      { source: '/apple-icon.png', headers: LONG },
      { source: '/icons/:path*', headers: DAY },
      { source: '/manifest.webmanifest', headers: DAY },
    ];
  },
};

export default withNextIntl(nextConfig);
