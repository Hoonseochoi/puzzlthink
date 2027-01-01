// 어려움 클리어 인증서: shared game info and data access (used by the popup, the public page and the image).
import type { GameId } from './stats';
import { serverJson } from './serverFetch';

export const HARD_CLEAR_EVENT = 'puzzlthink:hard-clear';
/** id/no are missing when the player is signed out (they get a number after signing in). */
export type HardClearDetail = { game: GameId; id?: string; no?: number; delayMs: number };

/** tier 'hell' = 매우 어려움 certificate (its own numbering, id starts with 'h'). */
export type Cert = { game: GameId; clear_no: number; nickname: string; cleared_at: string; total: number; tier: 'hard' | 'hell' };

type Href = '/puzzle-stage' | '/ox-quiz' | '/puzzle-half' | '/paint-it' | '/puzzle-cube' | '/puzzle-snug' | '/parking' | '/three-doors' | '/fog-slither' | '/mystery-sign' | '/choice-holdem' | '/hidden-word-liar' | '/proposition-go' | '/sniper-holdem' | '/hidden-word' | '/hidden-word-plus' | '/equation-signal' | '/equation-tower' | '/gradation' | '/card-janggi' | '/color-link-duel' | '/hit-stay' | '/time-auction' | '/mine-of-oblivion' | '/three-story-omok' | '/gold-silver-bronze' | '/point-omok' | '/2048' | '/magic-square' | '/block-stack' | '/block-stack-glass' | '/four-three' | '/binairo' | '/one-stroke' | '/color-link' | '/star-battle' | '/nurikabe' | '/hitori' | '/kenken' | '/hex-slitherlink' | '/light-up' | '/kakuro' | '/masyu' | '/nonogram' | '/two-sided-poker' | '/monorail' | '/flip-omok' | '/nine-mens-morris' | '/wallgo-2' | '/slitherlink' | '/gyulhap' | '/indian-poker' | '/hexagon' | '/piggy-bank' | '/nemo-count' | '/black-white' | '/black-white-2' | '/laser-janggi' | '/blind-gomoku' | '/wallgo' | '/russian-roulette' | '/heavy13' | '/janggi' | '/russian-janggi' | '/play';
export const CERT_GAMES: Record<GameId, { ko: string; en: string; href: Href; color: string }> = {
  hidden_word_liar: { ko: '히든 워드: 라이어', en: 'Hidden Word: Liar', href: '/hidden-word-liar', color: '#a98bff' },
  proposition_go: { ko: '명제 바둑', en: 'Proposition Go', href: '/proposition-go', color: '#9b7bff' },
  card_janggi: { ko: '카드 장기', en: 'Card Janggi', href: '/card-janggi', color: '#b07cff' },
  color_link_duel: { ko: '컬러 링크', en: 'Color Link Duel', href: '/color-link-duel', color: '#7c6cff' },
  sniper_holdem: { ko: '스나이퍼 홀덤', en: "Sniper Hold'em", href: '/sniper-holdem', color: '#ff4f5e' },
  hit_stay: { ko: 'Hit,Stay', en: 'Hit,Stay', href: '/hit-stay', color: '#6f7dff' },
  time_auction: { ko: '시간 경매', en: 'Time Auction', href: '/time-auction', color: '#ff3b30' },
  mine_oblivion: { ko: '망각의 지뢰', en: 'Mine of Oblivion', href: '/mine-of-oblivion', color: '#ffb020' },
  gold_silver_bronze: { ko: '금은동', en: 'Gold Silver Bronze', href: '/gold-silver-bronze', color: '#f2c14e' },
  three_story_omok: { ko: '3층 오목', en: 'Three-Story Omok', href: '/three-story-omok', color: '#f5b83d' },
  choice_holdem: { ko: '초이스 홀덤', en: "Choice Hold'em", href: '/choice-holdem', color: '#4fe3c1' },
  three_doors: { ko: '3개의 문', en: 'Three Doors', href: '/three-doors', color: '#ffcf7a' },
  fog_slither: { ko: '안개 슬리더', en: 'Fog Slither', href: '/fog-slither', color: '#ffb547' },
  parking: { ko: '오늘의 주차장', en: 'Today’s Parking Lot', href: '/parking', color: '#ff4fd8' },
  puzzle_stage: { ko: '퍼즐스테이지', en: 'PUZZLSTAGE', href: '/puzzle-stage', color: '#a56bff' },
  ox_quiz: { ko: 'OX:실력과운', en: 'OX: Skill & Luck', href: '/ox-quiz', color: '#e4203a' },
  puzzle_half: { ko: '퍼즐하프', en: 'Puzzle Half', href: '/puzzle-half', color: '#ff6b57' },
  puzzle_cube: { ko: '퍼즐띵크 큐브', en: 'Puzzlthink Cube', href: '/puzzle-cube', color: '#3d8bff' },
  paint_it: { ko: 'Paint it', en: 'Paint it', href: '/paint-it', color: '#b06bff' },
  ice_delivery: { ko: '산타의 빙판 배달', en: "Santa's Ice Delivery", href: '/paint-it', color: '#ff5a5f' }, // over: old records still show its name
  puzzle_snug: { ko: '퍼즐 스너그', en: 'Puzzle Snug', href: '/puzzle-snug', color: '#b49bff' },
  mystery_sign: { ko: '미스터리 사인', en: 'Mystery Sign', href: '/mystery-sign', color: '#ff5bd6' },
  hidden_word: { ko: '히든 워드', en: 'Hidden Word', href: '/hidden-word', color: '#a8ef70' },
  hidden_word_plus: { ko: '히든 워드 확장판', en: 'Hidden Word: Expansion', href: '/hidden-word-plus', color: '#b79cff' },
  gradation: { ko: '그라데이션', en: 'Gradation', href: '/gradation', color: '#3fd67a' },
  equation_signal: { ko: '수식 신호등', en: 'Equation Traffic Light', href: '/equation-signal', color: '#b6e33a' },
  equation_tower: { ko: '수식의 탑', en: 'Tower of Equations', href: '/equation-tower', color: '#f08c5a' },
  point_omok: { ko: '포인트 오목', en: 'Point Gomoku', href: '/point-omok', color: '#ff5d8f' },
  merge2048: { ko: '2048', en: '2048', href: '/2048', color: '#ff8fa3' },
  magicswap: { ko: '마방진 스왑', en: 'Magic Square Swap', href: '/magic-square', color: '#e45bd6' },
  blockstack: { ko: '블록쌓기', en: 'Block Stack', href: '/block-stack', color: '#8b6cff' },
  blockglass: { ko: '블록쌓기 · 유리', en: 'Block Stack · Glass', href: '/block-stack-glass', color: '#5fd0ff' },
  binairo: { ko: '비나이로', en: 'Binairo', href: '/binairo', color: '#3f8cff' },
  onestroke: { ko: '한붓길', en: 'One Stroke', href: '/one-stroke', color: '#ff8a2b' },
  colorlink: { ko: '컬러 잇기', en: 'Color Link', href: '/color-link', color: '#21c2b5' },
  starbattle: { ko: '스타배틀', en: 'Star Battle', href: '/star-battle', color: '#ffc23d' },
  nurikabe: { ko: '누리카베', en: 'Nurikabe', href: '/nurikabe', color: '#8fe05a' },
  hitori: { ko: '히토리', en: 'Hitori', href: '/hitori', color: '#d977ff' },
  kenken: { ko: '켄켄', en: 'KenKen', href: '/kenken', color: '#f2e14a' },
  hexslither: { ko: '육각 슬리더링크', en: 'Hex Slitherlink', href: '/hex-slitherlink', color: '#9ad8ff' },
  lightup: { ko: '라이트업', en: 'Light Up', href: '/light-up', color: '#ffd45e' },
  kakuro: { ko: '카쿠로', en: 'Kakuro', href: '/kakuro', color: '#ff9a5c' },
  masyu: { ko: '마슈', en: 'Masyu', href: '/masyu', color: '#ff4d5e' },
  nonogram: { ko: '노노그램', en: 'Nonogram', href: '/nonogram', color: '#3fcf6a' },
  two_sided_poker: { ko: '양면포커', en: 'Two-Sided Poker', href: '/two-sided-poker', color: '#9b87ff' },
  monorail: { ko: '모노레일', en: 'Monorail', href: '/monorail', color: '#f3b64a' },
  four_three: { ko: '4인 3목', en: '4 Player 3 In a Row', href: '/four-three', color: '#ffb52e' },
  flip_omok: { ko: '뒤집기 오목', en: 'Flip Omok', href: '/flip-omok', color: '#3fb8ff' },
  nine_mens_morris: { ko: '나인 멘스 모리스', en: "Nine Men's Morris", href: '/nine-mens-morris', color: '#3ec9d6' },
  wallgo2: { ko: '벽바둑 II', en: 'Wall Go II', href: '/wallgo-2', color: '#e0283a' },
  slitherlink: { ko: '슬리더링크', en: 'Slitherlink', href: '/slitherlink', color: '#8f7cff' },
  gyulhap: { ko: '결합', en: 'Gyul! Hap!', href: '/gyulhap', color: '#ffcf3f' },
  indian_poker: { ko: '인디언 포커', en: 'Indian Poker', href: '/indian-poker', color: '#e6b94f' },
  wallgo: { ko: '벽바둑', en: 'Wall Go', href: '/wallgo', color: '#ff6b4a' },
  heavy13: { ko: '무거운 13', en: 'Heavy 13', href: '/heavy13', color: '#c9a061' },
  janggi: { ko: '십이장기', en: '12 Janggi', href: '/janggi', color: '#e8a33c' },
  russian_janggi: { ko: '러시아장기', en: 'Russian Janggi', href: '/russian-janggi', color: '#e2283c' },
  russian_roulette: { ko: '러시안 룰렛', en: 'Russian Roulette', href: '/russian-roulette', color: '#238ca8' },
  blind_gomoku: { ko: '블라인드 오목', en: 'Blind Gomoku', href: '/blind-gomoku', color: '#d39b2f' },
  laser_janggi: { ko: '레이저 장기', en: 'Laser Janggi', href: '/laser-janggi', color: '#28b9d7' },
  nemo_count: { ko: '네모 세기', en: 'Count the Rectangles', href: '/nemo-count', color: '#7d86a8' },
  black_white: { ko: '흑과 백', en: 'Black & White', href: '/black-white', color: '#9a9aa6' },
  black_white_2: { ko: '흑과 백 II', en: 'Black & White II', href: '/black-white-2', color: '#ef3340' },
  hexagon: { ko: '헥사곤', en: 'Hexagon', href: '/hexagon', color: '#e8b04a' },
  piggy_bank: { ko: '돼지 저금통', en: 'Piggy Bank', href: '/piggy-bank', color: '#e0a91c' },
  sudoku: { ko: '스도쿠', en: 'Sudoku', href: '/play', color: '#4b7bff' },
};

/** "러시아장기 AI 어려움" / "Russian Janggi · Hard AI" (Sudoku has no AI). */
export function clearLabel(game: GameId, locale: string) {
  const g = CERT_GAMES[game];
  if (locale === 'en') return game === 'sudoku' ? `${g.en} · Hard` : `${g.en} · Hard AI`;
  return game === 'sudoku' ? `${g.ko} 어려움` : `${g.ko} AI 어려움`;
}

/** A win that earns a certificate (same rule as the SQL function is_hard_clear). */
/** Games with a 어려움 AI (or 스도쿠 어려움): the ones whose clear gives a certificate and the x-{game} icon. */
export const HARD_GAMES: GameId[] = [
  'sniper_holdem', 'card_janggi', 'color_link_duel', 'gradation', 'point_omok', 'two_sided_poker', 'monorail', 'flip_omok', 'nine_mens_morris', 'wallgo2', 'indian_poker',
  'piggy_bank', 'black_white', 'black_white_2', 'laser_janggi', 'blind_gomoku', 'wallgo', 'russian_roulette', 'heavy13', 'janggi', 'russian_janggi', 'sudoku',
  'time_auction', 'mine_oblivion', 'gold_silver_bronze', 'choice_holdem', 'three_story_omok',
];

/** HIDDEN MISSION · ALL HARD: clears needed, out of HARD_GAMES (SQL mission_hard_need): all of them since 12/02. */
export const HARD_MISSION_NEED = 26;

/** HIDDEN MISSION · TOP 10: games you are 10th or better in, out of every ranking (SQL rank_mission_tick). */
export const RANK_MISSION_NEED = 30;

export function isHardClear(game: GameId, mode: string, result: string, detail: Record<string, unknown>) {
  // A game won with paid items (망각의 지뢰) certifies nothing (the SQL is_hard_clear says the same).
  if (result !== 'win' || detail.items) return false;
  const level = (detail.difficulty ?? detail.level) as string | undefined;
  return (mode === 'ai' && level === 'hard') || (game === 'sudoku' && mode === 'solo' && level === 'hard');
}

export const certPath = (locale: string, id: string) => `/${locale}/cert/${id}`;
export const certImagePath = (id: string, locale: string) => `/api/cert/${id}?l=${locale === 'en' ? 'en' : 'ko'}`;

/** Server-side lookup through the public REST endpoint (no session needed). */
export async function fetchCert(id: string): Promise<Cert | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hell = /^h[0-9a-f]{12}$/.test(id);
  if (!url || !key || (!hell && !/^[0-9a-f]{12}$/.test(id))) return null;
  try {
    const rows = await serverJson<Omit<Cert, 'tier'>[]>(`${url}/rest/v1/rpc/${hell ? 'hell_clear_cert' : 'hard_clear_cert'}`, {
      method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id }), next: { revalidate: 60 },
    });
    return rows?.[0] ? { ...rows[0], tier: hell ? 'hell' : 'hard' } : null;
  } catch { return null; }
}

export const formatClearDate = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000); // KST
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
};
