// 웹 리듬게임과 옛날 온라인 리듬게임의 역사. 해마다 두 곳 넘게 맞춰 본 것만 적었어요. 출처끼리 엇갈린 것(소송의 결과, 오투잼 옛 온라인판이
// 닫힌 날, 캔뮤직의 연도)은 뺐어요. 「지금 되는 것」은 2026-12-28에 각 사이트와 Steam 에서 확인했어요. 서비스는 바뀌니 고칠 때 다시 열어 보세요.
import { ControlsFigure } from '@/components/encyclopedia/RhythmFigures';
import type { WikiArticle } from './types';

const article: WikiArticle = {
  slug: 'browser-rhythm-games',
  category: 'rhythm',
  updated: '2026-12-29',
  games: [{ game: 'puzzleStage', ko: '설치와 가입 없이 PC와 휴대폰에서 바로 하는 4키 웹 리듬게임이에요. PUZZLTHINK가 직접 만들었고, 노래는 AI로 만들었어요.', en: 'Our own 4-key rhythm game, with nothing to install and no account, on computers and phones. The songs are AI-made.' }],
  related: ['rhythm-game-terms', '4-key-rhythm-game', 'rhythm-game-sync'],
  sources: [
    { title: 'First rhythm-action videogame', site: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/first-rhythm-action-video-game' },
    { title: 'PaRappa the Rapper', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/PaRappa_the_Rapper' },
    { title: '「ビートマニア」が25周年！ (일본어)', site: 'GAME Watch', url: 'https://game.watch.impress.co.jp/docs/kikaku/1461490.html' },
    { title: 'Rhythm Games: Beatmania (1997)', site: 'The Digital Game Museum', url: 'https://digitalgamemuseum.org/rhythm/beatmania' },
    { title: 'Pump It Up (video game series)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Pump_It_Up_(video_game_series)' },
    { title: 'Pump It Up The 1st Dance Floor', site: 'arcade-history', url: 'https://www.arcade-history.com/game/11299/' },
    { title: 'EZ2DJ', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/EZ2DJ' },
    { title: 'Again 2004, 그리운 ‘오투잼’이 돌아온다 (2008)', site: '게임메카', url: 'https://www.gamemeca.com/view.php?gid=70611' },
    { title: '[화제작] DJ MAX, 온라인으로 부활한 주크박스 (2004)', site: '전자신문', url: 'https://m.etnews.com/200410090065' },
    { title: '다시 PC로 돌아온 DJMAX, DJMAX Trilogy (2008)', site: '게임메카', url: 'https://www.gamemeca.com/view.php?gid=119434' },
    { title: '팝스테이지, 팝스타 챌린지 공개 오디션 개최 (2008)', site: '인벤', url: 'https://www.inven.co.kr/webzine/news/?news=17105' },
    { title: "음악 게임 전문 '모모' 팝스테이지 추가해 라인업 강화 (2012)", site: '헤럴드경제', url: 'https://biz.heraldcorp.com/article/10287948' },
    { title: "롤러 타며 리듬 탔던 추억의 '알투비트'가 부활한다 (2021)", site: '게임메카', url: 'https://www.gamemeca.com/view.php?gid=1668561' },
    { title: "스팀서 혹평 이어진 오투잼 온라인, 1년 못 채우고 '섭종' (2023)", site: '게임메카', url: 'https://www.gamemeca.com/view.php?gid=1743699' },
    { title: 'O2Jam : The Beginning', site: 'Steam', url: 'https://store.steampowered.com/app/4189880/' },
    { title: 'DJMAX RESPECT V', site: 'Steam', url: 'https://store.steampowered.com/app/960170/' },
    { title: 'EZ2ON REBOOT : R', site: 'Steam', url: 'https://store.steampowered.com/app/1477590/' },
    { title: 'Bemuse user guide', site: 'Bemuse', url: 'https://bemuse.ninja/project/docs/user-guide' },
    { title: 'Bemuse (README)', site: 'GitHub', url: 'https://github.com/bemusic/bemuse' },
    { title: 'あそびかた (하는 법, 일본어)', site: 'Sparebeat', url: 'https://sparebeat.com/howto' },
    { title: "Friday Night Funkin'", site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Friday_Night_Funkin%27' },
    { title: 'osu!', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Osu!' },
  ],
  ko: {
    meta: {
      title: '웹 리듬게임 사이트 추천, 옛날 온라인 리듬게임 역사까지 | PUZZLTHINK',
      description: '설치 없이 지금 할 수 있는 무료 웹 리듬게임 사이트를 키 수와 모바일 여부로 비교하고, 비트매니아부터 이지투디제이, 오투잼, DJMAX 온라인, 팝스테이지, 알투비트까지 옛날 온라인 리듬게임이 언제 나와 어떻게 됐는지 정리했어요.',
      keywords: ['웹 리듬게임', '웹 리듬게임 사이트', '리듬게임 사이트 추천', '무료 리듬게임 pc', '키보드 리듬게임 사이트', '옛날 온라인 리듬게임', '한국 온라인 리듬게임', '오투잼 온라인', '팝스테이지', '리듬스타'],
    },
    title: '웹 리듬게임 추천과 옛날 온라인 리듬게임의 역사',
    lead: '오락실의 다섯 건반에서 브라우저 창 하나까지, 30년 가까이 걸렸어요.',
    intro: [
      '설치 없이 브라우저에서 바로 되는 무료 웹 리듬게임으로는 **퍼즐스테이지(4키, 한국어), Bemuse(5 · 7키), Sparebeat(4키), Friday Night Funkin\'(화살표 4개)**이 있어요. 퍼즐스테이지는 저희 PUZZLTHINK가 만든 게임이에요.',
      '옛날 온라인 리듬게임 가운데 **DJMAX 온라인은 2008년 3월, 팝스테이지는 2012년 8월에 문을 닫았어요.** 다만 오투잼과 DJMAX는 이름을 이은 새 게임이 Steam에 나와 있어요. 언제 나와 어떻게 됐는지 아래에서 차례로 볼게요.',
    ],
    summary: '설치 없이 되는 웹 리듬게임 비교와 비트매니아, 오투잼, DJMAX 온라인, 팝스테이지, 알투비트의 역사.',
    cta: { text: '휴대폰과 PC에서 바로 열려요. 설치도 가입도 필요 없어요.', button: '퍼즐스테이지 바로 하기' },
    sections: [
      { id: 'now', title: '지금 할 수 있는 웹 리듬게임 사이트', lead: '모두 무료이고 브라우저에서 열려요. 2026년 12월 28일에 확인했어요.', blocks: [
        { type: 'table', fit: true, head: ['게임', '키', '휴대폰', '좋은 점'], rows: [
          ['퍼즐스테이지', '4키 ASKL', '돼요', '한국어로 바로 시작'],
          ['Bemuse', '5키, 7키', '돼요 (사파리, 크롬)', '많은 건반, BMS 파일'],
          ['Sparebeat', '4키 DFJK', '돼요', 'DFJK에 익은 손 (일본어)'],
          ['Friday Night Funkin\'', '화살표 4개', 'PC만', '노래 대결 (영어)'],
        ] },
        { type: 'list', items: [
          '**퍼즐스테이지**는 음반마다 쉬움 · 중간 · 어려움이 있고, 로그인하면 순위에 올라가요. 노래는 AI로 만들었어요. 하는 법은 [퍼즐스테이지 공략](/puzzle-stage/guide)에 있어요.',
          '**Bemuse**는 누구나 코드를 볼 수 있는 오픈 소스 게임이에요. 휴대폰은 iOS 사파리와 안드로이드 크롬에서 돼요. 가지고 있는 BMS 폴더를 화면에 끌어다 놓으면 그 곡도 칠 수 있어요.',
          '**Sparebeat**는 일본어 사이트예요. PC에서는 화살표 키로 노트 속도를 바꾸고, 타이밍은 시작 화면에서 맞춰요.',
          '**Friday Night Funkin\'**은 2020년 게임 만들기 대회에서 시작했어요. 웹 버전은 Newgrounds와 itch.io에 있어요.',
        ] },
        { type: 'callout', tone: 'tip', title: '고르기 전에 하나만', text: '웹 리듬게임은 기기마다 소리가 나오는 때가 달라요. 싱크를 맞추는 설정이 있는지부터 보세요. 위의 게임 중 소리가 안 맞는 것이 있다면 게임을 바꾸기 전에 싱크부터 맞춰 보세요.' },
        { type: 'p', text: '맞추는 순서는 [리듬게임 싱크 맞추는 법](/board-games/rhythm-game-sync)에 있어요.' },
      ] },
      { id: 'arcade', title: '1996~1999: 오락실에서 시작된 건반', blocks: [
        { type: 'figure', wide: true, node: <ControlsFigure />, caption: '손에 쥐는 것이 곧 장르였어요. 왼쪽 위부터 비트매니아, DDR, 펌프 잇 업, 그리고 지금의 4키 자판' },
        { type: 'p', text: '1996년 12월 일본에서 나온 플레이스테이션 게임 「파라파 더 래퍼」를 기네스북은 첫 리듬 액션 게임으로 적고 있어요. 화면에 나온 버튼을 박자에 맞춰 누르는 방식이었어요.' },
        { type: 'p', text: '1년 뒤인 1997년 12월, 코나미가 오락실에 「비트매니아」를 내놓아요. **건반 다섯 개와 턴테이블 하나.** 노트가 위에서 내려오고 판정선에서 치는 모양이 여기서 자리를 잡았어요. 1998년에는 화살표 발판 네 개를 밟는 「댄스 댄스 레볼루션」이, 1999년에는 건반이 일곱 개로 늘어난 「beatmania IIDX」가 나와요.' },
        { type: 'p', text: '한국도 1999년에 움직여요. 어뮤즈월드의 「이지투디제이(EZ2DJ)」와 안다미로의 「펌프 잇 업」이 같은 해에 오락실에 들어왔어요. 펌프는 발판이 다섯 개라 가운데까지 밟는 것이 달랐죠.' },
      ] },
      { id: 'online', title: '2002~2014: 한국 온라인 리듬게임의 시대', lead: '오락실의 건반이 집 컴퓨터의 자판으로 옮겨 왔어요.', blocks: [
        { type: 'table', fit: true, head: ['게임', '시작', '어떻게 됐나요'], rows: [
          ['오투잼', '2002년 공개 시험(오투미디어)', '2008년 1월 나우콤이 넘겨받음. 옛 온라인판은 끝났고 휴대폰 게임으로 이어짐'],
          ['DJMAX 온라인', '2004년 (펜타비전 · 넷마블)', '2008년 3월 종료'],
          ['알투비트', '2005년', '2014년 1월 종료. 2021년 10월 밸로프가 다시 연다고 발표'],
          ['팝스테이지', '2008년 7월 29일 공개 시험 (엠게임)', '2012년 8월 종료'],
        ] },
        { type: 'p', text: '**오투잼**은 방을 만들어 여럿이 같은 곡을 겨루는 게임이었어요. 2008년 1월 나우콤이 사업과 개발진을 넘겨받은 뒤, 그해 3월에는 한창 인기 있던 2004년의 초심으로 돌아가겠다며 바뀐 운영 방침을 내놓기도 했어요.' },
        { type: 'p', text: '**DJMAX 온라인**은 2004년 문을 열고 한 달 남짓 만에 가입자 100만 명을 넘겼다고 당시 기사에 나와요. 온라인판은 2008년에 끝났지만 2006년 PSP로 나온 「DJMAX 포터블」이 시리즈를 이었어요.' },
        { type: 'p', text: '**알투비트**는 조금 달라요. 롤러스케이트를 타고 달리면서 노래에 맞춰 장애물을 넘어요. 노트가 오는 것이 아니라 내가 노트로 달려가는 리듬게임이에요.' },
        { type: 'p', text: '**팝스테이지**는 게임을 위해 새로 만든 노래를 앞세웠어요. 공개 시험을 시작한 다음 달에는 게임 노래를 부를 새 가수를 뽑는 공개 오디션도 열었어요. 문을 닫은 뒤에는 노래 100여 곡의 권리가 「오투잼 U」를 서비스하던 회사로 넘어갔어요. 게임은 사라졌지만 노래는 다른 리듬게임으로 옮겨 갔어요.' },
      ] },
      { id: 'today', title: '옛 이름을 지금 하려면', lead: '웹이 아니라 PC에 설치하는 게임이에요. 사기 전에 Steam에서 지금 상태를 확인하세요.', blocks: [
        { type: 'table', fit: true, head: ['찾는 이름', '지금 있는 것', '나온 때'], rows: [
          ['오투잼', 'O2Jam : The Beginning (Steam, 유료, 앞서 해보기로 시작)', '2026년 2월'],
          ['DJMAX', 'DJMAX RESPECT V (Steam, 유료)', '2020년 3월'],
          ['이지투디제이, 이지투온', 'EZ2ON REBOOT : R (Steam, 유료)', '2022년 4월 정식 출시'],
          ['무료 4키 · 7키', 'osu!의 osu!mania (무료, 설치)', '2007년에 osu! 공개'],
          ['리듬스타', '리듬스타: 뮤직 어드벤처 (아이폰 · 안드로이드 앱)', '앱 마켓에서 받아요'],
        ] },
        { type: 'p', text: '오투잼은 이름이 비슷한 게임이 여럿이라 헷갈리기 쉬워요. 2023년 1월 밸로프가 Steam에 낸 「오투잼 온라인」은 그해 11월 24일에 끝났고, 2026년에 나온 「O2Jam : The Beginning」은 다른 회사가 낸 별개의 게임이에요.' },
      ] },
      { id: 'web', title: '왜 다시 웹일까요?', blocks: [
        { type: 'p', text: '예전에 웹에서 리듬게임을 만들기 어려웠던 까닭은 소리였어요. 노래가 지금 몇 초인지, 소리가 언제 귀에 닿는지를 브라우저가 정확히 알려 주지 않았거든요. 지금은 소리 시계와 출력 지연을 알려 주는 기능이 크롬, 파이어폭스, 사파리에 모두 있어요. 그래서 설치하는 게임처럼 박자를 재고 고칠 수 있어요.' },
        { type: 'p', text: '웹이 모든 면에서 나은 것은 아니에요. 곡 수와 연출은 설치하는 게임이 앞서요. 대신 링크 하나로 열리고, 처음 앉은 컴퓨터나 친구 휴대폰에서도 바로 한 곡 칠 수 있어요. 처음 해 보거나 오랜만에 돌아온 분이라면 웹에서 감을 찾고, 더 깊이 하고 싶을 때 설치하는 게임으로 넘어가면 돼요.' },
        { type: 'callout', tone: 'note', title: '알려 드려요', text: '이 글에 나오는 다른 게임의 이름은 각 회사의 것이고, PUZZLTHINK와는 관계가 없어요. 서비스와 값은 바뀔 수 있어요.' },
      ] },
    ],
    faq: [
      { q: '설치 없이 할 수 있는 무료 리듬게임이 있나요?', a: '네. 퍼즐스테이지, Bemuse, Sparebeat, Friday Night Funkin\'의 웹 버전이 브라우저에서 무료로 열려요. 한국어로 되어 있고 휴대폰에서도 되는 것은 퍼즐스테이지예요.' },
      { q: '오투잼 온라인은 지금도 할 수 있나요?', a: '예전 온라인판은 끝났고, 2023년 Steam에 나온 오투잼 온라인도 그해 11월에 종료됐어요. 지금은 2026년 2월에 나온 O2Jam : The Beginning이 Steam에 있어요.' },
      { q: '팝스테이지는 다시 할 수 있나요?', a: '엠게임의 공식 서비스는 2012년 8월에 끝났어요. 다시 연다는 공식 소식은 찾지 못했어요.' },
      { q: '리듬스타는 웹이나 PC로 할 수 있나요?', a: '리듬스타: 뮤직 어드벤처는 아이폰과 안드로이드용 앱이에요. 웹에서 하는 공식 버전은 찾지 못했어요.' },
      { q: '키보드로 하는 4키 웹 리듬게임은 무엇이 있나요?', a: '퍼즐스테이지는 A · S · K · L, Sparebeat는 D · F · J · K를 써요. 화살표 키가 편하면 Friday Night Funkin\'이 있어요.' },
    ],
  },
  en: {
    meta: {
      title: 'Free Browser Rhythm Games (No Download): 4-Key, 7-Key and Mobile Picks',
      description: 'Free rhythm games you can play in a browser with no download, compared by keys and phone support: PUZZLSTAGE, Bemuse, Sparebeat and Friday Night Funkin\'. Plus how the genre got here, from beatmania to the lost Korean online rhythm games.',
      keywords: ['browser rhythm games', 'free browser rhythm games', 'browser rhythm games 4 keys', 'browser rhythm games mobile', 'rhythm game no download', 'online rhythm game website', 'online rhythm game 4k', 'O2Jam online', 'DJMAX Online', 'history of rhythm games'],
    },
    title: 'Free browser rhythm games, and how the genre got here',
    lead: 'From five arcade keys to one browser tab, in just under thirty years.',
    intro: [
      'Four free rhythm games that run in a browser with no download: **PUZZLSTAGE (4 keys, computer and phone), Bemuse (5 and 7 keys), Sparebeat (4 keys, computer and phone) and Friday Night Funkin\' (4 arrow keys)**. PUZZLSTAGE is ours, so weigh our opinion of it accordingly.',
      'Further down is the story behind them: the arcade machines that set the rules, and the Korean online games that brought lanes and keys to home computers years before the browser could.',
    ],
    summary: 'Four free rhythm games that run in a browser, compared, and the road from beatmania to the web.',
    cta: { text: 'Opens on a computer or a phone. No download, no account.', button: 'Play PUZZLSTAGE now' },
    sections: [
      { id: 'now', title: 'Browser rhythm games you can play now', lead: 'All free. We checked each one on 28 December 2026.', blocks: [
        { type: 'table', fit: true, head: ['Game', 'Keys', 'Phone', 'Good for'], rows: [
          ['PUZZLSTAGE', '4: ASKL', 'Yes', 'A quick start'],
          ['Bemuse', '5 or 7', 'Yes', 'More keys, BMS files'],
          ['Sparebeat', '4: DFJK', 'Yes', 'DFJK hands'],
          ['Friday Night Funkin\'', '4 arrows', 'No', 'Rap battles'],
        ] },
        { type: 'list', items: [
          '**PUZZLSTAGE** has Easy, Normal and Hard for every song, and a ranking if you sign in. The songs are AI-made. The [guide](/puzzle-stage/guide) covers the four note types.',
          '**Bemuse** is open source. On phones it supports iOS Safari and Android Chrome. Drop a folder of BMS files on the window and you can play those too.',
          '**Sparebeat** is a Japanese site. On a computer the arrow keys change the note speed, and the start screen has a timing setting.',
          '**Friday Night Funkin\'** began as a game jam entry in 2020. The web version is on Newgrounds and itch.io.',
        ] },
        { type: 'callout', tone: 'tip', title: 'Check one thing first', text: 'Every device plays sound a little late, and the delay changes with your headphones. Look for a timing or offset setting before you decide that a game feels bad.' },
        { type: 'p', text: '[Rhythm game offset](/board-games/rhythm-game-sync) explains how to set it.' },
      ] },
      { id: 'arcade', title: '1996 to 1999: the arcade sets the rules', blocks: [
        { type: 'figure', wide: true, node: <ControlsFigure en />, caption: 'The controller was the genre. From the top left: beatmania, Dance Dance Revolution, Pump It Up, and the 4-key layout people use today.' },
        { type: 'p', text: 'Guinness World Records lists PaRappa the Rapper as the first rhythm-action video game. It came out for the PlayStation in Japan in December 1996 and asked you to press the buttons on screen in time.' },
        { type: 'p', text: 'A year later, in December 1997, Konami put beatmania in arcades: **five keys and a turntable**, with notes falling towards a line. That picture is still what most people see when they hear "rhythm game". Dance Dance Revolution followed in 1998 with four arrow panels, and beatmania IIDX in 1999 with seven keys.' },
        { type: 'p', text: 'Korea answered in 1999 with two arcade games of its own, EZ2DJ from Amuse World and Pump It Up from Andamiro. Pump It Up added a fifth panel in the centre of the pad.' },
      ] },
      { id: 'online', title: '2002 to 2014: Korea takes it online', lead: 'Home computers and fast connections turned the keyboard into the arcade panel.', blocks: [
        { type: 'table', fit: true, head: ['Game', 'Began', 'What happened'], rows: [
          ['O2Jam', '2002, open beta (O2Media)', 'Taken over by Nowcom in January 2008. The old online version is gone; the name moved to phones'],
          ['DJMAX Online', '2004 (Pentavision, Netmarble)', 'Closed in March 2008'],
          ['R2Beat', '2005', 'Closed in Korea in January 2014. Valofe announced a return in October 2021'],
          ['Pop Stage', '29 July 2008, open beta (MGame)', 'Closed in August 2012'],
        ] },
        { type: 'p', text: '**O2Jam** let a room full of people play the same song against each other. **DJMAX Online** passed a million sign-ups in little more than a month, according to a Korean newspaper report at the time. Its online version ended in 2008, but the series had already moved to the PSP with DJMAX Portable in 2006.' },
        { type: 'p', text: '**R2Beat** turned the idea around. You skate down a track and jump obstacles on the beat, so you travel to the notes instead of waiting for them.' },
        { type: 'p', text: '**Pop Stage** was built on original songs and even held an open audition for new singers. After it closed, the rights to about 100 of its songs went to the company running O2Jam U on phones. The game is gone, but its music ended up in another rhythm game.' },
      ] },
      { id: 'today', title: 'Where those names are today', lead: 'These are downloads, not browser games. Check the current state on Steam before you buy.', blocks: [
        { type: 'table', fit: true, head: ['Looking for', 'What exists now', 'Released'], rows: [
          ['O2Jam', 'O2Jam : The Beginning (Steam, paid, launched in early access)', 'February 2026'],
          ['DJMAX', 'DJMAX RESPECT V (Steam, paid)', 'March 2020'],
          ['EZ2DJ, EZ2ON', 'EZ2ON REBOOT : R (Steam, paid)', 'Full release April 2022'],
          ['A free 4K or 7K game', 'osu!mania, inside osu! (free download)', 'osu! first came out in 2007'],
        ] },
        { type: 'p', text: 'Watch out for similar names. O2Jam Online, which Valofe put on Steam in January 2023, shut down on 24 November that year. O2Jam : The Beginning is a separate game from a different company.' },
      ] },
      { id: 'web', title: 'Why the browser works now', blocks: [
        { type: 'p', text: 'Sound used to be the obstacle. A rhythm game has to know exactly where the song is and when it reaches your ear, and browsers did not say. Chrome, Firefox and Safari now provide an audio clock and an estimate of the output delay, so a web page can measure and correct timing the way an installed game does.' },
        { type: 'p', text: 'Installed games still win on the number of songs and on spectacle. A browser game wins on the first minute: send a link, open it on whatever is in front of you, play one song. It is a good place to find out whether you like the genre, or to get your hands back after ten years away.' },
        { type: 'callout', tone: 'note', title: 'A note on names', text: 'The other games named here belong to their own companies and have no connection with PUZZLTHINK. Services and prices can change.' },
      ] },
    ],
    faq: [
      { q: 'What rhythm games can I play in a browser without downloading?', a: 'PUZZLSTAGE, Bemuse, Sparebeat and the web version of Friday Night Funkin\' all run in a browser for free.' },
      { q: 'Are there browser rhythm games for mobile?', a: 'Yes. PUZZLSTAGE and Sparebeat work with touch, and Bemuse supports iOS Safari and Android Chrome.' },
      { q: 'Which browser rhythm games use 4 keys?', a: 'PUZZLSTAGE uses A, S, K and L, and Sparebeat uses D, F, J and K. Friday Night Funkin\' uses the four arrow keys.' },
      { q: 'Can I still play O2Jam online?', a: 'Not the original. The 2023 Steam version, O2Jam Online, closed that November. O2Jam : The Beginning, a separate game, has been on Steam since February 2026.' },
      { q: 'What was the first rhythm game?', a: 'Guinness World Records gives the title of first rhythm-action video game to PaRappa the Rapper, from 1996. beatmania, in 1997, set the pattern of notes falling down lanes.' },
    ],
  },
};

export default article;
