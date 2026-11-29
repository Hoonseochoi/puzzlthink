// 「사라진 퍼즐 작가의 서재」 guide: how to play and how hints work, with no spoilers (no codes, no culprit).
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'missingStudy',
  origin: { kind: 'original' },
  updated: '2026-11-29',
  related: ['slitherlink', 'nonogram', 'colorlink', 'propositionGo'],
  ko: {
    meta: {
      title: '사라진 퍼즐 작가의 서재 공략 — 스포일러 없는 플레이 방법과 힌트 쓰는 법',
      description: '무료 미스터리 탈출 게임 「사라진 퍼즐 작가의 서재」를 처음 하는 분을 위한 안내. 서재 살펴보기, 사건 노트, 휴대폰 앱, 퍼즐 잠금, 돋보기 힌트, 신고와 결말까지 정답 없이 설명해요.',
      keywords: ['사라진 퍼즐 작가의 서재 공략', '미스터리 게임 공략', '방탈출 게임 힌트', '휴대폰 추리 게임'],
    },
    title: '사라진 퍼즐 작가의 서재 — 플레이 방법',
    gamePageTitle: '사라진 퍼즐 작가의 서재 플레이 방법 (스포일러 없음)',
    lead: '정답 없이, 막혔을 때 어디서부터 다시 보면 되는지만 알려 드려요.',
    intro: [
      '퍼즐 크라임 EP.1. 퍼즐 작가 윤도하가 마지막 퍼즐집 출간 사흘 전에 사라졌어요. 당신에게 온 편지 한 통을 들고 그의 서재에 들어가, 숨겨진 휴대폰을 찾아 열고, 그날 밤 무슨 일이 있었는지 밝히는 1인용 미스터리 게임이에요.',
      '한 편은 30~40분, 진행은 자동으로 저장돼요. 로그인하면 다른 기기에서도 이어 하고, 처음 끝낸 기록이 랭킹에 올라가요.',
    ],
    summary: '서재와 휴대폰 속 단서를 조합해 실종·자살·살인을 가려내는 30분 미스터리. 스포일러 없는 안내.',
    sections: [
      {
        id: 'how', title: '어떻게 하나요', onGamePage: true,
        blocks: [
          { type: 'steps', items: [
            { title: '편지를 읽어요', body: '모든 첫 단서는 편지 안에 있어요. 소인(우체국 도장)까지 꼼꼼히.' },
            { title: '서재를 살펴봐요', body: '물건을 누르면 가까이서 볼 수 있어요. 한동안 아무것도 누르지 않으면 아직 안 본 곳이 은은하게 빛나요.' },
            { title: '사건 노트에 모아요', body: '찾은 단서는 카드로 쌓여요. 카드를 열어 핀으로 용의자에게 붙이면 알리바이와 동기를 한눈에 볼 수 있어요.' },
            { title: '휴대폰을 열어요', body: '휴대폰 잠금은 슬리더링크, 숨긴 앨범은 노노그램, 보안 폴더는 컬러 잇기. 모두 쉬운 크기예요.' },
            { title: '조합하고 신고해요', body: '사건 노트에서 단서 두 장을 맞대면 추리 카드가 생겨요. 마지막 신고에서는 사건의 성격, 범인, 동기, 장소마다 근거가 될 증거를 내야 해요. 범인만큼은 정황이 아닌 결정적 증거 한 장이 필요해요. 결말은 다섯 가지예요.' },
          ] },
        ],
      },
      {
        id: 'hints', title: '돋보기 힌트', onGamePage: true,
        blocks: [
          { type: 'table', head: ['단계', '알려 주는 것', '돋보기'], rows: [['①', '어디를 볼까', '1개'], ['②', '무엇을 할까', '2개'], ['③', '정답', '3개']] },
          { type: 'list', items: [
            '돋보기 2개로 시작해요. 잠금을 하나 풀 때마다, 숨은 단서를 찾을 때마다 1개씩 늘어요.',
            '돋보기가 모자라면 로그인한 회원은 피스로 모자란 만큼 채울 수 있어요 (1피스 = 돋보기 1개).',
            '끝날 때 남은 돋보기는 하나에 50점이에요. 틀린 비밀번호는 시간에 30초가 더해져요.',
          ] },
        ],
      },
      {
        id: 'tips', title: '막혔을 때', onGamePage: true,
        blocks: [
          { type: 'list', items: [
            '화면 위 「목표」 한 줄이 늘 다음에 할 일을 알려 줘요.',
            '비밀번호는 날짜, 이름, 번호, 그림 속 숫자처럼 단서에 그대로 적혀 있어요. 서재의 달력은 넘겨 볼 수 있어요.',
            '사진은 가운데만 보지 말고 뒤편과 구석까지 보세요.',
            '용의자마다 동기가 있어요. 그 시간에 어디 있었는지 증거로 하나씩 확인해 보세요. 흔들려 보이는 알리바이도 조합하면 달라져요.',
          ] },
          { type: 'callout', tone: 'tip', text: '시스템 뒤로 가기를 눌러도 게임이 꺼지지 않아요. 열린 창 하나만 닫혀요.' },
        ],
      },
    ],
    faq: [
      { q: '사라진 퍼즐 작가의 서재는 얼마나 걸리나요?', a: '한 편 30~40분이에요. 중간에 나가도 자동 저장되어 이어 할 수 있어요.' },
      { q: '로그인해야 하나요?', a: '지금은 후원자 먼저 공개 중이라 후원자 계정으로 로그인해야 플레이할 수 있어요. 모두에게 열리면 로그인 없이도 끝까지 할 수 있고, 진행은 이 기기에 저장돼요. 로그인하면 다른 기기에서 이어 하고 랭킹에 올라가요.' },
      { q: '퍼즐이 어렵나요?', a: '슬리더링크 7×7 점, 노노그램 8×8, 컬러 잇기 6×6으로 모두 쉬운 크기예요. 막히면 돋보기 힌트로 단계별 도움을 받을 수 있어요.' },
      { q: '결말은 몇 개인가요?', a: '다섯 가지예요. 진짜 결말 「마지막 퍼즐」과 「늦은 구조」, 그리고 잘못된 추리가 부르는 세 가지 결말. 보너스 질문을 증거와 함께 맞히면 진짜 결말에 장면이 하나 더 있어요.' },
    ],
    cta: { title: '서재 문 앞에 편지가 와 있어요', body: '편지를 뜯고 서재로 들어가 보세요.', button: '사라진 퍼즐 작가의 서재 시작' },
  },
  en: {
    meta: {
      title: "The Missing Puzzle Maker's Study — how to play, spoiler-free",
      description: "A spoiler-free guide to the free mystery escape game The Missing Puzzle Maker's Study: exploring the study, the case notebook, the phone's apps, the puzzle locks, magnifier hints, the report and the endings.",
      keywords: ["The Missing Puzzle Maker's Study guide", 'mystery game guide', 'escape game hints'],
    },
    title: "The Missing Puzzle Maker's Study — how to play",
    lead: 'No answers here: only where to look again when you are stuck.',
    intro: [
      "Puzzle Crime EP.1. Puzzle maker Yun Doha vanished three days before his last book came out. Take the letter he sent you into his study, find and unlock his hidden phone, and work out what happened that night. The story text is in Korean for now.",
      'One episode takes 30–40 minutes and saves itself. Sign in to resume on another device and put your first finish on the ranking.',
    ],
    summary: 'A 30-minute mystery: combine clues from a study and a phone to tell missing, suicide and murder apart. Spoiler-free.',
    sections: [
      {
        id: 'how', title: 'How to play', onGamePage: true,
        blocks: [
          { type: 'steps', items: [
            { title: 'Read the letter', body: 'The first clues are in it, down to the postmark.' },
            { title: 'Look around the study', body: 'Tap things to look closer. Spots you have not looked at glow softly after a while.' },
            { title: 'Collect in the notebook', body: 'Every clue becomes a card. Pin cards to suspects to see alibis and motives at a glance.' },
            { title: 'Open the phone', body: 'The phone opens with Slitherlink, the hidden album with Nonogram, the secure folder with Color Link. All small, easy boards.' },
            { title: 'Combine and report', body: 'Put two clue cards together to make a deduction. In the report every answer needs evidence, and the culprit needs decisive evidence, not just circumstance. Five endings.' },
          ] },
        ],
      },
      {
        id: 'hints', title: 'Magnifier hints', onGamePage: true,
        blocks: [
          { type: 'table', head: ['Tier', 'Tells you', 'Magnifiers'], rows: [['①', 'where to look', '1'], ['②', 'what to do', '2'], ['③', 'the answer', '3']] },
          { type: 'list', items: ['You start with 2. Each lock you open and each hidden clue you find adds 1.', 'Short of magnifiers? Signed-in members can pay the rest in pieces (1 piece = 1 magnifier).', 'Each magnifier left at the end is worth 50 points. A wrong code adds 30 s to your time.'] },
        ],
      },
    ],
    faq: [
      { q: 'How long is it?', a: '30–40 minutes. It saves itself, so you can stop and come back.' },
      { q: 'Do I need an account?', a: 'For now, yes: Puzzle Crime opens to supporters first, so you sign in with a supporter account. Once it opens to everyone you can play to the end without one; progress is kept on this device. Sign in to resume elsewhere and join the ranking.' },
      { q: 'How many endings are there?', a: 'Five: the true ending "The Last Puzzle", "A Late Rescue", and three that a wrong deduction leads to.' },
    ],
    cta: { title: 'A letter is waiting at the study door', body: 'Open it and step inside.', button: "Start The Missing Puzzle Maker's Study" },
  },
};

export default guide;
