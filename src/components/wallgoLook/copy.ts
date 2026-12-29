// Words of the looks on trial (/wallgo-look). They move to src/messages with the look that is picked.
import { useLocale } from 'next-intl';

const COPY = {
  ko: {
    now: { place: '말을 놓아요', pick: '옮길 말을 골라요', go: '갈 칸을 골라요', wall: '벽 세울 쪽을 눌러요', wait: (who: string) => `${who} 차례`, over: '끝' },
    lead: '앞서 나가요', locked: (n: number) => `+${n}칸`, unit: '칸', me: '나',
    deciding: '승부를 가른 한 수', decidingLine: (who: string, n: number) => `${n}번째 수 · ${who}`,
    decidingLand: (n: number) => `이 벽으로 땅 ${n}칸이 갈렸어요`, decidingLead: '여기서 형세가 넘어갔어요',
    fromHere: '이 장면부터 복기', replay: '복기하기', again: '다시 하기', home: '처음으로', win: '승리', lose: '패배', shared: '공동 승리',
    soundOn: '효과음 켜기', soundOff: '효과음 끄기', buzzOn: '진동 켜기', buzzOff: '진동 끄기',
    breakLeft: '벽 부수기 1번', breakUsed: '벽 부수기 썼어요', ad: '광고 자리', open: '아직 열린 땅',
    trial: '시험 화면', looks: { rise: '솟는 땅', print: '지적도', lamp: '불 켜진 방' },
    scenes: { title: '시작', mid: '두는 중', end: '끝내기 직전' }, last: '마지막 수 두기', note: '전적과 랭킹에 남지 않아요',
  },
  en: {
    now: { place: 'Place a piece', pick: 'Pick a piece', go: 'Pick a square', wall: 'Press a side for the wall', wait: (who: string) => `${who}'s turn`, over: 'Over' },
    lead: 'takes the lead', locked: (n: number) => `+${n}`, unit: '', me: 'You',
    deciding: 'The deciding move', decidingLine: (who: string, n: number) => `Move ${n} · ${who}`,
    decidingLand: (n: number) => `This wall settled ${n} squares`, decidingLead: 'The lead changed here',
    fromHere: 'Replay from here', replay: 'Replay', again: 'Play again', home: 'Back', win: 'You win', lose: 'You lose', shared: 'Shared win',
    soundOn: 'Sound on', soundOff: 'Sound off', buzzOn: 'Vibration on', buzzOff: 'Vibration off',
    breakLeft: 'Wall break ×1', breakUsed: 'Wall break used', ad: 'Ad space', open: 'Open land',
    trial: 'Trial', looks: { rise: 'Rising land', print: 'Parcel map', lamp: 'Lit rooms' },
    scenes: { title: 'Start', mid: 'Mid-game', end: 'Last move' }, last: 'Play the last move', note: 'Not kept in records or rankings',
  },
};
type LookCopy = typeof COPY.ko;
export const useLookCopy = (): LookCopy => (useLocale() === 'en' ? COPY.en : COPY.ko);
