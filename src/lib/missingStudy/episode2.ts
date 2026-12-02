// 「퍼즐 저택 살인사건」 episode 2 of 퍼즐 크라임 — the public part (see ./types.ts). Holds no answer: the locks are
// checked and what they reveal is sent by the server (ms_* functions); the answers, reveals, statements, endings and
// the report's key live in the private episode2.secret.ts → ep2-seed.sql (scripts/missing-study/secret.ts).
// Built in phases behind its own door (ms_episode_cfg 'ep2', off by default): this file grows with each phase.
import type { Episode2 } from './types';
import { CHARACTERS2 } from './cast2';

export const EPISODE2_ID = 'ep2';

/** The invitation the player arrives with (story session's final copy, 11/30). Words between ** are set bold: the
 *  front door reads them. 「3쪽」 is a page of the 회장의 퍼즐 수첩 that comes with it (the rulebook, phase 2). */
const INVITATION = [
  '탐정님께.',
  '바닷가 서재의 사건을 풀었다는 탐정이 당신이라 들었소.',
  '1**2**월 23일 아침, 안개봉 퍼즐 저택으로 와 주시오.',
  '고개에서 저택까지는 눈길을 걸어 2**0**분이오. 아침 **0**9시 정각에 문 앞에서 기다리겠소.',
  '이 집 사람들 모두에게 마지막 퍼즐을 내려 하오.',
  '그런데 이 집에 내가 모르는 퍼즐이 하나 생겼소. 증인이 되어 주시오.',
  '편지와 함께 수첩 한 권을 보내오. 내 퍼즐의 규칙은 모두 거기 적어 두었으니 **3**쪽부터 읽으시오.',
  '현관 자물쇠는 내가 내는 첫 문제요. 이 편지의 굵은 숫자를 순서대로 읽으면 열리오.',
];
const INVITATION_DATE = '2026년 12월 21일';
const INVITATION_PS = '화를 낸 만큼, 풀어 줄 생각이오.';

export const EPISODE2: Episode2 = {
  id: EPISODE2_ID,
  title: '퍼즐 저택 살인사건',
  startTokens: 2,
  characters: CHARACTERS2,
  letter: { postmark: '2026.12.21 안개봉우체국', from: '퍼즐그룹 최회장', body: [...INVITATION, INVITATION_DATE], ps: INVITATION_PS },
  clock: { start: '09:00', end: '12:00' },
  // act titles name each act's suspicion, so none is in this public file: each comes from the server with the reveal
  // that opens its act (phase 2); until then the band shows only the act's number
  acts: [{ no: 1 }, { no: 2 }, { no: 3 }],
  // The house (1층, 2층, 밖). Keys are cards the story hands over; the server checks them like any lock. Each spot is a
  // place to look ('look' lock: no code, the server opens it once its needs are met) or a code lock with its own screen.
  rooms: [
    { id: 'porch', name: '밖 · 현관과 차고', floor: 1, act: 1, bg: 'intro', line: '눈 덮인 앞마당. 현관 머릿돌, 계단 아래 눈, 계단 옆 덤불, 오른쪽에 차고와 그 문 옆의 기록 패널.',
      scene: [{ id: 'stone', label: '머릿돌', x: 28, y: 47, art: { pic: 'obj-cornerstone' } }, { id: 'snow', label: '계단 아래 눈', x: 46, y: 56, art: { pic: 'obj-porch-snow' } },
        { id: 'hedge', label: '현관 옆 덤불', x: 60, y: 46, art: { held: 'h08', pic: 'obj-hedge' } }, { id: 'car', label: '앞마당의 검은 세단', x: 64, y: 70, art: { held: 'h04', pic: 'obj-car' } },
        { id: 'panel', label: '차고 문 패널', x: 80, y: 42, art: { pic: 'obj-garage-panel' } }, { id: 'behind', label: '차고 뒤 눈밭', x: 90, y: 56, art: { pic: 'butts' } }],
      spots: [{ id: 'stone', label: '머릿돌', lock: 'look-stone', at: 'stone' }, { id: 'butts', label: '현관 앞 눈 위', lock: 'look-butts-door', at: 'snow' },
        { id: 'panel', label: '차고 문 패널', lock: 'look-garage', at: 'panel' }, { id: 'behind', label: '차고 뒤 눈밭', lock: 'look-butts-garage', at: 'behind', needs: ['coroner'] },
        { id: 'hedge', label: '덤불 밑 눈 속', lock: 'look-hedge', at: 'hedge', needs: ['knife'] }, { id: 'car', label: '블랙박스', lock: 'look-car', at: 'car', needs: ['car-key'] }] },
    { id: 'hall', name: '거실', floor: 1, act: 1, bg: 'hall', line: '높은 천장, 2층 난간이 내려다보이는 거실. 벽에 나무 보관함과 열쇠 걸이가 있다.',
      scene: [{ id: 'lockers', label: '나무 보관함', x: 37, y: 47, art: { pic: 'obj-locker' } }, { id: 'hooks', label: '열쇠 걸이', x: 54, y: 45, art: { pic: 'obj-keyrack' } }, { id: 'table', label: '거실 탁자', x: 38, y: 77, art: { pic: 'obj-coffee-table' } }],
      spots: [
        // the chairman's note on the box says, picture by picture, whose compartment it is (read it before the lock)
        { id: 'phonebox-note', label: '보관함 위 쪽지', lock: 'look-phonebox-note', at: 'lockers' },
        { id: 'phonebox', label: '휴대폰 보관함', lock: 'phonebox', at: 'lockers' },
        { id: 'hooks', label: '차 키 걸이', lock: 'look-hooks', at: 'hooks' },
        { id: 'timefix', label: '가정부의 시각 맞추기', lock: 'timefix', at: 'table', needs: ['d-fast-clock', 'garage-log'] },
      ] },
    { id: 'utility', name: '주방 · 다용도실', floor: 1, act: 1, bg: 'utility', line: '조리대의 칼꽂이와 냉장고, 공용 태블릿. 안쪽 선반에 요일 약통과 앰플 서랍. 회장의 영양제가 여기서 쟁반에 오른다.',
      scene: [{ id: 'pillbox', label: '요일 약통', x: 22, y: 47, art: { pic: 'pillbox' } }, { id: 'drawer', label: '앰플 서랍', x: 30, y: 62, art: { pic: 'obj-ampoule-drawer' } },
        { id: 'counter', label: '조리대 · 칼꽂이', x: 46, y: 40, art: { held: 'h10', pic: 'obj-counter' } }, { id: 'apron', label: '걸이의 앞치마', x: 84, y: 62, art: { pic: 'obj-apron' } }],
      spots: [{ id: 'pillbox', label: '요일 약통', lock: 'look-pillbox', at: 'pillbox' }, { id: 'vial', label: '앰플 서랍', lock: 'look-vial', at: 'drawer' },
        { id: 'knife-block', label: '칼꽂이', lock: 'look-knife-block', at: 'counter' },
        { id: 'fridge', label: '냉장고 메모', lock: 'look-fridge', at: 'counter' }, { id: 'tablet', label: '주방 태블릿', lock: 'kitchen-tablet', at: 'counter' },
        { id: 'pillbox2', label: '수요일 칸 · 다시 보기', lock: 'look-pillbox-2', at: 'pillbox', needs: ['coroner'] }, { id: 'apron', label: '앞치마 주머니', lock: 'look-apron', at: 'apron', needs: ['coroner'] }] },
    { id: 'kim-office', name: '김변호사 집무실', floor: 1, act: 3, key: 'master-key', bg: 'kim-office', line: '정돈된 책상, 서류 더미, 가죽 서류 가방. 벽난로엔 회색 재가 아직 따뜻하다.',
      scene: [{ id: 'fireplace', label: '벽난로', x: 52, y: 44, art: { held: 'h14', pic: 'obj-fireplace' } }, { id: 'desk', label: '책상 · 명함꽂이', x: 37, y: 51, art: { pic: 'obj-kim-desk' } }, { id: 'bag', label: '가죽 서류 가방', x: 13, y: 53, art: { held: 'h07', pic: 'obj-briefcase' } }, { id: 'coat', label: '옷걸이의 외투', x: 76, y: 40, art: { pic: 'obj-kim-coat' } }],
      spots: [
        { id: 'enter', label: '벽난로와 방 안', lock: 'look-kim-office', at: 'fireplace' },
        { id: 'card', label: '명함꽂이', lock: 'look-kim-card', at: 'desk' },
        { id: 'briefcase', label: '가죽 서류 가방', lock: 'briefcase', at: 'bag', needs: ['kim-card'] },
        { id: 'cuffbox', label: '책상 위 가죽 상자', lock: 'look-cuffbox', at: 'desk' },
        { id: 'coat', label: '외투 주머니', lock: 'look-kim-coat', at: 'coat' },
      ] },
    { id: 'park-room', name: '박비서 방', floor: 1, act: 2, key: 'park-door', bg: 'park-room', line: '단정한 방에 머스크 향이 남아 있다. 벽장 속 금고와 잠긴 책상 서랍.',
      scene: [{ id: 'safe', label: '벽장 속 금고', x: 50, y: 37, art: { held: 'h06', pic: 'obj-wall-safe' } }, { id: 'desk', label: '책상', x: 33, y: 62, art: { pic: 'obj-park-drawer' } }, { id: 'vanity', label: '화장대', x: 10, y: 58, art: { held: 'h13', pic: 'obj-vanity' } }, { id: 'shelf', label: '책장', x: 88, y: 40, art: { held: 'h12', pic: 'obj-shelf' } }, { id: 'laptop', label: '책상 위 노트북', x: 30, y: 56, art: { pic: 'obj-laptop' } }],
      spots: [
        { id: 'safe', label: '벽장 속 금고', lock: 'park-safe', at: 'safe' },
        { id: 'drawer', label: '책상 서랍', lock: 'park-drawer', at: 'desk' },
        { id: 'perfume', label: '화장대', lock: 'look-perfume', at: 'vanity' },
        { id: 'vanity-drawer', label: '화장대 서랍', lock: 'park-vanity', at: 'vanity', needs: ['look-perfume'] },
        { id: 'shelf', label: '책장의 액자', lock: 'look-shelf', at: 'shelf' },
        { id: 'notebook', label: '책장의 실험 노트', lock: 'look-notebook', at: 'shelf' },
        { id: 'diploma', label: '액자 뒤', lock: 'look-diploma', at: 'shelf', needs: ['lab-photo'] },
        { id: 'laptop', label: '노트북', lock: 'park-laptop', at: 'laptop' },
        { id: 'musicbox', label: '책장 아래 칸', lock: 'look-musicbox', at: 'shelf' },
        { id: 'musicbox-lock', label: '오르골의 다이얼', lock: 'park-musicbox', at: 'shelf', needs: ['look-musicbox'] },
      ] },
    { id: 'stairs', name: '2층 복도 · 계단', floor: 2, act: 1, bg: 'hall', line: '2층 난간에 큰 괘종시계가 걸려 있다. 복도 끝, 서재 모퉁이 너머가 회장 침실이다.',
      scene: [{ id: 'clock', label: '괘종시계', x: 69, y: 8, art: { pic: 'clock', hands: { x: 46.68, y: 20.21, r: 9.08, at: '9:30' } } }, { id: 'rail', label: '계단 난간', x: 82, y: 50, art: { pic: 'obj-plan-pieces' } }],
      spots: [{ id: 'clock', label: '괘종시계', lock: 'look-clock', at: 'clock' }, { id: 'clock-door', label: '시계 유리문 안', lock: 'look-clock-door', at: 'clock', needs: ['clock'] },
        { id: 'floorplan', label: '평면도 조각 일곱 장 맞추기', lock: 'look-floorplan', at: 'rail', needs: ['tour-1', 'tour-2', 'tour-3', 'tour-4', 'tour-5', 'tour-6', 'tour-7'] }] },
    { id: 'bedroom', name: '회장 침실', floor: 2, act: 1, bg: 'bedroom', line: '회장의 침실. 문이 열려 있다. 침대 위에 회장이 반듯이 누워 있다.',
      scene: [{ id: 'door', label: '열린 방문', x: 70, y: 45, art: { pic: 'obj-bedroom-door' } }, { id: 'bed', label: '침대', x: 25, y: 52, art: { pic: 'obj-bed' } }, { id: 'under', label: '침대 밑', x: 30, y: 74, art: { held: 'h03', pic: 'obj-under-bed' } }, { id: 'rug', label: '러그', x: 55, y: 80, art: { held: 'h05', pic: 'obj-rug' } }, { id: 'stand', label: '협탁', x: 44, y: 47, art: { pic: 'obj-nightstand' } }, { id: 'dress', label: '드레스룸', x: 84, y: 30, art: { held: 'h11', pic: 'obj-closet-floor' } }],
      spots: [
        { id: 'wound', label: '회장의 몸', lock: 'look-wound', at: 'bed' },
        { id: 'knife', label: '꽂힌 칼 손잡이', lock: 'look-knife', at: 'bed', needs: ['wound'] },
        { id: 'gap', label: '침실 문 앞', lock: 'look-door-gap', at: 'door' },
        { id: 'photo', label: '이형사에게 사진 보내기', lock: 'send-photo', at: 'bed', needs: ['wound', 'lee-call'] },
        { id: 'glasses', label: '침대 밑', lock: 'look-glasses', at: 'under', needs: ['coroner'] },
        { id: 'rug', label: '침대 옆 러그', lock: 'look-rug', at: 'rug', needs: ['coroner'] },
        { id: 'recorder', label: '협탁 서랍', lock: 'look-recorder', at: 'stand', needs: ['key-ring'] },
        { id: 'bells', label: '보이스레코더 · 종소리 세기', lock: 'bells', at: 'stand', needs: ['look-recorder'] },
        { id: 'under-stand', label: '협탁 밑', lock: 'look-under-stand', at: 'stand', needs: ['master-key'] },
        { id: 'dress-floor', label: '드레스룸 · 문 안쪽 바닥', lock: 'look-dressroom', at: 'dress', needs: ['key-ring'] },
      ] },
    { id: 'study', name: '회장 서재 · 퍼즐 진열실', floor: 2, act: 2, key: 'study-key', bg: 'study', line: '사방이 퍼즐로 가득한 방. 책상 위 일기장, 진열장의 작은 우체통 모양 상자, 벽의 사진들.',
      scene: [{ id: 'cabinet', label: '퍼즐 진열장', x: 55, y: 38, art: { pic: 'obj-puzzle-cabinet' } }, { id: 'desk', label: '책상', x: 15, y: 57, art: { pic: 'obj-study-desk' } }, { id: 'family', label: '가족 사진 액자', x: 62, y: 18, art: { pic: 'family' } }, { id: 'founders', label: '창업 사진', x: 44, y: 10, art: { held: 'h09', pic: 'obj-founders-frame' } }, { id: 'starbox', label: '별 무늬 나무 상자', x: 33, y: 53, art: { pic: 'starbox' } }, { id: 'toolbox', label: '퍼즐 도구함', x: 85, y: 30, art: { pic: 'obj-toolbox' } }, { id: 'goboard', label: '바둑판 탁자', x: 85, y: 62, art: { pic: 'obj-goboard' } }, { id: 'bookshelf', label: '책장', x: 88, y: 82, art: { pic: 'obj-bookshelf-block' } }, { id: 'library', label: '비밀 서고', x: 62, y: 74, art: { pic: 'obj-library' } }],
      spots: [
        { id: 'mailbox', label: '우체통 모양 상자', lock: 'look-mailbox', at: 'cabinet' },
        { id: 'cipher1', label: '암호 쪽지 · 앞의 세 장', lock: 'mailbox1', at: 'cabinet', needs: ['look-mailbox'] },
        { id: 'cipher2', label: '암호 쪽지 · 뒤의 세 장', lock: 'mailbox2', at: 'cabinet', needs: ['mailbox1'] },
        { id: 'diary', label: '책상 위 일기장', lock: 'look-diary', at: 'desk' },
        { id: 'plan', label: '책상 서랍', lock: 'look-plan', at: 'desk' },
        { id: 'news', label: '진열장 옆 게시판', lock: 'look-news', at: 'cabinet' },
        { id: 'family', label: '2002 가족 사진 액자', lock: 'look-study-family', at: 'family' },
        { id: 'founders', label: '오래된 창업 사진', lock: 'look-founders', at: 'founders' },
        { id: 'starbox', label: '별 무늬 나무 상자', lock: 'look-starbox-out', at: 'starbox' },
        { id: 'goboard-drawer', label: '바둑판 탁자 서랍', lock: 'look-goboard-drawer', at: 'goboard' },
        { id: 'diary-back', label: '일기장 12/20 · 다시 보기', lock: 'look-diary-back', at: 'desk', needs: ['diary-1220', 'master-key'] },
        { id: 'founders2', label: '창업 사진 · 액자를 뒤집는다', lock: 'look-founders-2', at: 'founders', needs: ['founders', 'cufflink'] },
        { id: 'toolbox', label: '퍼즐 도구함', lock: 'look-toolbox', at: 'toolbox', needs: ['master-key'] },
        { id: 'toolbox-lock', label: '도구함 뚜껑의 마방진', lock: 'toolbox', at: 'toolbox', needs: ['look-toolbox'] },
        { id: 'goboard', label: '바둑판 탁자 · 23시 25분의 지도', lock: 'look-goboard', at: 'goboard', needs: ['master-key'] },
        { id: 'goboard-lock', label: '명제 바둑', lock: 'propgo', at: 'goboard', needs: ['look-goboard'] },
        { id: 'uv', label: '투어 카드 5를 손전등으로', lock: 'look-uv', at: 'desk', needs: ['uv-light', 'tour-5'] },
        { id: 'bookshelf', label: '책장의 블록 받침', lock: 'blockstack', at: 'bookshelf', needs: ['uv-note'] },
        { id: 'notepad', label: '책상 메모장 · 연필로 문지르기', lock: 'look-rubbing', at: 'desk', needs: ['master-key'] },
        { id: 'trophy', label: '진열장 구석의 트로피 사진', lock: 'look-trophy', at: 'cabinet', needs: ['coroner'] },
        { id: 'starbox-lock', label: '별 상자 · 뚜껑의 단어 칸', lock: 'starbox', at: 'starbox', needs: ['look-starbox-out', 'tour-7'] },
        { id: 'library-boxes', label: '비밀 서고 · 서류 상자와 받침대', lock: 'look-library', at: 'library', needs: ['blockstack'] },
      ] },
    { id: 'son-room', name: '도련님 방', floor: 2, act: 1, bg: 'son-room', line: '옷가지가 흩어진 방. 책상 위 액자, 의자에 걸친 외투, 구석의 스키 가방.',
      scene: [{ id: 'frame', label: '책상 위 액자', x: 28, y: 46, art: { pic: 'family' } }, { id: 'coat', label: '의자의 외투', x: 42, y: 58, art: { held: 'h02', pic: 'obj-coat' } }, { id: 'bin', label: '휴지통', x: 86, y: 85, art: { pic: 'obj-bin' } }, { id: 'skibag', label: '스키 가방', x: 63, y: 33, art: { pic: 'obj-skibag-closed' } }, { id: 'table', label: '창가 탁자', x: 40, y: 72, art: { held: 'h01', pic: 'obj-whisky-table' } }, { id: 'bedside', label: '침대 머리맡', x: 86, y: 47, art: { pic: 'obj-bedside' } }],
      spots: [
        { id: 'family', label: '책상 위 액자', lock: 'look-family', at: 'frame' },
        { id: 'coat', label: '의자에 걸친 외투', lock: 'look-coat', at: 'coat' },
        { id: 'bin', label: '휴지통', lock: 'look-bin', at: 'bin' },
        { id: 'skibag', label: '스키 가방', lock: 'skibag', at: 'skibag' },
        { id: 'whisky', label: '창가 탁자의 술병', lock: 'look-whisky', at: 'table' },
        { id: 'bedside', label: '침대 머리맡', lock: 'look-bedside', at: 'bedside' },
        { id: 'bedside2', label: '머리맡 서랍 · 다시 보기', lock: 'look-bedside-2', at: 'bedside', needs: ['coroner'] },
      ] },
  ],
  phonebox: [
    { slot: 1, picture: '결합 카드 한 장 (빨간 동그라미)', icon: '🃏' },
    { slot: 2, picture: '작은 저울', icon: '⚖️' },
    { slot: 3, picture: '만년필과 서류철', icon: '🖋️' },
    { slot: 4, picture: '별 무늬', icon: '★' },
    { slot: 5, picture: '찻잔', icon: '☕' },
    { slot: 6, picture: '돋보기', icon: '🔍' },
  ],
  owners: [
    { id: 'choi', label: '최회장' }, { id: 'kim', label: '김변호사' }, { id: 'park', label: '박비서' },
    { id: 'son', label: '최도련님' }, { id: 'ahn', label: '안가정부' }, { id: 'me', label: '손님 (탐정님)' },
  ],
  // the star on the phone box's 4th door (and on the star box's lid): dots 1–9 row by row, start first
  starPattern: [2, 7, 6, 5, 4, 9],
  locks: [
    { id: 'door', kind: 'digits', length: 4, title: '현관 자물쇠', prompt: '퍼즐 자물쇠 · 네 자리', requires: [], freeHints: 1, wrongMs: 0 },
    // owner's playtest 12/02: a wrong try costs 10 s (was 30) and says how many doors were right; hint ① is free
    { id: 'phonebox', kind: 'owners', title: '휴대폰 보관함', prompt: '칸 그림을 보고 주인을 맞히세요', requires: ['door'], puzzle: true, wrongMs: 10000, freeHints: 1 },
    { id: 'son-phone', kind: 'pattern', title: '도련님 폰', prompt: '패턴을 그려 잠금을 푸세요', requires: ['phonebox'], puzzle: true },
    { id: 'skibag', kind: 'digits', length: 4, title: '스키 가방', prompt: '번호 자물쇠 · 네 자리 (월일)', requires: ['door'], wrongMs: 0, shape: 'mmdd' },
    { id: 'timefix', kind: 'timefix', title: '시간 보정', prompt: '가정부가 말한 시각을 기계 기록에 맞추세요', requires: ['d-fast-clock', 'garage-log'], puzzle: true },
    ...(['look-stone', 'look-butts-door', 'look-hooks', 'look-phonebox-note', 'look-pillbox', 'look-vial', 'look-stairs', 'look-clock', 'look-door-gap', 'look-wound', 'look-family', 'look-coat', 'look-bin', 'look-garage'] as const)
      .map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['door'] })),
    { id: 'look-clock-door', kind: 'look', title: '살펴보기', prompt: '', requires: ['look-clock'] },
    { id: 'look-knife', kind: 'look', title: '살펴보기', prompt: '', requires: ['wound'] },
    ...(['look-knife-block', 'look-fridge', 'look-whisky', 'look-bedside'] as const).map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['door'] })),
    { id: 'kitchen-tablet', kind: 'digits', length: 4, title: '주방 태블릿', prompt: '잠금 · 네 자리', requires: ['door'], wrongMs: 0 },
    { id: 'look-hedge', kind: 'look', title: '살펴보기', prompt: '', requires: ['knife'] },
    { id: 'send-photo', kind: 'look', title: '이형사에게 사진 보내기', prompt: '', requires: ['wound', 'lee-call'] },
    // ── act 2 ──
    { id: 'park-door', kind: 'digits', length: 6, title: '박비서 방 도어락', prompt: '숫자 도어락 · 여섯 자리', requires: ['study-key'], wrongMs: 0, shape: 'yymmdd', freeHints: 1 },
    { id: 'park-phone', kind: 'digits', length: 6, title: '박비서 폰', prompt: '잠금 · 여섯 자리', requires: ['phonebox', 'study-key'], wrongMs: 0, shape: 'yymmdd' },
    { id: 'park-safe', kind: 'sudoku', title: '회장의 숫자 금고', prompt: '빈칸을 채우면 금빛 대각선이 번호가 된다', requires: ['park-door'], puzzle: true },
    { id: 'mailbox1', kind: 'cipher', title: '암호 쪽지 · 1단계', prompt: '바꿈표로 쪽지를 읽고, 숨은 말을 넣으세요', placeholder: '숨은 말', requires: ['look-mailbox'], puzzle: true, wrongMs: 0 },
    { id: 'mailbox2', kind: 'cipher', title: '암호 쪽지 · 2단계', prompt: '열쇠말만큼 밀어 읽고, 숨은 말을 넣으세요', placeholder: '숨은 말', requires: ['mailbox1'], puzzle: true, wrongMs: 0 },
    ...(['look-mailbox', 'look-diary', 'look-study-family', 'look-founders', 'look-starbox-out'] as const).map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['study-key'] })),
    { id: 'park-drawer', kind: 'digits', length: 6, title: '책상 서랍', prompt: '서랍 자물쇠 · 여섯 자리', requires: ['park-door'], wrongMs: 0, shape: 'yymmdd' },
    { id: 'look-perfume', kind: 'look', title: '살펴보기', prompt: '', requires: ['park-door'] },
    { id: 'park-vanity', kind: 'digits', length: 4, title: '화장대 서랍', prompt: '번호 자물쇠 · 네 자리 (월일)', requires: ['park-door'], wrongMs: 0, shape: 'mmdd' },
    { id: 'look-recover-1', kind: 'look', title: '복구', prompt: '', requires: ['park-phone'] },
    { id: 'look-recover-2', kind: 'look', title: '복구', prompt: '', requires: ['park-phone'] },
    ...(['look-pillbox-2', 'look-apron'] as const).map((id) => ({ id, kind: 'look' as const, title: '다시 보기', prompt: '', requires: ['coroner'] })),
    ...(['look-plan', 'look-news'] as const).map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['study-key'] })),
    ...(['look-shelf', 'look-notebook', 'look-musicbox'] as const).map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['park-door'] })),
    { id: 'look-diploma', kind: 'look', title: '다시 보기', prompt: '', requires: ['lab-photo'] },
    { id: 'look-bedside-2', kind: 'look', title: '다시 보기', prompt: '', requires: ['coroner'] },
    { id: 'park-musicbox', kind: 'digits', length: 4, title: '오르골', prompt: '다이얼 자물쇠 · 네 자리 (월일)', requires: ['look-musicbox'], wrongMs: 0, shape: 'mmdd' },
    { id: 'park-laptop', kind: 'digits', length: 6, title: '박비서 노트북', prompt: '잠금 · 여섯 자리', requires: ['park-door'], wrongMs: 0, shape: 'yymmdd' },
    ...(['look-cuffbox', 'look-kim-coat', 'look-under-stand'] as const).map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['master-key'] })),
    { id: 'look-car', kind: 'look', title: '블랙박스', prompt: '', requires: ['car-key'] },
    { id: 'look-glasses', kind: 'look', title: '살펴보기', prompt: '', requires: ['coroner'] },
    { id: 'look-rug', kind: 'look', title: '살펴보기', prompt: '', requires: ['coroner'] },
    { id: 'look-butts-garage', kind: 'look', title: '살펴보기', prompt: '', requires: ['coroner'] },
    { id: 'look-goboard-drawer', kind: 'look', title: '살펴보기', prompt: '', requires: ['study-key'] },
    // ── the star box (bonus) and its two side looks ──
    { id: 'starbox', kind: 'hidden', title: '별 상자', prompt: '이 집 사람들에게 남기고 싶은 한 단어', requires: ['look-starbox-out', 'tour-7'], puzzle: true, optional: true, freeWrongs: 5 },
    { id: 'look-rubbing', kind: 'look', title: '문지르기', prompt: '', requires: ['master-key'] },
    { id: 'look-trophy', kind: 'look', title: '살펴보기', prompt: '', requires: ['coroner'] },
    // ── act 3 ──
    { id: 'choi-phone', kind: 'gyulhap', title: '회장 폰', prompt: '합을 모두 찾고 결을 외치게', requires: ['phonebox', 'master-key'], puzzle: true },
    { id: 'spotdiff', kind: 'spotdiff', title: '틀린 그림 찾기', prompt: '어젯밤 저녁 사진과 지금 거실 · 다른 곳 세 개 (사람이 빠진 자리는 세지 않는다)', requires: ['choi-phone'], puzzle: true, from: 'choi-phone' },
    { id: 'bells', kind: 'bells', title: '보이스레코더', prompt: '녹음 끝에서 종이 몇 번 울리는지 세어 보세요', requires: ['look-recorder'], puzzle: true, from: 'look-recorder' },
    { id: 'briefcase', kind: 'digits', length: 3, title: '서류 가방', prompt: '다이얼 자물쇠 · 세 자리', requires: ['kim-card'], wrongMs: 0 },
    { id: 'toolbox', kind: 'magic', title: '퍼즐 도구함', prompt: '가로·세로·대각선이 모두 15가 되게', requires: ['look-toolbox'], puzzle: true, from: 'look-toolbox' },
    { id: 'propgo', kind: 'propgo', title: '23시 25분, 저택의 지도', prompt: '네 사람을 그 시각의 자리에 놓으세요 · 카드 한 장은 거짓', requires: ['look-goboard'], puzzle: true, from: 'look-goboard' },
    { id: 'blockstack', kind: 'blocks', title: '책장의 블록 받침', prompt: '다섯 그림대로 블록을 쌓으면 책장이 돈다', requires: ['uv-note'], puzzle: true },
    { id: 'kim-phone', kind: 'digits', length: 4, title: '김변호사 폰', prompt: '잠금 · 아버지가 세상을 떠난 해', requires: ['kim-phone-grab'], wrongMs: 0, shape: 'year' },
    ...(['look-kim-office', 'look-kim-card'] as const).map((id) => ({ id, kind: 'look' as const, title: '살펴보기', prompt: '', requires: ['master-key'] })),
    { id: 'look-dressroom', kind: 'look', title: '살펴보기', prompt: '', requires: ['key-ring'] },
    { id: 'look-library', kind: 'look', title: '살펴보기', prompt: '', requires: ['blockstack'] },
    { id: 'look-diary-back', kind: 'look', title: '다시 보기', prompt: '', requires: ['diary-1220', 'master-key'] },
    { id: 'look-founders-2', kind: 'look', title: '다시 보기', prompt: '', requires: ['founders', 'cufflink'] },
    { id: 'look-toolbox', kind: 'look', title: '살펴보기', prompt: '', requires: ['master-key'] },
    { id: 'look-goboard', kind: 'look', title: '살펴보기', prompt: '', requires: ['master-key', 'light-log', 'ahn-saw', 'recorder-log', 'tour-4'] },
    { id: 'look-uv', kind: 'look', title: '비춰 보기', prompt: '', requires: ['uv-light', 'tour-5'] },
    { id: 'look-recorder', kind: 'look', title: '살펴보기', prompt: '', requires: ['key-ring'] },
    { id: 'look-floorplan', kind: 'look', title: '맞추기', prompt: '', requires: ['tour-1', 'tour-2', 'tour-3', 'tour-4', 'tour-5', 'tour-6', 'tour-7'] },
  ],
  rulebook: [
    { page: 1, title: '회장의 퍼즐 수첩', goal: '초대장과 함께 온 가죽 수첩. 이 집의 모든 퍼즐 규칙이 적혀 있다.', rules: ['쪽마다 퍼즐 한 가지: 목표 한 줄, 규칙, 자주 하는 실수.', '자물쇠·퍼즐 화면의 「규칙」 버튼은 그 쪽을 바로 편다.'], note: '내 퍼즐은 늘 답이 하나뿐이네.' },
    { page: 2, title: '수사의 기본', goal: '단서를 모아 정오 전에 신고한다.', rules: ['방에 들어가 살필 곳을 누르면 증거 카드가 나온다.', '카드 두 장을 조합 칸에 겹치면 추리 카드가 된다. 틀리면 10초.', '사람의 진술 한 줄에 맞는 카드를 내밀면 말이 바뀐다.'], mistake: '조합은 두 장씩만. 이미 해 본 조합은 흐리게 보인다.' },
    { page: 3, title: '숫자 자물쇠', goal: '맞는 숫자를 넣는다.', rules: ['숫자는 늘 주변 물건 어딘가에 있다.', '틀려도 시간 벌칙은 없다. 같은 번호를 다시 넣으면 알려 준다.'], mistake: '날짜는 연도 4자리인지, 월일 4자리인지 칸 모양을 먼저 본다.', locks: ['door', 'skibag', 'kitchen-tablet', 'park-vanity', 'park-laptop'] },
    { page: 4, title: '보관함 주인 맞히기', goal: '칸마다 주인을 찾는다.', rules: ['칸 문에 붙은 그림 = 주인의 물건.', '보관함 위 회장의 쪽지가 그림마다 누구의 칸인지 알려 준다.', '여섯 칸을 모두 고르면 열린다. 틀리면 몇 칸이 맞았는지 알려 준다.'], mistake: '쪽지를 읽지 않고 찍기.', locks: ['phonebox'] },
    { page: 5, title: '패턴 잠금', goal: '점을 이어 그어 휴대폰을 연다.', rules: ['힌트 그림을 그대로 따라 긋는다.', '두 점 사이의 점은 지나가며 저절로 이어진다.'], mistake: '시작점: 작은 점에서 시작해 작은 원에서 끝난다.', locks: ['son-phone'] },
    { page: 6, title: '시간 보정', goal: '사람이 말한 시각을 실제 시각에 맞춘다.', rules: ['진술 줄을 밀어 기계 기록과 겹치게 한다.', '딱 맞으면 진술들이 기록 위에 잠긴다.'], mistake: '기계 기록(차고 문 같은 것)은 틀리지 않는다. 틀린 건 사람의 시계다.', locks: ['timefix'] },
    { page: 7, title: '재조사', goal: '새 카드를 갖고 같은 물건을 다시 본다.', rules: ['아는 것이 늘면 같은 물건도 달라 보인다.', '반짝이는 테두리 = 다시 볼 것이 있다.'] },
    { page: 8, title: '범인이 움직인다', goal: '제때 잡는다.', rules: ['전화나 알림이 오면 시간 안에 누른다.', '늦어도 카드는 남는다. 대신 30초.'] },
    { page: 9, title: '신고', goal: '사인 · 진범 · 동기를 고르고 증거를 붙인다.', rules: ['칸마다 증거 카드를 하나 이상 붙인다 (사인은 둘).', '언제든 신고할 수 있다. 신고하면 사건이 끝난다.'], mistake: '증거가 없는 칸은 맞혀도 인정되지 않는다.' },
    { page: 10, act: 2, title: '회장의 숫자 금고', goal: '빈칸에 숫자를 채운다.', rules: ['가로·세로·굵은 2×2 칸마다 1~4가 한 번씩 (미니 스도쿠).', '다 채우면 금빛 대각선 네 칸이 금고 번호가 된다.'], mistake: '이미 써 있는 낙서도 단서다. 낙서를 판에 대어 보라.', note: '내 금고는 닫히면 처음으로 돌아가네.', locks: ['park-safe'] },
    { page: 11, act: 2, title: '암호 쪽지', goal: '기호를 글자로 바꿔 읽는다.', rules: ['1단계: 뚜껑 안쪽의 바꿈표 하나로 바꾼다.', '2단계: 열쇠말만큼 밀어서 바꾼다.'], mistake: '2단계는 열쇠말이 바뀐다.', locks: ['mailbox1', 'mailbox2'] },
    { page: 12, act: 2, title: '메시지 복구', goal: '지운 메시지를 되살린다.', rules: ['휴지통 → 30일 보관함.', '길게 누르면 복구된다.'] },
    { page: 13, act: 3, title: '결합', goal: '합을 모두 연속으로 찾고 「결!」을 외친다.', rules: ['세 장이 모양·색·배경 각각 모두 같거나 모두 다르면 합.', '찾은 합은 테두리가 생긴다. 하나라도 틀리면 처음부터.'], mistake: '두 개만 같고 하나만 다르면 합이 아니다.', note: '합 네 개를 쉬지 말고 찾게.', locks: ['choi-phone'] },
    { page: 14, act: 3, title: '종소리 세기', goal: '녹음 속 종이 몇 번 울리는지 센다.', rules: ['파형의 큰 봉우리 = 종 한 번.', '다시 듣기는 몇 번이든 된다.'], mistake: '마지막 여운까지 세지 않는다.', locks: ['bells'] },
    { page: 15, act: 3, title: '틀린 그림 찾기', goal: '두 장면에서 다른 곳 세 개를 찾는다.', rules: ['다른 곳을 누르면 동그라미.', '사람이 빠진 자리는 세지 않는다.'], mistake: '색이 아니라 개수가 다를 수 있다.', locks: ['spotdiff'] },
    { page: 16, act: 3, title: '명함 수식 다이얼', goal: '수식을 풀어 세 자리를 맞춘다.', rules: ['계산 순서는 곱셈 먼저.', '"이 집"이 무엇인지 먼저 떠올린다.'], locks: ['briefcase'] },
    { page: 17, act: 3, title: '명제 바둑', goal: '사람들을 그 시각의 자리에 놓는다.', rules: ['카드마다 사람들 자리에 대한 명제. 한 장이 거짓.', '모두 놓으면 거짓 카드에 도장이 찍힌다.'], mistake: '"보다 위"는 같은 줄이면 거짓이다.', locks: ['propgo'] },
    { page: 18, act: 3, title: '평면도 조각', goal: '일곱 조각을 맞춘다.', rules: ['투어 카드 뒷면이 조각이다.', '모일 때마다 저절로 붙는다.'] },
    { page: 19, act: 3, title: '마방진', goal: '가로·세로·대각선 합을 같게 한다.', rules: ['두 칸을 골라 맞바꾼다.', '모든 줄이 15가 되면 열린다.'], mistake: '대각선 두 줄도 센다.', locks: ['toolbox'] },
    { page: 20, act: 3, title: '자외선 손전등', goal: '숨은 글씨를 비춘다.', rules: ['손전등을 켜고 카드 뒷면을 훑는다.'] },
    { page: 21, act: 3, title: '블록쌓기', goal: '다섯 방향 그림대로 블록을 쌓는다.', rules: ['위·앞·뒤·왼·오 그림 = 그쪽에서 처음 보이는 블록 색.', '블록 수가 맞아야 한다. 유리 블록은 어느 그림에도 안 보인다.'], mistake: '앞 블록에 가린 칸은 옆 그림으로 찾는다.', locks: ['blockstack'] },
    { page: 22, act: 3, title: '히든 워드', goal: '숨은 한 단어를 맞힌다.', rules: ['단어를 넣을 때마다 얼마나 가까운지 %로 알려 준다. 가까운 말은 순위도.', '처음 다섯 번은 벌칙이 없다. 여섯 번째부터 한 번에 30초.'], mistake: '뜻이 비슷한 쪽으로 좁혀 간다. 조각들이 공통으로 가리키는 말을 찾는다.', locks: ['starbox'] },
    { page: 23, act: 3, title: '회장의 말', goal: '회장이 남긴 일곱 마디를 모은다.', rules: ['초대장 추신부터 막마다 하나둘씩 손에 들어온다.', '별 상자 옆 배지를 누르면 모은 조각을 다시 읽는다.'], note: '내가 한 말들 속에 답이 있네.' },
  ],
  // the 신고 at noon (bible 12): the server judges answers and evidence (ms_report2)
  report: [
    { id: 'cause', label: '사인', q: '최회장은 무엇 때문에 숨졌는가?', slots: 2, options: [
      { id: 'stab', label: '칼에 찔려서 (자상)' }, { id: 'sleeping', label: '수면제' }, { id: 'nicotine', label: '니코틴 중독' }, { id: 'heart', label: '심장마비 (자연사)' }] },
    { id: 'culprit', label: '진범', q: '최회장을 죽인 사람은 누구인가?', slots: 1, options: [
      { id: 'kim', label: '김변호사', who: 'kim' }, { id: 'son', label: '최도련님', who: 'son' }, { id: 'park', label: '박비서', who: 'park' }, { id: 'ahn', label: '안가정부', who: 'ahn' }] },
    { id: 'motive', label: '동기', q: '왜 그랬는가?', slots: 1, options: [
      { id: 'rage', label: '유산이 0원이라 분노해서' }, { id: 'debt', label: '빚 때문에' }, { id: 'association', label: '협회와 전 재산을 차지하려고' }, { id: 'revenge', label: '복수' }] },
    { id: 'clock', label: '보너스 · 시계', q: '보너스: 복도 괘종시계를 돌린 사람은?', slots: 1, bonus: true, options: [
      { id: 'kim', label: '김변호사', who: 'kim' }, { id: 'son', label: '최도련님', who: 'son' }, { id: 'park', label: '박비서', who: 'park' }, { id: 'ahn', label: '안가정부', who: 'ahn' }] },
    { id: 'rigger', label: '보너스 · 판', q: '보너스: 도련님을 도박판에 데려가고 판을 짠 사람은?', slots: 1, bonus: true, options: [
      { id: 'kim', label: '김변호사', who: 'kim' }, { id: 'son', label: '최도련님', who: 'son' }, { id: 'park', label: '박비서', who: 'park' }, { id: 'ahn', label: '안가정부', who: 'ahn' }] },
  ],
  clues: [
    {
      id: 'invite', num: 201, pic: 'invite', kind: 'letter', title: '회장의 초대장', about: ['choi'], meta: '12/21 소인 · 안개봉우체국',
      summary: '"이 집 사람들 모두에게 마지막 퍼즐을 내려 하오."',
      lines: [...INVITATION, INVITATION_DATE, '퍼즐그룹 최회장 (도장)', `추신. ${INVITATION_PS}`],
      stamp: '12.21',
      timeline: [{ at: '2026-12-21', text: '최회장, 탐정에게 초대장과 퍼즐 수첩을 부침', who: ['choi'] }, { at: '2026-12-23 09:00', text: '초대장의 약속: 문 앞에서 기다리겠다', who: ['choi'] }],
    },
    {
      id: 'my-phone', num: 118, kind: 'object', title: '내 휴대폰', about: [], meta: '탐정님 휴대폰',
      summary: '지금 09:00. 고개에서 걸어 올라와 08:40에 대문에 닿았다.',
      lines: ['화면의 시각: 12/23(수) 09:00', '08:40 대문 도착 (지도 앱 기록)', '산 아래는 폭설 경보. 제설차는 정오쯤.'],
      timeline: [{ at: '2026-12-23 08:40', text: '탐정, 고개에서 걸어 올라와 대문에 도착' }, { at: '2026-12-23 09:00', text: '내 휴대폰 09:00 · 수사 시작' }],
    },
  ],
};

export const ROOM2 = Object.fromEntries(EPISODE2.rooms.map((r) => [r.id, r]));
export const LOCK2 = Object.fromEntries(EPISODE2.locks.map((l) => [l.id, l]));
/** The cards anyone inside the house holds (the invitation, the detective's phone). */
export const PUBLIC2 = EPISODE2.clues.map((c) => c.id);
