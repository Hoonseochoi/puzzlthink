// 퍼즐띵크 큐브: how a cube looks. 기본 is everyone's; the other two are lent for three days to the last period's
// top 10 and top 5 (cube_* functions decide; the page only draws what the server says the player may use).
export type DesignId = 'basic' | 'starlight' | 'celadon';
export type Design = {
  id: DesignId;
  /** sRGB colours in the order U R F D L B (white, red, green, yellow, orange, blue: the usual arrangement). */
  stones: [string, string, string, string, string, string];
  body: string; seat: string;
  /** 0 = polished stone, 1 = night stone with lights in it, 2 = glazed celadon with gold seams */
  kind: 0 | 1 | 2;
  /** page colours behind the cube */
  sky: [string, string];
};
export const DESIGNS: Record<DesignId, Design> = {
  basic: { id: 'basic', stones: ['#fbf8ef', '#e0202f', '#12a150', '#ffd21a', '#ff7a12', '#1668e8'], body: '#28324a', seat: '#121828', kind: 0, sky: ['#eaf1f6', '#c9d8e4'] },
  starlight: { id: 'starlight', stones: ['#f4f6ff', '#ff2f5e', '#19d38a', '#ffd84a', '#ff8a2b', '#3d8bff'], body: '#141034', seat: '#05030f', kind: 1, sky: ['#2b2560', '#0b0920'] },
  celadon: { id: 'celadon', stones: ['#fffdf4', '#c8152b', '#0d8a4c', '#ffc814', '#f56a0a', '#1553c4'], body: '#6fae9a', seat: '#e0a52c', kind: 2, sky: ['#f6efdd', '#dcc79a'] },
};
export const DESIGN_IDS: DesignId[] = ['basic', 'starlight', 'celadon'];
/** Go diagram marks, one per colour, for telling colours apart without colour: ○ △ □ ● ✕ ─ (U R F D L B). */
export const MARKS = ['○', '△', '□', '●', '✕', '─'] as const;
export const hexRgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
