// Faces for every 퍼즐 크라임 episode. Character ids are unique across episodes (types.ts), so a shared piece (a card,
// a 진술 screen, the ending player…) draws a face here without knowing its episode: EP.1's cast is drawn in code
// (./Characters), EP.2's comes from its illustrated sheets (components/puzzleMansion/Cast), EP.3's draft from its
// portraits (components/sleepless/Cast3).
import type { CharId, Ep1CharId, Ep1Expr, Expr } from '@/lib/missingStudy/types';
import { HalfBody as Ep1HalfBody, Portrait as Ep1Portrait, type Pose } from './Characters';
import { MansionHalfBody, MansionPortrait } from '../puzzleMansion/Cast';
import { SleeplessHalfBody, SleeplessPortrait, isEp3Char } from '../sleepless/Cast3';

const EP1 = new Set<CharId>(['doha', 'yunhee', 'jaemin', 'mikyung', 'haneul', 'no']);
export const isEp1Char = (id: CharId): id is Ep1CharId => EP1.has(id);
/** EP.2's extra expressions on an EP.1 face (never happens in play: a fallback for the types). */
const EP1_EXPR = new Set<string>(['neutral', 'smile', 'nervous', 'shock', 'sad', 'angry', 'think']);
const ep1Expr = (e?: Expr): Ep1Expr | undefined => {
  if (!e) return undefined;
  if (EP1_EXPR.has(e)) return e as Ep1Expr;
  // a face painted for another episode: the nearest EP.1 one, or none
  if (e === 'stern' || e === 'cold' || e === 'calm' || e === 'still' || e === 'cool' || e === 'serious' || e === 'stare' || e === 'quiet') return 'neutral';
  if (e === 'worried' || e === 'shaken' || e === 'pale' || e === 'stiff') return 'nervous';
  if (e === 'break' || e === 'crack') return 'sad';
  if (e === 'bitter') return 'angry';
  if (e === 'bright' || e === 'gala') return 'smile';
  return undefined;
};

type FaceProps = { id: CharId; expr?: Expr; size?: number; young?: boolean; className?: string; title?: string };
export function Portrait({ id, expr, ...rest }: FaceProps) {
  if (isEp3Char(id)) return <SleeplessPortrait id={id} expr={expr} size={rest.size} className={rest.className} title={rest.title} />;
  return isEp1Char(id) ? <Ep1Portrait id={id} expr={ep1Expr(expr)} {...rest} /> : <MansionPortrait id={id} expr={expr} size={rest.size} className={rest.className} title={rest.title} />;
}

export function HalfBody({ id, expr, height, young, className, pose }: { id: CharId; expr?: Expr; height?: number; young?: boolean; className?: string; pose?: Pose }) {
  if (isEp3Char(id)) return <SleeplessHalfBody id={id} expr={expr} height={height} className={className} />;
  return isEp1Char(id) ? <Ep1HalfBody id={id} expr={ep1Expr(expr)} height={height} young={young} className={className} pose={pose} /> : <MansionHalfBody id={id} expr={expr} height={height} className={className} />;
}
