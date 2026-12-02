// 개발 이야기 #3: how 히든 워드 turns words into numbers. The engine facts come from scripts/hidden-word/README.md and
// score_lib.py; the worked numbers from scripts/devlog/hidden-word-toy.py (2026-12-03) on the game's own vectors.
// Rule: no hidden word of any 히든 워드 game appears here, and nothing about how a match's words are dealt.
// The example words were checked against every answer pool and kept clear of them.
import type { DevlogArticle } from './types';
import WordSpace from '@/components/devlog/WordSpace';
import { Formula } from '@/components/devlog/figures';
import { BLEND, TOY_COS_BGE, TOY_COS_FT, TOY_PCA, TOY_WORDS } from './data/hidden-word-toy';

const space = (locale: 'ko' | 'en') => <WordSpace locale={locale} words={TOY_WORDS} cosFt={TOY_COS_FT} cosBge={TOY_COS_BGE} pca={TOY_PCA} blend={BLEND} explained={40} />;

const COS = <>cos θ = <span className="whitespace-nowrap">(a · b) / (‖a‖ ‖b‖)</span></>;
const Z = <>s = 0.4 · <span className="whitespace-nowrap">(cos<sub>ft</sub> − 0.128) / 0.085</span> + 0.6 · <span className="whitespace-nowrap">(cos<sub>bge</sub> − 0.389) / 0.066</span></>;
const SGNS = <>log σ(u<sub>c</sub> · v<sub>w</sub>) + Σ<sub>k</sub> log σ(−u<sub>n<sub>k</sub></sub> · v<sub>w</sub>)</>;
const NEXT = <>P(x<sub>t</sub> | x<sub>1</sub>, …, x<sub>t−1</sub>) = softmax(W h<sub>t</sub>)</>;
const ATTN = <>Attention(Q, K, V) = softmax(Q K<sup>⊤</sup> / √d) V</>;
const ORTHO = <>cos(a, b) ≈ N(0, 1/d) &nbsp;→&nbsp; σ ≈ 1/√300 ≈ 0.058</>;

const article: DevlogArticle = {
  slug: 'making-hidden-word-vectors',
  category: 'making',
  games: ['hiddenWord', 'hiddenWordPlus', 'hiddenWordLiar'],
  published: '2026-12-03',
  updated: '2026-12-03',
  ko: {
    meta: {
      title: '히든 워드를 만들며 배운 것 — 단어를 벡터로, 유사도를 각도로 | 개발 이야기',
      description: '히든 워드의 유사도 점수는 어디서 올까요? 단어를 수백 차원의 벡터로 바꾸는 임베딩, 거리가 아니라 각도로 재는 코사인 유사도, fastText와 bge-m3의 차이, 그리고 반대말이 왜 가깝게 나오는지를 게임의 실제 벡터와 숫자로 풀어 봤어요.',
      keywords: ['히든 워드', '단어 임베딩', '코사인 유사도', 'word2vec', 'fastText', 'bge-m3', '단어 유사도', '꼬맨틀', '개발 이야기'],
    },
    title: '히든 워드를 만들며 배운 것',
    lead: '단어를 숫자로 바꾸면, "비슷하다"는 각도가 돼요.',
    intro: [
      '히든 워드는 단어 하나를 숨기고 힌트를 주고받는 게임이에요. 힌트를 내면 숨긴 단어와 얼마나 가까운지 숫자가 떠요. 그 숫자는 사람이 하나하나 매긴 게 아니라, 단어를 **벡터**(숫자 수백 개의 목록)로 바꾼 뒤 그 벡터들이 이루는 **각도**에서 나와요.',
      '이 글은 그 밑바닥 이야기예요. 단어가 어떻게 벡터가 되는지, 왜 거리 대신 각도를 쓰는지, 그런 벡터가 어떻게 학습되는지, 그리고 왜 가끔 "이게 왜 가까워?" 싶은 숫자가 나오는지. 예시는 모두 게임 데이터에 실제로 들어 있는 벡터로 계산했고, 게임에 나오는 숨길 단어와는 거리가 먼 단어들만 골랐어요.',
    ],
    summary: '단어를 벡터로 바꾸는 임베딩, 각도로 재는 코사인 유사도, fastText와 bge-m3, 반대말이 가까운 이유를 히든 워드의 실제 벡터로 풀어 본 글.',
    sections: [
      {
        id: 'engine',
        title: '히든 워드의 숫자는 어디서 오나',
        blocks: [
          { type: 'p', text: '먼저 우리 엔진이 실제로 하는 일부터요. 게임 중에는 AI 모델이 **한 번도 돌지 않아요.** 숫자는 미리 계산해서 데이터베이스에 넣어 둔 표에서 읽어요. 그 표를 만드는 과정은 이래요.' },
          { type: 'steps', items: [
            { title: '단어마다 벡터 두세 개', body: '약 3만 개의 명사마다 **fastText**(cc.ko.300, 300차원)와 **bge-m3**(1,024차원) 벡터를 구해 둬요. 확장판은 한국어 검색용 모델 **KURE-v2**(768차원)를 하나 더 써요. 세 모델 모두 공개 모델을 그대로 내려받아 썼어요.' },
            { title: '모델마다 코사인 유사도', body: '숨긴 단어와 다른 모든 단어 사이의 코사인 유사도를 모델별로 계산해요.' },
            { title: '기준을 맞춰 섞기', body: '모델마다 "아무 관계 없는 두 단어"의 코사인이 달라서(아래에서 다뤄요), 무작위 단어 쌍의 평균과 퍼짐으로 표준화(z 점수)한 뒤 가중치를 줘서 더해요. 기본판은 fastText 0.4, bge-m3 0.6이에요.' },
            { title: '순위를 %로', body: '섞은 점수로 약 3만 4천 개의 기준 명사 사이에서 순위를 매기고, 그 순위를 화면의 %로 바꿔요. 그러니 화면의 숫자는 확률이 아니라 **"몇 번째로 가까운가"를 다시 쓴 것**이에요.' },
            { title: '사람이 고친 부분', body: '모델 순위가 사람 감각과 어긋나는 곳이 있어서, 사람이 검토한 연상어 목록과 국립국어원 우리말샘의 단어 관계(비슷한말, 상위어 등)가 모델 점수보다 먼저 적용돼요. 이 글은 그중 **모델 쪽**을 다뤄요.' },
          ] },
          { type: 'figure', wide: true, node: <Formula note="기본판에서 한 단어 쌍의 섞은 점수. 0.128과 0.085는 fastText에서, 0.389와 0.066은 bge-m3에서 무작위 단어 쌍의 코사인 평균과 표준편차예요.">{Z}</Formula> },
          { type: 'p', text: 'AI 상대(MORA)도 이 점수 표를 보지 않아요. MORA는 임베딩이 주는 느낌만으로, 공개된 힌트에 가장 잘 맞는 단어를 고르게 만들었어요. 사람과 같은 조건에서 뜻으로 추리하게 하려는 거예요.' },
        ],
      },
      {
        id: 'vectors',
        title: '단어가 벡터가 되는 원리',
        blocks: [
          { type: 'p', text: '출발점은 1950년대 언어학의 한 문장이에요. **"단어는 함께 어울리는 단어로 알 수 있다"**(분포 가설). "썰물"을 모르는 사람도 "썰물 때 갯벌이 드러났다", "밀물과 썰물이 하루 두 번"이라는 문장들을 보면 대충 무슨 말인지 알게 되죠. 비슷한 자리에 나오는 단어는 비슷한 뜻을 가진다는 거예요.' },
          { type: 'p', text: '임베딩은 이걸 숫자로 해요. 단어마다 숫자 수백 개짜리 벡터를 하나씩 주고, **비슷한 맥락에 나오는 단어끼리는 비슷한 방향을 가리키도록** 벡터를 조금씩 고쳐 나가요. 수십억 개의 문장을 지나고 나면, 벡터 공간에 "왕실" 쪽, "금융" 쪽 같은 방향이 저절로 생겨요. 아무도 그 방향에 이름을 붙여 주지 않았는데도요.' },
          { type: 'p', text: '아래는 게임 데이터에 실제로 들어 있는 12개 단어의 벡터예요. 1,024차원을 2차원 지도로 눌러 펼쳤고, 단어를 눌러 두 단어 사이의 숫자를 직접 볼 수 있어요.' },
          { type: 'figure', wide: true, node: space('ko') },
        ],
      },
      {
        id: 'cosine',
        title: '거리 말고 각도',
        blocks: [
          { type: 'figure', wide: true, node: <Formula note="두 벡터의 내적을 길이의 곱으로 나눈 값. 같은 방향이면 1, 직각이면 0, 반대 방향이면 −1이에요.">{COS}</Formula> },
          { type: 'p', text: '왜 두 점 사이의 거리가 아니라 각도를 볼까요? 벡터의 **길이**에는 뜻 말고 다른 것이 섞여 있어서예요. 자주 나오는 단어와 드물게 나오는 단어는 학습 중에 고쳐지는 횟수가 달라서 길이가 달라져요. 뜻이 같은 쪽을 가리켜도 길이가 다르면 거리는 멀게 나와요. 각도는 길이를 나눠서 없애니까 **방향**, 즉 어떤 맥락에 나오느냐만 비교해요.' },
          { type: 'h3', text: '높은 차원에서는 아무 두 벡터나 거의 직각이에요' },
          { type: 'p', text: '3차원에서 무작위 방향 두 개를 고르면 각도가 제각각이에요. 그런데 차원이 커지면 이상한 일이 생겨요. 300차원에서 무작위 단위 벡터 두 개의 코사인은 거의 항상 0 근처, 즉 **거의 직각**이에요. 퍼짐이 1/√d로 줄어들거든요.' },
          { type: 'figure', wide: true, node: <Formula note="d차원 무작위 단위 벡터 두 개의 코사인 분포(근사). 300차원에서 직접 2,000쌍을 뽑아 보니 표준편차 0.057이었어요.">{ORTHO}</Formula> },
          { type: 'p', text: '그러니 높은 차원에서는 코사인 0.3만 돼도 "우연이라고 보기 힘든 관계"예요. 그런데 실제 단어 벡터는 이 이론대로가 아니에요. 게임의 단어 3만 개에서 무작위 쌍 2만 개를 뽑아 보면 이래요.' },
          { type: 'table', caption: '아무 관계 없는 두 단어의 코사인 (무작위 쌍 2만 개)', head: ['', '평균', '표준편차'], rows: [
            ['무작위 300차원 벡터 (이론)', '0', '0.058'],
            ['fastText cc.ko.300', '0.131', '0.085'],
            ['bge-m3', '0.389', '0.066'],
          ] },
          { type: 'p', text: '실제 벡터들은 공간 전체에 고루 퍼져 있지 않고 한쪽 원뿔 안에 몰려 있어요(**비등방성**). 그래서 bge-m3에서는 아무 관계 없는 단어끼리도 코사인이 0.39쯤 나와요. 코사인 0.5가 fastText에서는 아주 가까운 것이고 bge-m3에서는 그냥 그런 거예요. 히든 워드가 모델을 섞기 전에 **무작위 쌍의 평균과 표준편차로 표준화**하는 이유가 이거예요. "0.5"가 아니라 "평소보다 표준편차 몇 개만큼 가까운가"로 맞춰야 서로 다른 모델을 더할 수 있어요.' },
          { type: 'callout', tone: 'tip', title: '직접 계산해 보기: 왕 · 왕자', text: 'fastText 코사인 0.46 → (0.46 − 0.128) ÷ 0.085 ≈ **+3.9σ**. bge-m3 코사인 0.83 → (0.83 − 0.389) ÷ 0.066 ≈ **+6.7σ**. 섞으면 0.4 × 3.9 + 0.6 × 6.7 ≈ **5.6**. 앞의 계산기에서 왕과 왕자를 눌러 보면 같은 숫자가 나와요.' },
        ],
      },
      {
        id: 'training',
        title: '이런 벡터는 어떻게 배우나',
        blocks: [
          { type: 'h3', text: 'word2vec과 fastText: 주변 단어 맞히기' },
          { type: 'p', text: '가장 유명한 방법은 2013년의 word2vec이에요. 문장에서 단어 하나(w)를 고르고, 그 주변 몇 칸 안의 단어(c)는 "진짜 짝", 사전에서 무작위로 뽑은 단어(n)는 "가짜 짝"으로 삼아요. 그리고 진짜 짝과는 내적이 크게, 가짜와는 작게 나오도록 벡터를 조금씩 고쳐요.' },
          { type: 'figure', wide: true, node: <Formula note="skip-gram + 음수 샘플링의 한 단어 목표(크게 만들 값). σ는 0~1로 눌러 주는 시그모이드, v는 단어 벡터, u는 주변 단어 벡터예요. 일반적인 설명이고, 우리가 쓰는 cc.ko.300은 같은 계열의 CBOW 방식으로 학습됐어요.">{SGNS}</Formula> },
          { type: 'p', text: 'fastText는 여기에 **글자 조각**을 더해요. 한 단어의 벡터를 단어 자체와 그 안의 글자 n-gram 벡터의 합으로 만들어요. 한국어처럼 "은행에서", "은행이", "은행권"처럼 단어가 여러 모양으로 붙어 나오는 언어에 특히 좋아요. 처음 보는 단어도 조각들로 벡터를 만들 수 있고요. 대신 글자가 겹치면 뜻이 달라도 가깝게 나오는 일이 생겨서, 히든 워드는 글자만 겹치는 단어에서 뜻 모델 점수가 문맥 점수를 넘지 못하게 막아 둬요.' },
          { type: 'h3', text: 'bge-m3: 문장을 읽는 모델에 단어를 넣으면' },
          { type: 'p', text: 'bge-m3는 다른 종류예요. 트랜스포머로 된 **문장 검색용** 모델이라, 원래는 "검색어"와 "그 답이 있는 문단"이 가까워지도록 학습됐어요. 거기에 단어 하나만 넣어서 나온 1,024차원 벡터를 쓰는 거예요. 그래서 fastText가 "같이 쓰이는 단어"를 잘 잡는다면, bge-m3는 "뜻이 비슷한 단어", "같은 종류의 단어"를 더 잘 잡아요. 두 모델을 섞는 이유예요.' },
          { type: 'h3', text: 'LLM은 같은 일을 훨씬 크게 해요' },
          { type: 'p', text: '챗봇 같은 대형 언어 모델(LLM)도 출발은 같아요. 입력의 첫 단계가 바로 임베딩 표예요. 다른 점은 학습 목표와 문맥이에요. LLM은 "다음 토큰 맞히기" 하나만으로 학습해요.' },
          { type: 'figure', wide: true, node: <Formula note="앞의 토큰들을 읽고 만든 상태 h로 다음 토큰의 확률을 고르는 것. LLM 학습은 이 확률의 로그를 크게 만드는 일이에요.">{NEXT}</Formula> },
          { type: 'p', text: '그리고 **어텐션**으로 문맥을 읽어요. 각 토큰이 다른 모든 토큰을 보고 "지금 나에게 중요한 게 어디냐"를 가중치로 정해서 정보를 모아요. 그래서 LLM 안의 벡터는 **문맥마다 달라요.** "은행에 돈을 맡겼다"의 은행과 "은행이 노랗게 물들었다"의 은행이 서로 다른 벡터가 돼요.' },
          { type: 'figure', wide: true, node: <Formula note="Q(쿼리), K(키), V(값)는 같은 토큰들에서 나온 세 가지 벡터예요. Q와 K의 내적, 즉 코사인과 같은 계열의 계산으로 어디를 볼지 정해요.">{ATTN}</Formula> },
          { type: 'p', text: 'LLM은 단어가 아니라 **토큰** 단위로 읽어요. 자주 나오는 글자 조합을 사전으로 만든 거라, 한국어 "먹었습니다"는 "먹", "었", "습니다"처럼 쪼개지기도 해요. 조사와 어미가 많이 붙는 한국어에서 이 쪼개기는 꽤 중요한 문제예요. 히든 워드는 명사만 다루고, 단어 하나에 벡터 하나(문맥 없음)를 써요. 그게 이 게임의 장점이자 한계예요.' },
        ],
      },
      {
        id: 'feels-wrong',
        title: '"이게 왜 가까워?" 싶은 이유',
        blocks: [
          { type: 'p', text: '플레이어들이 가장 많이 하는 말이에요. 대부분은 모델이 틀려서가 아니라 모델이 재는 것이 "뜻이 같음"이 아니라 **"같은 맥락에 나옴"**이라서 생겨요. 게임의 실제 벡터로 세 가지를 보여 드릴게요(약 3만 단어 가운데 몇 번째로 가까운지).' },
          { type: 'table', caption: '한 단어에게 다른 단어가 몇 번째로 가까운가 (약 3만 단어 중, 2026-12-03)', head: ['단어 쌍', 'fastText', 'bge-m3', '섞은 점수'], rows: [
            ['밀물 → 썰물 (반대말)', '1위', '29위', '**1위**'],
            ['남자 → 여자 (짝)', '1위', '1,480위', '5위'],
            ['왕 → 백성 (연상)', '33위', '4,114위', '169위'],
            ['왕 → 왕관 (연상)', '62위', '19위', '13위'],
            ['왕 → 여왕', '17위', '44위', '30위'],
          ] },
          { type: 'list', items: [
            '**반대말은 가까워요.** 밀물과 썰물은 거의 똑같은 문장에 나와요. 다른 건 단어 하나뿐이죠. 그래서 맥락으로 배운 벡터에서 반대말은 가장 가까운 단어가 되기 쉬워요. 섞은 점수에서도 썰물은 밀물의 1위예요. 숨긴 단어의 반대말이 높은 숫자를 받는 일이 생기는 이유예요.',
            '**연상과 뜻은 달라요.** "왕"과 "백성"은 뜻이 비슷하지 않지만 같은 이야기에 함께 나와요. fastText(맥락)는 33위로 꽤 가깝게, bge-m3(뜻)는 4,114위로 멀게 봐요. 두 모델이 다른 것을 보고 있다는 증거예요.',
            '**자주 쓰이는 뜻이 이겨요.** "은행"과 가장 가까운 단어 여덟 개는 두 모델 모두 금융, 뱅킹, 예금, 은행권 같은 돈 쪽이에요. 은행나무 열매 쪽은 하나도 없어요. 단어 하나에 벡터가 하나뿐이라, 더 자주 쓰이는 뜻이 벡터의 방향을 차지해요.',
          ] },
          { type: 'callout', tone: 'note', title: '왕 − 남자 + 여자 = ?', text: '임베딩의 유명한 묘기예요. 게임 벡터로 해 보면 bge-m3에서는 **여왕이 4번째**(코사인 0.63), fastText에서는 12번째로 나와요. 교과서처럼 1등은 아니지만, 3만 단어 중에 4등이면 "성별"이라는 방향이 벡터 안에 어느 정도 들어 있다는 뜻이에요.' },
        ],
      },
      {
        id: 'limits',
        title: '솔직한 한계',
        blocks: [
          { type: 'list', items: [
            '**사람 점수와 완전히 같지 않아요.** 사람이 매긴 단어 쌍 점수와 모델 순위의 순위상관(스피어만 ρ)은 우리가 만든 평가 세트에서 0.67~0.70, 플레이어가 실제로 친 힌트에서는 0.31쯤이었어요. 그래서 사람이 검토한 목록이 모델보다 먼저 적용돼요.',
            '**한 단어 한 벡터.** 다의어는 뜻이 섞이고, 자주 쓰는 뜻 쪽으로 기울어요.',
            '**웹 글에서 배운 감각이에요.** 모델은 인터넷 문장에서 배웠으니, 그 글들의 쏠림과 유행어 감각이 그대로 들어 있어요.',
            '**%는 확률이 아니에요.** 순위를 보기 좋게 다시 쓴 숫자라, 95%와 96%의 차이는 "조금 더 가깝다"는 뜻이지 "1% 더 정답 같다"는 뜻이 아니에요.',
            '**지도는 대충이에요.** 앞의 2차원 지도는 정보의 40%만 남긴 그림이에요. 실제 계산은 전부 원래 차원에서 해요.',
          ] },
        ],
      },
    ],
    sources: [
      '`scripts/hidden-word/README.md`, `score_lib.py` (모델 구성, 표준화와 가중치, 순위 계산), `supabase/migrations/20271126000000_hidden_word.sql` (게임 중에는 표만 읽음)',
      '예시 숫자: `scripts/devlog/hidden-word-toy.py` (게임 DB의 단어 벡터를 읽기 전용으로 읽어 계산, 2026-12-03). 순위는 벡터가 있는 약 3만 단어 기준이고, 화면 %에 쓰는 기준 명사 목록과는 조금 달라요.',
      '평가 숫자(스피어만 ρ): `scripts/hidden-word/README.md`의 모델 평가 표.',
      '일반 배경: Mikolov 외(2013) word2vec, Bojanowski 외(2017) fastText, Grave 외(2018) cc.ko.300, Chen 외(2024) bge-m3, Vaswani 외(2017) 어텐션.',
      '예시 단어는 어떤 히든 워드 게임에서도 숨길 단어로 쓰이지 않는 단어로만 골랐어요.',
    ],
  },
  en: {
    meta: {
      title: 'What building Hidden Word taught us — words as vectors, similarity as angles | Making of',
      description: 'Where do Hidden Word’s similarity numbers come from? Embeddings that turn words into vectors of hundreds of numbers, cosine similarity that measures angles instead of distance, fastText versus bge-m3, and why opposites come out close — worked through with the game’s own vectors.',
      keywords: ['Hidden Word', 'word embeddings', 'cosine similarity', 'word2vec', 'fastText', 'bge-m3', 'semantic similarity', 'Semantle', 'making of'],
    },
    title: 'What building Hidden Word taught us',
    lead: 'Turn words into numbers and “similar” becomes an angle.',
    intro: [
      'Hidden Word is a game of hiding a word and trading hints. Each hint gets a number for how close it is to the hidden word. Nobody typed those numbers in one by one: they come from turning words into **vectors** (lists of hundreds of numbers) and measuring the **angles** between them.',
      'This note is about what is underneath: how a word becomes a vector, why angle rather than distance, how such vectors are learned, and why some numbers make people say “why is *that* close?”. Every example is computed from vectors that are really in the game’s data, using words that are well away from any word the games hide.',
    ],
    summary: 'Embeddings, cosine similarity as an angle, fastText versus bge-m3 and why opposites are close — explained with Hidden Word’s own vectors.',
    sections: [
      {
        id: 'engine',
        title: 'Where Hidden Word’s numbers come from',
        blocks: [
          { type: 'p', text: 'First, what our engine actually does. **No AI model runs during a game.** The numbers are read from tables computed beforehand and loaded into the database. Building them goes like this.' },
          { type: 'steps', items: [
            { title: 'Two or three vectors per word', body: 'For about 30,000 nouns we keep a **fastText** vector (cc.ko.300, 300 dimensions) and a **bge-m3** vector (1,024 dimensions). The expanded edition adds a Korean retrieval model, **KURE-v2** (768 dimensions). All three are public models, used as downloaded.' },
            { title: 'Cosine per model', body: 'Cosine similarity between the hidden word and every other word, for each model.' },
            { title: 'Put them on one scale, then mix', body: 'Each model has its own idea of how similar two unrelated words are (more below), so each cosine is standardised (a z-score) by the mean and spread over random word pairs, then weighted and added: fastText 0.4, bge-m3 0.6 in the basic edition.' },
            { title: 'Rank, then %', body: 'The blended score ranks the word among about 34,000 reference nouns, and that rank is turned into the % on screen. So the number is not a probability; it is **“how many places from the top”, rewritten**.' },
            { title: 'Where people step in', body: 'Model rankings and human intuition disagree in places, so hand-checked association lists and word relations from the National Institute of Korean Language’s Urimalsaem dictionary (synonyms, broader terms…) come before the model score. This note is about **the model side**.' },
          ] },
          { type: 'figure', wide: true, node: <Formula note="One pair’s blended score in the basic edition. 0.128 and 0.085 are the mean and spread of fastText cosines over random word pairs; 0.389 and 0.066 the same for bge-m3.">{Z}</Formula> },
          { type: 'p', text: 'The AI opponent (MORA) does not look at the score table either. It was built to pick the word that best fits the hints shown, from the embeddings’ sense of meaning alone — reasoning from meaning, under the same conditions as a person.' },
        ],
      },
      {
        id: 'vectors',
        title: 'How a word becomes a vector',
        blocks: [
          { type: 'p', text: 'It starts from a 1950s linguistics line: **“you shall know a word by the company it keeps”** (the distributional hypothesis). Someone who has never heard “ebb tide” can work it out from “the mudflats showed at ebb tide” and “flood and ebb tide twice a day”. Words that turn up in similar places tend to mean similar things.' },
          { type: 'p', text: 'Embeddings do this with numbers. Every word gets a vector of a few hundred numbers, and the vectors are nudged so that **words seen in similar contexts point in similar directions**. After billions of sentences, directions such as “royalty” or “finance” appear in the space on their own, though nobody ever named them.' },
          { type: 'p', text: 'Below are twelve words whose vectors really are in the game’s data, squashed from 1,024 dimensions onto a 2-D map. Tap words to see the numbers between any two.' },
          { type: 'figure', wide: true, node: space('en') },
        ],
      },
      {
        id: 'cosine',
        title: 'Angle, not distance',
        blocks: [
          { type: 'figure', wide: true, node: <Formula note="The dot product of two vectors divided by the product of their lengths: 1 for the same direction, 0 at a right angle, −1 for opposite directions.">{COS}</Formula> },
          { type: 'p', text: 'Why the angle rather than the distance between two points? Because a vector’s **length** carries things other than meaning. Frequent and rare words get updated a different number of times during training and end up with different lengths; two words pointing the same way can still be far apart. Dividing the lengths out leaves only the **direction** — which contexts the word appears in.' },
          { type: 'h3', text: 'In high dimensions, almost any two vectors are nearly at right angles' },
          { type: 'p', text: 'Pick two random directions in 3-D and the angle could be anything. As the dimension grows, something odd happens: two random unit vectors in 300 dimensions almost always have a cosine near 0 — **nearly perpendicular** — because the spread shrinks like 1/√d.' },
          { type: 'figure', wide: true, node: <Formula note="Approximate distribution of the cosine of two random unit vectors in d dimensions. Drawing 2,000 pairs in 300 dimensions gave a standard deviation of 0.057.">{ORTHO}</Formula> },
          { type: 'p', text: 'So in high dimensions a cosine of 0.3 is already hard to explain by chance. Real word vectors, though, do not follow the theory. Twenty thousand random pairs from the game’s 30,000 words:' },
          { type: 'table', caption: 'Cosine of two unrelated words (20,000 random pairs)', head: ['', 'Mean', 'Std. dev.'], rows: [
            ['Random 300-d vectors (theory)', '0', '0.058'],
            ['fastText cc.ko.300', '0.131', '0.085'],
            ['bge-m3', '0.389', '0.066'],
          ] },
          { type: 'p', text: 'Real vectors do not spread evenly but crowd into one cone (**anisotropy**), so even unrelated words score about 0.39 in bge-m3. A cosine of 0.5 is very close for fastText and unremarkable for bge-m3. That is why Hidden Word **standardises by the random-pair mean and spread** before mixing: you can only add models on the scale of “how many standard deviations above usual”, not raw cosines.' },
          { type: 'callout', tone: 'tip', title: 'Work it out: 왕 (king) · 왕자 (prince)', text: 'fastText cosine 0.46 → (0.46 − 0.128) ÷ 0.085 ≈ **+3.9σ**. bge-m3 cosine 0.83 → (0.83 − 0.389) ÷ 0.066 ≈ **+6.7σ**. Mixed: 0.4 × 3.9 + 0.6 × 6.7 ≈ **5.6**. Tap 왕 and 왕자 in the calculator above for the same number.' },
        ],
      },
      {
        id: 'training',
        title: 'How such vectors are learned',
        blocks: [
          { type: 'h3', text: 'word2vec and fastText: guess the neighbours' },
          { type: 'p', text: 'The best-known method is 2013’s word2vec. Take a word w in a sentence; words within a few places (c) are “real neighbours”, words drawn at random from the dictionary (n) are “fake”. Nudge the vectors so dot products with real neighbours grow and with fake ones shrink.' },
          { type: 'figure', wide: true, node: <Formula note="The skip-gram negative-sampling objective for one word (to be made large). σ squashes to 0–1; v is the word vector, u a neighbour vector. This is the general idea; the cc.ko.300 vectors we use were trained with the related CBOW variant.">{SGNS}</Formula> },
          { type: 'p', text: 'fastText adds **pieces of words**: a word’s vector is the sum of vectors for the word and its character n-grams. That suits Korean, where one noun appears as 은행에서, 은행이, 은행권 and so on, and it can build a vector for a word it never saw. The flip side is that words sharing letters can look close despite different meanings, so Hidden Word stops the meaning-model score from exceeding the context score for words that merely share syllables.' },
          { type: 'h3', text: 'bge-m3: feed a word to a model that reads sentences' },
          { type: 'p', text: 'bge-m3 is a different kind: a transformer **built for search**, trained so that a question lands near the passage that answers it. We give it a single word and use the 1,024-dimensional vector it returns. fastText is good at “words used together”; bge-m3 at “words that mean alike” or “words of the same kind”. That is why we mix them.' },
          { type: 'h3', text: 'LLMs do the same thing, much bigger' },
          { type: 'p', text: 'Large language models start the same way — their first layer is an embedding table. The differences are the training goal and context. An LLM learns from one task: predicting the next token.' },
          { type: 'figure', wide: true, node: <Formula note="From a state h built by reading the previous tokens, choose the next token’s probability. Training makes the log of this probability large.">{NEXT}</Formula> },
          { type: 'p', text: 'And it reads context with **attention**: each token looks at all the others, weighs what matters to it right now, and gathers information accordingly. So the vectors inside an LLM **change with context**: 은행 in “I put money in the bank” and 은행 in “the ginkgo turned yellow” become different vectors.' },
          { type: 'figure', wide: true, node: <Formula note="Q (queries), K (keys) and V (values) are three vectors made from the same tokens. Where to look is decided by Q·K — the same family of calculation as the cosine.">{ATTN}</Formula> },
          { type: 'p', text: 'LLMs read **tokens**, not words: a vocabulary of frequent character runs, so 먹었습니다 (“ate”, polite) may split into 먹 + 었 + 습니다. With Korean’s many particles and endings this splitting matters a lot. Hidden Word handles nouns only, with one vector per word and no context. That is both the game’s strength and its limit.' },
        ],
      },
      {
        id: 'feels-wrong',
        title: 'Why “why is that close?”',
        blocks: [
          { type: 'p', text: 'It is the thing players say most. Mostly it happens not because the model is wrong, but because what it measures is **“turns up in the same contexts”**, not “means the same”. Three cases from the game’s own vectors (rank among about 30,000 words):' },
          { type: 'table', caption: 'How close one word is to another (rank among ~30,000 words, 2026-12-03)', head: ['Pair', 'fastText', 'bge-m3', 'Blend'], rows: [
            ['밀물 → 썰물 (flood → ebb tide; opposites)', '1st', '29th', '**1st**'],
            ['남자 → 여자 (man → woman; a pair)', '1st', '1,480th', '5th'],
            ['왕 → 백성 (king → the people; association)', '33rd', '4,114th', '169th'],
            ['왕 → 왕관 (king → crown; association)', '62nd', '19th', '13th'],
            ['왕 → 여왕 (king → queen)', '17th', '44th', '30th'],
          ] },
          { type: 'list', items: [
            '**Opposites are close.** Flood and ebb tide appear in almost identical sentences that differ by one word, so context-trained vectors make opposites near neighbours. Even in the blend, ebb is flood’s nearest word. That is why a hidden word’s opposite can score high.',
            '**Association is not meaning.** King and “the people” do not mean alike but share stories. fastText (context) puts them 33rd; bge-m3 (meaning) 4,114th. The two models really are looking at different things.',
            '**The common sense wins.** 은행 means both “bank” and “ginkgo”. Its eight nearest neighbours in both models are all about money — finance, banking, deposits. Nothing about ginkgo nuts. One vector per word means the more frequent sense owns its direction.',
          ] },
          { type: 'callout', tone: 'note', title: 'king − man + woman = ?', text: 'The famous embedding trick. With the game’s vectors, **queen comes 4th** in bge-m3 (cosine 0.63) and 12th in fastText. Not first as in the textbook, but 4th out of 30,000 means a “gender” direction really is in there.' },
        ],
      },
      {
        id: 'limits',
        title: 'Honest limits',
        blocks: [
          { type: 'list', items: [
            '**Not the same as people.** The rank correlation (Spearman ρ) between model rankings and human-graded pairs was 0.67–0.70 on our designed test set and about 0.31 on hints players really typed. That is why hand-checked lists come before the model.',
            '**One word, one vector.** Senses of a word with several meanings blur together and lean toward the common one.',
            '**Learned from the web.** The models learned from internet text, so its slants and slang come along.',
            '**The % is not a probability.** It is a rank rewritten to read nicely: 96% versus 95% means “a little closer”, not “1% more likely the answer”.',
            '**The map is rough.** The 2-D map keeps 40% of the information; every real calculation uses the full dimensions.',
          ] },
        ],
      },
    ],
    sources: [
      '`scripts/hidden-word/README.md`, `score_lib.py` (models, standardising and weights, ranking), `supabase/migrations/20271126000000_hidden_word.sql` (play only reads tables)',
      'Example numbers: `scripts/devlog/hidden-word-toy.py` (reads the game DB’s word vectors read-only, 2026-12-03). Ranks are among the ~30,000 words that have vectors, which differs slightly from the reference noun list behind the on-screen %.',
      'Evaluation figures (Spearman ρ): the model-evaluation table in `scripts/hidden-word/README.md`.',
      'Background: Mikolov et al. (2013) word2vec, Bojanowski et al. (2017) fastText, Grave et al. (2018) cc.ko.300, Chen et al. (2024) bge-m3, Vaswani et al. (2017) attention.',
      'The example words were chosen from words that no Hidden Word game hides.',
    ],
  },
};

export default article;
