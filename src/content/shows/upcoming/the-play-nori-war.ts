// 더 플레이 - 놀이전쟁 (MBC): scientists' teams compete at childhood games; 장동민·궤도·유병재·전용준 commentate.
// Prologue 2026-12-21 22:40, first episode 2027-01-06 21:00 KST, 6 episodes (Ilgan Sports, JoyNews24, Jaekyung Ilbo,
// all 2026-12-15/16). The games beyond the reported examples are unknown before airing. Checked 2026-12-17.
import type { UpcomingShow } from '../types';
import { PLAYED_BY_JDM, SRC } from './shared';

const show: UpcomingShow = {
  slug: 'the-play-nori-war',
  short: { ko: '놀이전쟁', en: 'The Play – Nori War' },
  status: { ko: 'MBC · 2027.01.06 첫 방송', en: 'MBC · premieres 2027.01.06' },
  year: 2027,
  premiere: '2027-01-06',
  color: '#46c2a5',
  updated: '2026-12-17',
  columns: ['nori-war-preview', 'jang-dong-min-strategy', 'survival-winners-common-traits'],
  pickGroups: [
    {
      id: 'commentator',
      title: { ko: '중계석 장동민이 직접 둔 게임', en: 'Games the commentator Jang Dong-min played himself' },
      lead: {
        ko: '장동민은 두뇌 서바이벌에서 네 번 우승한 플레이어예요. 그가 방송에서 직접 둔 게임 가운데 PUZZLTHINK에서 할 수 있는 네 가지예요. 해설을 듣기 전에 한 판씩 두어 보면, 그가 어디를 먼저 보는지 감이 와요.',
        en: 'Jang Dong-min has won four brain-survival shows. These are four games he played himself on air that you can play on PUZZLTHINK; a game of each before the broadcast shows you what he looks at first.',
      },
      picks: PLAYED_BY_JDM,
    },
    {
      id: 'science',
      title: { ko: '과학자처럼 실험하고 재는 두뇌 게임', en: 'Brain games that reward thinking like a scientist' },
      lead: {
        ko: '놀이전쟁의 참가자는 과학기술인이에요. 가설을 세우고, 한 번에 하나만 바꿔 시험하고, 정확히 세는 습관이 이기는 게임들이에요.',
        en: 'Nori War’s players are scientists and engineers. These games reward the same habits: form a hypothesis, change one thing at a time, and count precisely.',
      },
      picks: [
        { site: 'equationSignal', page: { show: 'devils-plan-3', game: 'equation-traffic-light' }, tag: { ko: '데블스 플랜: 데드 어게인 · 결승 게임', en: 'The Devil’s Plan: Dead Again · a final game' }, note: { ko: '빨강·노랑·초록 피드백으로 상대가 만든 9칸 수식을 맞히는 추리 대결이에요. 질문 하나로 후보를 가장 많이 지우는 실험을 고르는 게 핵심이에요.', en: 'Crack the opponent’s nine-cell equation from red, yellow and green feedback. The trick is choosing the guess that rules out the most candidates.' } },
        { site: 'blockstack', page: { show: 'bloody-game-3', game: 'brick-build' }, tag: { ko: '피의 게임3 · 4일차 데스매치(브릭빌드)와 같은 원리', en: 'Same idea as Bloody Game 3’s day-4 death match (Brick Build)' }, note: { ko: '여러 방향에서 본 평면도로 입체를 되살리는 공간 퍼즐이에요. 도면을 읽는 공학자의 머리를 그대로 써요.', en: 'Rebuild a solid from its views from several sides — exactly how an engineer reads a drawing.' } },
        { site: 'nemoCount', page: { show: 'devils-plan-3', game: 'count-the-rectangles' }, tag: { ko: '데블스 플랜: 데드 어게인 · 1일차 미니게임', en: 'The Devil’s Plan: Dead Again · day-1 mini-game' }, note: { ko: '그림 속 사각형을 빠짐없이 세는 게임이에요. 감으로 세면 틀리고, 기준을 정해 체계적으로 세야 맞혀요.', en: 'Count every rectangle in a figure. Counting by eye fails; you need a system.' } },
      ],
    },
  ],
  sources: [SRC.isplus, SRC.joy, SRC.jknPlay, SRC.slist, SRC.wikiG3, SRC.wikiG4],
  ko: {
    meta: {
      title: '더 플레이 놀이전쟁 첫 방송 전 정리 — 놀이전쟁 게임, 중계 장동민·궤도, 방송 시간 · 두뇌 게임 온라인 무료',
      description: 'MBC 「더 플레이 - 놀이전쟁」 방송 전 정보: 2027년 1월 6일(수) 밤 9시 첫 방송, 2026년 12월 21일(월) 밤 10시 40분 프롤로그, 6부작. 과학기술인 8팀이 종이비행기·알까기·딱지치기 같은 놀이로 겨루고 장동민·궤도·유병재·전용준이 중계해요. 놀이 속 물리와 전략, 장동민이 직접 둔 두뇌 게임을 온라인 무료로.',
      keywords: ['놀이전쟁', '더 플레이 놀이전쟁', '더플레이 놀이전쟁', '놀이전쟁 게임', 'MBC 놀이전쟁', '놀이전쟁 장동민', '놀이전쟁 궤도', '놀이전쟁 방송 시간', '놀이전쟁 출연진', '놀이전쟁 프롤로그'],
    },
    title: '더 플레이 - 놀이전쟁 첫 방송 전 정리 — 놀이전쟁 게임과 중계진',
    name: '더 플레이 - 놀이전쟁',
    lead: '과학기술인들이 딱지치기와 알까기에 진지하게 덤비면 어떻게 될까요? 방송 시간, 보도된 종목, 중계진과 함께 놀이 속 승부처를 미리 짚어 봤어요.',
    intro: [
      '「더 플레이 - 놀이전쟁」은 MBC가 2027년 1월에 시작하는 서바이벌이에요. 학계·산업계·연구계에서 일하는 과학기술인들이 8개 팀으로 나뉘어, 종이비행기 날리기·알까기·딱지치기 같은 놀이를 전략과 기술로 겨룬다고 보도됐어요. **2026년 12월 21일(월) 밤 10시 40분에 프롤로그**가, **2027년 1월 6일(수) 밤 9시에 첫 방송**이 나가고, 모두 6부작이에요.',
      '중계는 장동민, 궤도, 유병재, 전용준 캐스터가 맡아요. 이 페이지는 보도로 확인된 정보만 출처와 함께 정리하고, 보도된 종목에서 무엇이 승부를 가를지 우리 나름의 분석을 덧붙였어요. 실제 게임과 규칙은 방송이 나오면 이 페이지에 정리할게요.',
    ],
    summary: 'MBC, 2027.01.06(수) 밤 9시 첫 방송·6부작. 과학기술인 8팀이 놀이로 겨루고 장동민·궤도가 중계. 방송 전 정보와 놀이 속 승부처.',
    facts: [
      ['방송', 'MBC', '일간스포츠, 조이뉴스24'],
      ['프롤로그', '2026년 12월 21일(월) 밤 10시 40분', '일간스포츠, 조이뉴스24'],
      ['첫 방송', '2027년 1월 6일(수) 밤 9시', '일간스포츠, 조이뉴스24, 재경일보'],
      ['회차', '6부작', '일간스포츠, 조이뉴스24'],
      ['참가자', '학계·산업계·연구계에서 일하는 과학기술인, 모두 8개 팀', '일간스포츠, 재경일보'],
      ['보도된 종목', '종이비행기 날리기, 알까기, 딱지치기 (기사에 예로 나온 놀이). 전체 종목과 규칙은 방송 전이에요.', '재경일보, 일간스포츠'],
      ['중계', '장동민, 궤도, 유병재, 전용준 캐스터', '일간스포츠, 조이뉴스24'],
      ['판정', '물리학자 김상욱 교수와 김범준 교수 등이 판정위원으로 참여해, 규칙에 없는 돌발 상황을 판정한다고 해요.', '재경일보, 일간스포츠'],
    ],
    sections: [
      {
        id: 'what',
        title: '두뇌 서바이벌과 무엇이 다를까',
        blocks: [
          { type: 'p', text: '「더 지니어스」나 「데블스 플랜」 같은 두뇌 서바이벌은 제작진이 새로 만든 게임을 개인이 겨루는 형식이 많아요. 보도된 내용으로 보면 놀이전쟁은 세 가지가 달라요.' },
          { type: 'list', items: [
            '**누구나 아는 놀이**: 새로 만든 규칙을 외우는 대신, 모두가 어릴 때 해 본 놀이를 다뤄요. 규칙이 익숙한 만큼 승부는 손기술과 그 뒤의 원리 이해에서 갈려요.',
            '**팀 대결**: 개인전이 아니라 8개 팀이 겨뤄요. 누구를 어느 종목에 내보낼지, 팀 안에서 역할을 어떻게 나눌지가 전략이 돼요.',
            '**판정위원**: 물리학자들이 판정위원으로 참여해 규칙에 없는 상황을 판정한다고 해요. 놀이는 규칙이 느슨해서 예상 못 한 상황이 자주 생기는데, 이를 정리하는 역할로 보여요.',
          ] },
          { type: 'p', text: '자세한 진행 방식, 탈락 규칙, 상금은 아직 알려지지 않았어요. 방송이 나오면 확인되는 대로 이 페이지에 더할게요.' },
        ],
      },
      {
        id: 'physics',
        title: '보도된 놀이, 무엇이 승부를 가를까 — PUZZLTHINK의 분석',
        lead: '방송의 실제 규칙이 아니라, 놀이 자체의 물리와 전략을 우리가 정리한 내용이에요.',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: '알까기', title: '정면으로 맞히면 내 알이 멈춰요', body: '같은 무게의 알 두 개가 정면으로 부딪히면, 잘 미끄러지는 판에서는 운동량이 거의 그대로 넘어가 **친 알은 그 자리에 서고 맞은 알이 같은 속도로 나가요.** 비스듬히 맞으면 두 알이 대략 **직각으로 갈라져요.** 그래서 고수는 상대 알을 밀어낼 각도와 내 알이 남을 자리를 함께 계산해요. 실제 바둑알은 구르고 회전하며 마찰도 있어서 이 계산에서 조금씩 벗어나는데, 그 오차를 손으로 익히는 게 실력이에요.' },
            { tag: '딱지치기', title: '세게 치기보다 바람과 가장자리', body: '딱지를 뒤집으려면 상대 딱지를 들어 올리는 힘이 필요해요. 내 딱지가 바닥을 치는 순간 밀려난 공기가 상대 딱지 아래로 파고들고, 가장자리를 맞히면 들리는 쪽에 회전력이 생겨요. 그래서 **어디를 어떤 각도로 치느냐**가 힘만큼 중요하고, 딱지의 무게와 접힌 모양, 바닥이 평평한지도 결과를 바꿔요.' },
            { tag: '종이비행기', title: '멀리 vs 오래, 목표가 설계를 바꿔요', body: '멀리 날리려면 빠르게 던져도 버티는 좁고 날렵한 날개가, 오래 띄우려면 천천히 내려오는 넓은 날개가 유리해요. 종이비행기는 엔진이 없어서 던진 높이와 속도를 활공으로 바꿔 쓰는데, 날개가 뜨는 힘과 공기 저항의 비율(활공비)이 높을수록 같은 높이에서 멀리 가요. 어떤 기준(거리·체공 시간·정확도)으로 겨루는지는 아직 보도되지 않았어요.' },
          ] },
          { type: 'p', text: '팀전이라는 점도 눈여겨볼 만해요. 종목이 여러 개이고 팀원 수가 정해져 있다면, 가장 잘하는 사람을 가장 중요한 종목에 내보내는 게 늘 정답은 아니에요. 상대가 어디에 에이스를 낼지 모르는 상황에서 인원을 나누는 문제는 게임 이론의 **블로토 게임**과 같은 구조라, 한쪽에 몰아주기보다 섞어서 배치하는 쪽이 안정적일 때가 많아요.' },
        ],
      },
      {
        id: 'commentary',
        title: '중계진',
        blocks: [
          { type: 'table', head: ['이름', '보도된 소개'], rows: [
            ['장동민', '코미디언. 더 지니어스: 블랙가넷·그랜드 파이널, 소사이어티 게임 2, 피의 게임3에서 우승했어요. 2027년 공개를 목표로 한 두뇌 서바이벌을 직접 설계하기도 했어요.'],
            ['궤도', '과학 커뮤니케이터. 장동민과 함께 데블스 플랜에 플레이어로 나왔던 인연이 있다고 보도됐어요.'],
            ['유병재', '코미디언'],
            ['전용준', '캐스터'],
          ], caption: '소개는 보도 내용을 짧게 정리했어요.' },
          { type: 'p', text: '장동민은 이번에 플레이어가 아니라 중계석에 앉아요. 수많은 게임을 직접 이겨 본 사람이 "지금 이 팀은 무엇을 놓치고 있는지"를 짚어 주는 해설이 기대되는 지점이에요. 그가 직접 둔 게임은 아래에서 바로 해 볼 수 있어요.' },
        ],
      },
    ],
    faq: [
      { q: '놀이전쟁 첫 방송은 언제인가요?', a: '2027년 1월 6일(수) 밤 9시에 MBC에서 첫 방송돼요. 그 전에 2026년 12월 21일(월) 밤 10시 40분에 프롤로그가 나가요.' },
      { q: '더 플레이 - 놀이전쟁은 몇 부작인가요?', a: '6부작이라고 보도됐어요.' },
      { q: '놀이전쟁에는 누가 나오나요?', a: '학계·산업계·연구계의 과학기술인들이 8개 팀으로 참가하고, 장동민·궤도·유병재·전용준 캐스터가 중계해요. 물리학자 김상욱·김범준 교수 등이 판정위원으로 참여한다고 해요.' },
      { q: '놀이전쟁에는 어떤 게임이 나오나요?', a: '보도에서는 종이비행기 날리기, 알까기, 딱지치기가 예로 나왔어요. 전체 종목과 규칙은 방송 전이라 알려지지 않았어요.' },
      { q: '이 페이지는 공식 페이지인가요?', a: '아니에요. PUZZLTHINK가 보도를 바탕으로 만든 비공식 팬 가이드이고, MBC·제작진·출연자와 관계가 없어요.' },
    ],
    disclaimer: '이 페이지는 PUZZLTHINK가 만든 비공식 팬 가이드예요. MBC, 제작진, 출연자와 관계가 없고, 방송 로고·포스터·출연자 사진을 쓰지 않아요. 방송 전 정보는 보도를 짧게 정리하고 출처를 달았으며, 실제 방송과 다를 수 있어요.',
  },
  en: {
    meta: {
      title: 'The Play – Nori War before the premiere: games, commentators Jang Dong-min and Gwedo, air time — brain games free online',
      description: 'MBC’s The Play – Nori War (더 플레이 - 놀이전쟁) before it airs: premiere Wednesday 6 January 2027, 9 p.m. KST; prologue Monday 21 December 2026, 10:40 p.m.; six episodes. Eight teams of scientists compete at paper planes, alkkagi and ttakji, with Jang Dong-min, Gwedo, Yoo Byung-jae and Jeon Yong-jun commentating. The physics behind the games, and brain games Jang played, free online.',
      keywords: ['The Play Nori War', '놀이전쟁', 'MBC Nori War', 'Jang Dong-min Gwedo', 'Korean survival show 2027', 'alkkagi ttakji physics'],
    },
    title: 'The Play – Nori War before the premiere: the games and the commentators',
    name: 'The Play – Nori War (더 플레이 - 놀이전쟁)',
    lead: 'What happens when scientists take ttakji and alkkagi seriously? Air times, the games reported so far and the commentators — plus what should decide those games.',
    intro: [
      'The Play – Nori War (“play war”) is an MBC survival show starting in January 2027. Scientists and engineers from academia, industry and research labs form eight teams and compete at childhood games such as paper-plane flying, alkkagi (flicking go stones off a board) and ttakji (flipping folded paper tiles), with strategy and technique, according to reports. **A prologue airs Monday 21 December 2026 at 10:40 p.m. KST** and **the first episode Wednesday 6 January 2027 at 9 p.m.**, six episodes in all.',
      'Jang Dong-min, Gwedo, Yoo Byung-jae and caster Jeon Yong-jun commentate. This page lists only what reports confirm, each with its source, and adds our own analysis of what should decide the games reported so far. Actual games and rules will be written up here once the show airs.',
    ],
    summary: 'MBC, premieres Wed 6 Jan 2027, 9 p.m. KST, six episodes: eight teams of scientists compete at childhood games, with Jang Dong-min and Gwedo commentating.',
    facts: [
      ['Network', 'MBC', 'Ilgan Sports, JoyNews24'],
      ['Prologue', 'Monday 21 December 2026, 10:40 p.m. KST', 'Ilgan Sports, JoyNews24'],
      ['Premiere', 'Wednesday 6 January 2027, 9 p.m. KST', 'Ilgan Sports, JoyNews24, Jaekyung Ilbo'],
      ['Episodes', 'Six', 'Ilgan Sports, JoyNews24'],
      ['Players', 'Scientists and engineers from academia, industry and research, in eight teams', 'Ilgan Sports, Jaekyung Ilbo'],
      ['Games reported', 'Paper-plane flying, alkkagi and ttakji (examples given in reports). The full line-up and rules are not public.', 'Jaekyung Ilbo, Ilgan Sports'],
      ['Commentary', 'Jang Dong-min, Gwedo, Yoo Byung-jae and caster Jeon Yong-jun', 'Ilgan Sports, JoyNews24'],
      ['Referees', 'Physicists including Professors Kim Sang-wook and Kim Beom-jun sit as referees for situations the rules do not cover.', 'Jaekyung Ilbo, Ilgan Sports'],
    ],
    sections: [
      {
        id: 'what',
        title: 'How it differs from a brain-survival show',
        blocks: [
          { type: 'p', text: 'Brain-survival shows such as The Genius or The Devil’s Plan mostly have individuals compete at games the producers invented. From what has been reported, Nori War differs in three ways.' },
          { type: 'list', items: [
            '**Games everyone knows.** Instead of memorising new rules, it uses games everyone played as a child. Because the rules are familiar, the contest comes down to technique and to understanding what makes it work.',
            '**Teams.** Eight teams compete, not individuals. Who plays which game and how roles are split inside a team become strategy.',
            '**Referees.** Physicists reportedly rule on situations the rules do not cover. Playground games have loose rules and odd situations come up often; the panel seems meant to settle them.',
          ] },
          { type: 'p', text: 'The detailed format, elimination rules and prize have not been reported. They will be added here once the show airs.' },
        ],
      },
      {
        id: 'physics',
        title: 'What should decide the reported games — our analysis',
        lead: 'Not the show’s actual rules: our notes on the physics and strategy of the games themselves.',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: 'Alkkagi', title: 'Hit it dead centre and your stone stops', body: 'When two stones of equal weight collide head-on on a slick board, momentum passes across almost entirely: **the striking stone stops and the struck stone leaves at the same speed.** Hit off-centre and the two stones part at roughly **a right angle.** Good players plan the angle that pushes the target off and where their own stone will end up. Real go stones roll, spin and rub, so they drift from this ideal, and learning that drift by hand is the skill.' },
            { tag: 'Ttakji', title: 'Air and edges beat brute force', body: 'To flip a tile you have to lift it. As your tile slaps the floor, the air it pushes out gets under the other tile, and striking near an edge gives the lifting side a turning force. So **where and at what angle you hit** matters as much as power, and the tile’s weight, folds and the flatness of the floor all change the outcome.' },
            { tag: 'Paper planes', title: 'Distance or time aloft: the goal changes the design', body: 'For distance, a narrow, sleek wing that tolerates a hard throw; for time aloft, a broad wing that sinks slowly. With no engine, a paper plane turns the height and speed of the throw into a glide, and the higher the ratio of lift to drag (the glide ratio), the further it goes from the same height. Whether the show scores distance, time or accuracy has not been reported.' },
          ] },
          { type: 'p', text: 'The team format is worth watching too. With several events and a fixed squad, sending your best player to the most important event is not always right. Splitting players without knowing where the other side puts its aces has the same structure as the **Colonel Blotto game** in game theory, where spreading your strength is often safer than stacking it.' },
        ],
      },
      {
        id: 'commentary',
        title: 'The commentators',
        blocks: [
          { type: 'table', head: ['Name', 'As reported'], rows: [
            ['Jang Dong-min', 'Comedian; won The Genius: Black Garnet and Grand Final, Society Game 2 and Bloody Game 3, and has designed a brain-survival show of his own aimed at 2027.'],
            ['Gwedo', 'Science communicator; reported to have played The Devil’s Plan alongside Jang.'],
            ['Yoo Byung-jae', 'Comedian'],
            ['Jeon Yong-jun', 'Caster'],
          ], caption: 'Short summaries of how reports introduce them.' },
          { type: 'p', text: 'This time Jang sits in the commentary box rather than at the table. Commentary from someone who has won so many games, pointing out what a team is missing, is one of the things to look forward to. The games he played himself are below.' },
        ],
      },
    ],
    faq: [
      { q: 'When does Nori War premiere?', a: 'Wednesday 6 January 2027 at 9 p.m. KST on MBC, after a prologue on Monday 21 December 2026 at 10:40 p.m.' },
      { q: 'How many episodes?', a: 'Six, according to reports.' },
      { q: 'Who is in it?', a: 'Eight teams of scientists and engineers from academia, industry and research, with Jang Dong-min, Gwedo, Yoo Byung-jae and caster Jeon Yong-jun commentating and physicists including Kim Sang-wook and Kim Beom-jun as referees.' },
      { q: 'Which games are played?', a: 'Reports gave paper-plane flying, alkkagi and ttakji as examples. The full line-up and rules are not public before the show airs.' },
      { q: 'Is this an official page?', a: 'No. It is an unofficial fan guide made by PUZZLTHINK from news reports, with no connection to MBC, the producers or the cast.' },
    ],
    disclaimer: 'This is an unofficial fan guide made by PUZZLTHINK, with no connection to MBC, the producers or the cast, and it uses no show logos, posters or photos of people. Pre-broadcast information is briefly summarised from news reports with sources and may differ from the show.',
  },
};

export default show;
