// 퍼즐띵크 큐브: draws the cube with WebGL2 and nothing else (no 3D library: this file is the whole of it, a few KB).
// 26 rounded blocks and 54 go stones set into them, two instanced draws a frame; the only thing sent per frame is one
// quaternion per block. Colours, marks and glow are chosen in the shaders, so a design or the guide costs no geometry.
import { camera, lookMatrix, TILT } from '@/lib/cube/camera';
import { HOME, NORMAL } from '@/lib/cube/engine';
import type { Motion, Quat } from '@/lib/cube/motion';
import { DESIGNS, hexRgb, type DesignId } from '@/lib/cube/designs';

const COMMON = `#version 300 es
precision highp float;
uniform mat4 uProj; uniform mat3 uCam; uniform vec3 uOff; uniform vec4 uView; uniform vec4 uQ[26]; uniform float uPop; uniform float uGrab[26];
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;
const BODY_VS = `${COMMON}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aHome;
uniform float uBlockGlow[26];
out vec3 vN; out vec3 vP; out vec3 vL; out vec3 vLN; flat out vec3 vHome; flat out float vGlow; flat out float vGrab;
void main() {
  vec4 q = uQ[gl_InstanceID];
  vec3 p = qrot(uView, qrot(q, aPos + aHome * (1.0 + uPop)));
  vP = uCam * p + uOff; vN = uCam * qrot(uView, qrot(q, aNor)); vL = aPos; vLN = aNor; vHome = aHome; vGlow = uBlockGlow[gl_InstanceID]; vGrab = uGrab[gl_InstanceID];
  gl_Position = uProj * vec4(vP, 1.0);
}`;
const STONE_VS = `${COMMON}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aHome; layout(location=3) in vec2 aFace; // cubie, colour
uniform mat3 uFace[6]; uniform float uGlow[54];
out vec3 vN; out vec3 vP; out vec2 vUV; flat out int vColor; flat out float vGlow; flat out float vSeed; flat out float vGrab;
void main() {
  int c = int(aFace.x); int f = int(aFace.y);
  vec4 q = uQ[c];
  vec3 p = qrot(uView, qrot(q, uFace[f] * aPos + aHome * (1.0 + uPop)));
  vP = uCam * p + uOff; vN = uCam * qrot(uView, qrot(q, uFace[f] * aNor)); vUV = aPos.xy; vColor = f; vGlow = uGlow[gl_InstanceID]; vSeed = float(gl_InstanceID) * 1.37; vGrab = uGrab[c];
  gl_Position = uProj * vec4(vP, 1.0);
}`;
// one studio for every surface: a sky, a warm floor and two soft boxes that the polished stones mirror
const LIGHT = `
uniform float uTime; uniform int uKind;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float box(vec3 r, vec3 d, vec3 u, vec2 s, float soft) {
  float t = dot(r, d); if (t <= 0.0) return 0.0;
  vec3 v = normalize(cross(u, d)); vec2 p = vec2(dot(r, v), dot(r, normalize(cross(d, v)))) / t;
  vec2 a = smoothstep(s + soft, s - soft, abs(p)); return a.x * a.y;
}
vec3 env(vec3 r) {
  float h = r.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.16, 0.17, 0.20), vec3(0.62, 0.70, 0.80), smoothstep(0.25, 0.95, h));
  c += vec3(4.6) * box(r, normalize(vec3(-0.50, 0.66, 0.58)), vec3(0.0, 1.0, 0.0), vec2(0.36, 0.26), 0.06);
  c += vec3(5.0) * box(r, normalize(vec3(-0.80, 0.16, 0.58)), vec3(0.0, 1.0, 0.0), vec2(0.20, 0.16), 0.05);
  c += vec3(3.0) * box(r, normalize(vec3(0.93, 0.36, 0.02)), vec3(0.0, 1.0, 0.0), vec2(0.20, 0.16), 0.06);
  c += vec3(1.3, 1.35, 1.5) * box(r, normalize(vec3(0.95, 0.25, 0.35)), vec3(0.0, 1.0, 0.0), vec2(0.12, 0.6), 0.08);
  return c;
}
const vec3 KEY = vec3(-0.38, 0.72, 0.58);
vec3 shade(vec3 base, vec3 n, vec3 v, float gloss, float f0, float ao) {
  float nl = clamp(dot(n, KEY) * 0.78 + 0.22, 0.0, 1.0);
  vec3 amb = mix(vec3(0.44, 0.43, 0.45), vec3(0.66, 0.70, 0.76), n.y * 0.5 + 0.5);
  vec3 dif = base * (amb * ao + vec3(1.0, 0.97, 0.92) * nl * nl * 0.95);
  float fr = f0 + (1.0 - f0) * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
  vec3 r = reflect(-v, n);
  return dif * (1.0 - fr * gloss) + env(r) * fr * gloss * ao;
}
vec3 finish(vec3 c) { c = c / (1.0 + max(max(c.r, c.g), c.b) * 0.10); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
`;
const BODY_FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; in vec3 vL; in vec3 vLN; flat in vec3 vHome; flat in float vGlow; flat in float vGrab; out vec4 o;
uniform vec3 uBody; uniform vec3 uSeat;
${LIGHT}
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 n = normalize(vN), v = normalize(-vP), a = abs(vLN);
  // which face of the block this is, and where on it
  vec3 ax = a.x > a.y && a.x > a.z ? vec3(1, 0, 0) : a.y > a.z ? vec3(0, 1, 0) : vec3(0, 0, 1);
  float outer = step(0.5, dot(vHome, ax * sign(vLN)));
  vec2 uv = ax.x > 0.5 ? vL.yz : ax.y > 0.5 ? vL.xz : vL.xy;
  float d = length(uv), flatness = smoothstep(0.9, 0.995, dot(a, ax));
  vec3 base = lin(uBody);
  float ao = 1.0, gloss = 0.55;
  if (uKind == 1) { // night stone: tiny lights deep in the block
    vec3 w = vL * 15.0 + vHome * 40.0, g = floor(w); float s = step(0.955, hash(g)) * smoothstep(0.34, 0.05, length(fract(w) - 0.5)); float tw = 0.5 + 0.5 * sin(uTime * 2.0 + hash(g + 3.0) * 40.0);
    base += vec3(0.55, 0.6, 1.0) * s * (0.4 + 1.0 * tw) + vec3(0.05, 0.02, 0.12) * (0.5 + 0.5 * sin(vL.x * 6.0 + vHome.y * 2.0));
  } else if (uKind == 2) { // celadon: fine crackle under the glaze
    vec3 g = vL * 7.0 + vHome * 9.0; float k = abs(sin(g.x + 1.7 * sin(g.y * 1.3)) * sin(g.y * 1.1 + 1.3 * sin(g.z * 1.7)) * sin(g.z + 1.1 * sin(g.x * 1.9)));
    base *= 0.93 + 0.09 * smoothstep(0.0, 0.05, k); gloss = 0.9;
  }
  if (outer > 0.5) {
    float ring = smoothstep(0.440, 0.426, d) * smoothstep(0.36, 0.385, d);
    if (uKind == 0) { base = mix(base, lin(uSeat), ring * flatness); ao *= 1.0 - 0.55 * smoothstep(0.46, 0.385, d) * flatness; }
    else { base = mix(base, lin(uSeat) * (uKind == 2 ? 1.5 : 1.0), ring * flatness); gloss = mix(gloss, 1.0, ring); ao *= 1.0 - 0.35 * smoothstep(0.45, 0.4, d) * (1.0 - ring) * flatness; if (uKind == 1) base += vec3(0.30, 0.22, 0.95) * ring * flatness * 1.1; }
  } else { base *= 0.34; gloss *= 0.5; ao = 0.8; }
  // blocks shade each other along the seams
  vec3 e = abs(vL); float edge = max(max(min(e.x, e.y), min(e.y, e.z)), min(e.x, e.z));
  ao *= 1.0 - 0.38 * smoothstep(0.42, 0.49, edge);
  float f0 = uKind == 2 && outer > 0.5 && d > 0.38 && d < 0.432 ? 0.42 : 0.045;
  vec3 c = shade(base, n, v, gloss, f0, ao);
  if (vGlow < 0.0) c = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))) * 0.7, -vGlow * 0.6);
  else c += vec3(0.95, 0.80, 0.35) * vGlow * (0.10 + 0.55 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.0));
  // the layer in the player's hand: its outer faces light up
  c += vec3(1.0, 0.80, 0.42) * vGrab * outer * (0.10 + 0.30 * smoothstep(0.36, 0.49, max(abs(uv.x), abs(uv.y))));
  o = vec4(finish(c), 1.0);
}`;
const STONE_FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; in vec2 vUV; flat in int vColor; flat in float vGlow; flat in float vSeed; flat in float vGrab; out vec4 o;
uniform vec3 uStones[6]; uniform float uMarks;
${LIGHT}
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float mark(vec2 p, int c) { // distance to the mark's line, in face units (go diagram marks)
  if (c == 0) return abs(length(p) - 0.150);
  if (c == 1) { float s = 0.19; vec2 a = vec2(0.0, s), b = vec2(-s * 0.87, -s * 0.5), d = vec2(s * 0.87, -s * 0.5); return min(seg(p, a, b), min(seg(p, b, d), seg(p, d, a))); }
  if (c == 2) { vec2 q = abs(p) - vec2(0.13); return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
  if (c == 3) return max(length(p) - 0.085, 0.0);
  if (c == 4) return min(seg(p, vec2(-0.13), vec2(0.13)), seg(p, vec2(-0.13, 0.13), vec2(0.13, -0.13)));
  return seg(p, vec2(-0.17, 0.0), vec2(0.17, 0.0));
}
void main() {
  vec3 n = normalize(vN), v = normalize(-vP);
  vec3 base = lin(uStones[vColor]);
  float lum = dot(base, vec3(0.3, 0.6, 0.1)), gloss = 1.0, ao = 1.0 - 0.45 * smoothstep(0.30, 0.392, length(vUV));
  if (uKind == 1) { // light held in the stone: brighter towards the middle, a slow shimmer
    float r = length(vUV) / 0.39; float sh = 0.5 + 0.5 * sin(uTime * 1.3 + vSeed + vUV.x * 7.0 - vUV.y * 5.0);
    base = base * (0.62 + 0.75 * (1.0 - r * r) + 0.16 * sh);
  } else if (uKind == 2) { // clouded jade
    float w = sin(vUV.x * 13.0 + 2.2 * sin(vUV.y * 9.0 + vSeed) + vSeed) * 0.5 + 0.5; base = mix(base, base * 0.74 + 0.03, w * w * 0.55);
  }
  if (uMarks > 0.5) { float m = smoothstep(0.036, 0.020, mark(vUV, vColor)); base = mix(base, lum > 0.32 ? vec3(0.012, 0.016, 0.03) : vec3(0.93), m); }
  vec3 c = shade(base, n, v, gloss, 0.05, ao);
  if (uKind == 1) c += base * 0.22;
  if (vGlow < 0.0) { float g = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, vec3(g * 0.32 + 0.06) * vec3(0.85, 0.95, 1.15), -vGlow * 0.93); }
  else if (vGlow > 0.0) { float r = length(vUV) / 0.39; c += (vec3(1.0, 0.86, 0.45) * smoothstep(0.62, 1.0, r) * 1.3 + base * 0.25) * vGlow; }
  c *= 1.0 + 0.16 * vGrab;
  o = vec4(finish(c), 1.0);
}`;
const FLOOR_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aPos; uniform mat4 uProj; uniform mat3 uCam; uniform vec3 uOff; uniform float uY; out vec2 vUV;
void main() { vUV = aPos; gl_Position = uProj * vec4(uCam * vec3(aPos.x * 3.4, uY, aPos.y * 3.4) + uOff, 1.0); }`;
const FLOOR_FS = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform float uShadow;
void main() { vec2 q = abs(vUV) * 3.4; float d = length(max(q - vec2(1.2), 0.0)); float a = exp(-d * d * 1.1) * uShadow; o = vec4(vec3(0.03, 0.05, 0.10) * a, a); }`;

function mesh() {
  // a block with rounded edges: a cube's skin pulled onto a rounded box
  const h = 0.487, r = 0.105, seg = 5;
  const line: number[] = [];
  for (let i = 0; i < seg; i++) line.push(-(h - r) - r * Math.tan((Math.PI / 4) * (1 - i / seg)));
  line.push(-(h - r), h - r);
  for (let i = seg - 1; i >= 0; i--) line.push((h - r) + r * Math.tan((Math.PI / 4) * (1 - i / seg)));
  const pos: number[] = [], idx: number[] = [], n = line.length;
  for (const [ux, vx, wx] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [1, -1]) {
    const base = pos.length / 6;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = [0, 0, 0]; p[ux] = line[i]; p[vx] = line[j]; p[wx] = s * h;
      const c = p.map((x) => Math.max(-(h - r), Math.min(h - r, x)));
      const d = p.map((x, k) => x - c[k]), l = Math.hypot(...d);
      const nn = d.map((x) => x / l);
      pos.push(c[0] + nn[0] * r, c[1] + nn[1] * r, c[2] + nn[2] * r, nn[0], nn[1], nn[2]);
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = base + j * n + i, b = a + 1, c = a + n, d = c + 1;
      if (s > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
    }
  }
  const block = { v: new Float32Array(pos), i: new Uint16Array(idx) };
  // a go stone: the upper half of a lens, sunk a little into its seat
  const R = 0.392, H = 0.155, rings = 9, segs = 36, sp: number[] = [], si: number[] = [];
  for (let k = 0; k <= rings; k++) {
    const t = (k / rings) * (Math.PI / 2), rr = Math.sin(t) * R, z = Math.pow(Math.cos(t), 0.92) * H;
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2, x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      const nx = x / (R * R), ny = y / (R * R), nz = Math.max(z, 0) / (H * H), l = Math.hypot(nx, ny, nz) || 1;
      sp.push(x, y, h - 0.012 + z, nx / l, ny / l, nz / l);
    }
    if (k) for (let s = 0; s < segs; s++) { const a = (k - 1) * segs + s, b = (k - 1) * segs + ((s + 1) % segs), c = a + segs, d = b + segs; si.push(a, c, d, a, d, b); }
  }
  return { block, stone: { v: new Float32Array(sp), i: new Uint16Array(si) } };
}

/** Local +z turned to each face, columns = where x, y, z go (kept right-handed, "up" as on the printed net). */
const FACE_MATS = (() => {
  const up = [[0, 0, -1], [0, 1, 0], [0, 1, 0], [0, 0, 1], [0, 1, 0], [0, 1, 0]];
  const m = new Float32Array(54);
  NORMAL.forEach((n, f) => { const u = up[f]; const x = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]]; m.set([...x, ...u, ...n], f * 9); });
  return m;
})();
/** The 54 stickers as [cubie, face], the order of the glow array. */
export const STICKERS: [number, number][] = [];
HOME.forEach((h, c) => NORMAL.forEach((n, f) => { if (h[0] * n[0] + h[1] * n[1] + h[2] * n[2] === 1) STICKERS.push([c, f]); }));

export type Look = { design: DesignId; marks: boolean };
export type DrawOpts = {
  time: number;
  /** per sticker (STICKERS order): −1 greyed out … 0 plain … 1 glowing */
  glow?: Float32Array | null; blockGlow?: Float32Array | null;
  nudge?: { face: number; a: number } | null;
  /** per cubie: how lit it is because a finger holds its layer */
  grab?: Float32Array | null;
  /** blocks pushed apart (the solved moment) and extra spin about the upright axis */
  pop?: number; spin?: number; shadow?: number;
  /** px left free above and below: the cube is centred in the rest and fits there */
  top?: number; bottom?: number;
};
export class CubeGL {
  private gl: WebGL2RenderingContext;
  private progs: Record<'body' | 'stone' | 'floor', { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }>;
  private vao: Record<'body' | 'stone' | 'floor', WebGLVertexArrayObject>;
  private count: { body: number; stone: number };
  private q = new Float32Array(104);
  private zeroGlow = new Float32Array(54);
  look: Look = { design: 'basic', marks: false };
  tilt = { ...TILT };
  w = 1; h = 1; dpr = 1;

  static create(canvas: HTMLCanvasElement): CubeGL | null {
    try {
      const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false });
      return gl ? new CubeGL(gl) : null;
    } catch { return null; }
  }
  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    const make = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
        gl.attachShader(p, s); gl.deleteShader(s);
      }
      gl.linkProgram(p);
      const u: Record<string, WebGLUniformLocation | null> = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; const name = a.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    };
    this.progs = { body: make(BODY_VS, BODY_FS), stone: make(STONE_VS, STONE_FS), floor: make(FLOOR_VS, FLOOR_FS) };
    const m = mesh();
    const vao = (v: Float32Array, i: Uint16Array, inst: number[], perInst: number) => {
      const a = gl.createVertexArray()!; gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, perInst * 4, 0); gl.vertexAttribDivisor(2, 1);
      if (perInst > 3) { gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, perInst * 4, 12); gl.vertexAttribDivisor(3, 1); }
      gl.bindVertexArray(null);
      return a;
    };
    const floor = gl.createVertexArray()!; gl.bindVertexArray(floor);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.vao = { body: vao(m.block.v, m.block.i, HOME.flatMap((h) => [...h]), 3), stone: vao(m.stone.v, m.stone.i, STICKERS.flatMap(([c, f]) => [...HOME[c], c, f]), 5), floor };
    this.count = { body: m.block.i.length, stone: m.stone.i.length };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w; this.h = h; this.dpr = dpr;
    const c = this.gl.canvas as HTMLCanvasElement, W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  }

  draw(motion: Motion, o: DrawOpts) {
    const { gl } = this, d = DESIGNS[this.look.design];
    motion.pose(this.q, o.nudge);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { aspect, dist, z, shift } = camera(this.w, this.h, { top: o.top ?? 0, bottom: o.bottom ?? 0 });
    const n = z - 6, f = z + 6, P = [dist / aspect, 0, 0, 0, 0, dist, 0, 0, 0, shift, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0];
    const cam = lookMatrix(this.tilt.yaw + (o.spin ?? 0), this.tilt.pitch);
    const view: Quat = motion.drawnView();
    const set = (pr: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }) => {
      gl.useProgram(pr.p);
      gl.uniformMatrix4fv(pr.u.uProj, false, P); gl.uniformMatrix3fv(pr.u.uCam, false, cam); gl.uniform3f(pr.u.uOff, 0, 0, -z);
      return pr.u;
    };
    if ((o.shadow ?? 0.34) > 0) {
      const u = set(this.progs.floor);
      gl.uniform1f(u.uY, -2.25); gl.uniform1f(u.uShadow, o.shadow ?? 0.34);
      gl.bindVertexArray(this.vao.floor); gl.disable(gl.CULL_FACE); gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); gl.depthMask(true);
    }
    for (const k of ['body', 'stone'] as const) {
      const u = set(this.progs[k]);
      gl.uniform4f(u.uView, view[0], view[1], view[2], view[3]); gl.uniform4fv(u.uQ, this.q); gl.uniform1f(u.uPop, o.pop ?? 0); gl.uniform1fv(u.uGrab, o.grab ?? this.zeroGlow.subarray(0, 26));
      gl.uniform1f(u.uTime, o.time); gl.uniform1i(u.uKind, d.kind);
      if (k === 'body') { gl.uniform3fv(u.uBody, hexRgb(d.body)); gl.uniform3fv(u.uSeat, hexRgb(d.seat)); gl.uniform1fv(u.uBlockGlow, o.blockGlow ?? this.zeroGlow.subarray(0, 26)); }
      else { gl.uniformMatrix3fv(u.uFace, false, FACE_MATS); gl.uniform3fv(u.uStones, d.stones.flatMap(hexRgb)); gl.uniform1f(u.uMarks, this.look.marks ? 1 : 0); gl.uniform1fv(u.uGlow, o.glow ?? this.zeroGlow); }
      gl.bindVertexArray(this.vao[k]);
      gl.drawElementsInstanced(gl.TRIANGLES, this.count[k], gl.UNSIGNED_SHORT, 0, k === 'body' ? 26 : STICKERS.length);
    }
    gl.bindVertexArray(null);
  }
  /** Draws once and reads the picture back (share images, thumbnails made off-line). */
  finish() { this.gl.finish(); }
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
