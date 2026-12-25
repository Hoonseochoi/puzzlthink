"use client";

import { useEffect, useState, type ReactNode } from 'react';
import HomeApp from './HomeApp';
import HomeWeb from './HomeWeb';
import OpenMatchCard from './OpenMatchCard';
import { joinLobby } from '@/lib/aiLobby';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { GamePreview } from './GamePreview';

export { GamePreview };

const OPEN_PREVIEWS: Partial<Record<GameId, ReactNode>> = Object.fromEntries(GAMES.map((g) => [g.id, <GamePreview key={g.id} id={g.id} />]));

export default function HomeClient() {
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // On the home page: an open room of any game or a 라이어 table may invite me (OpenInvitePopup shows it; lib/aiLobby).
  useEffect(() => joinLobby(), []);
  // Every game's picture for the open-match wall and its pick-a-game dialog, from the same switch as the home cards,
  // so a new room game is never left blank there (육각 슬리더링크, 누리카베, 히토리, 켄켄 were).
  const openCard = <OpenMatchCard previews={OPEN_PREVIEWS} />;
  // Phones get the app home, wider screens (foldables, tablets, desktop) the web home. Both are in the server HTML (CSS picks one);
  // once the browser knows its width the other is dropped.
  if (phone === true) return <HomeApp Preview={GamePreview} openMatch={openCard} />;
  return <>
    {phone === null && <div className="sm:hidden"><HomeApp Preview={GamePreview} openMatch={openCard} Heading="p" /></div>}
    <HomeWeb Preview={GamePreview} openMatch={openCard} className={phone === null ? 'hidden sm:block' : ''} />
  </>;
}
