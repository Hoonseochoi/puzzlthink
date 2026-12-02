"use client";

// 초이스 홀덤's tutorial: a scripted round played with taps (raise, split the two cards, go all in, the showdown),
// opened by itself on the first visit; and the entry screen's four steps.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, X } from 'lucide-react';
import InlineSteps from '@/components/ui/InlineSteps';
import { chHand } from '@/lib/choiceHoldem';
import { chOdds, equityOf, unseenCounts } from '@/lib/choiceHoldemOdds';
import { MODAL, MODAL_BACKDROP, MODAL_CLOSE } from '../ui/gameUi';
import { ChCard, Chip, PersonaStone } from './ChArt';
import { CH_ROOT_STYLE, chCopy } from './copy';

const KEY = 'puzzlthink_choice_holdem_tutorial';

/** Opens the tutorial on the first game in this browser; `show()` opens it again. */
export function useChTutorial() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => { try { if (!localStorage.getItem(KEY)) setOpen(true); } catch { /* optional */ } }, 500);
    return () => window.clearTimeout(id);
  }, []);
  const close = useCallback(() => { setOpen(false); try { localStorage.setItem(KEY, '1'); } catch { /* optional */ } }, []);
  return { open, close, show: () => setOpen(true) };
}
export const CH_TUTORIAL_KEY = KEY;

// The scripted round: shared 4·4·2, my card 2 (two pair already), the split deals me 4 and 1.
const SHARED = [4, 4, 2];
const MINE = 2;
const SPLIT = [4, 1];
const THEIRS = 3;

const STEPS = {
  ko: [
    { title: '1. 카드 받기', body: '공유 카드 3장은 두 사람이 함께 써요. 내 개인 카드 2와 합치면 벌써 4·4·2·2, 투페어예요. 개인 카드는 한 장 더 받아요.', act: '다음' },
    { title: '2. 1차 베팅', body: '선(나)부터 콜·레이즈·폴드. 칩이 같을 때의 콜은 체크예요. 투페어면 좋은 출발, 레이즈를 눌러 보세요.', act: '레이즈 3' },
    { title: '3. 카드 선택 — 내가 나눠요', body: '선은 카드 두 장을 받아요: 4와 1. 4를 가지면 풀하우스(4·4·4·2·2)! 하지만 4를 앞면에 두면 상대가 가져가요. 4는 숨기고, 1을 눌러 앞면으로 보여 주세요.', act: '' },
    { title: '4. 상대가 골라요', body: '상대가 앞면 1을 가져갔어요. 남은 뒷면 4가 내 카드 — 풀하우스 완성! 나는 상대 카드 하나(1)를 알고, 상대는 내 두 번째 카드를 몰라요.', act: '다음' },
    { title: '5. 2차 베팅', body: '확률 패널이 보이는 카드만으로 센 승률을 알려 줘요. 이 정도면 올인할 때예요.', act: '올인' },
    { title: '6. 쇼다운', body: '상대는 3·1 + 공유 4·4·2로 원페어 4. 내 풀하우스가 이겨요. 같은 족보면 숫자가 높은 쪽, 그다음 족보에 안 쓴 개인 카드가 높은 쪽이 이기고, 모두 같으면 판돈이 다음 판으로 이월돼요.', act: '다음' },
    { title: '준비 끝!', body: '기본 베팅은 1칩에서 10라운드마다 1칩씩 올라요. 낼 칩이 없으면 져요. 단골 일곱 명의 버릇은 경기가 끝나면 공개돼요 — 그 전에 읽어 내 보세요.', act: '자리에 앉기' },
  ],
  en: [
    { title: '1. The deal', body: 'Both players use the three shared cards. With your private 2 you already hold 4·4·2·2, two pair. One more private card is coming.', act: 'Next' },
    { title: '2. First bet', body: 'From the first player (you): call, raise or fold. With equal bets a call is a check. Two pair is a good start: press raise.', act: 'Raise to 3' },
    { title: '3. The split — you split', body: 'The first player is dealt two cards: a 4 and a 1. The 4 makes a full house (4·4·4·2·2)! But show it and they will take it. Keep the 4 hidden: tap the 1 to show it face up.', act: '' },
    { title: '4. They choose', body: 'They took the face-up 1. The face-down 4 is yours — full house! You know one of their cards (the 1); they do not know your second card.', act: 'Next' },
    { title: '5. Second bet', body: 'The odds panel counts your chances from the cards you can see. This is the moment to go all in.', act: 'All in' },
    { title: '6. Showdown', body: 'They have 3·1 with the shared 4·4·2: a pair of 4s. Your full house wins. Equal hands go to the higher numbers, then the higher unused private card; if all is equal the pot carries over.', act: 'Next' },
    { title: 'Ready!', body: 'The ante starts at 1 and rises by 1 every ten rounds. Out of chips for it, you lose. The seven regulars’ habits are revealed after each match — read them before that.', act: 'Take a seat' },
  ],
};

export function ChTutorial({ locale, onClose }: { locale: string; onClose: () => void }) {
  const en = locale === 'en';
  const t = chCopy(locale);
  const steps = STEPS[en ? 'en' : 'ko'];
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const step = steps[i];
  const pot = i <= 1 ? 2 : i <= 4 ? 6 : 40;
  const myChips = i <= 1 ? 19 : i <= 4 ? 17 : 40;
  const myCards = i >= 3 ? [MINE, 4] : [MINE];
  const theirShown = i >= 5;
  const odds = useMemo(() => {
    // The real odds for this moment, from the cards I can see.
    if (i === 2) return SPLIT.map((c, k) => equityOf(chOdds({ shared: SHARED, mine: [MINE, c], mineMore: 0, oppKnown: [SPLIT[1 - k]], oppMore: 1, unseen: unseenCounts([...SHARED, MINE, ...SPLIT]) })));
    if (i === 3 || i === 4) return [equityOf(chOdds({ shared: SHARED, mine: [MINE, 4], mineMore: 0, oppKnown: [1], oppMore: 1, unseen: unseenCounts([...SHARED, MINE, ...SPLIT]) }))];
    if (i <= 1) return [equityOf(chOdds({ shared: SHARED, mine: [MINE], mineMore: 1, oppKnown: [], oppMore: 2, unseen: unseenCounts([...SHARED, MINE]) }))];
    return null;
  }, [i]);
  const next = () => { if (i + 1 >= steps.length) onClose(); else setI(i + 1); };
  const myHand = myCards.length === 2 ? chHand(myCards, SHARED) : null;
  const theirHand = chHand([THEIRS, 1], SHARED);

  return (
    <div className={`${MODAL_BACKDROP} !z-[85]`} style={CH_ROOT_STYLE}>
      <div className={`${MODAL} max-h-[94vh] max-w-md overflow-y-auto text-white`}>
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className="font-mono text-[10px] font-bold tracking-[0.25em] text-(--accent)">{t.tutorial.toUpperCase()} · {i + 1}/{steps.length}</p>
        {/* the mini table */}
        <div className="mt-3 rounded-[20px] border border-(--accent)/20 bg-[radial-gradient(ellipse_at_50%_35%,#18483f_0%,#0f2b2a_60%,#0a1517_100%)] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2"><PersonaStone id="kong" size={30} mood={i >= 5 ? 'sad' : 'idle'} /><b className="text-xs" style={{ color: '#7fd67a' }}>{en ? 'KONG' : '콩'}</b></span>
            <span className="flex gap-1">
              <ChCard v={THEIRS} up={theirShown} size="xs" />
              {i >= 3 && <ChCard v={1} up size="xs" />}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-center gap-1.5 font-mono text-lg font-black text-[#ffd36b]"><Chip size={16} />{pot}</div>
          <div className="mt-1.5 flex justify-center gap-1.5">{SHARED.map((v, k) => <ChCard key={k} v={v} size="md" delay={k * 0.15} />)}</div>
          {i === 2 && (
            <div className="mt-3 flex justify-center gap-4">
              {SPLIT.map((v, k) => (
                <button key={k} type="button" onClick={() => setPick(k)} className="flex flex-col items-center gap-1">
                  <motion.span animate={{ y: pick === k ? -6 : 0 }}><ChCard v={v} size="md" glow={pick === k ? '#4fe3c1' : v === 1 ? 'rgba(255,255,255,.4)' : undefined} /></motion.span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${pick === k ? 'bg-(--accent) text-(--accent-ink)' : 'bg-white/10 text-white/60'}`}>{pick === null ? '?' : pick === k ? t.faceUp : t.faceDown}</span>
                  {odds && <span className="font-mono text-[10px] font-bold text-white/55">{t.oddsWin} {Math.round(odds[k] * 100)}%</span>}
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-end justify-between">
            <span className="flex gap-1">{myCards.map((v, k) => <ChCard key={k} v={v} size="md" glow={i >= 5 ? '#ffd36b' : undefined} />)}</span>
            <span className="text-right">
              <span className="block text-[11px] font-black text-white">{myHand ? t.handName(myHand.cat, myHand.nums) : t.handName('twoPair', [4, 2])}</span>
              <span className="mt-0.5 flex items-center justify-end gap-1 font-mono text-sm font-black text-[#ffd36b]"><Chip size={13} />{myChips}</span>
            </span>
          </div>
          {odds && i !== 2 && <p className="mt-2 text-center font-mono text-[11px] font-bold text-(--accent)">{t.odds} · {t.oddsWin} {Math.round(odds[0] * 100)}%</p>}
          {i >= 5 && <p className="mt-2 text-center text-[11px] font-black text-[#cdb6ff]">{en ? 'KONG' : '콩'}: {t.handName(theirHand.cat, theirHand.nums)}</p>}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 text-left">
            <h3 className="text-lg font-black">{step.title}</h3>
            <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-white/70">{step.body}</p>
          </motion.div>
        </AnimatePresence>
        {i === 2 ? (
          <button type="button" disabled={pick !== 1} onClick={next} className="mt-4 h-12 w-full rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink) disabled:opacity-30">
            {pick === 0 ? (en ? 'Show the 4? They would take it. Pick the 1.' : '4를 보여 주면 상대가 가져가요. 1을 고르세요') : pick === 1 ? t.splitConfirm(1) : t.splitPrompt}
          </button>
        ) : (
          <button type="button" onClick={next} className="mt-4 flex h-12 w-full items-center justify-center gap-1 rounded-[12px] bg-(--accent) text-sm font-black text-(--accent-ink)">{step.act}<ChevronRight size={16} /></button>
        )}
      </div>
    </div>
  );
}

const ENTRY = {
  ko: [
    ['숫자 1–5, 20장', '1부터 5까지 숫자 카드 4세트. 칩 20개로 시작하고, 라운드마다 기본 베팅(1칩, 10라운드마다 +1)을 내요. 개인 카드 1장과 공유 카드 3장이 나와요.'],
    ['두 번의 베팅', '선부터 콜·레이즈·폴드. 칩이 같아지면 끝나요. 폴드하면 카드를 보여 주지 않고 판돈을 내줘요.'],
    ['내가 나누고, 네가 골라', '선이 카드 2장을 보고 한 장은 앞면, 한 장은 뒷면으로 내놓아요. 후가 하나를 가져가고 남은 한 장이 선의 카드.'],
    ['쇼다운과 이월', '개인 2장 + 공유 3장이 족보. 같으면 높은 숫자, 그다음 개인 카드. 모두 같으면 판돈이 다음 판으로 넘어가요.'],
  ],
  en: [
    ['Numbers 1–5, twenty cards', 'Four sets of 1–5. Start with 20 chips and ante each round (1, +1 every ten rounds). One private card each and three shared.'],
    ['Two bets', 'From the first player: call, raise or fold, until the bets match. A fold hands over the pot without showing cards.'],
    ['I split, you choose', 'The first player sees two cards and lays one face up, one face down. The other takes one; the first keeps the other.'],
    ['Showdown and carry-over', 'Two private + three shared make the hand. Ties: higher numbers, then the private kicker. All equal: the pot carries over.'],
  ],
} as const;

/** The entry screen's four tutorial cards. */
export function ChoiceHoldemTutorialSteps({ locale }: { locale: string }) {
  const steps = ENTRY[locale === 'en' ? 'en' : 'ko'];
  const visuals = [
    <div key="deal" className="flex flex-col items-center gap-2"><div className="flex gap-1">{[1, 2, 3, 4, 5].map((v) => <ChCard key={v} v={v} size="sm" />)}</div><span className="flex items-center gap-1 font-mono text-sm font-black text-[#ffd36b]"><Chip size={14} />20</span></div>,
    <div key="bet" className="flex gap-2">{['FOLD', 'CALL', 'RAISE'].map((label, k) => <span key={label} className={`rounded-md px-2.5 py-1.5 text-[11px] font-black ${k === 2 ? 'bg-(--accent) text-(--accent-ink)' : 'border border-white/15 text-white/70'}`}>{label}</span>)}</div>,
    <div key="split" className="flex items-end gap-3"><span className="flex flex-col items-center gap-1"><ChCard v={1} size="md" /><span className="text-[9px] font-black text-(--accent)">UP</span></span><span className="flex flex-col items-center gap-1"><ChCard v={4} up={false} size="md" /><span className="text-[9px] font-black text-white/50">DOWN</span></span></div>,
    <div key="show" className="flex flex-col items-center gap-1.5"><div className="flex gap-1">{[4, 4, 2].map((v, k) => <ChCard key={k} v={v} size="xs" />)}<span className="w-1" />{[2, 4].map((v, k) => <ChCard key={k} v={v} size="xs" glow="#ffd36b" />)}</div><span className="rounded-md bg-[#ffd36b]/15 px-2 py-0.5 text-xs font-black text-[#ffd36b]">FULL HOUSE</span></div>,
  ];
  return <InlineSteps steps={steps.map(([title, desc], k) => ({ title, desc, visual: visuals[k] }))} />;
}
