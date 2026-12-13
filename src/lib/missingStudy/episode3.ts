// 퍼즐 크라임 EP.3 (draft, owner only): the public part, what the browser ships. The people, the locks (ids, titles,
// what must be open first) and the story clock of each step. Nothing here answers anything: every card, line, board
// and code comes from the server (the private episode3.secret.ts → ep3-seed.sql, see scripts/missing-study), sent
// only as the run reaches it. The repo is public.
import type { Character, EpisodeBase, Ep3LockId, LockSpec } from './types';

export const EPISODE3_ID = 'ep3';

export const CHARACTERS3: Character[] = [
  { id: 'serin', name: '차세린', role: '모아랩스 대표', age: 39, blurb: '새벽에 요트에서 사라진 사람.', color: '#9b7bd8', suspect: false },
  { id: 'jaeyoon', name: '오재윤', role: '남편 · 요트 주인', age: 42, blurb: '그날 밤 같은 선실에 있었다.', color: '#3d7bd6', suspect: true },
  { id: 'hyunji', name: '마현지', role: '투자사 심사역', age: 36, blurb: '모아랩스에 돈을 넣은 사람.', color: '#c9573c', suspect: true },
  { id: 'minhyuk', name: '류민혁', role: 'CTO · 공동창업자', age: 41, blurb: '모아를 함께 만든 사람.', color: '#4a8a6a', suspect: true },
  { id: 'gibeom', name: '탁기범', role: '선장', age: 56, blurb: '벨라호를 몰았다.', color: '#8a6a3c', suspect: true },
  { id: 'narae', name: '채나래', role: '비서실장', age: 29, blurb: '대표의 일정을 쥔 사람.', color: '#6a6fd8', suspect: true },
  { id: 'seoyun', name: '강서윤', role: '경위 · 파트너', age: 34, blurb: '현장을 맡은 형사.', color: '#3c9aa8', suspect: false },
  { id: 'moa', name: '모아', role: 'AI 비서', blurb: '대표의 폰 속 비서.', color: '#58c8e8', suspect: false },
];

const L = (l: Omit<LockSpec, 'id'> & { id: Ep3LockId }): LockSpec => l;

/** The steps, in the order the desk shows them. Look locks open as soon as what they need is met. */
export const LOCKS3: LockSpec[] = [
  L({ id: 'door', kind: 'look', title: '세린 폰 이미지 뜨기', prompt: '증거 봉투 1 · 분석 대기. 케이블을 꽂고 폰의 사본을 떠요.', requires: [] }),
  L({ id: 'serin-phone', kind: 'digits', length: 6, title: '세린 폰 잠금', prompt: '잠금 화면', requires: ['door'], near: ['lock-screen', 'lock-medical'], puzzle: true, freeHints: 1, wrongMs: 0 }),
  L({ id: 'board-1', kind: 'board', title: '시간대별 행적', prompt: '세린의 마지막 한 시간을 한 줄로', requires: ['serin-phone'], puzzle: true, freeHints: 1, wrongMs: 0, from: 'serin-phone' }),
  L({ id: 'monday', kind: 'match', title: '일정 정리', prompt: '이모지 한 글자로 적힌 일정', requires: ['board-1'], puzzle: true, freeHints: 1, wrongMs: 0, from: 'board-1' }),
  L({ id: 'hidden-album', kind: 'digits', length: 6, title: '숨긴 앨범', prompt: '사진 앱 · 숨김', requires: ['monday'], puzzle: true, freeHints: 1, wrongMs: 0 }),
  L({ id: 'clutch', kind: 'choice', title: '클러치 사진 견주기', prompt: '두 사진 사이에 달라진 것 하나', requires: ['serin-phone'], puzzle: true, optional: true, freeHints: 1, wrongMs: 0, from: 'serin-phone' }),
  L({ id: 'call-jaeyoon', kind: 'look', title: '재윤 영상 통화', prompt: '서윤이 남편과 영상 통화를 연결해요.', requires: ['hidden-album'] }),
  L({ id: 'act1-end', kind: 'look', title: '1막 정리', prompt: '오전에 찾은 것을 서윤과 맞춰 봐요.', requires: ['board-1', 'hidden-album', 'monday', 'call-jaeyoon'] }),
  // Act 2, by plain names: the desk shows what each step is called once the server sends it (Ep3Reveal.steps). A
  // requirement may be a line of a statement broken (h1, g1, m2…), which the server's ms_met knows.
  ...([
    ['s2-00', 'look', ['act1-end']],
    ['s2-01', 'form', ['s2-00']],
    ['s2-02', 'digits', ['s2-01'], 4],
    ['s2-03', 'form', ['s2-02', 'h1']],
    ['s2-04', 'slide', ['s2-03']],
    ['s2-05', 'look', ['s2-04']],
    ['s2-06', 'pattern', ['s2-05']],
    ['s2-07', 'board', ['s2-06']],
    ['s2-08', 'digits', ['s2-07'], 4],
    ['s2-09', 'form', ['s2-08'], undefined, true],
    ['s2-10', 'form', ['s2-08', 'g1']],
    ['s2-11', 'slide', ['s2-10']],
    ['s2-12', 'form', ['s2-11', 'm2'], undefined, true],
    ['act2-end', 'look', ['s2-07', 's2-11', 'h2', 'g1', 'm2']],
  ] as Step3[]).map(([id, kind, requires, length, optional], i) => plain(2, i, id === 'act2-end' ? '2막 정리' : '', id, kind, requires, length, optional)),
  // Act 3: d1–d3 and n1–n3 are lines of the last two statements
  ...([
    ['s3-00', 'look', ['act2-end']],
    ['s3-01', 'form', ['s3-00']],
    ['s3-02', 'form', ['s3-01']],
    ['s3-03', 'digits', ['s3-02'], 4],
    ['s3-04', 'digits', ['s3-03'], 4],
    ['s3-05', 'board', ['s3-04']],
    ['s3-06', 'look', ['s3-05', 'd1', 'd2', 'd3']],
    ['s3-07', 'form', ['s3-06']],
    ['s3-08', 'look', ['s3-07']],
    ['s3-09', 'form', ['s3-08']],
    ['s3-10', 'form', ['s3-09']],
    ['s3-11', 'form', ['s3-10'], undefined, true],
    ['s3-12', 'look', ['s3-10', 'n1', 'n2', 'n3']],
    ['s3-13', 'digits', ['s3-12'], 4, true],
  ] as Step3[]).map(([id, kind, requires, length, optional], i) => plain(3, i, '', id, kind, requires, length, optional)),
];
type Step3 = [Ep3LockId, LockSpec['kind'], string[], number?, boolean?];
function plain(act: number, i: number, title: string, id: Ep3LockId, kind: LockSpec['kind'], requires: string[], length?: number, optional?: boolean): LockSpec {
  return L({ id, kind, requires, title: title || `${act}막 · ${i}`, prompt: '', ...(length ? { length } : {}),
    ...(kind === 'look' ? {} : { puzzle: true, freeHints: 1, wrongMs: 0, optional }) });
}

/** The act a step belongs to, and the acts' names. */
export const ACT_TITLES3: Record<number, string> = { 1: '사라진 대표', 2: '검수팀', 3: '잠들지 않는 비서' };
export const actOf3 = (id: Ep3LockId) => (id.startsWith('s3-') ? 3 : id.startsWith('s2-') || id === 'act2-end' ? 2 : 1);

/** The story clock when each step starts (01-17). */
/** The intro's picture per page (under public/sleepless/), then the room the questioning happens in. */
export const INTRO_ART3 = ['sb/cold-open-stern', 'sb/dawn-0641', 'bg/lab'] as const;
export const INTERROGATION_ART3 = '/sleepless/bg/interrogation.webp';

export const CLOCK3: Partial<Record<Ep3LockId, string>> = {
  door: '09:00', 'serin-phone': '09:02', 'board-1': '09:50', monday: '10:20', 'hidden-album': '10:50', clutch: '10:55', 'call-jaeyoon': '11:00', 'act1-end': '12:00',
  's2-00': '13:00', 's2-01': '13:30', 's2-02': '15:00', 's2-03': '15:30', 's2-04': '16:00', 's2-05': '16:30', 's2-06': '16:40', 's2-07': '17:00',
  's2-08': '17:20', 's2-09': '17:40', 's2-10': '18:00', 's2-11': '18:20', 's2-12': '18:40', 'act2-end': '19:00',
  's3-00': '20:00', 's3-01': '20:15', 's3-02': '20:30', 's3-03': '20:40', 's3-04': '20:50', 's3-05': '21:20', 's3-06': '22:30',
  's3-07': '22:40', 's3-08': '22:50', 's3-09': '23:05', 's3-10': '23:25', 's3-11': '23:30', 's3-12': '23:40', 's3-13': '23:55',
};

export type Episode3 = EpisodeBase;

export const EPISODE3: Episode3 = {
  id: EPISODE3_ID,
  title: '잠들지 않는 비서',
  startTokens: 2,
  characters: CHARACTERS3,
  letter: {
    postmark: '남해경찰청 과학수사 분석실',
    from: '강서윤 경위',
    body: [
      '1월 17일 새벽, 남해 앞바다. 요트 벨라호에서 모아랩스 대표 차세린이 사라졌어요.',
      '해경은 새벽부터 바다를 뒤지고 있어요. 배에 탔던 다섯 사람의 폰은 증거 봉투에 담겨 분석실로 왔어요.',
      '오늘 처음 출근한 분석관, 당신의 책상 위에 봉투 여섯 개가 놓여 있어요.',
    ],
    ps: '분석관님, 첫 사건 축하해. 대표가 사라진 지 일곱 시간이야. 바다는 해경이 뒤지고, 우린 폰을 뒤져.',
  },
  locks: LOCKS3,
  clues: [],
  // the 진술 hints: the first tier is free, as on every lock (flow N3)
  hintFree: { testimony: 1 },
};
