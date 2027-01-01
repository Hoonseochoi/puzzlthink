import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
import { GAMES } from './lib/gameCatalog';
import { PLAY_APP_COOKIE, PLAY_APP_VALUE, isBlockedInPlayApp, isPlayAppRequest } from './lib/playApp';

const intl = createMiddleware(routing);

/**
 * The bare domain goes to www (the canonical host), like Vercel did; everything else is next-intl's locale routing.
 * Inside the Google Play app (see src/lib/playApp.ts) blocked pages (article sections, hidden games) are served as the
 * neutral /web-only page; that response is never cached.
 */
export default function proxy(request: NextRequest) {
  if (request.headers.get('host') === 'puzzlthink.com') {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, 'https://www.puzzlthink.com');
    return NextResponse.redirect(url, 308);
  }
  const { pathname, searchParams } = request.nextUrl;
  // Old addresses Google still crawls (Search Console 404s): send them to the page that replaced them.
  const moved = pathname.match(/^(?:\/(ko|en))?\/(sudoku-print|sudoku-tip|guide)\/?$/);
  if (moved) {
    const to = { 'sudoku-print': '/play', 'sudoku-tip': '/play/guide', guide: '/guides' }[moved[2]];
    return NextResponse.redirect(new URL(`/${moved[1] ?? routing.defaultLocale}${to}`, request.url), 308);
  }
  // 지역대전 left 슬리더링크 for its own page when it became 「퍼즐띵크 지역대전」 (three games on one map).
  const region = pathname.match(/^(?:\/(ko|en))?\/slitherlink\/region\/?$/);
  if (region) {
    const url = new URL(`/${region[1] ?? routing.defaultLocale}/region-war${request.nextUrl.search}`, request.url);
    return NextResponse.redirect(url, 308);
  }
  // 산타의 빙판 배달 ended on 2026-12-31 and Paint it took its place. ?map= named a Santa map, so it does not come along.
  const santa = pathname.match(/^(?:\/(ko|en))?(\/ranking)?\/ice-delivery(\/guide)?\/?$/);
  if (santa) return NextResponse.redirect(new URL(`/${santa[1] ?? routing.defaultLocale}${santa[2] ?? ''}/paint-it${santa[2] ? '' : santa[3] ?? ''}`, request.url), 308);
  // 퍼즐스테이지's trial address (shared links exist): ?song= and ?make=1 come along.
  const stage = pathname.match(/^(?:\/(ko|en))?\/puzzlstage\/?$/);
  if (stage) return NextResponse.redirect(new URL(`/${stage[1] ?? routing.defaultLocale}/puzzle-stage${request.nextUrl.search}`, request.url), 308);
  if (!isPlayAppRequest(searchParams, request.headers.get('referer'), request.cookies.get(PLAY_APP_COOKIE)?.value)) {
    return intl(request);
  }
  const locale = pathname.match(/^\/(ko|en)(?=\/|$)/)?.[1];
  const response = locale && isBlockedInPlayApp(pathname, GAMES)
    ? NextResponse.rewrite(new URL(`/${locale}/web-only`, request.url))
    : intl(request);
  if (request.cookies.get(PLAY_APP_COOKIE)?.value !== PLAY_APP_VALUE) {
    response.cookies.set(PLAY_APP_COOKIE, PLAY_APP_VALUE, { path: '/', sameSite: 'lax' });
  }
  return response;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
