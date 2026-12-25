// EP.3's profile icons beside the site's own, as one HTML sheet: `npx tsx scripts/puzzle-contest/icon-sheet.tsx out.html`
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { CONTEST_BADGES, CONTEST_CASE, CONTEST_GRADES, CONTEST_RANKS, ContestStone, type ContestTier } from '../../src/components/ContestIcons';
import { Stone } from '../../src/components/StoneAvatar';

const DARK = '#121417', LIGHT = '#f4f1e8', SIZES = [28, 48, 128];
let n = 0;
const pg = (tier: ContestTier, s: number) => <ContestStone id={`sheet${n++}`} name={tier} size={s} tier={tier} />;
const cell = (bg: string, child: ReactElement | ReactElement[], w?: number) => <div style={{ background: bg, display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center', padding: '12px 14px', width: w }}>{child}</div>;
const sizes = (tier: ContestTier) => SIZES.map((s) => <span key={s}>{pg(tier, s)}</span>);
const GROUPS: [string, ContestTier[]][] = [['사건', CONTEST_CASE], ['등급', CONTEST_GRADES], ['랭킹', CONTEST_RANKS], ['보너스', CONTEST_BADGES]];
const SIDE: [string, ContestTier, string[]][] = [
  ['S 등급', 's', ['pc-s', 'pm-s']], ['랭킹 1위', 'r1', ['pc-r1', 'pm-r1', 'c-wallgo', 'c-slitherlink']], ['TRUE END', 'true', ['pc-true', 'pm-true']],
];
const H2 = (t: string) => <h2 style={{ fontSize: 17, margin: '22px 0 8px', color: '#f9d45c' }}>{t}</h2>;
const side = (bg: string) => <div style={{ display: 'flex', background: bg, color: bg === DARK ? '#cfd3da' : '#333', padding: '14px 6px', width: 'fit-content' }}>{SIDE.map(([label, tier, others]) => (
  <div key={label} style={{ padding: '0 12px', borderRight: '1px solid rgba(128,128,128,.35)' }}><b style={{ fontSize: 12 }}>{label}</b>
    <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>{[<span key="new">{pg(tier, 96)}<small>pg-{tier}</small></span>, ...others.map((o) => <span key={o}><Stone name={o} size={96} icon={o} /><small>{o}</small></span>)]}</div>
  </div>))}</div>;
const body = renderToStaticMarkup(
  <div style={{ padding: 28, width: 1240, fontFamily: 'Apple SD Gothic Neo, sans-serif', color: '#eee', background: '#0a1310' }}>
    <h1 style={{ margin: 0, fontSize: 26 }}>퍼즐 크라임 EP.3 · 프로필 아이콘 pg-*</h1>
    <p style={{ margin: '4px 0 0', color: '#9aa', fontSize: 13 }}>28 / 48 / 128 px · 어두운 배경과 밝은 배경 · 순수 SVG</p>
    {GROUPS.map(([title, tiers]) => <section key={title}>{H2(title)}<div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>{tiers.map((t) => (
      <div key={t}><div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>pg-{t}</div><div style={{ display: 'flex' }}>{cell(DARK, sizes(t))}{cell(LIGHT, sizes(t))}</div></div>))}</div></section>)}
    {H2('같은 자리끼리 나란히 (96px)')}{side(DARK)}{side(LIGHT)}
  </div>,
);
writeFileSync(process.argv[2], `<!doctype html><meta charset="utf-8"><style>small{display:block;text-align:center;font-size:11px;opacity:.75;margin-top:4px}</style><body style="margin:0;background:#0a1310">${body}</body>`);
