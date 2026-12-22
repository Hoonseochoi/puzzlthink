import { createElement, type ComponentProps } from 'react';
import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';

export const routing = defineRouting({
    locales: ['en', 'ko'],
    defaultLocale: 'ko',
    localePrefix: 'always',
    localeDetection: true,
    // No hreflang `Link` response header from the middleware. On Workers it was built from the request host, so
    // vinext's inner render added a second set on http://127.0.0.1:<port>, and its x-default was the bare path,
    // which sends anyone who isn't English to Korean. Every indexable page already lists its alternates in <head>
    // (pageMetadata in src/lib/seo.ts), absolute on www and with x-default → /en: that is the one source now.
    alternateLinks: false
});

const navigation = createNavigation(routing);
export const { redirect, usePathname, useRouter } = navigation;

/**
 * Link with prefetching off by default. Every visible link used to prefetch its page in the background
 * (the home page alone lists every game), which was most of the site's CDN requests. Pages now load on tap.
 * Pass prefetch explicitly to opt back in for a link.
 */
export function Link({ prefetch = false, ...props }: ComponentProps<typeof navigation.Link>) {
    return createElement(navigation.Link, { prefetch, ...props });
}
