// 퍼즐스테이지의 음반 선반. 곡은 오너가 계속 만들어 주시니, 음반 한 장을 더하는 건 이 네 가지면 끝이에요.
//   1. public/audio/puzzle-stage/<id>.m4a 에 곡을 넣고
//   2. node scripts/stage/cover.mjs <자켓 원본.png> <id> 로 자켓을 뽑고
//      이어서 node scripts/stage/og.mjs 로 링크 미리보기 그림을 굽고
//   3. node scripts/stage/preview.mjs <id> <시작 초> <길이 초> 로 미리듣기를 자르고 (후렴의 마디 첫 박부터)
//   4. charts/<id>.ts 에 채보를 쓰고 여기 SONGS 에 한 줄 더해요.
import { compile, type Chart, type Grid, type Note, type Tempo } from './chart';
import { orangeSummer } from './charts/orange-summer';
import { ourGalaxy } from './charts/our-galaxy';
import { puzzlePanic } from './charts/puzzle-panic';
import { kingsGambit } from './charts/kings-gambit';
import { stageNeverEnd } from './charts/stage-never-end';
import { knockKnock } from './charts/knock-knock';
import { rideTheLight } from './charts/ride-the-light';
import { glassViolin } from './charts/glass-violin';
import { theDuel } from './charts/the-duel';
import { onlyYou, onlyYouTempo } from './charts/only-you';
import { cleverFool, cleverFoolTempo } from './charts/clever-fool';
import { blueSky, blueSkyTempo } from './charts/blue-sky';
import { goldenFloor, goldenFloorTempo } from './charts/golden-floor';
import { sunlight } from './charts/sunlight';
import { bellOfDestiny } from './charts/bell-of-destiny';
import { rhapsody, rhapsodyTempo } from './charts/rhapsody';
import { stardustPromise, stardustPromiseTempo } from './charts/stardust-promise';
import { PRACTICE_BARS, practice } from './charts/practice';
import { velocityOfHammer } from './charts/velocity-of-hammer';

export const DIFFS = ['easy', 'normal', 'hard'] as const;
export type Diff = (typeof DIFFS)[number];
export const DIFF_KO: Record<Diff, string> = { easy: '쉬움', normal: '중간', hard: '어려움' };
export const DIFF_EN: Record<Diff, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

export type Song = {
  id: string;
  /** 음반 번호 (선반에 찍혀요) */
  no: number;
  /** 자켓에 적힌 원래 제목이 다른 글자일 때 (일본어). 수록곡 목록에서 곡 이름 아래에 한 번 적어요 */
  original?: string;
  ko: { title: string; genre: string };
  en: { title: string; genre: string };
  bpm: number;
  /** 첫 마디 첫 박이 몇 초에 오는지 (파일 첫 샘플 기준) */
  offset: number;
  /** 소리가 마디와 조금 다른 격자에 붙어 나오는 곡만: 노트와 박자 선을 그 격자의 가장 가까운 칸에 맞춰요 */
  grid?: Grid;
  /** 빠르기가 흔들리는 곡만: 마디마다 첫 박이 몇 초에 오는지. 노트와 박자 선이 이걸 따라가고, 이때 bpm 은 평균, offset 은 첫 값이에요 */
  tempo?: Tempo;
  /** 곡의 중간부터 틀 때, 몇 초부터인지 (연습만 써요) */
  from?: number;
  /** 소리가 끝나는 때 (초): 결과 화면이 여기서 떠요 */
  until: number;
  /** 파일 전체 길이 (초) */
  length: number;
  /** AI 생성 표기 */
  made: string;
  /** 곡을 보내 주신 분: 참여 번호와 퍼즐띵 닉네임 ('#1 닉네임'). 자켓, 곡 이름 아래, 인기차트, 결과에 태그로 나와요. 우리가 만든 곡이면 비워 둬요 */
  by?: string;
  /** 자켓 그림을 뽑아 뒀는지 (public/puzzle-stage/<id>*.webp). 아직이면 false: 음반 색으로만 채워요 */
  cover: boolean;
  /** 자켓에서 뽑은 색. 밝은 화면: sky·paper·sand 는 위에서 아래로 깔리는 바탕, ink·sub 는 글자, main 은 버튼, cool·soft 는 작은 버튼의 글자와 바탕. 어두운 무대: stage 는 바탕, line 은 치는 선, neon 은 레일과 노트 테두리 (여섯 자리 색으로) */
  art: Record<'sky' | 'paper' | 'sand' | 'ink' | 'sub' | 'main' | 'cool' | 'soft' | 'stage' | 'line' | 'neon', string>;
  /** 줄은 셋 다 네 줄. 난이도의 틀과 별점은 level.ts 가 정해요 */
  charts: Partial<Record<Diff, Chart>>;
};

export const SONGS: readonly Song[] = [
  {
    id: 'orange-summer',
    no: 1,
    ko: { title: 'Orange Summer', genre: '신스팝' },
    en: { title: 'Orange Summer', genre: 'Synth-pop' },
    bpm: 132,
    offset: 0.0565,
    until: 178.9,
    length: 181.81,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#d8effa', paper: '#fff6e6', sand: '#ffe6cf', ink: '#3b1f12', sub: '#7a4f3c', main: '#c94205', cool: '#0b5f85', soft: '#e3f3fb', stage: '#0d1c28', line: '#ff9a3d', neon: '#35c8ff' },
    charts: orangeSummer,
  },
  {
    id: 'velocity-of-hammer',
    no: 2,
    ko: { title: 'Velocity of Hammer', genre: '피아노 드럼앤베이스' },
    en: { title: 'Velocity of Hammer', genre: 'Piano drum and bass' },
    bpm: 170,
    offset: 0.0475,
    until: 176.8,
    length: 180.27,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#d3f4f6', paper: '#fdf3f9', sand: '#ffdcee', ink: '#1b1420', sub: '#5f4a5c', main: '#c4006e', cool: '#006a78', soft: '#e0f5f7', stage: '#0a0a12', line: '#ff2fa0', neon: '#1fe5ee' },
    charts: velocityOfHammer,
  },
  {
    id: 'our-galaxy',
    no: 3,
    ko: { title: 'Our Galaxy', genre: '스페이스 댄스팝' },
    en: { title: 'Our Galaxy', genre: 'Space dance-pop' },
    bpm: 174.05,
    offset: 1.1788,
    grid: { bpm: 170, at: 0.0547 },
    until: 178.4,
    length: 181.63,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#dfe0ff', paper: '#faf3ff', sand: '#ffe3f4', ink: '#1d1440', sub: '#5a4d80', main: '#6d3fd1', cool: '#3a4bb0', soft: '#e8eaff', stage: '#0c0a24', line: '#ff9be6', neon: '#a48bff' },
    charts: ourGalaxy,
  },
  {
    id: 'puzzle-panic',
    no: 4,
    ko: { title: 'Puzzle Panic', genre: '피아노 하드코어' },
    en: { title: 'Puzzle Panic', genre: 'Piano hardcore' },
    bpm: 180,
    offset: 0.0597,
    until: 151,
    length: 153.08,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#e4e3ec', paper: '#fbf7f9', sand: '#ffdbe1', ink: '#17131c', sub: '#5a4f5e', main: '#c4102f', cool: '#474a78', soft: '#ececf4', stage: '#0a0709', line: '#ff2b4a', neon: '#ff5a6e' },
    charts: puzzlePanic,
  },
  {
    id: 'kings-gambit',
    no: 5,
    ko: { title: 'King’s Gambit', genre: '피아노 스피드코어' },
    en: { title: 'King’s Gambit', genre: 'Piano speedcore' },
    bpm: 210,
    offset: 0.0711,
    until: 149,
    length: 152.74,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#dbe8f6', paper: '#f6fafe', sand: '#d3e9ff', ink: '#0d1626', sub: '#475469', main: '#0b62c4', cool: '#33507e', soft: '#e8eff8', stage: '#05080f', line: '#1f9dff', neon: '#5cc4ff' },
    charts: kingsGambit,
  },
  {
    id: 'stage-never-end',
    no: 6,
    ko: { title: 'Stage Never End', genre: '걸스 록 밴드' },
    en: { title: 'Stage Never End', genre: 'Girls’ band rock' },
    bpm: 184,
    offset: 0.0659,
    until: 149.9,
    length: 152.29,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#ebdcf7', paper: '#fdf5fb', sand: '#ffdcf0', ink: '#1c1230', sub: '#5d4b74', main: '#b0148c', cool: '#5b3bb0', soft: '#f0e8fb', stage: '#0b0716', line: '#ff4fc8', neon: '#a66bff' },
    charts: stageNeverEnd,
  },
  {
    id: 'knock-knock',
    no: 7,
    ko: { title: 'Knock Knock', genre: '걸그룹 댄스 팝' },
    en: { title: 'Knock Knock', genre: 'Girl-group dance pop' },
    bpm: 100,
    offset: 0.0811,
    until: 178.4,
    length: 181.24,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#fbdfec', paper: '#fff7fa', sand: '#d9f1e7', ink: '#2a1322', sub: '#6d4a60', main: '#c4286a', cool: '#23705c', soft: '#e3f4ed', stage: '#130a13', line: '#ff8dbd', neon: '#86e4c6' },
    charts: knockKnock,
  },
  {
    id: 'ride-the-light',
    no: 8,
    ko: { title: '눈부신 빛을 타고', genre: '겨울 댄스 팝' },
    en: { title: 'Ride the Light', genre: 'Winter dance pop' },
    bpm: 140,
    offset: 0.0905,
    until: 172,
    length: 175.83,
    made: 'Google Gemini',
    by: '#1 클로버🍀',
    cover: true,
    art: { sky: '#d8e7ff', paper: '#f7faff', sand: '#ffe2ef', ink: '#101c3c', sub: '#46557a', main: '#3956cf', cool: '#a1306f', soft: '#e6eeff', stage: '#070d1f', line: '#ffa9d4', neon: '#8fd0ff' },
    charts: rideTheLight,
  },
  {
    id: 'glass-violin',
    no: 9,
    ko: { title: 'Glass Violin', genre: '바이올린 크로스오버' },
    en: { title: 'Glass Violin', genre: 'Violin crossover' },
    bpm: 160,
    offset: 0.0373,
    until: 154.9,
    length: 157.33,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#d9def2', paper: '#f7f8fd', sand: '#e7e2f6', ink: '#11152f', sub: '#4b5276', main: '#4a3f9f', cool: '#2c5c86', soft: '#e8ebf8', stage: '#060916', line: '#e4ebff', neon: '#8b9dff' },
    charts: glassViolin,
  },
  {
    id: 'the-duel',
    no: 10,
    ko: { title: 'The Duel', genre: '바이올린 배틀' },
    en: { title: 'The Duel', genre: 'Violin battle' },
    bpm: 172,
    offset: 0.0887,
    until: 173.3,
    length: 175.83,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#f3d6df', paper: '#fdf7fa', sand: '#d9e2fa', ink: '#1f0f22', sub: '#644a63', main: '#a3123c', cool: '#2a4fb0', soft: '#f7e6ec', stage: '#0c0612', line: '#ff5c86', neon: '#6f9bff' },
    charts: theDuel,
  },
  {
    id: 'only-you',
    no: 11,
    ko: { title: '너만 보여', genre: '재지 팝 R&B' },
    en: { title: 'Only You', genre: 'Jazzy pop R&B' },
    bpm: 112,
    offset: onlyYouTempo.bars[0],
    tempo: onlyYouTempo,
    until: 118.6,
    length: 120.84,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#fbdde3', paper: '#fff8f4', sand: '#e3f0e2', ink: '#33161d', sub: '#75505a', main: '#bf2f5c', cool: '#2f6b5a', soft: '#e7f3ec', stage: '#140a0e', line: '#ffb3c6', neon: '#a8e0c4' },
    charts: onlyYou,
  },
  {
    id: 'clever-fool',
    no: 12,
    ko: { title: 'Clever Fool', genre: '펑키 재즈 팝' },
    en: { title: 'Clever Fool', genre: 'Funky jazz pop' },
    bpm: 120,
    offset: cleverFoolTempo.bars[0],
    tempo: cleverFoolTempo,
    until: 118.8,
    length: 121.4,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#f3cfe0', paper: '#fff6f2', sand: '#f6e3c4', ink: '#2e0f22', sub: '#75465f', main: '#a81e62', cool: '#1f6672', soft: '#fbe9ee', stage: '#160611', line: '#ff8fc0', neon: '#ffd98a' },
    charts: cleverFool,
  },
  {
    id: 'blue-sky',
    no: 13,
    original: '青い空へ走れ',
    ko: { title: '푸른 하늘로 달려', genre: 'J팝 걸밴드 록' },
    en: { title: 'Run to the Blue Sky', genre: 'J-pop girl band rock' },
    bpm: 186,
    offset: blueSkyTempo.bars[0],
    tempo: blueSkyTempo,
    until: 149.2,
    length: 151.3,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#b9dcfb', paper: '#f5fbff', sand: '#ffeccd', ink: '#0d2340', sub: '#45607f', main: '#0f62c4', cool: '#0a6f78', soft: '#e0f3f7', stage: '#04122a', line: '#4fe3e6', neon: '#ffd257' },
    charts: blueSky,
  },
  {
    id: 'golden-floor',
    no: 14,
    ko: { title: '골든 플로어', genre: '펑키 디스코 팝' },
    en: { title: 'Golden Floor', genre: 'Funky disco pop' },
    bpm: 111,
    offset: goldenFloorTempo.bars[0],
    tempo: goldenFloorTempo,
    until: 161,
    length: 163.4,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#f6d88f', paper: '#fffaf0', sand: '#f0d3d3', ink: '#2c0e1c', sub: '#6b4650', main: '#8f1539', cool: '#6a4300', soft: '#fdf0d2', stage: '#170913', line: '#ffcb57', neon: '#e39bff' },
    charts: goldenFloor,
  },
  {
    id: 'sunlight',
    no: 15,
    ko: { title: '선라이트', genre: '화창한 댄스 팝' },
    en: { title: 'Sunlight', genre: 'Sunny dance pop' },
    bpm: 110,
    offset: 0.47,
    until: 118.9,
    length: 121.6,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#bfe6f5', paper: '#fffef4', sand: '#ffe9a8', ink: '#12323a', sub: '#48656b', main: '#0b6f75', cool: '#a8265f', soft: '#fdf1c6', stage: '#07191d', line: '#ffe066', neon: '#5fe6d2' },
    charts: sunlight,
  },
  {
    id: 'bell-of-destiny',
    no: 16,
    original: '運命の鐘が鳴る',
    ko: { title: '운명의 종이 울린다', genre: 'J팝 아이돌 록' },
    en: { title: 'Bell of Destiny', genre: 'J-pop idol rock' },
    bpm: 172,
    offset: 0.151,
    until: 156.8,
    length: 159.01,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#d9c9f6', paper: '#fffaf4', sand: '#ffe3c9', ink: '#24123a', sub: '#5f4f78', main: '#7b2c8c', cool: '#0b6e63', soft: '#f1e8fa', stage: '#140a24', line: '#ffd36b', neon: '#5fe8cf' },
    charts: bellOfDestiny,
  },
  {
    id: 'rhapsody',
    no: 17,
    original: '君と僕のラプソディ',
    ko: { title: '너와 나의 랩소디', genre: 'J팝 댄스 록' },
    en: { title: 'Our Rhapsody', genre: 'J-pop dance rock' },
    bpm: 124,
    offset: rhapsodyTempo.bars[0],
    tempo: rhapsodyTempo,
    until: 177,
    length: 179.4,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#c3cbfb', paper: '#fff6fa', sand: '#ffdcea', ink: '#1a1645', sub: '#575488', main: '#b02a78', cool: '#3a45b8', soft: '#eceafe', stage: '#0b0a2a', line: '#ff9fd0', neon: '#62c8ff' },
    charts: rhapsody,
  },
  {
    id: 'stardust-promise',
    no: 18,
    original: '星屑の約束',
    ko: { title: '별가루의 약속', genre: 'J팝 감성 록' },
    en: { title: 'Stardust Promise', genre: 'Lyrical J-pop rock' },
    bpm: 120,
    offset: stardustPromiseTempo.bars[0],
    tempo: stardustPromiseTempo,
    until: 178.4,
    length: 180.4,
    made: 'Google Gemini',
    cover: true,
    art: { sky: '#bfdfe3', paper: '#fffdf4', sand: '#f7ead0', ink: '#0b2430', sub: '#456069', main: '#0d696c', cool: '#5b3fa0', soft: '#e3f1f1', stage: '#051824', line: '#ffdf9a', neon: '#a79bff' },
    charts: stardustPromise,
  },
];

/** 선반·전체 음반·랭킹·기록실에서 보여 주는 순서: 11번부터는 새 음반이 앞이고, 처음 열 장은 번호대로예요 (오너 01/01). 위의 SONGS 차례는 그대로 둬요: 연습, 채보 넣기, 보상이 그 차례를 써요. */
export const SHELF: readonly Song[] = [...SONGS.filter((s) => s.no > 10).sort((a, b) => b.no - a.no), ...SONGS.filter((s) => s.no <= 10)];
export const songById = (id: string) => SONGS.find((s) => s.id === id) ?? null;
/** m 640 · s 240 · bg 무대 바닥 */
export const coverUrl = (song: Song, size: 'm' | 's' | 'bg') => `/puzzle-stage/${song.id}${size === 'm' ? '' : `-${size}`}.webp`;
/** 첫 화면에서 들려주는 20초 토막 */
export const previewUrl = (song: Song) => `/audio/puzzle-stage/${song.id}-p.m4a`;
export const audioUrl = (song: Song) => `/audio/puzzle-stage/${song.id}.m4a`;

/** Notes of one album at one difficulty, compiled once. No chart yet = an empty list. */
const cache = new Map<string, Note[]>();
export function notesOf(song: Song, diff: Diff): Note[] {
  const key = `${song.id}:${song.from ?? 0}:${diff}`, chart = song.charts[diff];
  let n = cache.get(key);
  if (!n) { n = chart ? compile(chart, song.bpm, song.offset, song.grid, song.tempo) : []; cache.set(key, n); }
  return n;
}
/** One bar, in seconds (the fever lasts a number of bars). A song whose tempo breathes: its average bar, here and on the server alike. */
export const barSeconds = (song: Song) => (60 / song.bpm) * 4;

/** 몇 마디가 몇 초에 시작하는지. */
const barAt = (song: Song, bar: number) => song.offset + (bar - 1) * barSeconds(song);
/** 15초 연습: 01번 곡의 후렴 한 토막. 선반에는 없고, 난이도는 쉬움 하나예요. */
export const PRACTICE: Song = { ...SONGS[0], from: barAt(SONGS[0], PRACTICE_BARS.first - 1.5), until: barAt(SONGS[0], PRACTICE_BARS.after) + 0.2, charts: { easy: practice } };
/** 연습에서 지금 알려 줄 것: 0 치기 · 1 누르고 있기 · 2 튕기기 · 3 옮겨 가기 · 4 섞어 치기. 그 돌이 보이기 시작할 때 바꿔요. */
export const practiceStep = (t: number) => PRACTICE_BARS.steps.filter((bar) => t >= barAt(PRACTICE, bar - 0.8)).length;
/** 튕김돌이나 흐름돌이 나오는 채보인지. */
export const hasMoves = (song: Song, diff: Diff) => notesOf(song, diff).some((n) => n.kind === 'flick' || n.kind === 'slide');
