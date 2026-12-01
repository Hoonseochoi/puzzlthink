// What players see of 초이스 홀덤's seven regulars: a first impression at the table, table talk, and (on the result
// screen) how each one really plays — its split, its take and its tell. The talk leaks strength in each persona's own
// way about three times in four, so a player who listens can read it; the rest of the time it says anything.
import type { ChPersonaId } from '@/lib/choiceHoldemAi';

export type TalkEvent = 'raise' | 'allin' | 'call' | 'check' | 'fold' | 'split' | 'take' | 'win' | 'lose' | 'carry' | 'hello';
export type Strength = 'strong' | 'mid' | 'weak';
type Lines = Partial<Record<TalkEvent, Partial<Record<Strength | 'any', string[]>>>>;
type PersonaCopy = { blurb: string; style: string; cut: string; take: string; tell: string; talk: Lines };

const KO: Record<ChPersonaId, PersonaCopy> = {
  sem: {
    blurb: '안경 너머로 남은 카드를 센다',
    style: '계산가 · 보이는 카드로 정확한 확률을 세고, 상대가 건 칩으로 손패를 좁혀요',
    cut: '상대가 무엇을 들었을 때 어느 카드를 가져갈지까지 계산해, 손해가 가장 적은 쪽을 보여 줘요',
    take: '두 장의 기댓값을 비교하고, 당신이 전에 무엇을 숨겼는지도 기억해요',
    tell: '없음 — 늘 숫자만 말해요. 숫자는 진짜 확률이 아니에요',
    talk: {
      hello: { any: ['남은 카드는 열여섯 장. 시작하죠.'] },
      raise: { any: ['기댓값이 양수예요.', '계산대로 갑니다.', '숫자가 그렇다네요.'] },
      allin: { any: ['분산을 받아들이죠.'] },
      call: { any: ['가격이 맞아요.'] },
      fold: { any: ['이번 판은 음수예요.'] },
      split: { any: ['어느 쪽이든 계산해 뒀어요.'] },
      take: { any: ['이쪽이 0.04 높아요.'] },
      win: { any: ['예상 범위 안이에요.'] },
      lose: { any: ['분산이에요.'] },
      carry: { any: ['정확히 반반이었네요.'] },
    },
  },
  bawi: {
    blurb: '움직이지 않는다. 움직이면 이유가 있다',
    style: '바위 · 좋은 패가 아니면 접고, 걸 때는 크게 걸어요',
    cut: '원하는 카드는 뒷면에 숨기고, 덜 필요한 카드를 앞면으로 보여 줘요 (정직한 편)',
    take: '애매하면 확실한 앞면 카드를 가져가요',
    tell: '강할 때만 입을 열어요. 조용하면 약한 패',
    talk: {
      hello: { any: ['…'] },
      raise: { strong: ['…간다.', '받아.'], mid: ['…'], weak: [] },
      allin: { strong: ['전부.'], any: ['…전부.'] },
      call: { strong: ['…'], any: [] },
      fold: { any: ['…'] },
      split: { any: ['골라.'] },
      take: { any: ['이걸로.'] },
      win: { any: ['…그렇지.'] },
      lose: { any: ['…'] },
    },
  },
  bulssi: {
    blurb: '판돈이 커질수록 눈이 빛난다',
    style: '불도저 · 칩이 많을수록 세게 밀고, 큰 금액을 좋아해요',
    cut: '큰 숫자를 앞면에 놓고 "가져갈 수 있으면 가져가 봐" 해요',
    take: '확률이 비슷하면 크게 터질 수 있는 쪽(트리플 이상)을 가져가요',
    tell: '약할수록 목소리가 커져요',
    talk: {
      hello: { any: ['오늘 칩 좀 태워 볼까!'] },
      raise: { weak: ['가 보자고!!', '쫄았어? 쫄았지!!'], mid: ['더 올려!'], strong: ['받아 봐.', '따라와.'] },
      allin: { weak: ['다 걸어!! 전부!!'], strong: ['올인. 진심이야.'], any: ['올인이다!'] },
      call: { any: ['콜! 그 정도야?'] },
      check: { any: ['일단 본다.'] },
      fold: { any: ['칫, 다음 판에 두 배로 간다.'] },
      split: { any: ['큰 거 보여 줄게. 가져가 봐!'] },
      take: { any: ['크게 가는 쪽!'] },
      win: { any: ['이게 불씨지!'] },
      lose: { any: ['아직 안 꺼졌어!'] },
      carry: { any: ['판돈이 더 커졌다!'] },
    },
  },
  yeou: {
    blurb: '웃는 얼굴로 거짓말을 한다',
    style: '여우 · 약할 때 강한 척, 강할 때 약한 척하는 블러퍼예요',
    cut: '자기가 원하는 카드를 일부러 앞면에 보여 줘요. "좋은 건 숨겼겠지"라는 생각을 노려요',
    take: '앞면 카드는 미끼라고 의심해서, 애매하면 뒷면을 가져가요',
    tell: '"진짜"라고 말할 때가 가짜예요',
    talk: {
      hello: { any: ['어머, 오늘 운 좋아 보이네요?'] },
      raise: { weak: ['이번엔 진짜예요~', '진짜 좋은 패라니까요?'], strong: ['음… 애매한데 그냥 걸게요.', '별로지만 재미로요.'], mid: ['궁금하면 따라와요.'] },
      allin: { weak: ['이건 진짜, 진짜예요!'], strong: ['어쩌다 보니 올인이네요?'], any: ['올인~'] },
      call: { any: ['궁금해서 봐야겠어요.'] },
      check: { any: ['천천히 가요.'] },
      fold: { any: ['양보할게요, 이번만.'] },
      split: { any: ['어느 게 좋은 카드일까요~?'] },
      take: { any: ['보여 준 건 미끼죠?'] },
      win: { any: ['연기 어땠어요?'] },
      lose: { any: ['들켰네~'] },
      carry: { any: ['우리 통했나 봐요.'] },
    },
  },
  geomi: {
    blurb: '거미줄은 천천히 친다',
    style: '거미 · 강한 패를 콜로 숨겼다가(슬로플레이) 2차 베팅에서 덮쳐요',
    cut: '상대 보드에 맞아 보이는 카드를 미끼로 보여 줘요. 가져가도 이길 수 있을 때',
    take: '애매하면 선이 원할 만한 카드를 빼앗아요',
    tell: '엄살을 부리면 강한 패',
    talk: {
      hello: { any: ['천천히 해요. 시간은 많으니까.'] },
      raise: { strong: ['아… 이거 별로인데…', '어쩔 수 없이 올려요…'], weak: ['한번 올려 봐요.'], mid: ['조금만요.'] },
      allin: { strong: ['망했다… 그냥 다 걸래요…'], any: ['걸려들었네.'] },
      call: { strong: ['아 무서운데… 콜.'], any: ['따라가 볼게요.'] },
      check: { strong: ['저는 약해서…'], any: ['넘길게요.'] },
      fold: { any: ['줄이 끊어졌네요.'] },
      split: { any: ['마음에 드는 걸로 가져가요.'] },
      take: { any: ['그건 당신이 원하던 카드죠.'] },
      win: { any: ['걸려들었네요.'] },
      lose: { any: ['다음 줄을 칠게요.'] },
    },
  },
  kong: {
    blurb: '카드만 보면 신이 난다',
    style: '콩 · 웬만하면 따라가는 콜링 스테이션이에요',
    cut: '두 장 중 아무거나 앞면으로 둬요',
    take: '앞면 카드가 손패나 보드와 짝이 맞으면 가져가요',
    tell: '표정에 다 보여요. 신나면 강한 패, 한숨이면 약한 패',
    talk: {
      hello: { any: ['안녕하세요! 저 카드 좋아해요!'] },
      raise: { strong: ['헤헤, 좋다!', '이번 판 느낌 좋아요!'], any: ['올려 볼까요?'] },
      allin: { any: ['다 걸어요! 헤헤!'] },
      call: { strong: ['콜! 신난다!'], weak: ['으음… 그래도 콜.'], any: ['따라갈래요!'] },
      check: { weak: ['으음…'], any: ['넘어가요~'] },
      fold: { any: ['에이, 이번엔 안 되겠다.'] },
      split: { any: ['아무거나 가져가세요!'] },
      take: { any: ['짝 맞는 거!'] },
      win: { any: ['와아! 이겼다!'] },
      lose: { any: ['에잇, 다음 판!'] },
    },
  },
  bangul: {
    blurb: '겁이 많아서 조심스럽다',
    style: '방울 · 겁이 많아 자주 접고, 확신이 있을 때만 걸어요',
    cut: '늘 작은 숫자를 앞면으로 보여 줘요',
    take: '모르는 카드는 무서워서, 거의 늘 앞면 카드를 가져가요',
    tell: '떨리는 목소리는 약한 패',
    talk: {
      hello: { any: ['자, 잘 부탁드려요…'] },
      raise: { strong: ['이, 이번엔 걸게요!'], weak: ['히익… 그, 그래도 올려요…'], any: ['조금만요…'] },
      allin: { any: ['눈 감고… 올인!'] },
      call: { weak: ['따, 따라갈게요…'], any: ['콜이요.'] },
      check: { any: ['저는 그냥…'] },
      fold: { any: ['무서워서 접을래요…'] },
      split: { any: ['작은 거 보여 드릴게요.'] },
      take: { any: ['보이는 걸로 할게요…'] },
      win: { any: ['헉, 이겼어요?'] },
      lose: { any: ['역시 무서웠어…'] },
    },
  },
};

const EN: Record<ChPersonaId, PersonaCopy> = {
  sem: {
    blurb: 'Counts the unseen cards behind round glasses', style: 'The Calculator · counts exact odds and narrows your hand from your bets',
    cut: 'Works out which card you would take with each possible hand and shows the one that costs it least',
    take: 'Compares both cards’ expected value, and remembers what you hid before', tell: 'None — it only ever says numbers, and they are not its real odds',
    talk: { hello: { any: ['Sixteen unseen cards. Shall we?'] }, raise: { any: ['Positive expectation.', 'As calculated.'] }, allin: { any: ['Accepting the variance.'] }, call: { any: ['The price is right.'] }, fold: { any: ['Negative this time.'] }, split: { any: ['I have both cases worked out.'] }, take: { any: ['This one is 0.04 higher.'] }, win: { any: ['Within expectation.'] }, lose: { any: ['Variance.'] }, carry: { any: ['Exactly even.'] } },
  },
  bawi: {
    blurb: 'Does not move. When it moves, there is a reason', style: 'The Rock · folds anything but good hands, bets big when it bets',
    cut: 'Hides the card it wants and shows the one it needs less (honest)', take: 'When in doubt, the sure face-up card', tell: 'Speaks only when strong. Silence means weak',
    talk: { hello: { any: ['…'] }, raise: { strong: ['…Going.', 'Take it.'], mid: ['…'], weak: [] }, allin: { strong: ['Everything.'], any: ['…Everything.'] }, call: { strong: ['…'], any: [] }, fold: { any: ['…'] }, split: { any: ['Choose.'] }, take: { any: ['This one.'] }, win: { any: ['…Right.'] }, lose: { any: ['…'] } },
  },
  bulssi: {
    blurb: 'Eyes light up as the pot grows', style: 'The Bulldozer · pushes harder the more chips it has; loves big amounts',
    cut: 'Shows the bigger number: take it if you dare', take: 'When close, the card that can explode (trips or better)', tell: 'The weaker the hand, the louder the voice',
    talk: { hello: { any: ['Let’s burn some chips!'] }, raise: { weak: ['Let’s GO!!', 'Scared? You’re scared!!'], mid: ['Higher!'], strong: ['Take it.', 'Follow me.'] }, allin: { weak: ['ALL OF IT!!'], strong: ['All in. I mean it.'], any: ['All in!'] }, call: { any: ['Call! That all?'] }, check: { any: ['I’ll look.'] }, fold: { any: ['Tch. Double next time.'] }, split: { any: ['Here’s a big one. Take it!'] }, take: { any: ['The big side!'] }, win: { any: ['That’s the spark!'] }, lose: { any: ['Not out yet!'] }, carry: { any: ['Bigger pot!'] } },
  },
  yeou: {
    blurb: 'Lies with a smile', style: 'The Fox · plays weak as strong and strong as weak',
    cut: 'Shows the card it wants on purpose, betting you think the good one is hidden', take: 'Suspects the face-up card is bait; when close, takes the hidden one', tell: 'When it says "for real", it isn’t',
    talk: { hello: { any: ['Oh, you look lucky tonight?'] }, raise: { weak: ['This one’s for real~', 'Really good hand, honest!'], strong: ['Hmm… meh, I’ll bet anyway.', 'Not great, just for fun.'], mid: ['Curious? Follow me.'] }, allin: { weak: ['For real, for real!'], strong: ['Oops, all in?'], any: ['All in~'] }, call: { any: ['I have to see this.'] }, check: { any: ['Slowly now.'] }, fold: { any: ['I’ll let you have it. Once.'] }, split: { any: ['Which one is the good card~?'] }, take: { any: ['The face-up one is bait, right?'] }, win: { any: ['How was my acting?'] }, lose: { any: ['Caught me~'] }, carry: { any: ['Great minds.'] } },
  },
  geomi: {
    blurb: 'Spins its web slowly', style: 'The Spider · hides strong hands with calls, then pounces on the second bet',
    cut: 'Baits with a card that seems to fit your board, when it wins even if you take it', take: 'When close, steals the card the splitter wanted', tell: 'Moaning means strong',
    talk: { hello: { any: ['Take your time. We have all night.'] }, raise: { strong: ['Ugh… this is bad…', 'I have to raise, sadly…'], weak: ['Let me raise.'], mid: ['Just a little.'] }, allin: { strong: ['It’s over… all in, I guess…'], any: ['Caught.'] }, call: { strong: ['So scary… call.'], any: ['I’ll follow.'] }, check: { strong: ['I’m weak, so…'], any: ['Pass.'] }, fold: { any: ['The thread snapped.'] }, split: { any: ['Take the one you like.'] }, take: { any: ['That’s the one you wanted.'] }, win: { any: ['Caught in the web.'] }, lose: { any: ['I’ll spin another.'] } },
  },
  kong: {
    blurb: 'Gets excited by any card', style: 'Kong · a calling station: follows almost anything',
    cut: 'Puts either card face up', take: 'Takes the face-up card when it pairs its hand or the board', tell: 'It is all on its face: excited is strong, a sigh is weak',
    talk: { hello: { any: ['Hi! I love cards!'] }, raise: { strong: ['Hehe, nice!', 'Good feeling!'], any: ['Raise?'] }, allin: { any: ['All in! Hehe!'] }, call: { strong: ['Call! Fun!'], weak: ['Hmm… call anyway.'], any: ['I’ll follow!'] }, check: { weak: ['Hmm…'], any: ['Next~'] }, fold: { any: ['Nope, not this one.'] }, split: { any: ['Take any!'] }, take: { any: ['The matching one!'] }, win: { any: ['Yay! I won!'] }, lose: { any: ['Argh, next one!'] } },
  },
  bangul: {
    blurb: 'Timid, and careful about it', style: 'Bangul · scared, folds often and bets only when sure',
    cut: 'Always shows the smaller number', take: 'The unknown is scary: almost always the face-up card', tell: 'A shaky voice is a weak hand',
    talk: { hello: { any: ['P-please go easy on me…'] }, raise: { strong: ['Th-this time I bet!'], weak: ['Eek… r-raise anyway…'], any: ['Just a little…'] }, allin: { any: ['Eyes shut… all in!'] }, call: { weak: ['I-I’ll follow…'], any: ['Call.'] }, check: { any: ['I’ll just…'] }, fold: { any: ['Too scary, fold…'] }, split: { any: ['I’ll show the small one.'] }, take: { any: ['The one I can see…'] }, win: { any: ['Wait, I won?'] }, lose: { any: ['I knew it was scary…'] } },
  },
};

export const personaCopy = (id: ChPersonaId, locale: string): PersonaCopy => (locale === 'en' ? EN : KO)[id];

/**
 * A line for this moment, or null. The strength-specific line comes three times in four (the tell); otherwise any
 * line of the event. Betting talk comes about half the time; splits, all-ins and the end of a round always talk.
 */
export function talkLine(id: ChPersonaId, locale: string, event: TalkEvent, strength: Strength, rand: () => number): string | null {
  const lines = personaCopy(id, locale).talk[event];
  if (!lines) return null;
  const always = event === 'allin' || event === 'split' || event === 'hello' || event === 'win' || event === 'lose' || event === 'carry';
  if (!always && rand() > 0.55) return null;
  const own = lines[strength];
  if (own && rand() < 0.75) return own.length ? own[Math.floor(rand() * own.length)] : null; // an empty list: silent (바위)
  const any = lines.any ?? Object.values(lines).flat();
  return any && any.length ? any[Math.floor(rand() * any.length)] : null;
}
