// 고수 칼럼 (category 'players'): the ranker play-analysis articles under /devlog/<slug>, for the home's 「고수들의 비법」
// banner and the subject popup. Kept dependency-free so the home page never pulls in the article registry.
// Which player each column is about is not in the repo: the database's column_subjects table holds that.

export type PlayerColumn = {
  slug: string;
  /** As on the rankings: the default stone's colour when the database has not answered. */
  nickname: string;
  ko: { game: string; title: string };
  en: { game: string; title: string };
  /** A tribute to a feat (not a play analysis): the subject popup says so. */
  tribute?: boolean;
  /** Where it is read, when it is not /devlog/<slug>. */
  path?: string;
  /** The popup's badge, when it is not 「고수들의 비법」. */
  badge?: { ko: string; en: string };
};

/** The hub article that lists every column. */
export const MASTERS_HUB_SLUG = 'masters-secrets';

export const PLAYER_COLUMNS: PlayerColumn[] = [
  { slug: 'caramel-tower-100', nickname: '카라멜', tribute: true, ko: { game: '퍼즐의 탑 100층 일곱 번째 정복', title: '카라멜님의 퍼즐의 탑 100층' }, en: { game: 'Seventh to clear Puzzle Tower floor 100', title: "카라멜's Puzzle Tower, floor 100" } },
  { slug: 'candinable-tower-100', nickname: '캔디너블', tribute: true, ko: { game: '퍼즐의 탑 100층 여섯 번째 정복', title: '캔디너블님의 퍼즐의 탑 100층' }, en: { game: 'Sixth to clear Puzzle Tower floor 100', title: "캔디너블's Puzzle Tower, floor 100" } },
  { slug: 'hkr-clone-tower-100', nickname: '현경렬클론', tribute: true, ko: { game: '퍼즐의 탑 100층 다섯 번째 정복', title: '현경렬클론님의 퍼즐의 탑 100층' }, en: { game: 'Fifth to clear Puzzle Tower floor 100', title: "현경렬클론's Puzzle Tower, floor 100" } },
  { slug: 'daramjwi17-tower-100', nickname: '행복한 다람쥐17', tribute: true, ko: { game: '퍼즐의 탑 100층 네 번째 정복', title: '행복한 다람쥐17님의 퍼즐의 탑 100층' }, en: { game: 'Fourth to clear Puzzle Tower floor 100', title: "행복한 다람쥐17's Puzzle Tower, floor 100" } },
  { slug: 's0-0n-tower-100', nickname: 's0_0n', tribute: true, ko: { game: '퍼즐의 탑 100층 세 번째 정복', title: 's0_0n님의 퍼즐의 탑 100층' }, en: { game: 'Third to clear Puzzle Tower floor 100', title: "s0_0n's Puzzle Tower, floor 100" } },
  { slug: 'muna-tower-100', nickname: '무나', tribute: true, ko: { game: '퍼즐의 탑 100층 두 번째 정복', title: '무나님의 퍼즐의 탑 100층' }, en: { game: 'Second to clear Puzzle Tower floor 100', title: "무나's Puzzle Tower, floor 100" } },
  { slug: 'killer-tower-100', nickname: '킬러', tribute: true, ko: { game: '퍼즐의 탑 100층 첫 정복', title: '킬러님의 퍼즐의 탑 100층' }, en: { game: 'First to clear Puzzle Tower floor 100', title: "킬러's Puzzle Tower, floor 100" } },
  { slug: 'ranker-dd', nickname: 'DD', ko: { game: '안개 슬리더', title: 'DD님의 안개 슬리더 공략법' }, en: { game: 'Fog Slither', title: "DD's Fog Slither playbook" } },
  { slug: 'ranker-guat', nickname: '구앗', ko: { game: '슬리더링크·안개 슬리더', title: '구앗님의 슬리더링크·안개 슬리더 공략법' }, en: { game: 'Slitherlink & Fog Slither', title: "구앗's Slitherlink & Fog Slither playbook" } },
  { slug: 'ranker-simsimhan-panda95', nickname: '심심한 판다95', ko: { game: '슬리더링크', title: '심심한 판다95님의 슬리더링크 공략법' }, en: { game: 'Slitherlink', title: "심심한 판다95's Slitherlink playbook" } },
  { slug: 'ranker-goguma', nickname: '고구마말랭이', ko: { game: '스타배틀', title: '고구마말랭이님의 스타배틀 공략법' }, en: { game: 'Star Battle', title: "고구마말랭이's Star Battle playbook" } },
  { slug: 'ranker-geobuktokki', nickname: '거북토끼', ko: { game: '노노그램', title: '거북토끼님의 노노그램 공략법' }, en: { game: 'Nonogram', title: "거북토끼's Nonogram playbook" } },
  { slug: 'ranker-hamster29', nickname: '불쌍한 햄스터29', ko: { game: '누리카베·스타배틀·러시아장기', title: '불쌍한 햄스터29님의 누리카베·스타배틀·러시아장기 공략법' }, en: { game: 'Nurikabe, Star Battle & Russian Janggi', title: "불쌍한 햄스터29's Nurikabe, Star Battle & Russian Janggi playbook" } },
  { slug: 'ranker-xogh', nickname: 'Xogh', ko: { game: '비나이로·마슈·라이트업', title: 'Xogh님의 비나이로·마슈·라이트업 공략법' }, en: { game: 'Binairo, Masyu & Light Up', title: "Xogh's Binairo, Masyu & Light Up playbook" } },
  { slug: 'ranker-jorilli', nickname: '조릴리', ko: { game: '컬러링크', title: '조릴리님의 컬러링크 공략법' }, en: { game: 'Color Link', title: "조릴리's Color Link playbook" } },
  { slug: 'ranker-killer', nickname: '킬러', ko: { game: '퍼즐의 탑·매우 어려움 AI', title: '킬러님의 공략법' }, en: { game: 'Puzzle Tower & the hardest AIs', title: "킬러's playbook" } },
  { slug: 'ranker-baksudal', nickname: '박수달', ko: { game: '벽바둑2', title: '박수달님의 벽바둑2 공략법' }, en: { game: 'Wall Go 2', title: "박수달's Wall Go 2 playbook" } },
];

/** How many different players have a playbook (a player can have more than one column; a tribute alone is not a playbook). */
export const PLAYER_COUNT = new Set(PLAYER_COLUMNS.filter((c) => !c.tribute).map((c) => c.nickname)).size;

/**
 * The 3개의 문 data column thanks its top three (column_subjects td-runs-1st / -2nd / -3rd, TdCheers.tsx). Only for their
 * popup, so not in the banner, the hub or PLAYER_COUNT. `nickname` is what the popup says when the database has no name.
 */
const FEAT_COLUMNS: PlayerColumn[] = [1, 2, 3].map((place) => ({
  slug: `td-runs-${['1st', '2nd', '3rd'][place - 1]}`, nickname: `${place}등`, tribute: true, path: '/game-theory/three-doors-real-runs',
  badge: { ko: `3개의 문 ${place}등`, en: `THREE DOORS NO. ${place}` },
  ko: { game: '3개의 문', title: '3개의 문 실제 기록 13,961판' }, en: { game: 'Three Doors', title: 'Three Doors in 13,961 real runs' },
}));

/** The column a subject popup announces, wherever it is. */
export const subjectColumn = (slug: string) => playerColumn(slug) ?? FEAT_COLUMNS.find((c) => c.slug === slug) ?? null;
export const columnPath = (c: PlayerColumn) => c.path ?? `/devlog/${c.slug}`;

export const playerColumn = (slug: string) => PLAYER_COLUMNS.find((c) => c.slug === slug) ?? null;
