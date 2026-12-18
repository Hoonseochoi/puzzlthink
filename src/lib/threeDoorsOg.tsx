// 3개의 문 pictures drawn on the Worker (Satori: every multi-child div is display:flex): three doors, the middle one
// open on a gold light with a 퍼띵 바둑알. Used by the game's link preview and by each run's share card.
export function TdOgDoors({ scale = 1, hell = false }: { scale?: number; hell?: boolean }) {
  const w = 104 * scale, h = 178 * scale;
  const door = (face: string, frame: string, child?: React.ReactNode, open = false) => (
    <div style={{ display: 'flex', width: w, height: h, padding: 10 * scale, paddingBottom: 0, background: frame, borderTopLeftRadius: 52 * scale, borderTopRightRadius: 52 * scale, border: `${3 * scale}px solid rgba(0,0,0,0.45)`, borderBottom: 'none' }}>
      <div style={{ display: 'flex', flex: 1, alignItems: 'flex-end', justifyContent: 'center', borderTopLeftRadius: 44 * scale, borderTopRightRadius: 44 * scale, background: open ? (hell ? 'radial-gradient(ellipse at 50% 80%, #ff4d6a 0%, #5a0a18 70%)' : 'radial-gradient(ellipse at 50% 80%, #fff6cf 0%, #ffd75a 45%, #6a4210 100%)') : face, paddingBottom: 12 * scale }}>{child}</div>
    </div>
  );
  const stone = hell ? (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56 * scale, height: 56 * scale, borderRadius: 999, background: 'radial-gradient(circle at 38% 30%, #6a1424, #1c0409 60%, #050102)', border: `${3 * scale}px solid #ff2448`, gap: 8 * scale }}>
      <div style={{ display: 'flex', width: 10 * scale, height: 12 * scale, background: '#ff3355', transform: 'skewY(20deg)' }} />
      <div style={{ display: 'flex', width: 10 * scale, height: 12 * scale, background: '#ff3355', transform: 'skewY(-20deg)' }} />
    </div>
  ) : (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56 * scale, height: 56 * scale, borderRadius: 999, background: 'radial-gradient(circle at 35% 28%, #ffffff, #e8ebf1 55%, #9aa3b4)', border: `${2 * scale}px solid #6b7385`, gap: 8 * scale }}>
      <div style={{ display: 'flex', width: 8 * scale, height: 15 * scale, borderRadius: 4 * scale, background: '#1c2130' }} />
      <div style={{ display: 'flex', width: 8 * scale, height: 15 * scale, borderRadius: 4 * scale, background: '#1c2130' }} />
    </div>
  );
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18 * scale }}>
      {door('linear-gradient(90deg, #7a4a2a, #94643a 50%, #7a4a2a)', '#4a3020')}
      {door('', '#e6cf95', stone, true)}
      {door('linear-gradient(160deg, #140a24, #2a1446)', '#0c0716')}
    </div>
  );
}
