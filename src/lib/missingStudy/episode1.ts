// 「사라진 퍼즐 작가의 서재」 episode 1 — the public part (see ./types.ts). Holds no answer: every lock is checked and
// every phone app is sent by the server (ms_* functions, supabase/migrations/20271213000000_missing_study.sql).
import type { Episode } from './types';

export const EPISODE_ID = 'ep1';

export const EPISODE: Episode = {
  id: EPISODE_ID,
  title: '사라진 퍼즐 작가의 서재',
  startTokens: 2,
  characters: [
    { id: 'doha', name: '윤도하', role: '퍼즐 작가', age: 68, color: '#e0a43a', suspect: false, blurb: '『마지막 퍼즐』 출간 사흘 전에 사라졌다. 뭐든 적어 두는 사람.' },
    { id: 'yunhee', name: '한윤희', role: '작가의 아내 (작고)', color: '#4aa3c8', suspect: false, blurb: '3년 전 세상을 떠났다. 바다와 고래 이야기를 좋아했다.' },
    { id: 'jaemin', name: '윤재민', role: '조카', age: 34, color: '#8a9a3e', suspect: true, blurb: '빚에 쫓긴다. 그날 밤 23시에 서재에 왔다가 택시로 돌아갔다.' },
    { id: 'mikyung', name: '서미경', role: '편집장', age: 52, color: '#d0473f', suspect: true, blurb: '원고에 집착한다. 계약 문제로 작가와 다퉜다.' },
    { id: 'haneul', name: '강하늘', role: '제자', age: 29, color: '#5b9bf0', suspect: true, blurb: '퍼즐을 함께 만들었지만 이름이 실린 적은 없다. 서재 여벌 열쇠를 가졌다.' },
    { id: 'no', name: '노 씨', role: '관리인', age: 61, color: '#9a8f7c', suspect: true, blurb: '6년째 집을 돌본다. "6시에 산책 나가시는 걸 봤다"고 처음 신고했다.' },
  ],
  letter: {
    postmark: '2026.11.12 솔밭우체국',
    from: '윤도하',
    // The first syllables of the lines spell the answer to the optional cipher lock 'warning' (kept in the secret file).
    body: [
      '산 너머 노을이 고운 계절에, 오래된 독자님께 편지를 씁니다.',
      '책을 끝낼 때마다 당신에게 퍼즐 하나를 먼저 보내곤 했지요.',
      '은밀한 부탁 하나만 하겠습니다. 혹시 내가 사라지면, 내 휴대폰을 찾으세요.',
      '거창한 자물쇠는 아니니, 당신이라면 열 수 있을 겁니다.',
      '짓궂게도 해답은 언제나 윤희가 가장 아끼던 이야기 속에 있습니다.',
    ],
    ps: '',
  },
  hotspots: [
    { id: 'window', label: '창문', box: [2, 0, 30, 60] },
    { id: 'photo', label: '액자', box: [37, 7.5, 17, 16.5] },
    { id: 'calendar', label: '벽걸이 달력', box: [58, 10.5, 16, 22.5] },
    { id: 'coat', label: '코트와 열쇠 걸이', box: [33, 28.5, 22, 16.5] },
    { id: 'log', label: '관리 일지', box: [57, 34.5, 12, 15] },
    { id: 'shelf', label: '책장', box: [77, 3, 20, 120] },
    { id: 'desk', label: '책상', box: [2, 75, 46, 13.5] },
    { id: 'drawer', label: '서랍', box: [21, 88.5, 24, 13.5] },
    { id: 'bin', label: '휴지통', box: [29, 106.5, 15, 18] },
  ],
  locks: [
    { id: 'door', kind: 'digits', length: 4, title: '서재 문', prompt: '번호 자물쇠 · 네 자리', requires: [] },
    { id: 'lockbox', kind: 'digits', length: 4, title: '책 속 금고', prompt: '작은 금고 · 네 자리', requires: ['door'] },
    { id: 'phone', kind: 'slither', title: '휴대폰 잠금', prompt: '패턴을 그려 잠금을 푸세요', requires: ['lockbox'], puzzle: true },
    { id: 'map', kind: 'word', title: '지도 · 위치 기록', prompt: '보안 질문 · 나의 바다', placeholder: '답', requires: ['phone'] },
    { id: 'parking', kind: 'digits', length: 4, title: '주차 · 로그인', prompt: '로그인 · 차량 번호 뒤 네 자리', requires: ['phone'] },
    { id: 'album', kind: 'digits', length: 4, title: '숨긴 앨범', prompt: '숨긴 앨범 · 네 자리', requires: ['phone'], puzzle: true },
    { id: 'vault', kind: 'colors', length: 5, title: '보안 폴더', prompt: '보안 폴더 · 다섯 칸', requires: ['phone'], puzzle: true },
    { id: 'laptop', kind: 'digits', length: 4, title: '작가의 노트북', prompt: '노트북 암호 · 네 자리', requires: ['door'], puzzle: true, optional: true },
    { id: 'proof99', kind: 'digits', length: 4, title: '교정지 99번', prompt: '답 · 네 자리', requires: ['door'], puzzle: true, optional: true },
    { id: 'warning', kind: 'word', title: '잠긴 메모 「독자에게」', prompt: '암호 · 다섯 글자', placeholder: '암호', requires: ['phone'], optional: true },
    // 결정적 증거, step 1 (on the 유서 card once the phone is open). Step 2 is a deduction; the report's 범인 needs it.
    { id: 'forgery', kind: 'word', title: '유서 감정', prompt: '작가라면 틀리지 않았을 두 낱말 · 유서에 적힌 그대로', placeholder: '두 낱말', requires: ['phone'] },
  ],
  clues: [
    {
      id: 'letter', kind: 'letter', title: '작가의 편지', about: ['doha'], meta: '11/12 소인 · 솔밭우체국',
      summary: '사라지기 이틀 전에 부친 편지. "휴대폰을 찾으세요."',
      lines: ['혹시 내가 사라지면, 내 휴대폰을 찾으세요.', '당신이라면 열 수 있을 겁니다.', '휴대폰은 윤희가 가장 아끼던 이야기 속에.'],
      stamp: '11.12',
    },
    {
      id: 'wedding-photo', kind: 'photo', title: '액자 속 사진', about: ['doha', 'yunhee'], art: 'wedding', meta: '서재 벽',
      summary: '바닷가의 젊은 두 사람. 그녀는 파란 책을 안고 있다.',
      lines: ['액자 아래 글씨: "윤희와 — 1981년 여름"', '책 표지에 고래 그림.'],
    },
    {
      id: 'calendar', kind: 'calendar', title: '벽걸이 달력 (11월)', about: ['doha'], meta: '서재 벽',
      summary: '11/14에 "은행 10시". 11/17은 출간일.',
      rows: [['11/03', '윤희 기일'], ['11/14', '은행 10시'], ['11/17', '『마지막 퍼즐』 출간']],
    },
    {
      id: 'coat-left', kind: 'object', title: '두고 간 겨울 코트', about: ['doha'], meta: '서재 문 옆',
      summary: '작가의 겨울 코트가 걸려 있다. 안주머니가 불룩하다.',
      lines: ['두꺼운 겨울 코트와 목도리.', '창밖 바닥은 젖어 있다. 그날 새벽부터 비.'],
    },
    {
      id: 'fake-note', kind: 'letter', title: '봉인된 유서', about: ['doha', 'jaemin'], meta: '코트 안주머니 · 봉투',
      summary: '"윤희의 바다로 간다." 11월 14일 새벽의 날짜.',
      lines: ['재민에게, 그리고 나를 기억하는 모든 이에게.', '윤희와 결혼한 지 40년.', '몇일을 생각했다. 그녀 없는 바다를 더는 견딜 수 없게 됬다.', '나를 찾지 마라. 윤희의 바다로 간다.', '— 도하, 11월 14일 새벽'],
      moment: '유서…? 그는 스스로 떠난 것일까.',
    },
    {
      id: 'calendar-june', kind: 'calendar', title: '6월의 동그라미', about: ['doha', 'yunhee'], meta: '벽걸이 달력 · 6월',
      summary: '6/11에 ♥. 결혼기념일.',
      rows: [['6/11', '♥ 결혼 45주년']],
    },
    {
      id: 'key-hook', kind: 'object', title: '빈 열쇠 고리', about: ['doha'], meta: '서재 문 옆',
      summary: '차 키 고리만 비어 있다.',
      lines: ['현관 · 창고 · 차.', '차 키 고리만 비어 있다. 그날 밤 서재에 들어온 사람이라면 누구든 집어 갈 수 있었다.', '고래 모양 나무 열쇠고리를 걸던 자국이 남아 있다.'],
    },
    {
      id: 'caretaker-log', kind: 'log', title: '관리 일지', about: ['no', 'doha'], meta: '노 씨 작성',
      summary: '11/13 ~ 11/14 기록. 한 장이 뜯겨 있다.',
      rows: [['11/13 22:00', '선생님 취침. 저도 일찍 잠.'], ['11/14 06:00', '선생님 산책 나가심.'], ['11/14 08:30', '돌아오지 않으셔서 신고.'], ['', '(바로 앞 장이 뜯겨 나갔다)']],
    },
    {
      id: 'proof', kind: 'object', title: '『마지막 퍼즐』 교정지', about: ['doha', 'mikyung', 'haneul'], meta: '책상 위',
      summary: '마지막 문제 칸이 비어 있다. "마지막 문제는 아직."',
      lines: ['100번 문제 자리에 작가의 메모: "99번까지 다 됐다. 마지막 문제는 며칠 더 비워 둠."', '여백에 빨간 펜: "선생님, 이번 주까지! — 서"', '구석의 연필 글씨: "하늘이 아이디어 (37, 52, 88)"'],
    },
    {
      id: 'forced-drawer', kind: 'object', title: '부서진 서랍', about: ['jaemin'], meta: '책상 서랍',
      summary: '자물쇠가 억지로 비틀려 열렸다. "비상금" 봉투가 비어 있다.',
      lines: ['나무 결이 새로 긁혔다.', '"비상금" 봉투는 비어 있고, 서류는 그대로다.'],
    },
    {
      id: 'garage-empty', kind: 'object', title: '빈 차고', about: ['doha', 'no'], meta: '서재 창밖',
      summary: '차고가 비어 있다.',
      lines: ['창밖으로 보이는 차고가 비어 있다.', '젖은 바닥에 바퀴 자국이 바다 쪽 길로 나 있다.'],
    },
    {
      id: 'torn-page', kind: 'log', title: '뜯겨 나간 일지 한 장', about: ['no', 'jaemin'], bonus: true, meta: '서랍 밑',
      summary: '11/13 밤의 기록. 23:00 ~ 01:30.',
      rows: [['11/13 23:00', '재민 씨 방문. 서재에서 서랍 소리.'], ['11/14 00:20', '재민 씨 택시로 감.'], ['01:30', '선생님 방 불 꺼짐 확인.']],
      lines: ['깨끗이 찢어 서랍 밑으로 밀어 넣은 종이.'],
    },
    {
      id: 'c-log-rubbing', kind: 'log', title: '지워진 자리의 눌린 글씨', about: ['no', 'doha'], bonus: true, meta: '관리 일지 · 11/12 칸 아래',
      summary: '11/12 칸 아래 지운 자리에서 떠오른 글씨.',
      rows: [['11/12 칸 아래', '"11/14 06:00 선생님 산책 나가심."'], ['', '(지우개로 지웠지만 눌린 자국이 남았다)']],
      moment: '이 산책은… 이틀 전에 이미 적혀 있었다.',
    },
    {
      id: 'receipt', kind: 'receipt', title: '구겨진 영수증', about: ['jaemin'], bonus: true, meta: '휴지통',
      summary: '하루편의점 솔밭점 22:52 · 회원 윤재*',
      rows: [['바나나우유', '1,800'], ['삼각김밥 참치', '1,500'], ['합계', '3,300']],
      lines: ['하루편의점 솔밭점', '11/13 22:52 · 회원 윤재*'],
    },
    {
      id: 'pattern-note', kind: 'memo', title: '금고 속 쪽지', about: ['doha'], meta: '책 속 금고',
      summary: '작가의 퍼즐 규칙 메모.',
      lines: ['숫자 = 그 칸을 두르는 선의 수.', '고리는 하나.'],
    },
  ],
  report: {
    nature: [
      { id: 'lost', label: '산책 중 길을 잃은 실종', sub: '관리인의 신고' },
      { id: 'suicide', label: '스스로 목숨을 끊으러 떠났다', sub: '유서' },
      { id: 'murdered', label: '이미 살해되었다' },
      { id: 'plan', label: '자살로 꾸민 살해가 계획되어 있다 — 아직 살아 있다' },
    ],
    culprit: [
      { id: 'jaemin', label: '조카 윤재민', who: 'jaemin' },
      { id: 'mikyung', label: '편집장 서미경', who: 'mikyung' },
      { id: 'haneul', label: '제자 강하늘', who: 'haneul' },
      { id: 'no', label: '관리인 노 씨', who: 'no' },
    ],
    motive: [
      { id: 'debt', label: '빚을 갚을 돈이 필요했다' },
      { id: 'manuscript', label: '원고와 계약을 손에 넣으려 했다' },
      { id: 'credit', label: '공동 출제자로 이름을 올리지 못했다' },
      { id: 'royalty', label: '인세 통장에서 빼돌린 돈이 들통날 참이었다' },
    ],
    place: [
      { id: 'trail', label: '뒷산 산책로', sub: '산책 중 길을 잃었다는 소문' },
      { id: 'airport', label: '공항', sub: '새벽 비행기' },
      { id: 'store', label: '하루편의점 솔밭점', sub: '집 앞 편의점' },
      { id: 'seaside', label: '해송리 바다 집', sub: '아내와 살던 집' },
    ],
    drawer: [
      { id: 'jaemin', label: '윤재민', who: 'jaemin' },
      { id: 'mikyung', label: '서미경', who: 'mikyung' },
      { id: 'haneul', label: '강하늘', who: 'haneul' },
      { id: 'no', label: '노 씨', who: 'no' },
      { id: 'none', label: '아무도 아니다' },
    ],
  },
};

export const LOCK = Object.fromEntries(EPISODE.locks.map((l) => [l.id, l])) as Record<string, Episode['locks'][number]>;
export const CHAR = Object.fromEntries(EPISODE.characters.map((c) => [c.id, c])) as Record<string, Episode['characters'][number]>;
