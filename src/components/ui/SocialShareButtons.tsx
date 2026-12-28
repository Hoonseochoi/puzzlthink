"use client";

import { useLocale } from 'next-intl';
import { AtSign } from 'lucide-react';
import { playCopy } from '@/lib/kakaoShare';
import { shareSocial, type SocialChannel } from '@/lib/socialShare';
import { KakaoPlayButton, useGameName } from './KakaoShareButton';

/** X's mark, inline (no image request). */
function XMark({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  );
}

/** Threads' mark is an @; lucide's AtSign stands in for it. */
const ThreadsMark = () => <AtSign size={14} strokeWidth={2.6} aria-hidden />;

const LABEL: Record<SocialChannel, { ko: string; en: string }> = { x: { ko: 'X', en: 'X' }, threads: { ko: '스레드', en: 'Threads' } };

/**
 * 「X」 and 「스레드」: open each network's composer with the share text and link (src/lib/socialShare.ts).
 * `text` defaults to the game-play line ("{게임} 한 판 할래요?"); `url` is a page on this site.
 * `kakao` puts 「카카오톡」 first in the same row, three equal columns (a game's result screen; owner, 12/26).
 */
export default function SocialShareButtons({ url, text, game, className = '', buttonClassName = '', inline = false, kakao = false, imageUrl }: {
  url: string; text?: string; game?: string; className?: string; buttonClassName?: string;
  /** Two loose buttons (for a flex row of pills) instead of a two-column grid. */
  inline?: boolean;
  kakao?: boolean;
  /** The KakaoTalk card's picture, where the page's own og:image is not the one to show (one screen of many). */
  imageUrl?: string;
}) {
  const en = useLocale() === 'en';
  const pathGame = useGameName();
  const go = (channel: SocialChannel) => shareSocial(channel, { text: text || playCopy({ game: game || pathGame, en }).title, url });
  // Three to a row on a 360px phone: less side padding, so 「KakaoTalk」 keeps to one line.
  const fit = kakao ? 'min-h-[44px] !gap-1 !px-1 whitespace-nowrap max-[379px]:!text-[11px] [&>svg]:shrink-0' : '';
  const btn = `flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0f1014] px-3 py-2.5 text-xs font-black text-white ring-1 ring-white/15 transition hover:bg-black active:scale-[.98] ${fit} ${buttonClassName}`;
  const buttons = (<>
    <button type="button" onClick={() => go('x')} className={btn} data-social-share="x"><XMark />{LABEL.x[en ? 'en' : 'ko']}</button>
    <button type="button" onClick={() => go('threads')} className={btn} data-social-share="threads"><ThreadsMark />{LABEL.threads[en ? 'en' : 'ko']}</button>
  </>);
  if (kakao) return <div className={`grid grid-cols-3 gap-2 ${className}`}><KakaoPlayButton url={url} text={text} game={game} imageUrl={imageUrl} className={`${fit} ${buttonClassName}`} />{buttons}</div>;
  return inline ? buttons : <div className={`grid grid-cols-2 gap-2 ${className}`}>{buttons}</div>;
}
