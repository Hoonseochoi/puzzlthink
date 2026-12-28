// 인기차트의 자리를 시험해요: npx tsx scripts/stage/popular.ts
import { popularRows, shortNum, type SongPlays } from '../../src/lib/stage/popular';

const ids = ['a', 'b', 'c', 'd'], p = (song: string, week: number, last: number, total: number): SongPlays => ({ song, week, last, total });
const say = (plays: SongPlays[]) => popularRows(plays, ids).map((r) => `${r.song}${r.move === null ? 'N' : r.move > 0 ? `+${r.move}` : r.move}`).join(' ');
let bad = 0;
const is = (what: string, got: string, want: string) => { if (got !== want) bad += 1; console.log(got === want ? 'ok ' : '✗  ', what, got === want ? '' : `${got} ≠ ${want}`); };
is('이번 주 순서와 변동', say([p('a', 5, 9, 90), p('b', 8, 3, 20), p('c', 1, 1, 5), p('d', 0, 0, 0)]), 'b+1 a-1 c0 dN');
is('같으면 전체, 그래도 같으면 번호', say([p('a', 4, 1, 10), p('b', 4, 1, 30), p('c', 4, 1, 10), p('d', 4, 1, 10)]), 'b0 a0 c0 d0');
is('월요일 아침에는 지난주 순위 그대로', say([p('a', 0, 2, 99), p('b', 0, 7, 9), p('c', 0, 3, 50), p('d', 0, 0, 70)]), 'b0 c0 a0 dN');
is('새 음반은 0회 NEW', say([p('a', 1, 1, 2)]), 'a0 bN cN dN');
is('공개 첫 주', say([]), 'aN bN cN dN');
is('숫자', [9999, 12000, 123456].map((n) => `${shortNum(n, true)} ${shortNum(n, false)}`).join(' / '), '9,999 9,999 / 1.2만 12K / 12.3만 123.5K');
if (bad) process.exit(1);
