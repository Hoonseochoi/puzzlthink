// 리듬게임 싱크: 오프셋, 블루투스가 늦는 까닭, 맞추는 순서. 숫자는 아래 sources 의 측정값만 써요. 퍼즐스테이지 이야기는
// src/lib/stage/play.ts (판정 폭), src/components/puzzleStage/stageAudio.ts (outLag, touch)와 맞춰 봤어요.
import { OffsetFigure } from '@/components/encyclopedia/RhythmFigures';
import type { WikiArticle } from './types';

const article: WikiArticle = {
  slug: 'rhythm-game-sync',
  category: 'rhythm',
  updated: '2026-12-29',
  games: [{ game: 'puzzleStage', ko: '15초 튜토리얼이 내 기기의 박자를 재서 맞춰 주고, 한 판이 끝나면 몇 ms 치우쳤는지 알려 주는 웹 리듬게임이에요.', en: 'A browser rhythm game whose 15-second tutorial measures your timing, and whose result screen tells you how many milliseconds you were off.' }],
  related: ['4-key-rhythm-game', 'rhythm-game-terms', 'browser-rhythm-games'],
  sources: [
    { title: "Android's Bluetooth latency needs a serious overhaul", site: 'SoundGuys', url: 'https://soundguys.com/android-bluetooth-latency-22732' },
    { title: 'AirPods Pro offer major improvement in Bluetooth latency, new testing shows (2019)', site: '9to5Mac', url: 'https://9to5mac.com/2019/12/22/airpods-latency-test/' },
    { title: 'AirPods Pro 2 latency tests show big improvement (2022)', site: '9to5Mac', url: 'https://9to5mac.com/2022/11/15/airpods-pro-2-latency-test/' },
    { title: 'Wired vs wireless headphones', site: 'RTINGS', url: 'https://www.rtings.com/headphones/learn/wired-vs-wireless' },
    { title: 'Offset', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Offset' },
    { title: 'Local offset', site: 'osu! wiki', url: 'https://osu.ppy.sh/wiki/en/Offset/Local_offset' },
    { title: 'Synchronize audio and video playback (outputLatency)', site: 'web.dev', url: 'https://web.dev/articles/audio-output-latency' },
    { title: 'Sync the gameplay with audio and music', site: 'Godot Engine docs', url: 'https://docs.godotengine.org/en/stable/tutorials/audio/sync_with_audio.html' },
    { title: 'Use Game Mode', site: 'Apple Support', url: 'https://support.apple.com/en-us/105118' },
    { title: 'Sound lags from Samsung earbuds when playing games or videos', site: 'Samsung Support', url: 'https://www.samsung.com/us/support/troubleshoot/TSG10007393/' },
    { title: 'Sensorimotor synchronization: a review of recent research (2006–2012)', site: 'Psychonomic Bulletin & Review', url: 'https://link.springer.com/article/10.3758/s13423-012-0371-2' },
  ],
  ko: {
    meta: {
      title: '리듬게임 싱크 맞추는 법: 오프셋 뜻과 블루투스 이어폰 지연 해결 | PUZZLTHINK',
      description: '리듬게임 싱크 맞추기는 소리가 늦게 들리는 만큼 판정을 옮기는 일이에요. 오프셋의 뜻과 + − 방향, 블루투스 이어폰이 늦는 까닭과 실제 측정값, 스피커 · 유선 · 블루투스 순서로 맞추는 법을 정리했어요.',
      keywords: ['리듬게임 싱크 맞추기', '리듬게임 싱크조절', '리듬게임 오프셋', '리듬게임 블루투스 이어폰', '리듬게임 헤드셋', '리듬게임 판정 조절', '블루투스 이어폰 지연'],
    },
    title: '리듬게임 싱크 맞추는 법: 오프셋과 블루투스 지연',
    lead: '제때 쳤는데 자꾸 늦음이 나온다면, 손보다 소리를 먼저 의심하세요.',
    intro: [
      '리듬게임 싱크를 맞추는 것은 **소리가 귀에 늦게 닿는 만큼 게임의 판정도 옮겨 주는 일**이에요. 이때 옮기는 값을 오프셋이라고 하고, 보통 ms(1,000분의 1초)로 적어요. 게임의 자동 맞추기를 먼저 하고, 한 곡을 친 뒤 빠름과 늦음 가운데 많은 쪽으로 5~10ms씩 고치면 대부분 맞아요.',
      '블루투스 이어폰은 유선보다 눈에 띄게 늦어요. 그래서 스피커에서 맞춘 값을 이어폰에 그대로 쓰면 어긋나요. **소리가 나오는 기기를 바꿀 때마다 다시 맞추는 것**이 가장 중요한 습관이에요.',
    ],
    summary: '오프셋의 뜻과 방향, 블루투스가 늦는 까닭과 측정값, 기기별로 맞추는 순서.',
    cta: { text: '설치 없이 15초 튜토리얼로 내 기기의 박자를 재 볼 수 있어요.', button: '퍼즐스테이지에서 재 보기' },
    sections: [
      { id: 'offset', title: '오프셋이 뭐예요?', lead: '게임이 소리를 보낸 때와 내가 듣는 때의 차이를 메우는 값이에요.', blocks: [
        { type: 'figure', wide: true, node: <OffsetFigure />, caption: '네모는 제때로 봐 주는 자리예요. 소리가 늦게 들리면 손도 늦어지니, 그 자리를 같은 만큼 뒤로 옮겨요.' },
        { type: 'p', text: '게임은 노래를 조각조각 내보내요. 그 조각이 기기와 이어폰을 지나 귀에 닿기까지 시간이 걸려요. 사람은 들리는 소리에 맞춰 치니까, 소리가 150ms 늦으면 손도 150ms 늦어요. 게임 쪽에서 이 차이를 빼 주지 않으면 잘 친 노트가 모두 「늦음」이 돼요.' },
        { type: 'p', text: '어긋나는 곳은 세 군데예요. 어느 쪽인지 알아야 맞는 설정을 만질 수 있어요.' },
        { type: 'table', fit: true, head: ['무엇이 늦나요', '이렇게 느껴져요', '만질 설정'], rows: [
          ['소리', '노트가 선에 닿고 나서 박자가 들려요', '오디오 오프셋, 싱크'],
          ['화면', '소리는 맞는데 노트가 늦게 내려와요. TV에 연결했을 때 많아요', '영상 오프셋, TV의 게임 모드'],
          ['입력', '소리도 화면도 맞는데 판정만 한쪽으로 쏠려요', '판정(입력) 오프셋'],
        ] },
        { type: 'callout', tone: 'warn', title: '+ 와 − 는 게임마다 뜻이 달라요', text: 'osu!를 예로 들면, 곡마다 따로 주는 오프셋은 −가 노트를 앞당기는데 전체 오프셋은 방향이 반대예요. 남이 알려 준 숫자를 외우지 말고, 한쪽으로 10ms 옮겨 본 뒤 「늦음」이 줄어드는지 보고 방향을 정하세요.' },
      ] },
      { id: 'bluetooth', title: '블루투스 이어폰은 왜 늦어요?', lead: '소리를 줄여 담고, 보내고, 다시 푸는 일을 매번 하기 때문이에요.', blocks: [
        { type: 'p', text: '유선은 전기 신호가 줄을 타고 바로 가요. 블루투스는 소리를 압축해서 무선으로 보내고, 이어폰이 받아서 풀어요. 끊기지 않게 조금 모아 뒀다가 트는 시간도 들어가요. 영상 앱은 화면을 일부러 늦춰서 이 차이를 감춰요. 리듬게임은 손이 언제 올지 미리 알 수 없어서 감출 수가 없어요.' },
        { type: 'table', fit: true, head: ['잰 것', '결과', '잰 곳'], rows: [
          ['안드로이드폰의 블루투스 (기기별 평균)', '244 · 250 · 484ms', 'SoundGuys'],
          ['같은 시험을 코덱별로', 'SBC 308 · aptX 316 · AAC 369ms', 'SoundGuys'],
          ['에어팟 1세대 · 2세대 · 프로', '274 · 178 · 144ms', 'Stephen Coyle (2019)'],
          ['아이패드 스피커와 에어팟 프로 2', '83ms와 126ms', 'Stephen Coyle (2022)'],
        ], caption: '화면을 누른 때부터 소리가 날 때까지 잰 값이라 기기 자체의 지연도 들어 있어요. 재는 방법이 달라서 표의 줄끼리 견주면 안 돼요. SoundGuys의 값은 2019년 무렵 휴대폰으로 잰 것이라, 요즘 휴대폰은 더 빠를 수 있어요.' },
        { type: 'p', text: '이 숫자를 판정 폭과 나란히 놓으면 까닭이 보여요. 퍼즐스테이지에서 GOOD으로 봐 주는 폭은 앞뒤로 130ms예요. 소리가 150ms 늦는 이어폰을 맞추지 않고 쓰면, 귀에는 딱 맞게 친 노트가 전부 MISS예요.' },
        { type: 'p', text: '맞춰도 남는 문제가 하나 있어요. SoundGuys의 시험에서 한 휴대폰은 같은 조건인데도 가장 빠를 때와 늦을 때가 평균 47ms 벌어졌어요. 오프셋은 늘 똑같이 늦는 것만 고쳐요. **그때그때 달라지는 지연은 오프셋으로 못 고쳐요.** 블루투스에서 GREAT는 나오는데 PERFECT가 안 이어진다면 이쪽일 수 있어요.' },
      ] },
      { id: 'steps', title: '기기별로 싱크 맞추는 순서', lead: '덜 늦는 것부터 맞춰요. 그래야 내 손의 버릇과 이어폰의 지연이 섞이지 않아요.', blocks: [
        { type: 'steps', items: [
          { title: '스피커나 유선 이어폰으로 기준을 잡아요', body: '블루투스를 끄고 게임의 자동 맞추기를 해요. 여기서 나온 값이 내 손의 버릇과 기기의 지연이에요. 적어 두세요.' },
          { title: '쉬운 곡 하나를 끝까지 쳐요', body: '손이 바쁜 곡은 실수가 섞여서 기준이 안 돼요. 박자가 또렷하고 느린 곡이 좋아요.' },
          { title: '빠름과 늦음의 수를 견줘요', body: '한쪽이 두 배 넘게 많으면 오프셋을 5~10ms 옮기고 **같은 곡**을 다시 쳐요. 둘이 비슷해지면 멈춰요. 그때부터는 설정이 아니라 연습할 차례예요.' },
          { title: '블루투스를 연결하고 처음부터 다시 해요', body: '자동 맞추기부터 새로 해요. 1번 값과의 차이가 그 이어폰의 지연이에요.' },
          { title: '기기마다 값을 적어 둬요', body: '「유선 0, 이어폰 +140」처럼 적어 두면 바꿔 낄 때 다시 재지 않아도 돼요. 휴대폰이나 이어폰의 업데이트 뒤에는 한 번 더 확인하세요.' },
        ] },
        { type: 'callout', tone: 'tip', title: '조금 빠르게 나오는 것은 자연스러워요', text: '메트로놈에 맞춰 손가락을 두드리게 하면 사람은 대개 소리보다 수십 ms 먼저 쳐요. 음악을 배운 사람은 그 폭이 더 작다고 해요. 값이 0이 아니어도 내 손에 맞으면 그 값이 정답이에요.' },
      ] },
      { id: 'bluetooth-tips', title: '블루투스로 꼭 해야 한다면', blocks: [
        { type: 'list', items: [
          '**이어폰의 게임 모드를 켜요.** 갤럭시 버즈는 Galaxy Wearable 앱의 실험실에 게임 모드가 있는 모델이 있어요. 애플은 iOS 18 이상에서 게임 모드를 지원하는 게임을 하면 에어팟의 소리 지연을 줄여 준다고 안내해요.',
          '**타격음을 꺼요.** 내가 친 소리가 늦게 들리면 손이 그 소리를 따라가며 더 늦어져요. 노래만 듣고 치는 편이 나아요.',
          '**소리 대신 화면으로 맞추는 곡을 골라요.** 판정선에 노트가 닿는 때를 보고 치면 소리의 흔들림을 덜 타요.',
          '**기록을 노릴 때는 유선이나 스피커로 바꿔요.** 연습은 블루투스로 해도 괜찮아요.',
        ] },
      ] },
      { id: 'web', title: '웹 리듬게임도 싱크를 맞출 수 있나요?', blocks: [
        { type: 'p', text: '네. 요즘 브라우저는 소리가 나가는 데 걸리는 시간을 게임에 알려 줘요(outputLatency). 크롬 102, 파이어폭스 70, 사파리 18.4부터 있어요. 다만 어림값이라서 이것만 믿으면 조금 어긋날 수 있어요.' },
        { type: 'p', text: '저희가 만든 [웹 리듬게임 퍼즐스테이지](/puzzle-stage)는 두 번에 나눠 맞춰요. 브라우저가 알려 준 지연을 먼저 빼고, 남은 차이는 15초 튜토리얼에서 여러분이 친 때를 재서 채워요. 한 판이 끝나면 「이 판에 맞게 조정하기」로 몇 ms인지 보면서 고칠 수 있어요. 자세한 순서는 [퍼즐스테이지 공략](/puzzle-stage/guide)에 있어요.' },
        { type: 'p', text: '싱크를 맞췄는데도 점수가 안 오르면 이제 손을 볼 차례예요. [4키 리듬게임 잘하는 법](/board-games/4-key-rhythm-game)에서 손 배치와 연습 순서를 이어서 볼 수 있어요.' },
      ] },
    ],
    faq: [
      { q: '리듬게임 오프셋이 뭐예요?', a: '노래와 판정이 맞도록 시간을 옮기는 값이에요. 소리가 기기와 이어폰을 거치며 늦어지는 만큼 채워 주고, 보통 ms로 적어요.' },
      { q: '리듬게임은 블루투스 이어폰으로 못 하나요?', a: '할 수 있어요. 이어폰을 낀 채로 싱크를 다시 맞추면 돼요. 다만 지연이 그때그때 흔들리는 것은 고칠 수 없어서, 높은 점수를 노릴 때는 유선 이어폰이나 스피커가 나아요.' },
      { q: '「늦음」이 많으면 오프셋을 올려야 하나요, 내려야 하나요?', a: '게임마다 + 와 − 의 뜻이 달라서 정답이 없어요. 한쪽으로 10ms 옮기고 같은 곡을 쳐서 늦음이 줄면 그 방향이 맞아요. 퍼즐스테이지에서는 제때 쳤는데 늦음이 나오면 + 를 눌러요.' },
      { q: '싱크를 한 번 맞추면 계속 써도 되나요?', a: '같은 기기와 같은 이어폰이면 대체로 그대로 써도 돼요. 이어폰, 휴대폰, 브라우저를 바꾸면 다시 맞추세요.' },
      { q: '무선 헤드셋도 블루투스처럼 늦나요?', a: 'USB 동글을 꽂아 쓰는 게임용 무선 헤드셋은 블루투스와 다른 방식으로 이어지고, 측정에서도 훨씬 빠르게 나오는 제품이 많아요. 같은 헤드셋이라도 블루투스로 연결하면 늦어질 수 있어요.' },
    ],
  },
  en: {
    meta: {
      title: 'Rhythm Game Offset: What It Means and How to Calibrate It (Bluetooth Included)',
      description: 'Rhythm game offset shifts the judging to match when you actually hear the music. What a plus or minus value does, how late Bluetooth headphones really are in measured tests, and a step-by-step calibration for speakers, wired and wireless.',
      keywords: ['rhythm game offset', 'rhythm game offset meaning', 'rhythm game offset calibration', 'rhythm game offset test', 'rhythm games bluetooth headphones', 'bluetooth audio delay rhythm game', 'audio latency rhythm game'],
    },
    title: 'Rhythm game offset: what it means and how to calibrate it',
    lead: 'If good hits keep coming up LATE, suspect the sound before your hands.',
    intro: [
      '**Offset is the number of milliseconds a rhythm game shifts its judging so that it matches when you hear the music.** Run the game\'s own calibration first, play one easy song, then move the offset 5 to 10 ms at a time until your early and late hits are about even.',
      'Bluetooth headphones are clearly later than a cable or a speaker, so a value set on one is wrong on the other. **Recalibrate every time you change what the sound comes out of.**',
    ],
    summary: 'What offset means, how late Bluetooth really is, and the order to calibrate your devices in.',
    cta: { text: 'Measure your own timing in a 15-second tutorial, with nothing to install.', button: 'Test it in PUZZLSTAGE' },
    sections: [
      { id: 'offset', title: 'What does offset mean in a rhythm game?', lead: 'It covers the gap between the game sending a sound and you hearing it.', blocks: [
        { type: 'figure', wide: true, node: <OffsetFigure en />, caption: 'The box is where a hit counts as on time. You hear the beat late, so you tap late; the offset moves the box by the same amount.' },
        { type: 'p', text: 'A game hands the song to your device in small chunks, and each chunk takes time to get through the device and the headphones to your ear. You tap to what you hear. If the sound is 150 ms late, so is your tap, and without an offset the game calls a perfectly played note LATE.' },
        { type: 'p', text: 'Three different things can be late, and each has its own setting.' },
        { type: 'table', fit: true, head: ['What is late', 'How it feels', 'What to change'], rows: [
          ['Sound', 'Notes reach the line, then you hear the beat', 'Audio offset'],
          ['Picture', 'The music is right but the notes arrive late, often on a TV', 'Visual offset, the TV\'s game mode'],
          ['Input', 'Both look and sound right, but judgements lean one way', 'Input or judgement offset'],
        ] },
        { type: 'callout', tone: 'warn', title: 'Plus and minus are not standard', text: 'In osu!, a negative local offset moves the notes earlier, while the universal offset works the opposite way round. Do not copy a number from a forum. Move it 10 ms one way and see whether your LATE count drops.' },
      ] },
      { id: 'bluetooth', title: 'How late are Bluetooth headphones?', lead: 'Late enough to turn a clean run into misses if you skip calibration.', blocks: [
        { type: 'p', text: 'A cable carries the signal straight through. Bluetooth compresses the sound, sends it, unpacks it and keeps a little in reserve so that it does not cut out. Video apps hide this by holding the picture back. A rhythm game cannot, because it does not know when you will press.' },
        { type: 'table', fit: true, head: ['What was measured', 'Result', 'Tested by'], rows: [
          ['Bluetooth on Android phones, average per phone', '244, 250 and 484 ms', 'SoundGuys'],
          ['The same test by codec', 'SBC 308, aptX 316, AAC 369 ms', 'SoundGuys'],
          ['AirPods 1, AirPods 2, AirPods Pro', '274, 178, 144 ms', 'Stephen Coyle (2019)'],
          ['iPad speaker against AirPods Pro 2', '83 ms and 126 ms', 'Stephen Coyle (2022)'],
        ], caption: 'These run from touching the screen to hearing a sound, so the device\'s own delay is included. The methods differ: do not compare one row with another. The SoundGuys phones date from around 2019, and newer ones may be faster.' },
        { type: 'p', text: 'Put those next to a timing window. PUZZLSTAGE accepts a GOOD up to 130 ms either side of the note. With uncalibrated earbuds that are 150 ms late, every note you play exactly on the beat you hear is a MISS.' },
        { type: 'p', text: 'One problem survives calibration. In the SoundGuys test, one phone swung by an average of 47 ms between its fastest and slowest delay under the same conditions. An offset fixes a constant delay. **It cannot fix a delay that keeps changing.** If you get plenty of GREATs on Bluetooth but cannot string PERFECTs together, this may be why.' },
      ] },
      { id: 'steps', title: 'How to calibrate, device by device', lead: 'Start with the fastest output, so that your own habits and the earbuds\' delay do not get mixed up.', blocks: [
        { type: 'steps', items: [
          { title: 'Set a baseline on speakers or a cable', body: 'Turn Bluetooth off and run the game\'s calibration. That value is your hands plus the device. Write it down.' },
          { title: 'Play one easy song to the end', body: 'A busy chart fills the result with mistakes. Pick something slow with a clear beat.' },
          { title: 'Compare early and late', body: 'If one is more than twice the other, move the offset 5 to 10 ms and play **the same song** again. Stop when they are about even. After that it is practice, not settings.' },
          { title: 'Connect Bluetooth and start over', body: 'Run the calibration again from the top. The difference from step 1 is what your earbuds add.' },
          { title: 'Keep a note for each device', body: 'Something like "wired 0, earbuds +140" saves you measuring again. Check it after a phone or earbud update.' },
        ] },
        { type: 'callout', tone: 'tip', title: 'Tapping a little early is normal', text: 'Asked to tap along with a metronome, people usually land some tens of milliseconds ahead of the click, and trained musicians less so. Your best value does not have to be zero.' },
      ] },
      { id: 'bluetooth-tips', title: 'If you have to play on Bluetooth', blocks: [
        { type: 'list', items: [
          '**Turn on the earbuds\' game mode.** Some Galaxy Buds have one under Labs in the Galaxy Wearable app. Apple says Game Mode cuts audio latency for AirPods in supported games on iOS 18 or later.',
          '**Turn hit sounds off.** Hearing your own taps late pulls your hands even later. Play to the song alone.',
          '**Lean on your eyes.** Hitting as the note touches the line is less affected by a wobbling delay.',
          '**Go wired for records.** Bluetooth is fine for practice.',
        ] },
      ] },
      { id: 'web', title: 'Can you calibrate a browser rhythm game?', blocks: [
        { type: 'p', text: 'Yes. Browsers now report how long sound takes to leave the device (outputLatency), from Chrome 102, Firefox 70 and Safari 18.4. It is an estimate, so a game that relies on it alone can still be a little off.' },
        { type: 'p', text: '[PUZZLSTAGE, our browser rhythm game](/puzzle-stage), does it in two passes. It subtracts the delay the browser reports, then measures what is left from your own taps in a 15-second tutorial. After each song it shows how many milliseconds you leaned and offers to correct it. The [PUZZLSTAGE guide](/puzzle-stage/guide) goes through the buttons.' },
        { type: 'p', text: 'Calibrated and still stuck? Then it is time to work on your hands: see [how to get better at 4-key rhythm games](/board-games/4-key-rhythm-game).' },
      ] },
    ],
    faq: [
      { q: 'What is offset in a rhythm game?', a: 'A time shift, in milliseconds, that lines the judging up with the music as you hear it. It makes up for the delay added by your device and headphones.' },
      { q: 'Can you play rhythm games with Bluetooth headphones?', a: 'Yes, if you calibrate with them connected. A delay that varies from moment to moment cannot be calibrated away, so use a cable or speakers when you are chasing a score.' },
      { q: 'Should I raise or lower my offset if I hit late?', a: 'It depends on the game, because plus and minus are not standard. Move it 10 ms, replay the same song and keep the direction that gives fewer LATEs. In PUZZLSTAGE, press + if good hits come up late.' },
      { q: 'Do I have to calibrate again?', a: 'Not while you use the same device and the same headphones. Do it again when you change either one, or the browser.' },
      { q: 'Are wireless gaming headsets as late as Bluetooth?', a: 'Headsets that use their own USB dongle do not go through Bluetooth, and many measure far faster. The same headset can be slower when you connect it by Bluetooth instead.' },
    ],
  },
};

export default article;
