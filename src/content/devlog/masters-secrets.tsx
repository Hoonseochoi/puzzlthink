// 「고수들의 비법」 hub: every 고수 칼럼 compared, the principles they share and an index by game. Every number is the
// same aggregate its column uses (2026-12-20); see each column's sources.
import type { DevlogArticle } from './types';
import { Link } from '@/i18n/routing';
import ColumnStone from '@/components/devlog/ColumnStone';
import { ListViews } from '@/components/article/ArticleViews';
import HypeLines from '@/components/article/HypeLines';
import { PairedBars } from '@/components/devlog/figures';
import { PLAYER_COLUMNS, PLAYER_COUNT, MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { type Loc, baseSources } from './masters-kit';

/** One line per column: the KEY to remember. */
const KEY: Record<string, { ko: string; en: string; rank: { ko: string; en: string } }> = {
  'caramel-tower-100': { ko: "99층 안개에서 89번. 4초 뒤에 시작한 100층은 한 번에, 가장 빠른 10분 5초.", en: "Eighty-nine tries in the fog of floor 99, then floor 100 on the first: 10:05, the fastest yet.", rank: { ko: '헌정 · 퍼즐의 탑 100층 일곱 번째 정복', en: 'Tribute · seventh to clear floor 100' } },
  'candinable-tower-100': { ko: "가장 적은 417번으로 여섯 번째 100층. 첫날 한자리에서 61층, 마지막 층은 11분 58초.", en: "The sixth floor 100, in the fewest attempts: 417. Sixty-one floors in the first sitting, and floor 100 in 11:58.", rank: { ko: '헌정 · 퍼즐의 탑 100층 여섯 번째 정복', en: 'Tribute · sixth to clear floor 100' } },
  'hkr-clone-tower-100': { ko: "535번 도전, 열사흘 개근. 92층 켄켄은 58번 만에 가장 빠른 11분 34초.", en: "535 attempts, thirteen days without one off: 58 at the floor 92 KenKen, then the fastest solve of it.", rank: { ko: '헌정 · 퍼즐의 탑 100층 다섯 번째 정복', en: 'Tribute · fifth to clear floor 100' } },
  'daramjwi17-tower-100': { ko: "700번 도전, 열하루 개근. 94층에서 111번, 100층은 단 한 번에 14분 10초.", en: "700 attempts, eleven days without one off: 111 at floor 94, and floor 100 on the first try.", rank: { ko: '헌정 · 퍼즐의 탑 100층 네 번째 정복', en: 'Tribute · fourth to clear floor 100' } },
  's0-0n-tower-100': { ko: "450번의 도전으로 세 번째 100층. 마지막 층은 단 한 번에.", en: "The third floor 100, in 450 attempts. The last floor on the first try.", rank: { ko: '헌정 · 퍼즐의 탑 100층 세 번째 정복', en: 'Tribute · third to clear floor 100' } },
  'muna-tower-100': { ko: "613번 도전, 7일 18시간 23분. 막힌 층에서 돌아서지 않은 두 번째 100층.", en: "613 attempts in 7 days 18 hours: the second climb to floor 100, and no wall walked away from.", rank: { ko: '헌정 · 퍼즐의 탑 100층 두 번째 정복', en: 'Tribute · second to clear floor 100' } },
  'killer-tower-100': { ko: "454번 도전, 3일 8시간 46분. 퍼즐의 탑 꼭대기에 처음 선 기록.", en: "454 attempts in 3 days 8 hours: the first climb to the top of Puzzle Tower.", rank: { ko: '헌정 · 퍼즐의 탑 100층 첫 정복', en: 'Tribute · first to clear floor 100' } },
  'ranker-dd': { ko: "확실한 곳이 보이면 바로, 5초 넘게 고민되면 다른 곳.", en: "Certain? Play it now. Over 5 seconds? Look elsewhere.", rank: { ko: '지역대전 안개 판 최다 클리어 · 8×8 최고 속도', en: 'Most region fog clears · fastest on 8×8' } },
  'ranker-guat': { ko: "0 둘레 → 0에 닿은 모양 → 막다른 점 순서로 지워요.", en: "Around the 0s, then shapes touching them, then dead ends.", rank: { ko: '슬리더링크 6위 · 안개 슬리더 3위', en: '#6 Slitherlink · #3 Fog Slither' } },
  'ranker-simsimhan-panda95': { ko: "짝지은 3은 보자마자, 선 끝은 갈 수 없는 쪽부터 지워요.", en: "Paired 3s on sight; at a line end, rule out where it can't go.", rank: { ko: '슬리더링크 4위', en: '#4 Slitherlink' } },
  'ranker-goguma': { ko: "쉬운 규칙은 보자마자, 생각은 세기에.", en: "Simple rules on sight; save the thinking for counts.", rank: { ko: '스타배틀 1위', en: '#1 Star Battle' } },
  'ranker-geobuktokki': { ko: "여유 0 → 큰 겹침 → 끝에서 밀기, 한 줄씩.", en: "Zero room, big overlaps, edge pushes, one line at a time.", rank: { ko: '노노그램 2위', en: '#2 Nonogram' } },
  'ranker-hamster29': { ko: "칠해 놓고 지우기, 두 줄을 함께 보기, 막지 말고 덮기.", en: "Paint then carve, read two lines together, cover instead of blocking.", rank: { ko: '누리카베 1위 · 러시아장기 2위', en: '#1 Nurikabe · #2 Russian Janggi' } },
  'ranker-xogh': { ko: "쉬운 모양은 보자마자, 막히면 \"반대로 두면 어디가 깨지나\".", en: "Easy shapes on sight; when stuck, ask what breaks the other way.", rank: { ko: '비나이로 1위 · 마슈 1위', en: '#1 Binairo · #1 Masyu' } },
  'ranker-jorilli': { ko: "길이 하나뿐인 칸부터: 빈 구석, 방금 그은 선 옆.", en: "Draw where there is one way first: empty corners, cells by a fresh line.", rank: { ko: '컬러링크 1위', en: '#1 Color Link' } },
  'ranker-killer': { ko: "두기 전에, 상대가 갈 수 있는 곳부터 세요.", en: "Before you move, count where the opponent can go.", rank: { ko: '퍼즐의 탑 1위 · 매우 어려움 AI 6종 승리', en: '#1 Puzzle Tower · beat 6 hardest AIs' } },
  'ranker-baksudal': { ko: "AI 말이 빈 땅으로 가는 문을 세고, 마지막 하나는 벽으로 닫아요.", en: "Count an AI piece's doors into open land, and wall the last one.", rank: { ko: '벽바둑 II 3위', en: '#3 Wall Go II' } },
};

function Cards({ loc }: { loc: Loc }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {PLAYER_COLUMNS.map((c) => (
        <li key={c.slug}>
          <Link href={`/devlog/${c.slug}`} className="flex h-full gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition hover:border-(--accent)/60">
            <ColumnStone slug={c.slug} nickname={c.nickname} size={44} />
            <span className="min-w-0">
              <span className="block text-[11px] font-black tracking-[0.08em] text-(--accent)">{KEY[c.slug].rank[loc]}</span>
              <span className="mt-0.5 block break-keep text-[15px] font-black text-white/90">{c[loc].title}</span>
              <ListViews section="devlog" slug={c.slug} locale={loc} className="mt-1" />
              <span className="mt-1 block break-keep text-[13px] leading-6 text-white/55">{KEY[c.slug][loc]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Per-column numbers used in the comparisons (each column's own aggregates).
const FIRST = [
  { nick: '구앗', game: { ko: '슬리더링크', en: 'Slitherlink' }, me: 1.8, all: 2.5 },
  { nick: '심심한 판다95', game: { ko: '슬리더링크', en: 'Slitherlink' }, me: 1.3, all: 2.5 },
  { nick: '고구마말랭이', game: { ko: '스타배틀', en: 'Star Battle' }, me: 1.8, all: 2.4 },
  { nick: '불쌍한 햄스터29', game: { ko: '스타배틀', en: 'Star Battle' }, me: 1.8, all: 2.4 },
  { nick: 'Xogh', game: { ko: '비나이로', en: 'Binairo' }, me: 1.1, all: 1.4 },
  { nick: '조릴리', game: { ko: '컬러링크', en: 'Color Link' }, me: 1.1, all: 1.7 },
  { nick: '거북토끼', game: { ko: '노노그램', en: 'Nonogram' }, me: 2.5, all: 2.7 },
  { nick: 'DD', game: { ko: '안개 슬리더', en: 'Fog Slither' }, me: 2.0, all: 2.8 },
];
const PAUSES = [
  { nick: '심심한 판다95', me: 1.9, all: 16.3 },
  { nick: '구앗', me: 5, all: 16.3 },
  { nick: '거북토끼', me: 7, all: 13.5 },
  { nick: '고구마말랭이', me: 1, all: 2 },
  { nick: 'Xogh', me: 0, all: 1 },
  { nick: 'DD', me: 0.5, all: 4 },
];

const INDEX: { game: { ko: string; en: string }; href: string; slugs: string[] }[] = [
  { game: { ko: '슬리더링크', en: 'Slitherlink' }, href: '/slitherlink', slugs: ['ranker-simsimhan-panda95', 'ranker-guat'] },
  { game: { ko: '안개 슬리더', en: 'Fog Slither' }, href: '/fog-slither', slugs: ['ranker-dd', 'ranker-guat'] },
  { game: { ko: '스타배틀', en: 'Star Battle' }, href: '/star-battle', slugs: ['ranker-goguma', 'ranker-hamster29'] },
  { game: { ko: '노노그램', en: 'Nonogram' }, href: '/nonogram', slugs: ['ranker-geobuktokki'] },
  { game: { ko: '컬러링크', en: 'Color Link' }, href: '/color-link', slugs: ['ranker-jorilli'] },
  { game: { ko: '비나이로 · 마슈 · 라이트업', en: 'Binairo · Masyu · Light Up' }, href: '/binairo', slugs: ['ranker-xogh'] },
  { game: { ko: '누리카베 · 러시아장기', en: 'Nurikabe · Russian Janggi' }, href: '/nurikabe', slugs: ['ranker-hamster29'] },
  { game: { ko: '벽바둑 II', en: 'Wall Go II' }, href: '/wallgo-2', slugs: ['ranker-baksudal', 'ranker-killer'] },
  { game: { ko: '벽바둑 · 십이장기 · 블라인드 오목', en: 'Wall Go · 12 Janggi · Blind Gomoku' }, href: '/wallgo', slugs: ['ranker-killer'] },
  { game: { ko: '퍼즐의 탑', en: 'Puzzle Tower' }, href: '/puzzle-tower', slugs: ['killer-tower-100', 'muna-tower-100', 's0-0n-tower-100', 'daramjwi17-tower-100', 'hkr-clone-tower-100', 'candinable-tower-100', 'caramel-tower-100', 'ranker-killer'] },
];

function Index({ loc }: { loc: Loc }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10">
      {INDEX.map((row) => (
        <div key={row.game.en} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-white/10 px-4 py-3 last:border-b-0">
          <Link href={row.href} className="w-full text-[13px] font-black text-white/80 hover:text-(--accent) sm:w-44">{row.game[loc]}</Link>
          {row.slugs.map((s) => {
            const c = PLAYER_COLUMNS.find((x) => x.slug === s)!;
            return <Link key={s} href={`/devlog/${s}`} className="inline-flex items-center gap-1.5 text-[13px] font-bold text-(--accent) hover:underline"><ColumnStone slug={s} nickname={c.nickname} size={20} />{c[loc].title} →</Link>;
          })}
        </div>
      ))}
    </div>
  );
}

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? `고수들의 비법 — 랭커 ${PLAYER_COUNT}명의 공략을 한눈에 | PUZZLTHINK` : `Masters' secrets: ${PLAYER_COUNT} top players' playbooks at a glance | PUZZLTHINK`,
      description: ko
        ? `슬리더링크·안개 슬리더·스타배틀·노노그램·컬러링크·비나이로·누리카베·벽바둑·십이장기·블라인드 오목·퍼즐의 탑 순위표 상위 ${PLAYER_COUNT}명의 플레이 기록으로 본 공략. ${PLAYER_COUNT}명이 공통으로 지키는 원칙 다섯 가지와 게임별 목록.`
        : `Playbooks from the play records of ${PLAYER_COUNT} top-ranked players in Slitherlink, Fog Slither, Star Battle, Nonogram, Color Link, Binairo, Nurikabe, Wall Go, 12 Janggi, Blind Gomoku and Puzzle Tower: five principles they share, and an index by game.`,
      keywords: ko ? ['퍼즐 잘하는 법', '퍼즐 공략', '랭커 공략', '슬리더링크 공략', '스타배틀 공략', '노노그램 공략', '고수들의 비법'] : ['puzzle strategy', 'how to solve logic puzzles fast', 'top player tips', 'PUZZLTHINK'],
    },
    title: ko ? '고수들의 비법' : "Masters' secrets",
    lead: ko ? `순위표 맨 위 ${PLAYER_COUNT}명은 무엇이 달랐을까요. 기록이 말하는 다섯 가지.` : `What sets the top ${PLAYER_COUNT} apart? Five things the records say.`,
    intro: ko ? [
      `순위표 상위권 플레이어 ${PLAYER_COUNT}명의 실제 플레이 기록(수 순서, 시간, 대국 복기)을 따라가 공략을 하나씩 정리했어요. 각 글에는 3~4개의 KEY, 따라 해 보기, 판의 단계별 운영이 있어요.`,
      `${PLAYER_COUNT}명을 나란히 놓고 보니 게임이 달라도 겹치는 습관이 있었어요. 그리고 생각보다 **새로운 비기는 적었어요.** 고수들은 모두가 아는 기본을, 더 빨리 시작해서, 멈추지 않고, 틀리지 않게 해요.`,
    ] : [
      `We followed the real play records (move order, timing, match replays) of ${PLAYER_COUNT} top-ranked players and wrote a playbook for each. Every column has 3–4 KEYs, drills, and play by phase.`,
      `Side by side, the ${PLAYER_COUNT} share habits across very different games, and there are **fewer secret tricks than you would think.** The masters do the basics everyone knows: they start sooner, never stop, and don't make mistakes.`,
    ],
    summary: ko ? `랭커 ${PLAYER_COUNT}명의 공략을 한눈에. 빠른 첫 수, 멈추지 않는 박자, 틀리지 않는 수, 같은 기본, 꾸준한 성장.` : `${PLAYER_COUNT} top players at a glance: a quick first move, no stopping, no mistakes, the same basics, steady growth.`,
    sections: [
      {
        id: 'columns',
        title: ko ? `${PLAYER_COUNT}명의 공략` : `The ${PLAYER_COUNT} playbooks`,
        lead: ko ? '카드를 누르면 각 공략으로 가요. 한 줄은 그 글의 "이 KEY 하나만 기억하세요"예요. 맨 앞 네 편은 퍼즐의 탑 100층을 넘은 네 분께 드리는 헌정 글이에요.' : 'Tap a card for the full playbook. The line under each is its "If you remember one KEY". First come tributes to the four players who cleared Puzzle Tower floor 100.',
        blocks: [{ type: 'figure', node: <HypeLines locale={loc} />, wide: true }, { type: 'figure', node: <Cards loc={loc} />, wide: true }],
      },
      {
        id: 'p1',
        title: ko ? '원칙 1 · 첫 수는 1~2초 안에' : 'Principle 1 · First move within a second or two',
        blocks: [
          { type: 'p', text: ko ? '퍼즐 고수 8명 모두 첫 수가 다른 플레이어보다 빨랐어요. 판 전체를 읽고 시작하지 않고, 어디에나 있는 "확실한 한 칸"(0 둘레, 작은 영역, 가장자리 쌍, 여유 0인 줄)부터 둬요.' : 'All eight puzzle masters make their first move faster than other players. They don\'t read the whole board first; they start on the certain cell every board has (around a 0, a small region, an edge pair, a zero-room line).' },
          { type: 'figure', node: <PairedBars title={ko ? '첫 수까지 걸린 시간 (중앙값)' : 'Time to the first move (median)'} bins={FIRST.map((f) => `${f.nick}`)} a={FIRST.map((f) => f.me)} b={FIRST.map((f) => f.all)} labels={ko ? ['고수', '같은 게임의 다른 플레이어'] : ['Master', 'Others in the same game']} unit={ko ? '초' : 's'} note={ko ? FIRST.map((f) => `${f.nick}: ${f.game.ko}`).join(' · ') : FIRST.map((f) => `${f.nick}: ${f.game.en}`).join(' · ')} /> },
        ],
      },
      {
        id: 'p2',
        title: ko ? '원칙 2 · 멈추지 않아요' : 'Principle 2 · They don\'t stop',
        blocks: [
          { type: 'p', text: ko ? '5초 넘게 멈추는 횟수가 모두 적었어요. 쉬운 수를 먼저 다 해 두니 다음 수가 늘 보이는 상태라서예요(짐작이에요). 판다95님은 한 판에 평균 1.9번, 다른 플레이어는 16.3번이에요.' : 'All of them pause over 5 s far less, likely because doing the easy moves first keeps the next move in view (an inference). 판다95 averages 1.9 such pauses per board; others 16.3.' },
          { type: 'figure', node: <PairedBars title={ko ? '한 판에 5초 넘게 멈춘 횟수' : 'Pauses over 5 s per board'} bins={PAUSES.map((p) => p.nick)} a={PAUSES.map((p) => p.me)} b={PAUSES.map((p) => p.all)} labels={ko ? ['고수', '같은 게임의 다른 플레이어'] : ['Master', 'Others in the same game']} unit="" note={ko ? '판다95·구앗: 슬리더링크(평균) · 거북토끼: 노노그램 · 고구마말랭이: 스타배틀 · Xogh: 비나이로(중앙값) · DD: 안개 슬리더 8×8(평균)' : '판다95, 구앗: Slitherlink (mean) · 거북토끼: Nonogram · 고구마말랭이: Star Battle · Xogh: Binairo (median) · DD: Fog Slither 8×8 (mean)'} /> },
        ],
      },
      {
        id: 'p3',
        title: ko ? '원칙 3 · 틀릴 수 있는 수는 두지 않아요' : 'Principle 3 · No moves that might be wrong',
        blocks: [
          { type: 'list', items: ko ? [
            '고구마말랭이님·햄스터29님: 스타배틀 한 판에 틀린 별 **0개**(중앙값, 다른 플레이어 1개).',
            '구앗님: 슬리더링크 정답에 없는 선 한 판 16개(다른 플레이어 50개), 안개 슬리더 실수 없는 판 68%(34%).',
            '조릴리님: 컬러링크 지운 횟수 한 판 **0번**(다른 플레이어 1번).',
            '판다95님: 지운 횟수 한 판 78번(다른 플레이어 116번).',
            'DD님: 지역대전 안개 판 실수 없는 판 46%(다른 플레이어 25%). 5초 넘게 고민한 수는 22%가 틀렸고, 0.5초 안에 둔 수는 0.2%만 틀렸어요.',
          ] : [
            '고구마말랭이 and 햄스터29: **zero** wrong stars per Star Battle board (median; others 1).',
            '구앗: 16 lines not in the answer per Slitherlink board (others 50); 68% flawless Fog Slither clears (others 34%).',
            '조릴리: **zero** erases per Color Link board (others 1).',
            '판다95: 78 erases per board (others 116).',
            'DD: 46% flawless region Fog Slither clears (others 25%). Moves after a think of over 5 s were wrong 22% of the time; moves within 0.5 s, 0.2%.',
          ] },
          { type: 'p', text: ko ? '방법은 게임마다 달라요. 스타배틀은 점으로 좁히고, 슬리더링크는 ✕로 막고, 안개 슬리더는 찍는 대신 새벽바람을 써요. 원칙은 같아요. 확실해질 때까지 기다려요.' : 'The method differs by game: dots in Star Battle, crosses in Slitherlink, dawn wind instead of guessing in Fog Slither. The principle is one: wait until it is certain.' },
        ],
      },
      {
        id: 'p4',
        title: ko ? '원칙 4 · 비기보다 기본' : 'Principle 4 · Basics, not secrets',
        blocks: [
          { type: 'p', text: ko ? '가장 놀라운 결과였어요. Xogh님이 비나이로에서 쓰는 규칙의 비율은 다른 플레이어와 같았고, 고구마말랭이님이 별을 두는 순서(작은 영역 먼저)도 다른 플레이어와 같았어요. 1위의 차이는 새 규칙이 아니라 같은 규칙을 더 빨리, 덜 틀리며 쓰는 데서 나왔어요.' : 'The most surprising result. The rules Xogh uses in Binairo come in the same proportions as other players\', and 고구마말랭이 places stars in the same order (small regions first). The #1s differ not by new rules but by using the same ones faster and with fewer mistakes.' },
          { type: 'callout', tone: 'tip', title: ko ? '그러니 먼저 할 일' : 'So, first', text: ko ? '각 게임 공략의 "기본 기술"만 손에 붙을 때까지 연습하세요. 고수들이 가장 많이 쓰는 수도 결국 그 기술들이에요.' : 'Practise the "basic techniques" of each game\'s guide until they are automatic. They are the moves the masters use most, too.' },
        ],
      },
      {
        id: 'p5',
        title: ko ? '원칙 5 · 처음부터 잘하지 않았어요' : 'Principle 5 · None of them started out great',
        blocks: [
          { type: 'table', head: ko ? ['플레이어', '게임', '처음', '지금'] : ['Player', 'Game', 'At first', 'Now'], rows: ko ? [
            ['고구마말랭이', '스타배틀', '2분 23초 (처음 10판)', '38초 (마지막 10판)'],
            ['Xogh', '비나이로', '2분 18초 (처음 10판)', '38초 (마지막 10판)'],
            ['거북토끼', '노노그램', '7분 42초 (처음 10판)', '2분 28초 (마지막 10판)'],
            ['심심한 판다95', '슬리더링크', '4분 36초 (첫 주)', '2분 24초 (넷째 주)'],
            ['불쌍한 햄스터29', '스타배틀', '1분 6초 (첫 주)', '23초 (다섯째 주)'],
            ['박수달', '벽바둑 II 어려움 AI', '승률 59% (처음 며칠)', '76% (마지막 며칠)'],
          ] : [
            ['고구마말랭이', 'Star Battle', '2:23 (first ten)', '0:38 (last ten)'],
            ['Xogh', 'Binairo', '2:18 (first ten)', '0:38 (last ten)'],
            ['거북토끼', 'Nonogram', '7:42 (first ten)', '2:28 (last ten)'],
            ['심심한 판다95', 'Slitherlink', '4:36 (week one)', '2:24 (week four)'],
            ['불쌍한 햄스터29', 'Star Battle', '1:06 (week one)', '0:23 (week five)'],
            ['박수달', 'Wall Go II vs hard AI', '59% wins (first days)', '76% (last days)'],
          ], caption: ko ? '조릴리님만 예외예요. 컬러링크는 처음 10판부터 12초였어요.' : '조릴리 is the exception: Color Link was 12 s from the first ten boards.' },
          { type: 'p', text: ko ? '대전도 같아요. 박수달님은 어려움 AI와 2주를 둔 뒤에 매우 어려움에서 10승을 했고, 햄스터29님의 러시아장기 매우 어려움 승리는 첫 주 2승에서 둘째 주 9승이 됐어요. 늘 같은 첫 수(박수달님의 C5·F3, 햄스터29님의 가운데 큰 말)로 시작해 판마다 배운 게 쌓이게 한 것도 공통점이에요. 킬러님은 벽바둑 승리 24판을 모두 AI ○ 옆 배치로, 십이장기는 41수째까지 같은 수순으로 시작해요.' : 'Matches too: 박수달 played the hard AI for two weeks before winning ten times on the hardest level, and 햄스터29 went from 2 hardest-level Russian Janggi wins in week one to 9 in week two. Both always open the same way (C5 + F3; a large piece in the centre), so each game teaches something that carries over. 킬러 opened all 24 Wall Go wins beside the AI circles and plays the same 12 Janggi line up to ply 41.' },
        ],
      },
      {
        id: 'by-game',
        title: ko ? '게임별로 찾아보기' : 'Find by game',
        blocks: [{ type: 'figure', node: <Index loc={loc} />, wide: true }],
      },
      {
        id: 'about',
        title: ko ? '이 글들을 만든 방법' : 'How these were made',
        blocks: [
          { type: 'p', text: ko ? '순위표 상위권 가운데 기록이 충분한 플레이어를 골랐고, 사이트에 정상으로 남은 기록만 썼어요. 이름은 순위표에 보이는 닉네임만 써요. 끝난 시즌 판, 연습 판, AI 대국은 판 전체를 보여 주고, 지금 쓰이는 맵은 장면 둘레만 조금 잘라 보여 줘요.' : 'We picked top-ranked players with enough records, using only records the site kept as valid. Names are the nicknames shown on the rankings. Finished-season boards, practice boards and games against the AI are shown whole; maps still in play are shown only as a small crop around the moment.' },
          CONTACT[loc],
        ],
      },
    ],
    sources: baseSources(loc, ko ? ['각 칼럼의 출처를 그대로 따랐어요. 숫자의 정확한 정의는 각 글의 "출처"를 보세요.'] : ['Each column\'s sources apply; see its "Sources" for exact definitions.']),
  };
}

const article: DevlogArticle = {
  slug: MASTERS_HUB_SLUG,
  category: 'players',
  games: ['slitherlink', 'starbattle', 'nonogram', 'colorlink', 'binairo', 'wallgo2', 'wallgo', 'janggi', 'blindGomoku'],
  published: '2026-12-20',
  updated: '2026-12-29',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
