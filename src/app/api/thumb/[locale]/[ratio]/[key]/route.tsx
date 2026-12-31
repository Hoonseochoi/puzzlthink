import { THUMB_RATIOS, cachedImage, ogBuildKey, ogSeason, type ThumbRatio } from '@/lib/og';
import { drawThumb } from '@/lib/thumbs';

// A page's preview picture at one size: og (link previews of pages without their own opengraph-image) and the
// 1:1 · 4:3 · 16:9 images in its JSON-LD. Keys come from src/lib/thumbKeys.ts. A picture is looked up once per location,
// build and season (many show 슬리더링크 in the season's look), but drawn again only when what it shows has changed
// (src/lib/cardImage.ts): drawing costs seconds of CPU, and there are several deploys a day.
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string; ratio: string; key: string }> }) {
  const { locale, ratio, key } = await params;
  if ((locale !== 'ko' && locale !== 'en') || !(THUMB_RATIOS as readonly string[]).includes(ratio) || !/^[a-z]+~[a-z0-9.-]{1,80}$/.test(key)) {
    return new Response('Not found', { status: 404 });
  }
  let missing = false;
  const res = await cachedImage(ogBuildKey(`thumb-${key}-${locale}-${ratio}-${ogSeason()}`), async () => {
    const drawn = await drawThumb(key, locale, ratio as ThumbRatio);
    if (!drawn) missing = true;
    return drawn ?? new Response('Not found', { status: 404 });
  });
  if (missing) return new Response('Not found', { status: 404 });
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'public, max-age=86400');
  return new Response(res.body, { headers });
}
