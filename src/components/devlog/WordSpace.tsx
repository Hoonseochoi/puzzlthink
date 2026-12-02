"use client";

// A small word space for the 히든 워드 dev note: a 2-D map of a dozen real word vectors (PCA of bge-m3) and a
// calculator. Tap a word to make it A, then another to make it B: the panel shows both models' cosine, the angle,
// the z-scores against random pairs and the blended score, and A's ranking of the other words.
import { useMemo, useState } from 'react';

type Props = {
  words: string[]; cosFt: number[][]; cosBge: number[][]; pca: [number, number][];
  blend: { muFt: number; sdFt: number; muBge: number; sdBge: number; wFt: number; wBge: number };
  locale?: 'ko' | 'en';
};

const UI = {
  ko: {
    hint: '단어를 누르면 A, 다른 단어를 누르면 B가 돼요.', a: 'A', b: 'B', ft: 'fastText (함께 쓰이는 정도)', bge: 'bge-m3 (뜻)',
    cos: '코사인', angle: '각도', z: '무작위 쌍 대비', sigma: 'σ', blend: '섞은 점수 (기본 판의 가중치)', rank: (w: string) => `${w}에게 가까운 순서 (이 12개 안에서)`,
    blendCol: '섞은 점수', mapTitle: '단어 지도 (bge-m3 벡터를 2차원으로 눌러 펼친 그림)', mapNote: (p: number) => `1024차원을 2차원으로 줄인 그림이라 정보의 ${p}%만 남아 있어요. 거리는 대략적인 느낌만 봐 주세요.`,
  },
  en: {
    hint: 'Tap a word to make it A, then another for B.', a: 'A', b: 'B', ft: 'fastText (used together)', bge: 'bge-m3 (meaning)',
    cos: 'cosine', angle: 'angle', z: 'vs random pairs', sigma: 'σ', blend: 'Blended score (the 기본 weights)', rank: (w: string) => `Closest to ${w} (among these 12)`,
    blendCol: 'blend', mapTitle: 'Word map (bge-m3 vectors squashed to 2-D)', mapNote: (p: number) => `1,024 dimensions squeezed into 2 keep only ${p}% of the information. Read distances as a rough feel.`,
  },
} as const;

const W = 360, H = 260, PAD = 34;
const A_COL = '#ffcc4d', B_COL = '#5aa9ff';

export default function WordSpace({ words, cosFt, cosBge, pca, blend, locale = 'ko', explained = 40 }: Props & { explained?: number }) {
  const ui = UI[locale];
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  const [next, setNext] = useState<'a' | 'b'>('a');
  const pick = (i: number) => {
    if (next === 'a') { setA(i); if (i === b) setB(a); setNext('b'); }
    else { if (i === a) return; setB(i); setNext('a'); }
  };
  const zf = (c: number) => (c - blend.muFt) / blend.sdFt;
  const zb = (c: number) => (c - blend.muBge) / blend.sdBge;
  const score = (i: number, j: number) => blend.wFt * zf(cosFt[i][j]) + blend.wBge * zb(cosBge[i][j]);
  const pos = (i: number) => [PAD + ((pca[i][0] + 1) / 2) * (W - PAD * 2), PAD + ((1 - pca[i][1]) / 2) * (H - PAD * 2)] as const;

  // Labels: try above, below, right, left of each dot; take the first spot that clears every dot and earlier label.
  const labels = useMemo(() => {
    const boxes: [number, number, number, number][] = [];
    const dots = words.map((_, i) => pos(i));
    const hit = (bx: [number, number, number, number]) =>
      boxes.some((o) => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1])
      || dots.some(([dx, dy]) => dx > bx[0] - 4 && dx < bx[2] + 4 && dy > bx[1] - 4 && dy < bx[3] + 4);
    return words.map((w, i) => {
      const [x, y] = dots[i];
      const wd = w.length * 14.5 + 8, h = 15;
      const tries: [number, number, 'middle' | 'start' | 'end', [number, number, number, number]][] = [
        [x, y - 10, 'middle', [x - wd / 2, y - 10 - h + 3, x + wd / 2, y - 10 + 3]],
        [x, y + 21, 'middle', [x - wd / 2, y + 21 - h + 3, x + wd / 2, y + 21 + 3]],
        [x + 10, y + 5, 'start', [x + 10, y + 5 - h + 3, x + 10 + wd, y + 5 + 3]],
        [x - 10, y + 5, 'end', [x - 10 - wd, y + 5 - h + 3, x - 10, y + 5 + 3]],
      ];
      const own = (bx: [number, number, number, number]) => { const [dx, dy] = dots[i]; return dx > bx[0] - 4 && dx < bx[2] + 4 && dy > bx[1] - 4 && dy < bx[3] + 4; };
      const pickT = tries.find((t) => { const saved = dots[i]; dots[i] = [-999, -999]; const clear = !hit(t[3]); dots[i] = saved; return clear && !own(t[3]); }) ?? tries[0];
      boxes.push(pickT[3]);
      return [pickT[0], pickT[1], pickT[2]] as const;
    });
  }, [words, pca]); // eslint-disable-line react-hooks/exhaustive-deps -- pos depends only on pca

  const ranked = useMemo(() => {
    const others = words.map((_, j) => j).filter((j) => j !== a);
    const rankBy = (f: (j: number) => number) => { const o = [...others].sort((x, y) => f(y) - f(x)); return (j: number) => o.indexOf(j) + 1; };
    const rf = rankBy((j) => cosFt[a][j]), rb = rankBy((j) => cosBge[a][j]);
    return others.map((j) => ({ j, s: score(a, j), rf: rf(j), rb: rb(j) })).sort((x, y) => y.s - x.s);
  }, [a, words, cosFt, cosBge]); // eslint-disable-line react-hooks/exhaustive-deps -- score is derived from the same props

  const cf = cosFt[a][b], cb = cosBge[a][b];
  const deg = (c: number) => Math.round((Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI);
  const maxS = Math.max(...ranked.map((r) => r.s), 1);

  return (
    <div className="not-prose space-y-3">
      <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
        <p className="text-[13.5px] font-black text-white/90">{ui.mapTitle}</p>
        <p className="mt-0.5 text-[12px] text-white/45">{ui.hint}</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {words.map((w, i) => (
            <button key={w} type="button" onClick={() => pick(i)} aria-pressed={i === a || i === b}
              className={`rounded-full border px-2.5 py-0.5 text-[12px] font-black ${i === a ? 'border-[#ffcc4d] text-[#ffcc4d]' : i === b ? 'border-[#5aa9ff] text-[#5aa9ff]' : 'border-white/15 text-white/60 hover:text-white'}`}>{w}</button>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 block h-auto w-full rounded-xl bg-[#11131b]" role="img" aria-label={ui.mapTitle}>
          {words.map((_, j) => {
            if (j === a) return null;
            const s = score(a, j);
            if (s <= 0) return null;
            const [x1, y1] = pos(a), [x2, y2] = pos(j);
            return <line key={`l${j}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={A_COL} strokeOpacity={0.12 + 0.6 * (s / maxS)} strokeWidth={1 + 3 * (s / maxS)} />;
          })}
          {words.map((w, i) => {
            const [x, y] = pos(i);
            const on = i === a ? A_COL : i === b ? B_COL : null;
            const [lx, ly, anchor] = labels[i];
            return (
              <g key={w} onClick={() => pick(i)} className="cursor-pointer" role="button" aria-label={w}>
                <circle cx={x} cy={y} r={11} fill="transparent" />
                <circle cx={x} cy={y} r={on ? 7 : 5} fill={on ?? 'rgba(255,255,255,.55)'} />
                <text x={lx} y={ly} textAnchor={anchor} fontSize="13" fontWeight="800" fill={on ?? 'rgba(255,255,255,.8)'}>{w}</text>
              </g>
            );
          })}
        </svg>
        <p className="mt-2 text-[11.5px] leading-5 text-white/40">{ui.mapNote(explained)}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
          <p className="text-[15px] font-black"><span style={{ color: A_COL }}>{words[a]}</span> <span className="text-white/35">·</span> <span style={{ color: B_COL }}>{words[b]}</span></p>
          {([['ft', cf, zf(cf)], ['bge', cb, zb(cb)]] as const).map(([m, c, z]) => (
            <div key={m} className="mt-3">
              <p className="text-[11.5px] font-bold text-white/50">{m === 'ft' ? ui.ft : ui.bge}</p>
              <div className="mt-1 flex items-center gap-3">
                <svg viewBox="0 0 64 60" className="h-12 w-14 shrink-0" aria-hidden>
                  <line x1="6" y1="54" x2="58" y2="54" stroke={A_COL} strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="6" y1="54" x2={6 + 52 * Math.cos((deg(c) * Math.PI) / 180)} y2={54 - 52 * Math.sin((deg(c) * Math.PI) / 180)} stroke={B_COL} strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                <p className="font-mono text-[12.5px] leading-5 tabular-nums text-white/75">
                  {ui.cos} <b className="text-white">{c.toFixed(2)}</b> · {ui.angle} {deg(c)}°<br />
                  {ui.z} <b className={z > 2 ? 'text-[#ffcc4d]' : 'text-white'}>{z >= 0 ? '+' : ''}{z.toFixed(1)}{ui.sigma}</b>
                </p>
              </div>
            </div>
          ))}
          <p className="mt-3 border-t border-white/10 pt-3 text-[12px] font-bold text-white/55">{ui.blend}</p>
          <p className="font-mono text-[12.5px] tabular-nums text-white/75">{blend.wFt} × {zf(cf).toFixed(2)} + {blend.wBge} × {zb(cb).toFixed(2)} = <b className="text-[#ffcc4d]">{score(a, b).toFixed(2)}</b></p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
          <p className="text-[12px] font-bold text-white/55">{ui.rank(words[a])}</p>
          <table className="mt-2 w-full text-[12.5px] tabular-nums">
            <thead><tr className="text-left text-[10.5px] font-black tracking-wide text-white/35"><th className="py-1">#</th><th /><th className="text-right">{ui.blendCol}</th><th className="text-right">ft</th><th className="text-right">bge</th></tr></thead>
            <tbody>
              {ranked.map((r, k) => (
                <tr key={r.j} onClick={() => { setB(r.j); setNext('a'); }} className={`cursor-pointer ${r.j === b ? 'text-[#5aa9ff]' : 'text-white/70 hover:text-white'}`}>
                  <td className="py-0.5 font-mono text-white/35">{k + 1}</td>
                  <td className="font-bold">{words[r.j]}</td>
                  <td className="text-right font-mono">{r.s.toFixed(1)}</td>
                  <td className="text-right font-mono text-white/45">{r.rf}</td>
                  <td className="text-right font-mono text-white/45">{r.rb}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
