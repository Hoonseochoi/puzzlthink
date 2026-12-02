// 「사라진 퍼즐 작가의 서재」 episode 1 — the public part (see ./types.ts). Holds no answer: every lock is checked and
// every phone app is sent by the server (ms_* functions, supabase/migrations/20271213000000_missing_study.sql).
// Every card carries `timeline` moments for the 타임라인 tab; none of them gives a lock's code away.
import type { Episode } from './types';

export const EPISODE_ID = 'ep1';

// The letter the reader gets (the intro and its card show it whole). Each line's first syllable is set a little larger.
const LETTER_BODY = [
      '가을 노을이 고운 계절에, 오래된 독자님께 편지를 씁니다.',
      '짜임새 있는 책 한 권을 끝낼 때마다, 당신에게 퍼즐 하나를 먼저 보내곤 했지요.',
      '유난스러운 부탁 하나만 하겠습니다. 혹시 내가 사라지면, 내 휴대폰을 찾으세요.',
      '서두르지 않아도 됩니다. 거창한 자물쇠는 아니니, 당신이라면 열 수 있을 겁니다.',
      '다만 해답은 언제나 윤희가 가장 아끼던 이야기 속에 있습니다.',
];

export const EPISODE: Episode = {
  id: EPISODE_ID,
  title: '사라진 퍼즐 작가의 서재',
  startTokens: 2,
  // the 결정적 증거 row's first hint is free, like the locks above with freeHints
  hintFree: { decisive: 1 },
  characters: [
    { id: 'doha', name: '윤도하', role: '퍼즐 작가', age: 68, color: '#e0a43a', suspect: false, blurb: '『마지막 퍼즐』 출간 사흘 전에 사라졌다. 뭐든 적어 두는 사람.' },
    { id: 'yunhee', name: '한윤희', role: '작가의 아내 (작고)', color: '#4aa3c8', suspect: false, blurb: '3년 전 해송리 바다에서 세상을 떠났다. 바다와 고래 이야기를 좋아했다.' },
    { id: 'jaemin', name: '윤재민', role: '조카', age: 34, color: '#8a9a3e', suspect: true, blurb: '빚에 쫓긴다. 그날 밤 23시에 서재에 왔다가 택시로 돌아갔다.' },
    { id: 'mikyung', name: '서미경', role: '편집장', age: 52, color: '#d0473f', suspect: true, blurb: '원고에 집착한다. 계약 문제로 작가와 다퉜다.' },
    { id: 'haneul', name: '강하늘', role: '제자', age: 29, color: '#5b9bf0', suspect: true, blurb: '퍼즐을 함께 만들었지만 이름이 실린 적은 없다. 서재 여벌 열쇠를 가졌다.' },
    { id: 'no', name: '노 씨', role: '관리인', age: 61, color: '#9a8f7c', suspect: true, blurb: '7년째 집을 돌본다. "6시에 산책 나가시는 걸 봤다"고 처음 신고했다.' },
  ],
  letter: {
    postmark: '2026.11.13 솔밭우체국',
    from: '윤도하',
    // The first syllables of the lines spell the answer to the optional cipher lock 'warning' (kept in the secret file).
    body: LETTER_BODY,
    ps: '',
  },
  hotspots: [
    { id: 'window', label: '창문', box: [2, 0, 30, 60] },
    { id: 'photo', label: '액자', box: [37, 7.5, 17, 16.5] },
    { id: 'calendar', label: '벽걸이 달력', box: [58, 10.5, 16, 22.5] },
    { id: 'coat', label: '코트와 열쇠 걸이', box: [33, 28.5, 22, 16.5] },
    { id: 'log', label: '관리 일지', box: [57, 34.5, 12, 15] },
    { id: 'postcards', label: '엽서 여섯 장', box: [37, 50, 35, 27] },
    { id: 'shelf', label: '책장', box: [77, 3, 20, 120] },
    { id: 'desk', label: '책상', box: [2, 75, 46, 13.5] },
    { id: 'drawer', label: '서랍', box: [21, 88.5, 24, 13.5] },
    { id: 'bin', label: '휴지통', box: [29, 106.5, 15, 18] },
    { id: 'rug', label: '러그', box: [8, 127, 84, 21] },
  ],
  locks: [
    { id: 'door', kind: 'digits', length: 4, title: '서재 문', prompt: '번호 자물쇠 · 네 자리', requires: [], freeHints: 1 },
    { id: 'lockbox', kind: 'digits', length: 4, title: '책 속 금고', prompt: '작은 금고 · 네 자리', requires: ['door'], freeHints: 1 },
    { id: 'phone', kind: 'slither', title: '휴대폰 잠금', prompt: '패턴을 그려 잠금을 푸세요', requires: ['lockbox'], puzzle: true },
    { id: 'map', kind: 'word', title: '지도 · 위치 기록', prompt: '보안 질문 · 우리가 결혼한 해', placeholder: '답', requires: ['phone'] },
    { id: 'parking', kind: 'digits', length: 4, title: '주차 · 로그인', prompt: '로그인 · 차량 번호 뒤 네 자리', requires: ['phone'] },
    { id: 'album', kind: 'digits', length: 4, title: '숨긴 앨범', prompt: '숨긴 앨범 · 네 자리', requires: ['phone'], puzzle: true },
    { id: 'vault', kind: 'colors', length: 5, title: '보안 폴더', prompt: '보안 폴더 · 다섯 칸', requires: ['phone'], puzzle: true },
    // 스크랩: a 스타배틀 board; placing the six stars is the code (the server keeps the filled board).
    { id: 'scrap', kind: 'stars', title: '스크랩', prompt: '별 여섯 개를 놓으면 열려요', requires: ['phone'], puzzle: true },
    { id: 'laptop', kind: 'digits', length: 4, title: '작가의 노트북', prompt: '노트북 암호 · 네 자리', requires: ['door'], puzzle: true, optional: true },
    { id: 'proof99', kind: 'digits', length: 4, title: '교정지 99번', prompt: '답 · 네 자리', requires: ['door'], puzzle: true, optional: true },
    { id: 'floor', kind: 'digits', length: 4, title: '바닥 금고', prompt: '바닥 금고 · 네 자리', requires: ['door'], puzzle: true, optional: true },
    { id: 'warning', kind: 'word', title: '잠긴 메모 「독자에게」', prompt: '암호 · 다섯 글자', placeholder: '암호', requires: ['phone'], optional: true },
    // 바다문: a 비나이로 board on the sea house's door-lock app; filling it is the code.
    { id: 'seadoor', kind: 'binairo', title: '바다문', prompt: '흑백 타일을 다 채우면 열려요', requires: ['phone'], puzzle: true, optional: true },
    // 결정적 증거, step 1 (on the 유서 card once the phone is open). Step 2 is a deduction; the report's 범인 needs it.
    { id: 'forgery', kind: 'word', title: '유서 감정', prompt: '작가라면 틀리지 않았을 두 낱말 · 유서에 적힌 그대로', placeholder: '두 낱말', requires: ['phone'], freeHints: 1 },
  ],
  postcards: [
    { id: 'pc-haesong', scene: 'cliff', place: '해송리', date: '2023.11.02', stamp: '고래 스티커', clue: 'c-last-postcard',
      text: '도하 씨, 바다 집은 여전히 추워요. 내일 새벽, 바닷가에서 그 일을 직접 물어볼게요. 당신은 걱정 말고 원고 끝내요.' },
    { id: 'pc-prague', scene: 'church', place: '프라하', date: '1996.05.20', stamp: '4', text: '시계탑이 정각마다 인형극을 해요. 당신 퍼즐보다 복잡해요.' },
    { id: 'pc-banff', scene: 'peaks', place: '밴프', date: '2019.10.08', stamp: '(우표가 떨어져 나갔다)', text: '당신 일흔 되기 전에 여기 꼭 같이 와요. 약속.' },
    { id: 'pc-taebaek', scene: 'sunflower', place: '태백 해바라기 마을', date: '결혼 10주년 여름', stamp: '7', text: '해바라기가 다 당신 쪽을 봐요. 10년 동안 고마웠어요.' },
    { id: 'pc-lisbon', scene: 'street', place: '리스본', date: '2011.04.03', stamp: '9', text: '언덕 골목마다 노란 전차. 당신이 좋아할 계단 퍼즐 같은 동네예요.' },
    { id: 'pc-lucerne', scene: 'lake', place: '루체른', date: '2005.09.14', stamp: '2', text: '호수가 거울 같아요. 마감 끝나면 같이 와요.' },
  ],
  clues: [
    {
      id: 'letter', num: 212, kind: 'letter', title: '작가의 편지', about: ['doha'], meta: '11/13 소인 · 솔밭우체국',
      summary: '사라지기 전날 부친 편지. "휴대폰을 찾으세요."',
      lines: [...LETTER_BODY, '— 윤도하'],
      stamp: '11.13',
      timeline: [{ at: '2026-11-13', text: '작가, 독자에게 편지를 부침 (솔밭우체국)', who: ['doha'] }],
    },
    {
      id: 'wedding-photo', num: 285, kind: 'photo', title: '액자 속 사진', about: ['doha', 'yunhee'], art: 'wedding', meta: '서재 벽',
      summary: '바닷가의 젊은 두 사람. 그녀는 파란 책을 안고 있다.',
      lines: ['액자 아래 글씨: "윤희와 — 1981년 여름"', '책 표지에 고래 그림.'],
      timeline: [{ at: '1981-07-01', text: '"윤희와 — 1981년 여름" 바닷가 사진', who: ['doha', 'yunhee'] }],
    },
    {
      id: 'calendar', num: 487, kind: 'calendar', title: '벽걸이 달력 (11월)', about: ['doha'], meta: '서재 벽',
      summary: '11/14에 "은행 10시 · 해경 2시". 11/17은 출간일.',
      rows: [['11/03', '윤희 기일'], ['11/14', '은행 10시 · 해경 2시'], ['11/17', '『마지막 퍼즐』 출간']],
      timeline: [
        { at: '2026-11-03', text: '윤희 기일', who: ['yunhee'] },
        { at: '2026-11-14 10:00', text: '작가 달력: 은행', who: ['doha'] },
        { at: '2026-11-14 14:00', text: '작가 달력: 해경', who: ['doha'] },
        { at: '2026-11-17', text: '『마지막 퍼즐』 출간일' },
      ],
    },
    {
      id: 'coat-left', num: 193, kind: 'object', title: '두고 간 겨울 코트', about: ['doha'], meta: '서재 문 옆',
      summary: '작가의 겨울 코트가 걸려 있다. 안주머니가 불룩하다.',
      lines: ['두꺼운 겨울 코트와 목도리.', '창밖 바닥은 젖어 있다. 그날 새벽부터 비.'],
      timeline: [{ at: '2026-11-14', text: '비 오는 새벽, 작가의 겨울 코트는 서재에 남았다', who: ['doha'] }],
    },
    {
      id: 'fake-note', num: 152, kind: 'letter', title: '봉인된 유서', about: ['doha', 'jaemin'], meta: '코트 안주머니 · 봉투',
      summary: '"윤희의 바다로 간다." 11월 14일 새벽의 날짜.',
      lines: ['재민에게, 그리고 나를 기억하는 모든 이에게.', '윤희와 결혼한 지 40년.', '오랫만에 마음이 편하다. 그녀 곁으로 가는 것이 나의 마지막 바램이다.', '나를 찾지 마라. 윤희의 바다로 간다.', '— 도하, 11월 14일 새벽'],
      moment: '유서…? 그는 스스로 떠난 것일까.',
      timeline: [{ at: '2026-11-14', text: '유서에 적힌 날짜: "11월 14일 새벽"', who: ['doha'] }],
    },
    {
      id: 'calendar-june', num: 102, kind: 'calendar', title: '6월의 동그라미', about: ['doha', 'yunhee'], meta: '벽걸이 달력 · 6월',
      summary: '6/27에 ♥. 결혼기념일.',
      rows: [['6/27', '♥ 결혼 45주년']],
      timeline: [{ at: '1981-06-27', text: '도하와 윤희 결혼 (올해 45주년)', who: ['doha', 'yunhee'] }],
    },
    {
      id: 'key-hook', num: 161, kind: 'object', title: '빈 열쇠 고리', about: ['doha'], meta: '서재 문 옆',
      summary: '차 키 고리만 비어 있다.',
      lines: ['현관 · 창고 · 차.', '차 키 고리만 비어 있다. 그날 밤 서재에 들어온 사람이라면 누구든 집어 갈 수 있었다.', '고래 모양 나무 열쇠고리를 걸던 자국이 남아 있다.'],
      timeline: [{ at: '2026-11-16', text: '서재의 차 키 고리가 비어 있다', who: ['doha'] }],
    },
    {
      id: 'caretaker-log', num: 449, kind: 'log', title: '관리 일지', about: ['no', 'doha'], meta: '노 씨 작성',
      summary: '11/13 ~ 11/14 기록. 한 장이 뜯겨 있다.',
      rows: [['11/13 22:40', '선생님께 유자차.'], ['11/13 22:50', '선생님 취침. 저도 일찍 잠.'], ['11/14 06:00', '선생님 산책 나가심 (뒷산 쪽).'], ['11/14 08:30', '돌아오지 않으셔서 신고.'], ['', '(바로 앞 장이 뜯겨 나갔다)']],
      timeline: [
        { at: '2026-11-13 22:40', text: '노 씨, 작가에게 유자차를 냄 (일지)', who: ['no', 'doha'] },
        { at: '2026-11-13 22:50', text: '노 씨 일지: 작가 취침, 자기도 일찍 잠', who: ['no'] },
        { at: '2026-11-14 06:00', text: '노 씨 일지: 작가가 뒷산 쪽으로 산책 나감', who: ['no', 'doha'] },
        { at: '2026-11-14 08:30', text: '노 씨, 실종 신고', who: ['no'] },
      ],
    },
    {
      id: 'proof', num: 246, kind: 'object', title: '『마지막 퍼즐』 교정지', about: ['doha', 'mikyung', 'haneul'], meta: '책상 위',
      summary: '마지막 문제 칸이 비어 있다. "마지막 문제는 아직."',
      lines: ['100번 문제 자리에 작가의 메모: "99번까지 다 됐다. 오랜만에 마음에 드는 원고. 마지막 문제는 독자가 채워 주는 것이 내 바람."', '여백에 빨간 펜: "선생님, 이번 주까지! — 서"', '구석의 연필 글씨: "하늘이 아이디어 (37, 52, 88)"'],
      timeline: [{ at: '2026-11-10', text: '교정지 99번까지 완성, 100번은 비워 둠', who: ['doha'] }],
    },
    {
      id: 'forced-drawer', num: 135, kind: 'object', title: '부서진 서랍', about: ['jaemin'], meta: '책상 서랍',
      summary: '자물쇠가 억지로 비틀려 열렸다. "비상금" 봉투가 비어 있다.',
      lines: ['나무 결이 새로 긁혔다.', '"비상금" 봉투는 비어 있고, 서류는 그대로다.'],
      timeline: [{ at: '2026-11-13', text: '그 밤, 누군가 서재 서랍을 비틀어 열었다' }],
    },
    {
      id: 'garage-empty', num: 231, kind: 'object', title: '빈 차고', about: ['doha', 'no'], meta: '서재 창밖',
      summary: '차고가 비어 있다.',
      lines: ['창밖으로 보이는 차고가 비어 있다.', '젖은 바닥에 바퀴 자국이 바다 쪽 길로 나 있다.'],
      timeline: [{ at: '2026-11-14', text: '작가의 차가 사라졌다 · 바퀴 자국은 바다 쪽 길로', who: ['doha'] }],
    },
    {
      id: 'c-pill-bag', num: 107, kind: 'object', title: '빈 약봉투', about: ['jaemin'], meta: '휴지통',
      summary: '"윤재민 님 · 수면제 7일분." 봉투가 비어 있다.',
      lines: ['솔밭약국 · 윤재민 님', '11/09 조제 · 취침 전 1정 · 7일분', '봉투가 비어 있다. 일곱 알 모두.'],
      timeline: [{ at: '2026-11-09', text: '솔밭약국, 재민의 수면제 7일분 조제', who: ['jaemin'] }],
    },
    {
      id: 'c-postcards', num: 227, kind: 'postcard', title: '엽서 여섯 장', about: ['yunhee', 'doha'], meta: '서재 벽',
      summary: '윤희가 여행지마다 서재로 부친 엽서. 우표가 제각각이다.',
      rows: [['해송리', '2023.11.02 · 고래 스티커'], ['프라하', '1996.05.20 · 우표 4'], ['밴프', '2019.10.08 · 우표 떨어짐'], ['태백', '결혼 10주년 여름 · 우표 7'], ['리스본', '2011.04.03 · 우표 9'], ['루체른', '2005.09.14 · 우표 2']],
      timeline: [
        { at: '1996-05-20', text: '윤희, 프라하에서 엽서', who: ['yunhee'] },
        { at: '2005-09-14', text: '윤희, 루체른에서 엽서', who: ['yunhee'] },
        { at: '2011-04-03', text: '윤희, 리스본에서 엽서', who: ['yunhee'] },
        { at: '2019-10-08', text: '윤희, 밴프에서 엽서 ("같이 와요. 약속.")', who: ['yunhee'] },
      ],
    },
    {
      id: 'c-last-postcard', num: 103, kind: 'postcard', title: '윤희의 마지막 엽서', about: ['yunhee', 'doha'], meta: '엽서 벽 · 해송리 소인 2023.11.02',
      summary: '"내일 새벽, 바닷가에서 그 일을 직접 물어볼게요."',
      lines: ['도하 씨, 바다 집은 여전히 추워요.', '내일 새벽, 바닷가에서 그 일을 직접 물어볼게요.', '당신은 걱정 말고 원고 끝내요. — 윤희'],
      moment: '그 다음 날이… 윤희의 기일이었다.',
      timeline: [
        { at: '2023-11-02', text: '윤희, 해송리에서 마지막 엽서를 부침', who: ['yunhee'] },
        { at: '2023-11-03', text: '윤희가 바닷가에서 "그 일"을 묻기로 한 새벽', who: ['yunhee'] },
      ],
    },
    {
      id: 'torn-page', num: 431, kind: 'log', title: '뜯겨 나간 일지 한 장', about: ['no', 'jaemin'], bonus: true, meta: '서랍 밑',
      summary: '11/13 밤의 기록. 23:00 ~ 00:20.',
      rows: [['11/13 23:00', '재민 씨 방문. 선생님과 언성이 높아짐.'], ['23:40', '서재에서 서랍 부수는 소리.'], ['11/14 00:20', '재민 씨 나감. 차고 쪽으로 가는 걸 봄.']],
      lines: ['깨끗이 찢어 서랍 밑으로 밀어 넣은 종이. 관리 일지의 그 장이다.'],
      timeline: [
        { at: '2026-11-13 23:00', text: '뜯긴 일지: 재민 방문, 작가와 언성', who: ['jaemin', 'no'] },
        { at: '2026-11-13 23:40', text: '뜯긴 일지: 서재에서 서랍 부수는 소리', who: ['jaemin', 'no'] },
        { at: '2026-11-14 00:20', text: '뜯긴 일지: 재민이 차고 쪽으로 나감', who: ['jaemin', 'no'] },
      ],
    },
    {
      id: 'c-log-rubbing', num: 136, kind: 'log', title: '일지에 눌린 글씨', about: ['no', 'doha'], bonus: true, meta: '관리 일지 · 11/12 칸 아래',
      summary: '11/12 칸 아래, 누군가 이 일지를 받침 삼아 쓴 글씨가 떠올랐다.',
      rows: [['11/12 칸 아래', '"나를 찾지 마라."'], ['', '"윤희의 바다로 간다."'], ['', '"오랫만에 마음이 편하다."'], ['', '(위에 종이를 대고 꾹꾹 눌러 쓴 자국)']],
      moment: '유서의 문장이… 11/12의 일지 위에 눌려 있다.',
      timeline: [{ at: '2026-11-12', text: '누군가 관리 일지를 받침 삼아 유서 문장을 씀', who: ['no'] }],
    },
    {
      id: 'receipt', num: 251, kind: 'receipt', title: '구겨진 영수증', about: ['jaemin'], bonus: true, meta: '휴지통',
      summary: '하루편의점 솔밭점 22:52 · 회원 윤재*',
      rows: [['바나나우유', '1,800'], ['삼각김밥 참치', '1,500'], ['합계', '3,300']],
      lines: ['하루편의점 솔밭점', '11/13 22:52 · 회원 윤재*'],
      timeline: [{ at: '2026-11-13 22:52', text: '하루편의점 솔밭점 결제 · 회원 윤재*', who: ['jaemin'] }],
    },
    {
      id: 'pattern-note', num: 315, kind: 'memo', title: '금고 속 쪽지', about: ['doha'], meta: '책 속 금고',
      summary: '작가의 퍼즐 규칙 메모.',
      lines: ['숫자 = 그 칸을 두르는 선의 수.', '고리는 하나.'],
      timeline: [{ at: '2026-11-13', text: '작가, 휴대폰과 규칙 쪽지를 책 속 금고에 숨김', who: ['doha'] }],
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
      { id: 'past', label: '3년 전 한윤희의 죽음에 얽힌 일이 드러날 참이었다' },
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

/** The 결정적 증거 deduction's id (the card itself, title and all, comes from the server once made). */
export const DECISIVE = 'd-ghostwriter';

export const LOCK = Object.fromEntries(EPISODE.locks.map((l) => [l.id, l])) as Record<string, Episode['locks'][number]>;
export const CHAR = Object.fromEntries(EPISODE.characters.map((c) => [c.id, c])) as Record<string, Episode['characters'][number]>;
