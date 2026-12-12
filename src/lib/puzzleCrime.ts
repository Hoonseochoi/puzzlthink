// 퍼즐 크라임 (Puzzle Crime): PUZZLTHINK ORIGINAL's mobile-web escape / deduction series. One place for the series name, its
// episodes and the art under public/puzzle-crime, used by /puzzle-crime, the /originals hero and the home originals row.
// Who may play is not decided here: the play button asks the database (puzzle_crime_open() for EP.1, ms_episode_open()
// for an episode with its own door, see PuzzleCrimePlay). `stage` only picks how an episode is shown.

export const PUZZLE_CRIME_PATH = '/puzzle-crime';
export const PUZZLE_CRIME_ART = '/puzzle-crime';

export const PUZZLE_CRIME_NAME = { ko: '퍼즐 크라임', en: 'Puzzle Crime' } as const;

export interface PuzzleCrimeSuspect { id: 'doha' | 'jaemin' | 'mikyung' | 'haneul' | 'no' | 'choi' | 'kim' | 'park' | 'son' | 'ahn'; ko: string; en: string; roleKo: string; roleEn: string }

export interface PuzzleCrimeEpisode {
  no: number;
  /** Route of the playable page, or null while the episode is still being written. */
  href: '/missing-study' | '/puzzle-mansion' | null;
  /** How the episode is shown, next to its server door (ms_episode_cfg):
   *  'dark'    in no list; its page is reachable but kept out of search
   *  'testing' listed with the 「테스트중」 and 「후원자 우선」 tags; its page stays out of search (owner 11/30: EP.2
   *            opens to its supporters and the owner first)
   *  'open'    listed like any episode */
  stage: 'dark' | 'testing' | 'open';
  /** Its own door on the server (ms_episode_open(id)); without one it follows the series door (puzzle_crime_open()). */
  door?: string;
  /** Opens after clearing this episode (its door at 'early' lets in members who finished it): a closed door says so. */
  after?: number;
  /** The case-file picture (public/, no text in it). */
  cover: { src: string; w: number; h: number; ko: string; en: string; /** object-position of the crop */ focus?: string };
  /** The tag on the first person of the cast (the missing person, the victim). */
  firstTag: { ko: string; en: string };
  ko: { title: string; logline: string };
  en: { title: string; logline: string };
  minutes: string;
  /** People in the case file (the missing person or the victim first). */
  cast: PuzzleCrimeSuspect[];
}

const ALL_EPISODES: readonly PuzzleCrimeEpisode[] = [
  {
    no: 1,
    href: '/missing-study',
    stage: 'open',
    cover: { src: '/puzzle-crime/study.webp', w: 720, h: 1080, ko: '불이 켜진 채 남겨진 퍼즐 작가의 서재', en: 'The puzzle author’s study, lamp still on' },
    firstTag: { ko: '실종', en: 'MISSING' },
    ko: {
      title: '사라진 퍼즐 작가의 서재',
      logline: '비 오는 밤, 바닷가 집에서 퍼즐 작가 윤도하가 사라졌다. 남은 건 잠긴 서재와 잠긴 휴대폰. 실종일까, 사고일까, 누군가의 짓일까.',
    },
    en: {
      title: "The Missing Puzzle Maker's Study",
      logline: 'On a rainy night, puzzle author Yun Doha vanished from his house by the sea. All that is left is a locked study and a locked phone. Did he leave, fall, or did someone make him disappear?',
    },
    minutes: '60–80',
    cast: [
      { id: 'doha', ko: '윤도하', en: 'Yun Doha', roleKo: '퍼즐 작가', roleEn: 'Puzzle author' },
      { id: 'jaemin', ko: '윤재민', en: 'Yun Jaemin', roleKo: '조카', roleEn: 'Nephew' },
      { id: 'mikyung', ko: '서미경', en: 'Seo Mikyung', roleKo: '편집장', roleEn: 'Editor-in-chief' },
      { id: 'haneul', ko: '강하늘', en: 'Kang Haneul', roleKo: '제자', roleEn: 'Protégée' },
      { id: 'no', ko: '노 씨', en: 'Mr. No', roleKo: '관리인', roleEn: 'Caretaker' },
    ],
  },
  {
    no: 2,
    href: '/puzzle-mansion',
    // owner 12/13: open to members who cleared EP.1 (ms_episode_cfg 'ep2' = 'early': supporters, EP.1 reviewers and
    // anyone who finished EP.1), in the Play app too; first-timers see 「EP.1 클리어 후 할 수 있어요」
    stage: 'open',
    door: 'ep2',
    after: 1,
    cover: { src: '/puzzle-mansion/bg/intro.webp', w: 720, h: 1280, ko: '눈 덮인 산중턱의 퍼즐 저택', en: 'The puzzle mansion on a snowy mountainside', focus: '50% 30%' },
    firstTag: { ko: '피해자', en: 'VICTIM' },
    ko: {
      title: '퍼즐 저택 살인사건',
      logline: '폭설로 길이 끊긴 산중턱의 퍼즐 저택에서 퍼즐그룹 최회장이 숨진 채 발견됐다. 경찰은 정오에야 온다. 방마다 퍼즐 자물쇠, 저택 사람 모두의 휴대폰, 그리고 세 시간.',
    },
    en: {
      title: 'Murder at the Puzzle Mansion',
      logline: 'Snow has cut off the puzzle mansion on the mountainside, and the head of the Puzzle Group lies dead in his bedroom. The police arrive at noon. A puzzle lock on every door, a phone for everyone in the house, and three hours.',
    },
    minutes: '80–100', // an estimate: set from play tests before it is listed
    cast: [
      { id: 'choi', ko: '최회장', en: 'Chairman Choi', roleKo: '퍼즐그룹 회장', roleEn: 'Head of the Puzzle Group' },
      { id: 'kim', ko: '김변호사', en: 'Lawyer Kim', roleKo: '고문변호사', roleEn: 'Family lawyer' },
      { id: 'park', ko: '박비서', en: 'Secretary Park', roleKo: '수행비서', roleEn: 'Secretary' },
      { id: 'son', ko: '최도련님', en: 'Young Master Choi', roleKo: '회장의 아들', roleEn: "The chairman's son" },
      { id: 'ahn', ko: '안가정부', en: 'Housekeeper Ahn', roleKo: '가정부', roleEn: 'Housekeeper' },
    ],
  },
];

/** The episodes the series shows (an episode released dark is left out). */
export const PUZZLE_CRIME_EPISODES: readonly PuzzleCrimeEpisode[] = ALL_EPISODES.filter((e) => e.stage !== 'dark');
/** Every episode, listed or not (its own page reads its entry here). */
export const puzzleCrimeEpisode = (no: number) => ALL_EPISODES.find((e) => e.no === no);

const EP2_CAST = new Set<PuzzleCrimeSuspect['id']>(['choi', 'kim', 'park', 'son', 'ahn']);
export const castArt = (id: PuzzleCrimeSuspect['id']) => (EP2_CAST.has(id) ? `/puzzle-mansion/characters/${id}/neutral.webp` : `${PUZZLE_CRIME_ART}/${id}.webp`);
