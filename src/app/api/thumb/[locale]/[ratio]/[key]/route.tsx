import { THUMB_RATIOS, cachedImage, ogBuildKey, ogSeason, type ThumbRatio } from '@/lib/og';
import { drawThumb } from '@/lib/thumbs';

// A page's preview picture at one size: og (link previews of pages without their own opengraph-image) and the
// 1:1 · 4:3 · 16:9 images in its JSON-LD. Keys come from src/lib/thumbKeys.ts. Each picture is drawn once per
// location, build and season (many show 슬리더링크 in the season's look) and then served from the edge cache (drawing per request was the November CPU bill).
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
  return missing ? new Response('Not found', { status: 404 }) : res;
}
