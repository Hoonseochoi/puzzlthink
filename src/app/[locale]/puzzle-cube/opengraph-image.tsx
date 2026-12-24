import { applied, parseMoves, solvedCube } from '@/lib/cube/engine';
import { CubePicture, seenCube } from '@/components/puzzleCube/CubeArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Cube';

const COPY = {
  ko: { kicker: '3×3 큐브 · CUBE', title: '퍼즐띵크 큐브', sub: '손끝으로 휙휙 돌리는 타임어택', modes: ['오늘의 큐브', '단계별 가이드', '로그인 없이 연습'] },
  en: { kicker: '3×3 CUBE', title: 'Puzzlthink Cube', sub: 'A time attack at your fingertips', modes: ["Today's cube", 'Step-by-step guide', 'Free practice'] },
};
const MIXED = seenCube(applied(solvedCube(), parseMoves("R U R' U' F")));

export const render = cardRender(COPY, { accent: '#3d8bff', glow: 'rgba(61,139,255,0.32)', art: () => <div style={{ display: 'flex', width: 430, height: 458 }}>{CubePicture({ seen: MIXED, gid: 'pcog', size: [430, 458] })}</div> });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('puzzle-cube', props, render);
}
