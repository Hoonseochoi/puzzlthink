import { parseIcon } from '../ProfileIcons';

/**
 * How rare a profile icon is, for the match pieces (VS intro, plates, winner): rare icons get a frame, a glow and
 * a short line ("히든 미션 달성자"), so an opponent's icon reads as "this one knows how to play".
 * - creator: the developer's own icon (dev-founder) — brand red and gold, above everything
 * - sclass: S tier, the highest tier a player can hold — the 공유 이벤트 icon ev-share, 우수 게시글 only (owner, 12/22), and hp-1000, 1,000 누적 종합 points (12/30)
 * - mythic: HIDDEN MISSION (hm-*) and hp-500, 500 누적 종합 points
 * - atier:  A tier, right below HIDDEN MISSION — ev-share-a, every verified 공유 이벤트 post (owner, 12/22)
 * - crystal: 블록쌓기 유리 블록's #1 (c-blockglass, the crystal crown), above the other #1 crowns
 * - legend: a game's #1 crown, 「작곡가」 (stage-composer, their own song is in PUZZLSTAGE), PUZZLSTAGE's S on a five-stone chart (st-5s; its A is epic, B and the albums rare), 퍼즐하프's 찬란한 반반 (hf-radiant, an exact half of a HELL shape), a 피스 / 블랙피스 / 오픈 대전 / 퍼즐 크라임 ranking podium place (pc-r1…r3)
 * - epic:   2048 tiles from 8192, PLAY TESTER founder, 퍼즐 크라임 S grade (pc-s) and ranking top 10 (pc-r10)
 * - rare:   어려움 / 매우 어려움 clears, the other 2048 tiles and tester icons, the Play app's welcome gift (app-welcome), 퍼즐 크라임 TRUE END, A and B grades
 *   (EP.2 「퍼즐 저택」 pm-* the same way, its star box / all endings / full map badges rare too;
 *   EP.3 「퍼즐대회 살인사건」 pg-* the same way again)
 * - null:   colours and the common badges (friend/open win, play time, 퍼즐 크라임 clear and C grade)
 */
export type Rarity = 'creator' | 'sclass' | 'mythic' | 'atier' | 'crystal' | 'legend' | 'epic' | 'rare';

export function rarityOf(stone: string | null | undefined): Rarity | null {
  const ref = parseIcon(stone);
  if (!ref) return null;
  switch (ref.kind) {
    case 'dev': return 'creator';
    case 'mission': return 'mythic';
    case 'crown': return ref.game === 'blockglass' ? 'crystal' : 'legend';
    case 'luck': return ref.rooms === 20 ? 'legend' : ref.rooms === 15 ? 'epic' : ref.rooms === 10 ? 'rare' : null;
    case 'curse': return 'epic';
    case 'piece': case 'hell': case 'open': return 'legend';
    case 'm2048': return ref.tier >= 8192 ? 'epic' : 'rare';
    case 'tester': return ref.tier === 'founder' ? 'epic' : 'rare';
    case 'event': return ref.event === 'shareA' ? 'atier' : 'sclass';
    case 'stage': return ref.tier === '5s' ? 'legend' : ref.tier === '5a' ? 'epic' : ref.tier === 'debut' ? null : 'rare';
    case 'perk': return ref.tier === 1000 ? 'sclass' : 'mythic';
    case 'composer': return 'legend';
    case 'app': return 'rare';
    case 'detective': return ref.tier === 'r1' || ref.tier === 'r2' || ref.tier === 'r3' ? 'legend' : ref.tier === 's' || ref.tier === 'r10' ? 'epic'
      : ref.tier === 'true' || ref.tier === 'a' || ref.tier === 'b' ? 'rare' : null;
    case 'region': return ref.tier === 'throne' || ref.tier.startsWith('champ') ? 'legend' : ref.tier === 'king' ? 'epic' : ref.tier === 'win' ? 'rare' : null;
    case 'mansion': case 'contest': return ref.tier === 'r1' || ref.tier === 'r2' || ref.tier === 'r3' ? 'legend' : ref.tier === 's' || ref.tier === 'r10' ? 'epic'
      : ref.tier === 'clear' || ref.tier === 'c' ? null : 'rare';
    case 'gsb': return ref.tier === 'trio' ? 'epic' : ref.tier === 'kill' || ref.tier === 'open' ? 'rare' : null;
    case 'choice': return ref.tier === 'five' ? 'epic' : ref.tier === 'open' ? 'rare' : null;
    case 'parking': return ref.tier === 'hell' || ref.tier === '100' ? 'epic' : ref.tier === '1' ? null : 'rare';
    case 'cube': return ref.tier === 'king' ? 'legend' : null;
    case 'half': return ref.tier === 'radiant' ? 'legend' : null;
    case 'snug': return ref.tier === 'hole' || ref.tier === '100' ? 'epic' : ref.tier === '1' ? null : 'rare';
    case 'hard': case 'hellClear': case 'liar': return 'rare';
    case 'tower': return ref.tier === 5 ? 'epic' : ref.tier === 3 ? 'rare' : null;
    default: return null;
  }
}

/** The message key (namespace Match) of the short line under a rare icon, or null. */
export function rareLineKey(stone: string | null | undefined): string | null {
  const ref = parseIcon(stone);
  if (!ref) return null;
  switch (ref.kind) {
    case 'dev': return 'line_dev';
    case 'mission': return `line_mission_${ref.mission}`;
    case 'crown': return ref.game === 'blockglass' ? 'line_crystal' : ref.game === 'three_doors' ? 'line_luckCrown' : 'line_crown';
    case 'luck': return ref.rooms >= 10 ? `line_luck_${ref.rooms}` : null;
    case 'curse': return 'line_luck_curse';
    case 'piece': return 'line_piece';
    case 'hell': return 'line_hell';
    case 'open': return 'line_open';
    case 'hard': return 'line_hard';
    case 'hellClear': return 'line_hellClear';
    case 'liar': return 'line_liar';
    case 'tower': return ref.tier === 5 ? 'line_tower' : null;
    case 'detective': return ref.tier.startsWith('r') ? 'line_detective_rank' : ref.tier === 'clear' || ref.tier === 'c' ? null : 'line_detective';
    case 'region': return ref.tier === 'badge' || ref.tier === 'join' ? null : 'line_region';
    case 'gsb': return ref.tier === 'win' ? null : 'line_gsb';
    case 'choice': return ref.tier === 'win' ? null : 'line_choice';
    case 'parking': return ref.tier === '1' ? null : 'line_parking';
    case 'cube': return ref.tier === 'king' ? 'line_cube' : null;
    case 'half': return ref.tier === 'radiant' ? 'line_half' : null;
    case 'snug': return ref.tier === '1' ? null : 'line_snug';
    case 'mansion': return ref.tier.startsWith('r') ? 'line_mansion_rank' : ref.tier === 'clear' || ref.tier === 'c' ? null : 'line_mansion';
    case 'contest': return ref.tier.startsWith('r') ? 'line_contest_rank' : ref.tier === 'clear' || ref.tier === 'c' ? null : 'line_contest';
    case 'm2048': return ref.tier >= 8192 ? 'line_m2048' : null;
    case 'tester': return ref.tier === 'founder' ? 'line_founder' : null;
    case 'event': return ref.event === 'shareA' ? 'line_eventA' : 'line_event';
    case 'stage': return ref.tier === 'debut' ? null : ref.tier.startsWith('5') ? `line_stage_${ref.tier}` : 'line_stage';
    case 'perk': return `line_perk_${ref.tier}`;
    case 'composer': return 'line_composer';
    case 'app': return 'line_app';
    default: return null;
  }
}

/** Colours for each rarity: the rim (a conic sweep), the glow and the chip. */
export const RARITY_LOOK: Record<Rarity, { rim: string; glow: string; chip: string; ink: string }> = {
  creator: { rim: 'conic-gradient(#ff6b4a, #ffd86b, #fffbe6, #f2c14e, #d31f33, #6fb6ff, #ff6b4a)', glow: 'rgba(255,110,74,.7)', chip: 'linear-gradient(90deg,#d31f33,#ff6b4a 40%,#ffd86b)', ink: '#ffffff' },
  sclass: { rim: 'conic-gradient(#fff6c8, #ffcf4a, #ff7a59, #ff4f8b, #b78bff, #7cf3ff, #fff1a8, #fff6c8)', glow: 'rgba(255,140,110,.75)', chip: 'linear-gradient(90deg,#ffe38a,#ff7a59 35%,#ff4f8b 60%,#b78bff 85%,#7cf3ff)', ink: '#2a0838' },
  mythic: { rim: 'conic-gradient(#ff9ad5, #ffe680, #8ff5d2, #8ec5ff, #c9a2ff, #ff9ad5)', glow: 'rgba(201,162,255,.6)', chip: 'linear-gradient(90deg,#ff9ad5,#ffe680,#8ff5d2,#8ec5ff)', ink: '#1a1030' },
  atier: { rim: 'conic-gradient(#fff0ea, #f2b5a5, #c07a6a, #fde3da, #d9e2ee, #f2b5a5, #fff0ea)', glow: 'rgba(242,170,155,.6)', chip: 'linear-gradient(90deg,#fff0ea,#f2b5a5 45%,#d9e2ee)', ink: '#3a1430' },
  crystal: { rim: 'conic-gradient(#ffffff, #9ad8ff, #c9a2ff, #ffd6f2, #7cf3ff, #ffffff, #8ec5ff, #ffffff)', glow: 'rgba(124,220,255,.7)', chip: 'linear-gradient(90deg,#effcff,#9ad8ff 45%,#c9a2ff)', ink: '#0a2442' },
  legend: { rim: 'conic-gradient(#fff3b8, #f2c53d, #a8740c, #f2c53d, #fff3b8)', glow: 'rgba(255,211,110,.55)', chip: 'linear-gradient(90deg,#fff3b8,#f2c53d)', ink: '#2a2118' },
  epic: { rim: 'conic-gradient(#e6d6ff, #8b5cf6, #3f1c8c, #8b5cf6, #e6d6ff)', glow: 'rgba(139,92,246,.5)', chip: 'linear-gradient(90deg,#c9b0ff,#8b5cf6)', ink: '#ffffff' },
  rare: { rim: 'conic-gradient(#c9fff6, #21c2b5, #0d7d74, #21c2b5, #c9fff6)', glow: 'rgba(33,194,181,.45)', chip: 'linear-gradient(90deg,#9cf2ea,#21c2b5)', ink: '#06302c' },
};
