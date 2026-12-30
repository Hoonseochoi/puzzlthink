// 블라인드 오목 guide. Rules and numbers follow src/lib/blindGomoku.ts (15×15, free gomoku: overlines win and there are
// no forbidden moves), src/lib/blindGomokuRoom.ts (REVEALS 2 × REVEAL_MS 5 s on your own turn, 60/30/90-second turns, a
// timeout plays a random point next to the stones, the third in a row loses, random sides by seat, full board → draw),
// src/lib/blindGomokuHell.ts (LEVELS: what each level remembers and reads; it knows owners from move order only),
// src/components/blindGomoku/BlindGomokuGame.tsx (vs AI you are black, no clock, the level is locked once the first
// stone is down) and hellAi.ts (thinking time), plus BlindGomokuGuide.
// Coordinates as in coordinateLabel: columns A–P without I, rows 1–15 from the bottom.
import type { GameGuide } from './types';

const COLS = 'ABCDEFGHJKLMNOP';

/** A crop of the board. The blindfolded view: what everyone sees. Revealed view: black / white with move numbers. */
function BlindCrop({ stones, revealed, label, ring = [] }: { stones: string[]; revealed?: boolean; label: string; ring?: string[] }) {
  const cols = COLS.slice(COLS.indexOf('E'), COLS.indexOf('M') + 1).split('');
  const rows = [11, 10, 9, 8, 7, 6, 5];
  const G = 10, P = 9, W = P * 2 + (cols.length - 1) * G, H = P * 2 + (rows.length - 1) * G;
  const xy = (s: string) => ({ x: P + cols.indexOf(s[0]) * G, y: P + (11 - Number(s.slice(1))) * G });
  return (
    <svg viewBox={`-6 -2 ${W + 8} ${H + 8}`} role="img" aria-label={label} className="mx-auto h-auto w-full max-w-[300px]">
      <rect x={P - 6} y={P - 6} width={W - 2 * P + 12} height={H - 2 * P + 12} rx="3" fill={revealed ? '#7db59a' : '#4f9583'} />
      {cols.map((c, i) => <line key={c} x1={P + i * G} y1={P} x2={P + i * G} y2={H - P} stroke="#0e3c33" strokeWidth="0.4" />)}
      {rows.map((r, i) => <line key={r} x1={P} y1={P + i * G} x2={W - P} y2={P + i * G} stroke="#0e3c33" strokeWidth="0.4" />)}
      {cols.map((c, i) => <text key={`t${c}`} x={P + i * G} y={H + 4} fontSize="4" textAnchor="middle" fill="#9aa1ae" fontFamily="monospace">{c}</text>)}
      {rows.map((r, i) => <text key={`n${r}`} x={-1} y={P + i * G + 1.5} fontSize="4" textAnchor="middle" fill="#9aa1ae" fontFamily="monospace">{r}</text>)}
      {stones.map((s, i) => {
        const { x, y } = xy(s);
        const black = i % 2 === 0; // black moves first: stones 1, 3, 5 … are black
        return (
          <g key={s}>
            <circle cx={x} cy={y} r="4.3" fill={revealed ? (black ? '#1e2128' : '#f5f2ea') : '#f5b45a'} stroke={ring.includes(s) ? '#ff4d6d' : revealed ? '#08090c' : '#8a4a12'} strokeWidth={ring.includes(s) ? 1 : 0.35} />
            {!revealed && <path d={`M${x - 4.2} ${y - 0.9}Q${x} ${y - 1.9} ${x + 4.2} ${y - 0.9}V${y + 1.1}Q${x} ${y + 0.1} ${x - 4.2} ${y + 1.1}Z`} fill="#232c50" />}
            {revealed && <text x={x} y={y + 1.4} fontSize="3.8" textAnchor="middle" fontWeight="800" fill={black ? '#fff' : '#111'}>{i + 1}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// Eight moves, in order: black, white, black …
const GAME = ['H8', 'H9', 'J8', 'G8', 'J7', 'K6', 'J9', 'J10'];
// Two more: black J6 makes four on J6–J9, white answers J5.
const GAME10 = [...GAME, 'J6', 'J5'];
const covered = (stones: string[], label: string, ring?: string[]) => <BlindCrop stones={stones} label={label} ring={ring} />;
const revealed = (stones: string[], label: string) => <BlindCrop stones={stones} revealed label={label} />;

const guide: GameGuide = {
  game: 'blindGomoku',
  origin: { kind: 'show', show: 'dp1' },
  updated: '2026-12-31',
  related: ['pointOmok', 'flipOmok', 'fourThree', 'nineMensMorris'],
  ko: {
    meta: {
      title: '블라인드 오목 공략 — 돌 주인 외우는 법, 뒤집어 보기 타이밍 | PUZZLTHINK',
      description: '데블스 플랜 블라인드 오목 공략. 모든 돌이 똑같아 보이는 판에서 순서와 모양으로 내 돌을 기억하는 법, 5초 뒤집어 보기 두 번의 타이밍, AI 난이도별 기억력과 매우 어려움까지 정리했어요.',
      keywords: ['블라인드 오목 공략', '블라인드 오목 규칙', '블라인드오목', '데블스 플랜 블라인드 오목', '기억력 오목', '블라인드 오목 이기는 법'],
    },
    title: '블라인드 오목 공략',
    lead: '판 위의 돌은 모두 똑같아요. 흑과 백은 기억 속에만 있어요.',
    intro: [
      '블라인드 오목은 15×15 판에서 5목을 먼저 만드는 오목이지만, **판 위의 돌은 모두 안대를 쓴 똑같은 돌이라 흑인지 백인지 보이지 않아요.** 흑과 백이 번갈아 두니 누가 몇 번째에 어디에 뒀는지를 기억하는 사람이 판을 읽어요.',
      '이 공략은 "판을 기억하는 방법"에 초점을 맞춰요. 둔 순서로 주인을 가려내는 법, 돌 하나하나 대신 모양으로 외우는 법, 두 번뿐인 뒤집어 보기를 쓰는 타이밍을 정리하고, 그다음 오목 전략과 AI의 기억력을 다뤄요. 좌표는 가로 A~P(I 없음), 세로 1~15(아래부터)예요.',
    ],
    gamePageTitle: '블라인드 오목 — 안대를 쓴 흑과 백',
    summary: '순서와 모양으로 내 돌 기억하기, 뒤집어 보기 타이밍, AI 기억력과 매우 어려움.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '블라인드 오목은 어떤 게임인가요',
        blocks: [
          { type: 'p', text: '블라인드 오목은 넷플릭스 「데블스 플랜」에 나온 블라인드 오목에서 착안한 변형 오목이에요. 돌은 모두 같은 모습이고 흑·백은 밑에 숨어 있어요. 오목 실력에 기억력과 추리가 더해지는 게임이에요.' },
          { type: 'p', text: '오목 규칙 자체는 단순한 자유 오목(고모쿠)이에요. 33·44 같은 금수가 없고 6목 이상도 이겨요. 어려운 건 수읽기 이전에, 지금 판에서 어느 돌이 내 것인지 정확히 아는 일이에요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '규칙 정리',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**흑과 백**: 흑(선공)과 백(후공)이 번갈아 한 수씩 둬요. AI 대국에서는 내가 흑이고, 친구 방에서는 흑백이 무작위로 정해져요.',
            '**보이는 것**: 두는 순간부터 모든 돌이 안대를 쓴 똑같은 모습이에요. 방금 둔 돌에만 작은 표시가 붙어요.',
            '**뒤집어 보기**: 한 게임에 두 번, 내 차례에 5초 동안 안대를 벗겨 흑·백을 볼 수 있어요. 보는 동안에는 둘 수 없어요.',
            '**승패**: 어느 쪽이든 5목 이상을 먼저 만들면 모든 돌의 안대가 벗겨지며 이겨요. 금수는 없어요. 판이 가득 차면 무승부예요.',
            '**시간**: AI 대국에는 시간 제한이 없어요. 친구 방은 한 수 30·60·90초이고, 시간이 지나면 돌 근처 빈칸에 자동으로 한 수가 두어지며 세 번 연속이면 시간패예요.',
          ] },
          { type: 'cards', items: [
            { title: '내가 보는 판', body: '여덟 수를 둔 판이에요. 돌이 여덟 개 있다는 것만 보이고, 어느 것이 흑인지는 보이지 않아요.', figure: covered(GAME, '안대를 쓴 돌만 보이는 판') },
            { title: '실제 판 (흑·백)', body: '같은 판을 뒤집으면 흑 H8·J8·J7·J9, 백 H9·G8·K6·J10이에요. 숫자는 둔 순서예요. 홀수 번째가 흑, 짝수 번째가 백이에요.', figure: revealed(GAME, '흑백으로 본 판') },
          ] },
        ],
      },
      {
        id: 'edge-cases',
        onGamePage: true,
        title: '헷갈리는 장면 — 이럴 땐 어떻게 되나요',
        blocks: [
          { type: 'cards', items: [
            { title: '돌만 보고 누구 것인지 알 수 있나요?', body: '아니요. 흑과 백은 색도 무늬도 똑같아요. 방금 둔 돌이 어디인지만 보이니, 그 순간에 "이건 상대 돌"이라고 새겨 둬야 해요.' },
            { title: '6목도 이기나요?', body: '네. 자유 오목이라 5목 이상이면 모두 이겨요. 33·44 같은 금수도 없어요.' },
            { title: '뒤집어 보기는 언제 쓸 수 있나요?', body: '내 차례에만, 판에 돌이 하나라도 있을 때 쓸 수 있어요. 5초 동안 흑백이 보이고, 보는 동안에는 둘 수 없어요. 친구 방에서는 보는 동안에도 내 시간이 흘러가요.' },
            { title: '상대가 5목을 만든 걸 못 봤다면?', body: '5목이 되는 순간 안대가 벗겨지며 바로 끝나요. 기억이 틀려 상대 돌을 내 돌로 알고 막지 않으면 그대로 져요.' },
            { title: '잘못 눌러 엉뚱한 곳에 두면요?', body: '무르기는 없어요. 휴대폰에서는 한 번 누르면 조준, 한 번 더 누르면 두도록 되어 있어 잘못 두는 일을 막아 줘요. 빠르게 두고 싶으면 「한 번에 두기」를 켜면 돼요.' },
            { title: '게임 중에 난이도를 바꿀 수 있나요?', body: '첫 돌을 두기 전에만 바꿀 수 있어요. 다른 난이도로 두려면 새 게임을 시작하세요.' },
          ] },
        ],
      },
      {
        id: 'beginner',
        level: 'beginner',
        onGamePage: true,
        title: '입문 전략 — 기억하기 쉬운 판 만들기',
        blocks: [
          { type: 'p', text: '블라인드 오목의 첫 기술은 오목이 아니라 정리예요. 내가 기억하기 쉬운 판을 만들면, 같은 수읽기로도 실수가 크게 줄어요.' },
          { type: 'list', items: [
            '**모양으로 외우기**: "H8, J8, J7…"처럼 좌표를 외우는 것보다 "가운데에서 시작한 ㄱ자"처럼 내 돌이 그리는 모양 하나로 외우는 편이 훨씬 오래 남아요.',
            '**한 쌍으로 외우기**: 내 돌과 바로 다음 상대 돌을 한 쌍으로 묶으세요. "내가 J7에 두니 K6로 막았다"처럼 이유와 함께 외우면 두 돌의 주인이 한꺼번에 정리돼요.',
            '**가까이 모아 두기**: 싸움이 여기저기로 퍼지면 외울 덩어리가 늘어요. 초반에는 한곳에서 이어 가는 편이 기억하기 쉬워요.',
            '**모르면 막기**: 누구 것인지 확실하지 않은 4개짜리 줄이 보이면 일단 막으세요. 내 줄을 내가 막는 손해보다 상대 5목을 허용하는 손해가 훨씬 커요.',
          ] },
        ],
      },
      {
        id: 'walkthrough',
        title: '따라 읽기 — 순서만으로 판 다시 세우기',
        lead: '위 판(8수)에서 이어지는 두 수를, 기억만으로 따라가 봐요. 나는 흑이에요.',
        blocks: [
          { type: 'steps', items: [
            { title: '1. 한 쌍씩 되짚기', body: '첫 쌍은 내 H8과 상대 H9, 둘째 쌍은 내 J8과 상대 G8이에요. 셋째는 내 J7에 상대 K6, 넷째는 내 J9에 상대 J10이에요. 네 쌍이면 돌 여덟 개의 주인이 모두 정리돼요.', figure: covered(GAME, '여덟 수 뒤에 보이는 판') },
            { title: '2. 내 줄 확인', body: '정리하면 J7·J8·J9가 세로로 이어진 내 3목이고, 위쪽 J10은 상대가 막았어요. 아래쪽 J6과 그 아래 J5가 비어 있어요. 여기에 J6을 두면 J6~J9 4목이에요.' },
            { title: '3. 상대는 J5를 막아요', body: '이제 J열 줄은 위아래가 다 막힌 4목이라 더 늘어나지 않아요. 화면에는 J5부터 J10까지 똑같은 돌 여섯 개가 늘어서 있지만, 양 끝이 상대 돌이라는 걸 기억한다면 이 줄은 더 볼 필요가 없어요.', figure: covered(GAME10, '열 수 뒤에 보이는 판', ['J6', 'J5']) },
            { title: '4. 뒤집어 보기로 확인할까?', body: '돌이 열 개뿐이고 주인이 모두 정리됐으니 지금은 아껴요. 뒤집어 보기는 돌이 스무 개를 넘어 순서가 흐려질 때, 특히 "이 4목이 누구 것이지?" 싶은 결정적인 순간에 쓰는 게 좋아요.', figure: revealed(GAME10, '열 수 뒤 실제 판') },
          ] },
        ],
      },
      {
        id: 'intermediate',
        level: 'intermediate',
        title: '중급 전략 — 뒤집어 보기와 기억 운영',
        blocks: [
          { type: 'table', caption: '돌이 늘수록 바뀌는 기억법', head: ['돌 수', '판의 모습', '기억법'], rows: [
            ['1~10개', '한 덩어리로 모여 있어요', '둔 순서를 통째로 되짚어요'],
            ['11~20개', '줄이 두세 개로 갈라져요', '내 줄마다 이름을 붙이고 막은 돌만 따로 외워요'],
            ['21개부터', '순서가 흐려져요', '뒤집어 보기로 한 번 정리하고 새로 쌓아요'],
          ] },
          { type: 'list', items: [
            '**뒤집어 보기 두 번의 배분**: 첫 번째는 중반(돌 20~30개)에 판을 한 번 정리하는 데, 두 번째는 승부처를 위해 남겨 두는 게 무난해요. 둘 다 일찍 쓰면 정작 헷갈리는 종반에 쓸 게 없어요.',
            '**5초 동안 볼 것**: 뒤집어 보는 5초는 짧아요. 전체를 외우려 하지 말고 "4목·열린 3목이 될 만한 줄"과 "주인이 헷갈리던 돌" 두 가지만 확인하세요.',
            '**막힌 줄은 지우기**: 양 끝이 막힌 줄은 더 볼 필요가 없어요. 머릿속에서 지우면 외울 돌이 줄어요.',
            '**길게 끌기 (친구 방)**: 상대도 기억에 의존해요. 내 기억이 더 또렷하다면 서두르지 말고 판을 넓혀 상대가 놓칠 줄을 만들어 보세요.',
          ] },
        ],
      },
      {
        id: 'advanced',
        level: 'advanced',
        title: '고급 전략 — 기억의 빈틈을 공격하기',
        blocks: [
          { type: 'list', items: [
            '**오래된 돌을 다시 살리기 (AI 대국)**: 쉬움·보통·어려움 AI는 최근 8·12·28수만 기억해요. 그보다 오래된 돌은 거기 있다는 것만 알고 누구 것인지는 잊어요. 초반에 둔 돌과 이어지는 줄을 후반에 완성하면, AI가 위협을 못 보고 막지 않는 경우가 많아요.',
            '**두 방향 위협**: 자유 오목이라 33(열린 3목 두 개)도 둘 수 있어요. 상대가 기억에 자신이 없을수록 두 줄을 동시에 노리는 수가 강해요. 하나를 막는 사이 다른 하나가 4목이 돼요.',
            '**상대의 확인 횟수 세기 (친구 방)**: 상대가 뒤집어 보기를 두 번 다 쓰면 그 뒤로는 기억만으로 둬요. 그때부터 오래된 돌을 활용한 공격이 더 잘 통해요.',
            '**결정적인 수 전에는 반드시 확인**: 내가 4목이라고 믿는 줄의 끝에 두기 전에, 그 줄에 상대 돌이 섞여 있지 않은지 떠올려 보세요. 확신이 없으면 그때가 뒤집어 보기를 쓸 때예요.',
          ] },
        ],
      },
      {
        id: 'mistakes',
        title: '자주 하는 실수',
        blocks: [
          { type: 'list', items: [
            '**뒤집어 보기를 초반에 다 쓰기**: 돌이 적을 때는 기억만으로 충분해요. 정작 필요한 종반에 남지 않아요.',
            '**내 돌만 외우기**: 상대가 바로 다음에 둔 자리를 흘려보내면, 내 줄 끝이 막혔는지 열렸는지 알 수 없어요.',
            '**확실하지 않은 4목을 내버려 두기**: 상대 4목일 가능성이 조금이라도 있으면 막는 게 안전해요.',
            '**5초 동안 전부 외우려 하기**: 확인할 줄 한두 개만 정해 두고 보세요.',
            '**늘 같은 첫 수순만 두기**: 매우 어려움 AI는 판마다 다르게 두고, 한 번 진 길은 피하려고 해요. 외운 수순보다 그때그때 읽는 힘이 더 오래가요.',
          ] },
        ],
      },
      {
        id: 'modes',
        title: '모드별 메모 — AI 기억력, 매우 어려움, 친구 방',
        blocks: [
          { type: 'table', head: ['모드', '알아 둘 점'], rows: [
            ['AI 대국', '나는 흑(선공)이고 시간 제한이 없어요. 뒤집어 보기는 나만 두 번 써요. 난이도는 첫 돌 전에만 바꿀 수 있어요.'],
            ['쉬움', '최근 8수만 기억하고, 바로 앞의 한 수만 봐요.'],
            ['보통', '최근 12수를 기억하고, 내 응수까지 짧게 읽어요.'],
            ['어려움', '최근 28수를 기억하고 몇 수 앞과 연속 4목 공격을 읽어요. 긴 판에서는 초반 돌을 잊어요.'],
            ['매우 어려움', '모든 수를 순서대로 기억해요. 밑면을 엿보지는 않지만, 흑이 먼저 두니 홀수 번째 돌이 흑이라는 것만으로 주인을 정확히 알아요. 4목을 잇는 연속 공격을 깊게 읽고, 한 수에 3초 안쪽으로 생각해요. AI 헬모드 페이지에서도 시작할 수 있어요.'],
            ['친구 방', '링크나 4자리 코드로 방을 만들어요. 방장이 한 수 시간(30·60·90초)을 정해요. 흑백은 무작위이고 두 사람 모두 뒤집어 보기를 두 번씩 써요. 오픈 대전에 방을 열 수도 있어요.'],
            ['복기', '끝난 판은 안대를 씌우고 벗기며 한 수씩 다시 볼 수 있어요. 씌운 면은 그때 내가 본 화면, 벗긴 면은 실제 상황이라 기억이 어디서 틀렸는지 바로 보여요.'],
          ] },
        ],
      },
      {
        id: 'glossary',
        title: '용어 정리',
        blocks: [
          { type: 'glossary', items: [
            { term: '안대 돌', def: '판에 놓인 돌의 겉모습. 흑과 백이 똑같이 생겼어요.' },
            { term: '뒤집어 보기', def: '내 차례에 5초 동안 흑·백을 보는 것. 한 게임에 두 번.' },
            { term: '열린 3목', def: '양 끝이 모두 비어 있는 3목. 막지 않으면 열린 4목이 돼요.' },
            { term: '열린 4목', def: '양 끝이 모두 비어 있는 4목. 한쪽을 막아도 다른 쪽으로 5목이 돼요.' },
            { term: '자유 오목', def: '금수가 없고 6목 이상도 이기는 오목 규칙(고모쿠).' },
            { term: 'VCF · VCT', def: '4목(VCF)이나 4목·열린 3목(VCT)을 이어 상대가 막을 수 없게 만드는 연속 공격.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: '블라인드 오목은 어떤 게임인가요?', a: '넷플릭스 「데블스 플랜」의 블라인드 오목에서 착안한 기억력 오목이에요. 모든 돌이 똑같이 생겨서, 누구 돌인지는 둔 순서로 기억해야 해요.' },
      { q: '33이나 장목도 되나요?', a: '네. 자유 오목 규칙이라 33·44 금수가 없고, 6목 이상을 만들어도 이겨요.' },
      { q: '뒤집어 보기는 몇 번 쓸 수 있나요?', a: '한 게임에 두 번, 한 번에 5초예요. AI 대국에서는 사람만, 친구 방에서는 두 사람 모두 두 번씩 쓸 수 있어요.' },
      { q: '방송처럼 여러 색 돌로 둘 수 있나요?', a: '지금은 모든 돌이 한 가지 모습이에요. 색으로 외우는 길이 없어진 만큼 순서와 모양을 기억하는 게 승부예요.' },
      { q: 'AI 난이도는 무엇이 다른가요?', a: '기억력과 수읽기예요. 쉬움은 최근 8수, 보통은 12수, 어려움은 28수를 기억하고, 매우 어려움은 모든 수를 기억하며 연속 공격까지 깊게 읽어요.' },
      { q: '친구와 하려면 어떻게 하나요?', a: '친구와 하기로 방을 만들면 초대 링크와 4자리 초대코드가 생겨요. 친구는 링크를 열거나 입장 화면에서 코드를 넣으면 돼요.' },
    ],
    cta: { title: '기억력 오목, 한 판 해 볼까요?', body: '내 돌과 상대 돌을 한 쌍씩 묶어 외워 보세요. 판을 머릿속에 다시 세우는 감각이 생겨요.', button: '블라인드 오목 하러 가기' },
    disclaimer: '블라인드 오목은 방송에 소개된 게임 방식에서 착안해 PUZZLTHINK가 웹용으로 다시 만든 것으로, 방송사·제작사와 관련이 없어요.',
  },
  en: {
    meta: {
      title: "Blind Gomoku (The Devil's Plan): Rules & Strategy",
      description: 'A guide to Blind Gomoku from The Devil’s Plan: remembering your stones by order and shape when every stone looks the same, when to use your two 5-second peeks, what each AI level remembers, and Very Hard.',
      keywords: ['Blind Gomoku strategy', 'Blind Gomoku rules', 'Devil’s Plan blind gomoku', 'memory gomoku', 'how to win Blind Gomoku'],
    },
    title: 'Blind Gomoku strategy guide',
    lead: 'Every stone on the board looks the same; black and white live in your memory.',
    intro: [
      'Blind Gomoku is five in a row on a 15×15 board, but **every stone wears the same blindfold, so nothing shows whether it is black or white.** Black and white take turns, so whoever remembers who played where, and when, can read the board.',
      'This guide is about remembering the board: telling owners by move order, remembering shapes instead of single stones, and when to spend your only two peeks. Then come gomoku strategy and the AI’s memory. Coordinates are columns A–P (no I) and rows 1–15 from the bottom.',
    ],
    gamePageTitle: 'Blind Gomoku — black and white under a blindfold',
    summary: 'Remembering stones by order and shape, peek timing, AI memory and Very Hard.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What kind of game is Blind Gomoku?',
        blocks: [
          { type: 'p', text: 'Blind Gomoku is a variant inspired by the blind gomoku in Netflix’s The Devil’s Plan. All stones look alike, and black or white is hidden underneath. On top of gomoku skill, it tests memory and deduction.' },
          { type: 'p', text: 'The gomoku rules themselves are plain free gomoku: no forbidden moves such as double-threes, and six or more in a row also wins. The hard part comes before any reading ahead: knowing exactly which stones on the board are yours.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'The rules',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Black and white**: black (first) and white (second) alternate one stone at a time. Against the AI you are black; in friend rooms sides are drawn at random.',
            '**What you see**: from the moment it lands, every stone wears the same blindfold. Only the last stone played has a small mark.',
            '**Peeking**: twice per game, on your own turn, take the blindfolds off for 5 seconds and see black and white. You cannot play while peeking.',
            '**Winning**: the first to make five or more in a row wins and every blindfold comes off. No forbidden moves. A full board is a draw.',
            '**Clocks**: no clock against the AI. Friend rooms use 30, 60 or 90 seconds a move; on a timeout a stone goes on a free point next to the stones, and three timeouts in a row lose.',
          ] },
          { type: 'cards', items: [
            { title: 'The board you see', body: 'Eight stones. You can see where they are, and nothing says which are black.', figure: covered(GAME, 'The board with blindfolded stones') },
            { title: 'The real board (black and white)', body: 'Flipped, it is black H8, J8, J7, J9 and white H9, G8, K6, J10. Numbers show the order: odd moves are black, even moves white.', figure: revealed(GAME, 'The board in black and white') },
          ] },
        ],
      },
      {
        id: 'edge-cases',
        onGamePage: true,
        title: 'Tricky situations — what happens if…',
        blocks: [
          { type: 'cards', items: [
            { title: 'Can I tell whose stone it is by looking?', body: 'No. Black and white look exactly the same. You only see which stone was played last, so note “that one is theirs” at that moment.' },
            { title: 'Does six in a row win?', body: 'Yes. It is free gomoku, so five or more always wins, and there are no forbidden double-threes or double-fours.' },
            { title: 'When can I peek?', body: 'Only on your turn, once there is at least one stone. Black and white show for 5 seconds and you cannot play meanwhile. In friend rooms your clock keeps running.' },
            { title: 'What if I missed their five?', body: 'The game ends the moment five is made and the blindfolds come off. Mistake their stones for yours and leave a four open, and you lose.' },
            { title: 'What if I tap the wrong point?', body: 'There is no undo. On a phone the first tap aims and the second one plays, which keeps slips away. Turn on “Place with one tap” if you prefer speed.' },
            { title: 'Can I change the level mid-game?', body: 'Only before the first stone. Start a new game to play another level.' },
          ] },
        ],
      },
      {
        id: 'beginner',
        level: 'beginner',
        onGamePage: true,
        title: 'Beginner strategy — build a board you can remember',
        blocks: [
          { type: 'p', text: 'The first skill in Blind Gomoku is not gomoku but tidiness. Make a board that is easy to remember and you will slip far less with the same reading.' },
          { type: 'list', items: [
            '**Remember shapes**: “an L that starts in the middle” stays with you far longer than “H8, J8, J7…”. Hold your stones as one shape, not a list of coordinates.',
            '**Remember in pairs**: tie your stone to the reply that followed. “I played J7, they blocked at K6” settles the owner of both stones at once, with a reason attached.',
            '**Keep it close**: a fight spread over the board means more clusters to hold. Early on, continuing in one place is easier to remember.',
            '**When unsure, block**: if you see a line of four and are not certain whose it is, block it. Blocking your own line costs far less than letting them make five.',
          ] },
        ],
      },
      {
        id: 'walkthrough',
        title: 'Read along — rebuilding the board from move order',
        lead: 'Follow two more moves from the board above (8 stones) using memory alone. You are black.',
        blocks: [
          { type: 'steps', items: [
            { title: '1. Go back pair by pair', body: 'The first pair is your H8 and their H9, the second your J8 and their G8. Then your J7 and their K6, your J9 and their J10. Four pairs settle all eight stones.', figure: covered(GAME, 'What you see after eight moves') },
            { title: '2. Find your line', body: 'So J7, J8 and J9 are your three in a column, blocked at the top by J10. J6 and J5 below are empty. Play J6 and you have four, J6–J9.' },
            { title: '3. They block at J5', body: 'Now the J column is a four blocked at both ends and cannot grow. The screen shows six identical stones from J5 to J10, but if you remember that both ends are theirs, you can stop watching this line.', figure: covered(GAME10, 'What you see after ten moves', ['J6', 'J5']) },
            { title: '4. Peek to check?', body: 'Only ten stones, all settled, so save it. Peek when there are more than twenty stones and the order blurs, above all at a decisive “whose four is this?”.', figure: revealed(GAME10, 'The real board after ten moves') },
          ] },
        ],
      },
      {
        id: 'intermediate',
        level: 'intermediate',
        title: 'Intermediate strategy — managing peeks and memory',
        blocks: [
          { type: 'table', caption: 'How to remember as the board fills', head: ['Stones', 'What it looks like', 'What to do'], rows: [
            ['1–10', 'One cluster', 'Replay the whole order in your head'],
            ['11–20', 'Two or three separate lines', 'Name each of your lines and remember the blocks'],
            ['21 and up', 'The order blurs', 'Peek once to reset, then build on that'],
          ] },
          { type: 'list', items: [
            '**Splitting your two peeks**: use the first in the middle game (20–30 stones) to tidy the board, and keep the second for the deciding moment. Spend both early and you have none when it gets confusing.',
            '**What to look at in 5 seconds**: not everything. Check only lines that could become a four or an open three, and stones whose owner you had lost.',
            '**Drop dead lines**: a line blocked at both ends needs no more attention. Forget it and there is less to hold.',
            '**Play it long (friend rooms)**: your opponent relies on memory too. If yours is clearer, do not rush; widen the board and create lines they may lose.',
          ] },
        ],
      },
      {
        id: 'advanced',
        level: 'advanced',
        title: 'Advanced strategy — attack the gaps in memory',
        blocks: [
          { type: 'list', items: [
            '**Revive old stones (vs AI)**: Easy, Normal and Hard remember only the last 8, 12 and 28 moves. They know older stones are there but forget whose they are. Finish a line that joins your early stones and the AI often fails to see the threat.',
            '**Threaten in two directions**: free gomoku allows double-threes. The less sure your opponent’s memory, the stronger a move that works on two lines; while they block one, the other becomes four.',
            '**Count their peeks (friend rooms)**: once your opponent has used both, they play from memory alone. Attacks built on old stones work better from then on.',
            '**Check before the decisive move**: before you play the end of what you believe is your four, ask whether one of theirs is in it. If you are not sure, that is the time to peek.',
          ] },
        ],
      },
      {
        id: 'mistakes',
        title: 'Common mistakes',
        blocks: [
          { type: 'list', items: [
            '**Using both peeks early**: memory is enough while there are few stones. You will want them at the end.',
            '**Remembering only your own stones**: if you let their replies slip by, you cannot tell whether your line is blocked or open.',
            '**Leaving a doubtful four**: if it might be theirs at all, block it.',
            '**Trying to memorise everything in 5 seconds**: decide on one or two lines to check first.',
            '**Always opening the same way**: Very Hard varies its play and tries to avoid a line it has lost. Reading as you go lasts longer than a memorised sequence.',
          ] },
        ],
      },
      {
        id: 'modes',
        title: 'Notes by mode — AI memory, Very Hard, friend rooms',
        blocks: [
          { type: 'table', head: ['Mode', 'Good to know'], rows: [
            ['vs AI', 'You are black (first) with no clock. Only you peek, twice. The level can be changed only before the first stone.'],
            ['Easy', 'Remembers the last 8 moves and looks only at the move in front of it.'],
            ['Normal', 'Remembers the last 12 moves and reads as far as your reply.'],
            ['Hard', 'Remembers the last 28 moves and reads a few moves ahead, including runs of fours. In a long game it forgets the early stones.'],
            ['Very Hard', 'Remembers every move in order. It never peeks underneath, but black starts, so odd stones are black and it always knows the owners. It reads long runs of fours and takes under 3 seconds a move. You can also start it from the AI Hell Mode page.'],
            ['Friend rooms', 'Make a room with a link or 4-digit code. The host sets the clock (30, 60 or 90 seconds). Sides are random and both players peek twice. You can also list the room in open matches.'],
            ['Replay', 'After a game, step through it with the blindfolds on or off. On is what you saw, off is what was there, so you can see where your memory slipped.'],
          ] },
        ],
      },
      {
        id: 'glossary',
        title: 'Glossary',
        blocks: [
          { type: 'glossary', items: [
            { term: 'Blindfolded stone', def: 'How every stone looks on the board. Black and white are identical.' },
            { term: 'Peek', def: 'Seeing black and white for 5 seconds on your turn. Twice per game.' },
            { term: 'Open three', def: 'Three in a row with both ends free. Left alone it becomes an open four.' },
            { term: 'Open four', def: 'Four in a row with both ends free. Block one end and the other makes five.' },
            { term: 'Free gomoku', def: 'Gomoku with no forbidden moves, where six or more also wins.' },
            { term: 'VCF · VCT', def: 'A run of fours (VCF), or fours and open threes (VCT), that the opponent cannot stop.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: 'What is Blind Gomoku?', a: 'A memory gomoku inspired by Netflix’s The Devil’s Plan. All stones look the same, so you must remember whose is whose from the order of play.' },
      { q: 'Are double-threes and overlines allowed?', a: 'Yes. Under free gomoku rules nothing is forbidden, and six or more in a row also wins.' },
      { q: 'How many peeks do I get?', a: 'Two per game, 5 seconds each. Against the AI only you peek; in friend rooms both players get two.' },
      { q: 'Can I play with coloured stones as on the show?', a: 'Every stone now has a single look. With no colours to lean on, remembering order and shape is the game.' },
      { q: 'How do the AI levels differ?', a: 'In memory and reading. Easy remembers the last 8 moves, Normal 12 and Hard 28; Very Hard remembers everything and reads long attacks.' },
      { q: 'How do I play with a friend?', a: 'Make a room under Play with friends to get an invite link and a 4-digit code. Your friend opens the link or enters the code on the entry screen.' },
    ],
    cta: { title: 'Up for a game of memory gomoku?', body: 'Try holding each of your stones together with the reply. You will start to feel the board rebuild itself in your head.', button: 'Play Blind Gomoku' },
    disclaimer: 'Blind Gomoku is an unofficial fan remake by PUZZLTHINK, inspired by the game shown on the programme; it is not affiliated with the broadcaster or producers.',
  },
};

export default guide;
