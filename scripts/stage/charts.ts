// 채보를 서버가 읽는 모양으로 찍어요. 새 곡을 넣거나 채보를 고쳐 배포한 다음에 한 번씩 (순위가 켜져 있을 때만 필요해요):
//   npx tsx scripts/stage/charts.ts | docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1
// 여러 번 돌려도 같아요. 채보가 바뀌어도 그 음반·난이도의 순위는 그대로 이어져요 (마이그레이션 20280101015000).
// 넣는 순간 옛 채보로 치고 있던 판은 몇 분 뒤에 한 번 더 돌리면 옮겨져요.
import { ratingOf } from '../../src/lib/stage/level';
import { chartData } from '../../src/lib/stage/rank';
import { DIFFS, SONGS, notesOf } from '../../src/lib/stage/songs';

const arr = (a: number[]) => `'{${a.join(',')}}'`;
console.log('begin;');
for (const song of SONGS) for (const diff of DIFFS) {
  if (!notesOf(song, diff).length) continue;
  const c = chartData(song, diff);
  console.log(`select public.stage_load_chart('${song.id}', '${diff}', '${c.ver}', ${ratingOf(notesOf(song, diff))}, ${c.bar}, ${c.starts}, ${c.ends}, ${arr(c.at)}, ${arr(c.lane)}, ${arr(c.kind)}, ${arr(c.fin)}, ${arr(c.dest)});`);
}
console.log('commit;');
