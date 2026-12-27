// 퍼즐의 탑: how a floor reads on the page ("12×12 슬리더링크 · 3분 안에"). Game names come from the Common namespace
// (NAME_KEY); everything else is here, in both languages.
import { type TowerBand, type TowerChallenge, type TowerFloor, type TowerGame, bandOf, shownLimitSec } from './floors';

type L = 'ko' | 'en';
const LEVEL: Record<L, Record<string, string>> = {
  ko: { easy: '쉬움', normal: '보통', hard: '어려움', hell: '매우 어려움', basic: '기본', plus: '확장판' },
  en: { easy: 'Easy', normal: 'Normal', hard: 'Hard', hell: 'Very hard', basic: 'Basic', plus: 'Expansion' },
};
export const BAND_NAME: Record<L, Record<TowerBand, string>> = {
  ko: { base: '기초', normal: '보통', hard: '어려움', expert: '고수', hell: '지옥' },
  en: { base: 'Base', normal: 'Normal', hard: 'Hard', expert: 'Expert', hell: 'Hell' },
};
/** Band colours, low to high: slate, teal, violet, amber, crimson. */
export const BAND_COLOR: Record<TowerBand, string> = { base: '#9fb3c8', normal: '#46d3b4', hard: '#9b7bff', expert: '#ffb547', hell: '#ff4d5e' };

const AI_GAMES: readonly TowerGame[] = ['color_link_duel', 'wallgo2', 'wallgo', 'janggi', 'three_story_omok', 'point_omok', 'hit_stay', 'heavy13', 'choice_holdem'];

export const clockText = (sec: number, en: boolean) => {
  const m = Math.floor(sec / 60), s = sec % 60;
  if (en) return s ? `${m}:${String(s).padStart(2, '0')}` : `${m} min`;
  return s ? `${m}분 ${s}초` : `${m}분`;
};

/** The floor's size or level: "12×12", "한 변 6", "매우 어려움 AI". */
export function floorSpec(f: TowerFloor, en: boolean): string {
  const l: L = en ? 'en' : 'ko';
  if (f.size) {
    if (f.game === 'hexslither') return en ? `side ${f.size}` : `한 변 ${f.size}`;
    return `${f.size}×${f.size}`;
  }
  if (!f.level) return '';
  const name = LEVEL[l][f.level] ?? f.level;
  return AI_GAMES.includes(f.game) ? (en ? `${name} AI` : `${name} AI`) : name;
}

export function challengeText(c: TowerChallenge | null | undefined, limitSec: number, en: boolean): string | null {
  if (!c) return null;
  switch (c.kind) {
    case 'time': return en ? `within ${clockText(limitSec, true)}` : `${clockText(limitSec, false)} 안에`;
    case 'nomiss': return en ? 'no mistakes' : '실수 없이';
    case 'margin': return en ? `win by ${c.points}+` : `${c.points}점 차 이상 승리`;
    case 'first': return en ? 'finish 1st' : '1등으로';
    case 'second': return en ? 'AI moves first' : 'AI 선공';
    case 'score': return en ? `score ${c.points}+` : `${c.points}점 이상`;
    case 'passes': return en ? `pass ${c.count} rooms in a row` : `${c.count}회 연속 통과`;
  }
}

/** One line for the floor: "12×12 슬리더링크 · 3분 안에". */
export function floorLine(f: TowerFloor, gameName: string, en: boolean): string {
  const spec = floorSpec(f, en);
  const head = f.size ? `${spec} ${gameName}` : spec ? `${gameName} · ${spec}` : gameName;
  const ch = challengeText(f.challenge, f.limitSec, en);
  return ch ? `${head} · ${ch}` : `${head} · ${en ? `${clockText(shownLimitSec(f), true)} limit` : `제한 ${clockText(shownLimitSec(f), false)}`}`;
}

/** A short feel for the floor, by its band and challenge. */
export function floorFeel(f: TowerFloor, en: boolean): string {
  const b = bandOf(f.floor);
  if (f.floor === 100) return en ? 'The summit. One last board between you and the top.' : '정상. 마지막 한 판만 남았어요.';
  if (f.challenge?.kind === 'nomiss') return en ? 'One wrong move and the floor is over.' : '한 번만 틀려도 그 자리에서 끝나요.';
  if (f.challenge?.kind === 'time') return en ? 'Tight clock: no time to second-guess.' : '빠듯한 시간, 망설일 틈이 없어요.';
  if (f.challenge?.kind === 'second') return en ? 'The AI starts. Take it back from behind.' : 'AI가 먼저 둬요. 뒤에서 뒤집어야 해요.';
  if (f.challenge?.kind === 'first') return en ? 'Only first place clears the floor.' : '1등만 이 층을 넘어요.';
  if (f.challenge?.kind === 'passes') return en ? `Dodge the hell stone ${f.challenge.count} rooms in a row. Start over as often as the clock allows.` : `헬 바둑알을 피해 한 번에 ${f.challenge.count}번째 방까지. 시간 안에는 몇 번이든 다시 할 수 있어요.`;
  if (f.challenge?.kind === 'score') return en ? `Scoring is not enough: reach ${f.challenge.points} points.` : `점수만 내선 부족해요. ${f.challenge.points}점 이상 내야 해요.`;
  if (f.challenge?.kind === 'margin') return en ? 'Winning is not enough: win big.' : '이기는 것만으론 부족해요. 크게 이겨야 해요.';
  if (f.boss) return en ? 'A boss floor guards the next ten.' : '다음 열 층을 지키는 보스 층.';
  return {
    base: en ? 'A warm-up. Find your rhythm.' : '몸풀기. 리듬을 찾아요.',
    normal: en ? 'Steady climbing.' : '꾸준히 오르는 구간.',
    hard: en ? 'The boards get bigger and the AI sharper.' : '판은 커지고 AI는 날카로워져요.',
    expert: en ? 'Only careful players get through.' : '꼼꼼한 사람만 통과해요.',
    hell: en ? 'Hell floors: the hardest the site has.' : '지옥 구간: 사이트에서 가장 어려운 판.',
  }[b];
}
