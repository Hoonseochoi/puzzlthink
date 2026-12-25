// 「왜 질까」 hub: the eight columns, the habits they share, and how to read the evidence labels.
import type { DevlogArticle } from './types';
import { Link } from '@/i18n/routing';
import { Bars } from '@/components/devlog/figures';
import { LOSING_HUB_SLUG, type Loc, checklist, losingSources } from './losing-kit';

type Row = { slug: string; game: string; title: string; key: string };
const COLUMNS: Record<Loc, Row[]> = {
  ko: [
    { slug: 'lose-wallgo', game: '벽바둑', title: '말 하나만 움직이면 져요', key: '가장 오래 쉰 말부터 봐요.' },
    { slug: 'lose-wallgo-2', game: '벽바둑 II', title: '방을 일찍 잠그면 져요', key: '방은 나중에, 상대 말의 문은 지금.' },
    { slug: 'lose-slitherlink', game: '슬리더링크', title: '조용한 판이 이미 틀렸을 수 있어요', key: '찍은 자리를 기억해 둬요.' },
    { slug: 'lose-hex-slitherlink', game: '육각 슬리더링크', title: '1 옆의 첫 선은 절반만 맞아요', key: '0과 5에서 시작해요.' },
    { slug: 'lose-fog-slither', game: '안개 슬리더', title: '등불이 꺼질 때 확실한 곳은 따로 있었어요', key: '갈림길에서 손을 떼고 다른 곳을 봐요.' },
    { slug: 'lose-star-battle', game: '스타배틀', title: '자리가 둘이면 아직 놓을 때가 아니에요', key: '돌보다 ✕를 먼저 얻어요.' },
    { slug: 'lose-nonogram', game: '노노그램', title: '짐작한 칸부터 무너져요', key: '"아마"가 떠오르면 비워 둬요.' },
    { slug: 'lose-12-janggi', game: '십이장기', title: '잡을 수 있다고 다 잡으면 져요', key: '잡기 전에 내 王부터 봐요.' },
  ],
  en: [
    { slug: 'lose-wallgo', game: 'Wall Go', title: 'Move one piece and you lose', key: 'Look at the piece that has rested longest.' },
    { slug: 'lose-wallgo-2', game: 'Wall Go II', title: 'Lock your room early and you lose', key: "Rooms later, the rival's doors now." },
    { slug: 'lose-slitherlink', game: 'Slitherlink', title: 'A quiet board can already be wrong', key: 'Remember where you guessed.' },
    { slug: 'lose-hex-slitherlink', game: 'Hex Slitherlink', title: 'A first line on a 1 is a coin flip', key: 'Start from the 0s and 5s.' },
    { slug: 'lose-fog-slither', game: 'Fog Slither', title: 'A sure side was elsewhere', key: 'Leave the fork and look around.' },
    { slug: 'lose-star-battle', game: 'Star Battle', title: "Two spots left means don't place yet", key: 'Get crosses before stones.' },
    { slug: 'lose-nonogram', game: 'Nonogram', title: 'It starts with the square you guessed', key: 'If you think "probably", leave it empty.' },
    { slug: 'lose-12-janggi', game: '12 Janggi', title: 'Take everything you can and you lose', key: 'Check your king before you capture.' },
  ],
};

const cards = (loc: Loc) => (
  <ul className="not-prose grid gap-3 sm:grid-cols-2">
    {COLUMNS[loc].map((c) => (
      <li key={c.slug}>
        <Link href={`/devlog/${c.slug}`} className="block h-full rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition hover:border-(--accent)/60">
          <span className="block text-[12px] font-black text-(--accent)">{c.game}</span>
          <span className="mt-1 block break-keep text-[15.5px] font-black leading-6 text-white/90">{c.title}</span>
          <span className="mt-1 block break-keep text-[13px] leading-6 text-white/60">{c.key}</span>
        </Link>
      </li>
    ))}
  </ul>
);
const sure = (loc: Loc) => (
  <Bars title={loc === 'ko' ? '정해진 자리에서 맞은 비율' : 'Right when the move was already decided'}
    items={loc === 'ko'
      ? [{ label: '안개 슬리더 (길 하나)', value: 99.7 }, { label: '슬리더링크 (길 하나)', value: 98 }, { label: '노노그램 (정해진 칸)', value: 98 }, { label: '스타배틀 (자리 하나)', value: 94 }]
      : [{ label: 'Fog Slither (one way)', value: 99.7 }, { label: 'Slitherlink (one way)', value: 98 }, { label: 'Nonogram (decided)', value: 98 }, { label: 'Star Battle (one spot)', value: 94 }]}
    note={loc === 'ko' ? '스타배틀, 슬리더링크, 노노그램은 못 푼 판만 센 값이에요. 못 푼 판에서도 정해진 자리는 거의 안 틀려요.' : 'For Star Battle, Slitherlink and nonograms this counts unsolved boards only. Even there, decided moves are almost never wrong.'} />
);

const article: DevlogArticle = {
  slug: LOSING_HUB_SLUG, category: 'losing', games: ['wallgo', 'wallgo2', 'slitherlink', 'hexslither', 'fogSlither', 'starbattle', 'nonogram', 'janggi'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '왜 질까 — 벽바둑·슬리더링크 등 여덟 게임에서 지는 이유 | PUZZLTHINK',
      description: '벽바둑, 벽바둑 II, 슬리더링크, 육각 슬리더링크, 안개 슬리더, 스타배틀, 노노그램, 십이장기. 여덟 게임에서 사람들이 어디서 무너지는지 플레이 기록과 모의 대국으로 찾고, 겹치는 습관 네 가지로 묶었어요.',
      keywords: ['퍼즐 잘하는 법', '벽바둑 지는 이유', '슬리더링크 막힐 때', '보드게임 이기는 법', '퍼즐 실수', '두뇌게임 전략', '안개 슬리더 공략'],
    },
    title: '왜 질까, 여덟 게임을 들여다봤어요',
    lead: '모르는 규칙보다, 그냥 지나친 자리가 문제일 때가 많았어요.',
    intro: [
      '이기는 법을 쓴 글은 많은데 지는 이유를 쓴 글은 드물어요. 그래서 이번에는 거꾸로 봤어요. 게임마다 **어디서 무너지는지**를 찾고, 그 자리를 판 위에 그렸어요.',
      '여덟 편을 다 쓰고 나니, 전혀 다른 게임인데도 같은 이야기가 자꾸 나왔어요. 아래에 네 가지로 묶어 두었어요. 자주 하는 게임이 있다면 그 글부터 읽어도 좋아요.',
    ],
    summary: '여덟 게임에서 사람들이 무너지는 자리와, 게임이 달라도 겹치는 습관 네 가지를 한자리에 모았어요.',
    sections: [
      { id: 'columns', title: '게임별로 읽기', lead: '제목이 그 게임에서 찾은 답이에요.', blocks: [{ type: 'figure', node: cards('ko'), wide: true }] },
      {
        id: 'shared', title: '겹치는 습관 네 가지',
        blocks: [
          { type: 'h3', text: '하나, 확실한 곳을 두고 애매한 곳을 골라요' },
          { type: 'p', text: '안개 슬리더에서 틀린 순간의 98%에는 다른 곳에 확실한 변이 있었어요. 노노그램에서는 틀린 표시를 한 순간마다 정해진 칸이 남아 있었고요. 정해진 자리는 못 푼 판에서도 거의 안 틀려요. **모르는 규칙이 아니라 고른 자리**가 문제였어요.' },
          { type: 'figure', node: sure('ko'), wide: true },
          { type: 'h3', text: '둘, 틀렸는데 판이 조용해요' },
          { type: 'p', text: '그만둔 슬리더링크 판의 열에 넷 가까이는 틀린 선이 있는데도 이상한 점이 안 보였어요. 스타배틀의 틀린 돌은 열에 아홉이 아무와도 안 부딪쳤고요. 이상이 없다는 건 맞았다는 뜻이 아니에요. **찍은 자리를 기억하는 사람만** 돌아올 수 있어요.' },
          { type: 'h3', text: '셋, 눈앞의 이득을 먼저 챙겨요' },
          { type: 'p', text: '십이장기의 잡을 수 있는 말, 벽바둑의 세 칸짜리 방이 그래요. 모의 대국에서 무조건 잡는 쪽은 51%에서 15%로, 방을 일찍 닫는 쪽은 47%에서 36%로 떨어졌어요. 이득은 바로 보이고, 대가는 몇 수 뒤에 와요.' },
          { type: 'h3', text: '넷, 보던 곳만 계속 봐요' },
          { type: 'p', text: '벽바둑에서 말 하나만 움직이는 것, 십이장기에서 손에 든 말을 잊는 것, 안개 슬리더에서 등불을 잃은 자리 옆을 또 고르는 것. 모두 **시선이 안 움직여서** 생긴다는 게 저희 짐작이에요. 고치는 법도 같아요. 두기 전에 한 바퀴 돌아보기.' },
        ],
      },
      {
        id: 'evidence', title: '숫자는 이렇게 읽어 주세요', lead: '글마다 근거가 어디서 왔는지 표시해 두었어요.',
        blocks: [
          { type: 'list', items: [
            '**기록으로 보면** — 사이트에 저장된 플레이 기록을 센 비율이에요. 실제로 일어난 일이에요.',
            '**모의 대국으로 보면** — 같은 프로그램 둘을 붙이고 한쪽에만 습관을 넣어 본 결과예요. 그 습관이 얼마나 비싼지는 알려 주지만, 사람들이 얼마나 자주 그러는지는 알려 주지 않아요.',
            '**판을 읽어 보면** — 그림의 판을 규칙대로 따져 본 거예요.',
          ] },
          { type: 'p', text: '"왜 그럴까요"에 적은 이유 중에는 저희 해석도 있어요. 기록은 무엇이 일어났는지는 보여 줘도, 그때 무슨 생각이었는지는 보여 주지 않으니까요.' },
        ],
      },
      checklist('ko', {
        hub: false,
        items: ['확실한 자리를 다 썼나?', '지금 이건 정해진 수인가, 찍은 수인가?', '이득을 챙기기 전에 위험한 곳을 봤나?', '한참 안 본 곳은 어디지?', '틀렸다면, 어디로 돌아가야 하지?'],
        limits: '벽바둑과 십이장기는 진 판의 수순이 저장되지 않아 모의 대국에 기댔어요. 세 개의 문은 순전히 운이고 컬러링크는 시간 싸움이라, 지는 습관을 따질 수 없어 뺐어요.',
        links: [{ href: '/devlog/masters-secrets', label: '고수들의 비법', sub: '반대로, 잘하는 사람들은 이렇게 해요' }, { href: '/lab', label: '게임 연구소', sub: '다른 글 더 보기' }],
      }),
    ],
    sources: losingSources('ko', ['각 숫자의 출처와 계산 방법은 게임별 글의 마지막에 적어 두었어요.']),
  },
  en: {
    meta: {
      title: 'Why we lose: where players go wrong in eight games | PUZZLTHINK',
      description: 'Wall Go, Wall Go II, Slitherlink, Hex Slitherlink, Fog Slither, Star Battle, nonograms and 12 Janggi: where games fall apart, found in play records and simulation, and the four habits they share.',
      keywords: ['why we lose', 'puzzle mistakes', 'Wall Go strategy', 'Slitherlink tips', 'how to get better at puzzles', 'board game strategy', 'Star Battle tips'],
    },
    title: 'Why we lose: a look inside eight games',
    lead: 'Often the trouble was not an unknown rule but a spot people walked past.',
    intro: [
      'Plenty of articles tell you how to win. Few tell you why you lose. So we went the other way: for each game we looked for **where it falls apart**, and drew that spot on a board.',
      'After eight columns, very different games kept telling the same story. It comes down to the four habits below. If you have a favourite game, start with its column.',
    ],
    summary: 'Where players go wrong in eight games, and the four habits those games have in common.',
    sections: [
      { id: 'columns', title: 'By game', lead: 'Each title is what we found.', blocks: [{ type: 'figure', node: cards('en'), wide: true }] },
      {
        id: 'shared', title: 'Four habits they share',
        blocks: [
          { type: 'h3', text: 'One: choosing the doubtful spot over the sure one' },
          { type: 'p', text: 'At 98% of mistakes in Fog Slither, a certain side was open elsewhere. In nonograms a decided square was available at every wrong mark. Decided moves are almost never wrong, even on boards people fail. The trouble was **the spot they picked, not a rule they lacked**.' },
          { type: 'figure', node: sure('en'), wide: true },
          { type: 'h3', text: 'Two: wrong, and the board stays quiet' },
          { type: 'p', text: 'Nearly four in ten abandoned Slitherlink boards had a wrong line with nothing visibly odd. Nine in ten wrong stones in Star Battle clashed with nothing. No alarm doesn\'t mean you were right. **Only those who remember where they guessed** can go back.' },
          { type: 'h3', text: 'Three: taking the gain in front of you' },
          { type: 'p', text: 'The piece within reach in 12 Janggi, the three-square room in Wall Go. In simulation, capturing on sight fell from 51% wins to 15%, and closing rooms early from 47% to 36%. You see the gain at once. The bill comes a few moves later.' },
          { type: 'h3', text: 'Four: looking where you were already looking' },
          { type: 'p', text: 'Moving one piece in Wall Go, forgetting the piece in hand in 12 Janggi, choosing again right beside a lost lamp in Fog Slither. Our guess is that all three come from **eyes that don\'t move**. The cure is the same: one tour of the board before you play.' },
        ],
      },
      {
        id: 'evidence', title: 'How to read the numbers', lead: 'Each column marks where its evidence comes from.',
        blocks: [
          { type: 'list', items: [
            '**From the records** — shares counted from play records saved on the site. These things happened.',
            '**From simulation** — two copies of a program, one with a habit added. It tells you what the habit costs, not how often people have it.',
            '**Reading the board** — worked out from the rules on the board shown.',
          ] },
          { type: 'p', text: 'Some of the reasons under "Why it happens" are our interpretation. Records show what happened, not what someone was thinking.' },
        ],
      },
      checklist('en', {
        hub: false,
        items: ['Have I used up the certain moves?', 'Is this move decided, or guessed?', 'Did I check for danger before taking the gain?', "Where haven't I looked for a while?", 'If I am wrong, where do I go back to?'],
        limits: "Wall Go and 12 Janggi don't store the moves of lost games, so those columns lean on simulation. Three Doors is pure luck and Color Link is a race against the clock; neither has losing habits to study, so we left them out.",
        links: [{ href: '/devlog/masters-secrets', label: "Masters' secrets", sub: 'The other side: how strong players do it' }, { href: '/lab', label: 'Game Lab', sub: 'More articles' }],
      }),
    ],
    sources: losingSources('en', ['Where each number comes from is listed at the end of its game column.']),
  },
};
export default article;
