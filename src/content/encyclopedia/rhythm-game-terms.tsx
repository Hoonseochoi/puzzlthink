// 리듬게임 용어와 종류. 판정 폭: osu! wiki 의 osu!mania 판정 식에 OD 8을 넣은 값과 src/lib/stage/play.ts 의 값.
import { ScreenFigure } from '@/components/encyclopedia/RhythmFigures';
import type { WikiArticle } from './types';

const article: WikiArticle = {
  slug: 'rhythm-game-terms',
  category: 'rhythm',
  updated: '2026-12-29',
  games: [{ game: 'puzzleStage', ko: '판정, 콤보, 피버, 등급이 모두 나오는 건반형 웹 리듬게임이에요. 읽은 용어를 한 곡으로 확인해 볼 수 있어요.', en: 'A lane-based browser rhythm game with judgements, combos, fever and grades, so one song shows you most of the words on this page.' }],
  related: ['4-key-rhythm-game', 'rhythm-game-sync', 'browser-rhythm-games', 'glossary'],
  sources: [
    { title: 'Judgement in osu!mania', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu!mania' },
    { title: 'osu!mania', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Game_mode/osu!mania' },
    { title: 'osu!mania patterns: Chord', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Beatmap/Pattern/osu!mania/Chord' },
    { title: 'IIDX Glossary (HI-SPEED, FULL COMBO, SOF-LAN)', site: 'RemyWiki', url: 'https://remywiki.com/IIDX_Glossary' },
    { title: 'beatmania (Soflan)', site: 'TV Tropes', url: 'https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/BeatMania' },
    { title: 'Rhythm game', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Rhythm_game' },
    { title: 'Pump It Up (video game series)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Pump_It_Up_(video_game_series)' },
  ],
  ko: {
    meta: {
      title: '리듬게임 용어 정리: 채보, 판정, 콤보, 배속 뜻과 리듬게임 종류 | PUZZLTHINK',
      description: '리듬게임 용어 정리. 채보, 노트, 롱노트, 판정선, 콤보, 풀콤보, 피버, BPM과 배속의 차이, 연타 · 트릴 · 계단 같은 패턴 용어를 그림과 함께 쉽게 설명하고, 건반형 · 발판형 · 터치형 등 리듬게임 종류를 비교했어요.',
      keywords: ['리듬게임 용어', '리듬게임 용어 정리', '리듬게임 패턴 용어', '리듬게임 종류', '채보 뜻', '풀콤보 뜻', '리듬게임 배속', '리듬게임 판정', '롱노트'],
    },
    title: '리듬게임 용어 정리와 리듬게임 종류',
    lead: '채보, 판정, 배속. 이 셋만 알면 공략 글의 절반이 읽혀요.',
    intro: [
      '리듬게임은 **노래에 맞춰 나오는 노트를 제때 치는 게임**이에요. 노트가 놓인 악보를 채보, 얼마나 제때 쳤는지 매기는 것을 판정, 놓치지 않고 이어 친 수를 콤보라고 해요. 끝까지 하나도 놓치지 않으면 풀콤보예요.',
      '처음에 가장 헷갈리는 것은 BPM과 배속이에요. BPM은 노래의 빠르기라 바꿀 수 없고, 배속은 노트가 화면을 지나는 빠르기라 내 눈에 맞게 바꾸는 거예요. 배속을 올려도 쳐야 하는 노트는 똑같아요.',
    ],
    summary: '채보, 노트, 판정, 콤보, 피버, 배속의 뜻과 패턴 용어, 조작으로 나눈 리듬게임 종류.',
    cta: { text: '화면에 어떤 말이 나오는지는 한 곡 쳐 보면 금방 익어요. 설치 없이 돼요.', button: '한 곡으로 익히기' },
    sections: [
      { id: 'screen', title: '화면에 보이는 것', blocks: [
        { type: 'figure', wide: true, node: <ScreenFigure />, caption: '건반형 리듬게임 화면의 이름표' },
        { type: 'glossary', items: [
          { term: '노트', def: '쳐야 하는 표시 하나. 막대, 동그라미, 화살표처럼 게임마다 모양이 달라요.' },
          { term: '채보', def: '한 곡의 노트를 모두 늘어놓은 악보. 같은 노래라도 난이도마다 채보가 따로 있어요. 채보를 만드는 일도 「채보한다」고 해요.' },
          { term: '레인', def: '노트가 내려오는 줄. 4키 게임이면 레인이 네 개예요.' },
          { term: '판정선', def: '노트가 여기에 닿는 순간이 칠 때예요.' },
          { term: '롱노트', def: '누른 채로 버텨야 하는 긴 노트. 홀드라고도 해요. 끝에서 떼는 때까지 판정하는 게임도 있어요.' },
          { term: '플릭 · 슬라이드', def: '휴대폰 게임에서 많이 나와요. 플릭은 튕기듯 미는 노트, 슬라이드는 길을 따라 손가락을 옮기는 노트예요.' },
          { term: '키음', def: '노트를 칠 때 나는 소리. 키음이 있는 게임은 내가 쳐야 그 악기 소리가 나서, 놓치면 노래에 구멍이 나요.' },
        ] },
      ] },
      { id: 'judge', title: '판정과 점수', lead: '판정 이름은 게임마다 달라도 뜻은 「얼마나 어긋났나」 하나예요.', blocks: [
        { type: 'glossary', items: [
          { term: '판정', def: '노트와 내가 친 때의 차이를 등급으로 나눈 것. PERFECT, GREAT, GOOD, MISS 같은 이름을 써요.' },
          { term: '판정 폭', def: '그 판정으로 봐 주는 시간. 「판정이 짜다」는 이 폭이 좁다는 뜻이에요.' },
          { term: '빠름 · 늦음', def: '노트보다 먼저 쳤는지 나중에 쳤는지. FAST/SLOW, EARLY/LATE로도 적어요.' },
          { term: '콤보', def: '놓치지 않고 이어 친 노트 수. 어떤 판정부터 콤보가 끊기는지는 게임마다 달라요.' },
          { term: '풀콤보', def: '처음부터 끝까지 콤보가 한 번도 안 끊긴 것. 줄여서 「풀콤」, 영어로는 FC라고 해요.' },
          { term: '올퍼펙트', def: '모든 노트를 가장 좋은 판정으로 친 것. 풀콤보보다 어려워요. 퍼펙트 플레이, AP라고도 해요.' },
          { term: '피버', def: '잘 이어 치면 켜지는 보너스 시간. 그동안 점수가 더 붙어요. 켜지는 조건은 게임마다 달라요.' },
          { term: '게이지', def: '놓치면 줄어드는 체력. 다 떨어지면 곡이 끝나는 게임도 있고, 끝까지 치게 해 주는 게임도 있어요.' },
          { term: '정확도', def: '판정을 백분율로 바꾼 값. 콤보와 달리 한 번 놓쳐도 조금만 깎여요.' },
        ] },
        { type: 'table', fit: true, head: ['게임', '가장 좋은 판정', '다음', '그다음'], rows: [
          ['osu!mania (OD 8)', '±16ms', '±40ms', '±73ms'],
          ['퍼즐스테이지', '±40ms', '±80ms', '±130ms'],
        ], caption: '판정 폭의 예. osu!mania는 OD라는 값이 클수록 폭이 좁아져요. 여기서는 위키의 식에 OD 8을 넣었어요.' },
        { type: 'p', text: '1초는 1,000ms예요. 판정 이름이 같은 PERFECT라도 게임에 따라 두 배 넘게 다르니, 다른 게임의 정확도와 바로 견주면 안 돼요.' },
      ] },
      { id: 'speed', title: 'BPM과 배속은 뭐가 달라요?', blocks: [
        { type: 'table', fit: true, head: ['', 'BPM', '배속'], rows: [
          ['뜻', '노래가 1분에 몇 박인지', '노트가 화면을 지나는 빠르기'],
          ['누가 정하나요', '노래마다 정해져 있어요', '치는 사람이 골라요'],
          ['바꾸면', '노래가 달라져요', '노트 사이가 벌어지거나 좁아져요. 쳐야 할 때는 그대로예요'],
        ] },
        { type: 'p', text: '배속이 낮으면 한 화면에 노트가 많이 들어와서 빽빽해 보여요. 높이면 사이가 벌어져 읽기는 쉬운데 볼 시간이 짧아져요. 처음에는 노트가 겹쳐 보이지 않는 가장 낮은 값에서 시작해 조금씩 올려 보세요.' },
        { type: 'callout', tone: 'note', title: '「소프랑」은 어디서 온 말일까요?', text: '곡 중간에 빠르기가 바뀌는 것을 리듬게임을 하는 사람들은 소프랑이라고 불러요. beatmania IIDX에 실린 노래 「SOFT LANDING ON THE BODY」의 앞 글자를 딴 말이에요. 우리말로는 변속이라고 하면 돼요.' },
      ] },
      { id: 'patterns', title: '패턴 용어', lead: '노트가 놓인 모양에 붙인 이름이에요. 치는 법은 4키 글에 따로 정리했어요.', blocks: [
        { type: 'table', fit: true, head: ['우리말', '영어', '모양'], rows: [
          ['계단', 'stairs, roll', '옆 레인으로 차례차례'],
          ['트릴', 'trill', '두 레인이 번갈아 세 번 이상'],
          ['연타', 'jack', '같은 레인이 세 번 이상 이어짐'],
          ['동시치기, 겹노트', 'chord', '두 개 이상을 한꺼번에. 4키에서는 둘이면 jump, 셋이면 hand'],
          ['폭타', 'stream, burst', '쉬지 않고 쏟아지는 노트'],
          ['다지', '(여러 손가락)', '손가락을 여러 개 써야 하는 터치 게임의 배치'],
        ] },
        { type: 'p', text: '연습하는 순서와 손가락에 걸리는 부담은 [4키 리듬게임 잘하는 법](/board-games/4-key-rhythm-game)에서 그림으로 볼 수 있어요.' },
      ] },
      { id: 'types', title: '리듬게임 종류: 무엇으로 치나요?', lead: '장르 이름은 여러 가지지만, 손에 쥐는 것으로 나누면 쉬워요.', blocks: [
        { type: 'table', fit: true, head: ['종류', '치는 법', '예'], rows: [
          ['건반형', '레인마다 키 하나. 4 · 5 · 6 · 7 · 8키', 'beatmania, 오투잼, DJMAX, osu!mania, 퍼즐스테이지'],
          ['발판형', '화살표 발판을 발로 밟기', 'Dance Dance Revolution(발판 4개), 펌프 잇 업(5개)'],
          ['악기형', '악기 모양 컨트롤러', 'Guitar Hero(버튼 5개)'],
          ['터치형', '화면 위의 노트를 손가락으로', 'Cytus'],
          ['한 버튼형', '버튼 하나로 박자만 맞추기', 'A Dance of Fire and Ice, Rhythm Doctor'],
          ['섞은 것', '달리기, 전투, 이야기와 리듬', '알투비트(달리기), 리듬스타(RPG)'],
        ] },
        { type: 'p', text: '처음이라면 한 버튼형이나 4키 건반형이 쉬워요. 박자를 못 맞추는 편이면 한 버튼형, 손을 바쁘게 쓰고 싶으면 건반형을 골라 보세요. 웹에서 바로 되는 것은 [웹 리듬게임과 옛날 온라인 리듬게임](/board-games/browser-rhythm-games)에 모았어요.' },
      ] },
    ],
    faq: [
      { q: '채보가 무슨 뜻이에요?', a: '한 곡의 노트를 언제 어느 줄에 놓을지 정한 악보예요. 같은 노래라도 난이도마다 채보가 달라요.' },
      { q: '배속을 올리면 게임이 어려워지나요?', a: '노래와 노트는 그대로라서 쳐야 할 것은 늘지 않아요. 노트 사이가 벌어져 오히려 읽기 쉬워지는 사람이 많아요. 너무 올리면 볼 시간이 짧아져요.' },
      { q: '풀콤보와 올퍼펙트는 어떻게 달라요?', a: '풀콤보는 하나도 놓치지 않은 것이고, 올퍼펙트는 모두 가장 좋은 판정으로 친 거예요. 올퍼펙트면 저절로 풀콤보예요.' },
      { q: '리듬게임의 4키, 7키는 무엇을 세는 거예요?', a: '노트가 내려오는 줄, 곧 써야 하는 키의 수예요. 키가 많을수록 손가락과 눈이 바빠져요.' },
      { q: '피버는 언제 켜지나요?', a: '게임마다 달라요. 퍼즐스테이지에서는 콤보가 100, 200, 300처럼 100 단위에 닿을 때 켜지고, 여덟 마디 동안 점수가 두 배예요.' },
    ],
  },
  en: {
    meta: {
      title: 'Rhythm Game Terms Explained: Charts, Judgement, Scroll Speed and Types',
      description: 'A plain-English glossary of rhythm game terms: chart, hold note, judgement, full combo, fever, BPM against scroll speed, jacks, trills and streams, with a labelled screen. Plus the main types of rhythm games by what you play them with.',
      keywords: ['rhythm game terms', 'rhythm game glossary', 'rhythm game terminology', 'types of rhythm games', 'what is a chart in rhythm games', 'full combo meaning', 'scroll speed rhythm game', 'VSRG meaning', 'soflan'],
    },
    title: 'Rhythm game terms explained, and the types of rhythm games',
    lead: 'Chart, judgement, scroll speed: three words that unlock most guides.',
    intro: [
      'A rhythm game asks you to **hit notes in time with a song**. The layout of those notes is the chart, how close you were is the judgement, and the number you hit in a row is the combo. Miss nothing from start to finish and you have a full combo.',
      'The pair people mix up most is BPM and scroll speed. BPM is how fast the song is, and you cannot change it. Scroll speed is how fast the notes cross your screen, and you set it to suit your eyes. Raising it does not add a single note.',
    ],
    summary: 'Chart, judgement, combo, fever and scroll speed, the names of patterns, and the types of rhythm games.',
    cta: { text: 'One song will show you most of these words in action. Nothing to install.', button: 'Learn them in one song' },
    sections: [
      { id: 'screen', title: 'What is on the screen', blocks: [
        { type: 'figure', wide: true, node: <ScreenFigure en />, caption: 'The parts of a lane-based rhythm game' },
        { type: 'glossary', items: [
          { term: 'Note', def: 'One thing to hit. It can be a bar, a circle or an arrow, depending on the game.' },
          { term: 'Chart', def: 'All the notes of one song at one difficulty. Also called a map or beatmap. People who make them are charters or mappers.' },
          { term: 'Lane', def: 'A column the notes travel down. A 4K game has four.' },
          { term: 'Judgement line', def: 'Hit the note as it reaches this line. Also called the receptor or hit line.' },
          { term: 'Hold note', def: 'A long note you keep pressed. Also LN, for long note. Some games judge the release too.' },
          { term: 'Flick, slide', def: 'Common on phones. A flick is a quick swipe; a slide asks your finger to follow a path.' },
          { term: 'Keysound', def: 'The sound a note makes when you hit it. In a keysounded game you play part of the song, so a miss leaves a hole in the music.' },
          { term: 'VSRG', def: 'Vertical scrolling rhythm game: notes fall (or rise) in lanes towards a line.' },
        ] },
      ] },
      { id: 'judge', title: 'Judgement and score', lead: 'The names change from game to game. They all say how far off you were.', blocks: [
        { type: 'glossary', items: [
          { term: 'Judgement', def: 'The grade for one hit, such as PERFECT, GREAT, GOOD or MISS.' },
          { term: 'Timing window', def: 'How far from the note still earns that grade. "Strict timing" means a narrow window.' },
          { term: 'Early, late', def: 'Which side of the note you landed on. Also FAST and SLOW.' },
          { term: 'Combo', def: 'Notes hit in a row. Which judgement breaks it depends on the game.' },
          { term: 'Full combo (FC)', def: 'A whole song without breaking your combo.' },
          { term: 'All perfect (AP)', def: 'Every note at the best judgement. Harder than a full combo.' },
          { term: 'Fever', def: 'A bonus stretch you earn by playing well, when hits are worth more. The trigger differs by game.' },
          { term: 'Gauge', def: 'Health that drops when you miss. In some games an empty gauge ends the song; others let you finish.' },
          { term: 'Accuracy', def: 'Your judgements as a percentage. Unlike a combo, it only dips a little for one miss.' },
        ] },
        { type: 'table', fit: true, head: ['Game', 'Best', 'Second', 'Third'], rows: [
          ['osu!mania (OD 8)', '±16 ms', '±40 ms', '±73 ms'],
          ['PUZZLSTAGE', '±40 ms', '±80 ms', '±130 ms'],
        ], caption: 'Two examples of timing windows. In osu!mania the window shrinks as OD goes up; these come from the wiki\'s formula at OD 8.' },
        { type: 'p', text: 'There are 1,000 ms in a second. A PERFECT in one game can be more than twice as wide as in another, so do not compare accuracy across games.' },
      ] },
      { id: 'speed', title: 'BPM and scroll speed', blocks: [
        { type: 'table', fit: true, head: ['', 'BPM', 'Scroll speed'], rows: [
          ['What it is', 'Beats per minute of the song', 'How fast notes cross the screen'],
          ['Who sets it', 'The song', 'You'],
          ['Changing it', 'Would change the music', 'Spreads the notes out or packs them in. When to hit stays the same'],
        ] },
        { type: 'p', text: 'At a low scroll speed a lot of notes share the screen and look like a wall. A higher speed separates them but gives you less time to look. Start at the lowest value where notes do not seem to overlap, then raise it little by little. Many games call this setting Hi-Speed.' },
        { type: 'callout', tone: 'note', title: 'Where "soflan" comes from', text: 'Players call a tempo change in the middle of a song soflan. The word is short for "SOFT LANDING ON THE BODY", a song in beatmania IIDX.' },
      ] },
      { id: 'patterns', title: 'Pattern names', lead: 'Names for the shapes notes make.', blocks: [
        { type: 'table', fit: true, head: ['Name', 'Shape'], rows: [
          ['Stairs, roll', 'Runs across the lanes in order'],
          ['Trill', 'Two lanes alternating, three notes or more'],
          ['Jack', 'The same lane three times or more. Two is a minijack'],
          ['Chord', 'Notes hit together. In 4K, two is a jump, three a hand, four a quad'],
          ['Stream', 'Evenly spaced notes without a gap'],
          ['Jumpstream', 'A stream with jumps in it'],
        ] },
        { type: 'p', text: '[How to get better at 4-key rhythm games](/board-games/4-key-rhythm-game) draws each one and shows how hard it is on a finger.' },
      ] },
      { id: 'types', title: 'Types of rhythm games', lead: 'The easiest way to sort them is by what you play them with.', blocks: [
        { type: 'table', fit: true, head: ['Type', 'How you play', 'Examples'], rows: [
          ['Keys', 'One key per lane, usually 4 to 8', 'beatmania, O2Jam, DJMAX, osu!mania, PUZZLSTAGE'],
          ['Dance pad', 'Step on arrow panels', 'Dance Dance Revolution (4 panels), Pump It Up (5)'],
          ['Instrument', 'A controller shaped like an instrument', 'Guitar Hero (5 fret buttons)'],
          ['Touch', 'Tap notes anywhere on the screen', 'Cytus'],
          ['One button', 'Keep time with a single button', 'A Dance of Fire and Ice, Rhythm Doctor'],
          ['Hybrids', 'Rhythm mixed with something else', 'R2Beat (racing), Rhythm Star (RPG)'],
        ] },
        { type: 'p', text: 'New to the genre? One-button games teach you to hear the beat, and 4K games keep your hands busy without too much to memorise. [Browser rhythm games](/board-games/browser-rhythm-games) lists some you can open right now.' },
      ] },
    ],
    faq: [
      { q: 'What is a chart in a rhythm game?', a: 'The full layout of notes for one song at one difficulty. The same song has a different chart for each difficulty.' },
      { q: 'Does a higher scroll speed make a song harder?', a: 'It does not add notes or change when to hit them. Many players read better at a higher speed because the notes are further apart, up to the point where there is no time to react.' },
      { q: 'What is the difference between a full combo and an all perfect?', a: 'A full combo means you missed nothing. An all perfect means every hit also got the best judgement.' },
      { q: 'What do 4K and 7K mean?', a: 'The number of lanes, and so the number of keys you use.' },
      { q: 'What does VSRG stand for?', a: 'Vertical scrolling rhythm game. It covers games where notes move along lanes towards a judgement line.' },
    ],
  },
};

export default article;
