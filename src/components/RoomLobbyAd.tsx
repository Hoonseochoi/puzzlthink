import AdBand from '@/components/AdBand';

/**
 * The one display ad in a friend/open room's waiting room (대기실): the screen after a room is made and before the match
 * starts (invite code / link / KakaoTalk, seats, nickname, 시작).
 *
 * - Render it only inside the lobby branch (`phase === 'lobby'`), as the waiting room's last block, so it goes away the
 *   moment the match starts; the play-area ad (PlayAreaAd / DockGameAd) takes over from there.
 * - Room views whose PlayAreaAd already shows in the lobby (it stays put when the match starts) don't use it: one ad
 *   per screen. Dock games (DockGameAd) skip their dock ad while in the lobby, where this one stands in for it.
 * - Existing `intro` unit (a game's pre-play screen) in AdBand's dark card: 250px held before it fills (no layout
 *   shift), the whole band collapses when Google sends no ad, hidden in the Google Play app and in 전체 모드.
 * - Accidental-click guard: the waiting room is dense with controls (copy, share, KakaoTalk, 변경, 시작), so the band
 *   keeps 150px clear above the card (the start button or the guest's waiting line is the last thing above) and 150px
 *   below it, on top of the card's own frame and 광고 chip. Measured at 375px and 1440px.
 * - `grid`: a direct child of a two-column lobby grid (lg:grid-cols-[…]), between the main column and the side
 *   column. On phones it falls right under the start button, before the side column's notes; from lg it moves under
 *   both columns (order-last, full width), never beside the controls.
 */
export default function RoomLobbyAd({ grid = false, className = '' }: { grid?: boolean; className?: string }) {
  const place = ['w-full pt-[150px] pb-[150px]', grid ? 'lg:order-last lg:col-span-full' : '', className].filter(Boolean).join(' ');
  return <AdBand placement="intro" tone="dark" fixed className={place} />;
}
