// 금은동 icons beside the site's existing ones, as one HTML sheet: `npx tsx scripts/gold-silver-bronze/icon-sheet.tsx out.html`
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { Stone } from '../../src/components/StoneAvatar';
import { CoachStone, GsbChip, GsbStone } from '../../src/components/goldSilverBronze/GsbArt';
import { PersonaFace } from '../../src/components/ui/AiPersona';

const sizes = [24, 40, 64, 96];
const icon = (id: string, name: string): [string, (s: number) => ReactElement] => [name, (s) => <Stone name={name} size={s} icon={id} />];
const rows: { title: string; items: [string, (s: number) => ReactElement][] }[] = [
  { title: '금은동 아이콘 (새로 만듦)', items: [
    icon('c-gold_silver_bronze', 'c-gold_silver_bronze · 금은동 1위 왕관'),
    icon('x-gold_silver_bronze', 'x-gold_silver_bronze · 어려움 클리어'),
    icon('gs-win', 'gs-win · 저울방 첫 승'),
    icon('gs-kill', 'gs-kill · 킬 웨이트'),
    icon('gs-open', 'gs-open · 오픈 대전 저울'),
    icon('gs-trio', 'gs-trio · 결승의 금'),
  ] },
  { title: '게임 속 바둑알 · 코치 · 칩', items: [
    ['금 · 은 · 동 바둑알', (s) => <span style={{ display: 'flex', gap: 4 }}><GsbStone color="gold" size={s} /><GsbStone color="silver" size={s} /><GsbStone color="bronze" size={s} /></span>],
    ['코치 추추', (s) => <CoachStone size={s} />],
    ['칩 (게임 안에서만, 피스 아님)', (s) => <GsbChip size={s} />],
    ['AI 성향 얼굴 (공용)', (s) => <span style={{ display: 'flex', gap: 4 }}><PersonaFace id="calc" size={s} /><PersonaFace id="bluffer" size={s} /><PersonaFace id="careful" size={s} /></span>],
  ] },
  { title: '비교: 기존 아이콘', items: [
    icon('c-mine_oblivion', 'c-mine_oblivion · 망각의 지뢰 1위'),
    icon('c-sniper_holdem', 'c-sniper_holdem · 스나이퍼 홀덤 1위'),
    icon('x-mine_oblivion', 'x-mine_oblivion · 어려움 클리어'),
    icon('pc-s', 'pc-s · 퍼즐 크라임 S'),
    icon('rw-win', 'rw-win · 우승 지역'),
    icon('fw', 'fw · 친구전 승리'),
    icon('ow', 'ow · 오픈 대전 승리'),
  ] },
];
const body = renderToStaticMarkup(
  <div style={{ padding: 28, fontFamily: 'Apple SD Gothic Neo, sans-serif', color: '#eee', background: 'radial-gradient(90% 55% at 50% -8%, rgba(255,196,110,.22), transparent 62%), #0a1820', width: 860 }}>
    <h1 style={{ margin: '0 0 4px', fontSize: 26 }}>금은동 · 아이콘 시트</h1>
    <p style={{ margin: '0 0 18px', color: '#aaa', fontSize: 13 }}>24 / 40 / 64 / 96 px · 순수 SVG · 바둑알 + 특징(저울·추·금은동 알), 메달·리본·인장 없음</p>
    {rows.map((group) => (
      <section key={group.title} style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 15, margin: '10px 0 6px', color: '#f2c14e' }}>{group.title}</h2>
        <table style={{ borderCollapse: 'collapse' }}><tbody>
          {group.items.map(([label, f]) => (
            <tr key={label} style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}>
              <td style={{ padding: '8px 16px 8px 0', fontSize: 13, fontWeight: 700, width: 280 }}>{label}</td>
              {sizes.map((s) => <td key={s} style={{ padding: 8, width: 130, height: 104, background: s === 64 ? '#f4f1e8' : '#121417', border: '1px solid #000' }}><div style={{ display: 'flex', justifyContent: 'center' }}>{f(s)}</div></td>)}
            </tr>
          ))}
        </tbody></table>
      </section>
    ))}
  </div>,
);
writeFileSync(process.argv[2], `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0a1820">${body}</body>`);
