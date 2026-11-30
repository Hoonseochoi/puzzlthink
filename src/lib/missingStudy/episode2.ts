// 「퍼즐 저택 살인사건」 episode 2 of 퍼즐 크라임 — the public part (see ./types.ts). Holds no answer: the locks are
// checked and what they reveal is sent by the server (ms_* functions); the answers, reveals, statements, endings and
// the report's key live in the private episode2.secret.ts → ep2-seed.sql (scripts/missing-study/secret.ts).
// Built in phases behind its own door (ms_episode_cfg 'ep2', off by default): this file grows with each phase.
import type { Episode2 } from './types';
import { CHARACTERS2 } from './cast2';

export const EPISODE2_ID = 'ep2';

/** The invitation the player arrives with. Words between ** are set bold (the front door reads them). */
const INVITATION = [
  '탐정께.',
  '바닷가 서재의 사건을 풀었다는 그 탐정이 당신이라 들었소.',
  '1**2**월 23일 아침 9시, 이 집 사람들 모두에게 마지막 퍼즐을 내려 하오.',
  '이 집에 내가 모르는 퍼즐이 하나 생겼소. 증인이 되어 주시오.',
  '산길은 1**0**시면 눈에 묻히니, 아침 첫 버스를 타시오. 고개에서 2**0**분 걸으면 대문이오.',
  '현관 자물쇠는 늘 하던 대로 굵은 글씨만 읽으면 열리오. 내 퍼즐은 늘 답이 하나뿐이네.',
];
const INVITATION_PS = '화를 낸 만큼, 풀어 줄 생각이오. 이 집 사람 모두 **3**일 전부터 내게 혼이 났거든.';

export const EPISODE2: Episode2 = {
  id: EPISODE2_ID,
  title: '퍼즐 저택 살인사건',
  startTokens: 2,
  characters: CHARACTERS2,
  letter: { postmark: '2026.12.19 안개봉우체국', from: '최', body: INVITATION, ps: INVITATION_PS },
  clock: { start: '09:00', end: '12:00' },
  // act titles name each act's suspicion, so none is in this public file: each comes from the server with the reveal
  // that opens its act (phase 2); until then the band shows only the act's number
  acts: [{ no: 1 }, { no: 2 }, { no: 3 }],
  // The house (1층, 2층, 밖). Keys are handed out by the story; the server checks them like any lock.
  rooms: [
    { id: 'porch', name: '현관', floor: 1, act: 1 },
    { id: 'hall', name: '거실', floor: 1, act: 1 },
    { id: 'kitchen', name: '주방', floor: 1, act: 1 },
    { id: 'utility', name: '다용도실', floor: 1, act: 1 },
    { id: 'maid', name: '가정부방 · 세탁실', floor: 1, act: 1 },
    { id: 'kim-office', name: '김변호사 집무실', floor: 1, act: 3, key: 'master-key' },
    { id: 'park-room', name: '박비서 방', floor: 1, act: 2, key: 'park-door' },
    { id: 'stairs', name: '계단 홀 · 복도', floor: 2, act: 1 },
    { id: 'bedroom', name: '회장 침실', floor: 2, act: 1, key: 'bedroom-key', peek: true },
    { id: 'dressroom', name: '드레스룸', floor: 2, act: 3, key: 'key-ring' },
    { id: 'study', name: '회장 서재 · 퍼즐 진열실', floor: 2, act: 2, key: 'study-key' },
    { id: 'son-room', name: '도련님 방', floor: 2, act: 1 },
    { id: 'garage', name: '차고', floor: 0, act: 1 },
  ],
  locks: [
    { id: 'door', kind: 'digits', length: 4, title: '현관 자물쇠', prompt: '퍼즐 자물쇠 · 네 자리', requires: [], freeHints: 1 },
  ],
  clues: [
    {
      id: 'invite', num: 201, kind: 'letter', title: '회장의 초대장', about: ['choi'], meta: '12/19 소인 · 안개봉우체국',
      summary: '"23일 아침 9시, 이 집 사람들 모두에게 마지막 퍼즐을 내려 하오."',
      lines: [...INVITATION, `추신. ${INVITATION_PS}`, '— 최'],
      stamp: '12.19',
      timeline: [{ at: '2026-12-19', text: '최회장, 탐정에게 초대장을 부침', who: ['choi'] }, { at: '2026-12-23 09:00', text: '초대장의 약속: "마지막 퍼즐"', who: ['choi'] }],
    },
  ],
};

export const ROOM2 = Object.fromEntries(EPISODE2.rooms.map((r) => [r.id, r]));
export const LOCK2 = Object.fromEntries(EPISODE2.locks.map((l) => [l.id, l]));
