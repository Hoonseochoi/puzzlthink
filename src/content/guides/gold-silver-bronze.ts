// 금은동 guide. Rules and numbers follow src/lib/goldSilverBronze.ts (GSB_RULES: 3/10/20 stones, 40 chips, ante 3,
// opener 3–12 g, followers ±2 g, two hits a round, the bet cap, carried ties, the three ways a game ends) and
// src/lib/goldSilverBronzeRoom.ts (GSB_TURN_SEC 30 in rooms, AI taking an idle seat, fillAi, the same-device table).
// The weight table was counted from the full pouch (combosOfWeight); the AI section follows goldSilverBronzeAi.ts.
import type { GameGuide } from './types';
import { GSB_TELLS } from '@/components/goldSilverBronze/talk';
import { personaSection } from './personaSection';

const guide: GameGuide = {
  game: 'goldSilverBronze',
  origin: { kind: 'show', show: 'th' },
  updated: '2026-12-02',
  related: ['hitStay', 'indianPoker', 'twoSidedPoker', 'sniperHoldem'],
  ko: {
    meta: {
      title: '금은동 게임 공략 — 무게로 금 읽기, 킬 웨이트, 베팅 | PUZZLTHINK',
      description: '더 타임 호텔 금·은·동 게임 공략. 무게별로 금이 몇 개까지 들어가는지 표, 49g에서 빼 나가는 카운팅, 킬 웨이트로 게임을 끝내는 법, 힛·스테이·다이 판단, AI 성향별 버릇까지 정리했어요.',
      keywords: ['금은동 게임 공략', '금은동 게임 규칙', '금·은·동 게임', '더 타임 호텔 금은동', '더타임호텔 금은동 게임', '금은동 전략', '킬 웨이트'],
    },
    title: '금은동 게임 공략',
    lead: '무게는 보여 주고, 색은 숨긴다. 49g에서 빼 나가며 상대의 금을 읽어요.',
    intro: [
      '금은동은 금(3g)·은(2g)·동(1g) 바둑알을 **무게만 공개하고** 저울에 올린 뒤 칩을 거는 블러핑 게임이에요. 공개하면 금이 많은 쪽이 무게와 상관없이 이겨요. 그래서 "이 무게 안에 금이 몇 개 들어갈 수 있나"와 "상대에게 금이 몇 개 남았나"를 따지는 게 전부예요.',
      '이 공략은 게임 화면의 짧은 규칙보다 깊이 들어가요. 헷갈리는 판정, 무게별로 금이 들어갈 자리를 센 표, 남은 무게로 하는 카운팅, 앞서 있을 때 게임을 끝내는 킬 웨이트, 베팅 판단, AI 열 명의 버릇을 차례로 담았어요.',
    ],
    gamePageTitle: '금은동 게임 온라인 — 더 타임 호텔 금·은·동 게임을 바둑알로',
    summary: '무게별 금 개수 표, 49g 카운팅, 킬 웨이트, 힛·스테이·다이 판단, AI 성향.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '금은동은 어떤 게임인가요',
        blocks: [
          { type: 'p', text: '금은동은 티빙 「더 타임 호텔」(2023)에서 체크아웃 게임으로 두 번, 파이널 2라운드로 한 번 나온 금·은·동 게임을 웹으로 옮긴 비공식 팬 게임이에요. 방송에서는 금·은·동 토끼를 썼고, PUZZLTHINK에서는 표정이 있는 금속 바둑알로 바꿨어요. 무게(3·2·1g)와 개수(3·10·20개)는 방송과 같아요.' },
          { type: 'p', text: '핵심은 **공개 정보와 비공개 정보의 차이**예요. 저울에 올린 무게, 누가 얼마를 걸었는지, 누구의 남은 무게가 얼마인지는 모두에게 보여요. 하지만 어떤 색을 올렸는지는 쇼다운까지 아무도 몰라요. 다이(포기)하면 그 판의 알은 끝까지 공개되지 않아요.' },
          { type: 'p', text: 'PUZZLTHINK에서는 AI와 1:1 또는 3인전(방송 파이널처럼), 친구 방 2~4인, 폰 하나를 돌려 쓰는 한 기기 모드, 코치 추추와 한 판 해 보는 튜토리얼을 할 수 있어요. 칩은 게임 안에서만 쓰는 숫자이고, 실제 돈이나 피스와는 관련이 없어요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '규칙 정리',
        blocks: [
          { type: 'table', caption: '시작 주머니 — 누구나 같아요', head: ['바둑알', '무게', '개수', '합'], rows: [['금', '3g', '3개', '9g'], ['은', '2g', '10개', '20g'], ['동', '1g', '20개', '20g'], ['합계', '', '33개', '49g']] },
          { type: 'list', ordered: true, items: [
            '**시작**: 각자 49g의 바둑알과 칩 40개. 첫 라운드의 선(先)은 추첨, 다음부터는 한 자리씩 옆으로 넘어가요(탈락한 사람은 건너뛰어요).',
            '**선이 올리기**: 선이 바둑알을 골라 저울에 올려요. 무게는 **3~12g**이어야 하고, 공개되는 건 무게뿐이에요.',
            '**후가 올리기**: 나머지는 좌석 순서대로 선의 무게 **±2g** 안에서 올려요(최소 1g). 선이 7g이면 5~9g이에요.',
            '**기본 베팅**: 모두 올리고 나면 각자 3칩을 판돈에 내요. 이전 라운드의 무승부 판돈이 있으면 함께 걸려요.',
            '**베팅**: 선부터 차례로 **힛**(+3·+6·올인으로 더 걸기), **스테이**(낼 게 없으면 체크, 있으면 콜), **다이**(포기) 중 하나를 해요. 누가 힛하면 나머지는 다시 정해야 하고, 힛은 한 라운드에 두 번까지예요.',
            '**쇼다운**: 베팅이 끝나면 남은 사람의 뚜껑을 열어 **금 개수 → 은 개수 → 동 개수** 순서로 비교해요. 무게는 상관없어요.',
            '**정산**: 이긴 사람이 판돈을 모두 가져가요. 금·은·동 개수가 모두 같으면 판돈은 다음 라운드의 승자에게 넘어가요. 그래서 아무도 기본 베팅을 낼 수 없게 되면, 비긴 사람끼리 판돈을 나눠 돌려받고 이어 가요.',
            '**끝**: 아래 세 경우 중 하나가 생기면 바로 끝나고, **칩이 가장 많은 사람**이 이겨요. 남은 바둑알은 칩으로 바꿔 주지 않아요.',
          ] },
          { type: 'table', caption: '게임이 끝나는 세 가지 경우', head: ['경우', '언제', '그 라운드'], rows: [
            ['선 최소 무게', '라운드가 시작될 때 선의 남은 무게가 3g 미만', '열리지 않아요'],
            ['킬 웨이트', '선이 올린 무게의 −2g를 어떤 후도 맞출 수 없을 때', '무효 — 선의 알은 돌려받아요'],
            ['한 명만 남음', '기본 베팅 3칩을 낼 수 없는 사람은 탈락, 남은 사람이 1명이면', '—'],
          ] },
        ],
      },
      {
        id: 'edge-cases',
        onGamePage: true,
        title: '헷갈리는 판정 — 이럴 땐 어떻게 되나요',
        blocks: [
          { type: 'cards', items: [
            { title: '무게가 더 무거우면 유리한가요?', body: '아니요. 금 1개(3g)는 은 4개·동 2개(10g)를 이겨요. 무게는 "그 안에 금이 몇 개까지 들어갈 수 있나"를 알려 줄 뿐이에요.' },
            { title: '금도 은도 같으면?', body: '동 개수로 비교해요. 금 1·동 2(5g)는 금 1(3g)을 이겨요. 그래서 후가 선보다 1~2g 무겁게 올려 동 몇 개로 이기는 수가 자주 나와요.' },
            { title: '다이하면 알은 돌려받나요?', body: '아니요. 올린 알은 이기든 지든, 다이하든 모두 사라져요. 다이의 장점은 칩을 덜 잃고 **무엇을 올렸는지 숨길 수 있다**는 것뿐이에요.' },
            { title: '체크할 수 있는데 다이할 수 있나요?', body: '안 돼요. 낼 칩이 없으면 스테이(체크)만 돼요. 다이는 누군가 힛해서 따라가야 할 칩이 생겼을 때만 고를 수 있어요.' },
            { title: '얼마까지 걸 수 있나요?', body: '남아 있는 다른 사람 모두가 끝까지 받을 수 있는 만큼까지예요(사이드 팟이 없어요). 상대 칩이 8개 남았다면 그 이상 힛할 수 없어요. 올인 버튼은 그 상한이에요.' },
            { title: '3인전에서 한 명이 다이하면?', body: '남은 두 사람이 계속 겨뤄요. 한 명만 남는 순간 그 사람이 판돈을 가져가고, 아무의 알도 공개되지 않아요.' },
            { title: '킬 웨이트 라운드는 어떻게 되나요?', body: '그 라운드는 무효예요. 선은 올린 알을 돌려받고, 아무도 기본 베팅을 내지 않은 상태에서 지금 칩으로 순위가 정해져요. 남은 무승부 판돈은 똑같이 나눠 돌려줘요.' },
          ] },
        ],
      },
      {
        id: 'weight-table',
        level: 'beginner',
        title: '무게별로 금은 몇 개까지 들어갈까',
        lead: '가득 찬 주머니(금 3·은 10·동 20) 기준으로, 무게마다 만들 수 있는 조합을 모두 셌어요.',
        blocks: [
          { type: 'table', head: ['무게', '조합 수', '금이 든 조합', '금 최대'], rows: [
            ['3g', '3', '1', '1'], ['4g', '4', '1', '1'], ['5g', '5', '2', '1'], ['6g', '7', '3', '2'], ['7g', '8', '4', '2'],
            ['8g', '10', '5', '2'], ['9g', '12', '7', '3'], ['10g', '14', '8', '3'], ['11g', '16', '10', '3'], ['12g', '18', '11', '3'],
          ] },
          { type: 'p', text: '**3~5g이면 금은 많아야 1개**, 6~8g이면 2개, 9g 이상이어야 3개가 들어가요. 선이 가볍게 열면 모두의 금이 묶여요. 후는 선 무게보다 2g까지 무겁게 올릴 수 있으니, 선 5g에 후 7g이면 후는 금 2개를 넣을 수 있다는 점을 기억하세요.' },
          { type: 'callout', tone: 'tip', title: '같은 금이면 동이 이긴다', text: '금 개수가 같을 땐 은, 그다음 동을 비교해요. 금 1개가 확실해 보이는 판이라면 후는 금 1 + 동 1~2개로 1~2g을 더 올려 이기는 수를 노릴 수 있어요.' },
        ],
      },
      {
        id: 'counting',
        level: 'intermediate',
        title: '49g에서 빼 나가기 — 상대의 금 세기',
        blocks: [
          { type: 'p', text: '모든 사람의 **남은 무게는 공개**예요. 시작이 49g이니 지금까지 올린 무게를 빼면 돼요. 쇼다운에서 공개된 판은 색까지 알 수 있고, 다이한 판은 무게만 알아요.' },
          { type: 'steps', items: [
            { title: '공개된 판', body: '상대가 금 1·은 1(5g)로 졌다면, 남은 금은 많아야 2개예요.' },
            { title: '다이한 판', body: '상대가 6g을 올리고 다이했다면 그 6g 안에 금이 0~2개 들어 있었을 수 있어요. 남은 금은 0~3개로 넓어져요.' },
            { title: '남은 무게', body: '상대의 남은 무게가 5g이라면 금은 많아야 1개예요(3g + 2g). 무게가 줄수록 숨길 곳이 사라져요.' },
          ] },
          { type: 'p', text: '게임 화면의 **추리 노트**는 이 계산을 대신 해 줘요. 다이한 판까지 모든 가능한 조합을 따져 상대에게 남았을 금·은·동의 최소~최대를 보여 줘요. 어려움 AI도 정확히 같은 정보로 계산해요.' },
          { type: 'callout', tone: 'warn', title: '어려움에서는 직접 세요', text: '**AI 어려움** 대전에서는 상대의 남은 무게, 금·은·동 범위, 추리 노트를 가려요. 저울에 오른 무게와 쇼다운에서 공개된 알을 보고 직접 49g에서 빼 나가야 해요. 로그인한 회원은 **현자의 징표·피스 2개**(징표가 먼저 빠져요)로 그 판이 끝날 때까지 열 수 있어요. 연 판은 아이템 판이라 어려움 인증서·피스 획득·명예의 전당 승수에 들어가지 않아요. 보통, 튜토리얼, 친구 방·오픈 대전, 한 기기 모드는 그대로 다 보여요.' },
        ],
      },
      {
        id: 'kill-weight',
        level: 'intermediate',
        title: '킬 웨이트 — 앞설 때 게임을 끝내는 법',
        blocks: [
          { type: 'p', text: '선이 올린 무게의 **−2g조차** 맞출 수 없는 후가 있으면 그 자리에서 게임이 끝나요. 그래서 칩이 앞서 있을 때 선이 되면, 상대의 남은 무게 + 3g 이상(최대 12g)을 올려 게임을 닫을 수 있어요. 이게 킬 웨이트예요.' },
          { type: 'cards', items: [
            { title: '예시', body: '내 칩 46개, 상대 34개. 상대의 남은 무게는 6g. 내가 선일 때 9g을 올리면 상대는 7~11g를 만들어야 하는데 6g뿐이라 못 맞춰요. 그 라운드는 무효, 칩이 많은 내가 이겨요.' },
            { title: '반대로 지키기', body: '칩이 뒤처져 있다면 남은 무게가 10g 아래로 내려가지 않게 아껴 쓰세요. 상대가 선일 때 12g을 올리면 남은 무게가 9g 이하인 사람은 범위(10~14g)를 못 맞춰요.' },
            { title: '선의 3g 규칙', body: '라운드가 시작될 때 선의 남은 무게가 3g 미만이어도 끝나요. 앞서 있는 사람이 일부러 무게를 다 써서 게임을 빨리 끝내는 길도 있어요.' },
          ] },
          { type: 'callout', tone: 'warn', title: '화면이 먼저 알려 줘요', text: '내가 선이고 칩이 가장 많을 때 킬 웨이트가 가능하면 바둑알을 고르는 화면에 "킬 웨이트: ○g 이상" 안내가 떠요. 어려움에서는 상대 카운팅을 가리는 동안 이 안내도 나오지 않아요.' },
        ],
      },
      {
        id: 'betting',
        level: 'advanced',
        title: '힛 · 스테이 · 다이 — 언제 걸고 언제 접을까',
        blocks: [
          { type: 'list', items: [
            '**금 계산이 끝났다면 크게**: 상대에게 남은 금이 0개인데 내 저울에 금이 있다면 지는 경우가 없어요. 힛을 두 번 다 쓰고 올인까지 생각해도 돼요.',
            '**판돈 대비 콜**: 따라갈 칩 ÷ (판돈 + 따라갈 칩)보다 이길 확률이 높으면 콜하는 게 이득이에요. 판돈 12에 3을 따라가야 한다면 20%만 넘어도 돼요.',
            '**다이는 정보를 지킨다**: 금을 올렸는데 다이하면 상대는 내가 금을 썼는지 몰라요. 남은 금이 많아 보이게 만드는 것도 전략이에요.',
            '**무게 블러핑**: 9g 이상을 은·동으로만 채우면 금 3개처럼 보일 수 있어요. 반대로 가벼운 3g에 금 1개를 숨기는 것도 강해요(3g이면 상대도 많아야 금 1개라, 동 차이로 승부가 나요).',
            '**3인전은 1:1을 만든다**: 약할 땐 일찍 다이해 남은 둘이 서로 칩을 깎게 두고, 강할 땐 끝까지 남아요. 방송 파이널에서도 자주 쓰인 전략이에요.',
          ] },
          { type: 'callout', tone: 'note', title: '남은 알은 칩이 아니에요', text: '게임이 끝날 때 남은 바둑알은 칩으로 바꿔 주지 않아요. 금을 아끼다 끝나면 그 금은 아무 쓸모가 없어요. 남은 무게가 줄면 금을 쓸 때가 다가왔다는 신호예요.' },
        ],
      },
      personaSection('ko', GSB_TELLS, [
        '금은동의 AI는 화면에 보이는 정보(무게, 베팅, 공개된 패)만으로 둬요. **어려움**은 다이한 판까지 무게로 계산해 상대에게 남은 금·은·동을 추적하고, 그 라운드를 머릿속으로 여러 번 풀어 본 뒤 올릴 알과 베팅을 골라요. 가끔은 약한 패로도 걸어요. **보통**은 남은 알을 추적하지 않고 확률 추정에 잡음이 있어요.',
        '성향마다 **생각하는 시간**이 버릇이에요. 아래 "읽는 법"을 참고해 보세요.',
      ]),
      {
        id: 'modes',
        title: '모드와 친구 방',
        blocks: [
          { type: 'list', items: [
            '**AI 1:1**: 어려움·보통. 어려움에서는 상대 카운팅(남은 무게·금은동 범위·추리 노트)이 가려지고, 징표·피스 2개로 그 판 동안 열 수 있어요. 어려움 AI를 카운팅을 열지 않고 혼자 이기면 어려움 클리어 인증서를 받고, 이번 주 피스 경쟁전에 피스가 쌓여요.',
            '**3인전**: 방송 파이널처럼 AI 어려움 2명과. 1위만 승리로 기록돼요.',
            '**튜토리얼**: 코치 추추가 선으로 5g을 올리고, 직접 골라 걸어 보며 쇼다운까지 한 판 해 봐요.',
            '**친구 방·오픈 대전**: 링크나 4자리 코드로, 또는 오픈 대전에서 처음 만난 사람과 2~4명. 내 주머니와 저울 위 알은 **서버에만** 있고, 방장을 포함해 다른 사람에게는 무게만 가요. 알은 쇼다운에서 주인이 직접 공개할 때만 보이고, 다이한 알은 끝까지 아무도 몰라요. 한 차례는 30초: 시간을 넘기면 서버가 가장 가벼운 알을 대신 올리고, 베팅은 스테이(따라갈 칩이 있으면 다이)로 처리돼요. AI 자리는 없어요(AI의 알이 방장 화면에 남기 때문이에요).',
            '**한 기기**: 폰 하나로 2~4명이 돌아가며. 차례가 바뀔 때마다 가림막이 내려오고, 다음 사람이 누르면 자기 주머니만 보여요. 기록은 남지 않아요.',
          ] },
        ],
      },
    ],
    faq: [
      { q: '금은동 게임은 어떻게 이기나요?', a: '게임이 끝났을 때 칩을 가장 많이 가진 사람이 이겨요. 라운드마다 금 개수가 많은 쪽이 판돈을 가져가고(같으면 은, 그다음 동), 누군가 무게를 맞출 수 없게 되면 게임이 끝나요.' },
      { q: '금·은·동 바둑알은 몇 개씩 있나요?', a: '각자 금 3개(3g), 은 10개(2g), 동 20개(1g)로 모두 49g이에요. 칩은 40개로 시작하고 기본 베팅은 3칩이에요.' },
      { q: '무게가 무거운 쪽이 이기나요?', a: '아니요. 무게는 상관없고 금 개수, 같으면 은 개수, 같으면 동 개수로 정해요. 금 1개(3g)가 은 4개·동 2개(10g)를 이겨요.' },
      { q: '킬 웨이트가 뭔가요?', a: '선이 올린 무게의 −2g조차 만들 수 없는 사람이 있으면 그 자리에서 게임이 끝나는 규칙을 이용하는 수예요. 칩이 앞설 때 상대의 남은 무게 + 3g 이상을 올리면 게임을 끝낼 수 있어요.' },
      { q: '어려움에서 상대의 남은 무게가 안 보여요.', a: 'AI 어려움에서는 상대의 남은 무게, 금·은·동 범위, 추리 노트를 일부러 가려요. 저울에 오른 무게로 직접 세 보세요. 로그인했다면 현자의 징표·피스 2개로 그 판이 끝날 때까지 열 수 있지만, 연 판은 어려움 인증서·피스·명예의 전당 승수에 들어가지 않아요.' },
      { q: '다이하면 내 바둑알은 어떻게 되나요?', a: '공개되지 않은 채 사라져요. 판돈은 잃지만 무엇을 올렸는지 숨길 수 있어서, 상대의 카운팅을 흐리는 데 쓰여요.' },
      { q: '방송 규칙과 다른 점이 있나요?', a: '더 타임 호텔 파이널의 3인 규칙(칩 40개, 남은 알 환산 없음)을 따르고, 선은 3g 이상 올려야 하며, 베팅은 힛 +3·+6·올인(라운드당 2회)·스테이·다이로 단순하게 했어요. 무승부 판돈은 다음 라운드로 넘어가요.' },
      { q: '친구와 할 수 있나요?', a: '네. 친구 방을 만들어 링크나 4자리 코드를 보내거나 오픈 대전에서 2~4명이 함께 할 수 있어요. 알은 서버가 지켜서 누구의 화면에도 남의 알이 가지 않아요. 폰 하나로 돌려 하는 한 기기 모드도 있어요.' },
    ],
    cta: { title: '저울방이 열렸어요', body: 'AI 어려움 1:1로 바로 시작하거나, 코치 추추와 튜토리얼 한 판부터 해 보세요.', button: '금은동 시작하기' },
    disclaimer: '이 게임은 티빙 「더 타임 호텔」의 금·은·동 게임에서 영감을 받은 비공식 팬 게임이며, 방송사·제작사와 관련이 없어요. 방송의 로고·캐릭터·화면 구성은 사용하지 않았어요.',
  },
  en: {
    meta: {
      title: 'Gold Silver Bronze strategy — reading gold from weight, kill weight, betting | PUZZLTHINK',
      description: "A guide to The Time Hotel's Gold, Silver, Bronze game: how much gold fits each weight, counting down from 49 g, ending the game with kill weight, when to hit, stay or die, and each AI personality's tell.",
      keywords: ['Gold Silver Bronze game strategy', 'Gold Silver Bronze rules', 'The Time Hotel game', 'kill weight', '금은동 게임 공략'],
    },
    title: 'Gold Silver Bronze strategy',
    lead: 'The weight is shown, the colours are not. Count down from 49 g and read their gold.',
    intro: [
      'Gold Silver Bronze is a bluffing game: you put gold (3 g), silver (2 g) and bronze (1 g) go stones on a scale **showing only the weight**, then bet. At the reveal, more gold wins whatever the weight. So everything turns on how much gold a weight can hold and how much gold the others still have.',
      'This guide goes deeper than the short rules on the game page: tricky rulings, a table of how much gold fits each weight, counting from the remaining weight, kill weight to end the game while ahead, betting, and the habits of the ten AI personalities.',
    ],
    gamePageTitle: 'Gold Silver Bronze online — The Time Hotel game with go stones',
    summary: 'Gold per weight table, counting from 49 g, kill weight, hit/stay/die, AI personalities.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What is Gold Silver Bronze?',
        blocks: [
          { type: 'p', text: "Gold Silver Bronze is an unofficial fan adaptation of the gold, silver and bronze game from TVING's The Time Hotel (2023), played twice as a checkout game and once as final round 2. The show used rabbits; PUZZLTHINK uses metal go stones with faces. The weights (3, 2, 1 g) and counts (3, 10, 20) are the show's." },
          { type: 'p', text: 'The heart of it is **public versus hidden information**. The weight on the scale, every bet and everyone’s remaining weight are public; the colours stay hidden until the showdown, and a folded hand is never shown.' },
          { type: 'p', text: 'On PUZZLTHINK you can play the AI 1:1 or three-handed (like the final), friend rooms for 2–4, a one-phone mode, and a tutorial round with coach Chuchu. Chips exist only inside the game; they are not money or pieces.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'Rules',
        blocks: [
          { type: 'table', caption: 'The starting pouch — the same for everyone', head: ['Stone', 'Weight', 'Count', 'Total'], rows: [['Gold', '3 g', '3', '9 g'], ['Silver', '2 g', '10', '20 g'], ['Bronze', '1 g', '20', '20 g'], ['All', '', '33', '49 g']] },
          { type: 'list', ordered: true, items: [
            '**Start**: 49 g of stones and 40 chips each. The first opener is drawn; it then moves one seat each round (knocked-out seats are skipped).',
            '**The opener places**: stones of **3–12 g** go on the scale; only the weight is shown.',
            '**Followers place**: in seat order, within **±2 g** of the opener (at least 1 g). Opener 7 g → 5–9 g.',
            '**Ante**: once everyone has placed, everyone puts in 3 chips (plus any pot carried from a tie).',
            '**Betting**: from the opener, **Hit** (+3, +6 or all in), **Stay** (check, or call when there is something to call) or **Die** (fold). A hit makes everyone act again; two hits a round at most.',
            '**Showdown**: the lids come off and hands compare by **gold count, then silver, then bronze**. Weight does not matter.',
            '**Settle**: the winner takes the pot; a complete tie carries it to the next round’s winner. If that leaves nobody able to pay the ante, the tied players share the pot and play on.',
            '**End**: in any of the three cases below the game ends at once and **the most chips** wins. Leftover stones are not turned into chips.',
          ] },
          { type: 'table', caption: 'The three ways a game ends', head: ['Case', 'When', 'That round'], rows: [
            ['Opener weight', 'At the start of a round the opener has under 3 g left', 'Never opens'],
            ['Kill weight', 'No follower can make the opener’s weight − 2 g', 'Void — the opener takes the stones back'],
            ['One left', 'Anyone who cannot pay the 3-chip ante is out; one player left', '—'],
          ] },
        ],
      },
      {
        id: 'edge-cases',
        onGamePage: true,
        title: 'Tricky rulings',
        blocks: [
          { type: 'cards', items: [
            { title: 'Is heavier better?', body: 'No. One gold (3 g) beats four silver and two bronze (10 g). Weight only tells you how much gold could fit.' },
            { title: 'Same gold and silver?', body: 'Bronze decides: 1 gold + 2 bronze (5 g) beats 1 gold (3 g). Followers often go 1–2 g heavier to win on bronze.' },
            { title: 'Do I get my stones back when I fold?', body: 'No. Stones on the scale are used up win, lose or fold. Folding only saves chips and **keeps your hand secret**.' },
            { title: 'Can I fold when I could check?', body: 'No. With nothing to call you can only stay (check); folding is possible once someone has hit.' },
            { title: 'How much can I bet?', body: 'Up to what everyone else still in can call (no side pots). If an opponent has 8 chips left, you cannot hit for more; the all-in button is that cap.' },
            { title: 'What happens on a kill-weight round?', body: 'It is void: the opener takes the stones back, nobody antes, and the current chips decide. A carried pot is shared back equally.' },
          ] },
        ],
      },
      {
        id: 'weight-table',
        level: 'beginner',
        title: 'How much gold fits each weight',
        lead: 'Every hand that can be made from a full pouch (3 gold, 10 silver, 20 bronze), counted.',
        blocks: [
          { type: 'table', head: ['Weight', 'Hands', 'With gold', 'Max gold'], rows: [
            ['3 g', '3', '1', '1'], ['4 g', '4', '1', '1'], ['5 g', '5', '2', '1'], ['6 g', '7', '3', '2'], ['7 g', '8', '4', '2'],
            ['8 g', '10', '5', '2'], ['9 g', '12', '7', '3'], ['10 g', '14', '8', '3'], ['11 g', '16', '10', '3'], ['12 g', '18', '11', '3'],
          ] },
          { type: 'p', text: '**3–5 g holds at most one gold**, 6–8 g two, and only 9 g or more three. A light opening ties everyone’s gold down — but a follower may go 2 g heavier, so after a 5 g opening a 7 g follower can hold two.' },
        ],
      },
      {
        id: 'counting',
        level: 'intermediate',
        title: 'Counting down from 49 g',
        blocks: [
          { type: 'p', text: 'Everyone’s **remaining weight is public**: 49 g minus what they have put on the scale. Shown hands give the colours; folded rounds only the weight.' },
          { type: 'p', text: 'The in-game **notes** do this for you: every way the folded rounds could have been made up, giving the least and most gold, silver and bronze each opponent can still hold. The hard AI counts from exactly the same information.' },
          { type: 'callout', tone: 'warn', title: 'On Hard, count it yourself', text: 'Against the **Hard AI** the opponents’ weight left, their gold/silver/bronze ranges and the notes are covered: count down from 49 g with the weights on the scale and the hands shown at showdowns. Signed in, you can open them until the match ends for **2 Sage’s Tokens or pieces** (tokens go first). That match then earns no Hard certificate, no pieces and no Hall of Fame win. Normal, the tutorial, friend rooms, open matches and one phone show everything as before.' },
        ],
      },
      {
        id: 'kill-weight',
        level: 'intermediate',
        title: 'Kill weight — ending the game while ahead',
        blocks: [
          { type: 'p', text: 'If some follower cannot make even the opener’s weight − 2 g, the game ends on the spot. So when you are ahead on chips and open, put their remaining weight + 3 g or more (up to 12 g) and the game closes. Behind? Keep at least 10 g so a 12 g opening cannot end it.' },
          { type: 'callout', tone: 'warn', title: 'The screen tells you', text: 'When you open with the most chips and kill weight is possible, the stone picker shows “Kill weight: put ○ g or more”. On Hard it stays quiet while the opponents’ counting is covered.' },
        ],
      },
      {
        id: 'betting',
        level: 'advanced',
        title: 'Hit, stay or die',
        blocks: [
          { type: 'list', items: [
            '**Sure of the gold? Go big**: if they have no gold left and you have gold on the scale, you cannot lose.',
            '**Pot odds**: call when your chance to win beats what you call ÷ (pot + what you call). Calling 3 into 12 needs only 20%.',
            '**Folding guards information**: fold a gold hand and nobody knows you spent it.',
            '**Weight bluffs**: 9 g of silver and bronze can look like three gold; a light 3 g with one gold is strong too.',
            '**Three-handed, make it 1:1**: fold early when weak and let the other two grind each other down.',
          ] },
        ],
      },
      personaSection('en', GSB_TELLS, [
        'The AI plays from what your screen shows (weights, bets, shown hands). **Hard** tracks the stones you have left, folded rounds included, from their weights, and works the round out many times in its head before it picks its stones and bets, sometimes betting a weak hand too; **Normal** does not track and its estimates are noisy.',
        'Each personality’s **think time** is a habit. See the tells below.',
      ]),
      {
        id: 'modes',
        title: 'Modes and friend rooms',
        blocks: [
          { type: 'list', items: [
            '**AI 1:1**: hard or normal. On Hard the opponents’ counting (weight left, ranges, notes) is covered; 2 tokens or pieces open it for that match. A win against the hard AI without opening it earns the hard-clear certificate and this week’s pieces.',
            '**Three players**: two hard AIs, like the final. Only first place counts as a win.',
            '**Tutorial**: coach Chuchu opens 5 g; you place, bet and see the showdown.',
            '**Friend rooms and open matches**: 2–4 people by link, code or open match. Your pouch and hand live **on the server only**; everyone else, the host included, gets the weight. A hand is seen only when its owner shows it at a showdown, and a folded hand stays secret. 30 seconds a move: run out and the server puts your lightest legal hand, and a bet becomes a stay (a die when there is something to call). No AI seats (their stones would sit on the host’s screen).',
            '**One phone**: 2–4 people pass the phone; a cover drops between turns. Not recorded.',
          ] },
        ],
      },
    ],
    faq: [
      { q: 'How do you win Gold Silver Bronze?', a: 'With the most chips when the game ends. Each round the hand with more gold takes the pot (then silver, then bronze), and the game ends when someone cannot make the weight.' },
      { q: 'How many stones does each player have?', a: 'Three gold (3 g), ten silver (2 g) and twenty bronze (1 g): 49 g. Everyone starts with 40 chips and antes 3.' },
      { q: 'Does the heavier hand win?', a: 'No. Gold count decides, then silver, then bronze. One gold (3 g) beats four silver and two bronze (10 g).' },
      { q: 'What is kill weight?', a: 'Opening with a weight some follower cannot reach even at −2 g, which ends the game at once. Ahead on chips, open with their remaining weight + 3 g or more.' },
      { q: 'Why can’t I see the opponents’ weight left on Hard?', a: 'Against the Hard AI the opponents’ weight left, their gold/silver/bronze ranges and the notes are covered on purpose: count from the scale. Signed in, you can open them until the match ends for 2 Sage’s Tokens or pieces, but that match earns no Hard certificate, pieces or Hall of Fame win.' },
      { q: 'Can I play with friends?', a: 'Yes: a friend room by link or code, or an open match, for 2–4 people. The server keeps the stones, so nobody’s screen ever gets another player’s. There is a one-phone mode too.' },
    ],
    cta: { title: 'The weighing room is open', body: 'Start 1:1 against the hard AI, or take the tutorial round with coach Chuchu first.', button: 'Play Gold Silver Bronze' },
    disclaimer: "An unofficial fan game inspired by the gold, silver and bronze game of TVING's The Time Hotel, not affiliated with the broadcaster or producers. No logos, characters or set design from the show are used.",
  },
};

export default guide;
