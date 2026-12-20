// 고수들의 비법: 불쌍한 햄스터29님의 퍼즐·대전 올라운드 (누리카베, 스타배틀, 러시아장기 …). Aggregates of the player's own
// clears and games and of other players' (2026-12-20). Logic boards are live: technique diagrams, no replay.
import type { DevlogArticle } from './types';
import { type Loc, baseSources, closing, keySection, phaseSection, techs, versus, weekly } from './masters-kit';

const NURI = { clears: 171, med: 39, best: 21, others: 106, weeks: [47, 37], first: 1.2 };
const STAR = { clears: 573, med: 46, best: 16, others: 71, weeks: [66, 51, 41, 30, 23], first10: 80, last10: 28, firstMove: 1.8, firstMoveS: 2.4, drag: 49, dragS: 41, burst: 67, burstS: 60, wrong: 0, wrongS: 1, erase: 1, eraseS: 2 };
const RJ = { hard: [97, 72], hardAvg: 32.3, hell: [21, 11], hellAvg: 17.4, hellWeeks: [[8, 2], [13, 9]], reloc: 1.7, relocS: 1.0 };
const AI = { gradation: [15, 15, 41.2], morris: [13, 13, 56], monorail: [27, 25, 54] };
const PROP = { days: 22, perfect: 18 };
const TOP = { top10: 15, top3: 5 };
const pct = (w: number, n: number) => Math.round((100 * w) / n);
const sec = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '불쌍한 햄스터29님의 퍼즐·대전 올라운드 공략법 — 누리카베 1위, 러시아장기 2위 | 고수들의 비법' : "불쌍한 햄스터29's all-round playbook: #1 Nurikabe, #2 Russian Janggi | Masters' secrets",
      description: ko
        ? `누리카베 1위, 러시아장기 2위, 스타배틀 3위. 스타배틀 5주 만에 ${sec(STAR.weeks[0], 'ko')} → ${sec(STAR.weeks[4], 'ko')}. 퍼즐과 대전을 함께 잘하는 햄스터29님의 공통 습관과 게임별 미니 공략.`
        : `#1 Nurikabe, #2 Russian Janggi, #3 Star Battle; Star Battle from ${sec(STAR.weeks[0], 'en')} to ${sec(STAR.weeks[4], 'en')} in five weeks. Habits that carry between puzzles and matches, plus a mini-guide per game.`,
      keywords: ko ? ['누리카베 공략', '스타배틀 공략', '러시아장기 공략', '러시아장기 매우 어려움', '퍼즐 잘하는 법', '불쌍한 햄스터29', '고수들의 비법'] : ['Nurikabe strategy', 'Star Battle tips', 'Russian Janggi strategy', 'PUZZLTHINK'],
    },
    title: ko ? '불쌍한 햄스터29님의 퍼즐·대전 올라운드 공략법' : "불쌍한 햄스터29's all-round playbook",
    lead: ko ? '퍼즐에서는 틀리지 않는 수만, 대전에서는 늘 같은 첫 수로.' : 'In puzzles, only moves that cannot be wrong; in matches, always the same first move.',
    intro: ko ? [
      `불쌍한 햄스터29님은 **누리카베 1위, 러시아장기 2위, 히토리 2위, 스타배틀 3위**예요. 10위 안에 든 순위표가 ${TOP.top10}개예요. 퍼즐만 잘하는 사람, 대전만 잘하는 사람은 많지만 둘 다 상위권인 경우는 드물어요.`,
      `러시아장기 매우 어려움 AI를 상대로 모든 플레이어의 승률은 ${RJ.hellAvg}%인데, 햄스터29님은 ${RJ.hell[0]}판 중 **${RJ.hell[1]}판**을 이겼어요. 스타배틀은 5주 동안 주별 중앙값이 ${sec(STAR.weeks[0], 'ko')}에서 **${sec(STAR.weeks[4], 'ko')}**로 줄었어요. 퍼즐과 대전을 잇는 세 가지 KEY와 게임별 미니 공략을 정리했어요.`,
    ] : [
      `불쌍한 햄스터29 is **#1 in Nurikabe, #2 in Russian Janggi and Hitori, #3 in Star Battle**, and top 10 on ${TOP.top10} rankings. Plenty of players are strong at puzzles or at matches; being near the top in both is rare.`,
      `Against Russian Janggi's hardest AI, players win ${RJ.hellAvg}% of games; 햄스터29 won **${RJ.hell[1]} of ${RJ.hell[0]}**. In Star Battle their weekly median fell from ${sec(STAR.weeks[0], 'en')} to **${sec(STAR.weeks[4], 'en')}** over five weeks. Here are three KEYs that link puzzles and matches, then a mini-guide per game.`,
    ],
    summary: ko ? `누리카베 1위·러시아장기 2위·스타배틀 3위. 스타배틀 5주 만에 ${sec(STAR.weeks[0], 'ko')} → ${sec(STAR.weeks[4], 'ko')}, 러시아장기 매우 어려움 ${RJ.hell[1]}/${RJ.hell[0]}승.` : `#1 Nurikabe, #2 Russian Janggi, #3 Star Battle: ${sec(STAR.weeks[0], 'en')} → ${sec(STAR.weeks[4], 'en')} in Star Battle, ${RJ.hell[1]}/${RJ.hell[0]} vs the hardest Russian Janggi AI.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '누리카베 클리어 (중앙값)' : 'Nurikabe clear (median)', me: sec(NURI.med, loc), all: sec(NURI.others, loc) },
            { label: ko ? '스타배틀 클리어 (중앙값)' : 'Star Battle clear (median)', me: sec(STAR.med, loc), all: sec(STAR.others, loc) },
            { label: ko ? '러시아장기 매우 어려움 승률' : 'Russian Janggi, hardest AI', me: `${pct(RJ.hell[1], RJ.hell[0])}%`, all: `${RJ.hellAvg}%` },
            { label: ko ? '러시아장기 어려움 승률' : 'Russian Janggi, hard AI', me: `${pct(RJ.hard[1], RJ.hard[0])}%`, all: `${RJ.hardAvg}%` },
          ], ko ? ['햄스터29님', '다른 플레이어'] : ['this player', 'others']) },
          { type: 'p', text: ko ? `어려움 AI를 상대로는 그라데이션 ${AI.gradation[0]}전 ${AI.gradation[1]}승(평균 ${AI.gradation[2]}%), 나인 멘스 모리스 ${AI.morris[0]}전 ${AI.morris[1]}승(평균 ${AI.morris[2]}%), 모노레일 ${AI.monorail[0]}전 ${AI.monorail[1]}승(평균 ${AI.monorail[2]}%)이에요. 명제 바둑 오늘의 3문제는 ${PROP.days}일 중 ${PROP.perfect}일을 모두 맞혔어요.` : `Against the hard AI: Gradation ${AI.gradation[1]}–0 in ${AI.gradation[0]} (average ${AI.gradation[2]}%), Nine Men's Morris ${AI.morris[1]} of ${AI.morris[0]} (average ${AI.morris[2]}%), Monorail ${AI.monorail[1]} of ${AI.monorail[0]} (average ${AI.monorail[2]}%). In Proposition Go's daily three, they got all three on ${PROP.perfect} of ${PROP.days} days.` },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-sure', title: '틀릴 수 있는 수는 두지 않기', lead: '확실하지 않으면 별 대신 점, 칠하기 대신 기다리기.',
        explain: [
          '스타배틀에서 별 하나를 잘못 두면 그 줄과 영역이 모두 꼬여요. 그래서 햄스터29님은 "여기는 별이 아니다"인 칸(점)을 먼저 채우고, 별은 자리가 하나로 좁혀졌을 때만 둬요.',
          '대전에서도 같아요. 러시아장기에서는 이긴 판마다 첫 수가 같았어요(아래 미니 공략). 매번 새로 고민하지 않고, 확실히 아는 길로 시작해요. (두 게임을 잇는 해석은 짐작이에요.)',
        ],
        evidence: `스타배틀 한 판에서 정답이 아닌 칸에 별을 둔 횟수의 중앙값은 **${STAR.wrong}번**(다른 플레이어 ${STAR.wrongS}번), 지운 횟수는 ${STAR.erase}번(${STAR.eraseS}번)이에요. 수의 약 90%가 점이고 별은 10개뿐이에요. 누리카베 한 판에서 5초 넘게 멈춘 횟수의 중앙값은 0번이에요.`,
        figure: techs([['smallRegion', ko ? '작은 영역: 별이 갈 수 없는 칸' : 'Small region: where the star cannot go'], ['confinedRow', ko ? '한 줄 안에 갇힌 영역' : 'A region confined to one row'], ['twoRows', ko ? '두 줄을 함께 보기' : 'Two rows together']]),
        caption: ko ? '스타배틀 공략의 기술 그림: 점을 먼저 찍는 이유' : 'Star Battle techniques: why the dots come first',
        drill: ['다음 스타배틀은 별을 두기 전에 점부터 20개쯤 찍어 보세요. 다른 플레이어들도 첫 별 전에 점을 20개쯤 찍어요.', '별은 "그 영역/줄에서 남은 칸이 하나"일 때만 둬요.', '별을 지운 판이 있으면 그 별을 왜 확실하다고 생각했는지 되짚어요.'],
        mistake: '빈칸이 많은데 "아마 여기"로 별을 두는 것. 틀린 별 하나를 지우는 데 드는 시간이 점 몇 개보다 길어요.',
      } : {
        id: 'key-sure', title: 'Never play a move that might be wrong', lead: 'Unsure? A dot instead of a star; wait instead of filling.',
        explain: [
          'One wrong star in Star Battle tangles its row, column and region. So 햄스터29 fills the "not a star" cells (dots) first and places a star only when a single spot is left.',
          'Matches work the same way: every Russian Janggi win began with the same first move (see the mini-guide). No fresh thinking each game; start down a road you know. (Linking the two games is an inference.)',
        ],
        evidence: `Median stars on a wrong cell per Star Battle clear: **${STAR.wrong}** (others ${STAR.wrongS}); erases: ${STAR.erase} (others ${STAR.eraseS}). About 90% of moves are dots, with just 10 stars. In Nurikabe the median number of 5 s+ pauses per board is zero.`,
        figure: techs([['smallRegion', 'Small region: where the star cannot go'], ['confinedRow', 'A region confined to one row'], ['twoRows', 'Two rows together']]),
        caption: 'Star Battle techniques: why the dots come first',
        drill: ['On your next Star Battle board, put down about 20 dots before any star. Other players also place about 20 dots before their first star.', 'Place a star only when it is the last cell left in its region or line.', 'If you erased a star, ask why you thought it was certain.'],
        mistake: 'Placing a star on a "probably" with lots of open cells. Undoing one wrong star costs more than several dots.',
      }),
      keySection(loc, 2, ko ? {
        id: 'key-drag', title: '표시는 드래그로, 박자는 끊지 않고', lead: '점처럼 많이 찍는 표시는 손이 덜 가게.',
        explain: [
          '스타배틀 한 판에는 점이 90개 안팎 찍혀요. 한 칸씩 누르면 그 자체로 시간이 들어요. 햄스터29님은 수의 절반 가까이를 드래그로 한 번에 둬요.',
          '수와 수 사이도 짧아요. 표시를 빨리 찍으니 다음 칸을 찾는 데 더 많은 시간을 쓸 수 있어요(짐작이에요).',
        ],
        evidence: `스타배틀에서 드래그로 둔 수가 **${STAR.drag}%**(다른 플레이어 ${STAR.dragS}%), 0.4초 안에 이어진 수가 ${STAR.burst}%(${STAR.burstS}%)예요. 첫 수까지는 ${STAR.firstMove}초(${STAR.firstMoveS}초), 누리카베는 ${NURI.first}초예요.`,
        drill: ['별을 하나 두면, 그 별의 줄·열·영역의 나머지 칸을 드래그 몇 번으로 점으로 채워요.', '별 둘레 8칸도 드래그로 한 번에.', '드래그가 어색하면 한 줄만이라도 드래그로 긋는 데서 시작해요.'],
        mistake: '점 90개를 하나하나 누르는 것. 판을 푸는 시간보다 표시하는 시간이 더 길어질 수 있어요.',
      } : {
        id: 'key-drag', title: 'Drag the marks, keep the beat', lead: 'Marks you place by the dozen should cost your hand less.',
        explain: [
          'A Star Battle board takes around 90 dots. Tapping each one costs time by itself. 햄스터29 drags close to half of their moves.',
          'The gaps between moves are short too. Fast marking leaves more time for finding the next cell (an inference).',
        ],
        evidence: `**${STAR.drag}%** of their Star Battle moves are drags (others ${STAR.dragS}%), and ${STAR.burst}% come within 0.4 s of the last (others ${STAR.burstS}%). First move at ${STAR.firstMove} s (others ${STAR.firstMoveS} s); in Nurikabe, ${NURI.first} s.`,
        drill: ['After each star, dot the rest of its row, column and region in a few drags.', 'Drag the eight cells around the star in one go too.', 'If dragging feels awkward, start with just one line per board.'],
        mistake: 'Tapping 90 dots one by one. The marking can take longer than the solving.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-week', title: '한 주에 한 단계씩', lead: '스타배틀은 5주 동안 한 주도 빠짐없이 빨라졌어요.',
        explain: [
          '햄스터29님의 스타배틀 기록은 주마다 10초 안팎씩 줄었어요. 한 번에 크게 뛰지 않고, 매주 조금씩이에요.',
          '러시아장기도 같은 흐름이에요. 매우 어려움 AI를 처음 만난 주에는 8판 중 2판을 이겼고, 다음 주에는 13판 중 9판을 이겼어요.',
        ],
        evidence: `스타배틀 주별 중앙값: ${STAR.weeks.map((w) => sec(w, 'ko')).join(' → ')}. 처음 10판 ${sec(STAR.first10, 'ko')}, 마지막 10판 ${sec(STAR.last10, 'ko')}. 러시아장기 매우 어려움: 첫 주 ${RJ.hellWeeks[0][1]}/${RJ.hellWeeks[0][0]}승, 둘째 주 ${RJ.hellWeeks[1][1]}/${RJ.hellWeeks[1][0]}승.`,
        figure: weekly(loc, ko ? '햄스터29님의 스타배틀 주별 클리어 시간 (중앙값, 초)' : "햄스터29's Star Battle clear time by week (median, seconds)", STAR.weeks),
        drill: ['한 게임을 골라 주별 중앙값을 적어 보세요.', '줄지 않은 주에는 KEY 1이나 2 가운데 하나만 바꿔 봐요.', '대전은 한 난이도에서 이기는 비율이 절반을 넘으면 다음 난이도로 가요.'],
        mistake: '한 판의 기록에 일희일비하는 것. 햄스터29님도 판마다 시간이 오르내렸지만 주별 중앙값은 매주 줄었어요.',
      } : {
        id: 'key-week', title: 'One step a week', lead: 'In Star Battle they got faster every single week for five weeks.',
        explain: [
          '햄스터29\'s Star Battle times dropped by around ten seconds a week: no big leaps, a little every week.',
          'Russian Janggi followed the same pattern: 2 wins in 8 in their first week against the hardest AI, 9 in 13 the next.',
        ],
        evidence: `Star Battle weekly median: ${STAR.weeks.map((w) => sec(w, 'en')).join(' → ')}. First ten clears ${sec(STAR.first10, 'en')}, last ten ${sec(STAR.last10, 'en')}. Russian Janggi vs the hardest AI: ${RJ.hellWeeks[0][1]}/${RJ.hellWeeks[0][0]} in week one, ${RJ.hellWeeks[1][1]}/${RJ.hellWeeks[1][0]} in week two.`,
        figure: weekly(loc, "햄스터29's Star Battle clear time by week (median, seconds)", STAR.weeks),
        drill: ['Pick one game and write down your weekly median.', 'In a week without improvement, change just one thing: KEY 1 or KEY 2.', 'In matches, move up a level once you win more than half at the current one.'],
        mistake: 'Riding the ups and downs of single boards. 햄스터29\'s times went up and down too, but the weekly median fell every week.',
      }),
      {
        id: 'mini',
        title: ko ? '게임별 미니 공략' : 'Mini-guides by game',
        lead: ko ? '세 KEY 위에, 게임마다 기록으로 보이는 것을 더했어요.' : 'On top of the three KEYs, what the records show per game.',
        blocks: [
          { type: 'h3', text: ko ? `누리카베 — 1위, ${NURI.clears}판` : `Nurikabe: #1, ${NURI.clears} clears` },
          { type: 'p', text: ko ? `중앙값 ${sec(NURI.med, 'ko')}(다른 플레이어 ${sec(NURI.others, 'ko')}), 가장 빠른 판 ${sec(NURI.best, 'ko')}. 두 주 동안 ${sec(NURI.weeks[0], 'ko')} → ${sec(NURI.weeks[1], 'ko')}. 첫 수 ${NURI.first}초, 멈춤 0번이에요. 따라 하려면 다 찬 섬의 둘레를 바다로 닫고 두 숫자 사이 칸을 바다로 정하는 기본 기술부터 써 보세요. 그러면 첫 수가 1초 안에 나와요.` : `Median ${sec(NURI.med, 'en')} (others ${sec(NURI.others, 'en')}), best ${sec(NURI.best, 'en')}; ${sec(NURI.weeks[0], 'en')} → ${sec(NURI.weeks[1], 'en')} over two weeks. First move at ${NURI.first} s, zero pauses. To follow along, start with the basics, closing a full island with sea and making the cell between two numbers sea: the first move then comes within a second.` },
          { type: 'figure', node: techs([['nuriFull', ko ? '다 찬 섬은 바다로 닫기' : 'Close a full island'], ['nuriBetween', ko ? '두 숫자 사이는 바다' : 'Sea between two numbers'], ['nuriBlock', ko ? '바다 2×2는 안 돼요' : 'No 2×2 sea']]) },
          { type: 'h3', text: ko ? `러시아장기 — 2위` : 'Russian Janggi: #2' },
          { type: 'p', text: ko ? `복기가 남은 매우 어려움 승리 11판은 **모두 가운데 칸에 큰 말을 놓으며** 시작했어요. 다른 플레이어들의 매우 어려움 승리도 대부분 같은 첫 수예요(415판 중 373판). 차이는 그다음이에요. 햄스터29님은 이긴 판에서 판 위의 말을 평균 **${RJ.reloc}번** 옮겼어요(다른 플레이어의 승리 ${RJ.relocS}번). 새 말을 놓는 것만큼 이미 놓인 말을 옮겨 줄을 만드는 수를 잘 써요. 옮길 때는 들어 올린 자리에서 상대 줄이 드러나지 않는지 먼저 봐요.` : `All 11 hardest-level wins with a replay **opened with a large piece in the centre**, as most other players' hardest-level wins do (373 of 415). The difference comes after: 햄스터29 moved pieces already on the board **${RJ.reloc} times** per win on average (others' wins ${RJ.relocS}). Moving a piece to make a line is as much a tool as placing a new one. Before lifting a piece, check that the cell it leaves does not reveal an opponent line.` },
          { type: 'h3', text: ko ? '스타배틀 — 3위' : 'Star Battle: #3' },
          { type: 'p', text: ko ? `KEY 1·2·3이 모두 스타배틀 기록에서 나왔어요. 같은 게임 1위인 고구마말랭이님의 공략과 비교해 읽으면 좋아요. 두 분 모두 틀린 별이 거의 없고, 첫 별까지 점을 20개쯤 찍어요.` : `KEYs 1–3 all come from the Star Battle records. Read it alongside the column on 고구마말랭이, #1 in the same game: both almost never misplace a star and put down about 20 dots before the first one.` },
          { type: 'h3', text: ko ? 'AI 대전 — 그라데이션·나인 멘스 모리스·모노레일' : 'AI matches: Gradation, Nine Men\'s Morris, Monorail' },
          { type: 'p', text: ko ? `세 게임 모두 어려움 AI 상대로 거의 지지 않았어요(${AI.gradation[1]}/${AI.gradation[0]}, ${AI.morris[1]}/${AI.morris[0]}, ${AI.monorail[1]}/${AI.monorail[0]}). 판 수가 많지 않아 수 순서까지 일반화하긴 어려워요. 각 게임 공략의 "AI 상대" 부분부터 읽어 보세요.` : `They almost never lost to the hard AI in any of the three (${AI.gradation[1]}/${AI.gradation[0]}, ${AI.morris[1]}/${AI.morris[0]}, ${AI.monorail[1]}/${AI.monorail[0]}). Too few games to generalise their move order; start with the "vs the AI" part of each game's guide.` },
        ],
      },
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리 / 대전의 초반·중반·끝' : 'Start, spread, finish / a match from start to end', ko ? '퍼즐과 대전에서 한 판이 흘러가는 모양이에요.' : 'How a board, and a match, flows.', ko ? [
        { name: '퍼즐 — 시작', text: ['첫 수 1~2초. 스타배틀은 점부터, 누리카베는 다 찬 섬부터.'] },
        { name: '퍼즐 — 퍼뜨리기와 마무리', text: ['별 하나를 두면 둘레와 줄을 드래그로 점 처리(KEY 2). 남은 칸이 하나인 영역부터 별을 채워요.'] },
        { name: '대전 — 초반', text: ['러시아장기는 가운데 큰 말. 늘 같은 첫 수로 시작해 고민을 줄여요.'] },
        { name: '대전 — 중반과 끝', text: ['놓기만 하지 않고 옮기기로 줄을 만들어요(이긴 판 평균 1.7번). 옮기기 전에 드러나는 줄을 확인해요.'] },
      ] : [
        { name: 'Puzzles: start', text: ['First move in 1–2 s. Star Battle: dots first; Nurikabe: full islands first.'] },
        { name: 'Puzzles: spread and finish', text: ['After each star, dot its surroundings and lines by dragging (KEY 2). Fill stars into regions with one cell left first.'] },
        { name: 'Matches: opening', text: ['Russian Janggi: large piece in the centre. The same first move every time saves thinking.'] },
        { name: 'Matches: middle and end', text: ['Not only placing: moving pieces to make lines (1.7 per win). Check what a lift reveals before moving.'] },
      ]),
      closing(loc, {
        slug: 'ranker-hamster29',
        key: ko ? '확실하지 않으면 별 대신 점.' : 'Unsure? A dot, not a star.',
        why: ko ? '햄스터29님의 스타배틀 한 판에는 틀린 별이 0개(중앙값)예요. 점으로 자리를 좁힌 뒤에만 별을 둬서예요. 대전에서도 늘 같은 첫 수로 확실한 길부터 가요.' : '햄스터29\'s median Star Battle clear has zero wrong stars, because stars only go down after dots narrow the spot. In matches too, they start down a road they know.',
        games: [
          { href: '/nurikabe', label: ko ? '누리카베 하러 가기' : 'Play Nurikabe' },
          { href: '/star-battle', label: ko ? '스타배틀 하러 가기' : 'Play Star Battle' },
          { href: '/russian-janggi', label: ko ? '러시아장기 하러 가기' : 'Play Russian Janggi' },
          { href: '/russian-janggi/guide', label: ko ? '러시아장기 공략' : 'Russian Janggi guide' },
        ],
        related: ['ranker-goguma', 'ranker-xogh', 'ranker-baksudal'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `햄스터29님의 누리카베 ${NURI.clears}판, 스타배틀 ${STAR.clears}판(수 기록이 있는 판 377판) 클리어의 수 순서와 시간, 러시아장기·그라데이션·나인 멘스 모리스·모노레일 AI 대국 기록과 러시아장기 매우 어려움 승리 11판의 복기.`,
      '비교: 기록 미인정 이력이 없는 다른 플레이어들의 같은 게임 기록(스타배틀 수 분석은 2,500판 표본, 러시아장기 첫 수는 복기가 남은 다른 플레이어들의 매우 어려움 승리 415판).',
    ] : [
      `Move order and timing of 햄스터29's ${NURI.clears} Nurikabe and ${STAR.clears} Star Battle clears (377 with move records); Russian Janggi, Gradation, Nine Men's Morris and Monorail AI games; replays of 11 hardest-level Russian Janggi wins.`,
      'Comparison: other players\' records of the same games with no flags (Star Battle moves: a 2,500-clear sample; Russian Janggi first moves: 415 hardest-level wins by other players, with replays).',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-hamster29',
  category: 'players',
  games: ['nurikabe', 'starbattle', 'russianJanggi'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
