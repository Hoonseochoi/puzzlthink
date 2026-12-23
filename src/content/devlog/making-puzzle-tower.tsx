// 개발 이야기: how 퍼즐의 탑 (Puzzle Tower) was designed and built — the climb through the catalogue, the floor curve,
// the game mix, the challenges, fairness, the bigger boards of the top floors, the galaxy art and the rewards.
// Floor facts (bands, counts, boss floors, biggest boards) are generated from FLOORS (src/lib/puzzleTower/floors.ts) at
// module load, so a retuned table updates them. No player data, no popularity numbers, and verification is described
// only in general terms.
import type { DevlogArticle } from './types';
import type { GuideBlock } from '@/content/guides/types';
import { Link } from '@/i18n/routing';
import TowerFloorMap from '@/components/puzzleTower/TowerFloorMap';
import { BORDER_FLOORS, FLOORS, ICON_FLOORS, bandOf, isPoolGame, type TowerBand, type TowerFloor } from '@/lib/puzzleTower/floors';
import { BAND_NAME, floorSpec } from '@/lib/puzzleTower/floorText';
import { towerGameName } from '@/content/puzzle-tower';

type Loc = 'ko' | 'en';
const COLUMN = '/game-theory/puzzle-tower-floors';
const BANDS: TowerBand[] = ['base', 'normal', 'hard', 'expert', 'hell'];
const unique = <T,>(xs: T[]) => [...new Set(xs)];
const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs.join(''));
const span = (b: TowerBand) => { const fs = FLOORS.filter((f) => bandOf(f.floor) === b); return `${fs[0].floor}–${fs[fs.length - 1].floor}`; };
const GAMES = unique(FLOORS.map((f) => f.game));
const count = (g: TowerFloor['game']) => FLOORS.filter((f) => f.game === g).length;
const ONCE = GAMES.filter((g) => count(g) === 1);
const CHALLENGED = FLOORS.filter((f) => f.challenge).length;
const sized = (f: TowerFloor) => isPoolGame(f.game) || f.game === 'fog_slither';
/** The biggest board of every sized game in the tower, biggest first: "15×15 노노그램 (82층)". */
const biggest = (loc: Loc) => unique(FLOORS.filter(sized).map((f) => f.game))
  .map((g) => FLOORS.filter((f) => f.game === g).reduce((a, b) => ((b.size ?? 0) > (a.size ?? 0) ? b : a)))
  .sort((a, b) => (b.size ?? 0) - (a.size ?? 0))
  .map((f) => `${floorSpec(f, loc === 'en')} ${towerGameName(f.game, loc)} (${loc === 'en' ? `floor ${f.floor}` : `${f.floor}층`})`);

const linkCls = 'inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-sm font-black text-white/85 hover:border-white/30 hover:bg-white/[0.09]';
const links = (loc: Loc): GuideBlock => ({
  type: 'figure',
  node: (
    <div className="flex flex-wrap justify-center gap-2.5">
      <Link href="/puzzle-tower" className={linkCls}>{loc === 'en' ? 'Climb the Puzzle Tower →' : '퍼즐의 탑 오르기 →'}</Link>
      <Link href={COLUMN} className={linkCls}>{loc === 'en' ? 'Floor by floor: bands, bosses, tips →' : '층별 구성과 공략 읽기 →'}</Link>
    </div>
  ),
});
const map = (loc: Loc): GuideBlock => ({
  type: 'figure', node: <TowerFloorMap locale={loc} />,
  caption: loc === 'en' ? 'All floors, bottom to top. Filled cells are boss floors; a dot marks an extra challenge.' : '1층부터 꼭대기까지. 칠한 칸은 보스 층, 점은 도전 과제가 붙은 층이에요.',
});
const bandRows = (loc: Loc) => BANDS.map((b) => {
  const fs = FLOORS.filter((f) => bandOf(f.floor) === b);
  const ko = { base: '작은 판, 쉬움·보통 AI, 넉넉한 시간', normal: '한 단계 큰 판, 첫 안개 슬리더, 첫 실수 없이 층', hard: '어려움 AI, 한 판이 긴 보드게임, 10×10을 넘는 퍼즐', expert: '드물게 하는 퍼즐, 빠듯한 시간, AI 선공', hell: '매우 어려움 AI, 탑에서 가장 큰 판, 과제가 잦은 층' }[b];
  const en = { base: 'small boards, easy and normal AIs, roomy clocks', normal: 'a size up, the first Fog Slither, the first no-mistake floor', hard: 'hard AIs, long board games, puzzles past 10×10', expert: 'rarely played puzzles, tight clocks, the AI moving first', hell: 'very hard AIs, the biggest boards, challenges everywhere' }[b];
  return [BAND_NAME[loc][b], loc === 'en' ? span(b) : `${span(b)}층`, String(fs.length), loc === 'en' ? en : ko];
});

const article: DevlogArticle = {
  slug: 'making-puzzle-tower',
  category: 'making',
  games: [],
  play: ['slitherlink', 'hiddenWord', 'nonogram', 'colorLinkDuel', 'wallgo2', 'fogSlither', 'starbattle', 'colorlink'],
  published: '2026-12-18',
  publishAt: '2026-12-18',
  updated: '2026-12-18',
  ko: {
    meta: {
      title: '퍼즐의 탑 개발기 — 30가지 게임으로 쌓은 100층, 층 곡선과 공정한 판정 | 개발 노트',
      description: '사이트의 게임을 한 층에 한 판씩 오르는 PUZZLTHINK 오리지널 퍼즐의 탑을 만든 과정. 다섯 구간의 층 곡선, 인기 게임을 자주 넣은 이유, 다섯 가지 도전 과제, 도전마다 새 판과 서버 판정, 꼭대기를 위한 큰 판, 은하의 밤 그림, 아이콘과 테두리, 랭킹까지.',
      keywords: ['퍼즐의 탑', '퍼즐의 탑 개발', '100층 퍼즐', '난이도 곡선', '퍼즐 생성기', '개발 노트', '퍼즐띵크 오리지널'],
    },
    title: '퍼즐의 탑 개발기',
    lead: `게임 ${GAMES.length}가지, 층 ${FLOORS.length}개. 한 층에 한 판씩, 사이트 전체를 오르는 탑을 만들었어요.`,
    intro: [
      `퍼즐의 탑은 PUZZLTHINK의 게임 ${GAMES.length}가지로 쌓은 ${FLOORS.length}층짜리 탑이에요. 층마다 게임 하나가 정해진 크기나 AI 난이도로 나오고, 제한 시간 안에 풀거나 이기면 다음 층이 열려요. 힌트도, 정답 보기도, 이어하기도 없어요.`,
      '이 글은 탑의 층을 어떻게 짰는지, 어떤 게임을 몇 번 넣었는지, 도전마다 새 판을 주면서도 공정하게 판정하는 구조, 그리고 은하의 밤 그림과 보상을 정리한 개발 노트예요.',
    ],
    summary: '사이트 전체를 오르는 100층 탑: 층 곡선과 다섯 구간, 게임 고르기, 도전 과제, 새 판과 서버 판정, 큰 판, 은하의 밤 그림, 아이콘과 테두리.',
    sections: [
      {
        id: 'idea',
        title: '사이트 전체를 오르는 탑',
        blocks: [
          { type: 'p', text: '사이트에 게임이 늘수록, 사람들은 늘 하던 게임 몇 개만 하게 돼요. 기록과 랭킹도 게임마다 따로라서, "이 사이트의 게임을 두루 잘한다"를 보여 줄 방법이 없었어요.' },
          { type: 'p', text: '퍼즐의 탑은 그걸 **한 줄의 사다리**로 만든 거예요. 논리 퍼즐, 단어 게임, AI와 두는 보드게임이 층마다 번갈아 나오고, 위로 갈수록 판이 커지고 AI가 강해져요. 한 게임만 잘해서는 높이 못 올라가요. 대신 몇 층에 섰는지 하나로 실력을 보여 줄 수 있어요.' },
          { type: 'p', text: '규칙은 짧게 정했어요. **한 층 = 한 판.** 제한 시간은 층 전체에 걸리고, 깨면 다음 층이 열려요. 실패해도 최고 층은 그대로라 잃는 건 없어요. 층 기록과 랭킹은 계정에 저장되니 로그인해야 오를 수 있어요.' },
          links('ko'),
        ],
      },
      {
        id: 'floors',
        title: '층의 곡선과 다섯 구간',
        lead: '층마다 무엇이 어려워지는지를 정하고, 그걸 다섯 구간으로 나눴어요.',
        blocks: [
          { type: 'p', text: '층이 오를 때 어려워지는 방법은 네 가지예요. **판 크기**(5×5 슬리더링크에서 시작해 점점 커져요), **AI 난이도**(쉬움 → 보통 → 어려움 → 매우 어려움), **제한 시간**, 그리고 **도전 과제**예요. 한 번에 하나씩만 올리려고 했어요. 같은 게임이 다시 나오면 판이 커지거나, AI가 강해지거나, 시간이 줄거나, 과제가 붙어요.' },
          map('ko'),
          { type: 'table', head: ['구간', '층', '층 수', '이 구간의 특징'], rows: bandRows('ko') },
          { type: 'p', text: `구간마다 색이 있어서, 층 번호와 탑 지도도 이 다섯 색으로 칠해져요. 10층마다는 **보스 층**이에요. 그 구간을 마무리하는 판이라 그림이 크고, 깼을 때 축하 화면이 따로 있어요. 과제가 붙은 층은 모두 ${CHALLENGED}개예요.` },
        ],
      },
      {
        id: 'games',
        title: '어떤 게임을 몇 번 넣었나',
        blocks: [
          { type: 'p', text: '게임 고르기는 **사람들이 많이 하는 게임**을 기준으로 했어요. 슬리더링크, 히든 워드, 노노그램, 컬러 링크, 벽바둑 II처럼 많이 하는 게임이 가장 자주 나오고, 그만큼 탑 곳곳에서 다시 만나요. 익숙한 게임으로 오르다가 가끔 낯선 게임을 만나는 쪽이 오르는 재미가 있다고 봤어요.' },
          { type: 'p', text: `드물게 하는 게임은 많아야 한 번만 넣었어요. ${ONCE.map((g) => towerGameName(g, 'ko')).join(', ')}는 탑 전체에서 한 층씩만 나와요. 그 층에서 처음 해 보는 사람도 있을 테니, 그 게임 페이지에서 연습하고 올 수 있게 했어요.` },
          { type: 'p', text: '빠진 게임도 있어요. 혼자 한 판으로 끝나는 층이 되기 어려운 게임들이에요.' },
          { type: 'list', items: [
            '**미스터리 사인**: 규칙을 찾아내는 게임이고, 순위전은 방에서 여럿이 해요.',
            '**히든 워드: 라이어**: 여럿이 해야만 하는 게임이에요.',
            '**퍼즐 크라임**: 이야기를 따라가는 에피소드라 같은 층을 다시 도전할 수 없어요.',
            '**슬리더링크 대항전**: 시즌 내내 쓰는 지도예요. 슬리더링크 자체는 탑에 가장 많이 나와요.',
            '**블록쌓기**와 **마방진**: 3차원으로 쌓는 속도가 층의 흐름과 맞지 않거나, 정답이 여러 개라 판정이 어려워요.',
            '그 밖에 드물게 하는 게임 일부도 이번 탑에는 넣지 않았어요.',
          ] },
        ],
      },
      {
        id: 'challenges',
        title: '다섯 가지 도전 과제',
        lead: '같은 게임이라도 과제가 붙으면 다른 층이 돼요.',
        blocks: [
          { type: 'cards', columns: 2, items: [
            { title: '시간 제한', body: '제한 시간 자체가 과제예요. 평소보다 짧은 시간이 크게 표시돼요. 생각하는 힘보다 손에 익은 패턴이 중요해져요.' },
            { title: '실수 없이', body: '틀린 수를 한 번이라도 두면 그 자리에서 층이 끝나요. 첫 실수에서 바로 멈추고, 서버가 수를 다시 돌려 확인해요.' },
            { title: '1등으로', body: 'Hit,Stay와 무거운 13에서 테이블의 1등으로 끝내야 해요. 순위만 따지는 판이라 뒤처지면 모험하는 편이 나아요.' },
            { title: '점수 차 이상 승리', body: '이기는 것으로 부족하고, 정해진 점수 차 이상으로 이겨야 해요.' },
            { title: 'AI 선공', body: 'AI가 먼저 둬요. 먼저 두는 쪽이 유리한 게임에서 그 이점을 AI에게 주는 핸디캡이에요.' },
          ] },
          { type: 'p', text: '과제가 붙은 층은 판을 깨고 과제도 지켜야 넘어가요. 과제마다 좋은 전략이 다르다는 게 이 장치의 재미예요. 실수 없이 층에서는 느려도 확실한 수만, 시간 제한 층에서는 빠르게 두어야 해요.' },
        ],
      },
      {
        id: 'fair',
        title: '도전마다 새 판, 판정은 서버가',
        lead: '랭킹이 걸린 탑이라, 같은 조건에서 실력만으로 오르게 하는 게 가장 중요했어요.',
        blocks: [
          { type: 'list', items: [
            '**도전마다 새 판이에요.** 실패하고 다시 하면 다른 판이 나와요. 논리 퍼즐은 서버가 그 사람이 **아직 받아 보지 않은 판**을 골라 줘서, 같은 판을 외워 넘을 수 없어요. 안개 슬리더와 히든 워드도 도전마다 서버에서 새 판을 시작해요.',
            '**힌트, 정답 보기, 이어하기는 없어요.** 층을 나가면 그 층은 실패예요. 다른 층을 시작해도 열려 있던 도전은 끝나요.',
            '**시계는 서버가 재요.** 제한 시간은 서버가 판을 내준 순간부터 흘러요.',
            '**최고 층은 깰 때만 올라가요.** 실패한 도전은 최고 층을 건드리지 않아요.',
          ] },
          { type: 'p', text: '판정은 게임의 종류마다 달라요. **논리 퍼즐**은 서버가 판마다 정답을 따로 가지고 있고, 화면이 보낸 수를 서버가 처음부터 다시 돌려 봐서 정말 풀렸는지 확인해요. **안개 슬리더**와 **히든 워드**는 원래 서버에서 돌아가는 게임이라, 서버가 자기가 진행한 판을 직접 읽어요. **AI 게임**은 브라우저에서 두지만, 서버가 자기 시계와 저장된 게임 결과를 함께 확인해요. 확인의 자세한 기준은 공개하지 않아요.' },
          { type: 'callout', tone: 'note', title: '판은 미리 만들어 둬요', text: '논리 퍼즐의 판은 미리 만들어 서버의 풀에 넣어 둬요. 판은 각 게임의 생성기로 만드는데, 생성기는 정답이 하나뿐인 판만 내놓아요. 풀에 넣기 전에는 그 정답이 정말 판을 푸는지 한 번 더 확인해요.' },
        ],
      },
      {
        id: 'big-boards',
        title: '꼭대기를 위한 큰 판',
        blocks: [
          { type: 'p', text: '지옥 구간은 사이트에서 가장 어려운 판이어야 했어요. AI 게임은 매우 어려움 AI가 있으니 그걸 쓰면 되지만, 퍼즐은 평소 모드에서 가장 큰 판만으로는 꼭대기다운 느낌이 부족했어요. 그래서 꼭대기 층을 위해 몇몇 퍼즐은 평소보다 큰 판을 새로 만들었어요.' },
          { type: 'p', text: '판을 키우는 건 숫자 하나 바꾸는 일이 아니에요. 생성기는 크기가 커질수록 **정답이 꼭 하나뿐인 판**을 만들기 어려워지고, 판 하나를 만드는 시간도 늘어요. 새 크기마다 생성기가 만든 판의 정답이 하나뿐인지, 그리고 풀을 채울 만큼 빨리 만드는지 확인했어요.' },
          { type: 'p', text: `지금 탑에서 가장 큰 판은 이래요: ${biggest('ko').join(', ')}.` },
        ],
      },
      {
        id: 'art',
        title: '은하의 밤',
        blocks: [
          { type: 'p', text: '테마는 **은하의 밤**이에요. 짙은 남색 하늘에 보랏빛 성운과 은하수가 흐르고, 초승달이 떠 있고, 별이 반짝이다 가끔 별똥별이 지나가요. 탑은 사람이 들어가 오르는 **둥근 돌탑**이에요. 달빛을 받은 흰 돌 원통에 층마다 아치 창이 둘러 있고, 층 사이에는 금빛 테를 두른 처마가 있어요. 아치는 원통을 따라 돌아가며 좁아져서 둥근 몸통이 보이고, 창마다 안쪽에서 따뜻한 불이 켜져요. 아래에는 문과 둥근 받침이 있고, 위로는 좁은 종루와 작은 돔, 금빛 첨탑과 별이 올라가요. 구름 바다 위에 서 있고, 바둑알 둘이 문으로 걸어 들어가고, 한 명은 가운데 창들을 지나 위로 올라가요. 탑의 지금 화면도 이 탑의 층을 그대로 쌓은 모양이라, 내 층이 가장 넓고 밝게 빛나요.' },
          { type: 'p', text: '그림은 게임 타이틀 화면과 같은 방식으로 만들었어요. **이미지 파일 없이** 서버에서 그린 SVG이고, 각 부분이 정해진 순서대로 한 번씩 움직여요. 반짝임과 별똥별은 SVG 안의 스타일로 돌고, 기기에서 **동작 줄이기**를 켜면 멈춰요. 페이지 뒤의 밤하늘도 CSS 그라데이션으로만 그린 별이라 내려받을 그림이 없어요.' },
          { type: 'p', text: '층을 깨면 별이 터지고 별빛 기둥이 솟으며 별똥별이 하늘을 가로질러요. 5층마다는 새 테두리를, 10층마다는 새 아이콘을 보여 주고, 다음 층이 카드처럼 뒤집혀 나와요. 이 연출도 동작 줄이기를 켜면 움직이지 않아요.' },
        ],
      },
      {
        id: 'rewards',
        title: '아이콘과 테두리',
        blocks: [
          { type: 'p', text: `**10층마다 탑 아이콘**을 받아요(모두 ${ICON_FLOORS.length}개). PUZZLTHINK의 다른 아이콘처럼 메달이 아니라 바둑알이에요. 돌마다 작은 탑 그림자가 서 있고, 돌 안의 밤하늘이 층을 따라 자라요. 별 몇 개 → 북두칠성 → 초승달 → 반달 → 보름달 → 고리 행성 → 성운 → 별똥별 → 나선 은하, 그리고 ${ICON_FLOORS[ICON_FLOORS.length - 1]}층은 금빛 중심의 은하가 천천히 빛을 돌려요.` },
          { type: 'p', text: `**5층마다 프로필 테두리**가 한 단계씩 올라가요(모두 ${BORDER_FLOORS.length}단계). 네 단계씩 다섯 가지 모양이에요. 별빛 → 궤도 → 달무리 → 금빛 별자리 → 빛나는 은하, 그리고 ${BORDER_FLOORS[BORDER_FLOORS.length - 1]}층의 마지막 테두리에는 보름달 문장이 얹혀요. 테두리는 프로필이 보이는 모든 곳에 그려지고, 아주 작게 그릴 때는 장식 없이 색 고리만 남겨요.` },
        ],
      },
      {
        id: 'ranking',
        title: '랭킹과 탑의 지금',
        blocks: [
          { type: 'p', text: '랭킹은 **가장 높은 층** 순이고, 같은 층이면 **먼저 오른 사람**이 앞이에요. 층은 깰 때만 오르니, 같은 층에서는 먼저 도착한 기록이 그대로 남아요.' },
          { type: 'p', text: '탑 화면의 **탑의 지금**은 내 층을 가운데 두고 탑의 층을 쌓아 보여 줘요. 내 층이 가장 크고 밝고, 멀어질수록 층이 작고 어두워져요. 스크롤하면 탑 전체를 오르내릴 수 있고, 층을 누르면 그 층에 선 사람이 모두 나와요. 층마다 거기 선 사람들이 보여서, 바로 위층에 누가 있는지, 내 아래에서 누가 쫓아오는지 알 수 있어요. 숫자 하나뿐인 랭킹보다 탑을 같이 오르는 느낌이 나게 하고 싶었어요.' },
          { type: 'p', text: '층마다 어떤 게임이 나오고 구간마다 무엇을 준비하면 좋은지는 층별 구성 칼럼에 따로 정리했어요.' },
          links('ko'),
        ],
      },
    ],
    sources: [
      'src/lib/puzzleTower/floors.ts — 100층의 층 표, 구간(bandOf), 도전 과제, 보상 층, 빠진 게임(EXCLUDED)',
      'src/lib/puzzleTower/floorText.ts — 난이도와 과제의 이름, 구간 색',
      'supabase/migrations/20271227100500_puzzle_tower.sql — 층 시작, 새 판 고르기, 판정, 랭킹, 탑의 지금',
      'supabase/migrations/20271227100600_puzzle_tower_rewards.sql — 아이콘과 테두리',
      'scripts/puzzle-tower/pool.ts — 논리 퍼즐 판 풀 만들기',
      'src/components/puzzleTower/towerSvg.ts, TowerSky.tsx, TowerResultView.tsx — 둥근 돌탑과 은하의 밤 그림, 클리어 연출',
      'src/components/puzzleTower/TowerClimb.tsx — 탑의 지금: 내 층을 가운데로 스크롤하는 탑',
      'src/components/puzzleTower/TowerIcons.tsx, TowerBorder.tsx — 탑 아이콘과 프로필 테두리',
    ],
  },
  en: {
    meta: {
      title: 'Making the Puzzle Tower — 100 floors from 30 games, the floor curve and fair judging | Devlog',
      description: 'How the Puzzle Tower, a PUZZLTHINK original that climbs the site one game per floor, was made: the floor curve in five bands, why popular games appear most, five challenges, a fresh board every try and server judging, bigger boards for the top, the galaxy-night art, icons, borders and the ranking.',
      keywords: ['Puzzle Tower', 'making Puzzle Tower', '100 floor puzzle', 'difficulty curve', 'puzzle generator', 'devlog', 'PUZZLTHINK original'],
    },
    title: 'Making the Puzzle Tower',
    lead: `${GAMES.length} games, ${FLOORS.length} floors. One game a floor, a tower that climbs the whole site.`,
    intro: [
      `The Puzzle Tower is a ${FLOORS.length}-floor tower built from ${GAMES.length} PUZZLTHINK games. Each floor is one game at a set size or AI level; solve or win it inside the time limit and the next floor opens. No hints, no answer reveal, no resume.`,
      'These notes cover how the floors were laid out, which games went in and how often, how a fresh board every try is still judged fairly, and the galaxy-night art and rewards.',
    ],
    summary: 'A 100-floor climb through the whole site: the floor curve and five bands, picking the games, the challenges, fresh boards and server judging, bigger boards, the galaxy art, icons and borders.',
    sections: [
      {
        id: 'idea',
        title: 'A tower that climbs the whole site',
        blocks: [
          { type: 'p', text: 'As a site gains games, people end up playing the same few. Records and rankings are per game too, so there was no way to show "good at the games here, all round".' },
          { type: 'p', text: 'The Puzzle Tower turns that into **one ladder**. Logic puzzles, word games and board games against the AI take turns floor by floor, and higher up the boards grow and the AIs get stronger. Being good at one game will not take you far, but the floor you stand on says how good you are in a single number.' },
          { type: 'p', text: 'The rules are short. **One floor = one game.** The time limit covers the whole floor, and a clear opens the next. A loss keeps your best floor, so failing costs nothing. Floors and ranking are saved to your account, so climbing needs a sign-in.' },
          links('en'),
        ],
      },
      {
        id: 'floors',
        title: 'The floor curve and five bands',
        lead: 'First decide what gets harder from floor to floor, then cut it into five bands.',
        blocks: [
          { type: 'p', text: 'A floor can get harder in four ways: **board size** (starting from a 5×5 slitherlink and growing), **AI level** (easy → normal → hard → very hard), **time limit** and **challenge**. The aim was to raise one at a time. When a game comes back, its board is bigger, its AI stronger, its clock shorter, or a challenge is added.' },
          map('en'),
          { type: 'table', head: ['Band', 'Floors', 'Count', 'What it brings'], rows: bandRows('en') },
          { type: 'p', text: `Each band has its own colour, used for the floor numbers and the tower map. Every tenth floor is a **boss floor**: it closes its band, has bigger art and its own celebration. ${CHALLENGED} floors carry a challenge.` },
        ],
      },
      {
        id: 'games',
        title: 'Which games, and how often',
        blocks: [
          { type: 'p', text: 'The games were picked by **what people play most**. The most played, such as Slitherlink, Hidden Word, Nonogram, Color Link Duel and Wall Go II, appear most often and come back again and again up the tower. Climbing on familiar games and now and then meeting a new one felt like the right rhythm.' },
          { type: 'p', text: `Rarely played games went in once at most. ${andList(ONCE.map((g) => towerGameName(g, 'en')))} appear on one floor each. Some climbers will meet them for the first time there, so each one can be practised on its own page first.` },
          { type: 'p', text: 'Some games were left out: ones that do not make a single solo floor.' },
          { type: 'list', items: [
            '**Mystery Sign**: a game about discovering the rules, whose ranked play happens in rooms.',
            '**Hidden Word: Liar**: multiplayer only.',
            '**Puzzle Crime**: story episodes, which cannot be retried as a floor.',
            '**Slitherlink Region War**: a map that lasts a season. Slitherlink itself is the most frequent game in the tower.',
            '**Block Stack** and **Magic Square**: a 3D build that does not fit the pace of a floor, or several valid answers that make judging hard.',
            'A few other rarely played games are not in this tower either.',
          ] },
        ],
      },
      {
        id: 'challenges',
        title: 'Five challenges',
        lead: 'The same game becomes a different floor once a challenge is added.',
        blocks: [
          { type: 'cards', columns: 2, items: [
            { title: 'Tight clock', body: 'The time limit itself is the challenge, shown big and shorter than usual. Patterns your hands know matter more than thinking time.' },
            { title: 'No mistakes', body: 'One wrong move ends the floor on the spot. The floor stops at the first mistake, and the server replays the moves to confirm.' },
            { title: 'Finish first', body: 'In Hit,Stay and Heavy 13 you must finish first at the table. Only rank counts, so when you are behind the gamble is the better play.' },
            { title: 'Win by a margin', body: 'Winning is not enough: you must win by a set number of points or more.' },
            { title: 'AI moves first', body: 'The AI starts. In games where moving first is an edge, this hands that edge to the AI as a handicap.' },
          ] },
          { type: 'p', text: 'A floor with a challenge is cleared only when you beat the board and meet the challenge. The fun is that each challenge wants a different strategy: on a no-mistake floor only sure moves, however slow; on a time floor, speed.' },
        ],
      },
      {
        id: 'fair',
        title: 'A fresh board every try, judged by the server',
        lead: 'With a ranking at stake, the most important thing was that everyone climbs on equal terms, on skill alone.',
        blocks: [
          { type: 'list', items: [
            '**Every try is a fresh board.** Fail and try again, and you get a different one. On logic floors the server picks a board **you have not had yet**, so a floor cannot be memorised. Fog Slither and Hidden Word floors start a new game on the server every time too.',
            '**No hints, no answer reveal, no resume.** Leaving a floor loses it, and starting another floor ends any attempt still open.',
            '**The server keeps the clock.** The limit runs from the moment the server hands out the floor.',
            '**Your best floor only moves on a clear.** A failed try never touches it.',
          ] },
          { type: 'p', text: 'Judging depends on the kind of game. For **logic puzzles** the server keeps every board\'s answer, and it replays the moves the page sends from the start to check the board really was solved. **Fog Slither** and **Hidden Word** already run on the server, so it reads the game it ran itself. **AI games** are played in the browser, and the server checks its own clock together with the saved game result. The exact checks are not published.' },
          { type: 'callout', tone: 'note', title: 'Boards are made in advance', text: 'Logic boards are made ahead of time into a pool on the server. Each comes from its game\'s own generator, which only puts out boards with exactly one answer, and before a board goes in, its answer is checked once more to really solve it.' },
        ],
      },
      {
        id: 'big-boards',
        title: 'Bigger boards for the top',
        blocks: [
          { type: 'p', text: 'The Hell band had to be the hardest boards on the site. AI games have a very hard AI to use, but for puzzles the biggest board of the usual modes did not feel like a summit. So for the top floors some puzzles got new, bigger boards than the usual modes offer.' },
          { type: 'p', text: 'Growing a board is not a matter of changing one number. The bigger the board, the harder it is for a generator to make one with **exactly one answer**, and the longer each board takes. At every new size we checked that the generator\'s boards have a single answer and that it makes them fast enough to fill the pool.' },
          { type: 'p', text: `The biggest boards in the tower now: ${biggest('en').join(', ')}.` },
        ],
      },
      {
        id: 'art',
        title: 'A galaxy night',
        blocks: [
          { type: 'p', text: 'The theme is **a galaxy night**: a deep navy sky with a violet nebula and the Milky Way, a crescent moon, stars that twinkle and now and then a shooting star. The tower is **a round stone tower people climb into**: a moonlit pale stone cylinder with a ring of arched windows on every storey and gold-trimmed ledges between them. The arches narrow as they turn round the curve, so the body reads as round, and every window is lit warm from inside. A doorway and a round plinth sit at the foot; a narrower belfry, a small dome, a gold spire and the star rise at the top. It stands on a sea of cloud, two go stones walk in at the door and one climbs past the centre windows. The tower view on the page is built from the same storeys, with your own floor the widest and brightest.' },
          { type: 'p', text: 'The art is made the same way as the game title screens: **no image files**, an SVG drawn on the server whose parts each move once, in order. The twinkle and the shooting star run on the SVG\'s own styles and stop when **reduce motion** is on. The night sky behind the pages is CSS gradients only, so there is no picture to download.' },
          { type: 'p', text: 'A clear bursts into stars and rises in a beam of starlight while shooting stars cross the sky. Every 5th floor shows the new border, every 10th the new icon, and the next floor turns over like a card. With reduce motion on, none of it moves.' },
        ],
      },
      {
        id: 'rewards',
        title: 'Icons and borders',
        blocks: [
          { type: 'p', text: `**A tower icon every 10 floors** (${ICON_FLOORS.length} in all). Like every PUZZLTHINK icon, they are go stones, not medals. Each has a small tower silhouette standing in it, and the night sky inside grows with the floors: a few stars → the Big Dipper → a crescent → a half moon → a full moon → a ringed planet → a nebula → a shooting star → a spiral galaxy, and at floor ${ICON_FLOORS[ICON_FLOORS.length - 1]} a galaxy core with a gold heart and slowly turning light.` },
          { type: 'p', text: `**A profile border every 5 floors** (${BORDER_FLOORS.length} steps), in five looks of four steps each: starlight → orbit → moon halo → gold constellation → radiant galaxy, and the last border at floor ${BORDER_FLOORS[BORDER_FLOORS.length - 1]} is crowned with a full moon. The border is drawn wherever your profile icon appears; at very small sizes only a plain coloured ring is kept.` },
        ],
      },
      {
        id: 'ranking',
        title: 'The ranking and the tower now',
        blocks: [
          { type: 'p', text: 'The ranking goes by **highest floor**, and on the same floor **whoever got there first** is ahead. Floors only move on a clear, so the earlier arrival on a floor stays on record.' },
          { type: 'p', text: '**The tower now** on the tower page stacks the storeys of the tower round your floor, with the people standing on each. Your floor is the biggest and brightest, and storeys shrink and dim the farther they are; scroll to travel the whole tower, and tap a floor to see everyone on it. You can see who is just above you and who is coming up behind. We wanted it to feel like climbing together, not just a number in a list.' },
          { type: 'p', text: 'Which game is on which floor, and what to prepare in each band, is in a separate floor-by-floor column.' },
          links('en'),
        ],
      },
    ],
    sources: [
      'src/lib/puzzleTower/floors.ts — the 100-floor table, the bands (bandOf), challenges, reward floors and left-out games (EXCLUDED)',
      'src/lib/puzzleTower/floorText.ts — level and challenge names, band colours',
      'supabase/migrations/20271227100500_puzzle_tower.sql — starting a floor, picking a fresh board, judging, ranking, the tower view',
      'supabase/migrations/20271227100600_puzzle_tower_rewards.sql — icons and borders',
      'scripts/puzzle-tower/pool.ts — building the logic board pool',
      'src/components/puzzleTower/towerSvg.ts, TowerSky.tsx, TowerResultView.tsx — the round stone tower, the galaxy night and clear animations',
      'src/components/puzzleTower/TowerClimb.tsx — the tower view, scrolling round my floor',
      'src/components/puzzleTower/TowerIcons.tsx, TowerBorder.tsx — tower icons and profile borders',
    ],
  },
};

export default article;
