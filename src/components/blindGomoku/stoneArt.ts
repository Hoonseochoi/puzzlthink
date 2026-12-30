// 안대 돌: the one stone everybody sees (blindfolded), and the two it can turn out to be. Drawn once as SVG text and used
// as background pictures (blind.css reads them from the custom properties below), so a full board stays cheap to animate.
const ball = (a: string, b: string, c: string, rim: string, on: string) =>
  `<defs><radialGradient id='g' cx='.36' cy='.28' r='.82'><stop offset='0' stop-color='${a}'/><stop offset='.5' stop-color='${b}'/><stop offset='1' stop-color='${c}'/></radialGradient></defs>`
  + `<ellipse cx='25' cy='28.5' rx='21' ry='19.5' fill='#041511' opacity='.42'/><circle cx='24' cy='24' r='20.6' fill='url(#g)' stroke='${rim}' stroke-width='1.5'/><ellipse cx='17' cy='11.5' rx='7' ry='3.2' fill='#fff' opacity='.42' transform='rotate(-24 17 11.5)'/>${on}`;
const eyes = (c: string, light: string) => [16.8, 31.2].map((x) => `<ellipse cx='${x}' cy='23.5' rx='3.3' ry='4.8' fill='${c}'/><circle cx='${x + 1}' cy='21.6' r='1.2' fill='${light}'/>`).join('');
const band = `<path d='M3.6 19.8Q24 14.8 44.4 19.8V29.6Q24 24.6 3.6 29.6Z' fill='#232c50'/><path d='M4.2 21.3Q24 16.4 43.8 21.3' stroke='#7184c4' stroke-width='1.3' fill='none'/>`;

export const STONE_SVG = {
  covered: ball('#ffe9bd', '#f9ba60', '#cf7a26', '#8a4a12', band),
  bare: ball('#ffe9bd', '#f9ba60', '#cf7a26', '#8a4a12', ''),
  black: ball('#626977', '#1e2128', '#08090c', '#000000', eyes('#ffffff', '#1e2128')),
  white: ball('#ffffff', '#f5f2ea', '#cbc3b3', '#7d7666', eyes('#23262e', '#ffffff')),
} as const;
/** One stone as an image address, for <img> and SVG <image>. */
export const stoneUri = (face: keyof typeof STONE_SVG) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 48 48'>${STONE_SVG[face]}</svg>`)}`;
const url = (face: keyof typeof STONE_SVG) => `url("${stoneUri(face)}")`;

/** Goes on the root of anything that draws stones. */
export const STONE_VARS = { '--bg-covered': url('covered'), '--bg-bare': url('bare'), '--bg-black': url('black'), '--bg-white': url('white') } as React.CSSProperties;
