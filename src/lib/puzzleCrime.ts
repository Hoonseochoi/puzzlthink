// 퍼즐 크라임 (Puzzle Crime): PUZZLTHINK ORIGINAL's mobile-web escape / deduction series. One place for the series name, its
// episodes and the art under public/puzzle-crime, used by /puzzle-crime, the /originals hero and the home originals row.
// Who may play is not decided here: the play button asks the database (puzzle_crime_open(), see PuzzleCrimePlay).

export const PUZZLE_CRIME_PATH = '/puzzle-crime';
export const PUZZLE_CRIME_ART = '/puzzle-crime';

export const PUZZLE_CRIME_NAME = { ko: '퍼즐 크라임', en: 'Puzzle Crime' } as const;

export interface PuzzleCrimeSuspect { id: 'doha' | 'jaemin' | 'mikyung' | 'haneul' | 'no' | 'choi' | 'kim' | 'park' | 'son' | 'ahn'; ko: string; en: string; roleKo: string; roleEn: string }

export interface PuzzleCrimeEpisode {
  no: number;
  /** Route of the playable page, or null while the episode is still being written. */
  href: '/missing-study' | '/puzzle-mansion' | null;
  /** Shown in the series lists, the originals row and the case files. False while the episode is released dark (its
   *  page is reachable for early access but kept out of every list and of search). */
  listed: boolean;
  ko: { title: string; logline: string };
  en: { title: string; logline: string };
  minutes: string;
  /** People in the case file (the missing person first). */
  cast: PuzzleCrimeSuspect[];
}

const ALL_EPISODES: readonly PuzzleCrimeEpisode[] = [
  {
    no: 1,
    href: '/missing-study',
    listed: true,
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
    // dark until the owner opens it to every member: then true, plus a gameUpdates note
    listed: false,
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

/** The episodes the series shows (an episode released dark is left out until it is listed). */
export const PUZZLE_CRIME_EPISODES: readonly PuzzleCrimeEpisode[] = ALL_EPISODES.filter((e) => e.listed);
/** Every episode, listed or not (its own page reads its entry here). */
export const puzzleCrimeEpisode = (no: number) => ALL_EPISODES.find((e) => e.no === no);

export const castArt = (id: PuzzleCrimeSuspect['id']) => `${PUZZLE_CRIME_ART}/${id}.webp`;
