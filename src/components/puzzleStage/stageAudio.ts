"use client";

// 퍼즐스테이지의 시계와 소리. 박자는 전부 AudioContext.currentTime 을 기준으로 재요.
//
//  now()        지금 소리 시각. currentTime 은 소리 덩어리마다 계단처럼 올라가서(안드로이드는 10~20ms) 그대로 쓰면 노트가 떨려요.
//               그래서 performance 시계로 사이를 메우되, 기준은 늘 currentTime 이에요 (둘의 차이의 윗선을 따라가요).
//  timeOf(e)    손가락이 닿은 순간의 소리 시각. 처리가 밀려도 e.timeStamp 로 닿은 때를 알아요.
//
// 지연은 둘이에요. 소리가 스피커에서 늦게 나오는 것(outLag)과, 손가락·터치가 늦는 것(touch, 박자 맞추기에서 재요).
//   보이는 노트 = 귀에 들리는 곳 = now - outLag     판정 = now - outLag - touch
// 이어폰을 바꾸면 outLag 만 달라지고(브라우저가 알려 줘요) 잰 touch 는 그대로 쓸 수 있어요.

let ctx: AudioContext | null = null, skew: number | null = null, noise: AudioBuffer | null = null;

export function audioContext(): AudioContext | null {
  if (ctx || typeof window === 'undefined') return ctx;
  const Klass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Klass) return null;
  ctx = new Klass({ latencyHint: 'interactive' });
  // 아이폰: 무음 스위치가 켜져 있어도 노래는 나오게 (iOS 17+).
  try { const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (s) s.type = 'playback'; } catch { /* 없어도 돼요 */ }
  return ctx;
}
/** 누른 순간에 부르세요: 브라우저는 그때만 소리를 열어 줘요. */
export async function unlock(): Promise<boolean> {
  const c = audioContext();
  if (!c) return false;
  try { await c.resume(); } catch { return false; }
  skew = null;
  return c.state === 'running';
}

export function now(): number {
  const c = audioContext();
  if (!c) return 0;
  const p = performance.now() / 1000, d = c.currentTime - p;
  if (skew === null || d > skew || skew - d > 0.08) skew = d; else skew -= (skew - d) * 0.001;
  return p + skew;
}
export function timeOf(e: { timeStamp: number }): number {
  const late = performance.now() - e.timeStamp;
  return now() - (late > 0 && late < 200 ? late / 1000 : 0);
}
/** 브라우저가 알려 주는 소리 지연 (초). 모르면 baseLatency 만이라도. */
export function outLag(): number {
  const c = audioContext(), o = c?.outputLatency;
  const v = typeof o === 'number' && o > 0 ? o : c?.baseLatency ?? 0;
  return Number.isFinite(v) && v < 0.6 ? v : 0;
}

const tracks = new Map<string, Promise<AudioBuffer>>();
export function loadTrack(url: string): Promise<AudioBuffer> {
  let p = tracks.get(url);
  if (!p) {
    const c = audioContext();
    if (!c) return Promise.reject(new Error('no audio'));
    p = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((d) => c.decodeAudioData(d));
    p.catch(() => tracks.delete(url));
    tracks.set(url, p);
  }
  return p;
}

/** 곡을 `at`(소리 시각)에 `from`초부터 틀어요. 돌려주는 함수를 부르면 멈춰요. */
export function playTrack(buffer: AudioBuffer, at: number, from: number): () => void {
  const c = audioContext()!, src = c.createBufferSource(), g = c.createGain();
  src.buffer = buffer;
  src.connect(g).connect(c.destination);
  g.gain.setValueAtTime(0.85, 0);
  src.start(at, from);
  return () => { try { g.gain.setTargetAtTime(0, c.currentTime, 0.015); src.stop(c.currentTime + 0.1); } catch { /* 이미 끝났어요 */ } };
}

/** 박자 맞추기와 카운트의 똑 소리. */
export function click(at: number, high = false): () => void {
  const c = audioContext()!, o = c.createOscillator(), g = c.createGain();
  o.type = 'square'; o.frequency.value = high ? 1760 : 1175;
  g.gain.setValueAtTime(0.3, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  o.connect(g).connect(c.destination); o.start(at); o.stop(at + 0.06);
  return () => { try { o.stop(); } catch { /* 이미 끝났어요 */ } };
}
/** 돌 놓는 소리: 노트를 맞춘 순간. */
export function stoneSound() {
  const c = audioContext();
  if (!c || c.state !== 'running') return;
  if (!noise) { noise = c.createBuffer(1, Math.round(c.sampleRate * 0.03), c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 1.1; g.gain.value = 0.55;
  s.connect(f).connect(g).connect(c.destination); s.start();
}
