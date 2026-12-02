// 초이스 홀덤 icons beside the site's existing ones, as one HTML sheet: `npx tsx scripts/choice-holdem/icon-sheet.tsx out.html`
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { Stone } from '../../src/components/StoneAvatar';
import { CardBack, CardFace, PersonaStone } from '../../src/components/choiceHoldem/ChArt';
import { CH_PERSONA_IDS } from '../../src/lib/choiceHoldemAi';

const sizes = [24, 40, 64, 96];
const icon = (id: string, name: string): [string, (s: number) => ReactElement] => [name, (s) => <Stone name={name} size={s} icon={id} />];
const rows: { title: string; items: [string, (s: number) => ReactElement][] }[] = [
  { title: '초이스 홀덤 아이콘 (새로 만듦)', items: [
    icon('c-choice_holdem', 'c-choice_holdem · 초이스 홀덤 1위 왕관'),
    icon('x-choice_holdem', 'x-choice_holdem · 어려움 클리어'),
    icon('ch-win', 'ch-win · 첫 초이스'),
    icon('ch-open', 'ch-open · 오픈 대전 초이스'),
    icon('ch-five', 'ch-five · 단골 정복 (어려움 5명 모두)'),
  ] },
  { title: '게임 속 카드 · 단골 바둑알', items: [
    ['카드 1–5 · 뒷면', (s) => <span style={{ display: 'flex', gap: 3 }}>{[1, 2, 3, 4, 5].map((v) => <span key={v} style={{ width: s * 0.5, height: s * 0.71, display: 'block' }}><CardFace v={v} /></span>)}<span style={{ width: s * 0.5, height: s * 0.71, display: 'block' }}><CardBack /></span></span>],
    ['단골 7명 (어려움 5 · 중간 2)', (s) => <span style={{ display: 'flex', gap: 2 }}>{CH_PERSONA_IDS.map((id) => <PersonaStone key={id} id={id} size={s * 0.42} />)}</span>],
  ] },
  { title: '비교: 기존 아이콘', items: [
    icon('c-gold_silver_bronze', 'c-gold_silver_bronze · 금은동 1위'),
    icon('c-sniper_holdem', 'c-sniper_holdem · 스나이퍼 홀덤 1위'),
    icon('gs-win', 'gs-win · 저울방 첫 승'),
    icon('gs-open', 'gs-open · 오픈 대전 저울'),
    icon('pc-s', 'pc-s · 퍼즐 크라임 S'),
    icon('fw', 'fw · 친구전 승리'),
    icon('ow', 'ow · 오픈 대전 승리'),
  ] },
];
const body = renderToStaticMarkup(
  <div style={{ padding: 28, fontFamily: 'Apple SD Gothic Neo, sans-serif', color: '#eee', background: 'radial-gradient(90% 55% at 50% -8%, rgba(79,227,193,.2), transparent 62%), #0b1220', width: 860 }}>
    <h1 style={{ margin: '0 0 4px', fontSize: 26 }}>초이스 홀덤 · 아이콘 시트</h1>
    <p style={{ margin: '0 0 18px', color: '#aaa', fontSize: 13 }}>24 / 40 / 64 / 96 px · 순수 SVG · 바둑알 + 특징(앞·뒷면 카드, 갈라진 바둑알, 칩, 단골들), 메달·리본·인장 없음</p>
    {rows.map((group) => (
      <section key={group.title} style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 15, margin: '10px 0 6px', color: '#4fe3c1' }}>{group.title}</h2>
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
writeFileSync(process.argv[2], `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0b1220">${body}</body>`);
