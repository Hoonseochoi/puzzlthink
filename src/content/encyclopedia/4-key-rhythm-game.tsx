// 4키 리듬게임 잘하는 법: 손 배치, 패턴, 연습. 패턴의 뜻은 osu! wiki 의 osu!mania 쪽과 맞췄고, 1초에 치는 횟수는 BPM 에서 바로 셈했어요.
import { HandsFigure, PatternFigure } from '@/components/encyclopedia/RhythmFigures';
import type { WikiArticle } from './types';

const article: WikiArticle = {
  slug: '4-key-rhythm-game',
  category: 'rhythm',
  updated: '2026-12-29',
  games: [{ game: 'puzzleStage', ko: 'PC는 A · S · K · L, 휴대폰은 손가락으로 치는 4키 웹 리듬게임이에요. 쉬움부터 어려움까지 있어서 여기 나온 순서대로 연습하기 좋아요.', en: 'A 4-key browser rhythm game: A, S, K, L on a computer, fingers on a phone. Three difficulties per song make it easy to follow the plan above.' }],
  related: ['rhythm-game-sync', 'rhythm-game-terms', 'browser-rhythm-games'],
  sources: [
    { title: 'osu!mania patterns: Stream', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu!mania/Stream' },
    { title: 'osu!mania patterns: Trill', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu!mania/Trill' },
    { title: 'osu!mania patterns: Jack', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu!mania/Jack' },
    { title: 'osu!mania patterns: Chord', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu!mania/Chord' },
    { title: 'osu!mania (default keys)', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Game_mode/osu!mania' },
    { title: 'Key rollover', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Key_rollover' },
    { title: 'What is keyboard ghosting?', site: 'HP Tech Takes', url: 'https://www.hp.com/us-en/shop/tech-takes/what-is-keyboard-ghosting' },
    { title: 'Want to learn a new skill? Take some short breaks (2019)', site: 'NIH / NINDS', url: 'https://www.ninds.nih.gov/News-Events/News-and-Press-Releases/Press-Releases/Want-learn-new-skill-Take-some-short-breaks' },
    { title: 'Study shows how taking short breaks may help our brains learn new skills (2021)', site: 'NIH', url: 'https://nih.gov/news-events/news-releases/study-shows-how-taking-short-breaks-may-help-our-brains-learn-new-skills' },
  ],
  ko: {
    meta: {
      title: '4키 리듬게임 잘하는 법: 연타 · 트릴 · 계단 연습과 손 배치 | PUZZLTHINK',
      description: '4키 리듬게임 잘하는 법을 손 배치부터 정리했어요. DFJK와 ASKL 고르기, 연타 · 트릴 · 계단 · 동시치기 패턴별 연습법, BPM별로 1초에 몇 번 치는지, 휴대폰에서 엄지와 검지 가운데 무엇이 나은지까지.',
      keywords: ['4키 리듬게임', '4키 리듬게임 잘하는법', '리듬게임 잘하는법', '리듬게임 연타 잘하는법', '리듬게임 연습법', '리듬게임 트릴', '리듬게임 계단', '모바일 리듬게임 손가락', '리듬게임 손배치'],
    },
    title: '4키 리듬게임 잘하는 법: 손 배치와 연타 · 트릴 · 계단 연습',
    lead: '빠른 손을 만들기 전에, 한 손이 두 줄만 맡게 하세요.',
    intro: [
      '4키 리듬게임을 잘하려면 **왼손이 왼쪽 두 줄, 오른손이 오른쪽 두 줄을 맡는 손 배치**를 먼저 굳히고, 거의 안 틀리는 난이도에서 정확하게 치는 연습부터 하세요. 그다음 계단, 트릴, 동시치기, 연타 순서로 패턴을 하나씩 늘려요.',
      '연타가 유난히 안 되는 것은 재능 탓이 아니에요. 같은 빠르기의 곡이라도 연타는 계단보다 손가락 하나가 네 배 자주 움직여야 해요. 아래에서 숫자로 보여 드릴게요.',
    ],
    summary: 'DFJK와 ASKL 고르기, 연타 · 트릴 · 계단 · 동시치기 연습, 휴대폰 엄지와 검지.',
    cta: { text: '읽으면서 바로 쳐 볼 수 있는 4키 웹 리듬게임이에요. 설치와 가입이 필요 없어요.', button: '4키로 한 곡 쳐 보기' },
    sections: [
      { id: 'hands', title: '4키 손 배치: DFJK와 ASKL', lead: '정답은 없어요. 어깨와 손목이 편한 쪽을 고르고, 고른 뒤에는 바꾸지 마세요.', blocks: [
        { type: 'figure', node: <HandsFigure />, caption: '빨강은 왼손, 파랑은 오른손. 손가락은 예시예요.' },
        { type: 'p', text: '**DFJK**는 검지와 중지를 써요. 힘이 좋고 빠른 두 손가락이라 처음 하는 분에게 편해요. osu!mania의 4키 기본 배치도 D · F · J · K예요. **ASKL**은 두 손이 더 벌어져서 어깨가 덜 모여요. 퍼즐스테이지가 이 배치를 써요.' },
        { type: 'list', items: [
          '손목은 책상에 꾹 누르지 말고 살짝만 얹어요. 손가락은 자판에서 떼지 말고 닿은 채로 기다려요.',
          '키를 바닥까지 세게 누르지 않아도 돼요. 세게 칠수록 돌아오는 데 오래 걸려요.',
          '시작하기 전에 메모장에서 네 키를 한꺼번에 눌러 보세요. 글자가 넷 다 안 나오면 자판이 동시 입력을 놓치는 거예요. 자판에 따라 세 키만 함께 눌러도 하나가 빠질 수 있어요. 키 배치를 바꾸거나 다른 자판을 쓰면 해결돼요.',
        ] },
      ] },
      { id: 'patterns', title: '4키 패턴 다섯 가지와 연습법', lead: '어려운 곡도 뜯어보면 이 다섯 가지를 섞은 거예요.', blocks: [
        { type: 'steps', items: [
          { title: '계단: 옆 줄로 차례차례', body: '1-2-3-4처럼 옆으로 흘러가요. 네 손가락을 책상에 도르르 굴리는 느낌이에요. **한 덩어리로 외워서** 첫 노트의 박자만 맞추면 나머지는 따라와요. 뒤로 갈수록 빨라지는 버릇을 조심하세요.', figure: <PatternFigure kind="stairs" /> },
          { title: '트릴: 두 줄을 번갈아', body: '두 줄이 세 번 이상 번갈아 나와요. 양손 트릴은 걷는 것처럼 왼손 오른손을 바꿔 치면 돼요. 한 손 트릴은 손가락 대신 **손목을 살짝 돌려서** 시소처럼 치면 덜 지쳐요.', figure: <PatternFigure kind="trill" /> },
          { title: '동시치기: 두 줄을 한꺼번에', body: '두 노트의 소리가 하나로 들려야 해요. 먼저 두 키를 「탁」 한 소리로 치는 것부터 해 보세요. 양손으로 나뉜 것이 쉽고, 한 손에 몰린 것이 어려워요.', figure: <PatternFigure kind="chord" /> },
          { title: '연타: 같은 줄을 계속', body: '같은 줄이 세 번 이상 이어지는 패턴이에요. 손가락 힘으로 버티면 금방 굳어요. **손목을 가볍게 떨어** 치고, 짧은 연타(두 번)부터 늘려 가세요.', figure: <PatternFigure kind="jack" /> },
          { title: '섞인 계단: 흐르다가 동시치기', body: '한 개씩 흐르는 사이에 큰 박마다 두 개가 겹쳐요. 두 개가 나오는 자리는 대개 드럼의 큰 박이에요. 손보다 **노래의 박을 세면** 어디서 겹칠지 미리 알 수 있어요.', figure: <PatternFigure kind="jumpstream" /> },
        ] },
      ] },
      { id: 'speed', title: '연타는 왜 이렇게 어려울까요?', lead: '1초에 나오는 노트가 같아도, 손가락 하나가 맡는 몫이 달라요.', blocks: [
        { type: 'p', text: '한 박을 넷으로 쪼갠 16비트를 쉬지 않고 친다고 해 볼게요. BPM을 60으로 나누고 4를 곱하면 1초에 나오는 노트 수예요. 그것을 패턴이 쓰는 손가락 수로 나눴어요.' },
        { type: 'table', fit: true, head: ['BPM', '1초 노트', '계단 (손가락 4)', '트릴 (손가락 2)', '연타 (손가락 1)'], rows: [
          ['100', '6.7개', '1.7번', '3.3번', '6.7번'], ['120', '8개', '2번', '4번', '8번'], ['140', '9.3개', '2.3번', '4.7번', '9.3번'], ['160', '10.7개', '2.7번', '5.3번', '10.7번'], ['180', '12개', '3번', '6번', '12번'],
        ], caption: '손가락 하나가 1초에 눌러야 하는 횟수. 계단은 1-2-3-4가 되풀이될 때예요.' },
        { type: 'p', text: '그래서 BPM만 보고 곡을 고르면 틀리기 쉬워요. BPM 180의 계단이 BPM 100의 연타보다 손가락에는 쉬워요. 연타를 연습할 때는 16비트 대신 **한 박에 두 번(8비트)** 나오는 곡부터 시작하세요. 손가락이 할 일이 절반으로 줄어요.' },
      ] },
      { id: 'practice', title: '리듬게임 연습법: 하루 20분 순서', blocks: [
        { type: 'list', ordered: true, items: [
          '**싱크부터 확인해요 (1분).** 어제와 이어폰이 다르면 다시 맞춰요. 방법은 [리듬게임 싱크 맞추는 법](/board-games/rhythm-game-sync)에 있어요.',
          '**쉬운 곡으로 손을 풀어요 (4분).** 목표는 점수가 아니라 놓치지 않는 거예요.',
          '**안 되는 패턴 하나만 골라요 (10분).** 그 패턴이 나오는 곡을 한 단계 쉬운 난이도로 쳐요. 거의 안 틀리게 되면 난이도를 올려요. 뭉개면서 치면 뭉개는 버릇이 손에 남아요.',
          '**마지막에 도전 곡을 두 번만 쳐요 (5분).** 세 번째부터는 지쳐서 나빠지기 쉬워요.',
        ] },
        { type: 'callout', tone: 'tip', title: '곡과 곡 사이에 잠깐 쉬어요', text: '미국 국립보건원(NIH) 연구팀이 숫자 다섯 개를 빨리 누르는 연습을 시켰더니, 실력이 는 것은 누르는 동안보다 10초씩 쉬는 동안이었어요. 27명을 본 작은 실험이고 리듬게임으로 잰 것은 아니지만, 쉬지 않고 연달아 치는 것이 더 낫다고 볼 까닭은 없어요.' },
        { type: 'p', text: '손목이나 손가락이 아프거나 저리면 그날은 거기서 멈추세요.' },
      ] },
      { id: 'reading', title: '손이 아니라 눈이 문제일 때', blocks: [
        { type: 'list', items: [
          '**판정선을 보지 말고 그 위를 봐요.** 선만 보면 다음 노트가 갑자기 나타나요. 화면 가운데쯤에 눈을 두면 두세 개를 미리 읽을 수 있어요.',
          '**노트가 빽빽해 보이면 배속을 올려 보세요.** 노래는 그대로이고 노트 사이가 벌어져서 오히려 읽기 쉬워져요. 배속이 헷갈리면 [리듬게임 용어](/board-games/rhythm-game-terms)에서 BPM과 견줘 보세요.',
          '**하나씩 읽지 말고 덩어리로 읽어요.** 「1, 2, 3, 4」가 아니라 「오른쪽 계단」으로 보여야 빠른 곡을 칠 수 있어요.',
        ] },
      ] },
      { id: 'mobile', title: '모바일 리듬게임: 엄지와 검지, 무엇이 나아요?', blocks: [
        { type: 'table', fit: true, head: ['', '엄지 두 개', '검지 두 개 (바닥에 놓고)'], rows: [
          ['자세', '들고 쳐요. 어디서나 할 수 있어요', '책상이 있어야 해요'],
          ['잘하는 것', '번갈아 치기, 이음 노트', '빠른 연타, 한쪽으로 몰린 노트'],
          ['힘든 것', '한 손 쪽에 겹친 노트', '화면이 손에 가려져요'],
          ['알맞은 분', '처음 하는 분, 4키 이하', '어려운 난이도를 노리는 분'],
        ] },
        { type: 'p', text: '4키라면 엄지 두 개로도 충분히 높은 난이도까지 가요. 엄지로 칠 때는 휴대폰을 새끼손가락으로 받치고, 엄지를 화면에서 멀리 떼지 마세요. 검지로 바꾼다면 미끄러지지 않게 받침을 깔고, 손가락 끝이 아니라 **지문이 있는 쪽**으로 치면 오래 쳐도 덜 아파요.' },
        { type: 'p', text: '[4키 웹 리듬게임 퍼즐스테이지](/puzzle-stage)의 무대는 모두 엄지 두 개로 칠 수 있게 만들었고, 선 아래 칸은 어디를 눌러도 똑같이 인정돼요.' },
      ] },
    ],
    faq: [
      { q: '4키와 6키, 7키 가운데 무엇부터 시작할까요?', a: '4키부터가 쉬워요. 손가락마다 줄이 하나라서 위치를 외울 것이 적어요. 4키에서 손을 나누는 버릇이 들면 키를 늘려도 덜 헷갈려요.' },
      { q: '연타가 자꾸 중간에 끊겨요.', a: '손가락에 힘이 들어가 굳었을 때가 많아요. 두 번짜리 짧은 연타부터 하고, 손가락보다 손목을 가볍게 떨어 치세요. 한 박에 두 번 나오는 느린 곡으로 시작하면 돼요.' },
      { q: '기계식 키보드가 꼭 필요한가요?', a: '아니요. 네 키를 한꺼번에 눌렀을 때 모두 들어가면 지금 쓰는 자판으로 충분해요. 메모장에 네 글자가 다 찍히는지로 확인할 수 있어요.' },
      { q: '얼마나 연습해야 늘어요?', a: '사람마다 달라서 날짜로 말하기는 어려워요. 하루에 오래 하는 것보다 짧게 자주 하고, 안 되는 패턴 하나를 정해 두고 치는 편이 빨라요.' },
      { q: '빠름과 늦음이 반반이면 싱크 문제인가요?', a: '아니요. 한쪽으로 몰리면 싱크, 반반이면 손의 문제예요. 한 단계 쉬운 곡에서 박자를 고르게 치는 연습을 하세요.' },
    ],
  },
  en: {
    meta: {
      title: 'How to Get Better at 4-Key Rhythm Games: Hands, Patterns and Practice',
      description: 'How to get better at 4k rhythm games: pick DFJK or ASKL, learn the five 4-key patterns (stairs, trills, chords, jacks, jumpstreams), see how many presses per second each one asks for, and follow a 20-minute practice plan. Keyboard and phone.',
      keywords: ['how to get better at rhythm games', 'how to get better at 4k rhythm games', '4 key rhythm game', '4 key rhythm game patterns', '4k rhythm game', 'keyboard rhythm game tips', 'jacks trills streams', 'mobile rhythm game thumbs or fingers'],
    },
    title: 'How to get better at 4-key rhythm games',
    lead: 'Before you build speed, give each hand two lanes and keep it there.',
    intro: [
      'To get better at 4-key rhythm games, **fix your hand position first (left hand on the two left lanes, right hand on the two right lanes), then practise on a difficulty where you hardly miss**. Add one pattern at a time: stairs, trills, chords, then jacks.',
      'If jacks feel impossible, it is not a lack of talent. In a song of the same speed, a jack asks four times as much of one finger as a staircase does. The numbers are below.',
    ],
    summary: 'DFJK or ASKL, how to practise stairs, trills, chords and jacks, and thumbs against fingers on a phone.',
    cta: { text: 'A free 4-key rhythm game in your browser, to try each pattern as you read.', button: 'Play a song on 4 keys' },
    sections: [
      { id: 'hands', title: 'Hand position: DFJK or ASKL', lead: 'Neither is correct. Choose the one your shoulders and wrists like, then stop changing it.', blocks: [
        { type: 'figure', node: <HandsFigure en />, caption: 'Red for the left hand, blue for the right. The fingers are a suggestion.' },
        { type: 'p', text: '**DFJK** uses your index and middle fingers, the strongest and quickest pair, which makes it an easy start. It is also the 4K layout osu!mania uses by default. **ASKL** sets your hands further apart, so your shoulders are less hunched. PUZZLSTAGE uses this one.' },
        { type: 'list', items: [
          'Rest your wrists lightly; do not press them into the desk. Keep your fingertips on the keys while you wait.',
          'You do not need to slam a key to the bottom. The harder you hit, the longer it takes to come back.',
          'Before you start, open a text editor and press all four keys at once. If four letters do not appear, your keyboard is dropping presses. On some keyboards that can happen with just three keys. Other keys or another keyboard will fix it.',
        ] },
      ] },
      { id: 'patterns', title: 'The five 4-key patterns, and how to practise them', lead: 'Hard charts are these five, mixed.', blocks: [
        { type: 'steps', items: [
          { title: 'Stairs (rolls)', body: 'Notes run across the lanes, 1-2-3-4, like drumming your fingers on a table. **Learn it as one shape**: time the first note and the rest follow. Watch out for speeding up towards the end.', figure: <PatternFigure kind="stairs" /> },
          { title: 'Trills', body: 'Two lanes alternate, three notes or more. Across two hands it is like walking. In one hand, **rock your wrist** like a seesaw and let the fingers rest.', figure: <PatternFigure kind="trill" /> },
          { title: 'Chords', body: 'Two notes at once (a jump) should make one sound. Practise that single click first. Chords split between your hands are easier than chords in one hand.', figure: <PatternFigure kind="chord" /> },
          { title: 'Jacks', body: 'The same lane, three times or more. Finger strength alone locks up fast. **Bounce from the wrist**, and start with minijacks, which are only two notes.', figure: <PatternFigure kind="jack" /> },
          { title: 'Jumpstreams', body: 'A stream of single notes with a jump on the bigger beats. The jumps usually sit on the drum, so **count the song** and you will know where they are coming.', figure: <PatternFigure kind="jumpstream" /> },
        ] },
      ] },
      { id: 'speed', title: 'Why jacks are so much harder', lead: 'The same number of notes per second is a very different job for one finger.', blocks: [
        { type: 'p', text: 'Take steady 16th notes, four to a beat. BPM divided by 60, times 4, is the number of notes per second. Divide that by how many fingers the pattern uses.' },
        { type: 'table', fit: true, head: ['BPM', 'Notes per sec', 'Stairs (4)', 'Trill (2)', 'Jack (1)'], rows: [
          ['100', '6.7', '1.7', '3.3', '6.7'], ['120', '8', '2', '4', '8'], ['140', '9.3', '2.3', '4.7', '9.3'], ['160', '10.7', '2.7', '5.3', '10.7'], ['180', '12', '3', '6', '12'],
        ], caption: 'Presses per second for each finger; the number in brackets is how many fingers share the notes. Stairs here means 1-2-3-4 repeating.' },
        { type: 'p', text: 'So BPM is a poor guide to difficulty. Stairs at 180 BPM are kinder to a finger than jacks at 100. When you work on jacks, start with **8th notes, two to a beat**, which halves the load.' },
      ] },
      { id: 'practice', title: 'A 20-minute practice plan', blocks: [
        { type: 'list', ordered: true, items: [
          '**Check your offset (1 minute).** New earphones since yesterday? [Calibrate again](/board-games/rhythm-game-sync).',
          '**Warm up on something easy (4 minutes).** Aim for no misses, not for a score.',
          '**Pick one pattern you fail (10 minutes).** Play a song that has it, one difficulty lower. Move up once you hardly miss. Mash through it and mashing is what your hands learn.',
          '**Try your goal song twice (5 minutes).** From the third attempt on, tiredness usually wins.',
        ] },
        { type: 'callout', tone: 'tip', title: 'Pause between songs', text: 'When NIH researchers had people practise typing a five-digit sequence, the gains showed up during the 10-second rests rather than during the typing. It was a small study of 27 people and not a rhythm game, but it gives you no reason to grind without a break.' },
        { type: 'p', text: 'If your wrist or fingers hurt or go numb, stop for the day.' },
      ] },
      { id: 'reading', title: 'When your eyes are the problem', blocks: [
        { type: 'list', items: [
          '**Look above the line, not at it.** With your eyes near the middle of the screen you can read two or three notes ahead.',
          '**If the notes look crowded, raise the scroll speed.** The song does not change; the notes spread out and get easier to tell apart. [Rhythm game terms](/board-games/rhythm-game-terms) explains how that differs from BPM.',
          '**Read shapes, not notes.** Fast songs open up when you see "stairs to the right" instead of 1, 2, 3, 4.',
        ] },
      ] },
      { id: 'mobile', title: 'On a phone: thumbs or index fingers?', blocks: [
        { type: 'table', fit: true, head: ['', 'Two thumbs', 'Two index fingers, phone flat'], rows: [
          ['Position', 'Hold it and play anywhere', 'You need a table'],
          ['Good at', 'Alternating, hold notes', 'Fast jacks, notes bunched on one side'],
          ['Weak at', 'Two notes under one thumb', 'Your hands cover the screen'],
          ['Suits', 'Beginners, 4 lanes or fewer', 'Players after the hardest charts'],
        ] },
        { type: 'p', text: 'With four lanes, thumbs will take you a long way. Support the phone with your little fingers and keep your thumbs close to the glass. If you switch to index fingers, put something under the phone so that it does not slide, and tap with **the pad of the finger**, not the tip.' },
        { type: 'p', text: 'Every stage in [PUZZLSTAGE, our 4-key browser rhythm game,](/puzzle-stage) is built to be playable with two thumbs, and anywhere below the line counts as that lane.' },
      ] },
    ],
    faq: [
      { q: 'Should I start with 4K or 7K?', a: '4K. One finger per lane means there is less to memorise, and the habit of splitting the lanes between your hands carries over when you add keys.' },
      { q: 'Why do my jacks fall apart halfway?', a: 'Usually because the finger has tensed up. Practise two-note minijacks, bounce from the wrist, and use slow songs with two notes to a beat.' },
      { q: 'Do I need a mechanical keyboard?', a: 'No. If all four letters appear when you press your four keys together in a text editor, your keyboard is good enough.' },
      { q: 'How long does it take to get good?', a: 'It varies too much for an honest number. Short, frequent sessions aimed at one pattern beat long ones without a goal.' },
      { q: 'My early and late hits are even. Is my offset wrong?', a: 'No. An offset problem leans one way. An even split is about your hands: practise steady timing on an easier chart.' },
    ],
  },
};

export default article;
