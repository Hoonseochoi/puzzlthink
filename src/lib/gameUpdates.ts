import { GALAXY_FROM } from './season';
import { ArrowUp, BellRing, Languages, CalendarDays, Play, Camera, GraduationCap, Lightbulb, Maximize2, Bot, MessageCircle, Coins, DoorOpen, Crosshair, Crown, Flame, History, MousePointerClick, PenLine, Scale, MessageSquareText, Settings2, Share2, ShieldCheck, Sparkles, Swords, Timer, TreePine, Trophy, Undo2, Users, Wrench, Save, Percent, Eye, FastForward, Hand, Orbit, Smartphone, Map as MapIcon, Gavel, Target, Music2, Palette, LayoutGrid, type LucideIcon } from 'lucide-react';
import { PUZZLE_PAY, puzzleDayCap } from './puzzlePiece';

// Update notes for players: the "업데이트" badge in a game's header opens these (src/components/GameUpdates.tsx).
//
// HOW TO ADD ONE (every session that ships a change players will notice):
//   - Put the new entry FIRST in that game's `items` (newest first), date as 'MM/DD' in KST.
//   - Korean and English, short: `title` says what changed in one line, `desc` says how it plays now (1–2 sentences).
//   - Only what players see or feel: rules, AI, modes, controls, fixes of bugs they hit. Not refactors, SEO, ids.
//   - A change undone the same day: edit or drop its entry instead of adding a second one.
//   - A game's first entry: add the game here and put <GameUpdates game="…" /> in its header(s), before <BugReport />.
//     The game's entry screen shows its newest notes by itself (GameUpdatesSection, keyed by the same id).
//   - A change to every friend/open room at once (the shared room code): add it to ROOM_NOTES at the bottom instead.

export type GameUpdate = {
  date: string; // 'MM/DD'
  /** Not shown before this moment (ms), for a change that starts by itself later than its deploy (GameUpdates.tsx). */
  from?: number;
  icon: LucideIcon;
  ko: { title: string; desc: string };
  en: { title: string; desc: string };
};
export type GameUpdateLog = {
  name: { ko: string; en: string };
  /** Optional line under the list (e.g. thanks for the feedback the changes came from). */
  note?: { ko: string; en: string };
  items: GameUpdate[]; // newest first
};

/** The notes began in November 2026, so 'MM/DD' before November is 2027: '01/01' comes after '12/31'. (By November 2027 a date needs its year.) */
const dateKey = (d: string) => `${d < '11' ? 1 : 0}/${d}`;
const newestFirst = (a: GameUpdate, b: GameUpdate) => dateKey(b.date).localeCompare(dateKey(a.date));

export const GAME_UPDATES: Record<string, GameUpdateLog> = {
  'puzzle-stage': {
    name: { ko: '퍼즐스테이지', en: 'PUZZLSTAGE' },
    items: [
      {
        date: '01/02', icon: Palette,
        ko: { title: '특수 세트 네 벌이 나왔어요', desc: '별무리, 백자, 용암, 프리즘 다이아예요. 어려움에서 A 이상 받은 음반이 1장, 3장, 5장, 10장이 되면 노트, 노트패드, 콤보 글자가 한 벌로 열려요. 이미 채우셨다면 지금 작업실에서 바로 끼고, 마음대로 섞을 수 있어요.' },
        en: { title: 'Four special sets', desc: 'Star Cluster, White Porcelain, Lava and Prism Diamond. Get an A or better on Hard on 1, 3, 5 and 10 albums, and the notes, pads and combo digits of a set unlock together. If you are already there, they are waiting in the Studio, and you can mix the parts freely.' },
      },
      {
        date: '01/02', icon: Music2,
        ko: { title: '신곡 세 곡이 한꺼번에 나왔어요', desc: '172 BPM 아이돌 록 「운명의 종이 울린다」, 벚꽃 밤을 달리는 124 BPM 댄스 록 「너와 나의 랩소디」, 별이 쏟아지는 꽃밭에서 부르는 120 BPM 감성 록 「별가루의 약속」이에요. 셋 다 어려움은 돌 4개이고, A 이상을 받으면 곡마다 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'Three new songs at once', desc: '“Bell of Destiny” is arena-sized idol rock at 172 BPM, “Our Rhapsody” is dance rock at 124 BPM for a night of cherry blossoms, and “Stardust Promise” is lyrical rock at 120 BPM, sung in a field of lilies under falling stars. Hard is four stones on all three, and an A or better there opens each song’s own icon and stage skin.' },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '돌 4개 어려움이 더 촘촘해졌어요', desc: '「Our Galaxy」 어려움을 기준으로, 그보다 쉬웠던 여덟 곡의 어려움에 노트를 더 채웠어요. 노래에서 들리는 소리를 더 많이 치게 돼요. 지금까지의 기록과 랭킹은 그대로 이어져요.' },
        en: { title: 'Four-stone Hard stages are fuller', desc: 'Hard on “Our Galaxy” is now the measure for four stones, so the eight songs that were easier than it got more notes: you play more of what you hear. Your records and the rankings carry on as they are.' },
      },
      {
        date: '01/01', icon: Swords,
        ko: { title: '친구랑 1:1 대결이 열렸어요', desc: '같은 노래를 동시에 치면서 점수로 서로 밀어내요. 피버에는 더 빠르게 밀어내요. 링크 하나면 로그인 없이 바로 붙고, 둘 다 로그인하면 기록실의 친구대전 랭킹에 승점이 쌓여요. 공유 버튼도 화면마다 생겼어요.' },
        en: { title: '1:1 duels with a friend', desc: 'Play the same song at once and push each other back with your score, faster in a fever. One link is enough, no sign-in needed. When you are both signed in, wins earn points in the new duel ranking in Records. Every screen has a share button now, too.' },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '신곡 「선라이트」가 나왔어요', desc: '햇살 좋은 거리를 걷는 듯한 110 BPM 댄스 팝이에요. 2절에서는 엇박이 앞으로 나와서 리듬이 확 바뀌어요. 어려움은 16분까지 채운 돌 4개이고, A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New song: “Sunlight”', desc: 'Sunny dance pop at 110 BPM, like a walk down a bright street. The second verse turns the rhythm around with offbeats up front. Hard is four stones, filled in to the sixteenths, and an A or better there opens its own icon and stage skin.' },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '신곡 「골든 플로어」가 나왔어요', desc: '미러볼 아래에서 추는 111 BPM 펑키 디스코 팝이에요. 가볍게 몸을 풀다가 베이스가 들어오면 본격적으로 달려요. 어려움은 드럼 사이의 16분까지 채운 돌 4개이고, A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New song: “Golden Floor”', desc: 'Funky disco pop at 111 BPM under a mirror ball. It warms up lightly, then takes off when the bass comes in. Hard is four stones, with the sixteenths between the drums filled in, and an A or better there opens its own icon and stage skin.' },
      },
      {
        date: '01/01', icon: ArrowUp,
        ko: { title: '콤보 숫자를 위로 옮겼어요', desc: '내려오는 노트를 읽을 때 방해되지 않게, 콤보와 판정 글자가 화면 맨 위쪽에 조금 더 작게 나와요.' },
        en: { title: 'The combo moved up', desc: 'The combo and the judgement word now sit near the top, a little smaller, so they stay out of the way while you read the notes.' },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '신곡 「푸른 하늘로 달려」가 나왔어요', desc: '시작하자마자 후렴으로 달려 나가는 186 BPM J팝 걸밴드 록이에요. 원래 제목은 「青い空へ走れ」예요. 어려움은 기타와 드럼을 따라 반 박을 쉴 틈 없이 치는 돌 4개이고, A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New song: “Run to the Blue Sky”', desc: 'J-pop girl band rock at 186 BPM that opens right on the chorus. Its original title is 「青い空へ走れ」. Hard is four stones of steady eighth notes on guitar and drums, and an A or better there opens its own icon and stage skin.' },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '신곡 「Clever Fool」이 나왔어요', desc: '윙크 한 번으로 시작하는 120 BPM 펑키 재즈 팝이에요. 16분이 살짝 늦게 튀는 스윙 리듬이라 몸이 먼저 움직여요. 어려움은 돌 4개이고, A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New song: “Clever Fool”', desc: 'Funky jazz pop at 120 BPM that opens with a wink, with sixteenths that swing a little late. Hard is four stones, and an A or better there opens its own icon and stage skin.' },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '신곡 「너만 보여」가 나왔어요', desc: '벚꽃 핀 카페에서 흐르는 느긋한 재지 팝 R&B예요. 빠르기가 살짝 밀고 당기는 곡이라 노트와 박자 선도 드럼을 그대로 따라가요. 어려움도 돌 3개라 편하게 칠 수 있고, A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요. 새 음반은 이제 선반 맨 앞에 있어요.' },
        en: { title: 'New song: “Only You”', desc: 'Easygoing jazzy pop R&B from a café under the cherry blossoms. Its tempo leans back and forth a little, and the notes follow the drums as they do. Even Hard is only three stones, and an A or better there opens its own icon and stage skin. New albums now come first on the shelf.' },
      },
      {
        date: '12/30', icon: Sparkles,
        ko: { title: 'GREAT까지 다 인정해서 등급이 후해졌어요', desc: '이제 GREAT도 PERFECT처럼 정확도 100%로 쳐서 S와 A가 더 잘 나와요. 점수와 순위는 그대로예요. 로그인하고 친 예전 기록도 새 기준으로 다시 매겼고, 새로 닿은 보상도 열어 뒀어요.' },
        en: { title: 'Kinder grades: a GREAT now counts in full', desc: 'A GREAT is now worth 100% accuracy, the same as a PERFECT, so S and A come more easily. Scores and rankings stay as they were. Past runs played signed in are graded again, and any rewards they now reach are open.' },
      },
      {
        date: '12/29', icon: Hand,
        ko: { title: '음반을 아래로 끌면 전체 음반이 펼쳐져요', desc: '첫 화면의 음반을 아래로 끌어내리면 모든 음반이 한눈에 펼쳐지고, 누르면 바로 그 음반으로 가요. PC에서는 음반 아래 「전체 보기」를 누르면 돼요. 고른 난이도의 돌 개수와 내 등급도 같이 보여요.' },
        en: { title: 'Pull an album down to see them all', desc: 'Drag the album on the first screen downwards and every album spreads out; tap one to go straight to it. On a computer, press “All” under the album. Each one shows its difficulty and your grade.' },
      },
      {
        date: '12/29', icon: Music2,
        ko: { title: '신곡 「The Duel」이 나왔어요', desc: '붉은 활과 푸른 활이 맞붙는 172 BPM 바이올린 곡이에요. 두 바이올린이 주고받는 곳에서는 왼손과 오른손도 번갈아 바빠져요. 어려움에서 A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New song: “The Duel”', desc: 'A crimson bow against a silver one: a 172 BPM violin battle. Where the two violins trade phrases, your left and right hands take turns too. An A or better on Hard opens its own icon and stage skin.' },
      },
      {
        date: '12/29', icon: Music2,
        ko: { title: '신곡 「Glass Violin」이 나왔어요', desc: '달빛 아래 금이 간 유리 바이올린, 160 BPM으로 몰아치는 바이올린 곡이에요. 쉬움 · 중간 · 어려움으로 칠 수 있고, 어려움에서 A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New song: “Glass Violin”', desc: 'A cracked glass violin under the moon: a violin piece that races along at 160 BPM, in Easy, Normal and Hard. An A or better on Hard opens its own icon and stage skin.' },
      },
      {
        date: '12/29', icon: Hand,
        ko: { title: '어려움에서 옆으로 미는 노트를 줄였어요', desc: '휴대폰에서 치기 어렵다는 의견을 듣고, 어려움의 미는 노트를 전체의 3분의 1 정도만 남기고 치는 노트와 길게 누르는 노트로 바꿨어요. 노트 수와 박자, 지금까지의 순위와 기록은 그대로예요.' },
        en: { title: 'Fewer sideways notes on Hard', desc: 'They were tough on a phone, so only about a third of the sideways notes on Hard remain; the rest are now plain taps and holds. The note count, the rhythm, the rankings and your records all stay the same.' },
      },
      {
        date: '12/29', icon: Wrench,
        ko: { title: '다시 칠 때 무대가 비어 보이던 문제를 고쳤어요', desc: '한 번 친 곡을 이어서 다시 열면 노트와 레일 없이 배경만 나오고 멈추는 일이 있었어요. 이제 몇 번을 다시 쳐도 바로 시작돼요. 불편을 드려 죄송해요.' },
        en: { title: 'Fixed an empty stage when playing again', desc: 'Opening a song a second time could show only the background, with no notes or lanes. You can now replay as often as you like. Sorry for the trouble.' },
      },
      {
        date: '12/29', icon: BellRing,
        ko: { title: '1위와 풀콤보 소식이 퍼즐띵 전체에 떠요', desc: '어려움에서 곡 1위나 종합 1위에 오르거나, 풀콤보나 S를 처음 달성하면 화면 맨 위 알림과 메인의 새 소식에 닉네임이 나와요. 명예의 전당에서 이름을 숨긴 분은 나오지 않아요.' },
        en: { title: 'New #1s and full combos are now site news', desc: 'On Hard, taking #1 on a song or overall, your first full combo or your first S shows your nickname in the alert at the top of every page and in the news on the home page. Players who hide their name from the Hall of Fame are never shown.' },
      },
      {
        date: '12/29', icon: Music2,
        ko: { title: '첫 참여곡 「눈부신 빛을 타고」가 나왔어요', desc: '클로버🍀님이 보내 주신 첫 번째 참여곡이에요. 눈밭을 달리는 140 BPM 겨울 댄스 팝을 쉬움 · 중간 · 어려움으로 칠 수 있고, 어려움에서 A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요. 여러분이 만든 노래도 보내 주세요.' },
        en: { title: 'First player song: “Ride the Light”', desc: 'The very first song sent in by a player, 클로버🍀: a 140 BPM winter dance pop run through the snow, in Easy, Normal and Hard. An A or better on Hard opens its own icon and stage skin. Send in a song of your own, too.' },
      },
      {
        date: '12/29', icon: Music2,
        ko: { title: '새 음반 「Knock Knock」이 나왔어요', desc: '문을 똑똑 두드리는 100 BPM 걸그룹 댄스 팝이에요. 어려움도 옆으로 미는 노트를 줄여서 박자를 타며 두드리기 좋고, 어려움에서 A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요. 난이도는 쉬움부터 돌 1 · 2 · 3개로, 지금 있는 음반 중 가장 편해요.' },
        en: { title: 'New album: “Knock Knock”', desc: 'A 100 BPM girl-group dance pop song that comes knocking at your door. Even Hard has only a few sideways notes, so just tap along to the groove; an A or better on Hard opens its own icon and stage skin. At 1, 2 and 3 stones, it is the gentlest album so far.' },
      },
      {
        date: '12/29', icon: Music2,
        ko: { title: '새 음반 「Stage Never End」가 나왔어요', desc: '드럼과 기타가 끝까지 달리는 184 BPM 걸스 록 밴드 곡이에요. 쉬움 · 중간 · 어려움 모두 칠 수 있고, 어려움에서 A 이상을 받으면 전용 아이콘과 무대 스킨이 열려요.' },
        en: { title: 'New album: “Stage Never End”', desc: 'A 184 BPM girls’ band rock song where the drums and guitars never let up. Play it in Easy, Normal and Hard; an A or better on Hard opens its own icon and stage skin.' },
      },
      {
        date: '12/29', icon: Play,
        ko: { title: '인기차트에서 바로 미리 들어요', desc: '인기차트에서 앨범아트를 누르면 그 노래를 미리 들을 수 있어요. 옆의 제목을 누르면 STAGE에서 그 음반이 나와요.' },
        en: { title: 'Listen right in the Chart', desc: 'Tap an album cover in the Chart to hear a preview. Tap the title next to it to open that album on STAGE.' },
      },
      {
        date: '12/29', icon: Music2,
        ko: { title: '퍼즐스테이지가 열렸어요', desc: '노래에 맞춰 바둑알을 치고, 누르고, 튕기는 리듬게임이에요. 음반마다 쉬움 · 중간 · 어려움이 있고, 잘 칠수록 작업실에 무대 스킨과 노트가 열려요. 로그인하고 치면 순위에도 올라가요. 여러분이 만든 노래도 받아요.' },
        en: { title: 'PUZZLSTAGE is open', desc: 'A rhythm game where you tap, hold and flick go stones to the music. Every album comes in Easy, Normal and Hard, and playing well opens stage skins and notes in the Studio. Play signed in to join the rankings, and send in a song of your own, too.' },
      },
    ],
  },
  ox_quiz: {
    name: { ko: 'OX:실력과운', en: 'OX: Skill & Luck' },
    items: [
      {
        date: '12/28', icon: Trophy,
        ko: { title: '누적 순위와 날짜별 지난 기록', desc: '하루 순위 1등은 10점, 10등은 1점을 받고 날마다 더해져요. 첫날인 12월 28일 순위부터 들어가요. 순위 칸에서 「누적」과 「지난 기록」을 볼 수 있어요.' },
        en: { title: 'All-time ranking and past days', desc: 'Each day, 1st place earns 10 points and 10th earns 1, and they add up day after day, starting with 28 December. Open All-time or Past days in the ranking card.' },
      },
      {
        date: '12/28', icon: Percent,
        ko: { title: '솔로 순위에 문제수 가점이 생기고, 20문제부터 올라요', desc: '이제 정답률에 문제수 가점을 더해 겨뤄요. 10문제마다 1%, 최대 5%까지 더해지고 합계는 100%를 넘지 않아요. 순위에 오르는 기준도 50문제에서 20문제로 내렸어요.' },
        en: { title: 'A bonus for answering more in solo, and the ranking opens at 20', desc: 'Solo is now ranked by accuracy plus a bonus: 1% for every 10 questions, up to 5%, and never above 100% in all. You now enter the ranking after 20 questions instead of 50.' },
      },
      {
        date: '12/28', icon: Sparkles,
        ko: { title: '솔로에 새 문제 302개가 들어왔어요', desc: '솔로 문제가 142개에서 444개로 늘었어요. 다 풀었던 분도 이어서 풀 수 있어요.' },
        en: { title: '302 new questions in solo', desc: 'Solo has grown from 142 questions to 444. If you had finished them all, you can carry on from where you were.' },
      },
      {
        date: '12/28', icon: Music2,
        ko: { title: '배경음악이 생겼어요', desc: '문제가 나오면 10초에 맞춰 점점 조여 오는 음악이, 첫 화면과 정답 화면에는 잔잔한 음악이 흘러요. 위쪽 음표 버튼으로 끄고 켤 수 있고, 한 번 끄면 배경음악이 있는 다른 게임에서도 꺼져 있어요. 음악: AI 생성 (Google Gemini)' },
        en: { title: 'Background music', desc: 'A piece that tightens with the ten seconds while a question runs, and a calm one on the start screen and the answer cards. The note button at the top turns it off or on, and off stays off in the other games with music. Music: AI-generated (Google Gemini)' },
      },
      {
        date: '12/28', icon: Sparkles,
        ko: { title: 'OX:실력과운이 열렸어요', desc: '한 문제에 10초, 매일 모두에게 같은 20문제. 쉬운 상식에서 시작해 믿기 힘든 잡학까지, 틀리면 거기서 끝나요. 정답률로 겨루는 솔로와 로그인 없이 푸는 지난 퀴즈도 있어요.' },
        en: { title: 'OX: Skill & Luck is open', desc: 'Ten seconds a question, the same twenty for everybody each day. From common knowledge to facts too odd to believe, and one miss ends it. There is a solo mode ranked by accuracy, and past quizzes with no sign-in.' },
      },
    ],
  },
  puzzle_half: {
    name: { ko: '퍼즐하프', en: 'Puzzle Half' },
    items: [
      {
        date: '12/28', icon: Trophy,
        ko: { title: '오늘의 하프 누적 순위와 지난 기록', desc: '하루 순위 1등은 10점, 10등은 1점을 받고 날마다 더해져요. 첫날인 12월 27일 순위부터 들어갔어요. 순위 칸에서 「누적」과 날짜별 「지난 기록」을 볼 수 있어요.' },
        en: { title: "All-time ranking and past days for Today's Halves", desc: 'Each day, 1st place earns 10 points and 10th earns 1, and they add up day after day, starting with 27 December. Open All-time or Past days in the ranking card.' },
      },
      {
        date: '12/28', icon: Flame,
        ko: { title: '솔로에 새 도형 514개, HELL 도형도 섞여 나와요', desc: '세상의 신기한 물건, 생물, 영어 단어까지 새 도형이 솔로에 더해졌어요. 자르면 속이 보여요. 그중 10개는 절대 반으로 안 잘릴 것 같은 HELL 도형이에요. 하나라도 50.0 : 50.0으로 자르면 「찬란한 반반」 아이콘을 받아요.' },
        en: { title: '514 new Solo shapes, HELL shapes among them', desc: 'Strange things, creatures and even words have joined Solo, and a cut now shows what is inside. Ten of them are HELL shapes that refuse to be halved: cut any of them at 50.0 : 50.0 to earn the Radiant Half icon.' },
      },
      {
        date: '12/28', icon: Sparkles,
        ko: { title: '솔로에서도 「정확히 반」 아이콘을 받아요', desc: '솔로에서 어려움이나 매우 어려움 도형을 50.0 : 50.0으로 자르면 「정확히 반」 아이콘을 받아요. 전에 이미 성공한 분들께도 드렸어요.' },
        en: { title: 'Earn Exactly Half in Solo too', desc: 'Cut a Hard or Very hard shape at 50.0 : 50.0 in Solo and the Exactly Half icon is yours. Everyone who had already done it has received it.' },
      },
      {
        date: '12/27', icon: Sparkles,
        ko: { title: '솔로에서 다음 상대가 보여요', desc: '도형을 자를 때마다 현재 순위와 바로 위 상대, 남은 차이가 나와요. 언제든 「나가기」를 눌러도 저장돼요. 오늘의 하프는 다 자르면 현재 등수가 먼저 나오고, 친구에게 바로 보낼 수 있어요.' },
        en: { title: 'See your next rival in Solo', desc: "Every cut now shows your place, the player right above you and the gap. Leave any time and it is all saved. Today's Halves ends with your current place and buttons to dare your friends." },
      },
      {
        date: '12/27', icon: Sparkles,
        ko: { title: '퍼즐하프가 열렸어요', desc: '도형을 딱 한 번 잘라 양쪽 넓이를 50 : 50에 가깝게 맞춰요. 매일 모두에게 같은 도형 10개로 겨루고, 솔로에서는 도형 500여 개를 무작위로 하나씩 깨요. 연습은 로그인 없이 돼요.' },
        en: { title: 'Puzzle Half is open', desc: 'Cut a shape once and get the two sides as close to 50 : 50 as you can. Compete on the same ten shapes each day, or clear 500+ shapes one by one in Solo. Practice needs no sign-in.' },
      },
    ],
  },
  paint_it: {
    name: { ko: 'Paint it', en: 'Paint it' },
    items: [
      {
        date: '01/01', icon: Sparkles,
        ko: { title: 'Paint it이 열렸어요', desc: '한 번 밀면 쭉 미끄러지며 지나간 칸이 모두 칠해져요. 매일 33개의 별을 은하로 완성하고, 가장 빨리 칠한 사람이 별의 주인이 돼요. 산타의 빙판 배달 자리에 새로 들어온 게임이고, 산타 기록과 아이콘은 그대로 남아 있어요.' },
        en: { title: 'Paint it is open', desc: "One push slides you all the way and paints every cell you cross. Finish 33 stars a day; the fastest painter owns each one. It takes the place of Santa's Ice Delivery, whose records and icons stay with you." },
      },
      {
        date: '01/01', icon: Music2,
        ko: { title: '칠하는 동안 음악이 흘러요', desc: '통통 튀는 우주 음악 「The Velvet Palette」예요. 위쪽 음표 버튼으로 끄고 켤 수 있고, 한 번 끄면 배경음악이 있는 다른 게임에서도 꺼져 있어요. 음악: AI 생성 (Google Gemini)' },
        en: { title: 'Music while you paint', desc: 'A bouncy space tune, "The Velvet Palette". The note button at the top turns it off or on, and off stays off in the other games with music. Music: AI-generated (Google Gemini)' },
      },
    ],
  },
  region_war: {
    name: { ko: '퍼즐띵크 지역대전', en: 'PUZZLTHINK Region War' },
    items: [
      {
        date: '12/27', icon: Music2,
        ko: { title: '지역대전에 배경음악이 생겼어요', desc: '지도에서는 우리 장단을 살린 경쾌한 음악이, 칸을 푸는 동안에는 더 잔잔한 음악이 흘러요. 위쪽 음표 버튼으로 끄고 켤 수 있고, 한 번 끄면 배경음악이 있는 다른 게임에서도 꺼져 있어요. 음악: AI 생성 (Google Gemini)' },
        en: { title: 'Background music in the Region War', desc: 'A lively track with a Korean drum beat on the map, and a calmer one while you solve a cell. The note button at the top turns it off or on, and off stays off in the other games with music. Music: AI-generated (Google Gemini)' },
      },
      {
        date: '12/27', icon: Swords,
        ko: { title: '2027 새해 지역대전: 여덟 게임이 한 지도에 섞여요', desc: '라이트업·노노그램·퍼즐 스너그·컬러 잇기·육각 슬리더링크가 새로 들어왔고, 금빛 칸은 더 어려운 판이라 3점이에요. 처음 보는 게임은 칸의 「하는 법」에서 바로 익힐 수 있고, 참가하면 새해 아이콘을 드려요.' },
        en: { title: '2027 New Year Region War: eight games on one map', desc: 'Light Up, Nonogram, Puzzle Snug, Color Link and Hex Slitherlink join the map, and gold cells hold harder boards worth 3 points. New to a game? "How to play" on the cell teaches it, and taking part earns a New Year icon.' },
      },
      {
        date: '12/25', icon: BellRing,
        ko: { title: '지역대전 마감과 결과를 알림으로 받을 수 있어요', desc: '기록실의 알림 설정에서 켜면 끝나는 날 저녁과 결과가 나왔을 때, 한 시즌에 두 번 알려 드려요.' },
        en: { title: 'Get notified of the last day and the result', desc: 'Turn it on in Records → Notification settings: twice a season, on the last evening and when the result is in.' },
      },
      {
        date: '12/24', icon: MapIcon,
        ko: { title: '지금 뺏기 쉬운 땅을 알려 드려요', desc: '지도 위에 판 크기에 비해 기록이 느린 칸 세 곳을 보여 드려요. 이미 도전한 칸과 우리 땅은 빼고 골라요.' },
        en: { title: 'See the easiest cells to take', desc: 'Three cells whose records are slow for their board size are now shown above the map. Cells you have already tried and your own region\'s land are left out.' },
      },
      {
        date: '12/20', icon: MapIcon,
        ko: { title: '이제 어느 칸이든 도전할 수 있어요', desc: '다른 지역 칸도 우리 땅과 붙어 있지 않아도 바로 도전할 수 있어요. 지도 어디든 기록을 넘으면 우리 땅이 되고, 5칸 한 줄 보너스는 그대로예요.' },
        en: { title: 'Any cell can be tried now', desc: 'You no longer need land next to another region\'s cell to challenge it. Beat the record anywhere on the map to take it; the five-in-a-row bonus stays.' },
      },
      {
        date: '12/20', icon: MapIcon,
        ko: { title: '퍼즐띵크 지역대전이 열렸어요', desc: '칸마다 안개 슬리더(8×8~11×11)·슬리더링크(11×11~13×13)·3개의 문 중 하나가 걸려 있고, 큰 판일수록 점수가 높아요. 3개의 문 칸은 한 번의 도전에서 5번째 방(또는 지금 기록보다 한 방 더)까지 가면 차지하고, 몇 번이든 다시 도전할 수 있어요.' },
        en: { title: 'The PUZZLTHINK Region War is open', desc: 'Every cell holds Fog Slither (8×8 to 11×11), Slitherlink (11×11 to 13×13) or 3 Doors, and bigger boards are worth more. A 3 Doors cell is yours when one run reaches room 5 (or one room past its record), with unlimited tries.' },
      },
      {
        date: '12/20', icon: Trophy,
        ko: { title: '5칸 한 줄 보너스와 새 1위 아이콘', desc: '우리 지역 칸 5개가 가로·세로·대각선으로 이어지면 +5점, 10칸이면 +10점이에요. 시즌 1위 지역에서 도전한 사람은 새 아이콘 「퍼즐띵크 지역대전 1위 지역」을 받아요.' },
        en: { title: 'Five-in-a-row bonus and a new #1 icon', desc: 'Five of your region\'s cells in a straight line (across, down or diagonal) add 5 points, ten add 10. Everyone who played for the winning region gets the new 「PUZZLTHINK Region War · #1 Region」 icon.' },
      },
      {
        date: '12/20', icon: Hand,
        ko: { title: '안개 칸은 확인을 눌러야 선이 그어져요', desc: '잘못 눌러 등불을 잃지 않도록, 변을 누르거나 끌면 먼저 후보로 표시되고 한 번 더 누르거나 「선 확정하기」를 눌러야 그어져요.' },
        en: { title: 'Fog cells draw a line only when you confirm', desc: 'So a stray tap never costs a lamp, tapping or dragging marks edges as candidates first; tap again or press Set line to settle them.' },
      },
    ],
  },
  puzzle_tower: {
    name: { ko: '퍼즐의 탑', en: 'Puzzle Tower' },
    items: [
      {
        date: '12/27', icon: PenLine,
        ko: { title: '100층에 오르면 헌정 칼럼을 써 드려요', desc: '100층을 넘으면 축하 창이 떠요. 칼럼에 실릴 닉네임과 아이콘을 직접 고를 수 있어요.' },
        en: { title: 'A tribute column for reaching floor 100', desc: 'Clear floor 100 and we will offer to write about your climb. You choose the nickname and icon it carries.' },
      },
      {
        date: '12/27', icon: Wrench,
        ko: { title: '결합·수식 층의 제한 시간 표시를 바로잡았어요', desc: '16·49층(결합)은 5분, 18·39·57·79층(수식 신호등·수식의 탑)은 10분 안에 목표 점수를 넘어야 해요. 더 길게 적혀 있던 시간과 헷갈리던 위쪽 타이머를 정리했어요. 규칙과 목표 점수는 그대로예요.' },
        en: { title: 'Fixed: time limits shown on score floors', desc: 'Floors 16 and 49 (Gyul! Hap!) give you 5 minutes, and floors 18, 39, 57 and 79 give you 10 minutes to reach the target. They used to show a longer time and a second timer. Rules and targets are the same.' },
      },
      {
        date: '12/26', icon: Smartphone,
        ko: { title: '폰에서 층의 게임 버튼이 가려지던 문제를 고쳤어요', desc: '초이스 홀덤, Hit, Stay, 컬러 링크 대전 층에서 화면 아래 메뉴가 게임 버튼을 덮고 있었어요. 이제 층을 오르는 동안에는 아래 메뉴가 나오지 않아요.' },
        en: { title: 'Fixed: floor buttons hidden on phones', desc: 'On Choice Hold’em, Hit, Stay and Color Link Duel floors the site’s bottom menu covered the game’s buttons. The menu now stays away while you play a floor.' },
      },
      {
        date: '12/25', icon: Wrench,
        ko: { title: '35층 난이도를 낮췄어요', desc: '십이장기 보통 AI에 막혀 여러 번 다시 도전한 분이 많았어요. 이제 쉬움 AI를 이기면 클리어예요. 제한 시간은 그대로예요.' },
        en: { title: 'Floor 35 is easier', desc: 'Many climbers had to retry the Normal 12 Janggi AI again and again. Now you clear the floor by beating the Easy AI. The time limit is the same.' },
      },
      {
        date: '12/25', icon: Wrench,
        ko: { title: '94층 난이도를 낮췄어요', desc: '3층 오목의 매우 어려움 AI가 너무 강해서 93층에서 멈춘 분이 많았어요. 이제 어려움 AI를 4분 30초 안에 이기면 클리어예요.' },
        en: { title: 'Floor 94 is easier', desc: 'The Very hard Three-Story Omok AI was too strong and kept climbers at floor 93. Now you clear it by beating the Hard AI within 4 min 30 s.' },
      },
      {
        date: '12/19', icon: DoorOpen,
        ko: { title: '88층이 3개의 문 층으로 바뀌었어요', desc: '십이장기 매우 어려움 AI 대신 3개의 문을 해요. 제한 시간 20분 안에 한 번의 도전에서 10번째 방까지 연속으로 통과하면 클리어예요. 헬 바둑알을 만나면 바로 1번째 방부터 다시 시작해요.' },
        en: { title: 'Floor 88 is now a Three Doors floor', desc: 'Three Doors replaces the Very hard 12 Janggi AI. Pass 10 rooms in a row in one run within 20 minutes to clear it; meet the hell stone and a new run starts at room 1.' },
      },
      {
        date: '12/19', icon: Target,
        ko: { title: '결합·등식 신호·네모 세기·등식의 탑 층에 목표 점수가 생겼어요', desc: '이제 1점만 내서는 통과하지 못해요. 16층 결합 20점, 49층 결합 33점처럼 층마다 목표 점수가 있고, 지금까지의 챌린지 기록을 보고 위층일수록 높게 정했어요.' },
        en: { title: 'Gyul Hap, Equation Traffic Light, Count the Rectangles and Equation Tower floors now have a target score', desc: 'One point no longer clears these floors. Each has a target (Gyul Hap: 20 on floor 16, 33 on floor 49), set from past challenge runs and higher the further up you go.' },
      },
      {
        date: '12/18', icon: Wrench,
        ko: { title: '탑 테두리가 있으면 게임판의 말이 커지던 문제를 고쳤어요', desc: '퍼즐의 탑 테두리를 얻은 사람의 바둑알이 벽바둑 같은 게임판에서 칸보다 크게 그려지던 문제예요. 이제 게임판의 말은 테두리 없이 칸 크기에 맞게 나와요.' },
        en: { title: 'Fixed oversized pieces for players with a tower border', desc: 'Players with a Puzzle Tower border had their stone drawn bigger than a square on game boards such as Wall Go. Board pieces now fit their square, without the border.' },
      },
      {
        date: '12/18', icon: Timer,
        ko: { title: '층마다 시간을 넉넉하게 늘렸어요', desc: '모든 층의 제한 시간을 두 배로 늘렸어요. 「○분 안에」 도전 층도 1.5배로 늘려서, 서두르지 않고 차분히 풀 수 있어요.' },
        en: { title: 'More time on every floor', desc: 'Every floor\'s time limit is doubled, and the "within N minutes" challenge floors get half as much again, so you can play without rushing.' },
      },
      {
        date: '12/18', icon: Sparkles,
        ko: { title: '탑이 사람들이 오르는 둥근 돌탑으로 새로 단장했어요', desc: '아치 창마다 불이 켜진 둥근 탑으로 다시 그렸어요. 탑의 지금에서는 내 층이 가장 크게 빛나고, 스크롤해서 탑 전체를 둘러보며 층을 누르면 그 층에 선 사람을 모두 볼 수 있어요.' },
        en: { title: 'The tower is now a round stone tower people climb', desc: 'The tower is redrawn as a round stone tower with lit arched windows. In The tower now, your floor is the biggest and brightest; scroll through the whole tower and tap a floor to see everyone on it.' },
      },
      {
        date: '12/18', icon: Trophy,
        ko: { title: '새 오리지널 모드 퍼즐의 탑이 열렸어요', desc: '은하의 밤하늘로 솟은 100층 탑을 슬리더링크·히든 워드·벽바둑 II·안개 슬리더 등 30가지 게임으로 한 층씩 올라요. 힌트·정답 보기·이어하기 없이 시간 안에 깨면 다음 층이 열리고, 10층마다 별과 달의 탑 아이콘, 5층마다 프로필 테두리를 받아요.' },
        en: { title: 'New original mode: Puzzle Tower', desc: 'Climb a 100-floor tower rising into a galaxy night, one game per floor from 30 games such as Slitherlink, Hidden Word, Wall Go II and Fog Slither. No hints, answer reveals or resuming: clear a floor in time to open the next, with a star-and-moon tower icon every 10 floors and a profile border every 5.' },
      },
    ],
  },
  three_doors: {
    name: { ko: '3개의 문', en: 'Three Doors' },
    items: [
      {
        date: '12/25', icon: DoorOpen,
        ko: { title: '휴대폰 제목과 넓은 화면을 다듬었어요', desc: '휴대폰에서 잘리던 제목이 다 보여요. PC에서는 방 바닥이 화면 아래로 자연스럽게 이어져요.' },
        en: { title: 'Tidier on phones and wide screens', desc: 'The title is no longer cut off on phones. On a computer the floor of the room now fades out instead of ending in a hard line.' },
      },
      {
        date: '12/19', icon: Flame,
        ko: { title: '새 아이콘: 지옥의 네잎클로버', desc: '첫 번째 문에서 헬 바둑알을 5번 연속 만나면(243명 중 1명) 지옥의 네잎클로버를 받아요. 악운도 운이에요! 결과 화면에서 지금 몇 연속인지 보여 줘요.' },
        en: { title: 'New icon: Hell Clover', desc: 'Meet the hell stone behind the very first door 5 times in a row (1 in 243) and the Hell Clover is yours. Bad luck is luck too! The result screen shows your current streak.' },
      },
      {
        date: '12/18', icon: DoorOpen,
        ko: { title: '새 오리지널 게임: 3개의 문', desc: '문 3개 중 2개는 퍼띵 바둑알, 1개는 헬 바둑알이에요. 깊이 갈수록 문이 화려해지고, 몇 번째 방까지 갔는지로 오늘·전체 랭킹을 겨뤄요. 5·10·15·20번째 방을 통과하면 행운의 아이콘, 1위는 행운의 왕관을 받아요.' },
        en: { title: 'New original game: Three Doors', desc: 'Two of three doors hide a lucky stone, one hides the hell stone. The doors grow fancier the deeper you go and daily and all-time boards rank how far you got; rooms 5, 10, 15 and 20 earn lucky icons, and #1 wears the Lucky Crown.' },
      },
    ],
  },
  fog_slither: {
    name: { ko: '안개 슬리더', en: 'Fog Slither' },
    items: [
      {
        date: '12/31', icon: Trophy,
        ko: { title: '종합 순위가 생겼어요', desc: '8×8 · 9×9 · 10×10에서 가진 맵을 모두 합친 종합 순위가 먼저 보여요. 크기별 순위는 옆 탭에서 그대로 볼 수 있어요.' },
        en: { title: 'An overall ranking', desc: 'The first ranking now counts the maps you hold on 8×8, 9×9 and 10×10 together. Each size still has its own on the next tabs.' },
      },
      {
        date: '12/30', icon: Sparkles,
        ko: { title: '9×9와 10×10 맵이 생겼어요', desc: '새로운 맵과 맵 뺏기에서 8×8 · 9×9 · 10×10 가운데 크기를 골라요. 순위도 크기별로 따로 매겨서, 9×9와 10×10은 모두 0개에서 시작해요. 지금까지 모은 8×8 맵과 순위는 그대로예요.' },
        en: { title: '9×9 and 10×10 maps', desc: 'Pick 8×8, 9×9 or 10×10 for new maps and for stealing. Each size has its own ranking, so everyone starts from zero on 9×9 and 10×10. Your 8×8 maps and rank stay as they were.' },
      },
      {
        date: '12/25', icon: Eye,
        ko: { title: '새벽 화면의 글자가 또렷해졌어요', desc: '밝은 새벽 화면에서 흐리게 보이던 게임 이름, 난이도, 순위와 기록 숫자를 진한 색으로 바꿨어요.' },
        en: { title: 'Clearer text in the dawn look', desc: 'The game name, levels, ranks and times that looked faint on the light dawn screen are now drawn in darker colours.' },
      },
      {
        date: '12/20', icon: Hand,
        ko: { title: '안전 터치에서 끌어 그린 선도 확인 후에 그어져요', desc: '안전 터치를 켜면 끌어서 고른 변들이 후보로 표시되고, 판 아래 「선 확정하기」(또는 후보를 한 번 더 누르기)로 한꺼번에 확정해요. 「취소」로 후보를 지울 수 있어요.' },
        en: { title: 'Safe tap now confirms dragged lines too', desc: 'With Safe tap on, edges you drag across are marked as candidates and settle together with Set line under the board (or a second tap). Cancel clears them.' },
      },
      {
        date: '12/17', icon: Sparkles,
        ko: { title: '안개가 걷히는 첫 화면', desc: '들어오면 안개 낀 판에 등불이 켜지는 장면부터 보여요. 큰 「바로 플레이」 버튼과 모드 칩으로 바로 시작하고, 규칙·공략은 그 아래에 그대로 있어요.' },
        en: { title: 'A new title screen', desc: 'The page now opens on a foggy board lighting up, with one big Play button and the modes as chips. The rules and guide are still right below.' },
      },
      {
        date: '12/21', icon: MapIcon,
        ko: { title: '슬리더링크 대항전이 안개 판으로 열려요', desc: '12/21 시즌부터 슬리더링크 대항전의 모든 칸이 안개 슬리더 판이에요. 지도·칸 차지·뺏기 규칙은 그대로이고, 기록은 시간 + 실수 1번당 30초예요.' },
        en: { title: 'The Slitherlink Region Clash goes foggy', desc: 'From the 12/21 season every Region Clash cell is a Fog Slither board. The map, taking and stealing cells stay the same; the record is time + 30 s per miss.' },
      },
      {
        date: '12/16', icon: Sparkles,
        ko: { title: '새 오리지널 퍼즐 안개 슬리더가 열렸어요', desc: '숫자 대부분이 안개에 가려진 슬리더링크예요. 선이나 ✕를 확정하면 닿은 칸의 숫자가 드러나고, 틀리면 등불이 하나 꺼져요. 새 맵을 풀어 차지하고 남의 맵을 더 빨리 풀어 뺏는 맵 개수 랭킹과 5×5·7×7·10×10 연습이 열려 있어요.' },
        en: { title: 'New original puzzle: Fog Slither', desc: "A slitherlink with most numbers hidden in fog: settle a line or an ✕ and the cells it touches are revealed, but a wrong move puts out a lamp. Claim new maps and steal others' by solving faster, ranked by maps held, plus 5×5 · 7×7 · 10×10 practice." },
      },
    ],
  },
  hexslither: {
    name: { ko: '육각 슬리더링크', en: 'Hex Slitherlink' },
    items: [
      {
        date: '12/12', icon: PenLine,
        ko: { title: '펜 · 지우개 · 마커 ✕ 도구가 생겼어요', desc: '슬리더링크처럼 도구를 골라 그려요. 펜은 탭하면 선, 한 번 더 탭하면 지우기(끌어서 한 번에 긋기), 마커는 ✕, 지우개는 한 변씩 지워요. 전체 지우기는 두 번 눌러 확인해요.' },
        en: { title: 'Pen, eraser and ✕ marker tools', desc: 'Pick a tool as in Slitherlink: the pen draws a line with a tap and clears it with another (or drag to draw), the marker sets ✕ and the eraser clears one side. Clear all asks for a second tap.' },
      },
      {
        date: '12/12', icon: TreePine,
        ko: { title: '새 논리 퍼즐 육각 슬리더링크 (크리스마스 에디션)', desc: '육각형 칸의 변을 이어 고리 하나를 만들고, 숫자는 그 칸을 두른 선의 개수예요. 고리를 완성하면 전구 줄에 불이 켜져요. 새로운 맵·맵 뺏기 챌린지(⬡6), ⬡4·⬡5·⬡6 연습, 친구 대결, 그림 공략과 풀이 복기까지 열려 있어요.' },
        en: { title: 'New logic puzzle: Hex Slitherlink (Christmas edition)', desc: 'Join the sides of the hexagons into one loop; each number counts the lines around its cell, and closing the loop lights the fairy lights. New maps and map steals (⬡6), ⬡4 · ⬡5 · ⬡6 practice, friend races, an illustrated guide and a solve replay are all open.' },
      },
    ],
  },
  puzzle_cube: {
    name: { ko: '퍼즐띵크 큐브', en: 'Puzzlthink Cube' },
    items: [
      {
        date: '12/25', icon: BellRing,
        ko: { title: '오늘의 큐브가 열리면 알림을 받을 수 있어요', desc: '기록실의 알림 설정에서 켜면 하루 한 번 아침에 알려 드려요. 이미 풀었거나 밤 시간이면 보내지 않아요.' },
        en: { title: 'Get a notification when the daily cube opens', desc: 'Turn it on in Records → Notification settings: once a day, in the morning, Korean time. Never at night, and never if you already played.' },
      },
      {
        date: '12/24', icon: CalendarDays,
        ko: { title: '오늘의 큐브가 시작돼요', desc: '이제 하루에 한 번 모두에게 같은 큐브가 나와요. 하루 3번 도전하고 가장 빠른 기록이 로비 맨 위 「오늘 순위」에 올라가요. 3일 랭킹과 보상은 그대로예요. 맞춘 기록은 카카오톡으로 친구에게 보낼 수 있고, 친구는 내 기록을 보고 바로 도전할 수 있어요. 도전을 다 쓴 날에는 오늘 큐브를 기록 없이 다시 풀어 볼 수 있어요.' },
        en: { title: 'Today\'s cube is here', desc: 'Once a day everyone now gets the same cube. You have 3 tries a day, and your fastest goes on today\'s ranking at the top of the lobby. The 3-day ranking and its rewards stay as they were. Send your time to friends on KakaoTalk so they can try to beat it, and once your tries are used up you can solve the day\'s cube again without a record.' },
      },
      {
        date: '12/24', icon: Trophy,
        ko: { title: '랭킹이 첫 화면에 보여요', desc: '휴대폰에서도 로비 맨 위에 1~3위가 보이고, 누르면 전체 순위로 내려가요. 3일 랭킹이 새로 시작한 직후에는 지난 순위를 보여 줘요.' },
        en: { title: 'The ranking is on the first screen', desc: 'On a phone the top three now show at the top of the lobby; tap them for the full ranking. Right after a new three-day ranking starts, you see the last one.' },
      },
      {
        date: '12/23', icon: Hand,
        ko: { title: '큐브 돌리기가 편해졌어요', desc: '이제 앞면 한가운데 블록을 밀 때만 큐브가 통째로 돌아가고, 다른 블록을 밀면 그 층이 바로 돌아가요. 층을 돌릴 수 있는 자리가 훨씬 넓어졌어요.' },
        en: { title: 'Turning layers is easier', desc: 'Only the block right in the middle of the front turns the whole cube now. Swipe any other block and its layer turns, so there is much more room to turn layers.' },
      },
      {
        date: '12/23', icon: Hand,
        ko: { title: '퍼즐띵크 큐브가 열렸어요', desc: '화면을 밀어 돌리는 3D 3×3 큐브예요. 두 손으로 양쪽을 한꺼번에 돌릴 수도 있어요. 3일마다 새로 시작하는 챌린지 랭킹, 만들 모양과 돌릴 곳을 알려 주는 GUIDE ON 연습, 20초 튜토리얼이 있어요. 컴퓨터에서는 U D L R F B 키로도 돌려요.' },
        en: { title: 'Puzzlthink Cube is open', desc: 'A 3D 3×3 cube you turn by swiping the screen, both sides at once if you like: a challenge ranking that starts over every three days, practice with GUIDE ON that shows the shape to make and where to turn, and a 20-second tutorial. On a computer the U D L R F B keys work too.' },
      },
    ],
  },
  puzzle_snug: {
    name: { ko: '퍼즐 스너그', en: 'Puzzle Snug' },
    items: [
      {
        date: '12/30', icon: Wrench,
        ko: { title: '조각이 손에 붙어서 안 놓이던 오류를 고쳤어요', desc: '마우스로 조각을 끄는 중에 오른쪽 클릭으로 뒤집으면 조각이 붙어 버리던 오류예요. 이제 들고 있는 조각이 그 자리에서 뒤집혀요. 위아래로 튕겨서 뒤집는 동작도 더 잘 알아들어요.' },
        en: { title: 'Fixed: a piece could get stuck to the pointer', desc: 'Right-clicking to flip a piece while dragging it left the piece stuck. It now flips in your hand, and you can drop it as usual. Flicking a piece up or down to flip it is also picked up more reliably.' },
      },
      {
        date: '12/27', icon: Lightbulb,
        ko: { title: '공략에 「어디부터 채우나」와 방 칸수 조합표가 생겼어요', desc: '어느 칸부터 손대면 헤매는 양이 열 배 줄어드는지 실제로 재서 비교했어요. 방이 몇 칸일 때 어떤 조각 조합이 들어갈 수 있는지, 조각마다 놓을 자리가 몇 곳인지도 표로 넣었고요. 챌린지 로비 맨 위에서 바로 열어 볼 수 있어요.' },
        en: { title: 'The guide now covers where to start, and which combinations fit', desc: 'We measured how much less you flounder when you pick the right cell first — about tenfold. The guide also adds a table of the piece combinations that fit each room size, and how many spots each piece has. A link at the top of the challenge lobby opens it.' },
      },
      {
        date: '12/22', icon: History,
        ko: { title: '날짜별 맵: 지난 맵도 계속 열려 있어요', desc: '로비의 날짜 줄에서 오늘·지난 날짜를 골라 그날의 30곳을 볼 수 있어요. 맵은 닫히지 않아 지난 맵도 차지하거나 뺏을 수 있고, 점수는 모든 날짜를 합친 누적이에요.' },
        en: { title: 'Maps by date: old maps stay open', desc: 'Pick today or any earlier day on the lobby’s date strip to see that day’s thirty maps. Maps never close, so you can still claim or steal old ones, and your score adds up over all days.' },
      },
      {
        date: '12/22', icon: Swords,
        ko: { title: '친구·오픈 대전과 복기, 배경 음악', desc: '2~4명이 같은 판을 동시에 풀어 먼저 채우는 사람이 이겨요. 끝나면 모두의 풀이가 2×2로 함께 재생되고, ? 버튼으로 언제든 조작법을 다시 볼 수 있어요.' },
        en: { title: 'Friend and open battles, replays and music', desc: '2–4 players race on the same board; first to fill it wins, then all solves replay together in a 2×2 view. The ? button reopens the controls tutorial any time.' },
      },
      {
        date: '12/22', icon: Sparkles,
        ko: { title: 'PUZZLTHINK 오리지널 퍼즐 스너그가 열렸어요', desc: '행성 구슬 조각을 별자리 모양 판에 꼭 맞게 채우는 퍼즐이에요. 챌린지 맵이 하루 30곳 열리고, 가장 빨리 푼 사람이 주인이 되며 더 빨리 풀면 뺏어요. 숨은 블랙홀 맵 3곳은 3점!' },
        en: { title: 'New PUZZLTHINK original: Puzzle Snug', desc: 'Fit pieces of planet balls snugly into star-shaped boards. Thirty challenge maps open daily: the fastest clear owns a map and a faster one steals it. Three hidden black hole maps are worth 3 points.' },
      },
    ],
  },
  parking: {
    name: { ko: '오늘의 주차장', en: 'Today’s Parking Lot' },
    items: [
      {
        date: '12/22', icon: Target,
        ko: { title: '솔로 챌린지가 열렸어요', desc: '최소 19수 이하 주차장들에 번호를 붙였어요. 뺏기 없이 원하는 판을 골라 풀고, 최소 수로 푼 판 수가 내 기록이 돼요. 그 수로 매기는 솔로 챌린지 랭킹도 있어요.' },
        en: { title: 'Solo challenge is open', desc: 'A numbered list of lots that need 19 moves or fewer. Pick any board and play, no stealing; your record is how many you clear in the fewest moves, with a ranking of its own.' },
      },
      {
        date: '12/22', icon: Flame,
        ko: { title: '챌린지 주차장이 최소 20수 이상으로 어려워졌어요', desc: '오늘부터 새 주차장 30곳은 모두 최소 20수 이상인 판이에요. 보통 주차장은 20~29수(1점), 「히든 스테이지 : 헬모드」 3곳은 최소 30수 이상(3점)이에요. 어제까지 열린 주차장은 그대로예요.' },
        en: { title: 'Challenge lots now need 20+ moves', desc: 'From today all 30 new lots need at least 20 moves: regular lots 20–29 (1 pt), and the 3 “Hidden Stage: Hell Mode” lots 30 or more (3 pt). Lots opened before today stay as they were.' },
      },
      {
        date: '12/18', icon: Sparkles,
        ko: { title: 'PUZZLTHINK 오리지널 오늘의 주차장이 열렸어요', desc: '네온 주차장에서 차를 밀어 하이퍼카를 빼내는 퍼즐이에요. 새 주차장이 하루 30곳 열리고(어려움 1점), 주인보다 적은 수로 풀면 주차장과 점수를 뺏어요. 30곳 중 3곳은 숨겨진 「히든 스테이지 : 헬모드」(3점)예요. 솔로 모드는 로그인 없이 쉬움·중간·어려움.' },
        en: { title: 'New PUZZLTHINK original: Today’s Parking Lot', desc: 'Slide the cars in a neon lot to get the hypercar out. Thirty new lots open daily (Hard, 1 pt); beat the owner’s moves to steal the lot and its points. Three of them are a hidden “Hidden Stage: Hell Mode” (3 pt). Solo mode: Easy, Normal, Hard, no sign-in.' },
      },
    ],
  },
  kakuro: {
    name: { ko: '카쿠로', en: 'Kakuro' },
    items: [
      {
        date: '12/18', icon: Swords,
        ko: { title: '맵 뺏기·랭킹·친구 방이 열렸어요', desc: '새로운 맵(8×8)을 처음 풀면 내 맵이 되고, 다른 사람의 맵은 그 기록보다 빨리 풀어 빼앗아요. 맵을 가장 많이 모은 1위에게 카쿠로 왕관을 줘요. 입문·보통·어려움 연습과 친구와 같은 판 경주도 그대로 있어요.' },
        en: { title: 'Map challenge, ranking and rooms', desc: 'Solve a new 8×8 map first to claim it, or beat its holder’s time to take it. Whoever holds the most maps wears the Kakuro crown. Practice by level stays, and you can race friends on the same board.' },
      },
      {
        date: '12/17', icon: Sparkles,
        ko: { title: '새 논리 퍼즐 카쿠로가 열렸어요', desc: '가로·세로로 이어진 흰 칸에 1~9를 넣어 검은 칸에 적힌 합을 맞추는 덧셈 퍼즐이에요. 한 줄 안에서는 같은 숫자를 두 번 쓸 수 없어요. 입문 6×6 · 보통 8×8 · 어려움 10×10 연습, 메모와 합 조합 힌트가 있어요.' },
        en: { title: 'New logic puzzle: Kakuro', desc: 'Fill the white cells with 1–9 so every run across and down adds up to the clue in its black cell, with no digit twice in a run. Easy 6×6 · Normal 8×8 · Hard 10×10 practice, with pencil marks and a sum-combination hint.' },
      },
    ],
  },
  lightup: {
    name: { ko: '라이트업', en: 'Light Up (Akari)' },
    items: [
      {
        date: '12/18', icon: Swords,
        ko: { title: '맵 뺏기·랭킹·친구 방이 열렸어요', desc: '새로운 맵(10×10)을 처음 풀면 내 맵이 되고, 다른 사람의 맵은 그 기록보다 빨리 풀어 빼앗아요. 맵을 가장 많이 모은 1위에게 라이트업 왕관을 줘요. 쉬움·보통·어려움 연습과 친구와 같은 판 경주도 그대로 있어요.' },
        en: { title: 'Map challenge, ranking and rooms', desc: 'Solve a new 10×10 map first to claim it, or beat its holder’s time to take it. Whoever holds the most maps wears the Light Up crown. Practice by level stays, and you can race friends on the same board.' },
      },
      {
        date: '12/17', icon: Sparkles,
        ko: { title: '새 논리 퍼즐 라이트업이 열렸어요', desc: '전구를 놓아 하얀 칸을 모두 밝히는 퍼즐이에요. 전구는 서로를 비추면 안 되고, 숫자 칸은 옆에 놓인 전구 수예요. 쉬움 7×7 · 보통 10×10 · 어려움 14×14 연습과 풀이 영상이 열려 있어요.' },
        en: { title: 'New logic puzzle: Light Up (Akari)', desc: 'Place bulbs until every white cell is lit. No bulb may shine on another, and a numbered black cell counts the bulbs next to it. Practice at easy 7×7, normal 10×10 and hard 14×14, plus a solve replay.' },
      },
    ],
  },
  kenken: {
    name: { ko: '켄켄', en: 'KenKen' },
    items: [
      {
        date: '12/17', icon: Timer,
        ko: { title: '맵 뺏기: 시간 안에 풀었는데 시간 초과가 뜨던 문제를 고쳤어요', desc: '게임 중 다른 앱에 다녀오면 휴대폰에 따라 자리를 비운 시간까지 기록에 들어가, 시간 안에 푼 판이 시간 초과로 처리될 수 있었어요. 이제 화면의 남은 시간 그대로 판정해요. 결과를 받지 못했을 때도 실패로 보이지 않고 결과를 확인해 달라고 알려 줘요.' },
        en: { title: 'Map steals: a solve inside the time no longer comes back as a time-out', desc: 'On some phones, stepping away to another app could add the time you were away to your record, so a board solved in time was judged a time-out. It is now judged by the time left on your screen, and a result that never comes back is no longer shown as a fail.' },
      },
      {
        date: '12/11', icon: Sparkles,
        ko: { title: '새 논리 퍼즐 켄켄이 열렸어요', desc: '줄마다 1부터 N까지 한 번씩, 굵은 선으로 묶인 케이지는 적힌 덧셈·뺄셈·곱셈·나눗셈을 맞추는 숫자 퍼즐이에요. 새로운 맵·맵 뺏기 챌린지(6×6), 4×4·5×5·6×6 연습, 친구 대결, 플레이 영상으로 배우기까지 모두 열려 있어요.' },
        en: { title: 'New logic puzzle: KenKen', desc: 'Every number once per row and column, and every cage makes its sum, difference, product or quotient. New maps and map steals for the ranking (6×6), 4×4 · 5×5 · 6×6 practice, friend races and a solve replay are all open.' },
      },
    ],
  },
  hitori: {
    name: { ko: '히토리', en: 'Hitori' },
    items: [
      {
        date: '12/17', icon: Timer,
        ko: { title: '맵 뺏기: 시간 안에 풀었는데 시간 초과가 뜨던 문제를 고쳤어요', desc: '게임 중 다른 앱에 다녀오면 휴대폰에 따라 자리를 비운 시간까지 기록에 들어가, 시간 안에 푼 판이 시간 초과로 처리될 수 있었어요. 이제 화면의 남은 시간 그대로 판정해요. 결과를 받지 못했을 때도 실패로 보이지 않고 결과를 확인해 달라고 알려 줘요.' },
        en: { title: 'Map steals: a solve inside the time no longer comes back as a time-out', desc: 'On some phones, stepping away to another app could add the time you were away to your record, so a board solved in time was judged a time-out. It is now judged by the time left on your screen, and a result that never comes back is no longer shown as a fail.' },
      },
      {
        date: '12/11', icon: Sparkles,
        ko: { title: '새 논리 퍼즐 히토리가 열렸어요', desc: '줄마다 겹치는 숫자를 바둑알로 덮어, 같은 숫자가 한 번씩만 남게 하는 퍼즐이에요. 새로운 맵·맵 뺏기 챌린지, 6×6·8×8·10×10 연습, 친구 대결, 플레이 영상으로 배우기까지 모두 열려 있어요.' },
        en: { title: 'New logic puzzle: Hitori', desc: 'Cover repeated numbers with stones until each number is left once per row and column. New maps and map steals for the ranking, 6×6 · 8×8 · 10×10 practice, friend races and a solve replay are all open.' },
      },
    ],
  },
  three_story_omok: {
    name: { ko: '3층 오목', en: 'Three-Story Omok' },
    items: [
      {
        date: '12/31', icon: Flame,
        ko: { title: 'AI 헬모드에 들어갔어요', desc: '매우 어려움 AI가 더 강해졌어요. 돌을 높이 쌓는 싸움을 훨씬 정확하게 판단해요. 이제 매우 어려움을 이길 때마다 블랙피스를 1개 받고, 처음 이기면 번호가 새겨진 인증서도 받아요.' },
        en: { title: 'Now in AI Hell Mode', desc: 'The Very Hard AI is stronger and judges the fight for height far better. Every win against it is now a black piece, and your first win earns a numbered certificate.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '12/20', icon: Trophy,
        ko: { title: '이어진 3층 셋이면 승리 · 새 디자인', desc: '이제 3층에 올린 내 돌 셋이 이웃으로 이어지면 일자든 꺾인 모양이든 이겨요(방송 규칙대로, 전에는 삼각형만). 판과 돌도 새로 그려 3층 돌은 금빛으로 빛나고, 이어진 3층은 금줄로 이어져 보여요.' },
        en: { title: 'Any three joined third-level stones win · new look', desc: 'Three of your third-level stones now win whenever they are joined through neighbours (a line, a bend or a triangle), as on the show; only triangles counted before. The board and stones are redrawn too: third-level stones glow gold and joined ones are linked by a gold bar.' },
      },
      {
        date: '12/11', icon: Flame,
        ko: { title: 'AI 매우 어려움이 생겼어요', desc: '이어지는 공격을 여러 수 앞까지 읽는 가장 센 AI예요. 한 수에 2초쯤 생각해요. 블랙피스 경쟁전에는 들어가지 않아요.' },
        en: { title: 'Very Hard AI', desc: 'The strongest AI yet: it reads whole chains of attack several moves ahead and takes about 2 seconds a move. It does not count for the black-piece contest.' },
      },
      {
        date: '12/11', icon: Sparkles,
        ko: { title: '새 게임: 3층 오목', desc: '피의 게임X 데스매치를 방송 규칙대로 옮겼어요. 돌을 놓거나 이웃 칸으로 옮겨 3층까지 쌓고, 위에서 본 정확히 5목이나 3층을 차지하면 이겨요. 3판 2선승, AI 쉬움·보통·어려움과 친구·공개방 1:1.' },
        en: { title: 'New game: Three-Story Omok', desc: 'The Bloody Game X death match with the show’s rules: place stones or move them onto neighbours up to three high, and win with exactly five from above or by owning the third level. Best of three, easy, normal and hard AI, friend and open rooms.' },
      },
    ],
  },
  nurikabe: {
    name: { ko: '누리카베(섬 만들기)', en: 'Nurikabe' },
    items: [
      {
        date: '12/17', icon: Timer,
        ko: { title: '맵 뺏기: 시간 안에 풀었는데 시간 초과가 뜨던 문제를 고쳤어요', desc: '게임 중 다른 앱에 다녀오면 휴대폰에 따라 자리를 비운 시간까지 기록에 들어가, 시간 안에 푼 판이 시간 초과로 처리될 수 있었어요. 이제 화면의 남은 시간 그대로 판정해요. 결과를 받지 못했을 때도 실패로 보이지 않고 결과를 확인해 달라고 알려 줘요.' },
        en: { title: 'Map steals: a solve inside the time no longer comes back as a time-out', desc: 'On some phones, stepping away to another app could add the time you were away to your record, so a board solved in time was judged a time-out. It is now judged by the time left on your screen, and a result that never comes back is no longer shown as a fail.' },
      },
      {
        date: '12/11', icon: Sparkles,
        ko: { title: '새 논리 퍼즐 누리카베(섬 만들기)가 열렸어요', desc: '숫자만큼 섬을 만들고 나머지를 한 덩어리 바둑알 바다로 채우는 퍼즐이에요. 새로운 맵·맵 뺏기 챌린지, 6×6·8×8·10×10 연습, 친구 대결, 플레이 영상으로 배우기까지 모두 열려 있어요.' },
        en: { title: 'New logic puzzle: Nurikabe', desc: 'Grow each number into its island and fill the rest with one connected sea of stones. New maps and map steals for the ranking, 6×6 · 8×8 · 10×10 practice, friend races and a solve replay are all open.' },
      },
    ],
  },
  mystery_sign: {
    name: { ko: '미스터리 사인', en: 'Mystery Sign' },
    items: [
      {
        date: '12/25', icon: Hand,
        ko: { title: '방 대결이 힌트 계산에서 멈추지 않아요', desc: '친구와 대결하다가 「힌트를 계산하는 중」에서 게임이 멈추던 문제를 고쳤어요. 시간이 끝나기 직전에 낸 정답도 이제 정답으로 인정돼요.' },
        en: { title: 'Room duels no longer freeze on a hint', desc: 'Fixed duels getting stuck on “Working out the hint…”. A right answer sent just before time runs out now counts too.' },
      },
      {
        date: '12/05', icon: Hand,
        ko: { title: '문제에 나온 수는 부를 수 없어요', desc: '문제에 나온 두 수는 이제 내 수로 부를 수 없고, 랜덤 짝 수나 대결에서 대신 골라 주는 수로도 나오지 않아요. 문제 숫자를 그대로 넣어 답을 엿보는 길을 막았어요.' },
        en: { title: 'The puzzle’s numbers are off limits', desc: 'You can no longer call either number shown in the puzzle, and neither the random partner nor the numbers filled in for you in duels will ever be one of them.' },
      },
      {
        date: '12/05', icon: Trophy,
        ko: { title: '랭커들의 풀이 · 댓글', desc: '랭킹 아래에서 챌린지 1~3등의 판을 문제마다 "힌트 몇 번 · 오답 몇 번"으로 보고, 부른 수와 힌트, 낸 답을 재생(1x·2x·4x)해 볼 수 있어요. 규칙은 공개하지 않아요. 그 아래 댓글은 로그인하면 쓸 수 있어요.' },
        en: { title: 'Top players’ replays and comments', desc: 'Under the ranking, see the top three challenge runs puzzle by puzzle (hints used, wrong answers) and replay their calls, hints and answers at 1x, 2x or 4x. The rules stay secret. Members can comment below.' },
      },
      {
        date: '12/05', icon: GraduationCap,
        ko: { title: '따라 하는 튜토리얼 · 공략 가이드', desc: '처음 들어오면 튜토리얼이 열려요. 연습 규칙으로 수를 불러 보고, 앞/뒤를 바꿔 보고, 정답을 넣어 봐요. 연습 문제 3개를 더 풀 수 있고, 공략 페이지에는 힌트 뽑는 요령과 풀이 예시가 있어요. 연습 규칙은 실제 게임에 나오지 않아요.' },
        en: { title: 'Hands-on tutorial and a guide', desc: 'The tutorial opens on your first visit: call numbers, swap sides and answer on a practice rule, then try three more practice puzzles. The guide covers hint tricks with worked examples. Practice rules never appear in the real game.' },
      },
      {
        date: '12/05', icon: Sparkles,
        ko: { title: '새 게임: 미스터리 사인', desc: '54 ✦ 76 = ? 가운데 기호의 숨은 규칙을 수를 넣어 보며 찾아요. 챌린지는 수 부르기 50번, 시간 제한 없이 맞힌 문제 수로 겨루고, 판은 서버에 저장돼 다른 기기에서도 이어서 해요.' },
        en: { title: 'New game: Mystery Sign', desc: 'Feed numbers to the sign in 54 ✦ 76 = ? and crack its hidden rule. The challenge gives you 50 calls and no time limit, and your run is saved on the server so you can carry on from any device.' },
      },
      {
        date: '12/05', icon: Users,
        ko: { title: '친구 방 · 오픈 대전 (2~6명)', desc: '짝끼리 수를 하나씩 내 힌트를 받고 버저로 답해요. 맞히면 +1, 틀리면 −1. DOUBLE · SECRET · 무감점 아이템은 대결에서만, 게임마다 한 번씩 써요. 규칙과 정답은 서버만 알아요.' },
        en: { title: 'Friend rooms and open matches (2–6)', desc: 'Pairs give a number each for a hint, then everyone buzzes to answer: right +1, wrong −1. DOUBLE, SECRET and NO PENALTY are for matches only, once each per game. Only the server knows the rules and answers.' },
      },
    ],
  },
  choice_holdem: {
    name: { ko: '초이스 홀덤', en: "Choice Hold'em" },
    items: [
      {
        date: '12/19', icon: Wrench,
        ko: { title: '오픈 대전이 시작되면 그대로 게임이 진행돼요', desc: '오픈 대전에서 방장이 시작을 누르면 게임 방으로 옮겨진 뒤 빈 대기실로 돌아가 버리던 문제를 고쳤어요. 이제 바로 카드를 나눠 주고 게임이 이어져요.' },
        en: { title: 'Open matches now carry on once started', desc: 'Fixed: when the host started an open match, everyone moved to the game room and then landed back in an empty lobby. The cards are now dealt and the match goes on.' },
      },
      {
        date: '12/02', icon: Percent,
        ko: { title: '확률은 보이는 카드로만 세요', desc: '카드를 나눠 주는 동안 아직 뒷면인 공유 카드까지 센 승률이 먼저 보이던 문제를 고쳤어요. 이제 공유 카드가 다 펼쳐진 뒤에 확률과 족보 이름이 나와요. 친구 방도 같아요.' },
        en: { title: 'Odds count only the cards you can see', desc: 'Fixed: during the deal the win chance already counted shared cards that were still face down. Odds and your hand’s name now appear once all three are turned up. Rooms too.' },
      },
      {
        date: '12/02', icon: Eye,
        ko: { title: '내 패 · 상대 패, 누가 보는 카드인지 한눈에', desc: '내 카드는 청록 테두리, 상대 카드는 보라 테두리 안에 있어요. 카드마다 "나만 봄 · 상대도 봄 · 나도 봄 · 안 보임" 표시가 붙고, 상대의 모르는 카드는 뒷면으로만 보여요.' },
        en: { title: 'Your hand, their hand, and who sees each card', desc: 'Your cards sit in a teal frame, theirs in violet. Every card is marked "Only you", "They see it", "You know it" or "Hidden", and their unknown cards always show the back.' },
      },
      {
        date: '12/02', icon: FastForward,
        ko: { title: '다음 판이 저절로 시작돼요', desc: '판이 끝나면 결과를 2초쯤 보여 준 뒤 바로 다음 판을 나눠요. 기다리기 싫으면 "바로 시작"을 누르세요. 친구 방도 방장이 자동으로 이어 가요. 경기 결과 화면은 그대로 기다려요.' },
        en: { title: 'The next round starts by itself', desc: 'After a round, the result stays up for about two seconds, then the next round is dealt. Tap "Go now" to skip the wait. Rooms move on by themselves too. The match result still waits for you.' },
      },
      {
        date: '12/02', icon: Hand,
        ko: { title: '카드 고르기에 움직임', desc: '고를 카드가 살짝 들썩이고, 누르면 들려요. 고른 카드는 내 패로, 남은 카드는 상대 패로 미끄러져 가고, 뒷면으로 받은 카드는 손에서 뒤집혀요. 동작 줄이기 설정이면 움직이지 않아요.' },
        en: { title: 'Card choice with motion', desc: 'Cards you can pick bob gently and lift when pressed. The chosen card slides to your hand and the other to theirs; a card you took face down turns over in your hand. Reduced-motion settings keep it still.' },
      },
      {
        date: '12/02', icon: Bot,
        ko: { title: 'AI 상대는 무작위로 정해져요', desc: '상대를 고르는 단계 없이 시작을 누르면 이 난이도의 단골 중 한 명이 무작위로 앉아요. 다시 하기도 매번 새로 뽑아요.' },
        en: { title: 'Your AI opponent is drawn at random', desc: 'No more picking an opponent: press start and one of the level’s regulars sits down at random. Every rematch draws again.' },
      },
      {
        date: '12/02', icon: Users,
        ko: { title: '친구 방 · 오픈 대전 (2~4명)', desc: '링크나 4자리 코드로 2~4명이 함께해요. 카드는 서버가 섞고 지켜서, 방장도 다른 사람의 카드나 뒷면 카드를 볼 수 없어요. 3~4명이면 선이 남은 인원 수만큼 카드를 나누고 차례로 가져가요.' },
        en: { title: 'Friend rooms and open matches (2–4)', desc: 'Play with 2–4 people by link or 4-digit code. The server shuffles and keeps the cards, so not even the host sees anyone else’s card or a face-down card. With 3–4, the first player splits one card per player still in and the others take in turn.' },
      },
      {
        date: '12/02', icon: Sparkles,
        ko: { title: '새 게임: 초이스 홀덤', desc: '1–5 카드 20장으로 하는 1:1 홀덤이에요. 선이 카드 두 장을 앞면·뒷면으로 나누면 상대가 골라 가져가요. 보이는 카드로 정확히 센 확률 패널과, 어려움 5명·중간 2명의 단골 AI가 기다려요.' },
        en: { title: "New game: Choice Hold'em", desc: 'A 1:1 hold\'em with twenty cards of 1–5. The first player splits two cards face up and face down, and the other chooses. Exact odds from the cards you can see, and seven AI regulars (5 Hard, 2 Medium).' },
      },
    ],
  },
  puzzle_mansion: {
    name: { ko: '퍼즐 저택 살인사건', en: 'Murder at the Puzzle Mansion' },
    items: [
      {
        date: '12/25', icon: Wrench,
        ko: { title: '번호가 같은 ??? 카드를 따로 고를 수 있어요', desc: '번호가 같은 봉인된 추리 두 장이 한꺼번에 눌리던 문제를 고쳤어요. 앞뒤가 맞지 않던 이야기 몇 줄과 카드 표시도 바로잡았어요.' },
        en: { title: '??? cards with the same number no longer get mixed up', desc: 'Two sealed deductions sharing a number used to light up together; now you pick them one at a time. A few story lines and card details that did not add up are fixed too.' },
      },
      {
        date: '12/25', icon: Languages,
        ko: { title: '영어로도 플레이할 수 있어요', desc: '사이트 언어를 English로 바꾸면 이야기와 퍼즐, 결말까지 모두 영어로 나와요. 진행 상황은 두 언어가 같이 써서 하던 곳부터 이어져요.' },
        en: { title: 'Now fully playable in English', desc: 'The story, the puzzles and every ending are in English on the English site. Both languages share one save, so you pick up where you left off.' },
      },
      {
        date: '12/25', icon: BellRing,
        ko: { title: '다음 편이 나오면 알림을 받을 수 있어요', desc: '기록실의 알림 설정에서 켜면, 다음 편이 모두에게 열렸을 때 한 번 알려 드려요. 처음에는 꺼져 있어요.' },
        en: { title: 'Get told when the next episode is out', desc: 'Turn it on in Records → Notification settings and we tell you once, when the next episode opens to everyone. It starts off.' },
      },
      {
        date: '12/17', icon: DoorOpen,
        ko: { title: 'EP.2 회원 모두 공개, 후기를 남기면 EP.3 먼저', desc: '이제 EP.1을 깨지 않아도 로그인한 회원이면 누구나 EP.2를 플레이할 수 있어요. EP.2를 끝까지 풀고 후기를 남기면 EP.3가 나올 때 먼저 플레이할 수 있어요.' },
        en: { title: 'EP.2 open to every member, and reviewers play EP.3 first', desc: 'Any signed-in member can now play EP.2, no EP.1 clear needed. Finish EP.2 and leave a review to play EP.3 first when it comes out.' },
      },
      {
        date: '12/14', icon: Lightbulb,
        ko: { title: '회장 폰 결합 퍼즐이 덜 막혀요', desc: '카드에 1~9 번호가 붙고, 틀린 세 장을 고르면 모양·색·배경 중 무엇이 어긋났는지 알려 줘요. 두 번째 힌트는 합 하나를 알려 줘요.' },
        en: { title: "The chairman's phone puzzle is easier to get unstuck", desc: 'The cards are numbered 1–9, a wrong three tells you whether shape, colour or background broke the rule, and the second hint gives you one set.' },
      },
      {
        date: '12/13', icon: Trophy,
        ko: { title: 'EP.2 기록판과 추리 랭킹이 생겼어요', desc: 'EP.2 페이지와 게임 메뉴에서 엔딩 컬렉션, 단계별 클리어 아이콘, TRUE END 랭킹(첫 플레이·재도전)을 볼 수 있어요.' },
        en: { title: 'EP.2 records and ranking', desc: 'The EP.2 page and the in-game menu now show your endings, the step-by-step clear icons and the TRUE END ranking (first play and replay).' },
      },
      {
        date: '12/13', icon: DoorOpen,
        ko: { title: 'EP.1을 깬 분께 EP.2가 열렸어요', desc: '「사라진 퍼즐 작가의 서재」를 끝까지 푼 회원이라면 누구나 EP.2를 플레이할 수 있어요. 앱에서도 열렸어요.' },
        en: { title: 'EP.2 opens once you clear EP.1', desc: 'Any member who finished 「The Missing Puzzle Maker’s Study」 can now play EP.2, in the app too.' },
      },
      {
        date: '12/12', icon: Play,
        ko: { title: 'EP.2 트레일러', desc: '사건 페이지에 EP.2 트레일러가 올라왔어요. 실제 게임 속 퍼즐 열 가지를 19초 동안 빠르게 보여 드려요.' },
        en: { title: 'EP.2 trailer', desc: 'The case page now has an EP.2 trailer: ten real puzzles from the game in 19 fast seconds.' },
      },
      {
        date: '12/12', icon: MessageCircle,
        ko: { title: 'EP.2 후원자 우선 공개, 후기도 남길 수 있어요', desc: 'EP.2가 후원자께 먼저 열렸어요. 사건을 끝까지 풀면 결과 화면에서 별점과 후기를 남기고 친구에게 공유할 수 있어요. 후기는 사건 소개 페이지에 보여요.' },
        en: { title: 'EP.2 opens to supporters first, with reviews', desc: 'EP.2 is open to supporters first. Finish the case to rate it, leave a review and share it from the result screen. Reviews show on the case page.' },
      },
      {
        date: '12/12', icon: Gavel,
        ko: { title: '신고 증거는 후보 10장 중에서 골라요', desc: '신고 화면에서 증거를 고를 때 가진 카드 전부 대신, 그 질문의 후보 10장만 먼저 보여요. 다른 카드는 「다른 카드도 보기」로 열 수 있어요.' },
        en: { title: 'Report evidence: pick from ten candidates', desc: 'When choosing evidence in the report, you first see that question\'s ten candidates instead of every card. The rest are behind "show other cards".' },
      },
      {
        date: '12/12', icon: MapIcon,
        ko: { title: '저택 평면도 카드에 진짜 평면도가 나와요', desc: '평면도 카드에 엉뚱한 동네 지도가 나오던 오류를 고쳤어요. 이제 1층과 2층이 그려진 저택 평면도가 보여요.' },
        en: { title: 'The floor plan card shows the floor plan', desc: 'The mansion floor plan card showed an unrelated road map. It now shows the two floors of the house.' },
      },
      {
        date: '12/12', icon: GraduationCap,
        ko: { title: '책장 블록 받침: 쌓는 법과 앞뒤좌우가 잘 보여요', desc: '서재 책장의 블록 퍼즐을 처음 열면 블록 쌓는 법이 세 줄로 나와요. 판 둘레의 앞·뒤·왼쪽·오른쪽 글씨도 어두운 판 위에서 또렷하게 보여요.' },
        en: { title: 'Bookshelf blocks: how-to and readable sides', desc: 'The first time you open the bookshelf block puzzle, a three-line how-to shows. The front, back, left and right labels around the grid are now easy to read.' },
      },
      {
        date: '12/12', icon: Lightbulb,
        ko: { title: '잠금 바로 아래에 그 잠금의 단서가 보여요', desc: '김변호사 폰, 박비서 폰, 오르골, 이형사 사진처럼 단서가 함께 있는 잠금은 아래에 「곁에 있는 단서」가 떠요. 오르골 옆에는 날짜가 적힌 조개껍데기가 놓였고, 박비서 폰은 처음 누르면 폰과 케이스부터 살펴봐요.' },
        en: { title: 'A lock now shows its own clue right below it', desc: 'Locks found with a clue (the lawyer\'s and Park\'s phones, the music box, the detective\'s photos) show it under the lock. A dated shell now sits beside the music box, and the first tap on Park\'s phone shows the phone and its case.' },
      },
      {
        date: '12/12', icon: MousePointerClick,
        ko: { title: '암호 쪽지: 단계마다 쓸 도구만 나와요', desc: '1단계에는 「쪽지를 거울에 비춰 보기」 버튼만, 2단계에는 밀기 칸 수만 나와요. 거울을 누를지 밀기를 돌릴지 헷갈리지 않아요.' },
        en: { title: 'Coded notes: one tool per stage', desc: 'Stage 1 shows only a "hold the notes to a mirror" switch, and stage 2 only the shift dial, so it is clear what to use.' },
      },
      {
        date: '12/12', icon: Camera,
        ko: { title: '이형사에게 보낼 사진을 직접 찍어요', desc: '1막 끝, 이형사가 부탁한 세 가지(상처, 상처를 낸 것, 피가 얼마나 났는지)를 내 폰 카메라로 한 장씩 찍어 보내요. 힌트 ①은 무료이고, 상관없는 사진이 섞여도 벌칙 없이 다시 고르면 돼요.' },
        en: { title: 'Take the photos for the detective yourself', desc: 'At the end of act 1, the detective asks for three photos: the wound, what made it, and how much it bled. Take one of each with your phone and send them. Hint ① is free, and a wrong photo just means choosing again.' },
      },
      {
        date: '12/12', icon: Hand,
        ko: { title: '1막에 손으로 푸는 퍼즐 넷이 생겼어요', desc: '눈에 덮인 발자국 따라가기, 건조대의 칼을 칼꽂이에 꽂아 빈 칸 찾기, 회장이 만든 차고 패널의 회로 잠금(한붓길), 도련님이 만들던 퍼즐 게임의 첫 판(히토리)을 풀면 그 자리의 단서가 나와요. 넷 다 힌트 ①은 무료이고, 틀려도 벌칙이 없어요.' },
        en: { title: 'Four hands-on puzzles in act 1', desc: 'Trace the snow-covered footprints, put the washed knives back to find the empty slots, open the chairman\'s home-made circuit lock on the garage panel (one-stroke) and play the first level of the son\'s prototype game (hitori) to get each spot\'s clue. Hint ① is free on all four, and a wrong try costs nothing.' },
      },
      {
        date: '12/12', icon: Lightbulb,
        ko: { title: '1막에서 덜 헤매게 바뀌었어요', desc: '회장의 몸을 살펴보기 전에는 방마다 한두 곳만 반짝여요. 도련님 폰 잠금 화면에 늘 그리던 손자국이 흐리게 남아 있고, 목표 아래에 이형사 전화까지 남은 두 가지가 체크로 보여요.' },
        en: { title: 'Less wandering in act 1', desc: 'Until you examine the chairman\'s body, only one or two spots glow in each room. The son\'s lock screen shows the faint smudge of the pattern he draws every day, and under the goal two boxes show what the detective\'s call is still waiting for.' },
      },
      {
        date: '12/12', icon: Undo2,
        ko: { title: '회장 폰 결합: 틀려도 찾은 합은 남아요', desc: '합이 아닌 세 장을 고르면 그 세 장만 풀리고, 이미 찾은 합은 그대로 남아요. 처음부터 다시 찾지 않아도 돼요.' },
        en: { title: 'Chairman\'s phone: found sets stay after a miss', desc: 'Picking three cards that are not a set now only lets go of those three; the sets you already found stay, so you no longer start over.' },
      },
      {
        date: '12/12', icon: Sparkles,
        ko: { title: '저택 그림을 다시 그렸어요', desc: '주방 칼꽂이, 침대 위 회장, 열린 방문, 차 키 걸이, 꺼진 벽난로처럼 글과 그림이 어긋나던 장면 30여 곳을 이야기에 맞게 고쳤어요. 몇몇 물건은 누르는 자리도 그림에 맞췄어요.' },
        en: { title: 'Mansion pictures redrawn', desc: 'About 30 scenes that did not match the text, such as the kitchen knife block, the chairman on his bed, the open door, the key rack and the dead fireplace, now match the story. A few tap spots moved to sit on their objects.' },
      },
      {
        date: '12/12', icon: Eye,
        ko: { title: '진술에 내밀 단서 5장이 빛나요', desc: '심문에서 진술 한 줄을 고르고 단서를 내밀 때, 그 말과 부딪치는 단서가 들어 있는 5장이 맨 위에 빛나요. 맞는 단서를 아직 못 찾았으면 더 살펴보라고 알려 줘요.' },
        en: { title: 'Five cards light up for each statement', desc: 'When you pick a line and go to show a card, five cards glow at the top, and one that breaks the line is among them. If you have not found such a card yet, the game tells you to keep searching.' },
      },
      {
        date: '12/12', icon: MousePointerClick,
        ko: { title: '다 찾고 나면 위에 「진술 뒤집기 후보」가 떠요', desc: '찾을 곳·자물쇠·조합을 다 끝내면 목표 아래에 뒤집을 만한 진술이 최대 10개 떠요. 하나를 누르면 그 사람의 심문이 그 말을 고른 채로 열려서 카드만 내밀면 돼요.' },
        en: { title: 'Once everything is found, statement candidates appear at the top', desc: 'When every place, lock and combination is done, up to ten statements worth turning appear under the goal. Tap one and that person\'s questioning opens with the line already picked, so you only need to show a card.' },
      },
      {
        date: '12/12', icon: MessageCircle,
        ko: { title: '막이 바뀌면 「이제 할 일」과 남은 거짓 진술 수를 알려 줘요', desc: '2막부터 새 막이 열리면 목표, 새로 열린 곳, 뒤집어야 할 진술 수를 한 번에 보여 줘요. 목표 줄과 「진술」 목록에도 이 목표까지 뒤집을 진술 수와 사람마다 남은 거짓 수가 나와요.' },
        en: { title: 'Each new act shows what to do now and how many lies are left', desc: 'From act 2 on, a new act opens with its goal, the places just opened and how many statements are still to be turned. The goal line and the Statements list also show how many to turn for this goal and how many lies each person has left.' },
      },
      {
        date: '12/12', icon: Lightbulb,
        ko: { title: '증거를 다 모으면 「진술」로 안내해요', desc: '찾을 곳을 다 보고 조합까지 끝냈는데 진술이 남아 있으면, 「진술」 버튼과 심문할 사람을 차례로 비춰 다음에 할 일을 알려 줘요. 막마다 한 번만 나와요.' },
        en: { title: 'Once the evidence is all in, the game points you to Statements', desc: 'When every place is searched and every combination made but a statement is still standing, the game lights up the Statements button and then the person to question. It shows once per act.' },
      },
      {
        date: '12/12', icon: Wrench,
        ko: { title: '뒤로 가기로 갑자기 나가지지 않아요', desc: '저택 지도에서 뒤로 가기를 누르면 바로 나가지 않고 「저택에서 나갈까요?」를 물어요. 한 번 더 뒤로 가기를 누르면 그 창만 닫히고 수사를 이어 가요.' },
        en: { title: 'Back no longer drops you out of the game', desc: 'Pressing back on the house map now asks "Leave the mansion?" instead of leaving at once. Press back again and only that question closes, so you keep investigating.' },
      },
      {
        date: '12/03', icon: Sparkles,
        ko: { title: '새로 열린 곳만 「NEW」로 반짝여요', desc: '자물쇠를 열거나 카드를 찾으면 새로 생긴 곳(방·물건)과 방금 찾은 카드에만 NEW 표시가 붙고, 어디인지 아래에 알려 주며 「가 보기」로 바로 가요. 아직 남은 곳은 작은 점으로 조용히 표시돼요.' },
        en: { title: 'Only what just opened glows, marked NEW', desc: 'When you open a lock or find a card, only the new place (room or object) and the card you just found get a NEW mark, a banner names where it is, and "Go" takes you there. Things still left to do get a quiet small dot.' },
      },
      {
        date: '12/03', icon: Users,
        ko: { title: '열린 자물쇠 속 곁가지 카드가 관계도에 들어와요', desc: '자물쇠를 열고 찾은 곁가지 카드 몇 장이 관계도의 「곁가지」 목록에 들어오지 않던 것을 고쳤어요. 그 자물쇠를 이미 연 판에도 들어와요.' },
        en: { title: 'Side-story cards from opened locks now reach the relationship map', desc: 'A few side-story cards found inside opened locks never showed up in the Side stories list of the relationship map. Now they do, also in games where those locks are already open.' },
      },
      {
        date: '12/03', icon: Smartphone,
        ko: { title: '휴대폰 보관함: 열면 모두의 휴대폰이 한눈에', desc: '거실 나무 보관함을 열면 칸마다 누구의 휴대폰인지 그림과 얼굴로 보이고, 잠김·열림이 표시돼요. 휴대폰을 누르면 바로 열려요.' },
        en: { title: 'Phone locker: everyone\'s phone at a glance once it opens', desc: 'Open the wooden locker in the living room and each compartment shows whose phone it is, with a picture and a face, marked locked or open. Tap a phone to open it.' },
      },
      {
        date: '12/03', icon: Wrench,
        ko: { title: '증거함: 사람 칸이 눌려 겹치던 문제 바로잡음', desc: '작은 휴대폰 화면에서 증거함 위쪽 사람별 칸(전체 · 최회장 · …)이 반쯤 눌려 아래 줄과 겹치던 것을 고쳤어요.' },
        en: { title: 'Evidence box: the person row no longer gets squashed', desc: 'On small phone screens, the row of people at the top of the evidence box (All, Chairman Choi, …) was squeezed to half its height and overlapped the row below. Fixed.' },
      },
    ],
  },
  missing_study: {
    name: { ko: '사라진 퍼즐 작가의 서재', en: "The Missing Puzzle Maker's Study" },
    items: [
      {
        date: '12/17', icon: DoorOpen,
        ko: { title: 'EP.2가 회원 모두에게 열렸어요', desc: '이제 EP.1을 깨지 않아도 로그인한 회원이면 누구나 EP.2 「퍼즐 저택 살인사건」을 플레이할 수 있어요. EP.2 후기를 남기면 EP.3를 먼저 플레이할 수 있어요.' },
        en: { title: 'EP.2 is open to every member', desc: 'Any signed-in member can now play EP.2 「Murder at the Puzzle Mansion」, no EP.1 clear needed. Leave an EP.2 review to play EP.3 first.' },
      },
      {
        date: '12/12', icon: Wrench,
        ko: { title: '아이폰에서도 트레일러 재생', desc: '아이폰(사파리)에서 트레일러 영상이 재생되지 않을 수 있던 문제를 고쳤어요.' },
        en: { title: 'Trailer plays on iPhone', desc: 'Fixed the trailer video not playing in Safari on iPhone.' },
      },
      {
        date: '12/08', icon: Wrench,
        ko: { title: '보안 폴더에 「지우기」 버튼', desc: '보안 폴더의 컬러 잇기 판에 「지우기」 버튼이 생겼어요. 그은 선을 한 번에 지우고 처음부터 다시 그릴 수 있어요. 선을 다 이은 뒤에도 지울 수 있어요.' },
        en: { title: 'A Clear button on the secure folder', desc: 'The secure folder’s color-link board now has a Clear button. It removes every line at once so you can draw again, even after all the lines are joined.' },
      },
      {
        date: '12/03', icon: GraduationCap,
        ko: { title: '퍼즐마다 「튜토리얼」 버튼', desc: '휴대폰 속 다섯 퍼즐(잠금 패턴, 그림 메모, 보안 폴더, 밤하늘, 바다문) 위에 「튜토리얼」 버튼이 생겼어요. 누르면 작은 예시 판과 함께 규칙과 조작법을 몇 줄로 알려 줘요.' },
        en: { title: 'A Tutorial button on every puzzle', desc: 'The five puzzles on the phone (lock pattern, drawing memo, secure folder, night sky and sea door) now have a Tutorial button on top. It shows the rules and controls in a few lines, each with a small example board.' },
      },
      {
        date: '12/03', icon: Wrench,
        ko: { title: '그림 메모: 다 풀면 보이는 그림 바로잡음', desc: '노노그램을 다 칠하면 내가 칠한 그림 대신 예전 그림이 떠서, 열리지 않는 숫자로 보였어요. 이제 칠한 그대로의 그림이 보여요. 헷갈리게 해서 죄송해요.' },
        en: { title: 'Drawing memo: the finished picture is fixed', desc: 'When the nonogram was finished, an old picture replaced the one you painted and showed numbers that do not open anything. It now shows the picture you painted. Sorry for the confusion.' },
      },
      {
        date: '12/02', icon: MousePointerClick,
        ko: { title: '조합은 「조합」 탭에서', desc: '단서 조합은 사건 노트의 「조합」 탭 한곳에서 해요. 조합할 수 있는 단서만 번호순으로 모여 있고, 두 장을 고르면 번호를 더해 맞는 ??? 카드를 바로 알려 줘요. 단서 탭은 카드를 보는 곳이 됐어요.' },
        en: { title: 'Combine in the Combine tab', desc: 'Combining now happens in one place, the notebook’s Combine tab. It lists only the cards that can still be combined, by number; pick two and it adds them up and tells you if they match a ??? card. The Clues tab is now just for reading cards.' },
      },
      {
        date: '12/02', icon: Scale,
        ko: { title: '신고 결과: 칸마다 이유를 알려 줘요', desc: '결말 뒤 결과 카드에서 신고 칸마다 인정됐는지, 답은 맞았지만 증거가 약했는지, 다른 답일 수 있는지 보여 줘요. 어떤 카드가 맞는지는 알려 주지 않아요. 신고 중에도 범인 칸에 결정적 증거가 없거나 같은 증거를 두 칸에 내면 미리 알려 줘요.' },
        en: { title: 'Report results: a reason for each field', desc: 'After the ending, the result card says for each field whether it was accepted, whether your answer was right but the evidence too weak, or whether another answer may fit. It never says which card was right. While you report, it also warns you if the culprit field lacks the decisive evidence or one card fills both slots.' },
      },
      {
        date: '12/02', icon: Undo2,
        ko: { title: '수사만 다시 하기', desc: 'TRUE END가 아닌 결말을 본 회원은 결과 화면에서 「수사만 다시 하기」를 고를 수 있어요. 푼 잠금과 모은 단서, 추리와 진술이 그대로 남고 증거를 다시 맞춰 신고해요. 시간은 이어서 흐르고 +5분이 더해져요. 랭킹에는 처음 푼 기록만 남고, 추리 랭킹에서는 재도전으로 세요.' },
        en: { title: 'Redo just the investigation', desc: 'If your ending was not the TRUE END, the result screen now offers Redo the investigation: your solved locks, cards, deductions and statements stay, and you file the report again. The clock carries on with 5 minutes added. Rankings keep only your first finished run; the deduction ranking counts it as a replay.' },
      },
      {
        date: '12/02', icon: Wrench,
        ko: { title: '결정적 증거로 가는 길', desc: '다른 기기에서 연 잠금이나 다시 넣은 번호의 카드가 사건 노트에 들어오지 않아, 유서 감정을 풀고도 필적 비교를 할 수 없던 문제를 고쳤어요. 휴대폰 대화방과 문자는 노트에 아직 없는 단서가 있으면 안 읽음 숫자가 떠요. 조합 탭은 노트의 단서로 합을 만들 수 없을 때 알려 주고, 유서 감정은 단계별로 안내해요.' },
        en: { title: 'A clearer way to the decisive evidence', desc: 'Fixed: cards from a lock opened on another device, or from a code entered again, could miss the notebook, so the handwriting check never came after the will was examined. Chat rooms and texts now show an unread count while they hold clues you have not collected, the combine tab tells you when no two cards in your notebook add up, and the will examination walks you through its steps.' },
      },
      {
        date: '12/02', icon: DoorOpen,
        ko: { title: '첫걸음이 쉬워졌어요 · 힌트 ① 무료', desc: '서재 문 앞에서 받은 편지가 자물쇠 위에 먼저 보이고, 몇 초 뒤 어디를 볼지 알려 줘요. 책 속 금고는 두 번 틀리면 어디를 볼지 작게 알려 줘요. 책 속 금고, 유서 감정, 결정적 증거의 힌트 ①이 무료예요.' },
        en: { title: 'Easier first steps · hint ① free', desc: 'At the study door the letter now sits above the lock, and after a few seconds the screen points at it. After two wrong codes the book safe gives a small nudge on where to look. Hint ① is free for the book safe, the will examination and the decisive evidence.' },
      },
      {
        date: '12/02', icon: Eye,
        ko: { title: '단서를 종류와 사람으로 거르기', desc: '사건 노트, 조합, 진술의 단서 목록을 종류(추리, 대화·문자, 글·문서, 사진·피드, 기록·물건)와 사람으로 거를 수 있어요. 진술에서 단서를 내밀 때는 그 사람에 관한 단서가 먼저 나와요.' },
        en: { title: 'Filter clues by kind and person', desc: 'The notebook, the combine tab and the statement picker can now be filtered by kind (deductions, chats and texts, documents, photos, records and objects) and by person. When you hold up a card in a statement, cards about that person come first.' },
      },
      {
        date: '12/02', icon: Sparkles,
        ko: { title: '사건 해설 · 숨긴 앨범 읽는 법', desc: 'TRUE END 뒤에 사건 전체를 이야기 순서대로 풀어 주는 해설이 나오고, 결과 화면에서 다시 볼 수 있어요. 숨긴 앨범을 열면 그림이 어떻게 비밀번호가 되는지 한 줄로 보여 줘요.' },
        en: { title: 'Case explanation · reading the hidden album', desc: 'After the TRUE END, a case explanation tells the whole story in order, and you can open it again from the result screen. Once the hidden album is open, one line explains how its picture reads as the code.' },
      },
      {
        date: '11/30', icon: Timer,
        ko: { title: '재도전: 증거 수사 건너뛰기', desc: '한 번 끝까지 푼 탐정은 새 판의 서재 문 앞에서 「증거 수사 건너뛰기」를 고를 수 있어요. 모든 증거가 풀린 채 바로 신고로 가고, 시간에 +30분이 더해지며 등급은 B까지예요.' },
        en: { title: 'Replays: skip the investigation', desc: 'If you have finished the case once, a new run offers Skip the investigation at the study door. You go straight to the report with every clue unlocked; 30 minutes are added to your time and the grade tops out at B.' },
      },
      {
        date: '11/30', icon: Scale,
        ko: { title: '신고: 주제별로 모은 증거', desc: '신고 단계에서 근거를 고를 때, 사건 노트 전체 대신 그 질문(동기, 장소 등)에 관련된 증거만 모아서 보여 줘요. 맞는 증거와 그럴듯한 오답이 섞여 있어요.' },
        en: { title: 'Report: evidence grouped by question', desc: 'When you attach evidence in the report, each question (motive, place and so on) now lists only the clues on its topic instead of the whole notebook: the right ones mixed with a few plausible wrong ones.' },
      },
      {
        date: '11/30', icon: Lightbulb,
        ko: { title: '교정지 99번 · 노트북 쪽지 예시', desc: '교정지 99번과 노트북 쪽지의 예시 식을 두 자리로 적었어요 (예: 8 ◇ 8 = 04). 식 하나가 두 자리씩, 답이 네 자리라는 게 바로 보여요.' },
        en: { title: 'Page 99 and the laptop note: clearer examples', desc: 'The worked examples on page 99 and on the laptop note are now written as two digits (e.g. 8 ◇ 8 = 04), so it is clear each part gives two digits and the answer has four.' },
      },
      {
        date: '11/30', icon: Trophy,
        ko: { title: '추리 랭킹 · 첫 플레이와 재도전', desc: 'TRUE END에 도달한 기록만 모은 등급 랭킹이 생겼어요. 처음 끝까지 푼 판이 TRUE END인 탐정은 「첫 플레이」, 다시 플레이한 판에서 TRUE END를 본 탐정은 그중 가장 좋은 기록으로 「재도전」 랭킹에 올라요. 3회차는 +3분, 4회차는 +5분처럼 회차마다 2분씩 시간이 더해지고, 기록에 「n회차 클리어」가 표시돼요. 끝까지 풀지 않은 판은 회차로 세지 않아요. 등급 → 힌트·엿보기 적은 순 → 빠른 순이에요. 게임 속 랭킹의 「추리 랭킹」 탭에서 보고, 퍼즐 크라임 소개 화면에서는 TOP 5를 볼 수 있어요.' },
        en: { title: 'Deduction ranking · first run and replay', desc: 'A new grade board counts only runs that reached the TRUE END. If your first finished run reached it, you are on the First run board; if a later run did, your best replay is on the Replay board, with its run number shown; run 3 adds 3 minutes, run 4 adds 5, and so on (+2 min a run). Runs you never finished do not count as a run. Order: grade, then fewest hints and peeks, then time. Open the Deduction tab of the in-game ranking; the Puzzle Crime pages show the top 5.' },
      },
      {
        date: '11/30', icon: Crown,
        ko: { title: '탐정 아이콘 세트', desc: 'EP.1을 끝까지 수사하면 「수사 종결」, TRUE END를 보면 「진실의 탐정」 아이콘을 받아요. 첫 플레이 등급에 따라 「수습 탐정 · C」부터 금빛 「명탐정 · S」까지 등급 아이콘도 하나 받고, 랭킹 1·2·3위와 TOP 10에는 그 자리에 있는 동안 탐정 배지 아이콘이 붙어요(5분마다 갱신). 이미 플레이한 기록에도 그대로 드려요. 전체 목록은 아이콘 컬렉션에서 볼 수 있어요.' },
        en: { title: 'A detective icon set', desc: 'Investigate EP.1 to the end for Case Closed, and reach the TRUE END for Detective of Truth. Your first run also earns one grade icon, from Rookie Detective · C up to the gold Great Detective · S, and the ranking\'s #1, #2, #3 and top 10 wear a detective badge while they hold the place (updated every 5 minutes). Runs you already finished count too. See them all in the icon collection.' },
      },
      {
        date: '11/30', icon: Lightbulb,
        ko: { title: '막혔을 때 길잡이', desc: '서재 문 앞에서 오래 멈추면 봉투가 살짝 빛나고, 서재 문 힌트 ①은 무료예요. 금고 뚜껑의 표시가 잘 보이고, 벽걸이 달력은 모서리를 넘겨 다른 달을 볼 수 있다고 알려 줘요. 편지 카드에 편지 전문이 실리고, 잠긴 메모에서 바로 편지를 펼쳐 볼 수 있어요. 새 진술이 생기면 용의자 사진에 표시가 붙어요. 사건 노트에서 첫 편지 카드가 빠져 있던 문제도 고쳤어요. 「조합」에서 고를 카드 목록에는 아직 쓸 데가 남은 단서만 보여요.' },
        en: { title: 'Signposts when you are stuck', desc: 'Linger at the study door and the envelope glows; the door\'s first hint is free. The safe lid\'s mark stands out, and the wall calendar shows its corner can be turned. The letter card holds the whole letter, and the locked memo can open it right there. New statements put a mark on the suspect\'s photo. The opening letter card no longer goes missing from the notebook. The Combine picker lists only clues that still have a combination left.' },
      },
      {
        date: '11/30', icon: MessageCircle,
        ko: { title: '플레이 후기', desc: '사건을 마치면 별점(1~5)과 200자까지의 후기를 남길 수 있어요. 회원 한 명당 하나이고 언제든 고칠 수 있어요. 남긴 후기는 게임 소개의 「플레이 후기」에서 누구나 볼 수 있고, 「스포일러 있음」을 체크한 후기는 눌러야 보여요. 기록 화면에서도 다시 쓸 수 있어요. 후기를 남긴 분께는 EP.2를 먼저 열어 드려요. 엔딩 화면에서 친구에게 카카오톡으로 공유할 수도 있어요.' },
        en: { title: 'Player reviews', desc: 'Finish the case to leave a star rating (1 to 5) and up to 200 characters. One review per member, editable any time. Reviews appear under Player reviews on the game page for everyone, and those marked as containing spoilers stay hidden until tapped. You can also write one from the records screen. Everyone who leaves a review gets early access to EP.2, and the ending screen now has a KakaoTalk button to share the game with friends.' },
      },
      {
        date: '11/30', icon: Sparkles,
        ko: { title: '회원 무료 공개!', desc: '후원자 먼저 공개를 마치고, 이제 로그인한 회원이면 누구나 무료로 플레이할 수 있어요. 친구에게 카카오톡으로 공유해 함께 도전해 보세요.' },
        en: { title: 'Now free for every member!', desc: 'The supporters-first playtest is over: any signed-in member can play for free now. Share it with friends on KakaoTalk and take the case together.' },
      },
      {
        date: '11/30', icon: Trophy,
        ko: { title: '탐정 등급 · 엔딩 컬렉션 · 명탐정 아이콘', desc: '사건을 마치면 S·A·B·C 탐정 등급이 매겨져요. 결말, 힌트와 엿보기, 오답, 걸린 시간으로 정해지고 다음 등급까지 무엇이 모자랐는지도 알려 줘요. 다섯 가지 엔딩 중 본 엔딩은 컬렉션에 모이고, 처음부터 다시 해도 남아요. TRUE END를 보면 「명탐정」 프로필 아이콘을, 첫 플레이에서 S등급이면 금빛 「명탐정 · S」를 받아요. 랭킹에도 등급과 시간이 함께 보여요.' },
        en: { title: 'Detective grades, an ending collection and a detective icon', desc: 'Every finished case now gets a detective grade from S to C, set by the ending, hints and peeks, wrong codes and time, with what you lacked for the next grade. The five endings you have seen gather in a collection that stays when you start over. Reaching the TRUE END earns the Great Detective profile icon, and an S on your first run earns the gold one. The ranking shows grades and times too.' },
      },
      {
        date: '11/30', icon: Sparkles,
        ko: { title: '진술과 대질 · 지켜보는 누군가', desc: '용의자 보드에서 사진을 누르면 그 사람의 진술을 들을 수 있어요. 말과 어긋나는 단서를 내밀면 이야기가 바뀌어요(틀리면 +10초). 그리고 수사가 깊어질수록 누군가 이 휴대폰에 손을 뻗어요. 제때 잡으면 그대로, 늦으면 +30초예요. 만조까지 남은 시간도 화면 위에 보여요. 진행 중인 기록은 그대로 이어져요.' },
        en: { title: 'Statements to break, and someone watching', desc: 'Tap a suspect on the board to hear their statement. Hold up a clue that contradicts it and the story changes (a wrong one costs 10 s). As the case deepens, someone reaches for this phone: catch it in time for free, late for 30 s. The time left until high tide sits at the top. Runs in progress carry on.' },
      },
      {
        date: '11/30', icon: Sparkles,
        ko: { title: '조합은 이제 번호 더하기로', desc: '모든 단서에 번호가 붙고, 「조합」 탭에는 번호만 보이는 ??? 카드가 기다려요. 두 단서의 번호를 더해 ??? 카드의 번호가 되면 열려요. 합이 맞지 않으면 시도되지 않으니 아무렇게나 맞춰 볼 필요가 없어요. 진행 중인 기록은 그대로 이어져요.' },
        en: { title: 'Combining now adds card numbers', desc: 'Every clue has a number, and the Combine tab shows sealed ??? cards with only a number on them. Two clues whose numbers add up to that number open it. A pair that does not add up is never tried, so there is no random matching. Runs in progress carry on.' },
      },
      {
        date: '11/30', icon: History,
        ko: { title: '사건 노트에 「타임라인」 탭', desc: '모은 단서에 적힌 시각을 날짜별로 한 줄에 모아 보여 줘요. 같은 시각의 기록은 나란히 묶이고, 사람을 고르면 그 사람의 움직임만 따라갈 수 있어요. 추리의 결론은 가려 두니 직접 맞혀 보세요. 돋보기 1개(힌트 1회)로 열어 볼 수 있어요.' },
        en: { title: 'A Timeline tab in the case notebook', desc: 'The times written on your clues line up by day. Records from the same minute sit together, and picking a person shows only their movements. Deduction conclusions stay covered for you to work out; one magnifier (one hint) uncovers one.' },
      },
      {
        date: '11/29', icon: Sparkles,
        ko: { title: '새 이야기 · 새 단서 · 새 퍼즐', desc: '사건의 뒷이야기가 훨씬 깊어졌어요. 서재에 살펴볼 곳 두 곳, 휴대폰에 새 앱 네 개, 별 놓기와 흑백 타일 퍼즐이 생겼고 모든 단서에 시각이 붙어요. 헷갈리게 하는 단서도 많아졌으니, 다 모으지 않아도 돼요. 이야기가 바뀌어서 진행 기록은 처음부터 다시 시작해요.' },
        en: { title: 'A new story, new clues, new puzzles', desc: 'The case runs much deeper now: two new spots in the study, four new phone apps, star and black-and-white tile puzzles, and a time on every clue. More clues mislead you, so you need not collect them all. The story changed, so play starts again from the beginning.' },
      },
      {
        date: '11/29', icon: History,
        ko: { title: '다른 기기에서 이어 해도 단서가 돌아와요', desc: '다른 폰이나 브라우저에서 이어 하면 조합 단서만 남던 문제를 고쳤어요. 이제 자물쇠로 얻은 단서와 보너스 단서도 다시 채워져요. 서재에서 살펴 얻은 단서는 다시 한 번 살펴보면 돌아와요.' },
        en: { title: 'Clues come back when you continue elsewhere', desc: 'Continuing on another phone or browser used to keep only the combined cards. Cards from locks and bonus cards now come back too; cards from looking around the study return when you look again.' },
      },
      {
        date: '11/29', icon: Sparkles,
        ko: { title: '사건 노트에 「조합」 탭', desc: '단서 · 용의자 보드 옆 「조합」 탭에서 아직 조합할 수 있는 단서만 모아 보고 바로 두 장을 골라 조합할 수 있어요. 조합으로 밝혀낸 추리도 어떤 두 단서에서 나왔는지 함께 정리돼요.' },
        en: { title: 'A Combine tab in the case notebook', desc: 'Next to Clues and the suspect board, the Combine tab gathers the cards that can still combine so you can pick two right there, and lists each deduction with the two cards it came from.' },
      },
      {
        date: '11/29', icon: Sparkles,
        ko: { title: '조합할 수 있는 단서에 🧩 조합 표시', desc: '아직 다른 단서와 조합할 수 있는 카드에는 「조합」 퍼즐 표시가 붙어요. 어떤 카드끼리 맞는지는 직접 찾아야 해요. 조합을 마치면 표시가 사라져요.' },
        en: { title: 'Cards that still combine show a 🧩 mark', desc: 'A card that can still be combined with another shows a puzzle mark. Which partner is up to you; the mark goes once the combination is made.' },
      },
      {
        date: '11/29', icon: History,
        ko: { title: '시작할 때 이어하기 · 처음부터 다시 하기', desc: '저장된 수사 기록이 있으면 시작할 때 이어서 할지, 처음부터 다시 할지 고를 수 있어요. 처음부터 다시 하면 이전 진행 내용은 삭제돼요.' },
        en: { title: 'Continue or start over when you start', desc: 'With a saved case in progress, starting asks whether to continue or start over. Starting over deletes the previous progress.' },
      },
      {
        date: '11/29', icon: Sparkles,
        ko: { title: '용의자마다 동기가 생기고, 결정적 증거 단계가 추가됐어요', desc: '네 용의자 모두에게 의심할 만한 동기와 흔들리는 알리바이가 생겼어요. 이제 정황만으로는 범인을 못 박아요. 후반의 결정적 증거를 찾아 신고에 내야 진짜 결말에 닿아요.' },
        en: { title: 'Every suspect has a motive now, plus a decisive-evidence stage', desc: 'All four suspects now have a motive and an alibi that looks shaky. Circumstantial cards are no longer enough: find the decisive evidence late in the case and present it in your report to reach the true ending.' },
      },
      {
        date: '11/29', icon: Wrench,
        ko: { title: '단서·증거를 닫아도 「나가시겠어요?」가 뜨지 않아요', desc: '증거 카드, 단서, 확대 화면, 앱을 닫기 버튼으로 닫으면 게임에서 나가려는 것으로 잘못 알아듣던 문제를 고쳤어요. 뒤로 가기는 지금처럼 맨 위 창부터 닫아요.' },
        en: { title: 'Closing clues no longer asks if you want to leave', desc: 'Closing an evidence card, clue, close-up or app with its close button was mistaken for leaving the game. Fixed; system back still closes the top window first.' },
      },
      {
        date: '11/29', icon: Sparkles,
        ko: { title: '퍼즐 크라임 EP.1 「사라진 퍼즐 작가의 서재」 후원자 먼저 공개', desc: '실종인가, 자살인가, 살인인가. 서재와 휴대폰의 단서를 조합해 진실을 밝히는 30분 서스펜스. 후원자분들께 먼저 열고, 곧 모두에게 공개해요.' },
        en: { title: 'Puzzle Crime EP.1 "The Missing Puzzle Maker\'s Study": supporters first', desc: "Missing, suicide or murder? A 30-minute suspense story: combine clues from a study and a phone and back every answer with evidence. Open to supporters first, to everyone soon." },
      },
    ],
  },
  hidden_word_liar: {
    name: { ko: '히든 워드: 라이어', en: 'Hidden Word: Liar' },
    items: [
      {
        date: '12/19', icon: BellRing,
        ko: { title: '오픈 테이블을 열면 초대장이 가요', desc: '「오픈방 참가」로 새 테이블을 열면 지금 홈에 있는 사람과 AI전 중인 사람에게 화면 위쪽 초대 알림이 자동으로 가요. 대기실의 버튼으로 1분에 한 번 다시 보낼 수 있어요(테이블마다 5번까지). 초대는 알림의 「초대 받기」 스위치로 끄고 켤 수 있고, 홈의 「게임 신청」 바는 없어졌어요.' },
        en: { title: 'Opening a table sends invites', desc: 'Opening a new table with Join open room now sends an invite, shown at the top of the screen, to people on the home page and people playing an AI game. The button in the waiting room sends again once a minute (5 per table). The Get invites switch on the invite turns them off and on, and the home\'s sign-up bar is gone.' },
      },
      {
        date: '12/01', icon: Trophy,
        ko: { title: '랭킹은 공개방 승점 하나로', desc: '랭킹 페이지·기록실·홈의 1위가 모두 공개방 승점 랭킹을 보여 줘요 (라이어 승 +3 · 플레이어 승 +1 · 라이어 패 −1). 보상이 나가는 판만 세고, 12/2부터는 같은 멤버끼리 하루 8판까지만 세요.' },
        en: { title: 'One ranking: open room points', desc: 'The ranking page, Records and the home card\'s #1 now all show the open room points ranking (liar win +3 · player win +1 · liar loss −1). Only games that pay rewards count, and from 12/2 the same lineup counts 8 games a day at most.' },
      },
      {
        date: '11/29', icon: Users,
        ko: { title: '오픈방 참가 = 바로 테이블로', desc: '「오픈방 참가」를 누르면 기다릴 것 없이 열린 테이블에 바로 앉아요. 4명이 모이면 20초 뒤 시작하고, 그사이 홈에 「지금 바로 참가 · N자리 남음」으로 떠요. 대기 중인 사람에게는 "같이 시작할까요?" 팝업이 가요. 공개방 한 판이 끝나면 테이블이 자동으로 다시 열려 새로 온 사람도 다음 판에 함께해요.' },
        en: { title: 'Join open room = straight to a table', desc: 'Join open room now seats you at an open table at once. It starts 20 s after 4 are there, and meanwhile it shows on home as "Join now · N seats left"; players waiting in the queue get a "Start together?" popup. After every open game the table reopens by itself, so newcomers join the next game.' },
      },
      {
        date: '11/29', icon: DoorOpen,
        ko: { title: '나간 사람 때문에 기다리지 않아요', desc: '앱을 닫거나 연결이 25초 넘게 끊긴 사람은 토론·투표·검거 결정에서 기다리지 않아요. 남은 사람이 모두 고르면 바로 넘어가요. 그 사람 차례는 평소처럼 시간 초과로 넘어가고, 끝까지 돌아오지 않으면 그 판 결과·피스는 없어요. 한 판 더도 자리에 있는 사람만 세요.' },
        en: { title: 'No more waiting for players who left', desc: 'A player who closed the app or has been disconnected for over 25 s is no longer waited for in talk, votes or the arrest decision: once everyone still here has chosen, the game moves on. Their turn times out as usual, and if they never come back they get no result or pieces. Play again counts only the players who are here.' },
      },
      {
        date: '11/29', icon: Trophy,
        ko: { title: '공개방 랭킹이 승점으로 바뀌었어요', desc: '라이어로 이기면 +3, 플레이어로 이기면 +1, 라이어로 지면 −1점(플레이어 패는 0점). 랭킹엔 승점이 크게, 그 아래 라이어 ○승 · 플레이어 ○승이 함께 나와요.' },
        en: { title: 'Matchmaking ranking now uses points', desc: 'Liar win +3, player win +1, liar loss −1 (a player loss is 0). The board shows points, with liar and player wins underneath.' },
      },
      {
        date: '11/28', icon: Wrench,
        ko: { title: '채팅이 항상 최신 메시지에 머물러요', desc: '새 메시지가 오거나, 내가 보내거나, 키보드를 열거나, 단계가 바뀌어도 채팅이 맨 아래 최신 메시지를 보여줘요. 위로 올려 지난 말을 읽는 중엔 그대로 두고 「새 메시지 ↓」를 누르면 바로 내려가요.' },
        en: { title: 'The chat stays on the newest message', desc: 'New lines, your own lines, opening the keyboard and phase changes all keep the chat at the bottom. Scroll up to read and it stays put; tap "New messages ↓" to jump back down.' },
      },
      {
        date: '11/28', icon: MousePointerClick,
        ko: { title: '채팅 칠 때도 게임이 보여요 · 토론 +30초', desc: '키보드가 올라오면 채팅 위에 현재 상황(누구 차례·남은 시간·NEXT·내 제시어)과 모든 자리의 마지막 단서가 한 줄로 떠요. 채팅창에도 단서·투표·의심이 중계되고, 내 차례나 투표가 오면 큰 버튼으로 바로 돌아가요. 토론 시간은 한 사람당 한 번 「⏱ 토론 +30초」(모두 합쳐 최대 +90초).' },
        en: { title: 'See the game while you chat · talk +30 s', desc: 'With the keyboard up, a strip above the chat shows whose turn it is, the clock, NEXT, your word and every seat\'s last clue. The chat also narrates clues, votes and suspicion, and a big button takes you back when it is your turn or the vote. Talk time: ⏱ +30 s once each (+90 s at most in all).' },
      },
      {
        date: '11/28', icon: Scale,
        ko: { title: '라이어는 자기가 라이어인 걸 알아요', desc: '라이어는 제시어 없이 "당신은 라이어입니다" 카드만 받아요. 다른 사람들의 단어와 유사도를 보고 정체를 숨기며 정답을 추리하세요. 라이어는 첫 번째로 말하지 않아요.' },
        en: { title: 'The liar knows they are the liar', desc: 'The liar gets no word, just a "You are the liar" card. Read the others\' words and numbers to hide and work out the answer. The liar never speaks first.' },
      },
      {
        date: '11/28', icon: Users,
        ko: { title: '한 판 더 · 방 다시 열기 · 홈에서 사람 부르기', desc: '판이 끝나면 화면 아래에 큰 「다시 하기 n/4」 버튼이 고정돼요(준비한 자리엔 ✓). 4명이 준비하면 10초 뒤(모두 준비하면 바로) 같은 방에서 새 판이 시작돼요. 닫힌 방도 사람이 있으면 다시 열 수 있고, 방장이 나가면 다른 사람이 이어받아요. 「홈·대기열에 알리기」를 누르면 오픈방 신청자에게 팝업이 가고 홈 카드에 "지금 바로 참가"로 떠요.' },
        en: { title: 'One more, reopen, call players from home', desc: 'After a game a big Play again n/4 button stays pinned at the bottom (✓ on ready seats). With 4 ready a new game starts in 10 s (at once if everyone is), same room. A closed room with people still in it reopens, and a new host takes over if the host left. "Call players from home" pings everyone waiting for matchmaking and shows the table as "Join now" on the home card.' },
      },
      {
        date: '11/28', icon: Timer,
        ko: { title: '⏱ 시간 연장 +30초', desc: '단어가 안 떠오르면 내 차례에 「⏱ +30초」를 한 판에 한 번 누를 수 있어요. 누르면 모두에게 알림이 뜨고 그 자리에 ⏱ 표시가 남아요.' },
        en: { title: '⏱ +30 s time extension', desc: 'Stuck for a word? Press ⏱ +30 s on your turn, once a game. Everyone is told, and a ⏱ mark stays on your seat.' },
      },
      {
        date: '11/28', icon: BellRing,
        ko: { title: '튜토리얼, 도움말 말풍선, NEXT, 소리', desc: '처음 들어오면 튜토리얼이 떠요(다시 보지 않기 가능, ? 메뉴에서 다시 보기). 단계마다 말풍선 도움말, 다음 차례를 알려 주는 NEXT, 효과음·진동과 배경음(기본 꺼짐)이 생겼어요. 의심 1위는 채팅이 강조돼서 해명할 수 있어요. 한 번 나온 단어는 조사를 붙여도 다시 못 써요.' },
        en: { title: 'Tutorial, tips, NEXT and sound', desc: 'A tutorial opens the first time (turn it off, or reopen it from the ? menu). Tip bubbles at each step, a NEXT chip for the next speaker, sound effects with vibration and music (off by default). The most-suspected player\'s chat is highlighted so they can explain. A word already said can\'t come back, even with a particle.' },
      },
      {
        date: '11/28', icon: Scale,
        ko: { title: '최후의 발언 → 검거하기 / 다시 투표하기', desc: '지목된 사람은 20초 동안 변론하고, 나머지가 검거할지 다시 투표할지 정해요. 다시 투표는 한 판에 한 번(방금 지목된 사람 제외), 두 번째엔 풀어 주면 라이어 승리예요.' },
        en: { title: 'Last words → Arrest / Vote again', desc: 'The accused gets 20 s to defend themselves, then the others decide to arrest or vote again. Vote again happens once a game (without the accused); the second time, letting them go means the liar wins.' },
      },
      {
        date: '11/28', icon: Sparkles,
        ko: { title: '제시어 공개 쇼와 검거 판정', desc: '끝나면 한 명씩 카드를 뒤집어 제시어를 보여 주고, 라이어는 마지막에 가면을 벗어요. 이어서 「라이어 검거 성공!」 또는 「검거 실패…」 도장이 찍혀요. 차례가 된 사람은 테이블 위로 떠오르고 단서는 가운데에서 날아가요.' },
        en: { title: 'A word reveal and the verdict', desc: 'At the end each card flips in turn, the liar\'s last with the mask coming off, then a "Liar caught!" or "The liar got away…" stamp. The speaker now rises onto the table and each clue flies out from the centre.' },
      },
      {
        date: '11/28', icon: Wrench,
        ko: { title: '채팅에 제시어·정답 금지', desc: '띄어쓰기나 조사, 자모로 바꿔 써도 서버가 막아요. 상대 쪽 단어는 다른 사람 화면에서 가려져요.' },
        en: { title: 'No game words in chat', desc: 'The server stops them even with spaces, particles or loose jamo. A line with the other game word is hidden for everyone else.' },
      },
      {
        date: '11/28', icon: Timer,
        ko: { title: '제시어는 테이블 가운데에서 · 20초 타이머', desc: '내 차례가 되면 테이블 가운데에 제시어 칸이 열리고 20초가 줄어들어요. 시간이 다 되면 ⏰ 시간 초과로 다음 사람에게 넘어가요. 지목/한 바퀴 더, 투표, 정답 맞히기도 모두 가운데에서 해요.' },
        en: { title: 'Clues go in the middle of the table · 20 s timer', desc: 'On your turn a clue box opens in the middle of the table with a 20-second countdown. When time runs out it shows ⏰ Time out and passes on. Accuse / one more round, the vote and the liar\'s guess all happen in the middle too.' },
      },
      {
        date: '11/28', icon: PenLine,
        ko: { title: '입력 중 "…" 표시와 채팅 구분', desc: '누가 제시어나 채팅을 치고 있으면 아이콘 위에 "…"가 떠요. 내 차례에 채팅창에 단어 하나만 쓰면 "제시어로 낼까요?"라고 물어봐요.' },
        en: { title: 'Typing "…" and a clearer chat', desc: 'A "…" shows over a player\'s icon while they type a clue or a chat line. If you type a single word into chat on your turn, it asks whether to submit it as your clue.' },
      },
    ],
  },
  proposition_go: {
    name: { ko: '명제 바둑', en: 'Proposition Go' },
    items: [
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '명제가 참이 되면 더 잘 보여요', desc: '돌을 놓아 명제가 참이 되는 순간, 카드에 초록빛이 지나가고 체크가 톡 튀어나와요.' },
        en: { title: 'See a proposition turn true', desc: 'The moment a stone makes a proposition true, a green light runs across its card and the check mark pops.' },
      },
      {
        date: '11/29', icon: ShieldCheck,
        ko: { title: '오답은 +20초, 5번이면 그날 도전 끝', desc: '서버의 정답과 다른 배치를 보내면 랭킹 시간에 20초가 더해지고, 한 판에 오답이 5번이면 그날 도전이 끝나요. 게임판은 카드가 모두 맞는 배치만 보내니, 직접 풀면 오답이 나올 일은 없어요.' },
        en: { title: 'Wrong answers add 20 s; 5 end the day\'s run', desc: 'A placement that doesn\'t match the server\'s answer adds 20 s to your ranked time, and a 5th wrong answer ends the day\'s run. The board only sends a placement that fits every card, so solving it yourself never sends a wrong one.' },
      },
      {
        date: '11/28', icon: Trophy,
        ko: { title: '주간 랭킹과 주간 1위', desc: '매일 1위 20점, 2위 19점 … 20위 1점을 받아 수요일부터 일주일 동안 더해요. 게임 화면과 입장 화면에 주간 1위와 지난주 1위가 보이고, 랭킹은 오늘 / 이번 주 탭으로 볼 수 있어요.' },
        en: { title: 'Weekly ranking and the weekly #1', desc: 'Each day #1 gets 20 points, #2 19 … #20 1, added up over the week from Wednesday. The game and entry screens show the weekly #1 and last week\'s #1, and the ranking has Today / This week tabs.' },
      },
      {
        date: '11/28', icon: Timer,
        ko: { title: '시작 전에 "하루 한 번" 안내', desc: '오늘의 도전을 누르면 기록 기회는 하루 한 번이고 시작하면 시계가 멈추지 않는다는 안내가 먼저 나와요. 「연습 먼저」를 고르면 무제한 연습으로 가요. 이어서 풀 때는 묻지 않아요.' },
        en: { title: 'A "one try a day" notice before you start', desc: 'Starting today\'s challenge first tells you there is one ranked try a day and the clock never stops once it runs. "Practice first" takes you to unlimited practice. Resuming a run doesn\'t ask.' },
      },
      {
        date: '11/28', icon: Trophy,
        ko: { title: '5분 안에 풀면 피스, 1·2·3위는 피스 5개 더', desc: '오늘의 명제 바둑을 5분 안에(힌트 시간 포함) 풀면 피스 1개를 받아요. 다음 날 새 문제가 열리면 전날 1·2·3위가 피스 5개를 더 받고, 입장·결과 화면에 어제와 오늘의 포디움이 보여요.' },
        en: { title: 'Pieces for a 5-minute solve, 5 more for the top three', desc: "Solve today's Proposition Go within 5 minutes (hint time included) for 1 piece. When the next day's set opens, yesterday's top three get 5 more pieces, and the entry and result screens show yesterday's and today's podium." },
      },
      {
        date: '11/28', icon: Coins,
        ko: { title: '12/2부터 남은 피스는 현자의 징표가 돼요', desc: '12/2(수) 3W가 시작될 때 1W·2W에 남은 피스를 현자의 징표로 한꺼번에 교환해 드리고, 그 뒤로도 매주 수요일 남은 피스가 징표로 바뀌어 계속 남아요. 힌트·아이템에는 징표가 먼저 쓰이고, 다 쓰면 이번 주 피스를 써요.' },
        en: { title: "From 12/2, leftover pieces become Sage's Tokens", desc: "When week 3 starts on Wed 12/2, your leftover week 1 and week 2 pieces are exchanged for Sage's Tokens together, and every Wednesday after that the past week's leftover pieces become tokens that stay for good. Hints and items use tokens first, then this week's pieces." },
      },
      {
        date: '11/28', icon: Sparkles,
        ko: { title: '명제 바둑이 나왔어요 — PUZZLTHINK ORIGINAL 첫 퍼즐', desc: '색 바둑알을 놓아 모든 명제를 참으로 만드는 논리 퍼즐이에요. 매일 모두 같은 3문제를 시계 하나로 풀고(세 번째는 거짓말 찾기), 막히면 피스로 명제를 하나 더(+30초), 블랙피스로 돌 하나의 자리를(+40초) 받을 수 있어요. 힌트는 한 판에 3개까지예요.' },
        en: { title: 'Proposition Go is here — the first PUZZLTHINK ORIGINAL puzzle', desc: 'Place coloured stones so every proposition is true. Everyone plays the same three puzzles each day on one clock (the third hides a lie); stuck, a piece buys one more proposition (+30 s) and a black piece shows one stone (+40 s), up to 3 hints per run.' },
      },
    ],
  },
  gold_silver_bronze: {
    name: { ko: '금은동', en: 'Gold Silver Bronze' },
    items: [
      {
        date: '12/31', icon: Coins,
        ko: { title: '비긴 뒤 아무도 칩이 없으면 판돈을 나눠요', desc: '무승부로 아무도 기본 베팅을 낼 수 없게 되면, 비긴 사람끼리 판돈을 나눠 돌려받고 게임을 이어 가요. AI 대전과 친구 방 모두 같아요.' },
        en: { title: 'A tie that empties the table is shared', desc: 'When a tie leaves nobody able to pay the ante, the tied players share the pot and the game goes on, against the AI and in rooms alike.' },
      },
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI가 더 세졌어요', desc: '알을 고르고 베팅하기 전에 라운드를 더 깊이 읽어요. 1:1부터 4인전까지 모두예요. AI는 여전히 내 화면에 보이는 정보만 써요.' },
        en: { title: 'Hard AI is tougher', desc: 'It reads each round more deeply before it picks its stones and bets, from 1:1 to four players. It still uses only what your screen shows.' },
      },
      {
        date: '12/02', icon: Crosshair,
        ko: { title: '어려움: 상대 카운팅은 직접 세요', desc: 'AI 어려움에서는 상대의 남은 무게, 금·은·동 범위, 추리 노트를 가려요. 저울에 오른 무게로 직접 세거나, 징표·피스 2개로 그 판이 끝날 때까지 열 수 있어요(연 판은 인증서·피스 제외).' },
        en: { title: 'Hard: count the opponents yourself', desc: 'Against the Hard AI the opponents’ weight left, gold/silver/bronze ranges and notes are covered. Count from the scale, or open them until the match ends for 2 tokens or pieces (that match earns no certificate or pieces).' },
      },
      {
        date: '12/02', icon: ShieldCheck,
        ko: { title: '오픈 대전이 열렸고, 알은 서버가 지켜요', desc: '친구 방과 오픈 대전에서 내 주머니와 저울 위 알은 서버에만 있어요. 방장 화면에도 무게만 가고, 알은 쇼다운에서 내가 공개할 때만 보여요. 시간을 넘기면 서버가 가장 가벼운 알을 올려 주고, 방은 사람끼리 2~4명이에요.' },
        en: { title: 'Open matches, with the stones kept on the server', desc: "In friend rooms and open matches your pouch and the stones on the scale live on the server only; even the host's screen gets the weight. A hand shows only when its owner reveals it at a showdown. A late turn gets your lightest legal hand from the server; rooms are 2–4 people." },
      },
      {
        date: '12/02', icon: Sparkles,
        ko: { title: '금은동이 열렸어요', desc: '『더 타임 호텔』의 금·은·동 게임을 바둑알로 옮겼어요. 무게만 공개하고 금·은·동 바둑알을 저울에 올린 뒤 힛·스테이·다이로 겨뤄요. AI 보통·어려움(1:1·3인), 코치 추추의 튜토리얼, 친구 방 2~4인, 한 기기 모드.' },
        en: { title: 'Gold Silver Bronze is here', desc: "The Time Hotel's gold, silver and bronze game, played with go stones: put stones on the scale showing only the weight, then hit, stay or die. Normal and hard AI (1:1 or three players), a tutorial with coach Chuchu, friend rooms for 2–4 and a one-phone mode." },
      },
    ],
  },
  mine_oblivion: {
    name: { ko: '망각의 지뢰', en: 'Mine of Oblivion' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI가 더 세졌어요', desc: 'AI 대전 어려움 AI가 보물을 더 적극적으로 노리고, 지뢰가 있을 만한 곳을 더 조심해요. 내 지뢰를 보지 않는 것은 그대로이고, 보통과 친구 방도 그대로예요.' },
        en: { title: 'The Hard AI is stronger', desc: 'In AI matches Hard now goes after treasure harder and is warier of where mines are likely to be. It still never sees your mines; Normal and friend rooms are unchanged.' },
      },
      {
        date: '11/28', icon: Coins,
        ko: { title: '12/2부터 남은 피스는 현자의 징표가 돼요', desc: '12/2(수) 3W가 시작될 때 1W·2W에 남은 피스를 현자의 징표로 한꺼번에 교환해 드리고, 그 뒤로도 매주 수요일 남은 피스가 징표로 바뀌어 계속 남아요. 힌트·아이템에는 징표가 먼저 쓰이고, 다 쓰면 이번 주 피스를 써요.' },
        en: { title: "From 12/2, leftover pieces become Sage's Tokens", desc: "When week 3 starts on Wed 12/2, your leftover week 1 and week 2 pieces are exchanged for Sage's Tokens together, and every Wednesday after that the past week's leftover pieces become tokens that stay for good. Hints and items use tokens first, then this week's pieces." },
      },
      {
        date: '11/28', icon: Scale,
        ko: { title: '결과 화면에 점수 내역', desc: '보물(몇 번째에 찾았는지)·지뢰 감점·숫자 점수·합계를 두 사람 나란히 보여 주고, 차이가 가장 큰 줄을 승부처로 표시해요. 복기 끝에도 같은 내역이 나와요.' },
        en: { title: 'Score breakdown on the result', desc: 'Treasure (and in which order it was found), mine penalties, number points and the total, side by side, with the line that decided the game marked. The same breakdown ends the replay.' },
      },
      {
        date: '11/28', icon: Coins,
        ko: { title: 'AI 대전에 아이템이 생겼어요', desc: '회원은 피스로 탐지기(옆 칸 둘레 지뢰 수)·기억 되살리기(내 지뢰 2초), 블랙피스로 방폭복(다음 지뢰 한 번 무효)을 쓸 수 있어요. 아이템을 쓴 판은 어려움 인증·피스 획득·명예의 전당 승수에서 빠져요.' },
        en: { title: 'Items in AI matches', desc: 'Members can spend pieces on Detector (mines around a cell next to you) and Recall (your mines for 2 s), and a black piece on the Blast suit (your next mine costs nothing). Item games do not count for the Hard certificate, piece earnings or Hall wins.' },
      },
      {
        date: '11/28', icon: Sparkles,
        ko: { title: '망각의 지뢰가 열렸어요', desc: '데스게임 6회차 1:1 게임을 방송 규칙대로 옮겼어요. 지뢰 15개를 몰래 묻고, 내 지뢰마저 사라진 판을 걸으며 숫자를 기억해 보물을 찾아요. AI 보통·어려움과 친구·공개방 1:1.' },
        en: { title: 'Mine of Oblivion is here', desc: 'The 1:1 match from Death Game, with the broadcast rules: bury 15 secret mines, then walk a board that hides even yours, remembering the numbers to find treasure. Normal and hard AI, friend and open rooms.' },
      },
    ],
  },
  hidden_word_plus: {
    name: { ko: '히든 워드 확장판', en: 'Hidden Word: Expansion' },
    items: [
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '제목이 잘리지 않아요', desc: '휴대폰에서 끝이 잘리던 제목이 다 보여요. 대전을 준비하는 동안에는 모라가 기다려 줘요.' },
        en: { title: 'The title fits now', desc: 'The title is no longer cut off on phones, and MORA waits with you while a match is being set up.' },
      },
      {
        date: '11/29', icon: DoorOpen,
        ko: { title: '파티 방: 봉투 고르기에서 나간 사람을 기다리지 않아요', desc: '봉투를 고르는 중에 20초 넘게 연결이 끊긴 사람은 기다리지 않고 바로 시작해요. 그 사람 차례는 다른 차례처럼 시간 초과로 넘어가요.' },
        en: { title: 'Party rooms: the envelope pick no longer waits for leavers', desc: 'Someone disconnected for over 20 s while picking envelopes is no longer waited for, so the match starts. Their turns time out like any other.' },
      },
      {
        date: '11/28', icon: Users,
        ko: { title: '파티 방 6명까지 · 오픈 파티 방', desc: '파티 방에 6명까지 앉을 수 있고, 모두가 한 번씩만 출제해요(6명이면 6턴, 2라운드·2배 없음). 누구나 들어오는 오픈 파티 방도 앱에서 열 수 있고, 힌트와 답의 유사도는 서버가 계산해요.' },
        en: { title: 'Party rooms for up to 6 · open party rooms', desc: 'Party rooms seat six, and everyone sets once (six turns at a full table, no doubled round 2). Open party rooms (opened from the app) let anyone in, and the server scores every hint and answer.' },
      },
      {
        date: '11/28', icon: DoorOpen,
        ko: { title: '오픈 대전이 생겼어요 (방은 안드로이드 앱에서 열어요)', desc: '처음 보는 사람과 붙는 오픈 대전이에요. 1:1 대전만 열려요. 방은 Google Play에서 받는 앱에서만 열 수 있고, 참가는 웹·아이폰 어디서든 돼요. 봉투와 숨긴 단어는 서버가 맡아서 상대 화면에는 끝날 때까지 보이지 않아요.' },
        en: { title: 'Open matches are here (rooms open in the Android app)', desc: 'Matches against people you do not know. 1:1 only. Rooms are opened only in the Google Play app; anyone can join, on the web or an iPhone. The server holds the envelopes and hidden words, so the other side never sees yours before the turn ends.' },
      },
      {
        date: '11/28', icon: Undo2,
        ko: { title: '뒤로가기를 고치고, 끝난 판에 홈으로 버튼을 달았어요', desc: '대전 중 왼쪽 위 ← 가 먹히지 않던 문제를 고쳤고, 규칙·랭킹 창은 휴대폰 뒤로가기로 닫혀요. 대전 중 Google 로그인을 하면 하던 대전으로 돌아오고, 결과 화면에 홈으로 버튼이 생겼어요.' },
        en: { title: 'Back fixed, and a Home button after the match', desc: 'The ← at the top left now leaves a match, and the phone\'s back closes the rules and ranking popups. Signing in with Google mid-match brings you back to the match, and results now have a Home button.' },
      },
      {
        date: '11/27', icon: Wrench,
        ko: { title: 'MORA가 이미 나온 단어를 힌트로 다시 내던 문제를 고쳤어요', desc: '내가 답으로 냈다가 틀린 단어를 MORA가 다음 단계 힌트로 다시 내는 일이 있었어요. 이제 판에 나온 단어는 다시 나오지 않고, 친구 파티 방에서도 앞 단계에 나온 답은 다시 낼 수 없어요.' },
        en: { title: 'Fixed: MORA repeated a word already on the board', desc: 'MORA sometimes gave your wrong answer back to you as a hint in the next stage. Words already on the board no longer come back, and in party rooms an answer from an earlier stage cannot be given again.' },
      },
      {
        date: '11/27', icon: Users,
        ko: { title: '친구 2~5명 파티 방이 열렸어요', desc: '방송 메인매치처럼 모두가 한 번씩 출제하고 나머지가 동시에 답해요. 맞힌 사람마다 +1, 아무도 못 맞히면 출제자 +1·+2·+3, 2라운드는 2배. 내 봉투 단어는 나만 봐요.' },
        en: { title: 'Party rooms for 2–5 friends', desc: 'Like the show\'s main match: everyone sets once a round and the rest answer together. +1 for each right answer, +1/+2/+3 for the setter if nobody gets it, round 2 doubled. Only you see your envelope.' },
      },
      {
        date: '11/27', icon: Sparkles,
        ko: { title: '히든 워드 확장판 출시', desc: '감정·직업·장소·음식·문화까지, 서로 닮은 186단어가 30개 묶음으로 나와요. 95% 힌트로 묶음을 찾고 그 안에서 모라의 단어를 가려내세요. 모라의 힌트는 덜 직접적이고, 랭킹과 1위 아이콘은 확장판 따로예요. 로그인한 회원만 할 수 있어요.' },
        en: { title: 'Hidden Word: Expansion is here', desc: '186 look-alike words in 30 groups: feelings, jobs, places, food, culture. A 95% hint finds the group; then pick MORA\'s word out of it. MORA hints less directly, and the ranking and #1 icon are the Expansion\'s own. For signed-in members only.' },
      },
    ],
  },
  sniper_holdem: {
    name: { ko: '스나이퍼 홀덤', en: "Sniper Hold'em" },
    note: { ko: '의견은 언제든 버그 제보로 보내주세요. 고맙습니다!', en: 'Send us your thoughts any time with the bug report button. Thank you!' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 5인전 AI가 더 세졌어요', desc: 'AI 4명이 더 끈질기게 맞서고, 순위까지 생각하며 둬요. 1:1과 친구 방은 그대로예요.' },
        en: { title: 'Hard AI is tougher at five players', desc: 'The four AI seats hold on harder and play for their place. 1:1 and friend rooms are unchanged.' },
      },
      {
        date: '11/27', icon: History,
        ko: { title: '복기와 게임 보기가 생겼어요', desc: '게임이 끝나면 마지막 판을 잠깐 보여준 뒤 결과가 떠요. 결과 창의 「게임 보기」로 마지막 테이블로 돌아가고, 「복기하기」로 판마다 모두의 패·공유 카드·베팅 순서·저격·팟의 주인을 다시 볼 수 있어요(친구방에서는 내가 본 패만).' },
        en: { title: 'Replay and View game', desc: 'When a match ends, the last hand stays up for a moment before the result. "View game" takes you back to the final table, and "Replay" steps through every hand: all cards, the shared cards, each bet in order, the snipes and who took the pot (in rooms, only the cards you saw).' },
      },
      {
        date: '11/27', icon: Crosshair,
        ko: { title: '저격할 때 공유 카드와 베팅이 보여요', desc: '저격 창 안에 공유 카드 4장과 내 카드, 이번 판에 각자 건 칩과 포기한 사람, 팟이 함께 보여요. 테이블을 가리지 않고도 무엇을 저격할지 고를 수 있어요.' },
        en: { title: 'Shared cards and bets while sniping', desc: 'The snipe picker now shows the four shared cards, your cards, what each player put in this hand (and who folded) and the pot, so you can choose a snipe without the table hidden behind it.' },
      },
      {
        date: '11/27', icon: Bot,
        ko: { title: 'AI가 1칩씩 주고받는 레이즈를 멈췄어요', desc: 'AI끼리 1칩씩 끝없이 올리던 핑퐁이 사라졌어요. 이제 패가 확실하면 판돈의 절반 이상이나 올인으로 크게 걸고, 한 번 레이즈한 뒤 다시 올려 오면 콜·폴드하거나 크게 한 번만 받아쳐요. 성향에 따라 크게 거는 기준은 달라요.' },
        en: { title: 'The AI stopped trading 1-chip raises', desc: 'AIs no longer raise each other by 1 chip over and over. A clearly strong hand now bets half the pot or more, sometimes all in, and an AI that gets re-raised calls, folds or answers once with a big raise. How strong a hand must be to bet big depends on the personality.' },
      },
      {
        date: '11/27', icon: Bot,
        ko: { title: 'AI 상대 10가지 성향과 심리전', desc: '블러퍼, 바위, 콜링 스테이션, 저격 난사꾼, 큰 판만 노리는 독사 등 10가지 성향 중 매 판 무작위로 앉고 그날 기분도 달라요. 지난 판에 공개된 패와 저격을 기억해 당신의 버릇을 읽고, 가끔은 성향과 다르게 둬요. 대사도 하고, 진짜 성향은 결과 화면에서 공개돼요.' },
        en: { title: '10 AI personalities and mind games', desc: 'Bluffers, rocks, calling stations, trigger-happy snipers, a viper that waits for big pots and more: each match seats a random few, each in its own mood. They remember hands shown and snipes made to read your habits, sometimes play out of character, talk at the table, and their true styles are revealed at the end.' },
      },
      {
        date: '11/27', icon: Coins,
        ko: { title: '기본 베팅이 점점 올라요', desc: '처음 4라운드는 방송처럼 1칩, 그 뒤로 2라운드마다 올라서(2·3·4·6·8칩, 그다음 +3칩씩) 한 판이 늘어지지 않아요. AI 5인전은 보통 15라운드 안팎에 끝나요. 친구·공개방은 방장이 방송 규칙(1칩 고정)을 고를 수 있고, 테이블에 지금 기본 베팅과 다음에 오르는 라운드가 보여요.' },
        en: { title: 'The ante now rises', desc: 'One chip for the first 4 rounds, as on the show, then it goes up every 2 rounds (2, 3, 4, 6, 8, then +3 each time), so matches no longer drag: about 15 rounds at five against the AI. Room hosts can pick show rules (fixed 1 chip), and the table shows the ante and when it rises next.' },
      },
      {
        date: '11/27', icon: Sparkles,
        ko: { title: '스나이퍼 홀덤이 열렸어요', desc: '데블스 플랜 2(데스룸) 3일차 감옥 매치예요. 상대 족보를 숫자까지 맞혀 저격하면 꼴찌! AI 5인전·1:1, 친구·공개방 2~5명으로 할 수 있어요.' },
        en: { title: "Sniper Hold'em is open", desc: "The day-3 prison match of The Devil's Plan 2 (Death Room): name an opponent's exact hand and it ranks last. Five-player or 1:1 vs AI, and friend or open rooms for 2–5." },
      },
    ],
  },
  hidden_word: {
    name: { ko: '히든 워드', en: 'Hidden Word' },
    items: [
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '모라가 기다려 줘요', desc: '대전을 준비하거나 연결이 끊겼을 때, 빈 상자 대신 모라가 보여요.' },
        en: { title: 'MORA waits with you', desc: 'While a match is being set up, or when the connection drops, you now see MORA instead of an empty box.' },
      },
      {
        date: '12/17', icon: Sparkles,
        ko: { title: '히든 워드만의 첫 화면', desc: '들어오면 유사도 막대가 차오르는 장면과 큰 「AI와 바로 대전」 버튼이 먼저 보여요. 친구와 하기·공략도 바로 아래, 규칙은 그대로 아래에 있어요.' },
        en: { title: 'A new title screen', desc: 'The page now opens on a round of guesses filling up, with one big button to play the AI. Friends and the guide sit right under it; the rules are still below.' },
      },
      {
        date: '11/28', icon: Coins,
        ko: { title: '12/2부터 남은 피스는 현자의 징표가 돼요', desc: '12/2(수) 3W가 시작될 때 1W·2W에 남은 피스를 현자의 징표로 한꺼번에 교환해 드리고, 그 뒤로도 매주 수요일 남은 피스가 징표로 바뀌어 계속 남아요. 힌트·아이템에는 징표가 먼저 쓰이고, 다 쓰면 이번 주 피스를 써요.' },
        en: { title: "From 12/2, leftover pieces become Sage's Tokens", desc: "When week 3 starts on Wed 12/2, your leftover week 1 and week 2 pieces are exchanged for Sage's Tokens together, and every Wednesday after that the past week's leftover pieces become tokens that stay for good. Hints and items use tokens first, then this week's pieces." },
      },
      {
        date: '11/28', icon: DoorOpen,
        ko: { title: '오픈 대전이 생겼어요 (방은 안드로이드 앱에서 열어요)', desc: '처음 보는 사람과 붙는 오픈 대전이에요. 방은 Google Play에서 받는 앱에서만 열 수 있고, 참가는 웹·아이폰 어디서든 돼요. 봉투와 숨긴 단어는 서버가 맡아서 상대 화면에는 끝날 때까지 보이지 않아요.' },
        en: { title: 'Open matches are here (rooms open in the Android app)', desc: 'Matches against people you do not know. Rooms are opened only in the Google Play app; anyone can join, on the web or an iPhone. The server holds the envelopes and hidden words, so the other side never sees yours before the turn ends.' },
      },
      {
        date: '11/28', icon: Undo2,
        ko: { title: '뒤로가기를 고치고, 끝난 판에 홈으로 버튼을 달았어요', desc: '대전 중 왼쪽 위 ← 가 먹히지 않던 문제를 고쳤고, 규칙·랭킹 창은 휴대폰 뒤로가기로 닫혀요. 대전 중 Google 로그인을 하면 하던 대전으로 돌아오고, 결과 화면에 홈으로 버튼이 생겼어요.' },
        en: { title: 'Back fixed, and a Home button after the match', desc: 'The ← at the top left now leaves a match, and the phone\'s back closes the rules and ranking popups. Signing in with Google mid-match brings you back to the match, and results now have a Home button.' },
      },
      {
        date: '11/27', icon: Wrench,
        ko: { title: 'MORA가 이미 나온 단어를 힌트로 다시 내던 문제를 고쳤어요', desc: '내가 답으로 냈다가 틀린 단어를 MORA가 다음 단계 힌트로 다시 내는 일이 있었어요. 이제 판에 이미 나온 단어는 힌트로도, 마지막에 공개되는 가장 가까운 단어로도 다시 나오지 않아요.' },
        en: { title: 'Fixed: MORA repeated a word already on the board', desc: 'MORA sometimes gave your wrong answer back to you as a hint in the next stage. Words already on the board no longer come back as hints or as the revealed closest word.' },
      },
      {
        date: '11/27', icon: Sparkles,
        ko: { title: '히든 워드 확장판이 따로 나왔어요', desc: '닮은 단어 186개로 하는 확장판은 이제 자기 화면과 랭킹이 있는 게임이에요. 히든 워드는 기본 60단어로 하고, 첫 화면의 "확장판 하러 가기"로 넘어갈 수 있어요. 어젯밤 확장으로 둔 대전은 확장판 랭킹으로 옮겼어요.' },
        en: { title: 'Hidden Word: Expansion is now its own game', desc: 'The 186-word Expansion now has its own page and ranking. Hidden Word plays its 60 words again; "Play the Expansion" on its entry screen takes you over. Expansion matches played last night moved to the Expansion ranking.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '모라의 단어가 고르게 나와요', desc: '단어가 적은 묶음(주말)이 모라의 단어로 유난히 자주 나오던 것을 고쳤어요. 이제 모든 단어가 같은 확률로 나와요.' },
        en: { title: 'MORA’s words now come up evenly', desc: 'A word alone in its group (주말) used to be MORA’s word far more often than the rest. Every word is now equally likely.' },
      },
      {
        date: '11/26', icon: Users,
        ko: { title: '친구와 1:1 방이 열렸어요', desc: '링크나 4자리 코드로 친구를 불러 히든 워드를 1:1로 할 수 있어요. 규칙은 모라전과 같고, 답 2개는 피스 없이 단어마다 한 번. 친구 대전은 랭킹에 들어가지 않아요.' },
        en: { title: 'Friend rooms, one on one', desc: 'Invite a friend with a link or a 4-digit code and play Hidden Word 1:1. Same rules as against MORA; two answers are free once per word. Friend matches are not ranked.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '답 2개 제출은 이제 피스 1개를 써요', desc: '무료 찬스가 없어지고, 경쟁전 피스 1개를 쓰면 단어마다 한 번 답을 2개 낼 수 있어요. 쓴 피스는 경쟁전 개수에서 빠집니다.' },
        en: { title: 'Two answers now cost 1 piece', desc: 'The free chance is gone: once per word you can spend 1 race piece to give two answers. Spent pieces come off your race count.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '모라가 힌트로 나온 단어를 답으로 내던 문제를 고쳤어요', desc: '힌트로 나온 단어는 정답이 될 수 없어요. 이제 모라는 앞 차에 나온 힌트를 답으로 내지 않고, 내가 힌트 단어를 답으로 적으면 횟수를 쓰지 않고 다시 적게 해 줘요.' },
        en: { title: 'Fixed: MORA answering with a word that was already a hint', desc: 'A hint can never be the hidden word. MORA no longer answers with a hint from an earlier stage, and if you write a hint as your answer it is refused without using up the guess.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '랭킹 점수가 바뀌었어요: 평균 승점 + 판수 보너스', desc: '승점 합계 대신 한 판 평균 승점에 판당 0.3점(20판까지, 최대 +6)을 더해 순위를 매겨요. 3판을 끝내면 순위에 올라요.' },
        en: { title: 'New ranking score: average points + a bonus for matches played', desc: 'Instead of the total, ranks use your average points per match plus 0.3 per match (up to 20, max +6). You are ranked from 3 finished matches.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '히든 워드 출시 — AI 모라와 승점전', desc: '유사도 힌트로 서로의 단어를 맞히는 2라운드 승점전이에요. 끝낸 대전의 평균 승점으로 랭킹을 겨루고, 1위는 히든 워드 아이콘을 가져가요.' },
        en: { title: 'Hidden Word is here — a point match against MORA', desc: 'Two rounds of finding each other\'s word from similarity hints. Your average points per finished match make the ranking, and #1 holds the Hidden Word icon.' },
      },
    ],
  },
  equation_signal: {
    name: { ko: '수식 신호등', en: 'Equation Traffic Light' },
    note: { ko: '의견은 언제든 버그 제보로 보내주세요. 고맙습니다!', en: 'Send us your thoughts any time with the bug report button. Thank you!' },
    items: [
      {
        date: '11/28', icon: Swords,
        ko: { title: '새 모드: 1:1 출제 대결', desc: '친구 방·공개방에서 둘이 3분 동안 서로 풀 수식을 내고, 동시에 상대의 수식을 맞혀요. 맞힌 쪽이 이기고, 둘 다 맞히면 제출이 적은 쪽, 같으면 더 빨리 맞힌 쪽이 이겨요.' },
        en: { title: 'New mode: 1:1 puzzle duel', desc: 'In a friend or open room, each of you writes an equation in 3 minutes, then you both find the other\'s at once. Solving wins; if both solve, fewer guesses wins, then the faster solve.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '친구·공개방: 방장에게 상대 수식이 보이던 문제 수정', desc: '라운드 중에는 방장에게도 다른 사람의 제출이 신호 색으로만 보여요. 숫자와 기호는 라운드가 끝나면 공개돼요.' },
        en: { title: 'Rooms: the host no longer sees other players\' equations', desc: 'During a round the host, like everyone else, sees only the signal colours of other players\' guesses. Symbols show once the round ends.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '수식 신호등이 열렸어요', desc: '데블스 플랜 3 결승 3회전 게임이에요. 연습하기, 10분 챌린지(랭킹), 친구·공개방 2~4명 대결을 할 수 있어요.' },
        en: { title: 'Equation Traffic Light is open', desc: 'The third game of the Devil\'s Plan 3 final. Practice, a ranked 10-minute challenge, and friend or open rooms for 2–4.' },
      },
    ],
  },
  equation_tower: {
    name: { ko: '수식의 탑', en: 'Tower of Equations' },
    note: { ko: '의견은 언제든 버그 제보로 보내주세요. 고맙습니다!', en: 'Send us your thoughts any time with the bug report button. Thank you!' },
    items: [
      {
        date: '11/26', icon: Scale,
        ko: { title: '난이도 보통·어려움, 챌린지는 어려움으로', desc: '연습과 친구·공개방에서 보통·어려움을 고를 수 있어요. 어려움은 최소 이동 4회 이상, × 블록 2개에 더 큰 타깃. 10분 챌린지와 랭킹은 어려움으로만 진행되고, 지금까지의 기록은 그대로 남아요.' },
        en: { title: 'Normal and Hard; the challenge is Hard', desc: 'Pick Normal or Hard in practice and in friend or open rooms. Hard asks for 4 or more moves at best, with two × blocks and bigger targets. The 10-minute challenge and its ranking are Hard only, and records so far stay.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '보통은 최소 2~3회, ×·÷ 쓰는 탑 위주', desc: '보통도 최소 이동 2회만 나오지 않고 3회 문제가 더 자주 나와요. ×나 ÷를 써야 하는 탑이 답으로 많이 나옵니다.' },
        en: { title: 'Normal: 2–3 moves, more × and ÷', desc: 'Normal rounds now ask for 3 moves more often than 2, and more answers need × or ÷.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '×·÷를 먼저 계산해요', desc: '탑의 수식을 보통 수식처럼 ×·÷부터 계산해요. 7+7+2÷2−5는 이제 3이 아니라 10입니다.' },
        en: { title: '× and ÷ come first', desc: 'A tower is now worked out like an ordinary formula, × and ÷ before + and −: 7+7+2÷2−5 is 10, not 3.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '블록은 소수 2·3·5·7, 탑은 3~5층', desc: '블록의 숫자가 소수 네 가지(2, 3, 5, 7)로만 나와요. 목표 층수도 2층 없이 3~5층만 나옵니다.' },
        en: { title: 'Prime blocks (2, 3, 5, 7) and towers of 3 to 5', desc: 'Blocks now carry only the four primes 2, 3, 5 and 7, and the asked height is always 3 to 5 blocks, never 2.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '자리가 4칸으로 늘었어요', desc: '블록을 놓을 자리가 3칸에서 4칸이 됐어요. 옮길 여유가 생겨서 더 다양한 방법으로 탑을 쌓을 수 있어요.' },
        en: { title: 'Four stacks instead of three', desc: 'There are now four places to put blocks, so there is more room to move and more ways to build a tower.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '수식의 탑이 열렸어요', desc: '데블스 플랜 3 감옥 매치 게임이에요. 연습하기, 10분 챌린지(랭킹), 친구·공개방 2~4명 버저 대결을 할 수 있어요.' },
        en: { title: 'Tower of Equations is open', desc: 'A prison match from The Devil\'s Plan 3. Practice, a ranked 10-minute challenge, and a buzzer game in friend or open rooms for 2–4.' },
      },
    ],
  },
  time_auction: {
    name: { ko: '시간 경매', en: 'Time Auction' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI가 더 세졌어요', desc: 'AI 대전 어려움에서 몇몇 AI가 남은 경매를 끝까지 내다보고 시간을 나눠 써요. 그게 누구인지는 매 판 달라요. 보통과 친구 방은 그대로예요.' },
        en: { title: 'The Hard AI is stronger', desc: 'In Hard AI matches some of the AIs now plan their time over every auction still to come, and which ones changes each match. Normal and friend rooms are unchanged.' },
      },
      {
        date: '11/27', icon: Timer,
        ko: { title: '버튼을 계속 누르지 않아도 돼요', desc: '한 번 누르면 시작하고, 다시 누르면 멈춰요. 카운트다운 안에 다시 누르면 포기, 그 뒤에 누르면 그 시간에 입찰이 끝나요.' },
        en: { title: 'No more holding the button', desc: 'One tap starts and the next tap stops. Tap again during the countdown to drop out; after it, your tap ends your bid at that time.' },
      },
      {
        date: '11/27', icon: Timer,
        ko: { title: '내 남은 시간이 보여요 · 기본은 표준 5분', desc: '버튼 위에 내 남은 시간이 보이고, 누르는 동안 0.1초 단위로 줄어요. 다른 사람의 시간은 그대로 비공개예요(친구 방은 방장이 방송처럼 숨길 수 있어요). 기본 경매는 표준 5분 × 13경매가 됐어요.' },
        en: { title: 'See your own time · Standard 5:00 by default', desc: 'Your remaining time now shows above the button and drains to 0.1 s while you hold; everyone else\'s stays hidden (friend-room hosts can hide it as on the show). The default is now Standard, 5:00 × 13 auctions.' },
      },
      {
        date: '11/27', icon: Sparkles,
        ko: { title: '시간 경매가 열렸어요', desc: '데블스 플랜 2 감옥매치를 방송 규칙대로 옮겼어요. 경매마다 바둑알 하나가 올라오고 버튼을 가장 오래 누른 사람이 가져가요. PUZZLTHINK 아이콘이 바둑알로 올라오고, 좋은 아이콘일수록 점수가 커요(중급 2점, 마지막 최상급 3점 · 실제 아이콘은 지급되지 않아요). 가장 먼저 손을 뗀 사람은 헬모드 마이너스 바둑알(−1)을 받아요. AI는 10명의 캐릭터 중 5명이 매 판 다른 기분으로 앉아요. 친구·공개방 2~6명.' },
        en: { title: 'Time Auction is open', desc: "The Devil's Plan 2 prison match with the broadcast rules: each auction puts up one go stone and whoever holds longest takes it. PUZZLTHINK icons go up as pieces and better icons score more (mid-tier 2, the last top icon 3; no real icon is granted); whoever lets go first takes the hell-mode minus stone (−1). Five of ten AI characters sit each match, each in a different mood; 2–6 in rooms." },
      },
    ],
  },
  blockstack: {
    name: { ko: '블록쌓기', en: 'Block Stack' },
    note: { ko: '새 게임이에요. 의견은 언제든 버그 제보로 보내주세요!', en: 'A brand-new game. Send us your thoughts any time with the bug report button!' },
    items: [
      {
        date: '12/12', icon: Eye,
        ko: { title: '판 둘레 방향 글씨가 더 잘 보여요', desc: '바닥 판 둘레의 뒤·왼쪽·오른쪽 글씨를 더 밝게 했어요.' },
        en: { title: 'Side labels are easier to read', desc: 'The back, left and right labels around the base grid are brighter.' },
      },
      {
        date: '11/30', icon: Crown,
        ko: { title: '유리 블록 1위는 크리스털 왕관', desc: '유리 블록 랭킹 1위의 아이콘이 크리스털 왕관으로 바뀌었어요. 얼음 보석 안에 유리 블록 캐릭터가 있고, 다른 1위 아이콘보다 한 단계 높은 등급이라 대전에서도 무지갯빛 테두리로 빛나요. 1위를 내주면 왕관도 새 1위에게 넘어가요.' },
        en: { title: 'A Crystal Crown for glass #1', desc: 'The glass-mode #1 icon is now a Crystal Crown: a glass block character inside an ice jewel, one grade above the other #1 icons, with a rainbow rim in matches. Lose #1 and the crown moves to the new #1.' },
      },
      {
        date: '11/30', icon: Settings2,
        ko: { title: '기본 / 유리 모드를 토글로 나눴어요', desc: '게임 화면 제목 아래 토글에서 기본과 유리를 고르면 그 모드의 설명, 보유 맵 랭킹, 시간 랭킹만 보여요. 아래 「게임 시작」은 고른 모드의 새 맵으로 바로 시작해요.' },
        en: { title: 'Base and glass modes have their own switch', desc: 'Pick base or glass with the switch under the title: you see only that mode\'s description, map ranking and fastest times, and "Start" at the bottom opens a new map in that mode.' },
      },
      {
        date: '11/30', icon: Sparkles,
        ko: { title: '블록쌓기가 열렸어요', desc: '위·앞·오른쪽·뒤·왼쪽 그림 다섯 장에 맞게 표정 있는 색 블록을 쌓는 퍼즐이에요. 기본은 5×5 두 판 기록전, 유리 블록 모드는 투명 블록이 섞인 한 판 기록전(랭킹 따로). 클리어할수록 「내 블록 탑」 아이콘이 자라요.' },
        en: { title: 'Block Stack is open', desc: 'Stack cheerful coloured block characters to match five drawings. Base mode is two 5×5 boards on one clock; glass mode is one board with see-through cubes (its own ranking). Your "My Block Tower" icon grows as you clear maps.' },
      },
    ],
  },
  hit_stay: {
    name: { ko: 'Hit,Stay', en: 'Hit,Stay' },
    note: { ko: '의견은 언제든 버그 제보로 보내주세요. 고맙습니다!', en: 'Send us your thoughts any time with the bug report button. Thank you!' },
    items: [
      {
        date: '12/25', icon: Coins,
        ko: { title: '베팅한 칩이 쌓여 보여요', desc: '베팅 현황에 낸 만큼 칩이 놓여요. 상대 카드가 커지고, 선 표시가 있어도 카드 줄이 나란해요.' },
        en: { title: 'See the chips go in', desc: "The bet board now lays out the chips each player has put in. Opponents' cards are larger and line up, whoever goes first." },
      },
      {
        date: '12/11', icon: Bot,
        ko: { title: 'AI가 올인에 무조건 포기하지 않아요', desc: '매번 끝까지 올리는 사람을 AI가 알아보고, 둘만 남으면 좋은 패로 받아요. 올인만 반복하는 전략은 이제 손해예요.' },
        en: { title: 'AIs no longer fold to every all-in', desc: 'AIs notice a player who raises to the limit every time and call with good hands once it is one on one. Going all-in every round now loses chips.' },
      },
      {
        date: '12/09', icon: Bot,
        ko: { title: 'AI끼리 레이즈를 끝없이 주고받지 않아요', desc: 'AI는 한 번의 베팅에서 많아야 두 번만 레이즈해요. AI끼리 1개씩 올리며 베팅이 길게 늘어지던 일이 줄었어요.' },
        en: { title: 'AIs no longer raise back and forth for ages', desc: 'An AI now raises at most twice in one betting round, so AIs no longer drag a bet out by raising one chip at a time.' },
      },
      {
        date: '11/27', icon: Users,
        ko: { title: 'AI가 열 명이 됐어요', desc: '빈자리 넷에 열 명 중 서로 다른 AI가 무작위로 앉아요. 모두 같은 계산으로 최선을 찾고 위험을 대하는 성향만 달라요. 이번 판에서 누가 허세로 레이즈했는지도 기억하고, 결과 화면에서 각자의 성향이 공개돼요.' },
        en: { title: 'Ten AI players now', desc: 'The four empty seats get four different AIs out of ten. All find the best move with the same calculation and differ only in how they treat risk; they remember who raised on air this match, and the result screen reveals each style.' },
      },
      {
        date: '11/25', icon: Coins,
        ko: { title: '한 판이 더 빨리 끝나요 (기본 베팅 변경)', desc: '기본 베팅이 2라운드마다 1칩씩 오르다가, 17라운드부터는 2라운드마다 5칩씩 올라요. 칩이 가장 적은 사람이 낼 수 있는 만큼까지만 걸어요. 한 판이 보통 24라운드 안팎이에요.' },
        en: { title: 'Shorter matches (new ante schedule)', desc: 'The ante goes up by 1 every 2 rounds, then by 5 every 2 rounds from round 17, never above the smallest stack. A match now runs about 24 rounds.' },
      },
      {
        date: '11/25', icon: Users,
        ko: { title: '친구·공개방: 1:1부터 5명까지, AI 넣기/빼기', desc: '방장이 대기실에서 AI로 빈자리를 채울지 고를 수 있어요. AI를 빼면 모인 사람끼리(2~5명) 해요.' },
        en: { title: 'Rooms: 1:1 up to five, with or without AI', desc: 'In the lobby the host chooses whether AI fills the empty seats. Without AI, just the people there play (2–5).' },
      },
      {
        date: '11/25', icon: Bot,
        ko: { title: '루나 AI가 HIT만 계속하던 문제를 고쳤어요', desc: '이미 진 판에서 덱이 빌 때까지 카드를 받던 버그예요. 이제 다른 AI처럼 판단해요.' },
        en: { title: 'LUNA no longer hits until the deck runs out', desc: 'In a hand already lost, LUNA kept drawing every card. It now decides like the other AIs.' },
      },
      {
        date: '11/25', icon: Trophy,
        ko: { title: '기록·랭킹, 패보기, 턴 시간', desc: '1위는 승리로 기록돼 명예의 전당·랭킹에 올라가요. 패보기로 모두의 공개 카드와 지난 라운드 패를 볼 수 있어요. 카드 공개 10초, 방에서는 턴당 30초예요.' },
        en: { title: 'Records and rankings, hands view, turn clocks', desc: '1st place counts as a win in the Hall of Fame and rankings. The hands view shows every visible card and last round\'s hands. 10 s to show a card; 30 s per turn in rooms.' },
      },
      {
        date: '11/24', icon: Sparkles,
        ko: { title: 'Hit,Stay 출시', desc: '데블스 플랜 3 준결승 메인매치를 웹으로. AI 4명과, 또는 친구·공개방에서 할 수 있어요.' },
        en: { title: 'Hit,Stay is out', desc: 'The Devil\'s Plan 3 semifinal main match on the web: against four AIs, or in friend and open rooms.' },
      },
    ],
  },
  slitherlink: {
    name: { ko: '슬리더링크', en: 'Slitherlink' },
    note: { ko: '플레이어분이 보내주신 의견을 반영했어요. 고맙습니다!', en: "Made from players' feedback. Thank you!" },
    items: [
      {
        date: '01/01', icon: Music2,
        ko: { title: '두 번째 배경음악이 생겼어요', desc: '새 곡 「Where the Storm Breaks」가 지금까지의 곡과 번갈아 흘러요. 위쪽 음표 버튼으로 끄고 켤 수 있어요. 음악: AI 생성 (Google Gemini)' },
        en: { title: 'A second background track', desc: 'A new track, “Where the Storm Breaks”, now takes turns with the first one. The note button at the top turns the music off or on. Music: AI-generated (Google Gemini)' },
      },
      {
        date: '12/25', icon: BellRing,
        ko: { title: '내 맵을 뺏기면 알림을 받을 수 있어요', desc: '기록실의 알림 설정에서 켜면, 누가 내 맵을 가져갔을 때 휴대폰이나 PC로 알려 드려요. 처음에는 꺼져 있고, 다른 맵 뺏기 게임의 맵도 함께 알려 드려요.' },
        en: { title: 'Get a notification when your map is taken', desc: 'Turn it on in Records → Notification settings and we tell you on your phone or PC when someone takes your map. It starts off, and covers your maps in the other steal-the-map games too.' },
      },
      {
        date: '12/17', icon: Sparkles,
        ko: { title: '슬리더링크만의 첫 화면', desc: '들어오면 고리가 저절로 그려지는 판과 큰 「바로 플레이」 버튼이 먼저 보여요. 새로운 챌린지·지역대항전·연습은 버튼 아래 칩으로 골라요.' },
        en: { title: 'A new title screen', desc: 'The page now opens on a board drawing its own loop, with one big Play button. Pick New challenge, Region Clash or Practice from the chips under it.' },
      },
      {
        date: '12/20', icon: MapIcon,
        ko: { title: '대항전이 퍼즐띵크 지역대전으로 바뀌었어요', desc: '지역대전이 슬리더링크를 떠나 자기 페이지로 옮겼어요. 한 지도에 안개 슬리더·슬리더링크(11×11~13×13)·3개의 문 칸이 섞여 있고, 우리 지역 칸 5개를 한 줄로 이으면 +5점이에요.' },
        en: { title: 'The Region Clash is now the PUZZLTHINK Region War', desc: 'The region war has its own page now. One map mixes Fog Slither, Slitherlink (11×11 to 13×13) and 3 Doors cells, and five of your cells in a row are worth +5.' },
      },
      {
        date: '12/12', icon: ShieldCheck,
        ko: { title: '대항전에 들어가면 무효 기준을 알려 드려요', desc: '답을 보고 따라 그린 기록, 풀이 프로그램, 여러 계정이나 대리 플레이는 무효가 되고 대항전에 더 참가할 수 없어요. 시즌마다 처음 들어갈 때 안내가 뜨고, 「무효 기준」으로 다시 볼 수 있어요.' },
        en: { title: 'The Region Clash shows what gets voided', desc: 'Traced answers, solver programs, multiple accounts or someone playing for you are voided and barred from the Clash. The notice shows on your first visit each season and under 「Fair play」 any time.' },
      },
      {
        date: '12/06', icon: Smartphone,
        ko: { title: '폰에서 힌트는 한 번 더 눌러야 켜져요', desc: '펜·지우개·마커를 빠르게 바꾸다 바로 아래 힌트 버튼이 눌리고, 다음에 판을 누르면 힌트가 쓰이는 일이 있었어요. 폰에서는 힌트 줄을 도구 줄과 떨어뜨리고, 버튼을 한 번 더 눌러야 힌트를 고를 수 있게 했어요.' },
        en: { title: 'On phones, the hint button needs a second tap', desc: 'Switching between pen, eraser and marker fast could hit the hint button just below, and the next tap on the board spent a hint. On phones the hint row now sits apart from the tools, and you tap it twice to pick a hint spot.' },
      },
      {
        date: '12/06', icon: Timer,
        ko: { title: '맵 뺏기: 화면에 보인 시간대로 판정해요', desc: '화면엔 시간이 남았는데 서버가 늦었다고 판정하는 일이 있었어요. 이제 시계는 판을 받으러 가는 순간부터 흐르고(서버와 같은 기준), 판정도 화면에 보인 시간에 맞춰요.' },
        en: { title: 'Takeovers: judged by the time you saw', desc: 'A takeover could be judged too slow while the screen still showed time left. The clock now starts the moment the board is requested, as the server\'s does, and the result follows the time on your screen.' },
      },
      {
        date: '12/04', icon: Wrench,
        ko: { title: '다 풀고 화면이 꺼져도 기록 미인정이 뜨지 않아요', desc: '마지막 선을 긋자마자 폰 화면이 꺼지면, 서버 시계가 그동안 계속 흘러 「기록 미인정」이 뜨는 경우가 있었어요. 이제 마지막 수로 완성된 판은 그 때문에 미인정되지 않아요. 기록은 전처럼 서버가 잰 시간이에요.' },
        en: { title: 'A screen that sleeps right after the last line no longer voids a clear', desc: "If your phone screen went off right after the last line, the server's clock kept running and the clear could be left uncounted. A board finished by its last move is no longer voided for that. The time is still the server's." },
      },
      {
        date: '12/02', icon: DoorOpen,
        ko: { title: '지역대항전: 5초 이상 떠나면 미인정', desc: '도전 중에 탭이나 창을 5초 이상 떠나면 이번 도전은 미인정되고, 떠난 판은 다시 도전할 수 없어요. 5초 안에 돌아오면 그대로 이어서 풀 수 있어요. 지역대항전은 이제 시계가 멈추지 않고, 도전 중에 뒤로가기를 누르면 나갈지 한 번 더 물어요(나가면 그 맵은 다시 도전할 수 없어요).' },
        en: { title: 'Region Clash: leave for 5 seconds and it won\'t count', desc: "Leave the tab or window for 5 seconds or more during a try and it won't count, and that board can't be tried again. Come back within 5 seconds and you carry on as before. The Region Clash clock no longer stops, and pressing back during a try asks before you leave (leave and that map can't be tried again)." },
      },
      {
        date: '12/02', icon: ShieldCheck,
        ko: { title: '지역대항전이 더 공정해졌어요', desc: '직접 풀지 않고 정답을 따라 그린 풀이는 이제 칸을 차지하지 못해요. 이미 그렇게 얻은 칸은 무효로 돌렸어요. 직접 푸셨는데 인정되지 않았다면 결과 화면의 버튼으로 알려 주세요.' },
        en: { title: 'A fairer Region Clash', desc: "A clear that traces the answer instead of solving the board no longer takes a cell, and cells taken that way have been voided. If you solved it yourself and it wasn't counted, tell us with the button on the result screen." },
      },
      {
        date: '12/01', icon: Swords,
        ko: { title: '새 모드 「슬리더링크 지역대항전」: 지역 땅따먹기', desc: '11×11 거대한 슬리더링크 판의 칸마다 맵이 하나씩 있어요. 내 지역(서울·경기·부산 등 9곳)을 고르고, 빈 칸은 먼저 풀면, 다른 지역 칸은 우리 땅과 붙어 있을 때 기록보다 빨리 풀면 우리 지역 색으로 채워져요. 칸마다 한 번씩, 힌트 없이 도전하고(내 칸을 뺏기면 새 맵으로 한 번 더), 매주 월요일에 빈 판으로 새 시즌이 시작돼요. 닉네임 옆에 지역이 표시되고, 지역대항전 참가·깃발·우승 지역·지역왕·왕좌의 주인 아이콘을 받을 수 있어요.' },
        en: { title: 'New mode: Slitherlink Region Clash', desc: "Each cell of a giant 11×11 Slitherlink board has its own puzzle. Pick your region (one of nine): solve an empty cell first, or beat the record of another region's cell next to your land, and it fills with your region's colour. One try per cell, no hints (lose a cell you held and you get one retake on a new board), and a new season on an empty board every Monday. Your region shows next to your nickname, and there are icons to earn: Region Clash Entry, Flag, Winning Region, Region King and Lord of the Throne." },
      },
      {
        date: '11/29', icon: Wrench,
        ko: { title: '앱을 내렸다 와도 기록이 인정돼요', desc: '폰에서 챌린지 도중 다른 앱으로 갔다 오면, 서버 시계가 멈추지 않아 풀고 나서 「기록 미인정」이 뜨는 경우가 있었어요. 이제 나가는 순간 서버 시계도 확실히 멈춰요.' },
        en: { title: 'Breaks on your phone no longer void a clear', desc: "Leaving for another app mid-challenge on a phone could leave the server's clock running, so the clear was not counted. The server's clock now stops the moment you leave." },
      },
      {
        date: '11/29', icon: Save,
        ko: { title: '챌린지를 저장하고 이어서 풀 수 있어요', desc: '풀던 중에 다른 앱으로 가거나 화면을 끄면 시간이 멈추고 판이 저장돼요. 다시 들어와 「이어하기」를 누르면 멈춘 시간부터 계속돼요. 화면을 벗어났다고 기록이 인정되지 않는 규칙은 없앴어요.' },
        en: { title: 'Save a challenge and pick it up later', desc: 'Leave for another app or turn the screen off mid-board and the clock stops with your board saved. Come back and tap Resume to carry on from where the clock stopped. Leaving the board no longer voids a record.' },
      },
      {
        date: '11/29', icon: ShieldCheck,
        ko: { title: '챌린지 기록 검사가 더 꼼꼼해졌어요', desc: '새로운 맵·맵 뺏기 기록은 이제 수를 둔 간격까지 확인해요. 직접 푼 판은 전처럼 그대로 인정돼요. 잘못 걸렸다면 결과 화면의 「오류 제보하기」로 알려 주세요.' },
        en: { title: 'Challenge runs are checked more closely', desc: 'New-map and take-over clears are now also checked for the timing of their moves. Boards you solve yourself count as before. If yours was caught by mistake, use "Report an error" on the result screen.' },
      },
      {
        date: '11/28', icon: Wrench,
        ko: { title: '기록 도전: 시작할 때 본 기록 안에 깨면 성공이에요', desc: '도전하는 사이 다른 사람이 더 빠른 기록으로 맵을 가져가면 실패로 처리되던 문제를 고쳤어요. 이제 시작할 때 보인 기록 안에 깨면 성공으로 남고, 맵은 더 빠른 기록을 가진 사람에게 그대로 있어요. 그동안 이렇게 실패 처리된 판도 성공으로 되돌렸어요.' },
        en: { title: 'Record attempts: beat the record you were shown and it counts', desc: 'If someone took the map with a faster time while you were playing, your run used to be recorded as a fail. Now a run inside the record shown at the start is a clear, and the map stays with the faster holder. Runs recorded as fails this way were restored as clears.' },
      },
      {
        date: '11/28', icon: Coins,
        ko: { title: '12/2부터 남은 피스는 현자의 징표가 돼요', desc: '12/2(수) 3W가 시작될 때 1W·2W에 남은 피스를 현자의 징표로 한꺼번에 교환해 드리고, 그 뒤로도 매주 수요일 남은 피스가 징표로 바뀌어 계속 남아요. 힌트·아이템에는 징표가 먼저 쓰이고, 다 쓰면 이번 주 피스를 써요.' },
        en: { title: "From 12/2, leftover pieces become Sage's Tokens", desc: "When week 3 starts on Wed 12/2, your leftover week 1 and week 2 pieces are exchanged for Sage's Tokens together, and every Wednesday after that the past week's leftover pieces become tokens that stay for good. Hints and items use tokens first, then this week's pieces." },
      },
      {
        date: '11/27', icon: Sparkles,
        ko: { title: '크리스마스 테마가 나왔어요 (기본 적용)', desc: "사탕 지팡이 숫자와 꼬마전구 선, 눈 내리는 밤으로 바뀌었어요. 클리어하면 고리를 따라 불이 켜져요. 위쪽 '테마' 버튼에서 예전 '기본' 보드로 돌아가거나 효과를 끌 수 있어요." },
        en: { title: 'New Christmas theme (on by default)', desc: "Candy-cane numbers, fairy-light lines and a snowy night. On a clear the lights switch on around the loop. The 'Theme' button at the top brings back the Classic board or turns the effects off." },
      },
      {
        date: '11/27', icon: Share2,
        ko: { title: '클리어 카드를 SNS에 공유할 수 있어요', desc: '풀고 나면 내 보드와 기록이 담긴 카드 이미지가 만들어져요. 휴대폰에서는 카톡·인스타·X로 바로 보내고, 저장하거나 링크만 복사할 수도 있어요.' },
        en: { title: 'Share a clear card', desc: 'After a clear you get a picture of your solved board and time. On a phone send it straight to any app, or save it, or copy the link.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '챌린지 힌트는 이제 피스 1개를 써요', desc: '새로운 맵·맵 뺏기의 힌트(판마다 1번)는 경쟁전 피스 1개를 쓰고, 쓴 피스는 경쟁전 개수에서 빠져요. 연습 모드 힌트는 그대로 무료예요.' },
        en: { title: 'A challenge hint now costs 1 piece', desc: 'The one hint in New map and Take a map spends 1 race piece, which comes off your race count. Practice hints stay free.' },
      },
      {
        date: '11/25', icon: History,
        ko: { title: '내 풀이 복기에서 정답길을 같이 볼 수 있어요', desc: "정답을 본 뒤 '내 풀이 복기'를 열면 정답길이 연한 초록 띠로 깔리고, 정답과 다른 내 선과 ✕는 빨간색으로 보여요. 어디서 길이 꼬였는지 한눈에 볼 수 있어요. 보드 위 버튼으로 끄고 켤 수 있어요." },
        en: { title: 'See the answer path while replaying your play', desc: "After seeing the answer, open 'Replay my lines': the answer is laid under your lines as a soft green track, and your lines and ✕ that disagree with it show in red, so you can see exactly where your path went wrong. A button above the board turns it on or off." },
      },
      {
        date: '11/23', icon: PenLine,
        ko: { title: '펜으로 쭉 그으면 한 번에 그어져요', desc: '펜 모드에서 점 사이를 따라 드래그하면 지나간 칸이 모두 선이 돼요. 선 위에서 시작해 드래그하면 선이 한꺼번에 지워져요. 한 번에 되돌리기 한 단계예요.' },
        en: { title: 'Drag with the pen to draw in one stroke', desc: 'In pen mode, drag along the dots and every edge you cross becomes a line. Start on a line and the drag erases lines instead. One stroke is one undo step.' },
      },
      {
        date: '11/23', icon: MousePointerClick,
        ko: { title: '✕는 ✕ 버튼을 눌러야만 표시돼요', desc: '선 긋기는 그대로예요. 같은 곳을 다시 탭하면 ✕가 아니라 선이 지워져요. ✕는 ✕ 버튼을 고른 뒤에만 표시할 수 있어요.' },
        en: { title: '✕ only with the ✕ button', desc: 'Drawing lines is unchanged. Tapping a line again now clears it instead of making a ✕. You can place a ✕ only after choosing the ✕ button.' },
      },
      {
        date: '11/22', icon: Undo2,
        ko: { title: '되돌리기(Undo) 버튼이 생겼어요', desc: '방금 바꾼 칸부터 한 번에 하나씩, 원하는 만큼 되돌릴 수 있어요. 키보드에서는 Ctrl/⌘+Z.' },
        en: { title: 'New Undo button', desc: 'Step back one change at a time, as many times as you like. On a keyboard, press Ctrl/⌘+Z.' },
      },
    ],
  },
  sudoku: {
    name: { ko: '스도쿠', en: 'Sudoku' },
    items: [], // its 12/17 title-screen note comes from TITLE_SCREEN_GAMES below
  },
  merge2048: {
    name: { ko: '2048', en: '2048' },
    items: [
      {
        date: '11/29', icon: Trophy,
        ko: { title: '블록 아이콘은 판이 끝나 기록될 때 받아요', desc: '2048 이상 블록 아이콘은 블록을 만든 순간이 아니라, 그 판이 끝나(더 밀 곳이 없을 때) 기록되면 함께 들어와요. 챌린지 도전은 이어 하기를 해도 같은 판으로 기록돼요.' },
        en: { title: 'Block icons arrive when the game is saved', desc: 'Icons for 2048 and up now come when the game that made the block ends (no moves left) and is saved, not the moment the block appears. A continued 챌린지 run still saves as one game.' },
      },
      {
        date: '11/29', icon: Scale,
        ko: { title: '공정한 랭킹: 너무 빠른 판은 빠져요', desc: '1초에 8번 넘게 미는 판처럼 사람이 할 수 없는 기록은 랭킹에서 빠져요. 4096 이상 블럭 아이콘은 그 블럭을 만든 판이 저장될 때 받아요.' },
        en: { title: 'Fair ranking: runs too fast to be human are left out', desc: 'Runs no person could play (over 8 moves a second) no longer count. Block icons from 4096 up arrive when the run that made the block is saved.' },
      },
      {
        date: '11/27', icon: Crown,
        ko: { title: '블록 아이콘이 단계마다 더 화려해지고, 1위 아이콘이 새로 바뀌었어요', desc: '큰 블록일수록 왕관·보석·빛살·테두리가 하나씩 더해져요. 랭킹 1위 아이콘은 모든 블록 색이 담긴 프리즘 왕관으로 사다리 맨 위에 섭니다.' },
        en: { title: 'Block icons grow grander each tier, and a new #1 icon', desc: 'Each bigger block adds a crown, jewel, sunburst or frame. The ranking #1 icon is now a prism-crowned stone in every tier colour, above the whole ladder.' },
      },
      {
        date: '11/26', icon: Crown,
        ko: { title: '블록 단계마다 아이콘을 받아요 (2048 ~ 131072)', desc: '2048뿐 아니라 4096, 8192 … 131072까지, 만든 가장 큰 블록에 맞는 프로필 아이콘을 얻어요. 이미 세운 기록에도 지급됐어요.' },
        en: { title: 'An icon for every block tier (2048 to 131072)', desc: 'Not only 2048: 4096, 8192 … up to 131072 each give a profile icon for the biggest block you made. Earlier records got theirs too.' },
      },
    ],
  },
  color_link_duel: {
    name: { ko: '컬러 링크', en: 'Color Link Duel' },
    items: [
      {
        date: '12/31', icon: Flame,
        ko: { title: 'AI 헬모드에서 빠졌어요', desc: '매우 어려움이 없어지고, 이제 보통과 어려움으로 즐길 수 있어요. 지금까지 받은 블랙피스와 인증서, 아이콘은 모두 그대로 남아요.' },
        en: { title: 'Out of AI Hell Mode', desc: 'Very Hard is gone; play Normal or Hard. The black pieces, certificates and icons you earned all stay.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '판이 도톰해지고 말이 톡 놓여요', desc: '판 모양의 가장자리에 종이 두께가 보여서 빈 곳과 칸이 또렷하게 나뉘고, 말을 놓을 때 톡 튀어나와요.' },
        en: { title: 'A thicker board, and stones that pop in', desc: 'The edge of the paper now shows, so cells and gaps are easy to tell apart, and stones pop in as they are placed.' },
      },
      {
        date: '12/02', icon: Flame,
        ko: { title: 'HELL UPDATE: 매우 어려움 AI가 모든 수를 읽어요', desc: '매우 어려움 AI가 이제 둘 수 있는 모든 배치를 읽고, 상대가 둘 곳이 가장 적게 남는 수를 골라요. 상대가 끝낼 수 있는 수는 미리 읽어서 피하니, 한 수 한 수 더 조심해서 두세요.' },
        en: { title: 'HELL UPDATE: Very Hard now reads every move', desc: 'The Very Hard AI now reads every placement and picks the one that leaves you the fewest places to go. It reads ahead and steers clear of moves that would let you finish it, so every stone counts.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 판을 본 뒤 결과가 떠요', desc: '게임이 끝나면 마지막으로 이은 판이 잠깐 보인 뒤 결과가 떠요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the final board before the result', desc: 'When the game ends the last links stay on screen for a moment before the result. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Flame,
        ko: { title: 'AI 난이도가 보통 · 어려움 · 매우 어려움으로 나뉘었어요', desc: '지금까지의 AI는 매우 어려움이 되어 AI 헬모드에 들어갔어요. 이기면 블랙피스와 매우 어려움 인증서를 받아요. 어려움과 보통은 새로 생긴 AI로, 사람처럼 가끔 수를 놓쳐요.' },
        en: { title: 'AI levels: Normal, Hard and Very Hard', desc: 'The AI you knew is now Very Hard and part of AI Hell Mode: a win earns a black piece and a Very Hard certificate. Hard and Normal are new AIs that, like people, sometimes miss a move.' },
      },
    ],
  },
  flip_omok: {
    name: { ko: '뒤집기 오목', en: 'Flip Omok' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI가 새로 태어났어요', desc: '이제 서로의 다음 수를 여러 수 앞까지 읽고, 뒤집기도 이득일 때를 계산해서 써요. 생각하는 동안에도 화면이 멈추지 않아요.' },
        en: { title: 'A brand-new Hard AI', desc: 'It now reads several moves ahead for both sides and works out when a flip pays off. The board stays smooth while it thinks.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '11/28', icon: Bot,
        ko: { title: 'COCO가 제대로 막고 읽어요', desc: '이제 COCO는 보통·어려움 모두 상대의 4와 열린 3을 꼭 막고, 6목이 될 쓸모없는 줄을 늘리거나 그런 데 뒤집기를 쓰지 않아요. 어려움은 4를 연달아 두는 승리 수순까지 읽어요.' },
        en: { title: 'COCO now blocks and reads properly', desc: 'At both levels COCO now always blocks your fours and open threes, and never grows a line that can only become six or spends a flip on one. Hard also reads winning runs of fours.' },
      },
      {
        date: '11/28', icon: Flame,
        ko: { title: '새 규칙 「전략적 뒤집기」: 뒤집기는 한 판에 3번, 내가 고를 때만', desc: '이제 상대 돌을 끼워도 바로 뒤집히지 않고, ‘놓기’와 ‘놓고 뒤집기’ 중에 골라요. 뒤집기는 한 판에 3번뿐이고 뒤집힌 돌은 🔒 고정돼서 다시 뒤집히지 않아요.' },
        en: { title: 'New rule, strategic flip: 3 flips a game, only when you choose', desc: 'Sandwiching no longer flips by itself: choose Place or Place & flip. You get 3 flips a game, and flipped stones lock 🔒 so they never flip back.' },
      },
      {
        date: '11/28', icon: Sparkles,
        ko: { title: '뒤집기 오목이 PUZZLTHINK ORIGINAL 시리즈가 됐어요', desc: 'PUZZLTHINK가 직접 만든 게임들을 ORIGINAL 시리즈로 묶었어요. 규칙은 그대로이고, 홈의 ORIGINAL 줄에서 새 오리지널 퍼즐 명제 바둑과 함께 찾을 수 있어요.' },
        en: { title: 'Flip Omok joins the PUZZLTHINK ORIGINAL series', desc: 'The games PUZZLTHINK made itself now form the ORIGINAL series. The rules are unchanged; find it in the ORIGINAL row on the home page, next to the new original puzzle Proposition Go.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '이긴 다섯 알에 선이 그어진 뒤 결과가 떠요', desc: '게임이 끝나면 판이 그대로 남고, 이긴 다섯 알에 선이 그어지며 빛나요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'The winning five are lined through before the result', desc: 'When the game ends the board stays up and the winning five light up with a line through them. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 캐릭터 알도 뒤집히는 모습이 보여요', desc: '내 바둑알(아이콘)로 둘 때도 빙글 뒤집히는 모션이 나오고, 뒤집혀 넘어온 알에는 상대 색 테두리와 점이 붙어요. 캐릭터 알 크기도 일반 알과 같아졌어요.' },
        en: { title: 'Your character pieces flip visibly', desc: 'Pieces drawn as your own stone now spin over, a piece flipped over to your side wears a ring and dot of the other colour, and character pieces are the size of plain ones.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '기록실에서 고른 내 바둑알(색·획득 아이콘)이 판 위의 내 말로 나와요. 상대와 같은 바둑알이거나 색이 겹치면 한쪽은 색만 바뀌어요. 후원자의 말에는 얇은 무지개 테두리가 둘러져요.' },
        en: { title: 'Play with your own stone', desc: 'The stone you picked in Records (a colour or an earned icon) is now your piece on the board. If both players have the same stone or the colours clash, one of them is recoloured. A supporter\'s piece wears a thin rainbow rim.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: 'AI 난이도를 다시 맞췄어요', desc: '보통과 어려움이 너무 강해서(이긴 판 15% · 2%) 한 단계씩 낮췄어요. 예전 보통이 어려움이 되고, 보통은 한 수 앞만 보는 더 쉬운 AI가 됐어요.' },
        en: { title: 'AI levels retuned', desc: 'Normal and Hard were too strong (players won 15% and 2%), so both moved down a step: the old Normal is now Hard, and Normal is an easier AI that looks one move ahead.' },
      },
    ],
  },
  card_janggi: {
    name: { ko: '카드 장기', en: 'Card Janggi' },
    items: [
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 판을 본 뒤 결과가 떠요', desc: '승부가 난 마지막 라운드의 판이 잠깐 보인 뒤 결과가 떠요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the final board before the result', desc: 'The deciding round\'s final board stays up for a moment before the match result. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '코끼리는 대각선으로 2칸까지만 가요', desc: '방송 규칙서대로 코끼리가 대각선 한 방향으로 1–2칸만 움직여요. 1칸째에 말이 있으면 뛰어넘지 못해요. 전에는 비숍처럼 대각선 끝까지 갈 수 있었어요.' },
        en: { title: 'The elephant now moves at most two squares', desc: 'As in the show’s rulebook, the elephant moves 1–2 squares in one diagonal direction and cannot jump a piece on the first square. It used to slide any distance like a bishop.' },
      },
    ],
  },
  laser_janggi: {
    name: { ko: '레이저 장기', en: 'Laser Janggi' },
    items: [
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '11/29', icon: Bot,
        ko: { title: 'AI가 훨씬 강해졌어요 — 어려움은 다섯 수 앞까지', desc: '어려움은 시간 안에서 최대 다섯 수 앞까지 읽고 두 갈래 위협을 만들어요. 보통은 세 수 앞까지 읽고 왕을 지켜요. 모든 난이도가 왕을 맞힐 기회는 놓치지 않고, 다음 수에 왕이 맞는 수는 막아요.' },
        en: { title: 'A much stronger AI — Hard reads five moves ahead', desc: 'Hard now reads up to five moves ahead within its time and builds double threats; Normal reads three and guards its king. Every level takes a king shot when it has one and blocks one aimed at its king.' },
      },
      {
        date: '11/29', icon: Sparkles,
        ko: { title: '쏘는 맛: 광선이 길을 따라 그려지고, 맞은 말은 부서져요', desc: '말이 미끄러지고 레이저가 충전된 뒤 발사돼요. 광선은 거울마다 번쩍이며 꺾이고, 스플리터에서 갈라지고, 맞은 말은 파편을 튀기며 깨져요. 왕을 맞히면 느린 화면으로 크게 끝나요. 헤더에서 소리를 끌 수 있어요.' },
        en: { title: 'Impact: the beam draws its path and hit pieces shatter', desc: 'The piece slides, the laser charges and fires; the beam flashes at every mirror, splits at splitters, and a hit piece cracks apart in shards. A king hit ends in slow motion. Sound can be muted in the header.' },
      },
      {
        date: '11/29', icon: MousePointerClick,
        ko: { title: '예상 경로 미리 보기와 왕 위험 경고', desc: '칸이나 회전을 누르면 그 수의 광선이 점선으로 보이고, 부서질 말과 「내 왕을 맞혀요」 같은 경고가 떠요. 한 번 더 누르거나 「발사」를 눌러야 실제로 쏴요(취소 가능). 상대가 다음 수에 내 왕을 맞힐 수 있으면 왕에 빨간 표시가 뜨고, 전황 칸에 잃은 말과 지난 수가 보여요.' },
        en: { title: 'Beam preview and a king-danger warning', desc: 'Tapping a square or a turn shows that move’s beam dashed, marks every piece it would destroy and warns you about your king; tap again or press Fire to shoot (or cancel). Your king is ringed red when the opponent could hit it next turn, and a battle log lists lost pieces and recent moves.' },
      },
      {
        date: '11/28', icon: Wrench,
        ko: { title: '시작 판을 방송 판 그대로 바꿨어요', desc: '방송에서 규칙을 설명한 판을 한 칸씩 옮겼어요. 이제 각자 네모기사 2·세모기사 5개로 시작하고, 스플리터는 반대쪽 구석(H1·A8)에 있으며, 두 레이저의 첫 빛은 가운데 나비넥타이를 지나가요. 거울 면은 반사, 다른 면에 맞은 말은 제거, 레이저와 스플리터는 맞아도 남는 규칙은 그대로예요.' },
        en: { title: 'The starting board now matches the show exactly', desc: "Copied square by square from the board the show used to explain the rules: each side now has two square and five triangle knights, the splitters sit in the far corners (H1, A8) and both opening beams run through the centre bow tie. Mirrors still reflect, other faces still remove the piece, and lasers and splitters are never removed." },
      },
      {
        date: '11/28', icon: Bot,
        ko: { title: 'AI가 자기 빛으로 자기 말을 맞히지 않아요', desc: '쉬움·보통 AI도 다른 수가 있으면 자기 말을 레이저로 맞히는 수는 두지 않아요.' },
        en: { title: 'The AI no longer shoots its own pieces', desc: 'Easy and Normal AI too now avoid any move whose beam removes one of their own pieces, as long as another move exists.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '어려움 AI가 스스로 지는 수를 두던 문제를 고쳤어요', desc: '둘 수 있는 수가 적을 때 어려움 AI가 자기 왕을 맞히는 수를 고르는 일이 있었어요. 이제 다른 수가 있으면 그 수는 두지 않아요.' },
        en: { title: 'Fixed: the Hard AI could shoot its own king', desc: 'With few moves left, the Hard AI sometimes chose a move that hit its own king. It no longer plays such a move while another one exists.' },
      },
    ],
  },
  monorail: {
    name: { ko: '모노레일', en: 'Monorail' },
    items: [
      {
        date: '12/31', icon: Swords,
        ko: { title: '어려움 AI가 더 세졌어요', desc: '어려움 AI가 더 멀리 읽고, 이기는 수순을 잘 놓치지 않아요. 생각하는 시간도 짧아졌어요. 보통은 그대로예요.' },
        en: { title: 'The Hard AI is stronger', desc: 'Hard reads further ahead and rarely misses a win. It also answers faster. Normal is unchanged.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 판을 본 뒤 결과가 떠요', desc: '게임이 끝나면 마지막 선로가 놓인 판이 잠깐 보인 뒤 결과가 떠요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the final board before the result', desc: 'When the game ends the board with its last rails stays up for a moment before the result. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '어려움 AI가 매번 다르게 두고, 보통은 쉬워졌어요', desc: '어려움 AI는 같은 상황에서 늘 같은 수를 둬서 한 번 이긴 수순으로 계속 이길 수 있었어요. 이제 비슷하게 좋은 수 중에서 골라 둬요. 보통은 너무 강해서(이긴 판 29%) 느슨하게 조정했어요.' },
        en: { title: 'Hard no longer repeats itself; Normal is easier', desc: 'The Hard AI always answered a position the same way, so one winning line could be replayed forever. It now picks among equally good moves. Normal was too strong (players won 29%) and plays more loosely.' },
      },
    ],
  },
  nine_mens_morris: {
    name: { ko: '나인 멘스 모리스', en: "Nine Men's Morris" },
    items: [
      {
        date: '12/31', icon: Swords,
        ko: { title: '어려움 AI가 더 세지고 빨라졌어요', desc: '어려움 AI가 말을 잡는 수순을 더 깊이 읽어요. 두기 전에 화면이 멈칫하던 것도 사라졌어요. 쉬움과 보통은 그대로예요.' },
        en: { title: 'The Hard AI is stronger and faster', desc: 'Hard follows captures more deeply, and the short freeze before its moves is gone. Easy and Normal are unchanged.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '기록실에서 고른 내 바둑알(색·획득 아이콘)이 판 위의 내 말로 나와요. 상대와 같은 바둑알이거나 색이 겹치면 한쪽은 색만 바뀌어요. 후원자의 말에는 얇은 무지개 테두리가 둘러져요.' },
        en: { title: 'Play with your own stone', desc: 'The stone you picked in Records (a colour or an earned icon) is now your piece on the board. If both players have the same stone or the colours clash, one of them is recoloured. A supporter\'s piece wears a thin rainbow rim.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '어려움 AI가 매번 다르게 두고 한 수 더 읽어요', desc: '같은 수순으로 계속 이길 수 있던 문제를 고쳤어요. 어려움은 한 수 더 깊이 읽고, 질 것 같은 판에서도 끝까지 버텨요.' },
        en: { title: 'Hard varies its play and reads one move deeper', desc: 'A winning line could be replayed against the AI every game; it now varies its moves. Hard also reads one move deeper and holds out longer in a lost game.' },
      },
    ],
  },
  russian_janggi: {
    name: { ko: '러시아장기', en: 'Russian Janggi' },
    items: [
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '덮으면 테두리가 번쩍여요', desc: '큰 말로 작은 말을 덮으면 그 자리에 덮은 쪽 색 테두리가 번져서, 어디가 덮였는지 바로 보여요.' },
        en: { title: 'A ring shows where a cup was covered', desc: 'When a bigger cup goes over a smaller one, a ring in the mover’s color spreads on that cell, so you can see what was covered.' },
      },
      {
        date: '12/02', icon: Scale,
        ko: { title: '매우 어려움이 헬모드에서 빠졌어요', desc: '늘 이기는 수순이 발견돼서, 블랙피스 경쟁전 2W(12/2)부터 러시아장기는 헬모드 목록과 블랙피스 집계에서 빠져요. 1W 기록과 인증서, 아이콘은 그대로 남아요.' },
        en: { title: 'Very Hard leaves Hell Mode', desc: 'A line that always beats it was found, so from black piece week 2 (12/2) Russian Janggi is off the Hell Mode list and the black piece count. Week 1 records, certificates and icons stay.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '이긴 세 줄에 선이 그어진 뒤 결과가 떠요', desc: '대국이 끝나면 이긴 한 줄에 그 색의 선이 그어진 판이 잠깐 보여요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'The winning three are lined through before the result', desc: 'When the game ends the winning row gets a line in the winner\'s colour for a moment. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '매우 어려움: 블랙피스는 한 주에 30개까지', desc: '블랙피스 경쟁전에서 러시아장기 승리는 한 주에 30승까지만 집계돼요. 이미 30승을 넘긴 기록은 그대로 유지돼요.' },
        en: { title: 'Very Hard: up to 30 black pieces a week', desc: 'In the black piece contest, Russian Janggi wins count up to 30 a week. Totals already past 30 stay as they are.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '보통은 쉬워지고 어려움은 강해졌어요', desc: '보통과 어려움의 실력이 거의 같았어요. 보통은 실수를 더 자주 하고, 어려움은 한 수 더 깊이 읽어요.' },
        en: { title: 'Normal is easier, Hard is stronger', desc: 'Normal and Hard played at almost the same strength. Normal now slips more often and Hard reads one move deeper.' },
      },
    ],
  },
  janggi: {
    name: { ko: '십이장기', en: '12 Janggi' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '매우 어려움 AI가 훨씬 단단해졌어요', desc: '실제 대국을 바탕으로 다시 만들었어요. 초반부터 정확하게 두고, 같은 수순을 외워 와도 다른 길로 받아쳐요.' },
        en: { title: 'A much sturdier Very Hard AI', desc: 'Rebuilt from real games. It opens precisely, and a line you have memorised will not always get the same answers.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '나무판에서 두고, 말이 움직여요', desc: '판이 검은 바탕에서 나무판으로 바뀌었어요. 말은 미끄러져 옮겨 가고, 말을 잡으면 그 칸에 테두리가 번쩍여요.' },
        en: { title: 'A wooden board, and pieces that move', desc: 'The black board is now wood. Pieces glide to their new cell, and a ring flashes where one is captured.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '王을 잡은 수가 표시된 뒤 결과가 떠요', desc: '대국이 끝나면 王을 잡은 말에 테두리가, 잡힌 王과 마지막 이동에 표시가 나타나요. 적진에 들어가 이긴 王도 빛나요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'The move that took the 王 is shown before the result', desc: 'When the game ends the piece that took the 王 is ringed, with the taken 王 and the last move marked. A 王 that won by entering the camp lights up too. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '보통 AI가 조금 쉬워졌어요', desc: '보통에서 이긴 판이 34%로 목표(절반)보다 낮아서, 보통 AI가 가끔 덜 깊이 읽도록 조정했어요. 어려움과 매우 어려움은 그대로예요.' },
        en: { title: 'Normal AI is a little easier', desc: 'Players won 34% against Normal, below the aim of about half, so it now reads less deeply on some moves. Hard and Very Hard are unchanged.' },
      },
    ],
  },
  black_white: {
    name: { ko: '흑과 백', en: 'Black & White' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI가 더 세졌어요', desc: '어려움 AI가 타일을 섞어 내는 방법을 새로 배워서 읽기가 훨씬 어려워졌어요. 내 숫자를 보지 않는 것은 그대로이고, 쉬움과 보통도 그대로예요.' },
        en: { title: 'The Hard AI is stronger', desc: 'Hard learned a new way to mix its tiles and is much harder to read. It still never sees your numbers; Easy and Normal are unchanged.' },
      },
      {
        date: '11/27', icon: Users,
        ko: { title: 'AI 상대가 열 가지 성향으로 나와요', desc: '판마다 공격형·신중형·블러퍼·막판 승부사 등 열 명 중 한 명이 무작위로 나와요. 판단력은 모두 같고 큰 숫자를 쓰는 타이밍이 달라요. 이번 판의 내 버릇도 색과 승패로 읽고, 누구였는지는 끝나면 공개돼요.' },
        en: { title: 'The AI now comes in ten personalities', desc: 'Each game draws one of ten (the Attacker, the Careful One, the Bluffer, the Closer…). All judge equally well but spend their big tiles at different times; they read your habits from colours and results, and the personality is revealed at the end.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '어려움 AI가 덜 읽히게 됐어요', desc: '어려움이 보통보다 쉽다는 기록이 나와서 조정했어요. 어려움은 패를 더 섞어 내서 읽기 어렵고, 보통은 네 번에 한 번 감으로 내요.' },
        en: { title: 'Hard AI is harder to read', desc: 'Records showed Hard was easier than Normal. Hard now mixes its tiles more, and Normal plays one tile in four by feel.' },
      },
    ],
  },
  black_white_2: {
    name: { ko: '흑과 백 II', en: 'Black & White II' },
    items: [
      {
        date: '11/27', icon: Users,
        ko: { title: 'AI 상대가 열 가지 성향으로 나와요', desc: '판마다 열 명 중 한 명이 무작위로 나와요. 판단력은 모두 같고 포인트를 몰아 쓰는 판과 색을 쓰는 방식이 달라요. 이번 판의 내 버릇도 색·승패로 읽고, 누구였는지는 끝나면 공개돼요.' },
        en: { title: 'The AI now comes in ten personalities', desc: 'Each game draws one of ten. All judge equally well but spend their points in different rounds and use colours differently; they read your habits from colours and results, and the personality is revealed at the end.' },
      },
    ],
  },
  heavy13: {
    name: { ko: 'HEAVY 13', en: 'HEAVY 13' },
    items: [
      {
        date: '12/25', icon: Scale,
        ko: { title: '큐브에 무게가 생겼어요', desc: '큐브가 받침대로 떨어져 내려앉고, 합이 13 이상이 되면 받침대가 흔들리며 큐브가 무너져요. 합이 10 이상인 받침대는 테두리가 밝아져요.' },
        en: { title: 'The cubes have weight', desc: 'Cubes drop and settle on the stand, and at 13 or more the stand shakes and they tumble off. A stand at 10 or more gets a brighter edge.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '보통 AI가 쉬워졌어요', desc: '보통과 어려움의 결과가 거의 같았어요(6명 중 평균 3.5등). 보통 AI는 절반의 턴에서 앞을 내다보지 않고 내요.' },
        en: { title: 'Normal AI is easier', desc: 'Normal and Hard gave almost the same results (average rank 3.5 of 6). The Normal AI now plays half its turns without looking ahead.' },
      },
    ],
  },
  point_omok: {
    name: { ko: '포인트 오목', en: 'Point Gomoku' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI의 배팅이 더 날카로워졌어요', desc: '내가 걸 수 있는 배팅과 자기 배팅을 모두 맞붙여 보고, 쉽게 읽히지 않게 섞어서 걸어요. 세 점을 고를 때도 더 유리한 줄을 찾아요.' },
        en: { title: 'Sharper bids from the Hard AI', desc: 'It plays every split it could bid against every split you could, then mixes its bids so they are hard to read. It also picks better lines of three.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 수와 오목 선을 본 뒤 결과가 떠요', desc: '마지막 라운드의 돌이 떨어지고 오목에 선이 그어질 때까지 결과 창이 기다려요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the last stones and the five before the result', desc: 'The result waits until the last round\'s stones have dropped and the five is lined through. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '기록실에서 고른 내 바둑알(색·획득 아이콘)이 판 위의 내 말로 나와요. 상대와 같은 바둑알이거나 색이 겹치면 한쪽은 색만 바뀌어요. 후원자의 말에는 얇은 무지개 테두리가 둘러져요.' },
        en: { title: 'Play with your own stone', desc: 'The stone you picked in Records (a colour or an earned icon) is now your piece on the board. If both players have the same stone or the colours clash, one of them is recoloured. A supporter\'s piece wears a thin rainbow rim.' },
      },
    ],
  },
  four_three: {
    name: { ko: '4인 3목', en: '4 Player 3 In a Row' },
    items: [
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 판을 본 뒤 결과가 떠요', desc: '4라운드가 끝나면 마지막 판과 3목 선이 잠깐 보인 뒤 결과가 떠요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the final board before the result', desc: 'After round 4 the last board and its three-in-a-row stay up for a moment before the result. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '기록실에서 고른 내 바둑알(색·획득 아이콘)이 판 위의 내 말로 나와요. 상대와 같은 바둑알이거나 색이 겹치면 한쪽은 색만 바뀌어요. 후원자의 말에는 얇은 무지개 테두리가 둘러져요.' },
        en: { title: 'Play with your own stone', desc: 'The stone you picked in Records (a colour or an earned icon) is now your piece on the board. If both players have the same stone or the colours clash, one of them is recoloured. A supporter\'s piece wears a thin rainbow rim.' },
      },
    ],
  },
  wallgo: {
    name: { ko: '벽바둑', en: 'Wall Go' },
    items: [
      {
        date: '12/31', icon: Swords,
        ko: { title: '3인전 어려움 AI가 더 세졌어요', desc: '3인전 어려움 AI가 몇 차례 앞까지 읽어요. 두 AI는 편을 먹지 않고 각자 자기 승리를 노려요. 1:1과 다른 난이도는 그대로예요.' },
        en: { title: 'The three-player Hard AI is stronger', desc: 'In three-player games Hard now reads a few turns ahead. The two AIs never team up: each plays for its own win. 1:1 and the other levels are unchanged.' },
      },
      {
        date: '12/31', icon: Swords,
        ko: { title: '매우 어려움 AI가 훨씬 강해졌어요', desc: '1:1 매우 어려움 AI를 새로 만들었어요. 한 수에 길게는 2초쯤 생각하며 더 깊이 읽고, 중반부터 끝내기까지 더 정확하게 둬요. 다른 난이도와 「1위 스타일」은 그대로예요.' },
        en: { title: 'The Very Hard AI is much stronger', desc: 'We rebuilt the 1:1 Very Hard AI. It thinks for up to about 2 seconds a turn, reads deeper and plays more precisely, from the middle game to the last wall. The other levels and the “No. 1’s style” AI are unchanged.' },
      },
      {
        date: '12/30', icon: Palette,
        ko: { title: '예전 디자인도 고를 수 있어요', desc: '위쪽 팔레트 버튼이나 「디자인」 카드에서 새 디자인과 예전 디자인을 바꿔요. 두는 중에도 바뀌고, 고른 디자인은 이 기기에 저장돼요. 벽바둑과 벽바둑 II에 함께 적용돼요.' },
        en: { title: 'The classic look is back as a choice', desc: 'Switch between the new and the classic look with the palette button at the top or the “Look” card, even mid-game. Your choice is kept on this device for both Wall Go and Wall Go II.' },
      },
      {
        date: '12/30', icon: Crown,
        ko: { title: '「1위 스타일」 AI와 둘 수 있어요', desc: '1:1 난이도에 「1위 스타일」이 생겼어요. 매우 어려움 AI를 가장 많이 이긴 플레이어의 버릇을 배운 AI예요. 초반부터 말에 붙어 길을 막고 하나씩 가둬요. 판이 끝나면 스타일대로 둔 장면도 하나 보여 드려요.' },
        en: { title: 'Play the “No. 1’s style” AI', desc: 'A new 1:1 difficulty that learned the habits of the player with the most wins over the Very Hard AI. It closes in early and shuts your pieces in one by one. After the game you also see one moment in its style.' },
      },
      {
        date: '12/30', icon: Sparkles,
        ko: { title: '차지한 땅이 솟아올라요', desc: '벽은 홈에 묵직하게 내려앉고, 닫힌 땅은 칸마다 솟아오르며 몇 칸인지 보여 줘요. 첫 화면부터 친구 방, 복기까지 새 모습으로 바뀌었고, 효과음과 진동은 위쪽 버튼으로 끌 수 있어요.' },
        en: { title: 'Your land rises', desc: 'Walls drop into their grooves with weight, and closed land comes up square by square with its size on it. Every screen has the new look, from the start to friend rooms and replays, and sound and vibration have their own buttons at the top.' },
      },
      {
        date: '12/30', icon: History,
        ko: { title: '벽 세우기가 쉬워지고, 승부를 가른 한 수를 보여 줘요', desc: '말 옆을 누른 채 돌리면 벽이 설 자리가 미리 보이고, 손을 떼면 세워져요. 게임이 끝나면 승부를 가른 한 수가 나오고, 누르면 그 장면부터 복기해요.' },
        en: { title: 'Easier walls, and the move that decided it', desc: 'Press beside your piece and slide around it to see where the wall will stand, then let go to build. When the game ends you see the deciding move; tap it to replay from there.' },
      },
      {
        date: '12/26', icon: Wrench,
        ko: { title: '친구 방 화면이 폰에서 잘리던 문제를 고쳤어요', desc: '폰에서 친구 방에 들어가면 대기실과 판이 화면보다 넓게 그려져 오른쪽이 잘려 보였어요. 이제 화면 폭에 맞게 나와요.' },
        en: { title: 'Friend rooms fit the phone screen again', desc: 'On phones the friend-room lobby and board were drawn wider than the screen, so the right side was cut off. They now fit the screen width.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '판이 석판으로 바뀌고 말이 움직여요', desc: '칸마다 입체감이 생겼고, 말은 미끄러지듯 옮겨 가고 새 벽은 반짝이며 세워져요. AI가 어디에 벽을 세웠는지 바로 보여요.' },
        en: { title: 'A slate board, and pieces that move', desc: 'The tiles have depth, pieces glide to their new cell, and a new wall glints as it goes up, so you can see where the AI built.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 판을 본 뒤 결과가 떠요', desc: '게임이 끝나면 마지막 벽이 세워진 판이 잠깐 보인 뒤 결과가 떠요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the final board before the result', desc: 'When the game ends the board with its last walls stays up for a moment before the result. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '기록실에서 고른 내 바둑알(색·획득 아이콘)이 판 위의 내 말로 나와요. 상대와 같은 바둑알이거나 색이 겹치면 한쪽은 색만 바뀌어요. 후원자의 말에는 얇은 무지개 테두리가 둘러져요.' },
        en: { title: 'Play with your own stone', desc: 'The stone you picked in Records (a colour or an earned icon) is now your piece on the board. If both players have the same stone or the colours clash, one of them is recoloured. A supporter\'s piece wears a thin rainbow rim.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '1:1:1 어려움 AI가 강해졌어요', desc: '3인전에서 어려움과 보통의 차이가 없었어요. 어려움 AI는 이제 두 상대의 다음 수를 모두 읽어요. 1:1은 그대로예요.' },
        en: { title: 'Hard AI is stronger in 1:1:1', desc: 'In three-player games Hard was no harder than Normal. The Hard AI now reads the next move of both rivals. 1:1 is unchanged.' },
      },
    ],
  },
  wallgo2: {
    name: { ko: '벽바둑 II', en: 'Wall Go II' },
    items: [
      {
        date: '12/31', icon: Swords,
        ko: { title: '3인전 어려움 AI가 더 세졌어요', desc: '3인전 어려움 AI가 몇 차례 앞까지 읽어요. 두 AI는 편을 먹지 않고 각자 자기 승리를 노려요. 1:1과 다른 난이도는 그대로예요.' },
        en: { title: 'The three-player Hard AI is stronger', desc: 'In three-player games Hard now reads a few turns ahead. The two AIs never team up: each plays for its own win. 1:1 and the other levels are unchanged.' },
      },
      {
        date: '12/31', icon: Swords,
        ko: { title: '매우 어려움 AI가 훨씬 강해졌어요', desc: '1:1 매우 어려움 AI를 새로 만들었어요. 한 수에 길게는 2초쯤 생각하며 더 깊이 읽고, 중반부터 끝내기까지 더 정확하게 둬요. 다른 난이도와 「1위 스타일」은 그대로예요.' },
        en: { title: 'The Very Hard AI is much stronger', desc: 'We rebuilt the 1:1 Very Hard AI. It thinks for up to about 2 seconds a turn, reads deeper and plays more precisely, from the middle game to the last wall. The other levels and the “No. 1’s style” AI are unchanged.' },
      },
      {
        date: '12/30', icon: Palette,
        ko: { title: '예전 디자인도 고를 수 있어요', desc: '위쪽 팔레트 버튼이나 「디자인」 카드에서 새 디자인과 예전 디자인을 바꿔요. 두는 중에도 바뀌고, 고른 디자인은 이 기기에 저장돼요. 벽바둑과 벽바둑 II에 함께 적용돼요.' },
        en: { title: 'The classic look is back as a choice', desc: 'Switch between the new and the classic look with the palette button at the top or the “Look” card, even mid-game. Your choice is kept on this device for both Wall Go and Wall Go II.' },
      },
      {
        date: '12/30', icon: Crown,
        ko: { title: '「1위 스타일」 AI와 둘 수 있어요', desc: '1:1 난이도에 「1위 스타일」이 생겼어요. 어려움 AI를 가장 많이 이긴 플레이어의 버릇을 배운 AI예요. 초반부터 말 옆에 붙어 앞에 벽을 세우며 움직일 자리를 줄여요. 판이 끝나면 스타일대로 둔 장면도 하나 보여 드려요.' },
        en: { title: 'Play the “No. 1’s style” AI', desc: 'A new 1:1 difficulty that learned the habits of the player with the most wins over the Hard AI. It moves right up to your pieces early and builds walls in front of them. After the game you also see one moment in its style.' },
      },
      {
        date: '12/30', icon: Sparkles,
        ko: { title: '차지한 땅이 솟아올라요', desc: '분홍 돌판 위로 벽이 묵직하게 내려앉고, 닫힌 땅은 칸마다 솟아오르며 몇 칸인지 보여 줘요. 첫 화면부터 친구 방, 복기까지 새 모습으로 바뀌었고, 효과음과 진동은 위쪽 버튼으로 끌 수 있어요.' },
        en: { title: 'Your land rises', desc: 'Walls drop with weight onto the coral board, and closed land comes up square by square with its size on it. Every screen has the new look, from the start to friend rooms and replays, and sound and vibration have their own buttons at the top.' },
      },
      {
        date: '12/30', icon: History,
        ko: { title: '벽 세우기가 쉬워지고, 승부를 가른 한 수를 보여 줘요', desc: '말 옆을 누른 채 돌리면 벽이 설 자리가 미리 보이고, 손을 떼면 세워져요. 벽을 부숴야 갈 수 있는 칸에는 망치가 그려지고, 게임이 끝나면 승부를 가른 한 수부터 복기할 수 있어요.' },
        en: { title: 'Easier walls, and the move that decided it', desc: 'Press beside your piece and slide around it to see where the wall will stand, then let go to build. Tiles that need a wall break carry a hammer, and after the game you can replay from the deciding move.' },
      },
      {
        date: '12/26', icon: Wrench,
        ko: { title: '친구 방 화면이 폰에서 잘리던 문제를 고쳤어요', desc: '폰에서 친구 방에 들어가면 대기실과 판이 화면보다 넓게 그려져 오른쪽이 잘려 보였어요. 이제 화면 폭에 맞게 나와요.' },
        en: { title: 'Friend rooms fit the phone screen again', desc: 'On phones the friend-room lobby and board were drawn wider than the screen, so the right side was cut off. They now fit the screen width.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '12/25', icon: Sparkles,
        ko: { title: '판에 입체감이 생기고 말이 움직여요', desc: '칸과 나무 테두리에 깊이가 생겼고, 말은 미끄러지듯 옮겨 가고 새 벽은 반짝이며 세워져요. AI가 어디에 벽을 세웠는지 바로 보여요.' },
        en: { title: 'A deeper board, and pieces that move', desc: 'The tiles and the wooden frame have depth, pieces glide to their new cell, and a new wall glints as it goes up, so you can see where the AI built.' },
      },
      {
        date: '12/17', icon: Sparkles,
        ko: { title: '벽바둑 II만의 첫 화면', desc: '들어오면 말이 움직이고 벽이 세워지는 판과 큰 「AI와 바로 대전」 버튼이 먼저 보여요. 3인전·1:1은 버튼 아래 칩으로 골라요.' },
        en: { title: 'A new title screen', desc: 'The page now opens on a board where a piece moves and walls go up, with one big button to play the AI. Pick three-player or 1:1 from the chips under it.' },
      },
      {
        date: '11/27', icon: Trophy,
        ko: { title: '마지막 판을 본 뒤 결과가 떠요', desc: '게임이 끝나면 마지막 벽이 세워진 판이 잠깐 보인 뒤 결과가 떠요. 잠깐 기다리거나 화면을 누르면 결과 창이 열려요.' },
        en: { title: 'See the final board before the result', desc: 'When the game ends the board with its last walls stays up for a moment before the result. Wait a moment or tap anywhere to open the result.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '기록실에서 고른 내 바둑알(색·획득 아이콘)이 판 위의 내 말로 나와요. 네모 말은 내가 만든 가장 높은 2048 블록 캐릭터로 나오고(없으면 기본 네모), 후원자의 말에는 얇은 무지개 테두리가 둘러져요.' },
        en: { title: 'Play with your own stone', desc: 'The stone you picked in Records (a colour or an earned icon) is now your piece on the board. Square pieces are the highest 2048 block character you have made (the plain square without one), and a supporter\'s piece wears a thin rainbow rim.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '1:1:1 어려움 AI가 강해졌어요', desc: '3인전에서 어려움과 보통의 차이가 없었어요. 어려움 AI는 이제 두 상대의 다음 수를 모두 읽어요. 1:1은 그대로예요.' },
        en: { title: 'Hard AI is stronger in 1:1:1', desc: 'In three-player games Hard was no harder than Normal. The Hard AI now reads the next move of both rivals. 1:1 is unchanged.' },
      },
    ],
  },
  blind_gomoku: {
    name: { ko: '블라인드 오목', en: 'Blind Gomoku' },
    items: [
      {
        date: '12/31', icon: Eye,
        ko: { title: '이제 모든 돌이 똑같은 안대를 써요', desc: '겉색이 사라지고 흑도 백도 한 가지 모습이 됐어요. AI 대국, 친구 방, 오픈 대전 모두 같아요. 방금 둔 돌에만 표시가 붙으니 순서와 모양으로 기억해 보세요. 예전 대국의 복기는 그대로 열려요.' },
        en: { title: 'Every stone now wears the same blindfold', desc: 'The surface colours are gone: black and white look exactly alike against the AI, in friend rooms and in open matches. Only the last stone has a mark, so remember the order and the shapes. Older replays still open.' },
      },
      {
        date: '12/31', icon: Bot,
        ko: { title: 'AI가 더 깊이 읽고, 판마다 다르게 둬요', desc: '쉬움부터 매우 어려움까지 엔진을 새로 만들었어요. 매우 어려움은 연속 공격을 훨씬 깊게 읽고, 한 번 진 수순은 기억해 두었다가 다음에는 다른 길을 찾아요. 쉬움은 최근 8수, 보통은 12수, 어려움은 28수를 기억해요.' },
        en: { title: 'The AI reads deeper and varies its play', desc: 'A new engine for every level. Very Hard reads attacks much deeper, and it remembers a line it lost to and looks for another way next time. Easy remembers the last 8 moves, Normal 12 and Hard 28.' },
      },
      {
        date: '12/31', icon: Palette,
        ko: { title: '판과 돌, 움직임을 새로 만들었어요', desc: '비취색 판에서 돌이 톡 내려앉고, 뒤집어 보면 안대가 차례로 벗겨져요. 5목이 되면 다섯 돌이 뛰어올라요. 휴대폰에서는 한 번 눌러 조준하고 한 번 더 눌러 두니 잘못 두는 일이 줄어요. 「한 번에 두기」로 바꿀 수도 있어요.' },
        en: { title: 'New board, stones and motion', desc: 'Stones drop onto a jade board, blindfolds come off one after another when you peek, and the winning five jump. On a phone the first tap aims and the second plays, so slips are rare; “Place with one tap” turns that off.' },
      },
      {
        date: '12/26', icon: History,
        ko: { title: '기록실에서 지난 대국을 복기하고 조언도 받아요', desc: '지금부터 로그인하고 두는 판은 최근 50판까지 기록실의 「내 대전 기록」에 남아서, 한 수씩 다시 볼 수 있어요. 「조언 보기」를 누르면 승부가 갈린 수와 더 좋은 수를 판 위에 보여 드리고, 맞는 공략 꿀팁도 함께 나와요.' },
        en: { title: 'Replay your past games, with advice', desc: 'From now on your latest 50 signed-in games are kept under “My matches” in Records, to step through move by move. Show advice marks where the game turned and a better move on the board, with matching tips from the guide.' },
      },
      {
        date: '11/26', icon: Sparkles,
        ko: { title: '내 바둑알로 둬요', desc: '돌을 뒤집어 공개할 때 각자의 내 바둑알(기록실에서 고른 색·아이콘)로 보여요. 가려진 동안에는 주인이 드러나지 않게 색 돌 그대로이고, 둘의 바둑알이 같으면 한쪽은 색만 바뀌어요.' },
        en: { title: 'Play with your own stone', desc: 'When the stones are turned face up, each shows its player\'s own stone (the colour or icon picked in Records). Face down they stay plain colours, so the owner stays hidden; if both players have the same stone, one is recoloured.' },
      },
      {
        date: '11/26', icon: Scale,
        ko: { title: '어려움 AI의 기억이 최근 36수로 늘었어요', desc: '최근 24수만 기억해서 오래 끌면 쉽게 이길 수 있었어요. 이제 36수까지 기억해요.' },
        en: { title: 'Hard AI remembers the last 36 moves', desc: 'It remembered only the last 24, so a long game was an easy win. It now remembers 36.' },
      },
    ],
  },
  russian_roulette: {
    name: { ko: '러시아 룰렛', en: 'Russian Roulette' },
    items: [
      {
        date: '11/26', icon: Bot,
        ko: { title: '보통 · 어려움 AI가 아는 정보를 쓰기 시작했어요', desc: '지금까지 AI는 자기 쪽 약실을 확인하고도 그대로 두곤 했어요. 이제 실탄을 봤으면 총구를 돌리거나 약실을 바꾸려 하고, 안전하면 크레딧을 아껴요.' },
        en: { title: 'Normal and Hard AIs now use what they know', desc: 'The AIs often ignored what they had seen in their own chamber. They now turn the muzzle or go for a swap when they have seen a bullet, and save credits when they are safe.' },
      },
    ],
  },
  indian_poker: {
    name: { ko: '인디언 포커', en: 'Indian Poker' },
    items: [
      {
        date: '12/25', icon: Coins,
        ko: { title: '칩과 테이블이 더 진짜 같아요', desc: '팟에 건 칩이 테이블 가운데에 쌓이고, 칩마다 무늬와 두께가 생겼어요. 테이블에는 나무 테두리를 둘렀어요.' },
        en: { title: 'Chips and a table that feel real', desc: 'Chips you bet now pile up in the middle of the table, each with its own notches and edge, and the table has a wooden rim.' },
      },
      {
        date: '11/27', icon: Users,
        ko: { title: 'AI 상대가 열 가지 성향으로 나와요', desc: '판마다 블러퍼·신중형·추격자 등 열 명 중 한 명이 나와 베팅 크기와 블러프 빈도가 달라요. 판단력은 모두 같고, 이제 공개된 카드로 내 베팅 버릇도 읽어요. 어려움은 일부러 하는 실수 없이 둬요.' },
        en: { title: 'The AI now comes in ten personalities', desc: 'Each match draws one of ten (the Bluffer, the Careful One, the Chaser…) with its own bet sizes and bluff rate. All judge equally well, they now read your betting habits from the revealed cards, and hard no longer makes deliberate slips.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '난이도 버튼의 AI 승률을 실제 기록으로 바꿨어요', desc: '버튼에 적힌 AI 승률이 실제보다 높았어요. 지금까지의 대전 기록으로 고쳤어요.' },
        en: { title: 'AI win rates on the level buttons now match the records', desc: 'The AI win rates shown on the buttons were higher than what really happened. They now come from the matches played so far.' },
      },
    ],
  },
  two_sided_poker: {
    name: { ko: '양면 포커', en: 'Two-Sided Poker' },
    items: [
      {
        date: '12/31', icon: Bot,
        ko: { title: '어려움 AI가 더 세졌어요', desc: '한 핸드를 끝까지 읽고 면과 베팅 크기를 골라요. 내 뒷면은 여전히 보지 않아요. 쉬움과 보통은 그대로예요.' },
        en: { title: 'Hard AI is tougher', desc: 'It reads the whole hand before it picks a face and a bet size, and still never sees your back. Easy and Normal are unchanged.' },
      },
      {
        date: '11/27', icon: Users,
        ko: { title: 'AI 상대가 열 가지 성향으로 나와요', desc: '판마다 블러퍼·함정 설치형·막판 승부사 등 열 명 중 한 명이 나와 베팅 크기와 뒷면 블러프 빈도가 달라요. 판단력은 모두 같고, 쇼다운에서 공개된 카드로 내 뒷면 베팅이 정직했는지도 읽어요.' },
        en: { title: 'The AI now comes in ten personalities', desc: 'Each match draws one of ten (the Bluffer, the Trapper, the Closer…) with its own bet sizes and back-bluff rate. All judge equally well, and they read from showdowns whether your hidden-back bets were honest.' },
      },
      {
        date: '11/26', icon: Wrench,
        ko: { title: '난이도 버튼의 AI 승률을 실제 기록으로 바꿨어요', desc: '버튼에 적힌 AI 승률이 실제보다 높았어요. 지금까지의 대전 기록으로 고쳤어요.' },
        en: { title: 'AI win rates on the level buttons now match the records', desc: 'The AI win rates shown on the buttons were higher than what really happened. They now come from the matches played so far.' },
      },
    ],
  },
};

// ---------------------------------------------------------------------------------------------
// Notes for every game with friend and open rooms (changes to the shared room code). Newest first.
// The room chat (src/components/RoomChat.tsx) is shared by every friend/open room, 히든 워드 and its expansion included.
const ROOM_CHAT_NOTE: GameUpdate = {
  date: '11/29', icon: MessageCircle,
  ko: { title: '친구·오픈 대전: 채팅을 열어도 게임이 보여요', desc: '채팅이 화면 아래쪽 반만 차지하고, 키보드를 올리면 키보드 바로 위로 작아져 게임판이 위에 그대로 보여요. 맨 위 한 줄에 누구 차례·남은 시간·점수·마지막 수가 뜨고, 내 차례가 오면 「내 차례 — 게임으로」 버튼(진동 한 번)으로 바로 돌아가요. 치던 글은 그대로 남아요. PC·가로 화면에선 게임 옆에 붙어요.' },
  en: { title: 'Friend and open matches: the game stays in view while you chat', desc: 'The chat takes only the lower part of the screen, and with the keyboard up it shrinks to sit right on the keyboard, so the board stays visible above it. A line at the top shows whose turn it is, the clock, the score and the last move; when your turn comes, "Your turn — back to the game" (one buzz) takes you straight back, keeping what you were typing. On PCs and phones on their side the chat sits beside the game.' },
};

const ROOM_NOTES: GameUpdate[] = [
  {
    date: '01/01', icon: LayoutGrid,
    ko: { title: '친구 대전이 끝나면 다른 게임으로 같이 넘어가요', desc: '결과 화면에서 방장이 「다시 하기」 옆의 「다른 게임 고르기」를 누르면 링크를 다시 보내지 않아도 모두 함께 새 방으로 가요. 세 판을 같이 하면 누가 몇 번 이겼는지도 보여 줘요.' },
    en: { title: 'Move on to another game together after a friend match', desc: 'On the result screen the host can tap "Another game" next to "Play again", and everyone goes to the new room with no new link to send. After three games together you also see who has won how many.' },
  },
  ROOM_CHAT_NOTE,
  {
    date: '12/19', icon: Timer,
    ko: { title: '오픈 대전: 2명이 모이면 자동으로 시작해요', desc: '2명이 모이면 모두의 화면에 20초 카운트다운이 뜨고(그 사이 들어온 사람도 같이 해요), 자리가 다 차면 10초 안에 시작돼요. 빈자리는 AI가 채우는 게임에선 AI가 채워요. 방장은 「지금 시작」으로 바로 시작하거나 「자동 시작」을 꺼서 더 기다릴 수 있고(다음 방에도 기억해요), 2명 아래로 줄면 멈춰요.' },
    en: { title: 'Open matches start by themselves from 2 players', desc: 'With 2 players in, everyone sees a 20-second countdown (anyone joining meanwhile plays too), cut to 10 seconds once every seat is taken; in games that fill empty seats with AI, AI fills them. The host can start at once or switch auto-start off to wait for more (remembered for the next room), and dropping below 2 stops it.' },
  },
  {
    date: '12/19', icon: DoorOpen,
    ko: { title: '연습 중에도 「게임에 진입하기」', desc: '게임이 시작됐는데 아직 연습 게임이나 대기실이 보이면, 화면 위에 「게임에 진입하기」 버튼이 떠서 바로 게임 방으로 들어갈 수 있어요. 방장 화면이 멈추면 다른 사람이 방장을 이어받아 진행해요.' },
    en: { title: '「Enter the game」 even during practice', desc: 'If the match has started but you still see the practice game or the waiting room, an 「Enter the game」 button at the top takes you straight in. If the host\'s screen freezes, another player takes over and carries on.' },
  },
  {
    date: '12/19', icon: DoorOpen,
    ko: { title: '오픈 대전이 시작되면 모두 게임 방으로 꼭 옮겨 가요', desc: '방장이 시작했는데 누군가는 대기실에 남아 게임이 멈추던 문제를 고쳤어요. 이동이 늦어지면 게임 방을 바로 다시 불러오고, 「게임 방으로 가기」 버튼도 보여요. 방장 왕관도 이제 실제 방장에게 붙어요.' },
    en: { title: 'Everyone reaches the game room when an open match starts', desc: 'Fixed: after the host started, someone could stay behind in the waiting room and the match stalled. A slow move now reloads the game room, with a 「Go to the game room」 button, and the crown now sits on the actual host.' },
  },
  {
    date: '12/19', icon: Wrench,
    ko: { title: '방장이 오래 생각해도 방장이 바뀌지 않아요', desc: '방장이 몇 초 동안 아무것도 안 하면 다른 사람에게 방장이 넘어가고, 카드 게임은 대기실로 돌아가던 문제를 고쳤어요. 방장이 정말 나갔을 때만 넘어가요.' },
    en: { title: 'The host stays host while thinking', desc: 'Fixed: a host who did nothing for a few seconds lost the room to another player, and card games went back to the lobby. The room now changes hands only when the host has really left.' },
  },
  {
    date: '12/19', icon: Smartphone,
    ko: { title: '폰에서도 시작 버튼이 바로 보여요', desc: '오픈 대전 인원이 차면 방장의 폰에서 접혀 있던 대기실이 저절로 열려 「시작하기」가 보이고, 대기실 탭에 점이 깜빡여요. 연습 중이어도 폰이 짧게 울려요.' },
    en: { title: 'The start button shows on phones too', desc: 'When an open match fills up, the folded waiting room opens by itself on the host\'s phone so the start button is in view, and its tab shows a blinking dot. Phones also buzz briefly, even during practice.' },
  },
  {
    date: '12/19', icon: BellRing,
    ko: { title: '오픈 대전 초대가 홈·모든 AI전까지', desc: '대기실의 「홈·AI전 중인 N명에게 초대 보내기」가 이제 이 게임 AI전뿐 아니라 홈 화면에 있는 사람과 어떤 게임이든 AI전 중인 사람에게 가요. 누를 때만 보내고(1분에 한 번, 방마다 5번까지), 알림엔 게임 이름이 함께 떠요.' },
    en: { title: 'Open match invites reach home and every AI game', desc: 'The waiting room\'s invite button now reaches people on the home page and people playing any game\'s AI, not only this game\'s. It sends only when you press it (once a minute, 5 per room), and the invite shows the game\'s name.' },
  },
  {
    date: '12/19', icon: BellRing,
    ko: { title: '오픈 대전 초대: 「초대 받기」 켜기·끄기', desc: '초대 알림 아래 스위치로 초대 받기를 끌 수 있어요. 「오늘만」이 아니라 다시 켤 때까지 꺼져 있고, 홈의 오픈 대전 바 아래에서 다시 켤 수 있어요.' },
    en: { title: 'Open match invites: a Get invites switch', desc: 'The switch under an invite turns invites off, not just for today but until you turn them back on, which you can do under the open match bar on home.' },
  },
  {
    date: '11/28', icon: BellRing,
    ko: { title: '오픈 대전: AI전 중인 사람에게 초대 보내기', desc: '오픈 대전 방장은 대기실에서 지금 그 게임 AI전을 하고 있는 사람들에게 초대를 보낼 수 있어요(1분에 한 번, 방마다 5번까지). 초대받은 사람 화면 위쪽에 작은 알림이 뜨고 「참가」로 바로 들어와요. 1분이 지나거나 방이 차면 사라지고, 「오늘은 초대 받지 않기」로 끌 수 있어요.' },
    en: { title: 'Open matches: invite people playing the AI', desc: "An open room's host can invite everyone playing that game's AI right now from the waiting room (once a minute, 5 times per room). They get a small card at the top of the screen and join with one tap. It goes away after a minute or when the room fills, and \"No invites for today\" turns it off." },
  },
  {
    date: '11/28', icon: Sparkles,
    ko: { title: '친구·오픈 대전: 시작할 때 VS 화면, 결과에 승자 아이콘', desc: '대전이 시작되면 2초쯤 내 아이콘과 상대 아이콘이 크게 맞붙고(탭하면 바로 넘어가요), 상대의 대전 전적과 1위·히든 미션 같은 칭호가 보여요. 위쪽 이름표는 아이콘이 먼저 보이고, 희귀 아이콘은 테두리가 빛나요.' },
    en: { title: 'Friend and open matches: a VS screen at the start, the winner\'s icon at the end', desc: 'When a match starts, your icon and your opponent\'s face off for about 2 seconds (tap to skip), with their record against people and titles like #1 or Hidden Mission. The name plates at the top now lead with the icon, and rare icons get a glowing rim.' },
  },
  {
    date: '11/26', icon: Crown,
    ko: { title: '친구·공개 대전: 방장이 나가도 방이 유지돼요', desc: '방장이 나가면 몇 초 뒤 남은 사람 중 먼저 들어온 사람이 방장을 이어받아 계속해요. 숨긴 카드가 있는 게임은 진행 중인 판을 새로 시작하거나 대기실로 돌아가요.' },
    en: { title: 'Friend and open rooms survive the host leaving', desc: 'A few seconds after the host leaves, whoever joined first takes over as host and play goes on. Games with hidden cards deal the current hand again or go back to the lobby.' },
  },
];

// Notes for every board game whose pieces are drawn as players' profile icons (src/components/PieceStone.tsx).
const STONE_ICON_NOTES: GameUpdate[] = [
  {
    date: '11/28', icon: Settings2,
    ko: { title: '「아이콘 끄기」: 게임판 돌을 기본 돌로', desc: '위쪽 아이콘 버튼(또는 기록실 › 내 프로필 아이콘)으로 끄면 게임판의 돌이 양쪽 모두 기본 돌로 보여요. 이 기기에서만 바뀌고 상대 화면에는 영향이 없어요.' },
    en: { title: '"Icons off": plain stones on the board', desc: 'Turn it off with the icon button at the top (or in Records › profile icon) and both sides\' pieces on the board are drawn as plain stones. Only on this device; your opponent sees no change.' },
  },
];
const STONE_ICON_GAMES = ['wallgo', 'wallgo2', 'flip_omok', 'blind_gomoku', 'nine_mens_morris', 'four_three', 'point_omok'];

/** Every game with rooms, by update-log id (the name is used if the game has no notes of its own yet). */
const ROOM_GAMES: Record<string, { ko: string; en: string }> = {
  binairo: { ko: '비나이로', en: 'Binairo' }, black_white: { ko: '흑과 백', en: 'Black & White' }, black_white_2: { ko: '흑과 백 II', en: 'Black & White II' },
  blind_gomoku: { ko: '블라인드 오목', en: 'Blind Gomoku' }, card_janggi: { ko: '카드 장기', en: 'Card Janggi' }, color_link_duel: { ko: '컬러 링크', en: 'Color Link Duel' },
  colorlink: { ko: '컬러 잇기', en: 'Color Link' }, equation_signal: { ko: '수식 신호등', en: 'Equation Traffic Light' }, equation_tower: { ko: '수식의 탑', en: 'Tower of Equations' }, flip_omok: { ko: '뒤집기 오목', en: 'Flip Omok' }, four_three: { ko: '4인 3목', en: '4 Player 3 In a Row' },
  gradation: { ko: '그라데이션', en: 'Gradation' }, gyulhap: { ko: '결합', en: 'Gyul! Hap!' }, heavy13: { ko: '무거운 13', en: 'Heavy 13' },
  hexagon: { ko: '헥사곤', en: 'Hexagon' }, sniper_holdem: { ko: '스나이퍼 홀덤', en: "Sniper Hold'em" }, hit_stay: { ko: 'Hit,Stay', en: 'Hit,Stay' }, indian_poker: { ko: '인디언 포커', en: 'Indian Poker' },
  janggi: { ko: '십이장기', en: '12 Janggi' }, laser_janggi: { ko: '레이저 장기', en: 'Laser Janggi' }, magicswap: { ko: '마방진 스왑', en: 'Magic Square Swap' },
  blockstack: { ko: '블록쌓기', en: 'Block Stack' },
  masyu: { ko: '마슈', en: 'Masyu' }, merge2048: { ko: '2048', en: '2048' }, monorail: { ko: '모노레일', en: 'Monorail' },
  nemo_count: { ko: '네모 세기', en: 'Count the Rectangles' }, nine_mens_morris: { ko: '나인 멘스 모리스', en: "Nine Men's Morris" }, nonogram: { ko: '노노그램', en: 'Nonogram' },
  onestroke: { ko: '한붓길', en: 'One Stroke' }, piggy_bank: { ko: '돼지 저금통', en: 'Piggy Bank' }, point_omok: { ko: '포인트 오목', en: 'Point Gomoku' },
  russian_janggi: { ko: '러시아장기', en: 'Russian Janggi' }, russian_roulette: { ko: '러시안 룰렛', en: 'Russian Roulette' }, slitherlink: { ko: '슬리더링크', en: 'Slitherlink' },
  starbattle: { ko: '스타배틀', en: 'Star Battle' }, two_sided_poker: { ko: '양면포커', en: 'Two-Sided Poker' }, wallgo: { ko: '벽바둑', en: 'Wall Go' }, wallgo2: { ko: '벽바둑 II', en: 'Wall Go II' },
  time_auction: { ko: '시간 경매', en: 'Time Auction' }, mine_oblivion: { ko: '망각의 지뢰', en: 'Mine of Oblivion' }, gold_silver_bronze: { ko: '금은동', en: 'Gold Silver Bronze' },
  three_story_omok: { ko: '3층 오목', en: 'Three-Story Omok' },
};

for (const [key, name] of Object.entries(ROOM_GAMES)) {
  const log = (GAME_UPDATES[key] ??= { name, items: [] });
  // The sort is stable, so a game's own notes keep their order within a day.
  log.items = [...ROOM_NOTES, ...log.items].sort(newestFirst);
}
// 히든 워드 and its expansion keep their own logs (not in ROOM_GAMES); the room chat change reaches them too.
for (const key of ['hidden_word', 'hidden_word_plus']) GAME_UPDATES[key]?.items.unshift(ROOM_CHAT_NOTE);
for (const key of STONE_ICON_GAMES) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [...STONE_ICON_NOTES, ...log.items].sort(newestFirst);
}

// Games whose results the anti-cheat checks can leave uncounted (src/components/FlagNotice.tsx): the result now offers an appeal.
const FLAG_APPEAL_NOTES: GameUpdate[] = [
  {
    date: '11/29', icon: ShieldCheck,
    ko: { title: '기록 미인정이 오류라면 결과창에서 바로 제보할 수 있어요', desc: '치팅 감시 시스템에 걸려 기록이 인정되지 않았는데 직접 푸셨다면, 결과창의 「오류 제보하기」를 눌러 그대로 보내 주세요. 확인 후 기록을 돌려드려요.' },
    en: { title: 'Record not counted by mistake? Report it right from the result', desc: 'If the anti-cheat check left your run uncounted but you played it yourself, tap "Report an error" on the result and send it. We\'ll check it and give the record back.' },
  },
];
const FLAG_APPEAL_GAMES = ['slitherlink', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'starbattle', 'masyu', 'nonogram', 'proposition_go', 'gyulhap', 'hexagon', 'nemo_count', 'equation_signal', 'equation_tower'];
for (const key of FLAG_APPEAL_GAMES) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [...FLAG_APPEAL_NOTES, ...log.items].sort(newestFirst);
}

// The logic map challenges (src/components/logic/LogicGame.tsx): leaving the board pauses the run (12/04).
const LOGIC_PAUSE_NOTES: GameUpdate[] = [
  {
    date: '12/04', icon: Timer,
    ko: { title: '판을 떠나도 기록이 무효가 되지 않아요 — 시계만 멈춰요', desc: '새로운 맵·맵 뺏기 도중 다른 탭이나 앱으로 가거나 화면이 꺼지면, 이제 기록이 무효가 되지 않고 시계가 멈춰요(판은 가려져요). 돌아오면 이어서 흐르고, 창을 닫았다면 다음에 「이어하기」로 다른 기기에서도 계속 풀 수 있어요.' },
    en: { title: 'Leaving the board no longer voids a run: the clock just stops', desc: 'Switch to another tab or app, or let the screen turn off, during a new map or a takeover and the clock now stops (the board is hidden) instead of voiding the record. It carries on when you come back; closed the page? Tap Resume later, even on another device.' },
  },
];
for (const key of ['binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'starbattle', 'masyu', 'nonogram']) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [...LOGIC_PAUSE_NOTES, ...log.items].sort(newestFirst);
}

// The logic map challenges' clock (src/lib/boardClock.ts, 20271219900000_logic_timing_fix): players' reports, 12/06.
const LOGIC_TIMING_NOTES: GameUpdate[] = [
  {
    date: '12/11', icon: Wrench,
    ko: { title: '인터넷이 느릴 때 다 푼 판이 실패로 뜨던 문제를 고쳤어요', desc: '판을 시작할 때 연결이 느리면, 다 푼 새로운 맵·맵 뺏기가 실패로 기록되는 일이 있었어요. 이제 그런 일로 실패가 되지 않고, 걸렸던 기록은 돌려드렸어요.' },
    en: { title: 'Fixed solved boards failing on a slow connection', desc: 'When a board started over a slow connection, a solved new map or takeover could be recorded as failed. That no longer happens, and the affected records were restored.' },
  },
  {
    date: '12/07', icon: Wrench,
    ko: { title: '다 풀었는데 실패로 뜨던 문제를 고쳤어요', desc: '12/06 밤 업데이트 뒤로, 다 푼 새로운 맵·맵 뺏기가 서버에서 오류가 나 실패로 보이는 일이 있었어요(12/07 오전 11시 35분에 고침). 제보해 주셔서 고맙습니다. 이제 다 푼 판은 정상으로 기록돼요.' },
    en: { title: 'Fixed solved boards showing as failed', desc: "After the 12/06 evening update, a solved new map or takeover could hit a server error and show as failed (fixed at 11:35 KST on 12/07). Thank you for the reports; solved boards count normally again." },
  },
  {
    date: '12/06', icon: Wrench,
    ko: { title: '직접 푼 기록이 시간 오류로 무효가 되던 문제를 고쳤어요', desc: '기기 시계가 저절로 아주 조금 뒤로 맞춰지면, 다 푼 새로운 맵·맵 뺏기 기록이 무효가 되는 일이 있었어요. 이제 그런 일로 기록이 무효가 되지 않아요. 걸렸던 기록은 돌려드렸어요.' },
    en: { title: 'Fixed real clears voided by a clock hiccup', desc: "When a device nudged its own clock back a little, a solved new map or takeover could be voided. That no longer voids a run, and the runs it hit have been given back." },
  },
  {
    date: '12/06', icon: Timer,
    ko: { title: '맵 뺏기: 화면에 보인 시간대로 판정해요', desc: '화면엔 시간이 남았는데 서버가 늦었다고 판정하는 일이 있었어요(특히 큰 스타배틀 판). 이제 시계는 판을 받으러 가는 순간부터 흐르고(서버와 같은 기준), 판정도 화면에 보인 시간에 맞춰요.' },
    en: { title: 'Takeovers: judged by the time you saw', desc: "A takeover could be judged too slow while the screen still showed time left (big Star Battle boards most of all). The clock now starts the moment the board is requested, as the server's does, and the result follows the time on your screen." },
  },
];
for (const key of ['binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'starbattle', 'masyu', 'nonogram']) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [...LOGIC_TIMING_NOTES, ...log.items].sort(newestFirst);
}

// 컬러 잇기 (src/lib/colorlink.ts): the uniqueness check now counts every answer, so new boards have exactly one (12/20).
{
  const log = GAME_UPDATES.colorlink;
  if (log) log.items = [{
    date: '12/20', icon: Wrench,
    ko: { title: '이제 새 판은 답이 딱 하나예요', desc: '판을 만들 때 답이 하나뿐인지 빠짐없이 확인하도록 고쳤어요. 연습과 친구·공개 방은 바로, 새로운 맵은 판이 새로 채워지는 대로 적용돼요. 규칙대로 다 이으면 어떤 답이든 지금처럼 클리어예요.' },
    en: { title: 'New boards now have exactly one answer', desc: 'Boards are now fully checked to have a single answer. Practice and friend/open rooms get them right away, new maps as the board pool is refilled. Any filling that follows the rules still clears, as before.' },
  }, ...log.items].sort(newestFirst);
}

// 맵 뺏기 lists (20280101000900_steal_lists_longest_first.sql): the longest records first, only maps still open to me (12/23).
const stealListNote = (ko: string, en: string): GameUpdate => ({
  date: '12/23', icon: Swords,
  ko: { title: `${ko}: 오래 걸린 기록부터 30개를 보여 줘요`, desc: '기록이 가장 긴 맵이 맨 위에 와요. 내 맵과 이미 도전한 맵은 목록에서 빠지고, 한 맵에 도전하면 그다음으로 긴 맵이 올라와요. 내 맵과 도전한 맵은 목록 아래에서 따로 볼 수 있어요.' },
  en: { title: `${en}: the 30 longest records come first`, desc: 'The map with the longest record is at the top. Your own maps and the ones you already tried are left out, and when you try a map the next longest one moves up. Your maps and the ones you tried are under the list.' },
});
for (const key of ['binairo', 'onestroke', 'colorlink', 'magicswap', 'blockstack', 'starbattle', 'masyu', 'nonogram', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro', 'fog_slither', 'slitherlink', 'puzzle_snug']) {
  const log = GAME_UPDATES[key];
  if (!log) continue;
  const note = key === 'slitherlink' ? stealListNote('기존 챌린지 깨기', 'Beat a board') : stealListNote('맵 뺏기', 'Steal a map');
  if (key === 'puzzle_snug') { // its own maps and tried maps stay where they were: the 내 맵 filter and the day chart
    note.ko = { title: '뺏을 수 있는 맵: 오래 걸린 기록부터 30곳을 보여 줘요', desc: '「전체 날짜에서 찾기」의 「뺏을 수 있음」이 기록이 긴 맵부터 나와요. 한 맵에 도전하면 목록에서 빠지고 그다음으로 긴 맵이 올라와요.' };
    note.en = { title: 'Maps you can steal: the 30 longest records come first', desc: '"Can steal" under "Search all days" now starts with the longest record. Once you try a map it leaves the list and the next longest one moves up.' };
  }
  log.items = [note, ...log.items].sort(newestFirst);
}

// Title screens (src/lib/gameTheme.ts TITLE_SCREEN): games that got the new first screen without a note of their own.
const TITLE_SCREEN_NOTE: GameUpdate = {
  date: '12/17', icon: Sparkles,
  ko: { title: '새 첫 화면', desc: '들어오면 게임 그림과 큰 플레이 버튼이 먼저 보여요. 모드는 버튼 아래 칩으로 고르고, 규칙·공략은 그대로 아래에 있어요.' },
  en: { title: 'A new title screen', desc: 'The page now opens on the game\'s picture and one big play button. Pick a mode from the chips under it; the rules and guide are still right below.' },
};
const TITLE_SCREEN_GAMES = ['hexslither', 'nonogram', 'starbattle', 'colorlink', 'onestroke', 'binairo', 'nurikabe', 'hitori', 'kenken', 'masyu', 'magicswap', 'blockstack', 'merge2048',
  'wallgo', 'janggi', 'russian_janggi', 'laser_janggi', 'card_janggi', 'color_link_duel', 'point_omok', 'flip_omok', 'blind_gomoku', 'three_story_omok', 'nine_mens_morris', 'monorail', 'four_three', 'mine_oblivion',
  'equation_signal', 'mystery_sign', 'gyulhap', 'nemo_count', 'hexagon', 'piggy_bank', 'hidden_word_plus', 'proposition_go', 'equation_tower', 'sudoku',
  'indian_poker', 'two_sided_poker', 'sniper_holdem', 'choice_holdem', 'hit_stay', 'heavy13', 'time_auction', 'gold_silver_bronze', 'russian_roulette', 'black_white', 'black_white_2', 'gradation'];
for (const key of TITLE_SCREEN_GAMES) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [TITLE_SCREEN_NOTE, ...log.items].sort(newestFirst);
}

// Christmas look for the logic puzzles (src/lib/xmasTheme.ts): on until the end of 12/31.
const XMAS_LOOK: Record<string, { ko: string; en: string }> = {
  masyu: { ko: '돌들이 산타 모자를 쓰고, 고리는 꼬마전구 줄이 됐어요.', en: 'The stones wear Santa hats and the loop is a string of fairy lights.' },
  colorlink: { ko: '돌은 트리 장식 볼이 되고, 이은 선에는 꼬마전구가 달려요.', en: 'The stones are tree ornaments and the lines carry fairy lights.' },
  onestroke: { ko: '산타 돌에서 별까지, 지나간 길이 사탕 지팡이가 돼요.', en: 'From the Santa stone to the star, your path becomes a candy cane.' },
  starbattle: { ko: '놓는 돌마다 산타 모자를 써요.', en: 'Every stone you place wears a Santa hat.' },
  binairo: { ko: '흑돌은 산타, 백돌은 눈사람이 됐어요.', en: 'Black stones are Santas and white stones are snowmen.' },
  nonogram: { ko: '칠한 칸이 선물 상자가 되고, 다 풀면 알록달록한 선물 그림이 돼요.', en: 'Filled cells are gift boxes, and a solved picture turns into a pile of colourful presents.' },
};
for (const [key, look] of Object.entries(XMAS_LOOK)) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [{
    date: '12/11', icon: TreePine,
    ko: { title: '크리스마스 테마가 열렸어요', desc: `${look.ko} 12월 31일까지 볼 수 있고, 위쪽 「테마」 버튼으로 언제든 바꿀 수 있어요. 규칙과 기록은 그대로예요.` },
    en: { title: 'The Christmas look is here', desc: `${look.en} It stays until December 31, and the Theme button at the top changes it any time. Rules and records are unchanged.` },
  }, ...log.items].sort(newestFirst);
}

// Notes for every game at once: 전체 모드 and the exit guard (src/components/focus). Added to every game that has a log.
const FOCUS_NOTES: GameUpdate[] = [
  {
    date: '11/29', icon: Maximize2,
    ko: { title: '게임을 시작하면 전체 모드 · 실수로 나가기 방지', desc: '게임이 시작되면 게임판만 크게 보이는 전체 모드가 돼요(아래 「축소」로 일반 화면, 왼쪽 「전체 모드」로 다시). 뒤로 가기는 먼저 전체 모드를 끄고, 진행 중인 게임은 나가기 전에 한 번 물어봐요.' },
    en: { title: 'Full mode when a game starts · no accidental exits', desc: 'A game now opens in full mode with just the board (Shrink at the bottom for the normal page, Full mode on the left edge to go back). Back leaves full mode first, and leaving a game in progress asks first.' },
  },
];
for (const log of Object.values(GAME_UPDATES)) log.items = [...FOCUS_NOTES, ...log.items].sort(newestFirst);

// 게임 리뷰 (src/components/reviews): one note for every game that has reviews.
const REVIEW_NOTE: GameUpdate = {
  date: '12/24', icon: MessageSquareText,
  ko: { title: '게임이 끝나면 별점과 리뷰를 남길 수 있어요', desc: '결과 화면이나 게임 페이지에서 별을 누르면 바로 등록되고, 짧은 글도 덧붙일 수 있어요. 리뷰 옆에는 그 사람의 게임 기록이 함께 보여요.' },
  en: { title: 'Rate and review a game when it ends', desc: 'Tap your stars on the result screen or the game page and they are posted at once; add a short text if you like. Each review shows its author\'s record in that game.' },
};
// 미스터리 사인 takes stars only (a text could give its hidden rule away).
const STARS_NOTE: GameUpdate = {
  ...REVIEW_NOTE,
  ko: { title: '게임이 끝나면 별점을 남길 수 있어요', desc: '결과 화면과 게임 페이지에서 별을 누르면 바로 등록돼요. 숨은 규칙이 알려지지 않게 이 게임은 별점만 받아요.' },
  en: { title: 'Rate the game when it ends', desc: 'Tap your stars on the result screen or the game page and they are posted at once. This game takes stars only, so the hidden rule stays hidden.' },
};
const NO_REVIEWS = new Set(['region_war', 'puzzle_tower', 'missing_study', 'puzzle_mansion']); // events, and 퍼즐 크라임 with reviews of its own
for (const [key, log] of Object.entries(GAME_UPDATES)) {
  if (!NO_REVIEWS.has(key)) log.items = [key === 'mystery_sign' ? STARS_NOTE : REVIEW_NOTE, ...log.items].sort(newestFirst);
}

// Background music for the most-played games (src/components/gameMusic.tsx): one switch for all of them (12/25).
const MUSIC_MOOD: Record<string, { ko: string; en: string }> = {
  fog_slither: { ko: '물안개 낀 새벽 호수 같은', en: 'like a misty lake at dawn' },
  slitherlink: { ko: '선을 긋는 데 집중하기 좋은', en: 'made for following one long line' },
  hexslither: { ko: '선을 긋는 데 집중하기 좋은', en: 'made for following one long line' },
  onestroke: { ko: '선을 긋는 데 집중하기 좋은', en: 'made for following one long line' },
  starbattle: { ko: '별이 뜬 밤하늘 같은', en: 'like a sky full of stars' },
  three_doors: { ko: '문 앞에서 숨을 고르게 되는', en: 'for holding your breath at a door' },
  colorlink: { ko: '가볍고 산뜻한', en: 'light and bright' },
  nonogram: { ko: '가볍고 산뜻한', en: 'light and bright' },
  hidden_word: { ko: '따뜻하고 포근한', en: 'warm and cosy' },
  hidden_word_plus: { ko: '따뜻하고 포근한', en: 'warm and cosy' },
  parking: { ko: '밤의 도시를 달리는 듯한', en: 'a light night-city groove' },
  wallgo: { ko: '조용히 맞서는 대국 같은', en: 'quiet and tense, like a real match' },
  wallgo2: { ko: '조용히 맞서는 대국 같은', en: 'quiet and tense, like a real match' },
  color_link_duel: { ko: '조용히 맞서는 대국 같은', en: 'quiet and tense, like a real match' },
  janggi: { ko: '조용히 맞서는 대국 같은', en: 'quiet and tense, like a real match' },
  hit_stay: { ko: '늦은 밤 라운지 같은', en: 'like a late-night lounge' },
  heavy13: { ko: '늦은 밤 라운지 같은', en: 'like a late-night lounge' },
};
for (const [key, mood] of Object.entries(MUSIC_MOOD)) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [{
    date: '12/25', icon: Music2,
    ko: { title: '배경음악이 생겼어요', desc: `${mood.ko} 음악이 잔잔하게 흘러요. 위쪽 음표 버튼으로 끄고 켤 수 있고, 한 번 끄면 배경음악이 생긴 다른 게임에서도 꺼져 있어요. 음악: AI 생성 (Google Gemini)` },
    en: { title: 'Background music', desc: `Soft music, ${mood.en}. The note button at the top turns it off or on, and off stays off in the other games that got music today. Music: AI-generated (Google Gemini)` },
  }, ...log.items].sort(newestFirst);
}

// New boards for the puzzles (src/lib/boardSkin.ts, slitherTheme.ts) and livelier play in every logic puzzle (12/25).
const PLAY_FEEL: GameUpdate = {
  date: '12/25', icon: Sparkles,
  ko: { title: '두는 느낌과 클리어 순간이 좋아졌어요', desc: '선과 돌이 놓일 때 살짝 움직이고, 다 풀면 바둑알이 튀어 올라요. 맵 뺏기에서는 남은 시간이 막대로도 보이고, PC에서는 푸는 동안 판이 화면 가운데에 와요. 규칙과 기록은 그대로예요.' },
  en: { title: 'Better feel, better finish', desc: 'Lines and stones move a little as you place them, and go stones hop out when you solve a board. Map steals also show the time left as a bar, and on a computer the board sits in the middle while you play. Rules and records are unchanged.' },
};
const NEW_BOARDS: GameUpdate = {
  date: '12/25', icon: Palette,
  ko: { title: '보드 테마 「원목」과 「밤하늘」', desc: '위쪽 「테마」 버튼에서 나뭇결 바둑판과 어두운 밤하늘 보드를 고를 수 있어요. 고른 테마는 이 기기에 저장되고, 모양만 바뀌어요.' },
  en: { title: 'Two new boards: Wood and Night sky', desc: 'Pick a wooden go board or a dark night sky with the Theme button at the top. Your choice is kept on this device, and only the look changes.' },
};
for (const key of ['slitherlink', 'hexslither', 'starbattle', 'nonogram', 'colorlink', 'onestroke', 'binairo', 'masyu', 'nurikabe', 'hitori', 'kenken', 'lightup', 'kakuro', 'magicswap', 'blockstack']) {
  const log = GAME_UPDATES[key];
  const skinned = !['nurikabe', 'hitori', 'kenken', 'lightup', 'kakuro', 'magicswap', 'blockstack'].includes(key);
  if (log) log.items = [...(skinned ? [NEW_BOARDS] : []), PLAY_FEEL, ...log.items].sort(newestFirst);
}

// 「공략 보시고 다시 해볼까요?」 on the result screens (src/components/GuideNudge.tsx, 12/26): every game whose own result has it.
const NO_GUIDE_NUDGE = new Set(['puzzle_half', 'region_war', 'puzzle_tower', 'missing_study', 'puzzle_mansion', 'hidden_word_liar']);
const TIMED_NUDGE = new Set(['slitherlink', 'fog_slither', 'masyu', 'nonogram', 'starbattle', 'binairo', 'onestroke', 'colorlink', 'magicswap', 'nurikabe', 'hitori', 'kenken',
  'hexslither', 'lightup', 'kakuro', 'blockstack', 'blockglass', 'proposition_go', 'puzzle_cube', 'parking', 'puzzle_snug', 'sudoku']);
const CLEAR_ONLY = new Set(['puzzle_cube', 'parking']); // nothing there counts as a loss
for (const [key, log] of Object.entries(GAME_UPDATES)) {
  if (NO_GUIDE_NUDGE.has(key)) continue;
  const when = CLEAR_ONLY.has(key) ? { ko: '평균보다 오래 걸려 클리어하면', en: 'When you clear a board slower than average' }
    : TIMED_NUDGE.has(key) ? { ko: '클리어하지 못했거나 평균보다 오래 걸려 클리어하면', en: 'When you miss a clear, or clear slower than average' }
      : { ko: '아쉽게 진 판에는', en: 'After a loss' };
  log.items = [{
    date: '12/26', icon: Lightbulb,
    ko: { title: '결과 화면에서 바로 공략 보기', desc: `${when.ko} 결과 화면에 이 게임의 공략으로 가는 파란 버튼이 나와요. 공략을 보고 다시 도전해 보세요.` },
    en: { title: 'The guide, right on the result screen', desc: `${when.en}, the result screen shows a blue button to this game's guide. Read it and try again.` },
  } satisfies GameUpdate, ...log.items].sort(newestFirst);
}

// Rooms, over: the answer over my own board with my wrong places marked (src/lib/answerCheck.ts, 12/30).
const answerCheckNote = (key: string): GameUpdate => (key === 'puzzle_snug' ? {
  date: '12/30', icon: Eye,
  ko: { title: '대결이 끝나면 내 판과 정답을 나란히 보여 줘요', desc: '버튼을 누르지 않아도 내 판 옆에 정답이 나와요. 틀린 자리에 둔 조각에는 빨간 테두리와 ✕가 붙고, 못 놓은 조각이 몇 개인지도 알려 줘요.' },
  en: { title: 'After a battle: your board next to the answer', desc: 'It opens by itself. Pieces that sat in the wrong place get a red outline and an ✕, and you see how many were not placed yet.' },
} : {
  date: '12/30', icon: Eye,
  ko: { title: '친구·오픈 대전이 끝나면 정답과 틀린 곳을 바로 보여 줘요', desc: '버튼을 누르지 않아도 내 판 위에 정답이 나오고, 틀린 곳은 빨간색으로 표시돼요. 아직 못 푼 곳은 틀린 곳과 따로 세고, 「내 풀이만 보기」로 내 판만 볼 수도 있어요.' },
  en: { title: 'After a friend or open match: the answer and what you got wrong', desc: 'The answer appears over your own board by itself, with your wrong places in red. Places you had not done yet are counted apart, and "Show only my work" hides the answer.' },
});
GAME_UPDATES.blockglass ??= { name: { ko: '블록쌓기 · 유리', en: 'Block Stack · Glass' }, items: [] };
for (const key of ['slitherlink', 'hexslither', 'starbattle', 'nonogram', 'colorlink', 'onestroke', 'binairo', 'masyu', 'nurikabe', 'hitori', 'kenken', 'lightup', 'kakuro', 'magicswap', 'blockstack', 'blockglass', 'puzzle_snug']) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [answerCheckNote(key), ...log.items].sort(newestFirst);
}

// The January season look, 은하 / Galaxy (src/lib/season.ts): it starts by itself at 2027-01-01 00:00 KST, and so do its notes.
const GALAXY_LOOK: Record<string, { ko: string; en: string }> = {
  slitherlink: { ko: '선을 그을 때마다 별빛이 반짝하고, 고리를 완성하면 선을 따라 별이 차례로 켜지며 은하가 펼쳐져요. 공유 카드도 은하로 바뀌어요.', en: 'Every line you draw throws a spark; close the loop and stars light up along it as a galaxy opens. Share cards change too.' },
  region_war: { ko: '슬리더링크 칸의 판이 보랏빛 은하로 바뀌어요. 테마는 슬리더링크에서 고른 것을 따라가요.', en: 'Slitherlink squares are played on a violet galaxy. The board follows the theme you use in Slitherlink.' },
  hexslither: { ko: '벌집 칸이 보랏빛 우주가 되고, 고리를 완성하면 별이 차례로 켜져요.', en: 'The honeycomb turns to violet space, and closing the loop lights its stars one by one.' },
  masyu: { ko: '흑돌은 개기 일식, 백돌은 보름달이 됐어요.', en: 'Black stones are eclipses and white stones are full moons.' },
  binairo: { ko: '흑돌은 개기 일식, 백돌은 보름달이 됐어요.', en: 'Black stones are eclipses and white stones are full moons.' },
  colorlink: { ko: '돌은 고리를 두른 행성이 되고, 다 이으면 선마다 별이 켜져요.', en: 'The stones are ringed planets, and stars light up along the lines when every pair is joined.' },
  onestroke: { ko: '로켓을 단 1번 별에서 출발해요. 선이 닿은 숫자 별이 차례로 켜져요.', en: 'Set off from the rocket at world 1: each numbered world lights up as your line reaches it.' },
  starbattle: { ko: '놓는 돌마다 빛나는 별이 돼요.', en: 'Every stone you place is a shining star.' },
  nonogram: { ko: '칠한 칸이 자수정이 되고, 다 풀면 그림이 성운 빛으로 물들어요.', en: 'Filled cells are amethysts, and a solved picture takes the colours of a nebula.' },
};
for (const [key, look] of Object.entries(GALAXY_LOOK)) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [{
    date: '01/01', from: GALAXY_FROM, icon: Orbit,
    ko: { title: '1월 시즌 테마 「은하」', desc: `${look.ko}${key === 'region_war' ? '' : key === 'slitherlink' ? ' 위쪽 「테마」 버튼으로 언제든 바꿀 수 있고, 직접 골라 둔 테마는 그대로예요.' : ' 위쪽 「테마」 버튼으로 언제든 바꿀 수 있어요.'} 규칙과 기록은 바뀌지 않아요.` },
    en: { title: 'January season look: Galaxy', desc: `${look.en}${key === 'region_war' ? '' : key === 'slitherlink' ? ' The Theme button at the top changes it any time, and a theme you picked yourself stays.' : ' The Theme button at the top changes it any time.'} Rules and records are unchanged.` },
  }, ...log.items].sort(newestFirst);
}

// 퍼즐스테이지 opened after the notes above that go to every game (full screen, reviews, the guide button): its list
// ends with its own opening note.
{
  const log = GAME_UPDATES['puzzle-stage'], opened = log.items.findIndex((i) => i.ko.title === '퍼즐스테이지가 열렸어요');
  if (opened >= 0) log.items = log.items.slice(0, opened + 1);
}

// 퍼즐피스 (20280101008200_puzzle_pieces.sql, 12/30): what each puzzle pays is in puzzlePiece.ts; the matches pay 피스, 10 a day
// (3 a day in the games most players win, from 01/01: 20280101013000_piece_easy_cap.sql).
{
  const note = (key: string, title: { ko: string; en: string }, desc: { ko: string; en: string }, date = '12/30') => {
    const log = GAME_UPDATES[key] ?? GAME_UPDATES[key.replace('_', '-')];
    if (log) log.items = [{ date, icon: Coins, ko: { title: title.ko, desc: desc.ko }, en: { title: title.en, desc: desc.en } } satisfies GameUpdate, ...log.items].sort(newestFirst);
  };
  for (const [key, pay] of Object.entries(PUZZLE_PAY)) {
    if (key === 'proposition_go') continue;
    const cap = puzzleDayCap(key);
    note(key, { ko: '보랏빛 퍼즐피스가 생겼어요', en: 'Violet Puzzle Pieces are here' }, {
      ko: `${pay.ko}, 하루 ${cap}개까지 모여요. 모은 퍼즐피스는 1개가 1.2점으로 종합 랭킹에 더해지고, 예전에 깬 기록도 하루 ${cap}개까지 세어 드렸어요.`,
      en: `${pay.en[0].toUpperCase()}${pay.en.slice(1)}, up to ${cap} a day. Each counts 1.2 points in the overall ranking, and your earlier clears were counted too, up to ${cap} a day.`,
    });
  }
  note('proposition_go', { ko: '이제 보랏빛 퍼즐피스를 드려요', en: 'Rewards are now Puzzle Pieces' }, {
    ko: '5분 안에 풀면 퍼즐피스 1개, 그날 1·2·3위는 다음 날 5개를 더 받아요. 퍼즐피스는 1개가 1.2점으로 종합 랭킹에 더해져요.', en: 'Solve within 5 minutes for 1 Puzzle Piece; the top three get 5 more the next day. Each counts 1.2 points in the overall ranking.' });
  const race = { ko: '피스는 피스 경쟁전 순위와 명예의 전당 누적 점수에 더해져요.', en: 'Pieces count in the Piece Race and in your Hall of Fame score.' };
  for (const key of ['black_white_2', 'blind_gomoku', 'card_janggi', 'choice_holdem', 'color_link_duel', 'flip_omok', 'gradation', 'heavy13', 'janggi', 'laser_janggi', 'point_omok', 'russian_janggi', 'three_story_omok', 'indian_poker'])
    note(key, { ko: '어려움 AI 피스, 이제 하루 10개까지', en: 'Hard AI pieces: now up to 10 a day' }, { ko: `어려움 AI를 이길 때마다 피스 1개를 얻고, 한 주 5개 한도 대신 하루 10개까지 받아요. ${race.ko}`, en: `Every win against the Hard AI pays 1 piece, up to 10 a day instead of 5 a week. ${race.en}` });
  for (const key of ['black_white', 'gold_silver_bronze', 'mine_oblivion', 'monorail', 'nine_mens_morris', 'piggy_bank', 'time_auction', 'russian_roulette', 'two_sided_poker'])
    note(key, { ko: '1월 1일부터 어려움 AI 피스는 하루 3개까지', en: 'From January 1, Hard AI pieces: up to 3 a day' }, { ko: `어려움 AI를 이길 때마다 피스 1개를 얻어요. 이 게임은 이기는 분이 많아서 1월 1일 0시부터 하루 10개 대신 3개까지 받아요. 이미 받은 피스는 그대로예요. ${race.ko}`, en: `Every win against the Hard AI pays 1 piece. Many players win this one, so from January 1 (KST) it pays up to 3 a day instead of 10. Pieces you already have stay. ${race.en}` }, '12/31');
  for (const [key, ko, en] of [['sniper_holdem', '5인전', 'five-player games'], ['wallgo', '3인전', 'three-player games'], ['wallgo2', '3인전', 'three-player games']])
    note(key, { ko: `1월 1일부터 ${ko} 어려움 피스는 하루 3개까지`, en: `From January 1, Hard ${en}: up to 3 pieces a day` }, { ko: `어려움 AI를 이길 때마다 피스 1개를 얻고, 하루 10개까지 받아요. 1월 1일 0시부터 ${ko}은 그 가운데 3개까지만 세요. 1:1은 그대로예요. ${race.ko}`, en: `Every win against the Hard AI pays 1 piece, up to 10 a day. From January 1 (KST) at most 3 of them can come from ${en}; 1:1 is unchanged. ${race.en}` }, '12/31');
  for (const key of ['hit_stay', 'four_three'])
    note(key, { ko: 'AI를 이기면 피스 1개, 하루 5개까지', en: '1 piece per win, up to 5 a day' }, { ko: `이제 이 게임에서도 AI를 이길 때마다 피스를 얻어요. ${race.ko}`, en: `Every win against the AI pays a piece here now. ${race.en}` });
}

// The new look of AI Hell Mode, in every game that has it.
for (const key of ['wallgo', 'wallgo2', 'janggi', 'blind_gomoku']) {
  const log = GAME_UPDATES[key];
  if (log) log.items = [{
    date: '12/31', icon: Flame,
    ko: { title: 'AI 헬모드가 새 모습으로 바뀌었어요', desc: '매우 어려움을 고르면 불타는 흑돌이 눈을 뜨고, 화면 가장자리에 불꽃이 흘러요. 헬모드 페이지와 클리어 축하 화면, 인증서, 헬모드 아이콘도 새로 그렸어요.' },
    en: { title: 'AI Hell Mode has a new look', desc: 'Pick Very Hard and a burning black stone opens its eyes while fire runs along the edges of the screen. The Hell Mode page, the clear screen, the certificates and the icons are all redrawn.' },
  }, ...log.items].sort(newestFirst);
}
// Catalog ids are camelCase, update logs are keyed by the records id (snake_case): 'colorLinkDuel' → 'color_link_duel'.
const LOG_KEY: Record<string, string> = { puzzleStage: 'puzzle-stage', blackWhite2: 'black_white_2', nineMensMorris: 'nine_mens_morris' };
export const updateLogKey = (catalogId: string) => LOG_KEY[catalogId] ?? catalogId.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
/** Whether a game (catalog id) has update notes. */
export const hasGameUpdates = (catalogId: string) => !!GAME_UPDATES[updateLogKey(catalogId)]?.items.length;

// The notes above went to every game; one that opened later starts its list on its opening day.
for (const [key, from] of [['paint_it', '01/01']] as const) GAME_UPDATES[key].items = GAME_UPDATES[key].items.filter((n) => dateKey(n.date) >= dateKey(from));
