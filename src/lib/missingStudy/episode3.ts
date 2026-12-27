// 퍼즐 크라임 EP.3 (draft, owner only): the public part, what the browser ships. The people, the steps (ids, what must
// be open first) and the story clock of each one. Nothing here answers anything: every card, line, board, code and
// ending comes from the server (the private episode3.secret.ts → ep3-seed.sql, see scripts/missing-study), sent only
// as the run reaches it. The repo is public.
import type { Character, EpisodeBase, Ep3LockId, LockSpec } from './types';

export const EPISODE3_ID = 'ep3';

export const CHARACTERS3: Character[] = [
  { id: 'dogyeom', name: '백도겸', role: '출제위원장', age: 41, blurb: '자기 검수 책상 앞에서 죽은 사람.', color: '#2f6b4f', suspect: false },
  { id: 'yoonjae', name: '도윤재', role: '결승 진출자 · 약사', age: 29, blurb: '결승을 하루 앞둔 선수.', color: '#3d6bd6', suspect: true },
  { id: 'sea', name: '유세아', role: '디펜딩 챔피언', age: 24, blurb: '3연패를 노리는 선수.', color: '#c96a8a', suspect: true },
  { id: 'siu', name: '반시우', role: '기계 퍼즐 장인', age: 33, blurb: '대회 전시품을 만든 사람.', color: '#8a6a3c', suspect: true },
  { id: 'seoyul', name: '한서율', role: '대회 디렉터', age: 31, blurb: '대회를 굴리는 사람.', color: '#9b7bd8', suspect: true },
  { id: 'rahee', name: '윤라희', role: '후원사 대표', age: 29, blurb: '이번 대회를 후원한 회사의 대표.', color: '#4a8a6a', suspect: true },
  { id: 'seoyun', name: '강서윤', role: '경위 · 파트너', age: 34, blurb: '산 아래에서 전화로만 닿는 형사.', color: '#3c9aa8', suspect: false },
];

const L = (l: Omit<LockSpec, 'id'> & { id: Ep3LockId }): LockSpec => l;

/** Each step's act, filled as LOCKS3 is built (declared first: plain() runs while LOCKS3 is made). */
const ACT_OF = new Map<string, number>();

/** The steps, in story order. Every step keeps a plain name here: what it is called and where it is done (a place, a
 *  thing, a record) come from the server (Ep3Reveal.steps). A look step with no place of its own is a turn of the
 *  story and opens by itself once what it needs is met. A 'pair' step is a sealed two-card slot: ms_try never takes a
 *  code for it, only ms_pair, and it is listed once both its cards are held and its requires are met. */
export const LOCKS3: LockSpec[] = [
  L({ id: 'door', kind: 'look', title: '잠긴 단계', prompt: '', requires: [] }),
  // Act 1. The four plates of the cabinet open in any order: each one only needs the place to be open.
  ...([
    ['a1-diary', 'digits', ['door'], 3],
    ['a1-desk', 'look', ['a1-diary']],
    ['a1-cap', 'zoom', ['a1-desk']],
    ['a1-sheet', 'grid', ['a1-desk']],
    ['a1-bottle', 'zoom', ['a1-desk']],
    ['a1-lock1', 'sudoku', ['a1-desk']],
    ['a1-lock2', 'lightup', ['a1-desk']],
    ['a1-lock3', 'kenken', ['a1-desk']],
    ['a1-lock4', 'logic', ['a1-desk']],
    ['a1-lock', 'look', ['a1-lock1', 'a1-lock2', 'a1-lock3', 'a1-lock4']],
    ['a1-prelim', 'filter', ['a1-lock']],
    ['act1-end', 'look', ['a1-cap', 'a1-sheet', 'a1-bottle', 'a1-prelim']],
  ] as Step3[]).map(([id, kind, requires, length, optional], i) => plain(1, i + 1, '', id, kind, requires, length, optional)),
  // Act 2. The rooms are open all at once and searched in any order; only act2-end waits for the lot.
  ...([
    ['a2-open', 'look', ['act1-end']],
    // this one is found in a room that opens in act 2. While closing act 1 required it, act 1 could
    // not be closed by playing at all: it sat behind the very door that closing act 1 would open.
    ['a1-yoonjae', 'zoom', ['a2-open']],
    ['p-03', 'pair', ['a1-bottle', 'a1-yoonjae']],
    // p-03 puts the first name in the frame and p-04 takes it out again, in that order and both required:
    // that rise and fall is the shape the whole case repeats, one person at a time.
    ['p-04', 'pair', ['a1-yoonjae']],
    // the glass and the bottle are read on the desk in act 1, but what they say together is held until the
    // first name is in the frame. Handed over before p-03 they clear a man nobody has suspected yet — which
    // is the whole complaint. The box simply does not offer a slot whose gate is unmet, so nobody is stranded.
    ['p-01', 'pair', ['p-03']],
    ['p-02', 'pair', ['p-01']],
    ['a2-frames', 'filter', ['a2-open']],
    ['a2-sea-memo', 'zoom', ['a2-open']],
    ['a2-sea-room', 'digits', ['a2-open'], 4],
    ['a2-signature', 'word', ['a2-open']],
    ['a2-notebook', 'digits', ['a2-open'], 4],
    ['a2-counter', 'zoom', ['a2-notebook']],
    ['a2-seat', 'match', ['a2-open']],
    ['a2-infirmary', 'digits', ['a2-open'], 4],
    ['a2-rahee', 'zoom', ['a2-open']],
    ['a2-doorlog', 'filter', ['a2-open']],
    ['a2-bar', 'look', ['a2-open']],
    ['a2-stage', 'look', ['a2-open']],
    ['a2-regrade', 'kenken', ['a2-open']],
    ['a2-laptop', 'word', ['a2-open']],
    ['a2-funds', 'filter', ['a2-laptop'], undefined, true],
    // the a3- names are ours and old; these two sit in act 2 now. Each reads as housekeeping while the player
    // is looking at somebody else, so the last act never has to hand over a piece that names anyone.
    ['a3-ledger', 'filter', ['a2-open']],
    ['a3-hinge', 'zoom', ['a2-open']],
    ['p-05', 'pair', ['a2-frames', 'a2-sea-room']],
    // the sheet's own story is settled first, so at p-06 she has only the card left to answer for
    ['p-06', 'pair', ['a2-doorlog', 'a2-sea-room', 'p-05']],
    ['p-07', 'pair', ['a2-doorlog'], undefined, true],
    ['p-17', 'pair', ['a3-ledger']],
    ['p-08', 'pair', ['a2-counter']],
    ['p-19', 'pair', ['a3-ledger', 'a2-laptop']],
    ['p-09', 'pair', ['a2-stage']],
    ['p-18', 'pair', ['a3-hinge', 'a3-ledger']],
    ['p-10', 'pair', ['a2-bar'], undefined, true],
    ['act2-end', 'look', ['a2-frames', 'a2-sea-memo', 'a2-sea-room', 'a2-signature', 'a2-counter', 'a2-seat', 'a2-infirmary',
      'a2-rahee', 'a2-doorlog', 'a2-bar', 'a2-stage', 'a2-regrade', 'a2-laptop', 'a3-ledger', 'a3-hinge',
      'p-01', 'p-02', 'p-03', 'p-04', 'p-05', 'p-06', 'p-08', 'p-09']],
  ] as Step3[]).map(([id, kind, requires, length, optional], i) => plain(2, i, '', id, kind, requires, length, optional)),
  // Act 3. The slots that turn the case are held back to this act even when both their cards came earlier.
  ...([
    ['a3-open', 'look', ['act2-end']],
    ['a3-window', 'zoom', ['a3-open']],
    ['a3-notes', 'filter', ['a3-open']],
    ['a3-phonebox', 'look', ['a3-open']],
    ['a3-tablet', 'digits', ['a3-open'], 4],
    ['a3-mail', 'filter', ['a3-tablet']],
    ['p-11', 'pair', ['a1-lock', 'a1-prelim']],
    ['p-12', 'pair', ['a3-window', 'a3-notes']],
    ['p-13', 'pair', ['a3-phonebox']],
    ['p-14', 'pair', ['a3-tablet']],
    ['p-15', 'pair', ['a3-mail']],
    ['p-16', 'pair', ['a2-seat', 'a2-stage']],
    ['a3-warrant', 'look', ['p-11', 'p-12', 'p-13', 'p-14', 'p-16']],
  ] as Step3[]).map(([id, kind, requires, length, optional], i) => plain(3, i, '', id, kind, requires, length, optional)),
];
type Step3 = [Ep3LockId, LockSpec['kind'], string[], number?, boolean?];
function plain(act: number, i: number, title: string, id: Ep3LockId, kind: LockSpec['kind'], requires: string[], length?: number, optional?: boolean): LockSpec {
  ACT_OF.set(id, act);
  return L({ id, kind, requires, title: title || '잠긴 단계', prompt: '', ...(length ? { length } : {}),
    ...(optional ? { optional } : {}), ...(kind === 'look' ? {} : kind === 'pair' ? { freeHints: 1 } : { puzzle: true, freeHints: 1, wrongMs: 0 }) });
}

/** The act a step belongs to. The acts are how WE cut the case up; the player is never shown them, so nothing here
 *  names one. A step's real title comes from the seed with the run, and the stand-in above is only for a step the
 *  seed somehow has no title for — it says nothing, by design. */
/** The three cards the warrant asks for, in the order the screen draws them. */
export const WARRANT_SLOTS3 = [{ id: 'motive', label: '동기' }, { id: 'method', label: '방법' }, { id: 'chance', label: '기회' }] as const;

/** Whether the warrant may be filed: someone is named, every slot is filled, and no card is cited twice.
 *  ms_report2 scores a field by its WEAKEST cited card, so an empty slot would score better than a weak one — filing
 *  short would be the cleverer move. That scoring is shared with EP.1 and EP.2 and is not ours to change, so this is
 *  where it is held. Kept out of the screen so the check script can prove the button stays off without React. */
export function canFile(who: string | null, ev: readonly string[]): boolean {
  if (!who) return false;
  const filled = ev.filter(Boolean);
  if (filled.length !== WARRANT_SLOTS3.length) return false;
  return new Set(filled).size === filled.length;
}

// the act a step belongs to: its section in LOCKS3 (an older draft's ids carry theirs in the name)
export const actOf3 = (id: Ep3LockId) => ACT_OF.get(id) ?? (id.startsWith('a3-') || id.startsWith('s3-') ? 3 : id.startsWith('a2-') || id.startsWith('s2-') || id === 'act2-end' ? 2 : 1);

/** The intro's picture per page (under public/puzzle-contest/), then the room a questioning happens in. */
export const INTRO_ART3 = ['cut/act1', 'bg/hotel', 'bg/lounge'] as const;
export const INTERROGATION_ART3 = '/puzzle-contest/bg/office.webp';

/** The story clock at each step (the investigator is on the mountain from 09:40; forensics are due at noon). An
 *  optional step and a pair slot keep the clock where it was. */
export const CLOCK3: Partial<Record<Ep3LockId, string>> = {
  door: '09:40', 'a1-diary': '09:45', 'a1-desk': '09:50', 'a1-cap': '09:55', 'a1-sheet': '10:00', 'a1-bottle': '10:05',
  'a1-lock1': '10:10', 'a1-lock2': '10:12', 'a1-lock3': '10:14', 'a1-lock4': '10:16', 'a1-lock': '10:20', 'a1-prelim': '10:25',
  'act1-end': '10:35',
  // this one moved into act 2 with its room, so its time moves with it; left where it was the clock
  // would run backwards on screen — 10:30 shown after the 10:40 that opened the act.
  'a2-open': '10:40', 'a1-yoonjae': '10:42', 'a2-frames': '10:43', 'a2-sea-memo': '10:45', 'a2-sea-room': '10:47', 'a2-signature': '10:50',
  'a2-notebook': '10:52', 'a2-counter': '10:55', 'a2-seat': '10:58', 'a2-infirmary': '11:00', 'a2-rahee': '11:02',
  'a2-doorlog': '11:05', 'a2-bar': '11:07', 'a2-stage': '11:08', 'a2-regrade': '11:10', 'a2-laptop': '11:12',
  // these two moved into act 2, so their times move with them. The screen reads the act off the latest time
  // reached, so a step left with a later act's clock pulls the whole map back to the earlier act and the
  // rooms that should have opened stay dark. check-ep3 now refuses a clock that runs backwards.
  'a3-ledger': '11:14', 'a3-hinge': '11:16', 'act2-end': '11:18',
  'a3-open': '11:22', 'a3-window': '11:25', 'a3-notes': '11:28', 'a3-phonebox': '11:31', 'a3-tablet': '11:35',
  'a3-mail': '11:40', 'a3-warrant': '11:50',
};

export type Episode3 = EpisodeBase;

export const EPISODE3: Episode3 = {
  id: EPISODE3_ID,
  title: '퍼즐대회 살인사건',
  startTokens: 2,
  characters: CHARACTERS3,
  letter: {
    postmark: '산 위, 호텔 설현재',
    from: '강서윤 경위',
    body: [
      '1월 10일 아침. 눈보라로 케이블카가 끊긴 산 위 호텔에서, 제9회 그랜드 퍼즐 마스터즈 출제위원장 백도겸이 숨진 채 발견됐어요.',
      '어젯밤 이 산에 있던 사람은 여섯. 결승 진출자 셋, 대회 디렉터, 후원사 대표, 그리고 죽은 사람이에요.',
      '감식반은 정오에 올라와요. 그때까지 현장은 당신 혼자예요.',
    ],
    ps: '수사관님, 눈이 그치면 바로 올라갈게요. 그 전까지는 전화로만 도울 수 있어요. 방은 봉해 뒀으니 아무도 못 들어가요.',
  },
  locks: LOCKS3,
  clues: [],
  // the 진술 hints: the first tier is free, as on every lock (flow N3)
  hintFree: { testimony: 1 },
};
