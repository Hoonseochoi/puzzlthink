// 퍼즐스테이지 채보 검사: 난이도의 틀을 지키는지 보고, 곡끼리 비교하는 표를 찍어요.
//   npx tsx scripts/stage/check.ts
import { fallOf, measure, ruleBreaks } from '../../src/lib/stage/level';
import { DIFFS, DIFF_KO, SONGS, notesOf } from '../../src/lib/stage/songs';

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
    console.log(`  ${DIFF_KO[diff].padEnd(3, '　')} ${'●'.repeat(m.rating)}${'○'.repeat(5 - m.rating)}  노트 ${m.notes} · 1초 ${m.perSecond.toFixed(2)}개 · 가장 바쁠 때 ${m.peak.toFixed(1)} · 일 ${m.work.toFixed(2)} · 좁은 사이 ${m.gap.toFixed(3)}초 · 동시치기 ${(m.chords * 100).toFixed(0)}% · 내려오는 시간 ${fallOf(song.bpm, diff).toFixed(2)}초`);
    for (const w of wrong) console.log(`     ✗ ${w}`);
  }
}
process.exit(bad ? 1 : 0);
