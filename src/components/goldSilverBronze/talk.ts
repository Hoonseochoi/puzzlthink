// Table talk for 금은동's AI seats: the shared cast's lines (src/lib/aiPersona.ts) plus a few about weight, and each
// persona's tell (its think time) in words for the rules sheet and the guide. A line is picked from the move number, so
// every browser in a room shows the same one.
import { type PersonaId, personaTalk, seededRand, shouldTalk } from '@/lib/aiPersona';
import type { GsbLast } from '@/lib/goldSilverBronzeRoom';

type Line = [string, string];
const WEIGH: Record<PersonaId, { heavy: Line; light: Line; kill: Line }> = {
  calc: { heavy: ['무게는 숫자일 뿐.', 'Weight is just a number.'], light: ['가볍게, 정확하게.', 'Light and exact.'], kill: ['계산이 끝났어. 맞출 수 없을걸.', 'Done counting. You can’t match it.'] },
  aggro: { heavy: ['묵직하지?', 'Feel that?'], light: ['이 정도면 충분해.', 'This is plenty.'], kill: ['여기서 끝내자!', 'Ending it here!'] },
  careful: { heavy: ['…오늘은 써야겠어.', '…Today I spend.'], light: ['아껴 두자.', 'Save it.'], kill: ['위험은 여기까지.', 'No more risk.'] },
  bluffer: { heavy: ['안에 뭐가 들었을까?', 'Guess what’s inside?'], light: ['가볍다고 약한 건 아니야.', 'Light is not weak.'], kill: ['저울은 거짓말을 안 해.', 'The scale never lies.'] },
  trap: { heavy: ['어쩌다 보니 무거워졌네.', 'Oops, it got heavy.'], light: ['살살 할게.', 'I’ll go easy.'], kill: ['처음부터 이 무게를 기다렸어.', 'Waited for this weight all along.'] },
  chaser: { heavy: ['따라잡으려면 무거워야지.', 'Catching up takes weight.'], light: ['숨 고르기.', 'Catching my breath.'], kill: ['앞섰을 때 닫는다.', 'Close it while ahead.'] },
  whim: { heavy: ['무거운 게 끌렸어.', 'Felt like heavy.'], light: ['오늘은 깃털.', 'Feather day.'], kill: ['어? 이걸로 끝?', 'Oh? That ends it?'] },
  grinder: { heavy: ['한 번은 버텨야지.', 'Got to hold once.'], light: ['조금씩.', 'Bit by bit.'], kill: ['버틴 보람.', 'Outlasted you.'] },
  opener: { heavy: ['처음부터 세게!', 'Strong from the start!'], light: ['가볍게 출발.', 'Light start.'], kill: ['초반 리드면 충분해.', 'An early lead is enough.'] },
  closer: { heavy: ['이제 꺼낼 때야.', 'Time to bring it out.'], light: ['아직은 아껴.', 'Not yet.'], kill: ['마지막 한 수.', 'The last move.'] },
};

/** A seat's line for the latest move, or null (most moves say nothing). */
export function gsbTalk(persona: PersonaId, last: GsbLast, en: boolean, ctx: { won?: boolean } = {}): string | null {
  const rand = seededRand(last.n * 7919 + last.seat);
  const i = en ? 1 : 0;
  if (last.kind === 'kill') return WEIGH[persona].kill[i];
  if (last.kind === 'place' || last.kind === 'ante') {
    const w = last.weight ?? 0;
    if (w >= 9 && rand() < 0.6) return WEIGH[persona].heavy[i];
    if (w <= 4 && rand() < 0.35) return WEIGH[persona].light[i];
    return null;
  }
  if (last.kind === 'bet' || last.kind === 'raise') return shouldTalk('bold', rand) ? personaTalk(persona, 'bold', en) : null;
  if (last.kind === 'fold') return shouldTalk('fold', rand) ? personaTalk(persona, 'fold', en) : null;
  if (last.kind === 'showdown' && ctx.won !== undefined) return shouldTalk(ctx.won ? 'winRound' : 'loseRound', rand) ? personaTalk(persona, ctx.won ? 'winRound' : 'loseRound', en) : null;
  return null;
}

/** Each persona's tell, in words (think time when strong vs weak). */
export const GSB_TELLS: Record<PersonaId, { ko: string; en: string }> = {
  calc: { ko: '늘 같은 속도. 시간으로는 아무것도 안 읽혀요. 대신 베팅이 확률에 정직해요.', en: 'Always the same pace; nothing to read in its timing. Its bets are honest to the odds.' },
  aggro: { ko: '언제나 빠르고, 힛이 잦아요. 힛 한 번만으로는 강하다고 믿지 마세요.', en: 'Always quick and hits often; one hit alone does not mean strength.' },
  careful: { ko: '강하면 빨리, 애매하면 오래 고민해요. 오래 망설인 뒤의 힛은 약할 수 있어요.', en: 'Quick when strong, slow when unsure: a hit after a long pause can be weak.' },
  bluffer: { ko: '거꾸로예요: 빠른 힛이 블러핑일 때가 많고, 무거운 무게에 금이 없을 때도 많아요.', en: 'Backwards: a quick hit is often a bluff, and a heavy weight often holds no gold.' },
  trap: { ko: '강할 때 길게 멈춘 뒤 스테이해요. 긴 침묵 뒤의 스테이를 조심하세요.', en: 'Pauses long and stays when strong. Beware a stay after a long silence.' },
  chaser: { ko: '칩이 뒤처지면 눈에 띄게 공격적이 돼요. 앞서 있을 땐 얌전해요.', en: 'Visibly more aggressive when behind on chips; tame when ahead.' },
  whim: { ko: '생각 시간이 들쭉날쭉해서 읽을 게 없어요. 패턴보다 무게를 보세요.', en: 'Think time all over the place; read the weight, not the clock.' },
  grinder: { ko: '강할수록 조금 빨라져요. 금을 아끼고 작은 판을 자주 내줘요.', en: 'A little quicker when strong. Saves gold and gives up small pots.' },
  opener: { ko: '초반에 금을 일찍 써요. 1~2라운드의 무거운 무게는 진짜일 확률이 높아요.', en: 'Spends gold early: a heavy weight in rounds 1–2 is likely real.' },
  closer: { ko: '초반엔 아끼고 막판에 금을 몰아 써요. 남은 무게가 줄수록 위험해요.', en: 'Saves early and spends gold late: more dangerous as the weights run low.' },
};
