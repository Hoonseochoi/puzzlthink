/**
 * Sharing to X and Threads through their web intents: no SDK, no app key. The intent opens the network's own composer
 * (its app on phones that have it) with our text and link filled in; the player still presses post. The card picture
 * is the page's og:image, which X and Threads read from the link themselves.
 *
 *  - The link carries utm tags (utm_source x / threads, medium share), like the KakaoTalk card's.
 *  - Each tap is counted with count_share (channel x / threads), as the KakaoTalk button is. No user id is sent.
 */
import { countShareEvent, tagged } from './kakaoShare';

export type SocialChannel = 'x' | 'threads';

/** The intent page of each network for a text and a link. */
export function socialIntent(channel: SocialChannel, text: string, url: string): string {
  const q = new URLSearchParams({ text, url });
  return channel === 'x' ? `https://x.com/intent/post?${q}` : `https://www.threads.com/intent/post?${q}`;
}

/** Opens the network's composer in a new tab (or its app) and counts the share. `url` may be site-relative. */
export function shareSocial(channel: SocialChannel, { text, url, kind = 'play' }: { text: string; url: string; kind?: 'invite' | 'play' }) {
  const link = tagged(new URL(url, window.location.origin).href, kind, channel);
  window.open(socialIntent(channel, text, link), '_blank', 'noopener,noreferrer');
  countShareEvent(channel, kind, url);
}
