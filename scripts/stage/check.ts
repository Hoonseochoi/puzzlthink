// 퍼즐스테이지 채보 검사: 난이도의 틀을 지키는지 보고, 곡끼리 비교하는 표를 찍어요.
//   npx tsx scripts/stage/check.ts
import { fallOf, hands, measure, ruleBreaks } from '../../src/lib/stage/level';
import { readFileSync, readdirSync } from 'node:fs';
import { isNoteId } from '../../src/components/puzzleStage/stageNotes';
import { isCountId } from '../../src/components/puzzleStage/stageCounts';
import { isPadId } from '../../src/components/puzzleStage/stagePads';
import { isSkinId } from '../../src/components/puzzleStage/stageSkins';
import { STAGE_ALBUM_TIERS, isStageTier } from '../../src/components/puzzleStage/StageIcons';
import { REWARDS, keyOf, songOfSkin, tableBreaks } from '../../src/lib/stage/rewards';
import { DIFFS, DIFF_KO, PRACTICE, SONGS, notesOf } from '../../src/lib/stage/songs';
import { SONG_TITLES } from '../../src/lib/stage/titles';

let bad = 0;
for (const song of SONGS) {
  console.log(`\n${song.no}. ${song.ko.title} · ${song.bpm} BPM`);
  let before = -1;
  for (const diff of DIFFS) {
    const notes = notesOf(song, diff);
    if (!notes.length) { console.log(`  ${DIFF_KO[diff]}  채보 없음`); continue; }
    const m = measure(notes), wrong = ruleBreaks(notes, diff);
    if (m.work <= before) wrong.push('앞 난이도보다 쉬워요');
    before = m.work; bad += wrong.length;
    console.log(`  ${DIFF_KO[diff].padEnd(3, '　')} ${'●'.repeat(m.rating)}${'○'.repeat(5 - m.rating)}  노트 ${m.notes} · 1초 ${m.perSecond.toFixed(2)}개 · 가장 바쁠 때 ${m.peak.toFixed(1)} · 일 ${m.work.toFixed(2)} · 좁은 사이 ${m.gap.toFixed(3)}초 · 동시치기 ${(m.chords * 100).toFixed(0)}% · 튕김 ${m.flicks} 흐름 ${m.slides} · 내려오는 시간 ${fallOf(song.bpm, diff).toFixed(2)}초`);
    for (const w of wrong) console.log(`     ✗ ${w}`);
  }
}
for (const s of SONGS) if (SONG_TITLES[s.id]?.ko !== s.ko.title || SONG_TITLES[s.id]?.en !== s.en.title) { bad += 1; console.log(`\n${s.id}: 알림 팝업이 쓰는 이름표(src/lib/stage/titles.ts)에 같은 이름을 넣어 주세요`); }
const stuck = hands(notesOf(PRACTICE, 'easy')).stuck;
if (stuck.length) { bad += 1; console.log(`\n15초 연습: 엄지 두 개로 못 치는 노트가 ${stuck.length}개예요`); }
// 보상마다 그림이 있고, 두 말로 이름이 있는지
const drawn = { skin: isSkinId, note: isNoteId, pad: isPadId, count: isCountId }, PRE = { skin: 'rwSkin', note: 'rwNote', pad: 'rwPad', count: 'rwCounts' };
const words = (['ko', 'en'] as const).map((l) => (JSON.parse(readFileSync(`src/messages/${l}.json`, 'utf8')) as { PuzzleStage: Record<string, string> }).PuzzleStage);
for (const r of REWARDS) if (r.slot !== 'icon') {
  if (!drawn[r.slot](r.id)) { bad += 1; console.log(`\n보상표: ${keyOf(r)} 그림이 없어요`); }
  const key = songOfSkin(r.id) ? 'rwSkinSong' : `${PRE[r.slot]}_${r.id}`; if (words.some((w) => !w[key])) { bad += 1; console.log(`\n보상표: ${key} 이름이 없어요`); }
}
// 아이콘은 그림과 글이 있는지. 그리고 처음부터 있는 것 말고는 모두 서버의 지급 표(마이그레이션)와 조건이 같은지
const sql = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).filter((s) => s.includes('stage_reward_rules')).join('\n');
const dict = (['ko', 'en'] as const).map((l) => JSON.parse(readFileSync(`src/messages/${l}.json`, 'utf8')) as Record<string, Record<string, string>>);
for (const r of REWARDS) if (r.need) {
  const { need } = r, say = (w: string) => { bad += 1; console.log(`\n보상표: ${keyOf(r)} ${w}`); };
  if (r.slot === 'icon') {
    const tier = r.id.slice(3); if (!isStageTier(tier)) say('그림이 없어요 (StageIcons.tsx)');
    if (dict.some((d) => !d.Icons[`st_${tier}`] || !d.Icons[`stLine_${tier}`] || !d.IconCollection[`stDesc_${tier}`])) say('글이 없어요');
  }
  if ('hard' in need) { if (![...sql.matchAll(new RegExp(`\\('${keyOf(r)}', (\\d+), '([SABC])'\\)`, 'g'))].some((m) => Number(m[1]) === need.hard && m[2] === need.grade)) say('서버 표에 없거나 조건이 달라요 (stage_reward_rules)'); continue; }
  const row = [...sql.matchAll(new RegExp(`\\('${keyOf(r)}', (null|\\d), (null|'[^']+'), (null|\\d+), '([SABC])'\\)`, 'g'))].at(-1);
  const want = ['stones' in need ? String(need.stones) : 'null', 'song' in need ? `'${need.song}'` : 'null', 'stages' in need ? String(need.stages) : 'null', need.grade];
  if (!row) say('서버 표에 없어요 (stage_reward_rules)');
  else if (want.some((w, i) => row[i + 1] !== w)) say(`서버 표와 조건이 달라요: ${row[0]}`);
}
for (const a of STAGE_ALBUM_TIERS) if (!SONGS.some((s) => s.id === a)) console.log(`\n참고: ${a} 아이콘은 준비됐고 음반은 아직 없어요`);
for (const w of tableBreaks()) { bad += 1; console.log(`\n보상표: ${w}`); }
process.exit(bad ? 1 : 0);
