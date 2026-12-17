// 개발 이야기: the 12/17 fix for a 맵 뺏기 clear (reported on 켄켄) that came back as a time-out although it was solved
// inside the time: the phone dropped the pause and resume requests in the background, and the server counted the time
// away. Told at a high level from commit 42848cb1 and migration 20271227100000_logic_pause_slack.sql. On purpose, no
// numbers from the server's timing allowances or cheat checks, and nothing about the reporter or their run.
// Scheduled: goes live 2026-12-21 KST.
import type { DevlogArticle } from './types';
import { CodeFigure, TryLinks } from '@/components/devlog/NewGameFigures';

type Loc = 'ko' | 'en';

const RESUME_CODE = `// 백그라운드에서 멈춘 휴대폰이 남긴 멈춤 요청은 영영 끝나지 않을 수 있어요.
// 잠깐만 기다리고, 그래도 안 끝나면 다시 시작 요청을 보내요.
const waitPause = Promise.race([
  pauseSent.current ?? Promise.resolve(),
  new Promise((ok) => window.setTimeout(ok, PAUSE_WAIT_MS)),
]);
waitPause.then(() => resumeMap(r.run, from));`;
const RESUME_CODE_EN = `// A pause request a phone froze in the background may never settle:
// wait for it a moment, not for ever, then send the resume.
const waitPause = Promise.race([
  pauseSent.current ?? Promise.resolve(),
  new Promise((ok) => window.setTimeout(ok, PAUSE_WAIT_MS)),
]);
waitPause.then(() => resumeMap(r.run, from));`;

const tryIt = (loc: Loc) => (
  <TryLinks links={[
    { href: '/kenken', label: loc === 'ko' ? '켄켄 맵 뺏기' : 'KenKen map steals', color: '#f2e14a' },
    { href: '/hitori', label: loc === 'ko' ? '히토리' : 'Hitori', color: '#d977ff' },
    { href: '/nurikabe', label: loc === 'ko' ? '누리카베' : 'Nurikabe', color: '#8fe05a' },
  ]} />
);

const article: DevlogArticle = {
  slug: 'fixing-map-steal-clock',
  category: 'making',
  games: ['kenken', 'hitori', 'nurikabe'],
  published: '2026-12-21',
  publishAt: '2026-12-21',
  updated: '2026-12-21',
  ko: {
    meta: {
      title: '시간 안에 풀었는데 "시간 초과" — 켄켄 맵 뺏기 시계 버그를 고친 이야기 | 개발 노트',
      description: '켄켄 맵 뺏기에서 시간 안에 푼 판이 시간 초과로 처리되던 문제를 12월 17일에 고쳤어요. 휴대폰이 백그라운드에서 멈춤 요청을 떨어뜨리면 자리 비운 시간이 기록에 들어가던 이유와, 화면의 시계로 정산하게 바꾼 방법을 정리했어요.',
      keywords: ['켄켄', '맵 뺏기', '논리 퍼즐', '버그 수정', '모바일 백그라운드', '개발 노트'],
    },
    title: '시간 안에 풀었는데 "시간 초과"가 뜬 이유',
    lead: '휴대폰은 화면 밖으로 나간 페이지를 얼려요. 그 사이 보낸 신호는 도착하지 않을 수 있어요.',
    intro: [
      '맵 뺏기는 다른 사람이 차지한 맵을 그 사람의 기록보다 빨리 풀어 빼앗는 챌린지예요. 화면 위쪽에서 남은 시간이 줄어들고, 0이 되기 전에 풀면 성공이에요.',
      '12월 14일, 켄켄 맵 뺏기에서 **"남은 시간 안에 풀었는데 결과는 시간 초과였다"**는 제보가 들어왔어요. 확인해 보니 화면의 시계와 서버의 시계가 서로 다른 시간을 재고 있었어요. 이 글은 왜 그런 일이 생겼는지, 12월 17일에 무엇을 고쳤는지를 정리한 개발 노트예요. 기록을 지키는 장치의 세부 수치와 판정 방법은 일부러 적지 않았어요.',
    ],
    summary: '휴대폰이 백그라운드에서 멈춤·재개 신호를 떨어뜨리자 자리 비운 시간이 기록에 들어갔어요. 서버가 화면의 시계로 정산하게 바꾸고, 결과를 못 받은 성공을 실패로 보이지 않게 고쳤어요.',
    sections: [
      {
        id: 'clock',
        title: '맵 챌린지의 시계는 서버에 있어요',
        blocks: [
          { type: 'p', text: '챌린지 기록은 화면이 아니라 **서버가** 재요. 화면의 시계만 믿으면 고쳐 쓴 시계로 기록을 낼 수 있으니까요. 다만 사람은 판을 풀다가 전화를 받기도 하고, 다른 앱에 다녀오기도 해요. 그래서 12월 4일부터는 **판을 떠나면 시계만 멈추게** 했어요.' },
          { type: 'steps', items: [
            { title: '멈춤', body: '페이지가 화면에서 사라지는 순간, 화면이 "멈춰 주세요" 신호를 서버에 보내요. 지금까지 둔 수도 같이 맡겨서, 다른 기기에서 이어 풀 수도 있어요.' },
            { title: '재개', body: '돌아오면 "다시 시작" 신호를 보내요. 서버는 멈춘 동안의 시간을 기록에서 빼요.' },
            { title: '심장 박동', body: '판이 화면에 있는 동안에는 화면이 일정한 간격으로 "아직 풀고 있어요" 신호를 보내요. 신호마다 **화면의 시계**(판을 연 뒤 실제로 판을 본 시간)가 같이 실려요.' },
          ] },
          { type: 'p', text: '문제는 휴대폰이에요. 화면이 꺼지거나 앱이 뒤로 가면, 휴대폰은 그 페이지를 거의 얼려 버려요. 그때 보낸 신호는 늦게 도착하거나 아예 도착하지 않아요. 그래서 그날 함께, **서버가 받은 신호 사이의 빈 시간을 화면의 시계로 정산하는** 규칙도 들어갔어요. 오랫동안 아무 신호가 없다가 신호가 오면, 그 사이에서 화면이 "판을 봤다"고 말하는 시간만 판 시간으로 치고, 나머지는 자리 비운 시간으로 돌려요.' },
        ],
      },
      {
        id: 'cause',
        title: '무엇이 빠져 있었나',
        blocks: [
          { type: 'p', text: '이번에는 멈춤 신호와 재개 신호가 **둘 다** 서버에 닿지 않았어요. 휴대폰이 백그라운드에서 두 요청을 모두 떨어뜨린 거예요. 서버로서는 판이 한 번도 멈춘 적이 없었어요.' },
          { type: 'p', text: '돌아와서 처음 도착한 신호는 심장 박동이었어요. 그런데 정산 규칙에는 빈틈이 있었어요. 멈춤·재개·완료 신호는 화면의 시계로 정산했지만, **심장 박동만은 "판이 계속 화면에 있었다"는 뜻으로 믿고** 직전 신호 이후의 시간을 전부 판 시간으로 쳤어요. 보통은 맞는 가정이에요. 심장 박동은 판이 화면에 있을 때만 나가니까요. 하지만 멈춤 신호가 사라지면, 그 박동 하나가 자리 비운 시간 전체를 판 시간으로 바꿔 버려요.' },
          { type: 'p', text: '그렇게 서버의 기록이 맵 주인의 기록을 넘었고, 결과 화면은 실패 문구인 "시간 안에 풀지 못했어요"를 보여 줬어요. 화면의 시계로는 시간 안이었는데도요.' },
          { type: 'p', text: '고치면서 하나 더 찾았어요. 서버는 신호가 오가는 데 걸리는 시간을 감안해 판 시간을 조금 넉넉히 쳐 주는데, 이 몫이 늦게 도착한 신호마다 쌓이는 반면 완료 판정에서는 한 번만 감안하고 있었어요. 자리를 여러 번 비운 판일수록 서버의 기록이 화면보다 조금씩 길어질 수 있었던 거예요.' },
        ],
      },
      {
        id: 'fix',
        title: '12월 17일에 고친 것',
        blocks: [
          { type: 'h3', text: '서버' },
          { type: 'list', items: [
            '**심장 박동도 다른 신호처럼 정산해요.** 직전 신호 이후 판 시간은 화면의 시계가 말하는 만큼만, 그리고 실제로 흐른 시간보다 길 수는 없어요. 박동이 제때 이어지는 보통 경우에는 예전과 결과가 같고, 멈춤 신호가 사라진 긴 빈틈만 달라져요. 나머지 시간은 자리 비운 시간으로 따로 남아요.',
            '**넉넉히 쳐 준 몫을 판마다 기록해요.** 신호마다 더해 준 몫을 판에 쌓아 두고, 완료 판정에서 그만큼을 감안해요.',
            '화면의 시계를 보내지 않는 오래된 화면은 예전 방식 그대로 판정해요.',
          ] },
          { type: 'h3', text: '화면' },
          { type: 'figure', node: <CodeFigure file="src/components/logic/LogicGame.tsx" code={RESUME_CODE} />, wide: true },
          { type: 'list', items: [
            '**재개 신호가 멈춤 신호를 끝없이 기다리지 않아요.** 원래는 멈춤 요청이 끝나야 재개를 보냈는데, 얼었던 페이지의 멈춤 요청은 영영 끝나지 않을 수 있어서 재개가 아예 나가지 않았어요. 이제는 잠깐만 기다려요. 멈춤이 재개보다 늦게 도착하면 다음 심장 박동이 정리해요.',
            '**완료를 다시 보낼 때도 화면의 시계를 실어요.** 첫 완료 요청이 실패해 다시 보내는 경우에도 시계가 빠지지 않게 했어요.',
            '**결과를 못 받은 성공은 실패로 보이지 않아요.** 풀이는 서버에 닿았는데 돌아오는 답이 끊긴 경우, 이제 "결과를 받지 못했어요"라고 말하고 랭킹과 기록에서 확인해 달라고 안내해요.',
            '**남은 시간이 0이 되는 바로 그 순간에 푼 판은 성공이에요.** 마지막 수로 판이 풀린 직후 시계가 0을 보는 경우가 있었는데, 이미 푼 판이면 시간 초과로 바꾸지 않아요.',
          ] },
          { type: 'callout', tone: 'note', title: '화면의 시계를 믿어도 될까', text: '화면이 말하는 판 시간은 언제나 **실제로 흐른 시간보다 길 수 없고**, 자리 비운 시간은 따로 남아서 기록을 지키는 다른 검사들이 그대로 봐요. 그 검사들은 이번에 바꾸지 않았어요.' },
        ],
      },
      {
        id: 'all-puzzles',
        title: '켄켄만의 문제가 아니었어요',
        blocks: [
          { type: 'p', text: '제보는 켄켄이었지만, 시계와 신호 처리는 맵 뺏기가 있는 **모든 논리 퍼즐이 같이 쓰는 코드**예요. 그래서 고친 내용은 히토리, 누리카베를 비롯한 다른 논리 퍼즐에도 같은 날 함께 들어갔고, 세 퍼즐의 업데이트 소식에 같은 안내를 올렸어요.' },
          { type: 'p', text: '휴대폰의 백그라운드 동작은 기종과 브라우저마다 달라서, "보낸 신호는 도착한다"는 가정을 하나씩 걷어 내는 중이에요. 같은 일을 겪으셨다면 게임 화면의 버그 제보로 알려 주세요. 이번 수정도 제보 하나에서 시작했어요.' },
        ],
      },
      {
        id: 'try',
        title: '직접 해 보기',
        blocks: [
          { type: 'p', text: '맵 뺏기 도중 잠깐 다른 앱에 다녀와도 괜찮아요. 돌아오면 "자리 비운 동안 시계를 멈춰 뒀어요"라는 안내가 뜨고, 남은 시간은 떠날 때 그대로예요.' },
          { type: 'figure', node: tryIt('ko'), wide: true },
        ],
      },
    ],
    sources: [
      '커밋 42848cb1 (12/17 맵 뺏기 시간 초과 수정), 2f4b69d2 (12/04 판을 떠나면 시계만 멈춤, 놓친 멈춤 정산)',
      '`supabase/migrations/20271227100000_logic_pause_slack.sql` — 심장 박동 정산, 판마다 넉넉히 쳐 준 몫',
      '`src/components/logic/LogicGame.tsx` — 재개 대기, 결과를 못 받은 성공, 0초의 성공',
      '`src/lib/logicChallenge.ts` — 멈춤·재개·심장 박동·완료 요청',
      '기록을 지키는 장치의 수치와 판정 방법, 제보하신 분과 그 판의 정보는 일부러 적지 않았어요.',
    ],
  },
  en: {
    meta: {
      title: 'Solved in time, told "time out" — fixing the KenKen map-steal clock | Devlog',
      description: 'On 17 December we fixed KenKen map steals where a board solved inside the time came back as a time-out. Why time away got counted when a phone dropped the pause request in the background, and how the server now settles the time with the page\'s clock.',
      keywords: ['KenKen', 'map steal', 'logic puzzle', 'bug fix', 'mobile background', 'devlog'],
    },
    title: 'Solved in time, told "time out"',
    lead: 'Phones freeze a page once it leaves the screen. Anything it sends meanwhile may never arrive.',
    intro: [
      'A map steal is the challenge where you take someone\'s map by solving it faster than their record. The time left counts down at the top; solve before it hits zero and the map is yours.',
      'On 14 December a report came in from KenKen map steals: **solved with time left, but the result said time out.** Looking into it, the page\'s clock and the server\'s clock had measured different times. These notes cover why that happened and what was fixed on 17 December. The exact numbers and methods behind the record checks are deliberately left out.',
    ],
    summary: 'A phone dropped the pause and resume signals in the background and the time away went into the record. The server now settles time with the page\'s clock, and a clear whose answer was lost no longer shows as a fail.',
    sections: [
      {
        id: 'clock',
        title: 'The challenge clock lives on the server',
        blocks: [
          { type: 'p', text: 'Challenge records are timed by **the server**, not the page; a page\'s clock alone could be edited. But people answer the phone mid-board, or step into another app. So since 4 December **leaving the board only stops the clock**.' },
          { type: 'steps', items: [
            { title: 'Pause', body: 'The moment the page leaves the screen, it sends a "pause" signal to the server, with the moves so far, so the board can even be carried on from another device.' },
            { title: 'Resume', body: 'Coming back sends "resume". The server takes the paused time out of the record.' },
            { title: 'Heartbeat', body: 'While the board is on screen the page sends "still solving" at a steady interval. Every signal carries **the page\'s clock**: how long the board has actually been in view.' },
          ] },
          { type: 'p', text: 'Phones are the catch. When the screen goes off or the app goes to the background, the phone all but freezes the page, and what it sends arrives late or not at all. So the same day a rule went in for **settling the gaps between signals with the page\'s clock**: after a long silence, only the time the page says it spent on the board counts as board time; the rest is time away.' },
        ],
      },
      {
        id: 'cause',
        title: 'What was missing',
        blocks: [
          { type: 'p', text: 'This time **both** the pause and the resume signal failed to reach the server; the phone dropped both requests in the background. As far as the server knew, the board had never been paused.' },
          { type: 'p', text: 'The first signal to arrive after coming back was a heartbeat, and the settling rule had a gap. Pause, resume and finish were settled with the page\'s clock, but **a heartbeat was trusted to mean "the board was on screen all along"**, so all the time since the previous signal became board time. Usually that is right: heartbeats only go out while the board is on screen. But with the pause signal lost, that one heartbeat turned the whole time away into board time.' },
          { type: 'p', text: 'So the server\'s time passed the holder\'s record, and the result screen showed the fail line, "Time ran out", although the page\'s clock was inside the time.' },
          { type: 'p', text: 'The fix turned up one more thing. The server counts board time a little generously to allow for the trip a signal takes; that allowance added up with every late signal, but the finish check made room for it only once. The more often a board was left, the further the server\'s time could drift above the page\'s.' },
        ],
      },
      {
        id: 'fix',
        title: 'What changed on 17 December',
        blocks: [
          { type: 'h3', text: 'Server' },
          { type: 'list', items: [
            '**A heartbeat is settled like every other signal.** Board time since the last signal is what the page\'s clock says, and never more than the real time that passed. With heartbeats on time the result is the same as before; only a long gap where a pause went missing is settled differently. The rest is kept as time away.',
            '**The generous allowance is recorded per board.** Each signal\'s allowance is added up on the board and the finish check takes it into account.',
            'An older page that sends no clock is settled and judged as before.',
          ] },
          { type: 'h3', text: 'Page' },
          { type: 'figure', node: <CodeFigure file="src/components/logic/LogicGame.tsx" code={RESUME_CODE_EN} />, wide: true },
          { type: 'list', items: [
            '**Resume no longer waits for ever on the pause.** Resume used to go out only once the pause request had finished, and a frozen page\'s pause request may never finish, so resume never went out at all. Now it waits only a moment; a pause that lands after the resume is tidied up by the next heartbeat.',
            '**A retried finish keeps the page\'s clock.** If the first finish request fails and is sent again, the clock is no longer left off.',
            '**A clear whose answer was lost is not shown as a fail.** If the solve reached the server but the reply was cut off, the page now says "No result came back" and asks you to check the ranking and records.',
            '**A board solved the instant the countdown hits zero stands.** The clock could see zero just after the last move solved the board; a solved board is no longer turned into a time-out.',
          ] },
          { type: 'callout', tone: 'note', title: 'Is the page\'s clock safe to trust?', text: 'The board time a page reports **can never be longer than the real time that passed**, and the time away is kept separately, where the other record checks still look at it. Those checks were not changed.' },
        ],
      },
      {
        id: 'all-puzzles',
        title: 'Not just KenKen',
        blocks: [
          { type: 'p', text: 'The report was about KenKen, but the clock and its signals are **code every logic puzzle with map steals shares**. So the fix reached Hitori, Nurikabe and the other logic puzzles the same day, and the three puzzles\' update notes say so.' },
          { type: 'p', text: 'Background behaviour differs between phones and browsers, so we are removing the assumption "a signal sent is a signal received" one place at a time. If something like this happens to you, tell us with the bug report button on the game page. This fix also started from a single report.' },
        ],
      },
      {
        id: 'try',
        title: 'Try it',
        blocks: [
          { type: 'p', text: 'You can step into another app during a map steal. When you come back a note says "Your clock was stopped while you were away", and the time left is where you left it.' },
          { type: 'figure', node: tryIt('en'), wide: true },
        ],
      },
    ],
    sources: [
      'Commits 42848cb1 (12/17 the map-steal time-out fix), 2f4b69d2 (12/04 leaving the board stops the clock; missed pauses settled)',
      '`supabase/migrations/20271227100000_logic_pause_slack.sql` — settling heartbeats; the allowance recorded per board',
      '`src/components/logic/LogicGame.tsx` — the resume wait, a clear with a lost answer, a solve at zero',
      '`src/lib/logicChallenge.ts` — the pause, resume, heartbeat and finish requests',
      'The numbers and methods behind the record checks, and anything about the reporter or their board, are deliberately left out.',
    ],
  },
};

export default article;
