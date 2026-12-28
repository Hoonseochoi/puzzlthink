// OX:실력과운 guide. The rules follow supabase/migrations/…_ox_quiz.sql and src/lib/ox/rules.ts (3 · 4 · 5 · 4 · 4 questions,
// ten seconds each, over at the first wrong answer, questions passed then answering time). No question of the bank is shown
// here: the examples are made up for the guide.
import type { ReactNode } from 'react';
import type { GameGuide } from './types';
import { OxPads, OxStages, oxLevels } from '@/components/oxQuiz/OxShowcase';

const wrap = (n: ReactNode) => <div className="mx-auto w-full max-w-[280px]">{n}</div>;

const guide: GameGuide = {
  game: 'oxQuiz',
  origin: { kind: 'classic' },
  updated: '2026-12-28',
  related: ['threeDoors', 'puzzleHalf', 'puzzleCube', 'nemoCount'],
  ko: {
    meta: {
      title: 'OX:실력과운 하는 법과 공략 — OX 퀴즈에서 멀리 가는 요령 | PUZZLTHINK',
      description: '하루 20문제, 한 문제에 10초인 OX 퀴즈 「OX:실력과운」 하는 법과 공략. 두 번 눌러 확정하는 규칙, 시간을 쓰는 법, 모르는 문제를 어림하는 법, 단계별 요령, 순위와 솔로 정답률 계산을 정리했어요.',
      keywords: ['OX퀴즈', 'OX 퀴즈 공략', '상식 퀴즈', 'OX 퀴즈 잘하는 법', '스피드 퀴즈', '오늘의 퀴즈', '잡학 퀴즈', '실력과 운'],
    },
    title: 'OX:실력과운 하는 법과 공략',
    lead: '앞은 아는 만큼, 뒤는 믿는 만큼. 그래도 찍기에도 요령은 있어요.',
    gamePageTitle: 'OX:실력과운 — 매일 20문제, 10초 OX 퀴즈',
    intro: [
      'OX:실력과운은 **하루에 20문제, 한 문제에 10초**인 OX 퀴즈예요. 쉬운 상식으로 시작해서, 알고 보면 신기한 잡학을 지나, 마지막에는 거의 찍기 대결이 돼요. 틀리면 그날의 도전은 거기까지예요.',
      '문제는 모두에게 똑같이 나와요. 그래서 "나는 14번에서 떨어졌어"라는 말이 통해요. 답을 확정하면 다른 사람들이 무엇을 골랐는지, 왜 그런지도 바로 알려 줘요.',
    ],
    summary: '두 번 눌러 확정하는 규칙, 10초를 쓰는 법, 모르는 문제를 어림하는 법, 순위와 솔로 정답률.',
    sections: [
      { id: 'rules', onGamePage: true, title: '하는 법', blocks: [
        { type: 'steps', items: [
          { title: '한 번 누르면 고르기', body: '문장이 맞으면 O, 틀리면 X예요. 한 번 누르면 **고르기만** 해요. 10초 안에는 몇 번이든 바꿀 수 있어요.', figure: wrap(<OxPads state="pick" words={['맞아요', '아니에요']} />) },
          { title: '한 번 더 누르면 확정', body: '고른 것을 **다시 누르면 확정**이에요. 10초가 지나면 그때 골라 둔 것이 답이 돼요. 아무것도 고르지 않았다면 틀린 것으로 해요.', figure: wrap(<OxPads state="lock" words={['맞아요', '아니에요']} />) },
          { title: '확정하면 다 보여요', body: '정답과 짧은 설명, **다른 사람들이 고른 비율**이 나와요. 비율은 실제로 확정한 답만 세고, 10명이 모여야 보여요.', figure: wrap(<OxPads state="shares" words={['맞아요', '아니에요']} />) },
        ] },
        { type: 'list', items: [
          '**틀리면 그날의 도전은 끝**이에요. 맞히면 단계가 바뀌어도 저절로 이어져요.',
          '정답 화면에는 시간제한이 없어요. 설명을 천천히 읽고 넘어가면 돼요.',
          '**문제가 나온 동안 화면을 나가면 그 판은 무효**예요. 검색 없이 겨루기 위한 규칙이에요. 알림이 잠깐 가리는 정도는 괜찮아요.',
          '연결이 끊기거나 새로고침을 해도 무효가 아니에요. 남은 시간 그대로 이어져요.',
        ] },
      ] },
      { id: 'stages', onGamePage: true, title: '다섯 단계', lead: '뒤로 갈수록 아는 것보다 느끼는 것이 중요해져요.', blocks: [
        { type: 'figure', node: wrap(<OxStages names={oxLevels('ko')} />), caption: '3 · 4 · 5 · 4 · 4문제. 마지막 20번은 다섯 개 중에 하나를 골라요.' },
        { type: 'table', head: ['단계', '번호', '어떤 문제예요?'], rows: [
          ['쉬움', '1–3', '조금만 생각하면 알 수 있는 몸풀기'],
          ['중간', '4–7', '들어 본 것 같은데 정말 그런지는 모르는 이야기'],
          ['어려움', '8–12', '배경지식에 따라 갈리는 이야기. 실력은 여기까지'],
          ['매우 어려움', '13–16', '찾아보지 않으면 알기 어려운 이야기'],
          ['말도 안 됨', '17–20', '감으로 가는 곳. 20번은 5지선다'],
        ] },
      ] },
      { id: 'clock', level: 'beginner', title: '10초를 쓰는 법', lead: '먼저 고르고, 그다음에 생각해요.', blocks: [
        { type: 'cards', items: [
          { title: '일단 하나 골라 두기', body: '문장을 읽자마자 첫 느낌대로 눌러 두세요. 고르지 못하고 끝나면 무조건 틀린 것이지만, 골라 두면 절반은 맞을 수 있어요.' },
          { title: '확실할 때만 바로 확정', body: '순위는 **통과한 문제 수**가 먼저예요. 시간은 같은 곳까지 간 사람끼리만 비교해요. 조금이라도 헷갈리면 10초를 다 쓰는 편이 나아요.' },
          { title: '문장 끝까지 읽기', body: '무엇에 대한 말인지, 누가 했다는 건지 끝까지 보세요. 말장난으로 속이는 문제는 없지만, 앞부분만 보고 누르면 엉뚱한 답을 고르게 돼요.' },
          { title: '바꿀 이유가 생겼을 때만 바꾸기', body: '그냥 불안해서 바꾸는 것과, 새로 떠오른 사실 때문에 바꾸는 것은 달라요. 떠오른 게 없다면 그대로 두세요.' },
        ] },
      ] },
      { id: 'guess', level: 'intermediate', title: '모르는 문제를 어림하는 법', blocks: [
        { type: 'list', items: [
          '**장면을 떠올려 봐요.** "비가 오면 개미집은 물에 잠긴다" 같은 문장이라면(보기로 지어낸 문장이에요) 정말 그럴 때 무슨 일이 생길지 그려 보세요. 앞뒤가 안 맞으면 의심할 만해요.',
          '**"말도 안 돼"는 근거가 아니에요.** 이 게임에는 거짓말 같은데 진짜인 이야기가 많아요. 반대로 그럴듯해서 모두가 믿는 이야기가 틀린 때도 있어요.',
          '**누가 이런 걸 지어냈을까 생각해 봐요.** 아주 구체적이고 엉뚱한 이야기는 지어내기가 더 어려워요.',
          '**널리 퍼진 "상식"을 한 번 더 의심해요.** 다들 아는 이야기가 문제로 나왔다면 이유가 있을지도 몰라요.',
          'O와 X는 전체로 보면 거의 반반이에요. 하지만 앞에서 O가 많이 나왔다고 다음이 X가 되지는 않아요.',
        ] },
        { type: 'callout', tone: 'note', title: '반반이면 얼마나 갈 수 있을까요', text: '순전히 찍어서 17번부터 19번까지 넘을 확률은 8분의 1, 20번까지 맞힐 확률은 40분의 1이에요. 거기까지 갔다면 충분히 자랑해도 돼요.' },
      ] },
      { id: 'ranking', title: '순위와 아이콘', blocks: [
        { type: 'list', items: [
          '한국 시간으로 매일 0시에 새 문제 20개가 열려요. 순위에 오르는 도전은 **로그인하고 하루에 한 번**이에요.',
          '**더 많이 통과한 사람**이 위예요. 같으면 답하는 데 걸린 시간을 모두 더해 짧은 사람이 위예요.',
          '**누적 순위**도 있어요. 하루 순위 1등은 10점, 2등은 9점, 이렇게 10등은 1점을 받고, 모든 날의 점수를 더해 겨뤄요. 점수는 그날이 끝난 뒤에 더해져요. 날짜별 순위는 「지난 기록」에서 볼 수 있어요.',
          '맞힐 때마다 오늘 몇 명을 제쳤는지 나와요. 실제로 도전한 사람만 세요.',
          '12번까지 통과하면 「실력 증명」, 16번까지는 「운명의 눈」, 20문제를 모두 통과하면 「지식왕」, 그날 1등은 「오늘의 장원」 아이콘을 받아요. 모두 계속 가질 수 있어요.',
        ] },
        { type: 'h3', text: '솔로: 정답률 대결' },
        { type: 'list', items: [
          '오늘의 도전과는 다른 문제가 난이도와 순서를 섞어 나와요. **틀려도 끝나지 않고**, 같은 문제는 한 번만 나와요.',
          '정해진 수(보통 20문제) 이상 풀면 순위에 올라요. 점수는 **정답률 + 문제수 가점**이에요. 가점은 10문제마다 1%, 최대 5%이고 합계는 100%를 넘지 않아요. 같으면 많이 푼 사람, 그다음은 빨리 답한 사람이 위예요.',
          '문제가 나온 동안 화면을 나가면 그 문제만 틀린 것이 되고, 나머지 기록은 그대로예요.',
          '솔로에서 50문제를 맞히면 「걸어 다니는 백과」 아이콘을 받아요.',
        ] },
      ] },
      { id: 'facts', title: '문제는 어떻게 만드나요?', blocks: [
        { type: 'p', text: '모든 문제는 **출처를 직접 열어 확인한 이야기**만 써요. 어려운 단계부터는 서로 다른 출처가 둘 이상 있어야 하고, 만든 사람과 다른 쪽에서 정답을 보지 않고 한 번 더 확인해요. 전문가끼리 의견이 갈리거나 금방 바뀔 수 있는 이야기는 빼요.' },
        { type: 'p', text: '그래도 이상한 문제를 만나면 정답 화면의 「문제가 이상해요」를 눌러 주세요. 문제가 잘못된 것으로 확인되면 그 문제를 모두에게 무효로 하고 순위를 다시 계산해요.' },
      ] },
    ],
    faq: [
      { q: '로그인하지 않아도 할 수 있나요?', a: '네. 지난 날의 퀴즈와 연습 문제는 로그인 없이 몇 번이든 풀 수 있어요. 오늘의 도전, 솔로, 순위, 아이콘은 로그인이 필요해요.' },
      { q: '하다가 전화가 오면 무효인가요?', a: '문제가 나온 동안 화면을 1초 넘게 벗어나면 무효가 돼요. 정답 화면에서는 얼마든지 쉬어도 괜찮으니, 전화는 그때 받는 것이 안전해요.' },
      { q: '새로고침하면 시간이 다시 시작되나요?', a: '아니요. 시간은 서버가 재요. 다시 들어오면 남은 시간 그대로 이어지고, 이미 지났다면 그때 골라 둔 것이 답이 돼요.' },
      { q: '밤 12시를 넘기면 어떻게 돼요?', a: '하던 도전은 날짜가 바뀐 뒤에도 잠시 이어서 할 수 있어요. 기록은 시작한 날의 순위에 올라가요.' },
      { q: '지난 퀴즈를 풀면 순위에 올라가나요?', a: '아니요. 지난 퀴즈와 연습은 순위 없이 즐기는 곳이라, 틀려도 20번까지 계속 갈 수 있어요.' },
    ],
    cta: { title: '오늘은 몇 번까지 갈 수 있을까요?', body: '한 문제에 10초, 하루에 한 번. 틀리면 거기서 끝나요.', button: 'OX:실력과운 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play OX: Skill & Luck — tips for a true-or-false quiz | PUZZLTHINK',
      description: 'How to play OX: Skill & Luck, the daily true-or-false quiz with ten seconds a question: tapping twice to lock, using the clock, guessing well when you do not know, what each stage is like, and how the daily and solo rankings work.',
      keywords: ['true or false quiz tips', 'daily trivia quiz', 'OX quiz', 'how to guess true or false', 'speed quiz', 'general knowledge quiz', 'useless facts'],
    },
    title: 'How to play OX: Skill & Luck',
    lead: 'What you know carries you through the first half. After that, even guessing has its craft.',
    gamePageTitle: 'OX: Skill & Luck — 20 true-or-false questions a day',
    intro: [
      'OX: Skill & Luck is a true-or-false quiz with **twenty questions a day and ten seconds for each**. It opens with things most people know, wanders into facts that sound made up, and ends close to a coin toss. One wrong answer and the day is over.',
      'Everybody gets the same questions, so "I fell at No. 14" means something to your friends. Once you lock an answer you see what the others chose, and the story behind it.',
    ],
    summary: 'Tapping twice to lock, using the ten seconds, guessing well, and how the daily and solo rankings work.',
    sections: [
      { id: 'rules', onGamePage: true, title: 'How it works', blocks: [
        { type: 'steps', items: [
          { title: 'The first tap chooses', body: 'O if the sentence is true, X if it is not. One tap **only chooses**. Change it as often as you like within the ten seconds.', figure: wrap(<OxPads state="pick" words={['True', 'False']} />) },
          { title: 'The second tap locks', body: '**Tap your choice again to lock it.** When the ten seconds are up, whatever is chosen becomes your answer. With nothing chosen, it counts as wrong.', figure: wrap(<OxPads state="lock" words={['True', 'False']} />) },
          { title: 'Then you see it all', body: 'The right answer, a short story, and **how the others chose**. Shares count only answers that were really locked, and show from ten people on.', figure: wrap(<OxPads state="shares" words={['True', 'False']} />) },
        ] },
        { type: 'list', items: [
          '**A wrong answer ends the day\'s run.** After a right one it goes on by itself, from stage to stage.',
          'The answer screen has no clock. Read the story and move on when you like.',
          '**Leave the screen while a question is running and the run is void.** That keeps it a game without looking things up. A notification that covers the screen for a moment is fine.',
          'A dropped connection or a reload does not void anything: you go on with the time that is left.',
        ] },
      ] },
      { id: 'stages', onGamePage: true, title: 'The five stages', lead: 'The further you get, the less it is about knowing.', blocks: [
        { type: 'figure', node: wrap(<OxStages names={oxLevels('en')} />), caption: '3 · 4 · 5 · 4 · 4 questions. The last one, No. 20, is a choice of five.' },
        { type: 'table', head: ['Stage', 'No.', 'What is it like?'], rows: [
          ['Easy', '1–3', 'A warm-up you can reason out'],
          ['Medium', '4–7', 'Things you have heard, but are they true?'],
          ['Hard', '8–12', 'Depends on what you happen to know. Skill ends here'],
          ['Very hard', '13–16', 'Hard to know without looking it up'],
          ['Beyond reason', '17–20', 'Gut feeling. No. 20 is one of five'],
        ] },
      ] },
      { id: 'clock', level: 'beginner', title: 'Using the ten seconds', lead: 'Choose first, think second.', blocks: [
        { type: 'cards', items: [
          { title: 'Always have something chosen', body: 'Tap your first impression as soon as you have read the sentence. Nothing chosen is always wrong; something chosen is right about half the time.' },
          { title: 'Lock early only when sure', body: 'The ranking looks at **how many you passed** first. Time only separates people who got equally far. If in doubt, use all ten seconds.' },
          { title: 'Read to the end', body: 'Look at what is being claimed, and about whom. There are no trick wordings here, but half a sentence can still send you the wrong way.' },
          { title: 'Change for a reason', body: 'Changing because you are nervous is not the same as changing because something came to mind. If nothing did, leave it.' },
        ] },
      ] },
      { id: 'guess', level: 'intermediate', title: 'Guessing well', blocks: [
        { type: 'list', items: [
          '**Picture it.** Take a sentence like "ant nests flood whenever it rains" (made up for this page). What would really happen? If the picture falls apart, be suspicious.',
          '**"That cannot be" is not a reason.** Many facts here sound invented and are true. And some that everybody believes are not.',
          '**Who would make this up?** Very specific, very odd details are harder to invent than plain ones.',
          '**Doubt what everybody knows.** If a well-known "fact" turned up as a question, there may be a reason.',
          'Over many questions O and X come out about even. But a run of Os does not make the next one an X.',
        ] },
        { type: 'callout', tone: 'note', title: 'How far does pure guessing go?', text: 'Tossing a coin takes you through No. 17 to 19 one time in eight, and through No. 20 as well one time in forty. If you got there, you have earned the bragging.' },
      ] },
      { id: 'ranking', title: 'Rankings and icons', blocks: [
        { type: 'list', items: [
          'Twenty new questions open at midnight in Korea. The ranked run needs an account and is **once a day**.',
          '**More questions passed** ranks higher. On a tie, the shorter total answering time wins.',
          'There is an **all-time ranking** too. Each day, 1st place earns 10 points, 2nd earns 9, and so on down to 1 point for 10th, and the points of every day add up. They are added once the day is over. Past days has the ranking of each day.',
          'After every right answer you see how many of today\'s players are behind you. Only people who really played are counted.',
          'Pass No. 12 for Proven Skill, No. 16 for the Eye of Fate, all twenty for King of Knowledge, and finish a day in 1st place for Top of the Day. All are yours to keep.',
        ] },
        { type: 'h3', text: 'Solo: a contest of accuracy' },
        { type: 'list', items: [
          'Different questions from the daily ones, with levels and order all mixed up. **A wrong answer ends nothing**, and no question comes twice.',
          'After a set number of answers (normally 20) you enter the ranking. Your score is **accuracy plus a bonus**: 1% for every 10 questions, 5% at most, and never above 100% in all. On a tie, more answers win, then less time.',
          'Leave the screen while a question is running and only that question counts as wrong.',
          'Fifty right answers in solo earn the Walking Encyclopedia icon.',
        ] },
      ] },
      { id: 'facts', title: 'Where the questions come from', blocks: [
        { type: 'p', text: 'Every question rests on **a source that was opened and read**. From the hard stages on it takes at least two independent ones, and each answer is checked once more without seeing the first verdict. Claims that experts dispute, or that may soon change, are left out.' },
        { type: 'p', text: 'If one still looks wrong to you, press "Something is off" on the answer screen. A question that turns out to be bad is voided for everybody, and the ranking is worked out again.' },
      ] },
    ],
    faq: [
      { q: 'Can I play without signing in?', a: 'Yes. Quizzes of past days and the practice set are open to everyone, as often as you like. The daily run, solo, the rankings and the icons need an account.' },
      { q: 'Is my run void if the phone rings?', a: 'If the screen is left for more than about a second while a question is running, yes. On the answer screens you can rest as long as you like, so take the call there.' },
      { q: 'Does a reload restart the clock?', a: 'No. The server keeps the time. You come back to what is left, and if it has run out, whatever was chosen is your answer.' },
      { q: 'What happens at midnight?', a: 'A run in progress can go on for a while after the day changes. It counts for the day it was started.' },
      { q: 'Do past quizzes count for the ranking?', a: 'No. Past quizzes and practice are unranked, and a wrong answer there does not stop you: you can go all the way to No. 20.' },
    ],
    cta: { title: 'How far will you get today?', body: 'Ten seconds a question, once a day. One miss and it is over.', button: 'Play OX: Skill & Luck' },
  },
};
export default guide;
