// One place for page metadata: canonical URL, hreflang (ko/en + x-default), Open Graph, Twitter card
// and keywords, so every page is described to search engines and link previews the same way.
// Every page names its preview picture (src/lib/thumbKeys.ts): og:image / twitter:image here, and the 1:1 · 4:3 · 16:9
// set in its JSON-LD (`thumbImages`). Friend-room pages, which skip pageMetadata, use their game's opengraph-image file.
import type { Metadata } from 'next';
import { ogImageUrl, thumbImages } from './thumbKeys';

export { thumbImages };

export const SITE_URL = 'https://www.puzzlthink.com';
export const SITE_NAME = 'PUZZLTHINK';

/**
 * `noIndex: true` hides a page from search entirely (noindex, nofollow); `noIndex: 'follow'` keeps it out of the index
 * but lets crawlers follow its links (pages we keep on the site but not in search: TV-show game rules, nickname rankings).
 */
export function pageMetadata({ locale, path = '', title, description, keywords, noIndex = false }: {
  locale: string; path?: string; title: string; description: string; keywords?: string[]; noIndex?: boolean | 'follow';
}): Metadata {
  const url = `${SITE_URL}/${locale}${path}`;
  const ogTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const og = ogImageUrl(locale, path);
  const image = { url: og, width: 1200, height: 630, alt: ogTitle, type: og.endsWith('.jpg') ? 'image/jpeg' : 'image/png' };
  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: url,
      // x-default is what Google shows searchers who are neither Korean nor English: give them English.
      languages: { ko: `${SITE_URL}/ko${path}`, en: `${SITE_URL}/en${path}`, 'x-default': `${SITE_URL}/en${path}` },
    },
    openGraph: {
      type: 'website', url, siteName: SITE_NAME, title: ogTitle, description,
      locale: locale === 'en' ? 'en_US' : 'ko_KR', alternateLocale: locale === 'en' ? ['ko_KR'] : ['en_US'], images: [image],
    },
    twitter: { card: 'summary_large_image', title: ogTitle, description, images: [image.url] },
    robots: noIndex ? { index: false, follow: noIndex === 'follow' } : { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  };
}

/** The TV programme a game is from, for structured data (`isBasedOn`). */
export const SHOWS = {
  genius1: { ko: '더 지니어스: 게임의 법칙', en: 'The Genius: Rules of the Game' },
  dp1: { ko: '데블스 플랜', en: "The Devil's Plan" },
  dp2: { ko: '데블스 플랜: 데스룸', en: "The Devil's Plan: Death Room" },
  dp3: { ko: '데블스 플랜: 데드 어게인', en: "The Devil's Plan: Dead Again" },
  genius2: { ko: '더 지니어스: 룰 브레이커', en: 'The Genius: Rule Breaker' },
  genius3: { ko: '더 지니어스: 블랙가넷', en: 'The Genius: Black Garnet' },
  genius34: { ko: '더 지니어스', en: 'The Genius' },
  society2: { ko: '소사이어티 게임 2', en: 'The Society Game 2' },
  dg1: { ko: '데스게임: 천만원을 걸어라', en: 'Death Game (The Risk Takers)' },
  th: { ko: '더 타임 호텔', en: 'The Time Hotel' },
  bgx: { ko: '피의 게임X', en: 'The Bloody Game X' },
} as const;
export type ShowId = keyof typeof SHOWS;

/**
 * Many game pages pass their whole <title> as the game's name ("슬리더링크 — 데블스플랜3 …", "Masyu Online Free | …").
 * Structured data wants the name alone: the part before " — " or " | ", without a leading/trailing "online / free" word.
 */
export function gameName(title: string) {
  return title.split(/ — | \| /)[0]
    .replace(/^(free online|온라인)\s+/i, '')
    .replace(/\s+(online free|online|무료 온라인|온라인)$/i, '')
    .trim();
}

/** VideoGame structured data shared by every game page. */
export function gameJsonLd({ locale, path, name, alternateName, description, genre, players, show }: {
  locale: string; path: string; name: string; alternateName: string[]; description: string; genre: string[];
  players: { min: number; max: number }; show?: ShowId;
}) {
  return {
    '@type': 'VideoGame', name: gameName(name), alternateName, description, url: `${SITE_URL}/${locale}${path}`, inLanguage: locale, image: thumbImages(locale, path),
    genre, gamePlatform: ['Web browser', 'PC', 'Mobile'], applicationCategory: 'GameApplication', operatingSystem: 'Any',
    playMode: players.max > 1 ? ['SinglePlayer', 'MultiPlayer'] : ['SinglePlayer'],
    numberOfPlayers: { '@type': 'QuantitativeValue', minValue: players.min, maxValue: players.max },
    isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    ...(show ? { isBasedOn: { '@type': 'TVSeries', name: SHOWS[show][locale === 'en' ? 'en' : 'ko'] } } : {}),
  };
}

export const faqJsonLd = (faq: { q: string; a: string }[]) => ({
  '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const breadcrumbJsonLd = (locale: string, items: { name: string; path: string }[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${SITE_URL}/${locale}${item.path}` })),
});
