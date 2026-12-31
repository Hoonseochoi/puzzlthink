/* 퍼즐띵크 사업보고서: #/ (newest day) · #/YYYY-MM-DD · #/archive · #/updates. Data: /data/index.json and /data/<day>.json.
 * Every string goes in through textContent; charts come from dashboard/charts.js. */
(function () {
  'use strict';
  const C = window.Charts, h = C.h;
  const app = document.getElementById('app');
  const S1 = '#3987e5', S2 = '#d95926', S3 = '#199e70', S4 = '#c98500', S5 = '#d55181', FAINT = '#6b6d6e';
  const CH_COLOR = { 'Organic Search': S1, Direct: S2, Referral: S3, 'Organic Social': S4, 'AI Assistant': S5 };
  let IDX = null;

  /* ---- helpers */
  const WD = '일월화수목금토';
  const dt = d => new Date(d + 'T00:00:00Z');
  const long = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${WD[dt(d).getUTCDay()]}요일`;
  const short = d => `${+d.slice(5, 7)}/${+d.slice(8)}(${WD[dt(d).getUTCDay()]})`;
  const region = (() => { try { return new Intl.DisplayNames(['ko'], { type: 'region' }); } catch { return null; } })();
  const country = (code, name) => (/[가-힣]/.test(name || '') || !region || !/^[A-Z]{2}$/.test(code) ? name || code : region.of(code));
  const F = {
    num: v => C.fmt(v), num1: v => C.fmt(v, 1), pct: v => C.fmt(v * 100) + '%', pct1: v => C.fmt(v * 100, 1) + '%', pct2: v => C.fmt(v * 100, 2) + '%',
    usd: v => '$' + C.fmt(v, 2), usd3: v => '$' + C.fmt(v, 3), sec: v => `${Math.floor(v / 60)}분 ${Math.round(v % 60)}초`
  };
  const show = (v, f) => (v === null || v === undefined ? '—' : F[f || 'num'](v));
  const signed = r => (r === null || r === undefined ? '—' : `${r > 0 ? '+' : ''}${Math.round(r * 100)}%`);
  const rel = (a, b) => (a === null || a === undefined || !b ? null : (a - b) / b);

  function chg(r, opts) { // coloured change; opts.neutral: no good/bad meaning, opts.lower: lower is better
    const o = opts || {};
    const up = r > 0.005, down = r < -0.005;
    const cls = r === null || o.neutral || (!up && !down) ? 'flat' : (up !== !!o.lower ? 'good' : 'bad');
    return h('span', 'chg ' + cls, r === null ? '—' : (up ? '▲ ' : down ? '▼ ' : '') + (up || down ? Math.abs(Math.round(r * 100)) + '%' : '0%'));
  }
  const node = n => ({ node: n });
  function add(parent, ...kids) { kids.forEach(k => k && parent.appendChild(k)); return parent; }
  function card(title, desc) {
    const c = h('section', 'card');
    if (title) c.appendChild(h('h3', '', title));
    if (desc) c.appendChild(h('p', 'desc', desc));
    return c;
  }
  function say(text) {
    if (!text) return null;
    const s = h('div', 'say');
    s.appendChild(h('b', '', '분석'));
    s.appendChild(document.createTextNode(text));
    return s;
  }
  const lazy = []; // charts need the element's width, so they draw after it is in the page
  const plot = (el, fn) => { lazy.push(() => fn(el)); return el; };
  const flush = () => lazy.splice(0).forEach(f => f());
  function wide(headers, rows, num) {
    const w = h('div', 'wide');
    C.table(w, headers, rows, { num });
    return w;
  }
  function folded(headers, rows, num, first, label) { // first N rows (6 on a phone), the rest behind a button
    if (window.innerWidth < 700) first = Math.min(first, 6);
    const box = h('div');
    box.appendChild(wide(headers, rows.slice(0, first), num));
    if (rows.length > first) {
      const b = h('button', 'more-btn', `${label} ${rows.length - first}개 더 보기`);
      b.type = 'button';
      b.onclick = () => { box.replaceChildren(wide(headers, rows, num)); };
      box.appendChild(b);
    }
    return box;
  }
  function upto(day, n) { // slice of the shared daily series that ends on `day`
    const e = IDX.series.dates.indexOf(day), s = Math.max(0, e - n + 1);
    return { days: IDX.series.dates.slice(s, e + 1), get: k => IDX.series[k].slice(s, e + 1) };
  }
  function trend(title, desc, day, keys, opts) {
    const c = card(title, desc), s = upto(day, 21);
    const markers = [];
    if ((opts || {}).ads) { const i = s.days.indexOf('2026-12-16'); if (i >= 0) markers.push({ i, label: '광고 시작' }); }
    c.appendChild(plot(h('div'), el => C.line(el, s.days, keys.map(([k, name, color, f]) => ({ name, color, values: f ? s.get(k).map(v => (v === null ? null : f(v))) : s.get(k), digits: (opts || {}).digits })),
      { ...opts, markers })));
    return c;
  }

  /* ---- day report */
  const TILES = [
    ['visits', '방문자', 'num', '사이트에 온 사람. 같은 브라우저는 하루 한 번만 세요', 'visits'],
    ['ga_users', 'GA 사용자', 'num', '구글 애널리틱스 기준', 'users'],
    ['signups', '새 회원', 'num', '그날 가입', 'signups'],
    ['plays', '플레이 판 수', 'num', '손님 포함, 끝난 판', 'plays'],
    ['revenue', '광고 수익', 'usd', '애드센스 예상 수입', 'revenue'],
    ['search_clicks', '구글 검색 클릭', 'num', '서치 콘솔', 'clicks']];

  function tiles(day, head) {
    const box = h('div', 'tiles six');
    TILES.forEach(([k, name, f, note, series]) => {
      const t = head[k], c = h('div', 'tile');
      const late = k === 'search_clicks' && t.day && t.day !== day;
      add(c, h('p', 'k', name + (late ? ` · ${short(t.day)} 기준` : '')), h('p', 'v', show(t.value, f)));
      if (t.value === null || t.value === undefined) c.appendChild(h('p', 'd', k === 'revenue' ? '아직 숫자를 못 읽었어요' : '집계 중이에요'));
      else {
        add(c, add(h('p', 'd', '전날보다 '), chg(rel(t.value, t.prev))), add(h('p', 'd', '7일 평균보다 '), chg(rel(t.value, t.avg7))));
        if (late) c.appendChild(h('p', 'd', '구글이 이틀 늦게 확정해요'));
      }
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', `${name} 최근 14일 흐름`);
      C.spark(svg, upto(late ? t.day : day, 14).get(series), S1);
      c.appendChild(svg);
      c.title = note;
      box.appendChild(c);
    });
    return box;
  }

  function traffic(day, f, a) {
    const s = h('section', 'sec'); s.id = 'traffic';
    add(s, h('h2', 'group', '유입'), say(a.comments.traffic));
    const t = f.traffic;
    if (!t) return add(s, h('p', 'empty', '이날 GA 숫자를 못 가져왔어요'));
    s.appendChild(trend('방문자와 GA 사용자', '최근 3주. 두 숫자는 세는 방법이 달라요. GA는 광고 차단기를 쓰는 사람을 못 세고, 대신 기기마다 따로 세요.', day, [['users', 'GA 사용자', S2], ['visits', '방문자', S1]]));
    const c = card('어디서 왔나', 'GA 세션 기준이에요. ‘평균보다’는 앞선 7일 평균과 견준 값이고, 참여율은 10초 넘게 머물거나 2쪽 넘게 본 세션의 비율이에요.');
    c.appendChild(wide(['채널', '세션', '전날보다', '평균보다', '참여율', '머문 시간'], Object.entries(t.channels).sort((x, y) => y[1].sessions - x[1].sessions).map(([, x]) =>
      [x.name, show(x.sessions), node(chg(rel(x.sessions, x.prev))), node(chg(rel(x.sessions, x.avg7))), show(x.engaged_rate, 'pct'), show(x.avg_session, 'sec')]), [1, 2, 3, 4, 5]));
    s.appendChild(c);
    const l = card('채널마다 처음 연 페이지', '방 주소는 :id로 묶었어요.');
    Object.entries(t.channels).filter(([, x]) => x.landing.length && x.sessions >= 20).sort((x, y) => y[1].sessions - x[1].sessions).forEach(([k, x], i) => {
      const d = h('details'); if (!i) d.open = true;
      d.appendChild(h('summary', '', `${x.name} ${C.fmt(x.sessions)}`));
      d.appendChild(h('div'));
      const el = d.lastChild, draw = () => C.hbars(el, x.landing.map(([p, n]) => ({ label: p, value: n, color: CH_COLOR[k] || FAINT })), { labelWidth: 170, unit: '' });
      if (!i) plot(el, draw); else d.addEventListener('toggle', () => d.open && draw());
      l.appendChild(d);
    });
    s.appendChild(l);
    const m = card('소스 / 매체', '어느 사이트에서 왔는지예요.');
    m.appendChild(folded(['소스 / 매체', '세션', '전날보다', '참여율'], t.sources.map(x => [x.name, show(x.sessions), node(chg(rel(x.sessions, x.prev))), show(x.engaged_rate, 'pct')]), [1, 2, 3], 8, '소스'));
    s.appendChild(m);
    const g = card('나라별 사용자', '영어권은 미국·캐나다·영국·호주·뉴질랜드·아일랜드예요.');
    g.appendChild(wide(['묶음', '사용자', '전날보다', '7일 평균보다'], ['KR', 'EN', 'other'].map(k => t.regions[k]).map(x => [x.name, show(x.value), node(chg(rel(x.value, x.prev))), node(chg(rel(x.value, x.avg7)))]), [1, 2, 3]));
    g.appendChild(h('p', 'desc', ''));
    g.appendChild(folded(['나라', '사용자', '전날', '참여율', '1인당 시간'], Object.entries(t.countries).map(([k, x]) => [country(k, x.name), show(x.users), show(x.prev), show(x.engaged_rate, 'pct'), show(x.secs_per_user, 'sec')]), [1, 2, 3, 4], 8, '나라'));
    s.appendChild(g);
    s.appendChild(trend('영어권 사용자', '최근 3주, 하루 사용자 수예요.', day, [['users_en', '영어권 사용자', S1]]));
    return s;
  }

  function search(day, f, a, settled) {
    const s = h('section', 'sec'); s.id = 'search';
    add(s, h('h2', 'group', '구글 검색'));
    const q = f.search;
    if (!q) return add(s, say(a.comments.search), h('p', 'empty', '이날 서치 콘솔 숫자를 못 가져왔어요'));
    s.appendChild(h('p', 'group-desc', q.is_report_day
      ? `${short(q.day)} 숫자예요.` + (settled.search ? ` ${short(settled.search)}에 확정된 값으로 채웠고, 아래 분석은 확정 전에 쓴 글일 수 있어요.` : '') + ' 서치 콘솔의 하루는 미국 서부 시간 기준이에요.'
      : `구글이 검색 숫자를 이틀쯤 늦게 확정해서, 여기는 ${short(q.day)} 숫자예요. ${short(day)} 숫자는 확정되면 이 보고서에 채워져요.`));
    add(s, say(a.comments.search));
    const b = h('div', 'tiles');
    [['클릭', q.total, 'num'], ['노출', q.impressions, 'num'], ['클릭률', q.ctr, 'pct1'], ['평균 순위', q.position, 'num1', { lower: true }]].forEach(([n, x, fm, o]) =>
      b.appendChild(add(h('div', 'tile'), h('p', 'k', n), h('p', 'v', show(x.value, fm)), add(h('p', 'd', '전날보다 '), chg(rel(x.value, x.prev), o)), add(h('p', 'd', '7일 평균보다 '), chg(rel(x.value, x.avg7), o)))));
    s.appendChild(b);
    const g = h('div', 'grid');
    add(g, trend('검색 클릭', '하루 클릭 수', q.day, [['clicks', '클릭', S1]]), trend('검색 노출', '하루 노출 수', q.day, [['impressions', '노출', S1]]));
    s.appendChild(g);
    const c1 = card('검색어', '사람들이 구글에서 친 말과, 우리 사이트가 눌린 횟수예요.');
    c1.appendChild(folded(['검색어', '클릭', '전날', '노출', '클릭률', '순위'], Object.entries(q.queries).map(([k, r]) => [k, show(r.clicks), show(r.prev_clicks), show(r.impressions), show(r.ctr, 'pct1'), show(r.position, 'num1')]), [1, 2, 3, 4, 5], 12, '검색어'));
    s.appendChild(c1);
    const c2 = card('제목·설명을 고치면 좋은 검색어', `${short(q.range14[0])}~${short(q.range14[1])}. 우리 사이트가 같은 순위에서 보통 받는 클릭률의 절반도 못 받는 검색어예요. 놓친 클릭은 보통만큼 눌렸다면 더 왔을 클릭이에요.`);
    c2.appendChild(folded(['검색어', '놓친 클릭', '클릭률', '보통', '노출', '순위'], Object.entries(q.low_ctr).map(([k, r]) => [k, show(r.missed_clicks), show(r.ctr, 'pct1'), show(r.typical_ctr, 'pct1'), show(r.impressions), show(r.position, 'num1')]), [1, 2, 3, 4, 5], 8, '검색어'));
    s.appendChild(c2);
    const c3 = card('해외에서 온 검색어', '한국 밖에서 검색한 말이에요. 같은 2주 합계예요.');
    c3.appendChild(folded(['검색어', '클릭', '노출', '클릭률', '순위', '많이 본 나라'], Object.entries(q.overseas).map(([k, r]) => [k, show(r.clicks), show(r.impressions), show(r.ctr, 'pct1'), show(r.position, 'num1'), r.countries.map(x => country(x)).join(', ')]), [1, 2, 3, 4], 10, '검색어'));
    s.appendChild(c3);
    const c4 = card('검색에서 눌린 페이지');
    c4.appendChild(folded(['페이지', '클릭', '노출', '클릭률', '순위'], Object.entries(q.pages).map(([k, r]) => [k, show(r.clicks), show(r.impressions), show(r.ctr, 'pct1'), show(r.position, 'num1')]), [1, 2, 3, 4], 8, '페이지'));
    s.appendChild(c4);
    return s;
  }

  function engagement(day, f, a) {
    const s = h('section', 'sec'); s.id = 'engagement';
    const e = f.engagement;
    add(s, h('h2', 'group', '이용과 재방문'), say(a.comments.engagement));
    const b = h('div', 'tiles six');
    const back = (n, x) => [n, x, 'pct', `${short(x.cohort)}에 활동한 ${C.fmt(x.base)}명 중`];
    [back('다음 날 다시 온 회원', e.return1), back('7일 안에 다시 온 회원', e.return7), back('새 회원이 다음 날 다시 옴', e.newbie_return1),
      ['활동 회원', e.members, 'num'], ['회원 1인당 이용', e.member_minutes, 'num1', '분'], ['평균 세션 시간', e.avg_session, 'sec', 'GA 기준']].forEach(([n, x, fm, note]) =>
      b.appendChild(add(h('div', 'tile'), h('p', 'k', n), h('p', 'v', show(x.value, fm) + (note === '분' ? '분' : '')), note && note !== '분' ? h('p', 'd', note) : null,
        add(h('p', 'd', '전날보다 '), chg(rel(x.value, x.prev))), add(h('p', 'd', '7일 평균보다 '), chg(rel(x.value, x.avg7))))));
    s.appendChild(b);
    const pc = v => v * 100;
    const r = trend('회원 재방문율', '가로축은 활동한 날이에요. 그날 들어온 회원 가운데 다시 들어온 사람의 비율(%)이에요. 7일이 아직 안 지난 날은 비워 뒀어요.', day,
      [['return7', '7일 안에 다시 옴', S2, pc], ['return1', '다음 날 다시 옴', S1, pc]], { unit: '%', digits: 0, endLabel: false });
    s.appendChild(r);
    if (f.traffic) {
      const hr = f.traffic.hours, hc = card('시간대별 사용자', '한국 시간, GA 기준이에요.');
      hc.appendChild(plot(h('div'), el => hourly(el, hr)));
      s.appendChild(hc);
    }
    const games = Object.entries(e.games);
    const up = games.filter(([, x]) => (x.value || 0) + (x.avg7 || 0) >= 40).map(([k, x]) => ({ k, x, d: (x.value || 0) - (x.avg7 || 0) })).sort((p, q) => q.d - p.d);
    const mv = card('많이 움직인 게임', '7일 평균보다 늘거나 준 판 수예요.');
    const mrow = p => [p.x.name, show(p.x.value), show(p.x.avg7), node(chg(rel(p.x.value, p.x.avg7)))];
    mv.appendChild(wide(['늘어난 게임', '판 수', '7일 평균', '변화'], up.filter(p => p.d > 0).slice(0, 5).map(mrow), [1, 2, 3]));
    mv.appendChild(wide(['줄어든 게임', '판 수', '7일 평균', '변화'], up.filter(p => p.d < 0).slice(-5).reverse().map(mrow), [1, 2, 3]));
    s.appendChild(mv);
    const total = games.reduce((n, [, x]) => n + (x.value || 0), 0);
    const gc = card('게임별 판 수', `이날 모두 ${C.fmt(total)}판. 혼자 ${C.fmt(e.modes.solo)} · AI ${C.fmt(e.modes.ai)} · 친구 ${C.fmt(e.modes.friend)}. 둘이 한 판은 두 판으로 세요.`);
    gc.appendChild(folded(['게임', '판 수', '전날보다', '평균보다', '회원'], games.map(([, x], i) => [`${i + 1}. ${x.name}`, show(x.value), node(chg(rel(x.value, x.prev))), node(chg(rel(x.value, x.avg7))), show(x.members)]), [1, 2, 3, 4], 12, '게임'));
    s.appendChild(gc);
    return s;
  }

  function hourly(el, hr) { // the date-based line chart with hours as labels
    const now = [...hr.today], avg = [...hr.avg7];
    el.replaceChildren();
    C.legend(el, [{ name: '이날', color: S1 }, { name: '7일 평균', color: FAINT }]);
    const NS = 'http://www.w3.org/2000/svg', W = Math.max(260, el.clientWidth), H = 150, L = 34, B = 20, T = 8;
    const mk = (t, at, p) => { const n = document.createElementNS(NS, t); for (const k in at) n.setAttribute(k, at[k]); p.appendChild(n); return n; };
    const svg = mk('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img', 'aria-label': '시간대별 사용자' }, el);
    const mx = Math.max(...now, ...avg, 1), step = Math.max(1, Math.ceil(mx / 3 / 50) * 50), top = step * Math.ceil(mx / step);
    const Y = v => H - B - (H - B - T) * v / top, bw = (W - L - 4) / 24;
    for (let v = 0; v <= top; v += step) { mk('line', { x1: L, x2: W - 4, y1: Y(v), y2: Y(v), class: v ? 'gridline' : 'axisline' }, svg); mk('text', { x: L - 6, y: Y(v) + 3.5, class: 'tick', 'text-anchor': 'end' }, svg).textContent = v; }
    now.forEach((v, i) => {
      const x = L + bw * i, w = Math.min(24, bw - 2), y = Y(v), r = Math.min(4, w / 2, H - B - y);
      if (v > 0) mk('path', { d: `M${x + 1},${H - B}V${y + r}Q${x + 1},${y} ${x + 1 + r},${y}H${x + 1 + w - r}Q${x + 1 + w},${y} ${x + 1 + w},${y + r}V${H - B}Z`, fill: S1 }, svg);
      if (i % 3 === 0) mk('text', { x: x + bw / 2, y: H - 5, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = i + '시';
    });
    mk('path', { d: avg.map((v, i) => (i ? 'L' : 'M') + (L + bw * (i + 0.5)) + ',' + Y(v)).join(''), fill: 'none', stroke: '#c3c2b7', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
    now.forEach((v, i) => {
      const hit = mk('rect', { x: L + bw * i, y: 0, width: bw, height: H, fill: 'transparent' }, svg);
      const on = e => C.showTip(e, `${i}시`, [{ color: S1, value: C.fmt(v), label: '이날' }, { color: '#c3c2b7', value: C.fmt(avg[i]), label: '7일 평균' }]);
      hit.addEventListener('pointermove', on); hit.addEventListener('pointerdown', on); hit.addEventListener('pointerleave', C.hideTip);
    });
  }

  function content(f, a) {
    const s = h('section', 'sec'); s.id = 'content';
    add(s, h('h2', 'group', '콘텐츠'), say(a.comments.content));
    const c = f.content;
    if (!c) return add(s, h('p', 'empty', '이날 콘텐츠 숫자를 못 가져왔어요'));
    const g = h('div', 'grid');
    const block = (title, desc, rows) => { const k = card(title, desc); C.table(k, ['', ''], rows.filter(Boolean).map(([n, v]) => [n, v]), { num: [1] }); k.querySelector('tr').remove(); g.appendChild(k); };
    const p = c.piece, r = c.region, t = c.tower, m = c.crime, sh = c.share;
    block('피스 경쟁전', `${p.week}W · ${p.day_no}일째 (7일 가운데)`, [
      ['피스를 딴 회원 (이번 주 누적)', show(p.players)], ['이날 새로 참가', '+' + show(p.players - p.players_prev)], ['지난주 같은 날까지', `${show(p.lastweek_players)}명`],
      ['모인 피스', show(p.pieces)], ['지난주 같은 날까지', `${show(p.lastweek_pieces)}개`], ['1위 피스', show(p.leader)], ['상위 10명이 가진 비율', show(p.top10_share, 'pct')], ['이날 피스를 쓴 회원', show(p.spenders)]]);
    if (r.season) block('지역대전', `${r.mode === 'pt' ? '퍼즐띵크 지역대전' : '슬리더링크 지역대항전'} · ${r.day_no}일째`, [
      ['페이지 사용자 (GA)', show(c.pages.region_war)], ['이번 시즌 참가 회원', show(r.members)], ['이날 새로 참가', '+' + show(r.joined)], ['이날 도전한 회원', show(r.challengers)], ['도전 횟수', show(r.tries)],
      ['칸을 차지한 회원', show(r.takers)], ['차지한 횟수', show(r.captures)]]);
    if (t.total_climbers) block('퍼즐의 탑', '한 층씩 올라가는 100층 탑', [
      ['페이지 사용자 (GA)', show(c.pages.puzzle_tower)], ['이날 오른 회원', show(t.climbers)], ['처음 오른 회원', '+' + show(t.new_climbers)], ['도전 → 클리어', `${show(t.attempts)} → ${show(t.clears)} (${show(t.clear_rate, 'pct')})`],
      ['지금까지 오른 회원', show(t.total_climbers)], ['10층 / 30층 / 50층 / 100층 넘은 사람', `${t.reach.f10} / ${t.reach.f30} / ${t.reach.f50} / ${t.reach.f100}`],
      ...(t.wall || []).slice(0, 2).map(w => [`많이 막힌 층: ${w.floor}층 ${w.name}`, `${w.people}명 ${w.tries}번 → ${w.clears}번`])]);
    block('퍼즐 크라임', '새로 시작한 사건과 끝까지 푼 사건', [
      ['페이지 사용자 (GA)', show(c.pages.puzzle_crime)], ['EP.1 시작 → 완료', `${m.ep1.starts} → ${m.ep1.finishes}`], ['EP.2 시작 → 완료', `${m.ep2.starts} → ${m.ep2.finishes}`], ['다시 풀기', show(m.ep1.redo + m.ep2.redo)]]);
    const by = sh.by || {}, sum = k => Object.entries(by).filter(([n]) => n.startsWith(k)).reduce((x, [, v]) => x + v, 0);
    block('공유와 공유 이벤트', '버튼을 누른 횟수예요', [
      ['카카오톡', show(sum('kakao'))], ['X', show(sum('x '))], ['스레드', show(sum('threads'))], ['이벤트 팝업을 본 회원', show(sh.popup_seen)], ['이날 인증한 게시글', show(sh.claims)], ['지금까지 인증', show(sh.claims_total)]]);
    return add(s, g);
  }

  function playApp(day, f, a, settled) { // the Play Store app; reports from before it was collected have no such part
    const x = f.app;
    if (!x) return null;
    const s = h('section', 'sec'); s.id = 'playapp';
    add(s, h('h2', 'group', '플레이스토어 앱'), say(a.comments.app));
    const b = h('div', 'tiles'), q = x.store, late = q && q.day !== day;
    const tile = (n, v, note, o) => b.appendChild(add(h('div', 'tile'), h('p', 'k', n), h('p', 'v', show(v.value)), h('p', 'd', note),
      add(h('p', 'd', '전날보다 '), chg(rel(v.value, v.prev), o)), add(h('p', 'd', '7일 평균보다 '), chg(rel(v.value, v.avg7), o))));
    tile('앱으로 들어온 사용자', x.users, '그날 앱을 켠 사람, GA 기준');
    if (q) {
      const at = late ? `${short(q.day)} 기준` : '플레이 콘솔';
      tile('새로 설치한 사람', q.installs, at);
      tile('지운 사람', q.uninstalls, at, { lower: true });
      tile('앱이 깔린 기기', q.active, at);
    }
    s.appendChild(b);
    if (late) s.appendChild(h('p', 'group-desc', `구글이 설치 숫자를 나흘쯤 늦게 올려서 ${short(q.day)} 숫자를 보여요. ${short(day)} 숫자는 올라오면 이 보고서에 채워져요.`));
    else if (q && settled.app) s.appendChild(h('p', 'group-desc', `설치 숫자는 ${short(settled.app)}에 채웠어요. 위 분석은 그 전에 쓴 글일 수 있어요.`));
    const g = h('div', 'grid');
    add(g, trend('앱으로 들어온 사용자와 깔린 기기', '최근 3주, 하루 숫자예요.', day, [['app_active', '깔린 기기', S2], ['app_users', '들어온 사용자', S1]]), trend('새로 설치한 사람', '최근 3주. 최근 며칠은 아직 안 올라와서 비어 있어요.', day, [['app_installs', '새로 설치', S1]]));
    return add(s, g);
  }

  const FEEL = { good: '좋은 말', bad: '아쉬운 말', ask: '바라는 점' };
  function reviews(day, f, a) { // stars and reviews left that day; reports from before they were collected have no such part
    const x = f.reviews;
    if (!x) return null;
    const s = h('section', 'sec'); s.id = 'reviews';
    add(s, h('h2', 'group', '별점과 리뷰'), say(a.comments.reviews));
    const b = h('div', 'tiles'), tile = (n, v, note) => b.appendChild(add(h('div', 'tile'), h('p', 'k', n), h('p', 'v', v), note ? h('p', 'd', note) : null));
    b.appendChild(add(h('div', 'tile'), h('p', 'k', '새로 남긴 별점'), h('p', 'v', show(x.new.value)), h('p', 'd', `전날 ${show(x.new.prev)}개`), h('p', 'd', `7일 평균 ${show(x.new.avg7, 'num1')}개`)));
    tile('평균 별점', x.avg === null ? '—' : show(x.avg, 'num1'), '이날 새로 남긴 것');
    tile('글이 있는 리뷰', show(x.text), `별점만 ${C.fmt(x.stars_only)}개`);
    tile('지금까지 모두', show(x.total), `평균 ${show(x.total_avg, 'num1')}점`);
    s.appendChild(b);
    if (x.edited) s.appendChild(h('p', 'group-desc', `전에 쓴 리뷰를 고친 것이 ${C.fmt(x.edited)}개 더 있어요. 새 별점 개수에는 넣지 않았어요.`));
    const fresh = x.games.filter(g => g.new), g = card('게임별 새 별점', '점수 칸은 그 점수를 준 사람 수예요.');
    if (fresh.length) g.appendChild(folded(['게임', '개수', '평균', '5점', '4점', '3점', '2점', '1점', '글'], fresh.map(r => [r.name, show(r.new), show(r.avg, 'num1'), ...r.dist.map(n => (n ? show(n) : '·')), r.text ? show(r.text) : '·']), [1, 2, 3, 4, 5, 6, 7, 8], 12, '게임'));
    else g.appendChild(h('p', 'empty', '이날 새로 남긴 별점이 없어요'));
    s.appendChild(g);
    if (x.texts.length) {
      const t = card('내용별 개수', '리뷰 글을 읽고 내용으로 나눴어요. 두 가지를 말한 글은 두 곳에 세요.');
      const topics = [...(a.review_topics || [])].sort((p, q) => q.items.length - p.items.length);
      t.appendChild(wide(['내용', '종류', '개수'], topics.map(p => {
        const nm = h('span', '', p.name); nm.appendChild(h('small', '', [...new Set(p.items.map(i => x.texts[i].game))].join(', ')));
        return [node(nm), FEEL[p.feel], show(p.items.length)];
      }), [2]));
      s.appendChild(t);
      const l = card('리뷰 글', '쓴 사람은 저장하지 않아요.'), ul = h('ul', 'rv');
      x.texts.forEach(r => ul.appendChild(add(h('li'), h('b', '', `${r.game} · ${r.stars}점${r.edited ? ' · 고친 글' : ''}`), h('span', '', r.body))));
      l.appendChild(ul); s.appendChild(l);
    }
    const all = card('게임별 누적', '지금까지 남은 별점이 많은 순서예요.');
    if (x.games.length) all.appendChild(folded(['게임', '모두', '평균'], [...x.games].sort((p, q) => q.total - p.total).map(r => [r.name, show(r.total), show(r.total_avg, 'num1')]), [1, 2], 6, '게임'));
    s.appendChild(all);
    s.appendChild(trend('새로 남긴 별점', '최근 3주, 하루 개수예요. 12월 24일 전에는 퍼즐 크라임에만 리뷰가 있었어요.', day, [['reviews', '새 별점', S1]]));
    return s;
  }

  function ads(day, f, a) {
    const s = h('section', 'sec'); s.id = 'ads';
    add(s, h('h2', 'group', '광고'), say(a.comments.ads));
    const x = f.ads;
    if (!x) return add(s, h('p', 'empty', '이날 애드센스 숫자가 아직 없어요. 들어오면 이 보고서에 채워져요.'));
    if (x.partial) s.appendChild(h('p', 'group-desc', '광고를 저녁에 켠 첫날이라 하루치 숫자가 아니에요.'));
    const t = x.total, b = h('div', 'tiles');
    [['수익', t.earnings, 'usd', ''], ['페이지 RPM', t.page_rpm, 'usd', '1,000페이지당'], ['노출 RPM', t.imp_rpm, 'usd3', '광고 1,000번당'], ['1,000판당 수익', t.per_1000_plays, 'usd', ''],
      ['조회가능률', t.viewability, 'pct', '실제로 화면에 보인 비율'], ['클릭', t.clicks, 'num', `클릭률 ${show(t.ctr, 'pct2')}`], ['노출', t.impressions, 'num', ''], ['광고가 나온 페이지뷰', t.pageviews, 'num', '']].forEach(([n, v, fm, note]) =>
      b.appendChild(add(h('div', 'tile'), h('p', 'k', n), h('p', 'v', show(v, fm)), note ? h('p', 'd', note) : null)));
    s.appendChild(b);
    if (day > '2026-12-17') {
      const g = h('div', 'grid');
      add(g, trend('하루 수익', '달러', day, [['revenue', '수익', S1]], { digits: 2, tickFmt: v => '$' + v }), trend('페이지 RPM', '1,000페이지당 달러', day, [['page_rpm', '페이지 RPM', S1]], { digits: 2, tickFmt: v => '$' + v }));
      s.appendChild(g);
    }
    const u = card('광고 자리별', '클릭 비중이 노출 비중보다 훨씬 크면 잘못 눌린 클릭일 수 있어요. 애드센스가 무효 클릭으로 볼 위험이 있어요.');
    u.appendChild(wide(['자리', '수익', '노출', '노출 비중', '클릭', '클릭 비중', '클릭률', '보인 비율', '노출 RPM'], Object.entries(x.units).filter(([, v]) => v.impressions).map(([k, v]) => {
      const nm = h('span', '', v.name); nm.appendChild(h('small', '', k));
      return [node(nm), show(v.earnings, 'usd'), show(v.impressions), show(v.impressions / t.impressions, 'pct'), show(v.clicks), show(v.click_share, 'pct'), show(v.ctr, 'pct2'), show(v.viewability, 'pct'), show(v.imp_rpm, 'usd3')];
    }), [1, 2, 3, 4, 5, 6, 7, 8]));
    s.appendChild(u);
    const g = card('나라별');
    const crow = (n, v) => [n, show(v.earnings, 'usd'), show(v.pageviews), show(v.page_rpm, 'usd'), show(v.imp_rpm, 'usd3'), show(v.clicks)];
    g.appendChild(folded(['나라', '수익', '페이지뷰', '페이지 RPM', '노출 RPM', '클릭'], [...(x.english ? [crow('영어권 합계', x.english)] : []), ...Object.entries(x.countries).map(([k, v]) => crow(country(k, v.name), v))], [1, 2, 3, 4, 5], 9, '나라'));
    s.appendChild(g);
    return s;
  }

  /* ---- updates and their effect */
  const VERD = { up: '올랐어요', down: '내렸어요', flat: '뚜렷한 변화 없음', new: '새로 생긴 것', short: '판단 불가' };
  const move = r => (r === null || r === undefined ? '' : r >= 2 ? ` (${(r + 1).toFixed(1)}배)` : ` (${signed(r)})`);
  function result(m) {
    const d = h('div', 'res'), top = h('div', 'top');
    add(top, h('span', '', m.label), h('span', 'num', `${show(m.before, m.fmt)} → ${show(m.after, m.fmt)}${m.verdict === 'new' ? '' : move(m.change)}`));
    const p = h('p'); p.appendChild(h('b', '', `${VERD[m.verdict]} `));
    p.appendChild(document.createTextNode(`(${m.window}일 비교) ${m.reading}` + (m.others !== null && m.others !== undefined ? ` 같은 기간 다른 게임 합계는 ${signed(m.others)}예요.` : '')));
    return add(d, top, p);
  }
  function results(box, list) { // readable ones as boxes, the ones nobody can judge yet on one line, overlaps once
    list.filter(m => m.verdict !== 'short').forEach(m => box.appendChild(result(m)));
    const no = list.filter(m => m.verdict === 'short');
    if (no.length) box.appendChild(h('p', 'wait', `비교할 이전 날이 없거나 하루뿐이라 아직 판단하지 않아요: ${no.map(m => `${m.label} ${show(m.after, m.fmt)}`).join(', ')}`));
    const over = [...new Set(list.flatMap(m => m.overlaps || []))];
    if (over.length) {
      const o = h('details', 'over'), ul = h('ul');
      over.forEach(t => ul.appendChild(h('li', '', t)));
      box.appendChild(add(o, h('summary', '', `같은 기간에 겹친 변경 ${over.length}건`), ul));
    }
  }
  function update(u, withDay) {
    const d = h('div', 'upd'), chips = h('div', 'chips');
    if (withDay) chips.appendChild(h('span', 'chip', short(u.ship)));
    chips.appendChild(h('span', 'chip', IDX.categories[u.category]));
    if ((u.prs || []).length) chips.appendChild(h('span', 'chip info', u.prs.map(n => '#' + n).join(' ')));
    add(d, chips, h('h4', '', u.title), h('p', 'what', u.what));
    const wait = u.results.filter(r => r.due);
    results(d, u.results.filter(r => !r.due));
    if (wait.length) {
      const first = w => { const x = wait.filter(r => r.window === w).map(r => r.due).sort(); return x.length ? `${w}일 비교 ${short(x[0])}${x[x.length - 1] !== x[0] ? '부터' : ''}` : null; };
      d.appendChild(h('p', 'wait', `결과가 실릴 보고서: ${[3, 7].map(first).filter(Boolean).join(', ')}. 볼 숫자는 ${[...new Set(wait.map(r => r.label))].join(', ')}.`));
    }
    if (!u.results.length) d.appendChild(h('p', 'wait', '숫자로 효과를 재기 어려운 변경이라 기록만 남겨요.'));
    return d;
  }
  function updates(day, D) {
    const a = D.analysis, s = h('section', 'sec'); s.id = 'updates';
    add(s, h('h2', 'group', '업데이트와 효과'), say(a.comments.impact));
    if (D.due.length) {
      const c = card('이날 결과가 나온 업데이트', '배포한 날은 빼고, 앞뒤 같은 기간의 하루 평균을 비교했어요.');
      const by = new Map();
      D.due.forEach(m => { const k = `${short(m.ship)} ${m.title}`; by.set(k, [...(by.get(k) || []), m]); });
      by.forEach((ms, k) => { const u = h('div', 'upd'); u.appendChild(h('h4', '', k)); results(u, ms); c.appendChild(u); });
      s.appendChild(c);
    }
    const c = card(`${short(day)}에 배포한 업데이트 ${a.updates.length}건`, '효과는 3일, 7일이 지난 뒤에 여기 채워져요.');
    a.updates.forEach(u => c.appendChild(update(u)));
    if (!a.updates.length) c.appendChild(h('p', 'empty', '이날은 배포한 변경이 없어요'));
    const ms = (D.facts.shipped || {}).merges || [];
    if (ms.length) {
      const d = h('details'); d.appendChild(h('summary', '', `배포 기록 원문 ${ms.length}건`));
      const ul = h('ul'); ms.forEach(m => ul.appendChild(h('li', '', `${m.time} ${m.subject}`)));
      add(d, ul); c.appendChild(d);
    }
    return add(s, c);
  }

  function advice(a) {
    const s = h('section', 'sec'); s.id = 'advice';
    s.appendChild(h('h2', 'group', '분석가의 조언'));
    if ((a.followup || []).length) {
      const c = card('지난 조언 점검');
      const ul = h('ul', 'imp-t'); a.followup.forEach(x => ul.appendChild(h('li', '', `${x.title}: ${x.note}`)));
      add(c, ul); s.appendChild(c);
    }
    Object.entries(IDX.groups).forEach(([k, name]) => {
      const c = card(name);
      a.advice.filter(x => x.group === k).forEach(x => {
        const d = h('div', 'adv'), ev = h('ul', 'ev'); d.id = 'adv-' + a.advice.indexOf(x);
        x.evidence.forEach(e => { const li = h('li', '', e.label); li.appendChild(h('b', '', e.text)); ev.appendChild(li); });
        const how = h('p'); how.appendChild(h('b', '', '이렇게 해요: ')); how.appendChild(document.createTextNode(x.how));
        add(d, h('h4', '', x.title), h('p', '', x.why), how, ev);
        c.appendChild(d);
      });
      s.appendChild(c);
    });
    return s;
  }

  function adWatch(w) { // odd ad clicks and Google's ad serving limit (scripts/bizreport/adwatch.py)
    if (w === undefined) return []; // reports from before the check
    if (!w || !w.checked) return [add(h('section', 'stock-low'), h('h3', '', '⚠ 광고 클릭을 확인하지 못했어요'), h('p', '', '애드센스 숫자가 들어오지 않았어요. 구글 로그인이 끊겼을 수 있어요.'))];
    const out = [];
    if (w.alerts.length) {
      const ul = h('ul'), stop = w.alerts.some(x => x.level === 'stop');
      w.alerts.forEach(x => ul.appendChild(add(h('li'), h('b', '', `${x.level === 'stop' ? '끄기' : '지켜보기'} · ${x.name}`), h('span', '', x.text), h('span', '', `→ ${x.do}`))));
      out.push(add(h('section', 'stock-low'), h('h3', '', `⚠ 광고 클릭 ${stop ? '급등 경고' : '주의'} ${w.alerts.length}개`), ul, h('p', '', '잘못 눌리거나 저절로 눌린 클릭이 쌓이면 구글이 광고를 제한할 수 있어요.')));
    }
    if (w.limited) out.push(h('p', 'stock-ok', '⛔ 애드센스 광고 게재 제한이 걸려 있어요'));
    else if (w.limited === false && w.was_limited) out.push(h('p', 'stock-ok', '🎉 애드센스 광고 게재 제한이 풀렸어요'));
    if (!w.alerts.length) out.push(h('p', 'stock-ok', '✓ 이상한 광고 클릭은 없어요'));
    return out;
  }

  function stock(k) { // puzzle pools: a warning box when one runs low, else one line that says the check ran
    if (k === undefined) return null; // reports from before the check
    if (!k) return h('p', 'stock-ok', '퍼즐 재고를 확인하지 못했어요');
    const low = k.pools.filter(r => r.low), next = k.pools.find(r => r.days !== null);
    if (!low.length) return h('p', 'stock-ok', `✓ 퍼즐 재고는 모두 ${k.limit}일치 이상이에요` + (next ? ` · 가장 적은 건 ${next.name} ${C.fmt(next.days)}일치` : ''));
    const box = h('section', 'stock-low'), ul = h('ul');
    low.forEach(r => {
      const li = h('li');
      add(li, h('b', '', `${r.name} ${r.days ? `${C.fmt(r.days)}일치` : r.left ? '하루치도 안 돼요' : '바닥났어요'}`),
        h('span', '', `${C.fmt(r.left)}판 남음 · 하루 ${C.fmt(Math.ceil(r.per_day))}판 · ${r.left ? '바닥나면' : '지금'} ${r.empty}`));
      ul.appendChild(li);
    });
    return add(box, h('h3', '', `⚠ 퍼즐 재고 경고 ${low.length}개`), ul, h('p', '', `${k.as_of} 기준. 최근 7일 중 가장 많이 쓴 날의 속도로 ${k.limit}일을 못 버티는 재고예요.`));
  }

  function tributes(rows) { // 퍼즐의 탑 100층: climbers whose tribute column is still to be written
    if (!rows || !rows.length) return null;
    const box = h('section', 'stock-low'), ul = h('ul');
    rows.forEach(r => ul.appendChild(add(h('li'), h('b', '', `${r.name} 님 · ${r.cleared}`), h('span', '', r.wants ? '닉네임과 아이콘을 골랐어요. 칼럼을 쓰면 돼요' : '아직 선택 창에 답하지 않았어요'))));
    return add(box, h('h3', '', `퍼즐의 탑 100층 헌정 칼럼을 기다리는 분 ${rows.length}명`), ul);
  }

  async function dayPage(day) {
    const D = await (await fetch(`/data/${day}.json`)).json(), f = D.facts, a = D.analysis;
    const days = IDX.days.map(d => d.day), i = days.indexOf(day);
    const nav = h('div', 'daynav');
    const step = (d, label) => { if (!d) return h('span', 'off', label); const x = h('a', '', label); x.href = '#/' + d; return x; };
    add(nav, step(days[i + 1], '이전'), h('h1', '', long(day)), step(days[i - 1], '다음'));
    const lead = h('section', 'lead'), ul = h('ul');
    a.summary.forEach(x => ul.appendChild(h('li', '', x)));
    add(lead, h('h2', '', a.headline), ul);
    const first = a.advice.filter(x => x.top).concat(a.advice.filter(x => !x.top)).slice(0, 3), todo = h('div', 'todo'), ol = h('ol');
    const jumpTo = id => document.getElementById(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    first.forEach(x => {
      const li = h('li'), b = h('button', '', x.title); b.type = 'button';
      b.onclick = () => jumpTo('adv-' + a.advice.indexOf(x));
      li.appendChild(b); ol.appendChild(li);
    });
    add(todo, h('h3', '', '먼저 할 일'), ol); lead.appendChild(todo);
    const jump = h('nav', 'jump'); jump.setAttribute('aria-label', '항목 바로가기');
    [['traffic', '유입'], ['search', '검색'], ['engagement', '이용·재방문'], ['content', '콘텐츠'], ...(f.reviews ? [['reviews', '리뷰']] : []), ...(f.app ? [['playapp', '앱']] : []), ['ads', '광고'], ['updates', '업데이트'], ['advice', '조언']].forEach(([id, n]) => {
      const b = h('button', '', n); b.type = 'button';
      b.onclick = () => jumpTo(id);
      jump.appendChild(b);
    });
    const ev = IDX.events.filter(e => e.start <= day && (!e.end || e.end >= day));
    const note = `${a.written_at} 작성` + (a.mode === 'backfill' ? ' · 보고서를 처음 만들 때 지난 숫자로 되짚어 쓴 글이에요' : '') + (f.errors && Object.keys(f.errors).length ? ` · 못 가져온 자료: ${Object.keys(f.errors).join(', ')}` : '');
    app.replaceChildren(nav, h('p', 'stamp', note), ...[...adWatch(f.ads_watch), stock(f.stock), tributes(f.tributes)].filter(Boolean), lead, tiles(day, f.headline));
    if (ev.length) { const c = card('숫자를 읽을 때 알아둘 것'), u = h('ul', 'imp-t'); ev.forEach(e => u.appendChild(h('li', '', e.label))); add(c, u); app.appendChild(c); }
    add(app, jump, traffic(day, f, a), search(day, f, a, D.settled), engagement(day, f, a), content(f, a), reviews(day, f, a), playApp(day, f, a, D.settled), ads(day, f, a), updates(day, D), advice(a));
    document.title = `${short(day)} · 퍼즐띵크 사업보고서`;
    flush();
  }

  function archivePage() {
    app.replaceChildren(h('h2', 'group', '지난 보고서'), h('p', 'group-desc', `${IDX.days.length}일치가 있어요. 한 번 올린 보고서는 지우거나 고쳐 쓰지 않고, 늦게 확정되는 숫자만 덧붙여요.`));
    let month = '', ul = null;
    IDX.days.forEach(d => {
      if (d.day.slice(0, 7) !== month) { month = d.day.slice(0, 7); app.appendChild(h('h3', 'month', `${month.slice(0, 4)}년 ${+month.slice(5)}월`)); ul = h('ul', 'arc'); app.appendChild(ul); }
      const li = h('li'), x = h('a'); x.href = '#/' + d.day;
      const t = d.tiles;
      add(x, h('h3', '', long(d.day)), h('p', 'hl', d.headline), h('p', 'nums', `방문자 ${show(t.visits)} · 새 회원 ${show(t.signups)} · ${show(t.plays)}판 · 광고 ${show(t.revenue, 'usd')} · 업데이트 ${d.updates}건`));
      li.appendChild(x); ul.appendChild(li);
    });
    document.title = '지난 보고서 · 퍼즐띵크 사업보고서';
  }

  function updatesPage() {
    app.replaceChildren(h('h2', 'group', '업데이트 효과'), h('p', 'group-desc', '배포한 변경을 모두 모았어요. 배포한 날은 빼고 앞뒤 3일, 7일의 하루 평균을 비교해요. 전후 비교는 원인을 증명하지 않아요. 겹친 변경이 있으면 함께 적어요.'));
    const ctr = h('div', 'ctrls'), list = h('section', 'card');
    let cat = 'all', only = false;
    const draw = () => {
      const xs = IDX.updates.filter(u => (cat === 'all' || u.category === cat) && (!only || u.results.some(r => !r.due)));
      list.replaceChildren(...xs.map(u => update(u, true)));
      if (!xs.length) list.appendChild(h('p', 'empty', '해당하는 업데이트가 없어요'));
    };
    const sel = h('select'); sel.setAttribute('aria-label', '종류');
    [['all', '모든 종류'], ...Object.entries(IDX.categories)].forEach(([v, n]) => { const o = h('option', '', n); o.value = v; sel.appendChild(o); });
    sel.onchange = () => { cat = sel.value; draw(); };
    const lab = h('label', 'chk'), box = h('input'); box.type = 'checkbox'; box.onchange = () => { only = box.checked; draw(); };
    add(lab, box, document.createTextNode('결과가 나온 것만'));
    add(ctr, sel, lab); add(app, ctr, list); draw();
    document.title = '업데이트 효과 · 퍼즐띵크 사업보고서';
  }

  async function route() {
    const p = location.hash.replace(/^#\/?/, '');
    const day = IDX.days.some(d => d.day === p) ? p : IDX.days[0].day;
    const page = p === 'archive' || p === 'updates' ? p : 'day';
    document.querySelectorAll('[data-nav]').forEach(x => { if (x.dataset.nav === page && (page !== 'day' || day === IDX.days[0].day)) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    C.hideTip();
    if (page === 'archive') archivePage(); else if (page === 'updates') updatesPage(); else await dayPage(day);
    window.scrollTo(0, 0);
  }

  fetch('/data/index.json').then(r => r.json()).then(j => {
    IDX = j;
    document.getElementById('foot').textContent = `${j.built_at}에 만든 페이지예요. 방문자·회원·판 수는 퍼즐띵크 데이터베이스, 유입·시간대는 구글 애널리틱스, 검색은 서치 콘솔, 광고는 애드센스 숫자예요.`;
    window.addEventListener('hashchange', route);
    let w = innerWidth, t;
    window.addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; clearTimeout(t); t = setTimeout(route, 200); } });
    return route();
  }).catch(e => { app.replaceChildren(h('p', 'empty', '보고서를 불러오지 못했어요. 새로고침해 주세요.')); console.error(e); });
})();
