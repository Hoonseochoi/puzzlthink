import { Fragment, type ReactElement, type ReactNode } from 'react';
import { ImageResponse } from 'next/og';

// The one way to draw a picture on the server. Drawing costs 0.5-7 s of CPU, so a finished PNG is kept in the edge cache
// under a name made from what the picture shows: a deploy that leaves the picture alone does not draw it again, and any
// change to its words, colours or drawing gives it a new name by itself.

/** Raise it when the image library itself draws differently (an upgrade of next / vinext). */
const RENDERER = 1;
const DAY = 86400;

type Options = NonNullable<ConstructorParameters<typeof ImageResponse>[1]>;

/** `render`'s PNG from the edge cache of this location. Where there is no edge cache (next dev, build) it just renders. */
export async function cachedImage(key: string, render: () => Promise<Response>, maxAge = 7 * DAY): Promise<Response> {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const url = `https://og-cache.puzzlthink.com/${encodeURIComponent(key)}`;
  try {
    const hit = await cache?.match(url);
    if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'image/png' } });
  } catch { /* render instead */ }
  const res = await render();
  if (!cache || !res.ok) return res;
  const png = await res.arrayBuffer();
  try {
    await cache.put(url, new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': `public, max-age=${maxAge}` } }));
  } catch { /* still serve it */ }
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}

/** The tree as the image library sees it: components called, only tags, their props and text left. */
function flatten(node: ReactNode): unknown {
  if (node === null || node === undefined || typeof node === 'boolean') return null;
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') return String(node);
  if (Array.isArray(node)) return node.map(flatten);
  const { type, props } = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  if (typeof type === 'function') return flatten((type as (p: unknown) => ReactNode)(props));
  if (type === (Fragment as unknown)) return flatten(props.children);
  if (typeof type !== 'string') throw new Error('unknown element');
  const { children, ...rest } = props;
  return [type, rest, flatten(children)];
}

/** The name of a picture: a hash of everything drawn, its size and the fonts that loaded. Null when it can't be read. */
export async function pictureKey(element: ReactElement, options: Options): Promise<string | null> {
  try {
    const fonts = (options.fonts ?? []).map((f) => [f.name, f.weight, f.style, f.data.byteLength]);
    const text = JSON.stringify([RENDERER, options.width, options.height, fonts, flatten(element)]);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
    return `picture-${[...hash].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return null; // Not a plain tree: draw it, the caller's own cache still holds it until the next deploy.
  }
}

/** Draws `element`, or takes the same picture from the edge cache. */
export async function cardImage(element: ReactElement, options: Options): Promise<Response> {
  const key = await pictureKey(element, options);
  const draw = async () => new ImageResponse(element, options) as Response;
  return key ? cachedImage(key, draw, 30 * DAY) : draw();
}
