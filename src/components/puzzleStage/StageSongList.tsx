// 퍼즐스테이지 첫 화면 아래의 수록곡 목록 (서버가 그려요). 곡 이름, 장르, 빠르기, 길이는 songs.ts 에서, 난이도와 노트 수는 채보에서 바로 셈해요.
// 음반을 더하면 여기에도 저절로 한 줄이 늘어요. 손으로 고칠 숫자는 없어요.
import { RATING_MAX, measure } from '@/lib/stage/level';
import { albumPath } from '@/lib/stage/share';
import { DIFFS, DIFF_EN, DIFF_KO, SONGS, notesOf, type Diff, type Song } from '@/lib/stage/songs';
import { card } from '@/components/guide/GuideBlocks';
import StageCover from './StageCover';

type Row = { song: Song; stages: { diff: Diff; notes: number; rating: number; work: number }[] };
let rows: Row[] | null = null;
/** 채보를 다 읽는 일이라 서버가 켜져 있는 동안 한 번만 해요. */
const allRows = () => (rows ??= SONGS.map((song) => ({ song, stages: DIFFS.filter((d) => song.charts[d]).map((diff) => { const m = measure(notesOf(song, diff)); return { diff, notes: m.notes, rating: m.rating, work: m.work }; }) })));

const clock = (sec: number) => { const s = Math.round(sec); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export default function StageSongList({ locale }: { locale: string }) {
  const en = locale === 'en', list = allRows(), level = en ? DIFF_EN : DIFF_KO;
  const name = (s: Song) => (en ? s.en : s.ko).title;
  const stages = list.flatMap((r) => r.stages.map((v) => ({ ...v, song: r.song }))).sort((a, b) => a.work - b.work);
  const calm = stages[0], busy = stages[stages.length - 1], bpm = SONGS.map((s) => Math.round(s.bpm)), made = [...new Set(SONGS.map((s) => s.made))].join(', ');
  return (
    <section id="songs" className="mt-14 scroll-mt-20">
      <h2 className="break-keep text-2xl font-black tracking-[-0.03em] sm:text-[28px]">{en ? `Song list and levels (${SONGS.length} songs)` : `수록곡 목록과 난이도 (${SONGS.length}곡)`}</h2>
      <p className="mt-3 break-keep text-[15px] leading-7 text-white/60">
        {en
          ? `${SONGS.length} songs, ${stages.length} stages, from ${Math.min(...bpm)} to ${Math.max(...bpm)} BPM. All of them are open from the start. New to rhythm games? Begin with "${name(calm.song)}" on ${level[calm.diff]}, the calmest stage here. The busiest is "${name(busy.song)}" on ${level[busy.diff]}.`
          : `노래 ${SONGS.length}곡, 무대 ${stages.length}개가 처음부터 모두 열려 있어요. 빠르기는 ${Math.min(...bpm)}부터 ${Math.max(...bpm)} BPM까지예요. 처음이라면 가장 여유로운 「${name(calm.song)}」 ${level[calm.diff]}부터 해 보세요. 가장 바쁜 무대는 「${name(busy.song)}」 ${level[busy.diff]}이에요.`}
      </p>
      <div className={`mt-6 ${card}`}>
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 text-xs font-black text-(--accent)">
              <th scope="col" className="py-3 pl-3 sm:pl-4">{en ? 'Song' : '노래'}</th>
              {DIFFS.map((d) => <th key={d} scope="col" className="w-[54px] py-3 text-center last:pr-1 sm:w-[96px]">{level[d]}</th>)}
            </tr>
          </thead>
          <tbody>
            {list.map(({ song, stages: own }) => (
              <tr key={song.id} className="border-b border-white/[0.06] last:border-0">
                <th scope="row" className="py-2.5 pl-3 font-normal sm:pl-4">
                  {/* 새로 여는 링크: 그래야 고른 음반이 가운데에 온 첫 화면으로 가요 */}
                  <a href={albumPath(song, en)} className="flex items-center gap-2.5 sm:gap-3.5">
                    <StageCover song={song} size="s" lazy className="h-11 w-11 shrink-0 rounded-lg sm:h-14 sm:w-14" />
                    <span className="min-w-0">
                      <span className="block break-keep text-sm font-black leading-5 text-white/90 underline decoration-(--accent)/40 underline-offset-4 sm:text-base">{name(song)}</span>
                      {song.original && <span lang="ja" className="mt-0.5 block text-xs font-bold leading-[18px] text-white/70 sm:text-[13px]">{song.original}</span>}
                      <span className="mt-0.5 block break-keep text-xs leading-[18px] text-white/55 sm:text-[13px]">{(en ? song.en : song.ko).genre}<br />{Math.round(song.bpm)} BPM · {clock(song.length)}</span>
                    </span>
                  </a>
                </th>
                {DIFFS.map((d) => { const v = own.find((o) => o.diff === d); return (
                  <td key={d} className="py-2.5 text-center align-middle last:pr-1">
                    {v && <><span role="img" aria-label={en ? `${v.rating} of ${RATING_MAX} stones` : `난이도 ${RATING_MAX}개 중 ${v.rating}개`} className="block whitespace-nowrap text-[9px] leading-4 tracking-[0.06em] text-[#ff5464] sm:text-xs">{'●'.repeat(v.rating)}<span className="text-white/20">{'●'.repeat(RATING_MAX - v.rating)}</span></span><span className="block text-[13px] font-bold tabular-nums text-white/70">{v.notes.toLocaleString('en-US')}</span></>}
                  </td>); })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 break-keep text-xs leading-5 text-white/45">{en ? `Red dots show how busy a stage is, out of five. The number below them is how many notes it has. The songs are AI-generated (${made}).` : `빨간 돌은 다섯 개까지이고 많을수록 바빠요. 아래 숫자는 노트 수예요. 노래는 AI로 만들었어요 (${made}).`}</p>
    </section>
  );
}
