// 초이스 홀덤 guide. Rules follow src/lib/choiceHoldem.ts (20 cards 1–5 ×4, 20 chips, anteFor = 1 + ⌊(round−1)/10⌋,
// chHand's ranking and tie-break: hand numbers then unused private cards; carry = same 선, no ante; the site's
// choices at the top of that file). Numbers: the 5-card distribution of the full deck (80 / 480 / 1,024 / 1,920 /
// 4,320 / 7,680 of 15,504, checked in scripts/choice-holdem/check.ts), and exact enumeration of random deals
// (a showdown ties 5.1% of the time; a board with a pair is 42.1% of deals and makes a straight impossible; a board of
// three different numbers gives a straight 11.8% of the time). The odds panel is src/lib/choiceHoldemOdds.ts; the AI
// players src/lib/choiceHoldemAi.ts (arena: scripts/choice-holdem/arena.ts).
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'choiceHoldem',
  origin: { kind: 'show', show: 'bgx' },
  updated: '2026-12-02',
  related: ['sniperHoldem', 'hitStay', 'indianPoker', 'twoSidedPoker'],
  ko: {
    meta: {
      title: '초이스 홀덤 공략 — 피의게임X 파이널 룰, 족보 확률, 카드 나누기 요령 | PUZZLTHINK',
      description: '피의 게임X 파이널 카드 게임 초이스 홀덤 공략. 1–5 카드 20장의 족보 확률표, 동점과 이월 규칙, 한 장은 앞면·한 장은 뒷면으로 나누는 카드 선택의 수읽기, 기본 베팅이 오를 때의 칩 관리, 확률 패널로 카드 세는 법까지.',
      keywords: ['초이스 홀덤 공략', '초이스 홀덤 룰', '초이스홀덤', '피의게임X 초이스 홀덤', '피의 게임X 파이널', '초이스 홀덤 족보', '초이스 홀덤 확률', '1-5 카드 홀덤'],
    },
    title: '초이스 홀덤 공략',
    lead: '내가 나누고, 네가 골라. 숫자 다섯 개짜리 덱에서 카드를 세고, 상대의 선택을 읽는 법.',
    intro: [
      '초이스 홀덤은 1부터 5까지 숫자 카드 20장으로 하는 1:1 홀덤이에요. 공유 카드 3장과 개인 카드 2장, 다섯 장이 모두 족보가 되고, 개인 카드 두 번째 장은 **선이 두 장을 나눠 내놓고 후가 고르는** 방식으로 정해져요. 한 사람이 자르고 다른 사람이 고르는 "케이크 나누기"를 카드 위에 올린 셈이에요.',
      '이 공략은 규칙, 덱이 작아서 가능한 정확한 확률, 카드 선택에서 무엇을 보여 주고 무엇을 숨길지, 기본 베팅이 오르는 동안의 칩 관리, 그리고 PUZZLTHINK의 확률 패널과 AI 단골 일곱 명을 차례로 정리했어요.',
    ],
    gamePageTitle: '초이스 홀덤 온라인 — 피의게임X 파이널 카드 게임을 웹에서',
    summary: '족보 확률표, 동점·이월 규칙, 카드 나누기와 고르기의 수읽기, 확률 패널로 카드 세기.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '초이스 홀덤은 어떤 게임인가요',
        blocks: [
          { type: 'p', text: '웨이브의 서바이벌 「피의 게임X」(2026) 파이널 토너먼트에서 1:1 대결로 나온 카드 게임이에요. PUZZLTHINK 버전은 방송 규칙을 바탕으로, AI와 겨루는 웹 게임으로 다시 만든 비공식 팬 게임이에요. 칩은 게임 안에서만 쓰는 점수이고 실제 돈과는 아무 관련이 없어요.' },
          { type: 'p', text: '보통의 홀덤과 크게 다른 점은 세 가지예요. 카드가 **1–5 숫자 넉 장씩**뿐이라 플러시가 없고, 다섯 장에는 늘 페어나 스트레이트가 있어서 **하이카드가 없어요**. 그리고 두 번째 개인 카드를 **선이 나누고 후가 고르는 카드 선택** 단계가 있어요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '기본 규칙',
        blocks: [
          { type: 'steps', items: [
            { title: '기본 베팅', body: '각자 칩 20개로 시작해요. 라운드마다 기본 베팅을 내요: 1–10라운드 1칩, 11–20라운드 2칩, 그 뒤로도 10라운드마다 1칩씩 올라요.' },
            { title: '카드 받기', body: '개인 카드 1장씩 받고(나만 봐요), 공유 카드 3장이 앞면으로 공개돼요.' },
            { title: '1차 베팅', body: '선부터 **콜·레이즈·폴드** 중 하나를 해요. 두 사람이 건 칩이 같아지면 끝나요. 폴드하면 카드는 공개되지 않고, 판돈은 상대가 가져가요.' },
            { title: '카드 선택', body: '선이 카드 2장을 받아 보고 **한 장은 앞면, 한 장은 뒷면**으로 내놓아요. 후가 둘 중 하나를 가져가고, 남은 한 장은 선의 카드가 돼요. 이제 둘 다 개인 카드가 2장이에요.' },
            { title: '2차 베팅과 쇼다운', body: '같은 방식으로 2차 베팅을 하고, 개인 카드 2장 + 공유 카드 3장으로 더 높은 족보를 만든 사람이 판돈을 모두 가져가요.' },
          ] },
          { type: 'table', head: ['족보 (높은 순)', '조건', '예'], rows: [
            ['포카드', '같은 숫자 4장', '4·4·4·4·1'],
            ['풀하우스', '같은 숫자 3장 + 2장', '5·5·5·2·2'],
            ['스트레이트', '1·2·3·4·5', '1·2·3·4·5'],
            ['트리플', '같은 숫자 3장', '3·3·3·5·1'],
            ['투페어', '같은 숫자 2장씩 두 쌍', '5·5·2·2·4'],
            ['원페어', '같은 숫자 2장', '4·4·1·3·5'],
          ] },
          { type: 'list', items: [
            '**같은 족보**면 족보를 이루는 숫자가 높은 쪽이 이겨요. 투페어는 높은 페어부터, 풀하우스는 트리플부터 비교해요.',
            '숫자까지 같으면 **족보에 쓰이지 않은 개인 카드**가 높은 쪽이 이겨요(공유 카드는 둘이 같으니 비교하지 않아요).',
            '모두 같으면 무승부: 판돈이 **그대로 다음 판으로 이월**되고, 선은 바뀌지 않고, 기본 베팅도 내지 않아요.',
            '선은 라운드마다 바뀌어요(이월된 판 다음만 그대로). 기본 베팅을 낼 칩이 없는 사람이 져요.',
          ] },
        ],
      },
      {
        id: 'odds',
        onGamePage: true,
        title: '족보 확률 — 원페어가 절반',
        blocks: [
          { type: 'p', text: '20장에서 5장을 뽑는 경우는 15,504가지뿐이라 모두 셀 수 있어요. 아무 정보 없이 다섯 장을 받으면 족보는 이렇게 나와요.' },
          { type: 'table', head: ['족보', '경우의 수', '확률'], rows: [
            ['포카드', '80', '0.5%'],
            ['풀하우스', '480', '3.1%'],
            ['스트레이트', '1,024', '6.6%'],
            ['트리플', '1,920', '12.4%'],
            ['투페어', '4,320', '27.9%'],
            ['원페어', '7,680', '49.5%'],
          ], caption: '20장 중 5장, 모든 조합을 센 값 (PUZZLTHINK 계산)' },
          { type: 'list', items: [
            '**원페어는 보통 패**예요. 일반 홀덤의 하이카드 자리에 있어서, 원페어로 큰 판을 끝까지 가는 건 위험해요.',
            '공유 카드에 **페어가 깔리면(42%) 스트레이트는 불가능**해요. 1–5가 다 있어야 하는데 다섯 장 중 두 장이 같은 숫자니까요.',
            '공유 카드가 세 숫자 모두 다르면 스트레이트가 나올 확률은 약 12%예요.',
            '아무 카드나 받았을 때 쇼다운이 무승부(이월)로 끝날 확률은 약 5%예요. 스트레이트끼리, 같은 개인 카드끼리 맞붙는 경우가 대부분이에요.',
          ] },
        ],
      },
      {
        id: 'split',
        title: '카드 선택 — 무엇을 보여 줄까',
        level: 'intermediate',
        blocks: [
          { type: 'p', text: '이 게임의 심장은 카드 선택이에요. 선은 두 장을 다 보고, 후는 앞면 한 장만 보고 골라요. 그래서 **선은 상대가 가져간 카드를 알고**, 후는 뒷면을 가져갔을 때만 선의 두 번째 카드를 알아요.' },
          { type: 'cards', columns: 1, items: [
            { title: '선: 원하는 카드를 숨기면 읽힌다', body: '좋은 카드를 뒷면에 숨기는 건 가장 자연스러운 수라서, 상대도 "숨긴 게 좋은 카드"라고 읽어요. 반대로 원하는 카드를 앞면에 두고 "가져가려면 가져가"라고 하는 것도 수예요. 결국 **상대가 어느 쪽을 가져가도 크게 손해 보지 않게** 나누는 게 기본이에요.' },
            { title: '선: 상대 보드에 맞는 카드를 생각하라', body: '두 장의 가치는 나에게만 정해지지 않아요. 공유 카드와 짝이 맞는 숫자는 상대에게도 좋아요. 내가 필요 없는 카드라도 상대에게 트리플을 만들어 줄 수 있다면, 앞면에 두는 순간 상대가 가져가요.' },
            { title: '후: 앞면은 확실함, 뒷면은 정보', body: '앞면을 가져가면 내 패는 확실해지지만, 선이 무엇을 남겨 가졌는지는 몰라요. 뒷면을 가져가면 내 카드는 운이지만, 선이 앞면 카드를 가졌다는 걸 알게 돼요. 2차 베팅에서는 이 정보 차이가 커요.' },
            { title: '후: 선의 버릇을 기억하라', body: '쇼다운에서 공개된 패를 보면 선이 무엇을 숨겼는지 알 수 있어요. 좋은 카드를 늘 숨기는 상대라면 뒷면을 빼앗고, 일부러 보여 주는 상대라면 앞면을 의심 없이 가져가요.' },
          ] },
        ],
      },
      {
        id: 'betting',
        title: '베팅과 칩 관리',
        level: 'intermediate',
        blocks: [
          { type: 'list', items: [
            '**1차 베팅은 정보가 적어요.** 내 카드 1장과 공유 카드 3장뿐이고, 두 번째 카드는 카드 선택에서 정해져요. 크게 걸기보다 판을 작게 가져가는 게 보통 이득이에요.',
            '**2차 베팅이 진짜 승부예요.** 내 패는 확정됐고, 상대 카드 하나를 알 때도 있어요. 확실히 앞설 때 크게 거세요.',
            '**기본 베팅이 오를수록** 접는 비용이 커져요. 칩 20개에서 기본 베팅 2칩이면 열 판만 접어도 끝나요. 후반에는 원페어로도 버텨야 할 때가 와요.',
            '**올인**은 남은 베팅을 모두 건너뛰고 카드 선택과 쇼다운만 남겨요. 칩이 적은 쪽은 올인이 곧 마지막 승부예요.',
          ] },
          { type: 'callout', tone: 'tip', title: '체크는 콜 0칩', text: '칩이 같을 때의 첫 행동은 콜(0칩), 즉 체크예요. 그 뒤 상대가 레이즈하면 다시 콜·레이즈·폴드를 고를 수 있어요.' },
        ],
      },
      {
        id: 'odds-panel',
        title: 'PUZZLTHINK의 확률 패널 — 카드 세기',
        level: 'beginner',
        blocks: [
          { type: 'p', text: '게임 화면 아래의 확률 패널은 **내가 본 카드만으로** 남은 카드를 모두 세서, 내 족보와 상대 족보가 될 확률, 이길·이월될·질 확률을 정확히 보여 줘요. 몇 장이 남았는지도 숫자별로 보여 줘서, 덱이 작은 이 게임의 "카드 카운팅"을 그대로 연습할 수 있어요.' },
          { type: 'list', items: [
            '1차 베팅: 내 두 번째 카드와 상대 카드 2장이 아직 모르는 카드예요.',
            '카드 선택(선): "이 카드를 갖게 되면"으로 두 장 각각의 승률을 나란히 보여 줘요.',
            '카드 선택(후): "앞면을 가져가면 / 뒷면을 가져가면"을 비교해요.',
            '2차 베팅: 내 패는 확정이고, 상대가 가진 모르는 카드만 남아요.',
          ] },
          { type: 'callout', tone: 'note', title: '패널이 모르는 것', text: '패널은 모든 미공개 카드를 같은 확률로 세요. 상대가 크게 걸었다는 사실, 상대가 무엇을 숨겼다는 사실은 반영하지 않아요. 그 읽기는 플레이어의 몫이에요 — 어려움 AI는 바로 그 부분까지 계산해요.' },
        ],
      },
      {
        id: 'regulars',
        title: '테이블의 단골 일곱 명',
        level: 'advanced',
        blocks: [
          { type: 'p', text: '어려움 5명과 중간 2명이 있어요. 어려움 AI는 모두 같은 정밀 계산(보이는 카드의 정확한 확률 + 상대가 건 칩으로 좁힌 손패 + 카드 선택에서 상대가 어느 쪽을 가져갈지 예측)을 바탕으로 하고, 비슷한 수 사이에서 저마다의 성향이 나와요. 진짜 습관은 경기가 끝나면 공개돼요.' },
          { type: 'table', head: ['', '난이도', '첫인상'], rows: [
            ['셈', '어려움', '안경 너머로 남은 카드를 센다'],
            ['바위', '어려움', '움직이지 않는다. 움직이면 이유가 있다'],
            ['불씨', '어려움', '판돈이 커질수록 눈이 빛난다'],
            ['여우', '어려움', '웃는 얼굴로 거짓말을 한다'],
            ['거미', '어려움', '거미줄은 천천히 친다'],
            ['콩', '중간', '카드만 보면 신이 난다'],
            ['방울', '중간', '겁이 많아서 조심스럽다'],
          ] },
          { type: 'callout', tone: 'tip', title: '말에도 버릇이 있어요', text: '단골들은 테이블에서 말을 해요. 말투는 늘 진심이 아니지만, 패의 강약에 따라 달라지는 버릇이 있는 단골도 있어요. 몇 판 들어 보면 읽혀요.' },
          { type: 'p', text: '어려움 AI를 이기면 기록실의 승리 기록과 어려움 클리어 인증서에 들어가고, 로그인했다면 피스 경쟁전 기록에도 들어가요.' },
        ],
      },
      {
        id: 'rooms',
        title: '친구 방과 오픈 대전 — 2~4명',
        blocks: [
          { type: 'p', text: '친구 방과 오픈 대전은 2~4명이 함께해요. 카드는 **서버가 섞고 나누고 지켜요**. 내 개인 카드는 내 기기에서만 보이고, 카드 선택의 뒷면 카드는 나눈 사람만 알아요. 쇼다운에서는 각자 자기 카드를 직접 공개하고, 폴드한 사람의 카드는 끝까지 아무에게도 보이지 않아요.' },
          { type: 'list', items: [
            '**3~4명의 카드 선택**: 선이 남은 인원 수만큼 카드를 받아 최소 한 장은 앞면, 한 장은 뒷면으로 내놓아요. 선의 왼쪽부터 한 장씩 가져가고, 선은 마지막 남은 카드를 가져가요.',
            '**베팅 상한**: 한 라운드에 거는 칩은 남은 사람 중 가장 적게 가진 사람의 칩까지예요(사이드 팟 없음).',
            '**탈락**: 기본 베팅을 못 내면 탈락하고, 마지막 1명이 우승이에요. 오픈 대전 랭킹에는 1위만 승리로 들어가요.',
            '**시간**: 베팅·카드 나누기 30초, 가져가기 20초. 넘기면 체크(낼 칩이 있으면 폴드), 카드는 서버가 대신 정해요.',
          ] },
          { type: 'callout', tone: 'note', title: '3~4명은 재미있을까?', text: 'AI끼리 수천 판을 돌려 봤어요. 인원이 늘수록 카드 선택이 승부를 가르는 비율이 오히려 올라가고(2명 52% → 4명 58%), 실력 차이도 그대로 드러나요. 대신 4명이면 그 판의 선이 판돈을 자주 가져가요(선이 돌아가서 공평해요).' },
        ],
      },
      {
        id: 'site',
        title: 'PUZZLTHINK에서 정한 것',
        blocks: [
          { type: 'p', text: '방송 규칙에 자세히 나오지 않는 부분은 이렇게 정했어요.' },
          { type: 'table', head: ['상황', 'PUZZLTHINK'], rows: [
            ['칩이 같을 때의 첫 행동', '콜 = 체크(0칩). 두 사람 모두 한 번은 행동해야 베팅이 끝나요.'],
            ['걸 수 있는 최대', '적게 가진 쪽이 맞출 수 있는 만큼(실질 스택). 레이즈는 1칩 이상.'],
            ['올인 뒤', '남은 베팅은 건너뛰고 카드 선택과 쇼다운만 해요.'],
            ['풀하우스끼리', '트리플 숫자 → 페어 숫자 순으로 비교해요.'],
            ['선 정하기', '방송은 앞선 경기 순위로 정했어요. 여기서는 동전 던지기 또는 직접 골라요.'],
            ['라운드 제한', '99라운드가 지나면 칩이 많은 쪽이 이겨요(기본 베팅이 계속 올라서 실제로는 거기까지 가지 않아요).'],
          ] },
        ],
      },
    ],
    faq: [
      { q: '초이스 홀덤은 어디에 나온 게임인가요?', a: '웨이브 서바이벌 「피의 게임X」(2026) 파이널 토너먼트에서 1:1로 치른 카드 게임이에요. PUZZLTHINK 버전은 그 규칙을 바탕으로 AI와 겨루도록 만든 비공식 팬 게임이에요.' },
      { q: '하이카드는 왜 없나요?', a: '숫자가 1–5 다섯 개뿐이라, 다섯 장이 모두 다르면 1·2·3·4·5 스트레이트가 되고, 하나라도 겹치면 페어가 생겨요. 그래서 가장 낮은 족보가 원페어예요.' },
      { q: '카드 선택에서 선이 유리한가요, 후가 유리한가요?', a: '선은 두 장을 다 보고 나누며 상대가 가져간 카드를 알아요. 후는 고를 권리가 있고, 뒷면을 가져가면 선의 카드를 알아요. 어느 쪽이 유리한지는 공유 카드와 개인 카드에 따라 달라서, 선후가 라운드마다 번갈아 바뀌어요.' },
      { q: '동점이면 판돈은 어떻게 되나요?', a: '족보, 족보의 숫자, 족보에 쓰이지 않은 개인 카드까지 모두 같으면 판돈이 그대로 다음 라운드로 넘어가요. 이때는 선이 바뀌지 않고 기본 베팅도 내지 않아요.' },
      { q: '확률 패널은 반칙 아닌가요?', a: '패널은 내가 본 카드만으로 셀 수 있는 확률만 보여 줘요. 덱이 20장뿐이라 테이블에서 직접 셀 수 있는 숫자예요. 상대의 베팅이나 선택은 반영하지 않으니, 읽기는 여전히 플레이어의 몫이에요. 끌 수도 있어요.' },
      { q: '친구와 할 수 있나요?', a: '네. 친구 방(링크·4자리 코드)과 오픈 대전에서 2~4명이 함께할 수 있어요. 카드는 서버가 섞고 지켜서 방장도 다른 사람의 카드를 볼 수 없어요. AI전은 1:1이에요.' },
      { q: '3~4명이면 카드 선택은 어떻게 하나요?', a: '선이 남은 인원 수만큼 카드를 받아 일부는 앞면, 일부는 뒷면으로 내놓아요(최소 한 장씩). 선의 왼쪽부터 한 장씩 가져가고, 선은 마지막 남은 카드를 가져가요. 2명일 때는 원래 규칙과 똑같아요.' },
    ],
    cta: { title: '나눌 것인가, 고를 것인가', body: '어려움 5명, 중간 2명의 단골이 기다려요. 확률 패널을 켜고 카드를 세 보세요.', button: '초이스 홀덤 하러 가기' },
    disclaimer: 'PUZZLTHINK는 피의 게임X 및 웨이브, 제작사와 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임의 출처를 밝히기 위해서만 사용했어요.',
  },
  en: {
    meta: {
      title: "Choice Hold'em guide — The Bloody Game X final rules, hand odds, how to split | PUZZLTHINK",
      description: "A guide to Choice Hold'em, the card game from the final of The Bloody Game X: hand odds with twenty cards of 1–5, ties and carried pots, reading the split where one card is face up and one face down, chip management as the ante rises, and counting cards with the odds panel.",
      keywords: ["Choice Hold'em", "Choice Hold'em rules", 'Bloody Game X final', "hold'em 1-5 cards", 'cut and choose card game'],
    },
    title: "Choice Hold'em guide",
    lead: 'I split, you choose. Count a five-number deck and read what the other player picks.',
    intro: [
      "Choice Hold'em is a 1:1 hold'em with twenty number cards, 1 to 5. Three shared and two private cards make the hand, and the second private card is decided by a **split: the first player lays two cards out, the second chooses**. It is the cake-cutting rule — one cuts, the other chooses — played with cards.",
      'This guide covers the rules, the exact odds a small deck allows, what to show and what to hide at the split, managing chips while the ante rises, and PUZZLTHINK’s odds panel and seven AI regulars.',
    ],
    gamePageTitle: "Choice Hold'em online — the final card game of The Bloody Game X",
    summary: 'Hand odds, ties and carried pots, reading the split, counting cards with the odds panel.',
    sections: [
      {
        id: 'background', onGamePage: true, title: "What is Choice Hold'em",
        blocks: [
          { type: 'p', text: "It is a card game played 1:1 in the final tournament of the Korean survival show The Bloody Game X (Wavve, 2026). The PUZZLTHINK version is an unofficial fan game rebuilt from those rules for play against the AI. Chips are points inside the game and have nothing to do with money." },
          { type: 'p', text: "Three things set it apart from ordinary hold'em: the deck is **four each of 1–5**, so there is no flush and five cards always hold a pair or a straight — **no high card**; and the second private card comes from a **split** the first player makes and the second player chooses from." },
        ],
      },
      {
        id: 'rules', onGamePage: true, title: 'Rules',
        blocks: [
          { type: 'steps', items: [
            { title: 'Ante', body: 'Each player starts with 20 chips and antes every round: 1 chip in rounds 1–10, 2 in 11–20, rising by one every ten rounds.' },
            { title: 'The deal', body: 'One private card each (only you see yours) and three shared cards face up.' },
            { title: 'First bet', body: 'From the first player: **call, raise or fold**, until both have put in the same. A fold hands over the pot and shows no cards.' },
            { title: 'The split', body: 'The first player is dealt two cards and lays **one face up and one face down**. The second player takes one; the first keeps the other. Both now hold two private cards.' },
            { title: 'Second bet and showdown', body: 'Bet again the same way; the better hand from two private and three shared cards takes the pot.' },
          ] },
          { type: 'table', head: ['Hand (high to low)', 'Needs', 'Example'], rows: [
            ['Four of a kind', 'Four of a number', '4·4·4·4·1'], ['Full house', 'Three + two', '5·5·5·2·2'], ['Straight', '1·2·3·4·5', '1·2·3·4·5'],
            ['Three of a kind', 'Three of a number', '3·3·3·5·1'], ['Two pair', 'Two pairs', '5·5·2·2·4'], ['One pair', 'Two of a number', '4·4·1·3·5'],
          ] },
          { type: 'list', items: [
            '**Equal hands**: higher numbers in the hand win (two pair: the high pair first; full house: the triple first).',
            'Still equal: the higher **private card not used in the hand** (shared cards are the same for both).',
            'All equal: a tie. The pot **carries over** to the next round, the first player stays and nobody antes.',
            'The first player alternates each round (except after a carried pot). Whoever cannot pay the ante loses.',
          ] },
        ],
      },
      {
        id: 'odds', onGamePage: true, title: 'Hand odds — half of all hands are one pair',
        blocks: [
          { type: 'p', text: 'There are only 15,504 ways to take five cards from twenty, so every one can be counted. Five random cards make:' },
          { type: 'table', head: ['Hand', 'Ways', 'Chance'], rows: [['Four of a kind', '80', '0.5%'], ['Full house', '480', '3.1%'], ['Straight', '1,024', '6.6%'], ['Three of a kind', '1,920', '12.4%'], ['Two pair', '4,320', '27.9%'], ['One pair', '7,680', '49.5%']], caption: 'All 5-card combinations of the 20 cards (computed by PUZZLTHINK)' },
          { type: 'list', items: [
            '**One pair is the ordinary hand** — it sits where high card does in normal hold’em. Taking a big pot to the end with it is risky.',
            'A **paired board (42% of deals) makes a straight impossible**: all five numbers are needed and two of the five cards match.',
            'With three different numbers on the board, a straight comes about 12% of the time.',
            'With random cards a showdown ties (and carries the pot) about 5% of the time — mostly straight against straight, or the same private numbers.',
          ] },
        ],
      },
      {
        id: 'split', title: 'The split — what to show', level: 'intermediate',
        blocks: [
          { type: 'p', text: 'The split is the heart of the game. The first player sees both cards; the second sees only the face-up one. So **the first player knows the card the other took**, and the second player learns the first player’s card only by taking the face-down one.' },
          { type: 'cards', columns: 1, items: [
            { title: 'Splitter: hiding what you want is readable', body: 'Hiding the good card is the natural move, so the chooser reads it: "the hidden one is good". Showing the card you want — take it if you dare — is also a move. The base line is a split where **either choice costs you little**.' },
            { title: 'Splitter: think about their board', body: 'A card’s value is not only yours. A number that pairs the board is good for them too: show a card that gives them trips and it is gone.' },
            { title: 'Chooser: face up is certainty, face down is information', body: 'Take the face-up card and your hand is sure, but you do not know what the splitter kept. Take the face-down one and your card is luck, but you know they hold the face-up card. On the second bet that difference matters.' },
            { title: 'Chooser: remember their habit', body: 'Showdowns reveal what the splitter hid. Against one who always hides the good card, steal the face-down one; against one who shows it on purpose, take the face-up card without fear.' },
          ] },
        ],
      },
      {
        id: 'betting', title: 'Betting and chips', level: 'intermediate',
        blocks: [
          { type: 'list', items: [
            '**The first bet knows little**: one private card and the board; your second card comes from the split. Keeping the pot small is usually right.',
            '**The second bet is the real fight**: your hand is set and you sometimes know one of their cards. Bet big when you are clearly ahead.',
            '**As the ante rises**, folding costs more: at 2 chips a round, ten folds empty a 20-chip stack. Late on, one pair has to hold.',
            '**All in** skips the remaining betting; only the split and the showdown are left.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A check is a call of 0', text: 'With equal bets the first action is a call of nothing — a check. If they then raise, you choose again: call, raise or fold.' },
        ],
      },
      {
        id: 'odds-panel', title: 'The odds panel — counting cards', level: 'beginner',
        blocks: [
          { type: 'p', text: 'The panel under the table counts every unseen card from **the cards you have seen**, and shows exact chances for your hand and theirs and for winning, carrying and losing — plus how many of each number are left, so you can practise the card counting a twenty-card deck invites.' },
          { type: 'list', items: [
            'First bet: your second card and both of theirs are unknown.',
            'At the split (first player): the odds for each card "if you keep it", side by side.',
            'At the split (second player): "take face up" against "take face down".',
            'Second bet: your hand is set; only their unknown card(s) remain.',
          ] },
          { type: 'callout', tone: 'note', title: 'What the panel does not know', text: 'It treats every unseen card as equally likely. It does not use the fact that they bet big or what they chose to hide — that reading is yours. The Hard AIs do compute that part.' },
        ],
      },
      {
        id: 'regulars', title: 'The seven regulars', level: 'advanced',
        blocks: [
          { type: 'p', text: 'Five Hard and two Medium. The Hard AIs share one precise estimate — exact odds of the visible cards, your hand narrowed by your bets, and a prediction of which split card you would take — and each one’s character decides between close moves. Their real habits are revealed after the match.' },
          { type: 'table', head: ['', 'Level', 'First impression'], rows: [['SEM', 'Hard', 'Counts the unseen cards behind round glasses'], ['BAWI', 'Hard', 'Does not move; when it moves, there is a reason'], ['BULSSI', 'Hard', 'Eyes light up as the pot grows'], ['YEOU', 'Hard', 'Lies with a smile'], ['GEOMI', 'Hard', 'Spins its web slowly'], ['KONG', 'Medium', 'Gets excited by any card'], ['BANGUL', 'Medium', 'Timid, and careful about it']] },
          { type: 'callout', tone: 'tip', title: 'Talk has habits too', text: 'The regulars talk at the table. What they say is not the truth, but some of them change how they talk with the strength of their hand. Listen for a few rounds.' },
          { type: 'p', text: 'A win over a Hard regular counts in the records and for the Hard clear certificate, and, signed in, for the 피스 race.' },
        ],
      },
      {
        id: 'rooms', title: 'Friend rooms and open matches — 2 to 4 players',
        blocks: [
          { type: 'p', text: 'Friend rooms and open matches seat 2–4 people. **The server shuffles, deals and keeps the cards**: your private card shows only on your device, only the splitter knows a face-down split card, each player shows their own cards at a showdown, and a folded hand is never shown to anyone.' },
          { type: 'list', items: [
            '**The split with 3–4**: the first player gets one card per player still in and lays at least one face up and one face down; from their left each takes one; the first player keeps the last.',
            '**Bet cap**: bets in a round are capped at the smallest stack still in (no side pots).',
            '**Elimination**: miss the ante and you are out; the last one in wins. Only 1st place counts as a win on the open-match board.',
            '**Clock**: 30 s to bet or split, 20 s to take; late means a check (a fold when you owe chips), and the server lays or takes for you.',
          ] },
          { type: 'callout', tone: 'note', title: 'Is it fun with 3–4?', text: 'We ran thousands of AI hands. With more players the split decides more showdowns (52% with two, 58% with four) and skill still shows. With four, the first player of the round takes the pot more often — the role rotates, so it evens out.' },
        ],
      },
      {
        id: 'site', title: 'Choices on PUZZLTHINK',
        blocks: [
          { type: 'p', text: 'Where the show’s rules leave details open:' },
          { type: 'table', head: ['Situation', 'PUZZLTHINK'], rows: [
            ['First action with equal bets', 'A call is a check (0 chips). Betting ends only after both have acted.'],
            ['Most you can bet', 'What the smaller stack can match. A raise is at least one chip.'],
            ['After an all-in', 'The remaining betting is skipped; the split and the showdown are played.'],
            ['Full house against full house', 'The triple first, then the pair.'],
            ['Who starts first', 'On the show, the better semifinalist. Here, a coin toss or your pick.'],
            ['Round limit', 'After 99 rounds the bigger stack wins (the rising ante ends matches long before).'],
          ] },
        ],
      },
    ],
    faq: [
      { q: "Where is Choice Hold'em from?", a: "It is a card game from the final tournament of the Korean survival show The Bloody Game X (Wavve, 2026), played 1:1. The PUZZLTHINK version is an unofficial fan game built from those rules for play against the AI." },
      { q: 'Why is there no high card?', a: 'With only five numbers, five different cards are 1·2·3·4·5 — a straight — and any repeat is a pair. One pair is the lowest hand.' },
      { q: 'Is it better to split or to choose?', a: 'The splitter sees both cards and knows what the chooser took; the chooser picks, and learns the splitter’s card by taking the face-down one. Which is better depends on the cards, which is why the roles alternate every round.' },
      { q: 'What happens on a tie?', a: 'If the hand, its numbers and the unused private cards are all equal, the pot carries to the next round, the first player stays and nobody antes.' },
      { q: 'Is the odds panel cheating?', a: 'It only shows odds you could count from the cards you have seen — with twenty cards that is doable at the table. It ignores bets and choices, so the reading is still yours. You can turn it off.' },
      { q: 'Can I play with friends?', a: 'Yes: friend rooms (link or 4-digit code) and open matches seat 2–4 people. The server shuffles and keeps the cards, so not even the host sees anyone else’s. AI matches are 1:1.' },
      { q: 'How does the split work with 3–4 players?', a: 'The first player gets one card per player still in and lays some face up, some face down (at least one of each). From the first player’s left each takes one; the first player keeps the last. With two players it is the original rule.' },
    ],
    cta: { title: 'Split or choose?', body: 'Five Hard and two Medium regulars are waiting. Turn on the odds panel and count.', button: "Play Choice Hold'em" },
    disclaimer: 'PUZZLTHINK is an unofficial fan project, not affiliated with The Bloody Game X, Wavve or its producers. The programme is named only to credit where the game comes from.',
  },
};

export default guide;
