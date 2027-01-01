// 퍼즐스테이지 (PUZZLSTAGE) guide. Checked against src/lib/stage/play.ts (windows, score, fever, grades), level.ts
// (difficulty rules, speed, stars), rewards.ts (what opens what), 20280101005100_stage_rank.sql (rankings) and src/components/puzzleStage/stageEngine.ts (holds,
// flicks, slides), StagePlay.tsx (keys, pause) and studio/StudioSettings.tsx (sound, vibration). Albums keep being added: no album count or list
// here (the game page draws its own from songs.ts: components/puzzleStage/StageSongList.tsx).
import type { GameGuide } from './types';
import { KeysFigure, StoneFigure } from '@/components/puzzleStage/StageFigures';

const guide: GameGuide = {
  game: 'puzzleStage',
  origin: { kind: 'original' },
  updated: '2027-01-01',
  related: ['oxQuiz', 'puzzleHalf', 'blockstack', 'fogSlither'],
  ko: {
    meta: {
      title: '퍼즐스테이지 공략 — 리듬게임 잘하는 법, 박자 맞추기부터 S등급까지 | PUZZLTHINK',
      description: '무료 웹 리듬게임 퍼즐스테이지(PUZZLSTAGE) 하는 법과 공략. 네 가지 돌 치는 법, 이어폰에 맞춘 박자 조절, 난이도 고르기, 피버와 점수 계산, S등급 조건, 스킨과 노트 여는 법, 내 노래 보내는 법까지 정리했어요.',
      keywords: ['리듬게임 잘하는 법', '리듬게임 공략', '리듬게임 싱크 맞추기', '무료 리듬게임', '웹 리듬게임', '모바일 리듬게임', '퍼즐스테이지 공략', 'PUZZLSTAGE'],
    },
    title: '퍼즐스테이지 공략: 박자 맞추기부터 S등급까지',
    lead: '손이 빠른 것보다, 박자가 내 기기에 맞는 것이 먼저예요.',
    gamePageTitle: '퍼즐스테이지: 설치 없이 바로 하는 무료 웹 리듬게임',
    intro: [
      '퍼즐스테이지(PUZZLSTAGE)는 **노래에 맞춰 내려오는 바둑알을 치는 무료 4키 리듬게임**이에요. 설치도 가입도 없이 브라우저에서 바로 시작해요. 휴대폰은 손가락으로, PC는 키보드 네 개로 쳐요.',
      '한 곡은 2~3분이고, 음반마다 쉬움 · 중간 · 어려움 세 가지 무대가 있어요. 중간에 틀려도 노래가 끝날 때까지 칠 수 있으니 편하게 시작해 보세요.',
      '이 글은 처음 치는 분이 가장 많이 막히는 「박자가 안 맞는 느낌」부터 풀고, 그다음에 등급과 점수를 올리는 법으로 넘어가요.',
    ],
    summary: '네 가지 돌 치는 법, 이어폰 박자 맞추기, 난이도 고르기, 피버와 점수, 등급 기준과 보상.',
    sections: [
      { id: 'stones', onGamePage: true, title: '네 가지 돌 치는 법', lead: '돌의 색이 곧 치는 방법이에요.', blocks: [
        { type: 'steps', items: [
          { title: '흰 돌: 톡 치기', body: '돌이 **판정선에 닿는 순간** 그 줄을 눌러요. 선 위를 정확히 누를 필요는 없어요. 선 아래 칸은 어디를 눌러도 똑같이 인정돼요.', figure: <StoneFigure kind="tap" /> },
          { title: '보라 이음돌: 누르고 있기', body: '머리가 닿을 때 누르고 꼬리가 올 때까지 버텨요. **머리와 꼬리를 따로 판정**해요. 머리를 놓쳤거나 중간에 손이 떨어져도, 끝나기 전에 다시 누르면 꼬리는 GOOD으로 살릴 수 있어요.', figure: <StoneFigure kind="hold" /> },
          { title: '튕김돌: 화살표 쪽으로 밀기', body: '**빨강은 왼쪽, 파랑은 오른쪽**이에요. 누른 순간으로 판정하고, 누르고 나서 짧게 밀어 주면 돼요. 누르기만 하고 안 밀면 아무리 정확해도 GOOD까지만 나와요.', figure: <StoneFigure kind="flick" /> },
          { title: '초록 흐름돌: 옆 줄로 따라가기', body: '누른 채로 길을 따라 **끝나는 줄까지** 옮겨 가요. 손가락을 밀어도 되고, 다른 손가락으로 끝나는 줄을 이어 눌러도 돼요. 못 옮기고 버티기만 하면 꼬리가 GOOD이에요.', figure: <StoneFigure kind="slide" /> },
        ] },
      ] },
      { id: 'controls', onGamePage: true, title: '휴대폰과 PC 키보드에서 치는 법', lead: '네 줄은 똑같고, 치는 손만 달라요.', blocks: [
        { type: 'h3', text: '휴대폰: 엄지 두 개' },
        { type: 'list', items: [
          '**왼쪽 두 줄은 왼손, 오른쪽 두 줄은 오른손 엄지**가 맡아요. 모든 무대를 엄지 두 개로 칠 수 있게 만들어서, 이 버릇만 들이면 손이 꼬이지 않아요.',
          '앱을 받을 필요가 없어요. 주소를 열면 브라우저 안에서 바로 시작해요.',
          '작업실 설정(톱니바퀴)에서 **치는 소리**를 켜고 끌 수 있어요. 진동을 지원하는 휴대폰에는 **누를 때 진동**도 나와요.',
          '치다가 뒤로 가기를 건드려도 판이 날아가지 않아요. 잠깐 멈추고, 「이어서 하기」를 누르면 한 마디 앞에서 이어져요.',
        ] },
        { type: 'h3', text: 'PC: 키보드 네 개 (4키)' },
        { type: 'figure', node: <KeysFigure left="왼손" right="오른손" />, caption: '왼쪽 두 줄은 A · S, 오른쪽 두 줄은 K · L. 한글 자판 상태여도 그대로 돼요. Esc를 누르면 잠깐 멈춰요.' },
        { type: 'p', text: '키보드에서는 튕김돌을 **누르기만** 하면 되고, 흐름돌은 끝나는 줄의 키를 이어 누르면 돼요. 손 배치와 연습 순서는 [4키 리듬게임 잘하는 법](/board-games/4-key-rhythm-game)에 있어요.' },
      ] },
      { id: 'timing', onGamePage: true, level: 'beginner', title: '박자가 안 맞을 때: 이어폰과 박자 조절', lead: '점수가 안 나오는 까닭의 절반은 손이 아니라 소리 지연이에요.', blocks: [
        { type: 'p', text: '소리는 기기와 이어폰을 거치면서 조금 늦게 들려요. 특히 **블루투스 이어폰은 유선보다 많이 늦어요.** 귀에 들리는 대로 쳐도 게임에서는 「늦음」이 돼 버려요. 그래서 퍼즐스테이지는 내 기기에 맞춰 박자를 옮길 수 있게 했어요.' },
        { type: 'list', ordered: true, items: [
          '**15초 튜토리얼을 먼저 해요.** 돌 네 가지를 익히는 동안 내가 얼마나 빠르고 늦는지 재서, 끝나면 이 기기의 박자를 알아서 맞춰 줘요.',
          '**결과 화면의 안내를 봐요.** 한 판 전체가 한쪽으로 치우쳐 있으면 몇 ms인지 알려 주고, 「이 판에 맞게 조정하기」 버튼으로 바로 고칠 수 있어요.',
          '**조금만 더 맞추고 싶다면** 「박자 조절」의 + 와 − 를 눌러요. 한 번에 5ms씩 움직여요. 제때 쳤는데 늦음으로 나오면 +, 빠름으로 나오면 − 예요.',
        ] },
        { type: 'callout', tone: 'tip', title: '이어폰을 바꾸면 다시 맞춰요', text: '스피커, 유선 이어폰, 블루투스는 늦는 정도가 서로 달라요. 바꿔 끼웠다면 작업실 설정(톱니바퀴)의 「15초 튜토리얼로 맞추기」를 한 번 더 해 주세요. 가장 안정적인 것은 유선 이어폰이나 기기 스피커예요.' },
      ] },
      { id: 'difficulty', onGamePage: true, title: '난이도 고르는 법', blocks: [
        { type: 'table', fit: true, head: ['난이도', '어떤 무대예요?', '이럴 때 골라요'], rows: [
          ['쉬움', '큰 박에만 하나씩. 튕김돌과 흐름돌이 없어요. 돌이 천천히 내려와요.', '리듬게임이 처음일 때'],
          ['중간', '반 박까지. 튕김돌과 흐름돌이 가끔 나와요.', '쉬움에서 A가 나올 때'],
          ['어려움', '노래에 들리는 소리를 가득 담았어요. 두 개를 같이 치는 곳이 나오고, 돌이 빨리 내려와요.', '중간이 손에 익었을 때'],
        ] },
        { type: 'p', text: '난이도 옆의 **빨간 바둑알 다섯 개**는 그 무대가 얼마나 바쁜지예요. 사람이 매긴 별점이 아니라 1초에 손이 하는 일을 채보에서 계산한 값이라, 다른 음반끼리도 그대로 비교할 수 있어요. 같은 「어려움」이라도 음반에 따라 세 개일 수도 다섯 개일 수도 있어요.' },
      ] },
      { id: 'score', onGamePage: true, title: '판정, 등급, 피버', blocks: [
        { type: 'table', fit: true, head: ['판정', '어긋난 정도', '정확도', '점수'], rows: [
          ['PERFECT', '0.04초 안', '100%', '1,200'],
          ['GREAT', '0.08초 안', '100%', '840'],
          ['GOOD', '0.13초 안', '35%', '400'],
          ['MISS', '그보다 멀 때', '0%', '0 · 콤보가 끊겨요'],
        ], caption: '점수에는 콤보 하나마다 3점이 더 붙어요 (콤보 200까지, 최대 600점).' },
        { type: 'p', text: '**등급은 점수가 아니라 정확도로 정해요.** S는 95%, A는 88%, B는 78%, C는 60%부터이고 그 아래는 D예요. 피버를 많이 터뜨려도 등급은 그대로라서, 등급을 올리려면 GOOD과 MISS를 줄이는 것이 중요해요. PERFECT와 GREAT의 차이는 점수와 순위에서 나요.' },
        { type: 'p', text: '**피버**는 콤보가 100, 200, 300…에 닿을 때 시작해서 **여덟 마디** 동안 이어져요. 그동안 점수가 두 배예요. 하나라도 놓치면 바로 끝나요.' },
      ] },
      { id: 's-grade', level: 'intermediate', title: 'S등급까지: 계산과 연습 순서', lead: '몇 개까지 틀려도 되는지 알면 덜 떨려요.', blocks: [
        { type: 'list', items: [
          '**GREAT까지는 다 맞은 것으로 쳐요.** 하나도 놓치지 않았다면 GOOD이 열세 개 중 하나를 넘지 않을 때 S예요. GOOD 하나는 정확도를 0.65개만큼 깎고, S까지 깎여도 되는 몫은 전체의 5%니까요.',
          '**MISS가 가장 아파요.** 정확도를 한 개 통째로 깎고 콤보도 끊겨요. 어려운 자리에서는 정확하게 치려다 놓치는 것보다 GOOD으로라도 치는 편이 나아요.',
          '300개짜리 무대라면 MISS만으로 셀 때 15개까지가 S예요. 이음돌과 흐름돌은 머리와 꼬리를 따로 세니까 실제로는 노트 수보다 조금 더 많아요.',
        ] },
        { type: 'h3', text: '점수를 올리고 싶다면' },
        { type: 'list', items: [
          '콤보를 200까지 이어 두면 돌 하나에 600점이 더 붙어요. 그 상태의 PERFECT는 1,800점, 피버 중에는 3,600점이에요.',
          '한 번 놓치면 콤보가 0부터라서, 피버까지 다시 100개를 이어야 해요. 노래가 가장 바빠지는 후렴 앞에서는 욕심내지 말고 콤보를 지키세요.',
        ] },
        { type: 'h3', text: '빨리 느는 연습 순서' },
        { type: 'cards', items: [
          { title: '1. 돌보다 노래를 들어요', body: '돌은 노래에 들리는 소리에 맞춰 놓여 있어요. 눈으로 선만 보면 자꾸 빨라지기 쉬워요. 드럼을 듣고 손을 맡겨 보세요.' },
          { title: '2. 시선은 선보다 조금 위', body: '판정선을 뚫어지게 보면 다음 돌이 안 보여요. 화면 가운데쯤을 보면서 두세 개 뒤를 미리 읽어요.' },
          { title: '3. 빠름과 늦음을 봐요', body: '결과의 「빠름 / 늦음」이 한쪽으로 몰려 있으면 박자 조절 문제, 양쪽이 비슷하면 손의 문제예요. 고치는 방법이 달라요.' },
          { title: '4. 손은 두 줄씩 나눠요', body: '한 손이 반대쪽 줄까지 건너가면 다음 돌이 늦어요. 왼손과 오른손이 맡은 두 줄을 지키는 버릇부터 들이세요.' },
        ] },
        { type: 'callout', tone: 'note', title: '잠깐 나가도 괜찮아요', text: '다른 앱으로 넘어가거나 전화가 오면 무대가 저절로 멈춰요. 멈출 때 누르고 있던 이음돌은 놓친 것으로 하지 않아요.' },
      ] },
      { id: 'rewards', title: '작업실: 스킨과 노트 여는 법', lead: '돈으로 여는 것은 없어요. 모두 실력으로 열려요.', blocks: [
        { type: 'p', text: '아래 「작업실」 탭에서 **무대 스킨 · 노트 · 노트패드**를 따로 고를 수 있어요. 조건은 대부분 「바둑알 몇 개짜리 무대에서 어떤 등급」이고, 더 어려운 무대나 더 높은 등급으로 깨면 아래 조건도 같이 채워져요.' },
        { type: 'table', head: ['무대', 'B 이상', 'A 이상', 'S'], rows: [
          ['돌 2개', '퍼즐 조각 노트', '바둑판 노트패드', '—'],
          ['돌 3개', '퍼즐띵 돌 노트', '건반 노트패드', '별 헤는 바둑판 스킨'],
          ['돌 4개', '드럼 패드', '바이닐 노트', '네온 시티 스킨'],
          ['돌 5개', '보석 노트', '유리 궁전 스킨 · 소리 물결 패드', '왕의 무대 스킨 · 왕관 돌 · 왕의 단상'],
        ], caption: '이것 말고도, 무대 여섯 곳에서 B 이상이면 오로라 스킨이, 음반의 어려움에서 A 이상이면 그 음반의 스킨이 열려요.' },
        { type: 'p', text: '잠긴 것도 눌러 보면 크게 미리 볼 수 있고, 여는 방법이 함께 나와요. **로그인하고 치면** 등급과 받은 보상이 계정에 남아서 다른 기기에서도 이어져요. 로그인하지 않으면 이 기기의 브라우저에만 남아요.' },
      ] },
      { id: 'ranking', title: '순위와 프로필 아이콘', blocks: [
        { type: 'p', text: '로그인하고 끝까지 친 판은 서버가 처음부터 다시 채점해서 순위에 올려요. 「기록실」 탭에서 볼 수 있어요. 어떤 음반을 많이 치는지는 「인기차트」 탭에 있고, 매주 월요일 0시(한국 시간)에 새로 시작해요.' },
        { type: 'list', items: [
          '**곡별 랭킹**은 음반과 난이도마다 따로 있고, 한 사람의 가장 좋은 판 하나만 올라가요. 점수가 같으면 먼저 세운 사람이 위예요.',
          '**종합 랭킹**은 음반마다 어려움에서 낸 최고 점수를 모두 더한 값이에요. 한 음반만 파는 것보다 모든 음반의 어려움을 한 번씩 치는 편이 빨리 올라가요.',
          '**프로필 아이콘**도 있어요. 돌 2개 이상 무대에서 B를 받으면 「데뷔 무대」, 돌 5개 무대에서는 B · A · S마다 하나씩, 음반의 어려움에서 A 이상이면 그 음반의 아이콘을 받아요. 아이콘은 로그인하고 친 판으로만 받아요.',
        ] },
      ] },
      { id: 'duel', onGamePage: true, title: '친구랑 1:1 대결하는 법', lead: '같은 노래를 동시에 치고, 점수로 서로 밀어내요.', blocks: [
        { type: 'list', ordered: true, items: [
          'STAGE 화면의 **「친구랑 1:1 대결」**에서 방을 만들고, 링크나 초대 코드 4자리를 친구에게 보내요. 로그인하지 않아도 할 수 있어요.',
          '노래와 난이도는 둘 다 고를 수 있어요. **둘 다 준비를 누르면** 3, 2, 1 하고 같은 순간에 시작해요.',
          '맨 위 게이지는 점수 차이예요. 앞선 쪽이 밀어내고, **피버일 때는 밀어내는 속도가 더 빨라요.** 내 콤보는 왼쪽, 친구 콤보는 오른쪽에 옅게 보여요.',
          '노래가 끝났을 때 점수가 높은 사람이 이겨요. 대결은 멈출 수 없고, 중간에 나가면 져요.',
        ] },
        { type: 'p', text: '둘 다 로그인했다면 기록실의 **친구대전 랭킹**에 승점이 쌓여요. 이기면 3점, 비기면 1점이고, 같은 친구와는 하루 다섯 판까지 점수가 돼요. 주간 순위는 월요일 0시(한국 시간)에 새로 시작해요.' },
      ] },
      { id: 'your-song', title: '내 노래로 무대 만들기', blocks: [
        { type: 'p', text: '퍼즐스테이지의 노래는 AI로 만들었어요 (Google Gemini). 여러분이 **AI로 만든 노래**도 받아요. 첫 화면 아래의 「여러분이 직접 퍼즐스테이지를 만들어 보세요!」를 누르면 보내는 양식과 AI로 노래 만드는 법이 있어요.' },
        { type: 'list', items: [
          '메일에 노래 파일이나 공유 링크를 넣고, 닉네임 · 곡 제목 · 쓴 AI 서비스 · 한 줄 소개를 채워 보내요.',
          '**저작권이 있는 기존 노래는 안 돼요.** 커버, 샘플, 남의 가사, 실제 가수의 목소리를 흉내 낸 곡도 받을 수 없고, 상업적으로 써도 되는 곡이어야 해요.',
          '하나하나 듣고 고르기 때문에 모두 실리지는 않아요. 실리면 앨범 커버와 곡 참여자에 이름이 들어가고, 「작곡가」 아이콘을 드려요.',
        ] },
      ] },
    ],
    faq: [
      { q: '설치하거나 가입해야 하나요?', a: '아니요. 휴대폰과 PC의 브라우저에서 바로 할 수 있고, 로그인하지 않아도 모든 음반과 난이도를 칠 수 있어요. 무료예요.' },
      { q: '친구랑 같이 할 수 있나요?', a: '네. 「친구랑 1:1 대결」에서 방을 만들어 링크를 보내면, 같은 노래를 동시에 치면서 점수로 밀어내는 대결을 할 수 있어요. 로그인하지 않아도 돼요.' },
      { q: '몇 키 리듬게임인가요? 키보드로도 할 수 있나요?', a: '네 줄짜리 4키 리듬게임이에요. PC에서는 키보드 A · S · K · L로 치고, 휴대폰에서는 같은 네 줄을 손가락으로 쳐요. 키를 D · F · J · K로 바꾸는 설정은 아직 없어요.' },
      { q: '5키, 6키, 7키로도 할 수 있나요?', a: '아니요. 퍼즐스테이지는 모든 무대가 4키예요. 6키나 7키가 되는 다른 웹 리듬게임은 보드게임 백과의 「웹 리듬게임 추천」 글에 정리해 두었어요.' },
      { q: '휴대폰에서 하면 데이터를 많이 쓰나요?', a: '노래 파일은 한 곡에 3MB쯤이에요. 고른 노래만 받고, 다른 노래를 미리 다 내려받지는 않아요.' },
      { q: '블루투스 이어폰으로 해도 되나요?', a: '할 수 있어요. 다만 소리가 늦게 들리니 15초 튜토리얼로 박자를 먼저 맞춰 주세요. 그래도 들쭉날쭉하면 유선 이어폰이나 스피커가 나아요.' },
      { q: '노트가 내려오는 속도를 바꿀 수 있나요?', a: '따로 고르는 버튼은 없어요. 난이도와 노래의 빠르기에 맞춰 정해져 있어요. 빠르게 느껴지면 한 단계 쉬운 난이도로 해 보세요. 돌이 더 천천히 내려와요.' },
      { q: '중간에 많이 틀리면 게임이 끝나나요?', a: '아니요. 몇 개를 놓쳐도 노래가 끝날 때까지 칠 수 있어요. 콤보만 0부터 다시 시작해요.' },
      { q: '소리가 안 나와요.', a: '기기의 음량과 무음 모드를 먼저 확인해 주세요. 이어폰을 뺐다 끼웠다면 무대가 멈춰 있을 수 있어요. 「이어서 하기」를 누르면 돼요. 그래도 안 되면 작업실 설정의 「오류 제보」로 알려 주세요.' },
      { q: '내 기록은 어디에 있나요?', a: '「기록실」 탭에 이 기기에서 세운 최고 등급과 점수가 음반과 난이도마다 있어요. 로그인하고 친 판은 같은 탭의 순위에도 올라가요.' },
      { q: '노래는 누가 만들었나요?', a: 'AI로 만든 노래예요 (Google Gemini). 유저가 보내 준 곡이 실리면 자켓과 곡 설명에 보내 주신 분의 닉네임이 나와요.' },
    ],
    cta: { title: '첫 무대, 오를 준비 됐나요?', body: '15초 튜토리얼로 박자부터 맞추고, 쉬움 한 곡이면 충분해요.', button: '퍼즐스테이지 하러 가기' },
  },
  en: {
    meta: {
      title: 'PUZZLSTAGE guide — how to get better at a rhythm game, from timing to S grade | PUZZLTHINK',
      description: 'How to play PUZZLSTAGE, a free browser rhythm game: hitting the four kinds of stones, setting the timing for your earphones, choosing a difficulty, how fever and score work, what an S grade takes, unlocking skins and notes, and sending in a song.',
      keywords: ['how to get better at rhythm games', 'rhythm game tips', 'rhythm game timing offset', 'free online rhythm game', 'browser rhythm game', 'rhythm game bluetooth delay', 'PUZZLSTAGE guide'],
    },
    title: 'PUZZLSTAGE guide: from timing to an S grade',
    lead: 'Fast hands come second. First, make the beat match your device.',
    gamePageTitle: 'PUZZLSTAGE: a free 4 key rhythm game in your browser',
    intro: [
      'PUZZLSTAGE is a **free 4 key rhythm game in which go stones fall to the music and you hit them on the beat**. It runs in the browser with nothing to install and no sign-up: fingers on a phone, four keys on a computer.',
      'A song lasts two to three minutes, and every album has three stages, Easy, Normal and Hard. You play to the end of the song however much you miss, so there is nothing to be afraid of.',
      'This guide starts with the thing that stops most beginners, the feeling that the beat is off, and then moves on to grades and scores.',
    ],
    summary: 'The four stones, timing with earphones, choosing a difficulty, fever and score, grades and rewards.',
    sections: [
      { id: 'stones', onGamePage: true, title: 'How to hit the four stones', lead: 'The colour tells you what to do.', blocks: [
        { type: 'steps', items: [
          { title: 'White: tap', body: 'Press the lane **the moment the stone meets the line**. You do not have to touch the line itself. Anywhere below it in that lane counts the same.', figure: <StoneFigure kind="tap" /> },
          { title: 'Purple: hold', body: 'Press as the head arrives and stay until the tail. **Head and tail are judged separately.** Missed the head, or slipped off halfway? Press again before it ends and the tail still counts as GOOD.', figure: <StoneFigure kind="hold" /> },
          { title: 'Arrows: flick', body: '**Red goes left, blue goes right.** The moment you press is what is judged; then give it a short sweep. Press without sweeping and even a perfect press is only GOOD.', figure: <StoneFigure kind="flick" /> },
          { title: 'Green: slide', body: 'Keep holding and follow the path **to the lane where it ends**. Slide the same finger, or press the last lane with another one. If you only hold and never cross, the tail is GOOD.', figure: <StoneFigure kind="slide" /> },
        ] },
      ] },
      { id: 'controls', onGamePage: true, title: 'Playing on a phone or with 4 keys', lead: 'The four lanes are the same. Only your hands change.', blocks: [
        { type: 'h3', text: 'Phone: two thumbs' },
        { type: 'list', items: [
          '**Left thumb for the two left lanes, right thumb for the two right ones.** Every stage is made to be played that way, so keep to your own side and your hands will not tangle.',
          'There is no app to download. Open the address and the game starts in the browser.',
          'The Studio settings (the gear) turn the **hit sound** on and off. Phones that support vibration show a switch for that too.',
          'Touching Back by accident does not throw the run away. The stage pauses, and Resume picks it up one bar earlier.',
        ] },
        { type: 'h3', text: 'Computer: four keys' },
        { type: 'figure', node: <KeysFigure left="Left hand" right="Right hand" />, caption: 'A and S for the two left lanes, K and L for the two right ones. Esc pauses.' },
        { type: 'p', text: 'With keys, a flick stone **only needs a press**, and a slide is finished by pressing the key of its last lane. For hand position and practice, see [how to get better at 4-key rhythm games](/board-games/4-key-rhythm-game).' },
      ] },
      { id: 'timing', onGamePage: true, level: 'beginner', title: 'When the beat feels off: earphones and timing', lead: 'Half of all bad scores come from sound delay, not from your hands.', blocks: [
        { type: 'p', text: 'Sound reaches you a little late after passing through the device and the earphones, and **Bluetooth is much later than a cable**. You hit exactly what you hear, and the game still calls it late. So PUZZLSTAGE lets you shift the beat to fit your device.' },
        { type: 'list', ordered: true, items: [
          '**Do the 15-second tutorial first.** While you learn the four stones it measures how early or late you are, and sets the timing of this device for you.',
          '**Read the note on the result screen.** If the whole run leaned one way, it tells you by how many ms, and "Adjust to this game" fixes it on the spot.',
          '**For the last bit,** use + and − under Timing. Each press moves it by 5 ms. On time but marked late? Press +. Marked early? Press −.',
        ] },
        { type: 'callout', tone: 'tip', title: 'New earphones, new timing', text: 'Speakers, wired earphones and Bluetooth are all late by different amounts. After a change, run "Set it with the 15-second tutorial" in the Studio settings (the gear) again. Wired earphones or the device speaker are the steadiest.' },
      ] },
      { id: 'difficulty', onGamePage: true, title: 'Choosing a difficulty', blocks: [
        { type: 'table', fit: true, head: ['Difficulty', 'What is it like?', 'Pick it when'], rows: [
          ['Easy', 'One stone at a time, on the main beats. No flicks or slides. Stones fall slowly.', 'This is your first rhythm game'],
          ['Normal', 'Half beats too, with a few flicks and slides.', 'You get an A on Easy'],
          ['Hard', 'Filled with everything you hear in the song. Two stones at once appear, and stones fall fast.', 'Normal feels comfortable'],
        ] },
        { type: 'p', text: 'The **five red stones** beside a difficulty show how busy that stage is. Nobody picked them by hand: they are worked out from the chart, as the amount of work your hands do each second. So you can compare them across albums. One album\'s Hard may be three stones and another\'s five.' },
      ] },
      { id: 'score', onGamePage: true, title: 'Judgements, grades and fever', blocks: [
        { type: 'table', fit: true, head: ['Judgement', 'How far off', 'Accuracy', 'Points'], rows: [
          ['PERFECT', 'within 0.04 s', '100%', '1,200'],
          ['GREAT', 'within 0.08 s', '100%', '840'],
          ['GOOD', 'within 0.13 s', '35%', '400'],
          ['MISS', 'further than that', '0%', '0, and the combo breaks'],
        ], caption: 'Each hit also earns 3 points for every step of the combo (up to a combo of 200, so 600 at most).' },
        { type: 'p', text: '**Grades follow accuracy, not points.** S starts at 95%, A at 88%, B at 78% and C at 60%; below that it is D. Fever does nothing for the grade, so the way up is fewer GOODs and misses. PERFECT and GREAT differ in points, and so in the rankings.' },
        { type: 'p', text: '**Fever** starts whenever the combo reaches 100, 200, 300 and so on, and runs for **eight bars**. Points are doubled while it lasts. A single miss ends it.' },
      ] },
      { id: 's-grade', level: 'intermediate', title: 'What an S grade takes, and how to practise', lead: 'It is calmer once you know how much you may miss.', blocks: [
        { type: 'list', items: [
          '**A GREAT counts in full.** With nothing missed, you get an S as long as no more than one hit in thirteen is a GOOD. A GOOD costs 0.65 of a note, and an S allows 5% of the whole to be lost.',
          '**A MISS hurts most.** It costs a whole note and breaks the combo. In a hard passage, even a GOOD is better than waiting for a perfect hit and missing it.',
          'On a stage of 300, misses alone may reach 15 before the S is gone. Holds and slides count twice, head and tail, so the real total is a little above the number of notes.',
        ] },
        { type: 'h3', text: 'If you are after points' },
        { type: 'list', items: [
          'A combo of 200 adds 600 points to every hit. A PERFECT is then worth 1,800, or 3,600 during fever.',
          'After a miss the combo starts from zero, and fever is a hundred hits away again. Just before a busy chorus, protect the combo.',
        ] },
        { type: 'h3', text: 'How to improve quickly' },
        { type: 'cards', items: [
          { title: '1. Listen before you look', body: 'The stones sit on sounds in the song. Staring at the line makes most people rush. Follow the drums and let your hands go.' },
          { title: '2. Look a little above the line', body: 'If your eyes are glued to the line, the next stone surprises you. Look near the middle and read two or three stones ahead.' },
          { title: '3. Check early and late', body: 'If the result leans to one side, fix the timing. If early and late are about even, it is your hands. The cures are different.' },
          { title: '4. Two lanes per hand', body: 'A hand that crosses to the other side is late for its next stone. Build the habit of keeping to your own two lanes.' },
        ] },
        { type: 'callout', tone: 'note', title: 'Interruptions are fine', text: 'If you switch apps or the phone rings, the stage pauses by itself. A stone you were holding at that moment is not counted as missed.' },
      ] },
      { id: 'rewards', title: 'The Studio: unlocking skins and notes', lead: 'Nothing is sold. Everything opens by playing.', blocks: [
        { type: 'p', text: 'In the Studio tab you choose the **stage skin, the notes and the pads** separately. Most of them ask for a grade on a stage of so many red stones, and a harder stage or a better grade also covers everything below it.' },
        { type: 'table', head: ['Stage', 'B or better', 'A or better', 'S'], rows: [
          ['2 stones', 'Puzzle pieces (notes)', 'Go board (pads)', '—'],
          ['3 stones', 'PUZZLTHINK stones (notes)', 'Piano keys (pads)', 'Starry Go Board (skin)'],
          ['4 stones', 'Drum pads', 'Vinyl (notes)', 'Neon City (skin)'],
          ['5 stones', 'Gems (notes)', 'Crystal Palace (skin), Sound wave (pads)', 'Royal Stage (skin), Crowned stones, Royal dais'],
        ], caption: 'Besides these, a B or better on six stages opens the Aurora skin, and an A or better on an album\'s Hard opens that album\'s own skin.' },
        { type: 'p', text: 'Tap a locked one for a large preview and how to open it. **Play signed in** and your grades and rewards stay with your account, on any device. Without signing in they are kept only in this device\'s browser.' },
      ] },
      { id: 'ranking', title: 'Rankings and profile icons', blocks: [
        { type: 'p', text: 'When you finish a stage signed in, the server scores the whole run again and puts it in the rankings, which are in the Records tab. The Chart tab shows which albums are played most; it starts afresh every Monday at 00:00 Korean time.' },
        { type: 'list', items: [
          '**Album rankings** are separate for every album and difficulty, and only your best run counts. Ties go to whoever got there first.',
          '**The overall ranking** adds up your best Hard score on every album. Playing every album\'s Hard once takes you further than polishing a single one.',
          '**Profile icons** are given too: one for a B on a stage of 2 stones or more, one each for B, A and S on a 5-stone stage, and one for each album when you get an A or better on its Hard. Icons only come from runs played signed in.',
        ] },
      ] },
      { id: 'duel', onGamePage: true, title: 'How to duel a friend 1:1', lead: 'Play the same song at once and push each other back.', blocks: [
        { type: 'list', ordered: true, items: [
          'Open **1:1 duel with a friend** on the STAGE screen, make a room, and send your friend the link or the 4-digit code. No sign-in needed.',
          'Either of you can pick the song and difficulty. **When both are ready**, it counts 3, 2, 1 and starts for both at the same moment.',
          'The bar at the top is the score gap. Whoever leads pushes the other back, and **pushes faster in a fever.** Your combo is on the left, your friend\'s faintly on the right.',
          'The higher score at the end wins. A duel can\'t be paused, and leaving midway loses it.',
        ] },
        { type: 'p', text: 'If you are both signed in, the duel earns points in the **duel ranking** in the Records tab: 3 for a win, 1 for a draw, for up to five duels a day with the same friend. The weekly ranking starts afresh on Monday at 00:00 Korean time.' },
      ] },
      { id: 'your-song', title: 'Turn your song into a stage', blocks: [
        { type: 'p', text: 'The songs in PUZZLSTAGE are AI-generated (Google Gemini), and we take **songs you made with AI** as well. "Make a stage of your own!" on the first screen has the form to send and a short guide to making a song.' },
        { type: 'list', items: [
          'Mail the file or a share link with your nickname, the title, the AI service you used and a one-line introduction.',
          '**No existing copyrighted songs.** Covers, samples, other people\'s lyrics and imitations of a real singer\'s voice are out as well, and the song must be free for commercial use.',
          'We listen to each one and choose, so not every song makes it. If yours does, your name goes on the album cover and in the credits, and you get the Composer icon.',
        ] },
      ] },
    ],
    faq: [
      { q: 'Do I need to install anything or sign up?', a: 'No. It runs in the browser on phones and computers, and every album and difficulty is open without signing in. It is free.' },
      { q: 'Can I play with a friend?', a: 'Yes. Make a room in "1:1 duel with a friend" and send the link: you both play the same song at the same time and push each other back with your score. No sign-in needed.' },
      { q: 'How many keys does it use? Can I play on a keyboard?', a: 'It is a 4 key rhythm game with four lanes. On a computer you play with A, S, K and L; on a phone you tap the same four lanes with your fingers. There is no setting yet to change the keys to D, F, J and K.' },
      { q: 'Is there a 5, 6 or 7 key mode?', a: 'No, every stage has 4 keys. Our article on free browser rhythm games lists others that offer 6 or 7 keys.' },
      { q: 'Does it use a lot of mobile data?', a: 'A song file is about 3 MB. Only the song you pick is downloaded, not the whole list.' },
      { q: 'Can I use Bluetooth earphones?', a: 'Yes, but the sound arrives late, so set the timing with the 15-second tutorial first. If it still feels uneven, wired earphones or the speaker work better.' },
      { q: 'Can I change how fast the notes fall?', a: 'There is no separate setting. The speed comes from the difficulty and the tempo of the song. If it feels too fast, go one level easier and the stones fall more slowly.' },
      { q: 'Does the game stop if I miss a lot?', a: 'No. You always play to the end of the song. Only the combo goes back to zero.' },
      { q: 'I hear nothing.', a: 'Check the volume and the silent switch first. If you unplugged your earphones, the stage may be paused: press Resume. If that does not help, tell us with the report button in the Studio settings.' },
      { q: 'Where are my records?', a: 'The Records tab has your best grade and score on this device for each album and difficulty. Runs played signed in also go into the rankings in the same tab.' },
      { q: 'Who made the music?', a: 'It is AI-generated (Google Gemini). When a song sent in by a player is used, their nickname appears on the cover and in the song notes.' },
    ],
    cta: { title: 'Ready for your first stage?', body: 'Set the beat with the 15-second tutorial, then play one song on Easy.', button: 'Play PUZZLSTAGE' },
  },
};
export default guide;
