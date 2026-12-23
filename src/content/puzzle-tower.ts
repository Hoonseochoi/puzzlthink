// 퍼즐의 탑 game names for article text (the 개발 노트 and the 층별 구성 column), which is built at module load, outside
// a translator. Same names as the Common namespace (NAME_KEY in src/lib/puzzleTower/floors.ts); keep them in step.
import type { TowerGame } from '@/lib/puzzleTower/floors';

const NAMES: Record<TowerGame, [ko: string, en: string]> = {
  slitherlink: ['슬리더링크', 'Slitherlink'], nonogram: ['노노그램', 'Nonogram'], starbattle: ['스타배틀', 'Star Battle'],
  hexslither: ['육각 슬리더링크', 'Hex Slitherlink'], colorlink: ['컬러 잇기', 'Color Link'], onestroke: ['한붓길', 'One Stroke'],
  binairo: ['비나이로', 'Binairo'], masyu: ['마슈', 'Masyu'], nurikabe: ['누리카베', 'Nurikabe'], hitori: ['히토리', 'Hitori'],
  kenken: ['켄켄', 'KenKen'], lightup: ['라이트업', 'Light Up'], kakuro: ['카쿠로', 'Kakuro'], fog_slither: ['안개 슬리더', 'Fog Slither'],
  hidden_word: ['히든 워드', 'Hidden Word'], hidden_word_plus: ['히든 워드 확장판', 'Hidden Word: Expansion'],
  color_link_duel: ['컬러 링크', 'Color Link Duel'], wallgo2: ['벽바둑 II', 'Wall Go II'], hit_stay: ['Hit,Stay', 'Hit,Stay'],
  gyulhap: ['결합', 'Gyul! Hap!'], heavy13: ['무거운 13', 'Heavy 13'], equation_signal: ['수식 신호등', 'Equation Traffic Light'],
  nemo_count: ['네모 세기', 'Count the Rectangles'], proposition_go: ['명제 바둑', 'Proposition Go'], wallgo: ['벽바둑', 'Wall Go'],
  janggi: ['십이장기', '12 Janggi'], choice_holdem: ['초이스 홀덤', "Choice Hold'em"], equation_tower: ['수식의 탑', 'Tower of Equations'],
  three_story_omok: ['3층 오목', 'Three-Story Omok'], point_omok: ['포인트 오목', 'Point Gomoku'],
  three_doors: ['3개의 문', 'Three Doors'],
};

export const towerGameName = (g: TowerGame, loc: 'ko' | 'en') => NAMES[g][loc === 'en' ? 1 : 0];
