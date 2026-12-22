/* PUZZLTHINK 지표 — renders data.json (built by scripts/dashboard/build.py). */
(function () {
  'use strict';
  const C = window.Charts;
  const { fmt, md, mdw, h } = C;
  const SERIES = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'];
  const OTHER = '#5d5f60';
  const FUNNEL = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95']; // ordinal ramp, validated on the dark surface
  const $ = id => document.getElementById(id);
  let DATA = null;
  let RANGE = localStorage.getItem('pt-range') || '30';

  function colorsFor(keys) { // colour follows the entity: fixed slot by overall rank, "기타" gray
    const out = {};
    let s = 0;
    keys.forEach(k => { out[k] = k === '기타' || k === '(기타)' ? OTHER : (s < SERIES.length ? SERIES[s++] : OTHER); });
    return out;
  }

  function rangeIdx() {
    const n = DATA.days.length;
    return RANGE === 'all' ? 0 : Math.max(0, n - (+RANGE));
  }
  const sl = arr => arr.slice(rangeIdx());
  const sum = arr => arr.reduce((a, b) => a + (b || 0), 0);
  function prevWindow(arr) { // the same-length window right before the selected range (null if it is not all there)
    const a = rangeIdx(), len = DATA.days.length - a;
    if (a - len < 0) return null;
    return arr.slice(a - len, a);
  }
  function chgNode(cur, prev, goodUp) {
    const s = h('span', 'chg');
    if (prev === null || prev === undefined) { s.textContent = ''; return { node: s }; }
    if (!prev) { s.textContent = cur ? '새로' : ''; s.className = 'chg new'; return { node: s }; }
    const p = (cur - prev) / prev;
    if (Math.abs(p) < 0.03) { s.textContent = '±0%'; s.className = 'chg flat'; }
    else { s.textContent = (p > 0 ? '▲' : '▼') + Math.abs(p * 100).toFixed(0) + '%'; s.className = 'chg ' + ((p > 0) === (goodUp !== false) ? 'good' : 'bad'); }
    return { node: s };
  }

  /* ---------------- header, insights, tiles (fixed to the last finished day) */
  function header() {
    const ref = DATA.ref_day;
    $('asof').textContent = `${mdw(ref)} 기준 · 매일 아침 7시 갱신 · 생성 ${DATA.generated_at}`;
  }

  function insights() {
    const ul = $('insight-list');
    ul.replaceChildren();
    if (!DATA.insights.length) { ul.appendChild(h('li', '', '특별히 튀는 변화가 없어요. 평소와 비슷한 하루였어요.')); return; }
    const icon = { up: '▲', down: '▼', new: '★', info: '!' };
    DATA.insights.forEach(it => {
      const li = h('li');
      const i = h('span', 'ic ' + it.tone, icon[it.tone] || '•');
      i.setAttribute('aria-label', { up: '좋아짐', down: '나빠짐', new: '새로움', info: '알림' }[it.tone] || '');
      li.appendChild(i);
      li.appendChild(h('span', '', it.text));
      ul.appendChild(li);
    });
  }

  function tiles() {
    const box = $('tiles');
    box.replaceChildren();
    DATA.kpis.forEach(k => {
      const t = h('div', 'tile');
      t.appendChild(h('p', 'k', k.label + (k.day && k.day !== DATA.ref_day ? ` (${md(k.day)})` : '')));
      const v = h('p', 'v', k.value === null ? '—' : fmt(k.value, k.unit === '위' ? 1 : 0));
      v.appendChild(h('small', '', k.unit));
      t.appendChild(v);
      const d = h('p', 'd');
      if (k.delta !== null && k.delta !== undefined) {
        const up = k.delta > 0;
        const good = Math.abs(k.delta) < 0.03 ? 'flat' : (up === k.good_up ? 'good' : 'bad');
        d.appendChild(h('b', good, (up ? '▲' : '▼') + Math.abs(k.delta * 100).toFixed(0) + '%'));
        d.appendChild(document.createTextNode(` 7일 평균 ${fmt(k.avg7, k.unit === '위' ? 1 : 0)}`));
      } else d.textContent = '비교할 날이 아직 없어요';
      t.appendChild(d);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      t.appendChild(svg);
      C.spark(svg, k.spark, SERIES[0]);
      box.appendChild(t);
    });
  }

  /* ---------------- trend small multiples: daily (faint) + 7-day moving average */
  function trendCard(parent, title, key, opts) {
    opts = opts || {};
    const full = DATA.metrics[key] || [];
    const card = h('section', 'card mini');
    const hd = h('h3', '', title);
    const vals = sl(full).filter(v => v !== null && v !== undefined);
    hd.appendChild(h('span', 'now', opts.sub || (vals.length ? `기간 합계 ${fmt(sum(vals))}` : '')));
    card.appendChild(hd);
    const body = h('div');
    card.appendChild(body);
    parent.appendChild(card);
    const ma = C.movingAvg(full, 7);
    const days = sl(DATA.days);
    let partialFrom;
    if (opts.partialAfter) { const i = days.indexOf(opts.partialAfter); partialFrom = i >= 0 ? i + 1 : undefined; }
    C.line(body, days, [
      { name: '일별', values: sl(full), color: opts.color || SERIES[0], faint: true, width: 1.5, digits: opts.digits },
      { name: '7일 평균', values: sl(ma), color: opts.color || SERIES[0], digits: opts.digits !== undefined ? opts.digits : 0 },
    ], { height: 130, unit: opts.unit, invert: opts.invert, zero: opts.zero, digits: opts.digits, partialFrom, tickFmt: opts.tickFmt, emptyMsg: opts.emptyMsg, fmtEnd: v => (Math.abs(v) >= 1e4 ? C.compact(v) : fmt(v, opts.digits || 0)) });
  }

  function trends() {
    const g = $('trends');
    g.replaceChildren();
    trendCard(g, '방문자 (사이트 집계)', 'visits', { unit: '명' });
    trendCard(g, 'GA 사용자', 'ga_users', { unit: '명' });
    trendCard(g, '플레이 판 수', 'plays', { unit: '판' });
    trendCard(g, '활동 회원 (로그인 DAU)', 'dau', { unit: '명' });
    trendCard(g, '대전 기록을 남긴 회원', 'players', { unit: '명' });
    trendCard(g, '가입', 'signups', { unit: '명' });
    trendCard(g, '카카오톡 공유 (초대 포함)', 'kakao_shares', { unit: '회' });
    trendCard(g, 'X 공유', 'x_shares', { unit: '회' });
    trendCard(g, '스레드 공유', 'threads_shares', { unit: '회' });
    trendCard(g, '퍼즐 크라임 배너 클릭', 'pc_banner', { unit: '회' });
    trendCard(g, '트레일러 재생 (끝까지 본 수는 아래)', 'pc_trailer', { unit: '회' });
    trendCard(g, '트레일러 끝까지 봄', 'pc_trailer_end', { unit: '회' });
    trendCard(g, '최대 동시 접속', 'online_peak', { unit: '명', level: true, sub: '하루 중 최고' });
    trendCard(g, '회원 1인당 활동 시간', 'play_minutes', { unit: '분', level: true, digits: 1, sub: '분 / 활동 회원' });
  }

  /* ---------------- traffic */
  function stackChart(id, stackKey, opts) {
    const st = DATA.stacks[stackKey];
    const el = $(id);
    if (!st || !st.keys.length) return C.empty(el);
    const colors = colorsFor(st.keys);
    const vals = {};
    st.keys.forEach(k => { vals[k] = sl(st.values[k]); });
    const keys = st.keys.slice().sort((a, b) => (a === '기타') - (b === '기타')); // 기타 on top of the stack
    C.stacked(el, sl(DATA.days), keys, vals, colors, opts);
  }

  function rankItems(stackKey, top) {
    const st = DATA.stacks[stackKey];
    if (!st) return [];
    return st.keys.map(k => ({ key: k, cur: sum(sl(st.values[k])), prev: prevWindow(st.values[k]) }))
      .map(r => ({ ...r, prev: r.prev === null ? null : sum(r.prev) }))
      .filter(r => r.cur > 0).sort((a, b) => (a.key === '기타') - (b.key === '기타') || b.cur - a.cur).slice(0, top);
  }

  function sources() {
    const el = $('sources');
    el.replaceChildren();
    const rows = rankItems('sources', 11).filter(r => r.key !== '기타' && r.key !== '(기타)').slice(0, 10);
    if (!rows.length) return C.empty(el);
    const total = sum(DATA.stacks.sources.keys.map(k => sum(sl(DATA.stacks.sources.values[k]))));
    C.table(el, ['소스 / 매체', '세션', '비중', '변화'], rows.map(r => [r.key, fmt(r.cur), (100 * r.cur / total).toFixed(0) + '%', chgNode(r.cur, r.prev)]), { num: [1, 2, 3] });
  }

  function hbarStack(id, stackKey, top, unit, opts) {
    opts = opts || {};
    const rows = rankItems(stackKey, top + 1).filter(r => r.key !== '기타' && r.key !== '(기타)').slice(0, top);
    const colors = opts.entityColors ? colorsFor(DATA.stacks[stackKey].keys) : null;
    const total = sum(DATA.stacks[stackKey] ? DATA.stacks[stackKey].keys.map(k => sum(sl(DATA.stacks[stackKey].values[k]))) : []);
    C.hbars($(id), rows.map(r => {
      let note = '';
      if (opts.change && r.prev !== null) note = !r.prev ? '새로' : ((r.cur - r.prev) / r.prev >= 0 ? '+' : '') + Math.round(100 * (r.cur - r.prev) / r.prev) + '%';
      return { label: r.key, value: r.cur, color: colors ? colors[r.key] : undefined, note, tip: total ? `전체의 ${(100 * r.cur / total).toFixed(1)}%` : '' };
    }), { unit, labelWidth: opts.labelWidth, valW: opts.change ? 96 : 70 });
  }

  /* ---------------- search */
  function searchTrends() {
    const g = $('search-trends');
    g.replaceChildren();
    const after = DATA.gsc_ref_day;
    trendCard(g, '검색 클릭', 'gsc_clicks', { unit: '회', partialAfter: after, color: SERIES[0] });
    trendCard(g, '검색 노출', 'gsc_impr', { unit: '회', partialAfter: after, color: SERIES[0] });
    trendCard(g, '클릭률 (CTR)', 'gsc_ctr', { unit: '%', level: true, digits: 1, sub: '클릭 ÷ 노출', partialAfter: after, color: SERIES[0] });
    trendCard(g, '평균 검색 순위', 'gsc_pos', { unit: '위', level: true, digits: 1, invert: true, zero: false, sub: '위로 갈수록 좋아요', partialAfter: after, color: SERIES[0] });
  }

  function windowKey() { return RANGE === 'all' ? 'all' : RANGE; }

  function queries() {
    const el = $('queries');
    el.replaceChildren();
    const w = DATA.gsc_windows[windowKey()];
    if (!w || !w.queries.length) return C.empty(el);
    $('q-desc').textContent = `${md(w.start)} – ${md(w.end)} 클릭순. ★ = 최근 7일 TOP 20에 새로 들어온 검색어.`;
    const w7 = DATA.gsc_windows['7'], wp = DATA.gsc_windows.prev7;
    const top = ws => new Set((ws ? ws.queries : []).slice().sort((a, b) => b[1] - a[1]).slice(0, 20).map(q => q[0]));
    const t7 = top(w7), tp = top(wp);
    const rows = w.queries.slice().sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 20).map(q => {
      const name = h('span', '', q[0]);
      if (t7.has(q[0]) && !tp.has(q[0]) && tp.size) name.appendChild(h('span', 'chg new', ' ★'));
      return [{ node: name }, fmt(q[1]), fmt(q[2]), (q[3] * 100).toFixed(1) + '%', q[4].toFixed(1)];
    });
    C.table(el, ['검색어', '클릭', '노출', 'CTR', '순위'], rows, { num: [1, 2, 3, 4] });
  }

  function pages() {
    const el = $('pages');
    el.replaceChildren();
    const w = DATA.gsc_windows[windowKey()];
    if (!w || !w.pages.length) return C.empty(el);
    C.table(el, ['페이지', '클릭', '노출', '순위'], w.pages.slice(0, 10).map(p => [decodeURIComponent(p[0]), fmt(p[1]), fmt(p[2]), p[4].toFixed(1)]), { num: [1, 2, 3] });
  }

  /* ---------------- games */
  function modes() {
    const m = DATA.metrics;
    const vals = { 'AI 대전': sl(m.plays_ai), '사람 대전': sl(m.plays_friend), '혼자': sl(m.plays_solo) };
    const keys = ['AI 대전', '사람 대전', '혼자'];
    C.stacked($('modes'), sl(DATA.days), keys, vals, { 'AI 대전': SERIES[0], '사람 대전': SERIES[1], '혼자': SERIES[2] }, { bars: true, unit: '판' });
  }
  function rooms() {
    const m = DATA.metrics;
    C.stacked($('rooms'), sl(DATA.days), ['오픈 대전', '친구 방'], { '오픈 대전': sl(m.open_plays), '친구 방': sl(m.friend_plays) },
      { '오픈 대전': SERIES[0], '친구 방': SERIES[1] }, { bars: true, unit: '판' });
  }

  /* ---------------- per game, per day: game × day table, detail charts */
  const GD_METRICS = [['plays', '판 수', '판'], ['players', '플레이어', '명'], ['views', 'GA 조회', '회'], ['first', '신규 첫 판', '명']];
  let GD_METRIC = localStorage.getItem('pt-gd-metric') || 'plays';
  let GD_SORT = { col: 'sum', dir: -1 };
  let GD_GAME = localStorage.getItem('pt-gd-game') || '';
  const pctTxt = p => (p === null || p === undefined || !isFinite(p)) ? '—' : (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p * 100).toFixed(Math.abs(p) < 0.1 ? 1 : 0) + '%';
  const avgFmt = v => (v === null || v === undefined) ? '—' : fmt(v, v < 10 && v % 1 ? 1 : 0);

  function segButtons(el, opts, cur, onPick) {
    el.replaceChildren();
    opts.forEach(([val, label]) => {
      const b = h('button', '', label);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(val === cur));
      b.addEventListener('click', () => onPick(val));
      el.appendChild(b);
    });
  }

  function weekChange(full) { // last 7 finished days vs the 7 before; null unless all 14 days exist
    const n = full.length;
    if (n < 14) return null;
    const a = full.slice(n - 7), b = full.slice(n - 14, n - 7);
    if (a.some(v => v === null) || b.some(v => v === null)) return null;
    const sa = sum(a), sb = sum(b);
    return sb ? sa / sb - 1 : null;
  }

  function gameTable() {
    segButtons($('gd-metric'), GD_METRICS.map(m => [m[0], m[1]]), GD_METRIC, v => { GD_METRIC = v; localStorage.setItem('pt-gd-metric', v); gameTable(); });
    const el = $('game-table');
    el.replaceChildren();
    const rows = DATA.game_daily || [];
    if (!rows.length) return C.empty(el);
    const a = rangeIdx(), days = DATA.days.slice(a);
    const unit = (GD_METRICS.find(m => m[0] === GD_METRIC) || [])[2] || '';
    const list = rows.map(r => {
      const full = r.s[GD_METRIC] || DATA.days.map(() => null);
      const v = full.slice(a), vals = v.filter(x => x !== null && x !== undefined);
      const tot = vals.length ? sum(vals) : null;
      return { r, v, tot, avg: vals.length ? tot / vals.length : null, chg: weekChange(full), max: Math.max(1, ...vals) };
    }).filter(x => x.tot !== null);
    const key = x => {
      const c = GD_SORT.col;
      if (c === 'name') return x.r.name;
      if (c === 'sum') return x.tot;
      if (c === 'avg') return x.avg;
      if (c === 'chg') return x.chg;
      return x.v[+c.slice(2)];
    };
    list.sort((p, q) => {
      const kp = key(p), kq = key(q);
      if (kp === null || kp === undefined) return 1;
      if (kq === null || kq === undefined) return -1;
      if (typeof kp === 'string') return GD_SORT.dir * kp.localeCompare(kq, 'ko');
      return GD_SORT.dir < 0 ? kq - kp : kp - kq;
    });
    const wrap = h('div', 'scroll-x gt-wrap');
    const t = h('table', 'gt');
    const hr = h('tr');
    const cols = [['name', '게임'], ['sum', '합계'], ['avg', '일평균'], ['chg', '7일 변화']].concat(days.map((d, i) => ['d:' + i, md(d)]).reverse());
    cols.forEach(([c, label], ci) => {
      const th = h('th', (ci ? 'n' : 'g') + (GD_SORT.col === c ? ' on' : ''));
      const b = h('button', '', label + (GD_SORT.col === c ? (GD_SORT.dir < 0 ? ' ▾' : ' ▴') : ''));
      b.type = 'button';
      b.addEventListener('click', () => { GD_SORT = GD_SORT.col === c ? { col: c, dir: -GD_SORT.dir } : { col: c, dir: c === 'name' ? 1 : -1 }; gameTable(); });
      th.appendChild(b);
      hr.appendChild(th);
    });
    t.appendChild(hr);
    list.forEach(x => {
      const tr = h('tr', x.r.key === GD_GAME ? 'sel' : '');
      tr.tabIndex = 0;
      const pick = () => { GD_GAME = x.r.key; localStorage.setItem('pt-gd-game', GD_GAME); gameTable(); gameDetail(); $('gd-detail-card').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      tr.addEventListener('click', pick);
      tr.addEventListener('keydown', e => { if (e.key === 'Enter') pick(); });
      const td0 = h('td', 'g');
      td0.appendChild(h('span', 'gname', x.r.name));
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'gspark');
      svg.setAttribute('aria-hidden', 'true');
      td0.appendChild(svg);
      tr.appendChild(td0);
      C.spark(svg, x.v, SERIES[0]);
      tr.appendChild(h('td', 'n', fmt(x.tot)));
      tr.appendChild(h('td', 'n', avgFmt(x.avg)));
      const tc = h('td', 'n');
      if (x.chg !== null) tc.appendChild(h('span', 'chg ' + (Math.abs(x.chg) < 0.03 ? 'flat' : x.chg > 0 ? 'good' : 'bad'), pctTxt(x.chg)));
      else tc.textContent = '—';
      tr.appendChild(tc);
      x.v.slice().reverse().forEach(v => {
        const td = h('td', 'n hc', v === null || v === undefined ? '·' : fmt(v));
        if (v) td.style.background = `rgba(57,135,229,${(0.06 + 0.42 * v / x.max).toFixed(3)})`; // CSSOM, allowed by the CSP
        tr.appendChild(td);
      });
      t.appendChild(tr);
    });
    wrap.appendChild(t);
    el.appendChild(wrap);
    const note = { plays: '판 수 = 끝난 판(비회원 포함, 2인 대전은 2). 퍼즐 크라임은 끝낸 수사 수.', players: '플레이어 = 그날 그 게임을 시작하거나 끝낸 회원 수(비회원 제외).', views: 'GA 조회 = 그 게임 페이지(방·가이드 포함) 페이지뷰.', first: '신규 첫 판 = 그날·전날 가입한 회원 중 처음 기록한 판이 이 게임인 수.' }[GD_METRIC];
    $('gd-desc').textContent = `게임마다 날짜별 숫자(${unit})예요. 제목을 누르면 그 열로 정렬하고, 게임을 누르면 아래에 자세히 보여요. ${note} 7일 변화 = 최근 7일 vs 그 전 7일.`;
  }

  function impactFor(game) { return ((DATA.impact || {}).events || []).filter(e => e.game === game); }

  function detailChart(parent, title, defs, markers, unit, sub) {
    const card = h('section', 'card mini');
    const hd = h('h3', '', title);
    if (sub) hd.appendChild(h('span', 'now', sub));
    card.appendChild(hd);
    const body = h('div');
    card.appendChild(body);
    parent.appendChild(card);
    C.line(body, sl(DATA.days), defs, { height: 130, unit, markers, fmtEnd: v => fmt(v) });
  }

  function gameDetail() {
    const rows = DATA.game_daily || [];
    const sel = $('gd-game');
    if (!rows.length) return;
    if (!rows.some(r => r.key === GD_GAME)) GD_GAME = rows[0].key;
    if (sel.options.length !== rows.length) {
      sel.replaceChildren();
      rows.forEach(r => { const o = h('option', '', r.name); o.value = r.key; sel.appendChild(o); });
      sel.onchange = () => { GD_GAME = sel.value; localStorage.setItem('pt-gd-game', GD_GAME); gameTable(); gameDetail(); };
    }
    sel.value = GD_GAME;
    const r = rows.find(x => x.key === GD_GAME);
    const days = sl(DATA.days);
    const evs = impactFor(r.key);
    let markers = evs.map(e => ({ i: days.indexOf(e.date), label: md(e.date) })).filter(m => m.i >= 0);
    markers = markers.filter((m, k) => markers.findIndex(x => x.i === m.i) === k);
    if (markers.length > 1) markers = markers.map(m => ({ i: m.i })); // the dates are listed above; labels would collide
    const g = $('gd-detail');
    g.replaceChildren();
    const s = r.s, v = k => sl(s[k] || DATA.days.map(() => null));
    const tot = k => fmt(sum(v(k).filter(x => x !== null)));
    detailChart(g, '판 수', [{ name: r.plays_from_runs ? '끝낸 수사' : '끝난 판 (전체)', values: v('plays'), color: SERIES[0] }].concat(s.results ? [{ name: '회원 기록', values: v('results'), color: SERIES[2] }] : []), markers, '판', `기간 합계 ${tot('plays')}`);
    detailChart(g, '플레이어 (회원)', [{ name: '플레이어', values: v('players'), color: SERIES[0] }], markers, '명');
    if (s.started) detailChart(g, '시작 · 끝냄 · 클리어', [{ name: '시작', values: v('started'), color: SERIES[0] }, { name: '끝냄', values: v('finished'), color: SERIES[1] }, { name: '클리어', values: v('cleared'), color: SERIES[2] }], markers, '회');
    detailChart(g, 'GA 페이지 조회', [{ name: '페이지뷰', values: v('views'), color: SERIES[0] }, { name: '사용자(경로 합)', values: v('users'), color: SERIES[3] }], markers, '');
    detailChart(g, '신규 회원의 첫 판', [{ name: '신규 첫 판', values: v('first'), color: SERIES[0] }], markers, '명', `기간 합계 ${tot('first')}`);
    const ups = evs.filter(e => e.kind === 'game').map(e => `${md(e.date)} ${e.titles[0]}${e.titles.length > 1 ? ` 외 ${e.titles.length - 1}` : ''}`);
    $('gd-detail-desc').textContent = `${r.first_day ? md(r.first_day) + '부터 기록이 있어요. ' : ''}세로선 = 업데이트 날짜.${ups.length ? ' ' + ups.slice(0, 4).join(' · ') + (ups.length > 4 ? ` 외 ${ups.length - 4}개` : '') : ''}`;
  }

  /* ---------------- update impact */
  let IMP_WIN = localStorage.getItem('pt-imp-win') || '3';
  let IMP_SORT = 'date', IMP_GAME = '', IMP_STRONG = false, IMP_LIMIT = 12;
  const IMP_METRICS = [['plays', '판 수'], ['players', '플레이어'], ['views', 'GA 조회']];

  function addDays(d, k) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); }

  const cellOf = p => ({ node: h('span', 'chg ' + (p === null || p === undefined ? '' : Math.abs(p) < 0.03 ? 'flat' : p > 0 ? 'good' : 'bad'), pctTxt(p)) });

  function impactCard(e) {
    const w = e.w[IMP_WIN];
    const card = h('article', 'imp' + (w && w.weak ? ' weak' : ''));
    const hd = h('div', 'imp-h');
    hd.appendChild(h('b', '', e.name));
    hd.appendChild(h('span', 'when', mdw(e.date)));
    card.appendChild(hd);
    const ul = h('ul', 'imp-t');
    e.titles.slice(0, 3).forEach(t => ul.appendChild(h('li', '', t)));
    if (e.titles.length > 3) ul.appendChild(h('li', 'more', `외 ${e.titles.length - 3}개`));
    card.appendChild(ul);
    if (!w) { card.appendChild(h('p', 'desc', '비교할 수 없어요 (데이터 범위 밖).')); return card; }
    const m = w.m.plays || {};
    const unitP = '판';
    const line = h('p', 'imp-s');
    if (!m.na) {
      line.textContent = `이후 데이터가 아직 없어요 — ${md(addDays(e.date, 2))} 아침부터 계산돼요.`;
    } else if (m.chg === null || m.chg === undefined) {
      line.textContent = `${e.plays_label || '판 수'} 하루 평균 ${avgFmt(m.before)} → ${avgFmt(m.after)}${unitP} (이전 기준이 없어 % 없음)`;
    } else {
      line.appendChild(document.createTextNode(`${e.plays_label || '판 수'} 하루 평균 ${avgFmt(m.before)} → ${avgFmt(m.after)}${unitP} `));
      line.appendChild(h('b', 'chg ' + (m.chg > 0.03 ? 'good' : m.chg < -0.03 ? 'bad' : 'flat'), pctTxt(m.chg)));
      if (m.site_chg !== null && m.site_chg !== undefined) {
        line.appendChild(document.createTextNode(` · 다른 기존 게임 ${pctTxt(m.site_chg)} 대비 `));
        line.appendChild(h('b', 'chg ' + (m.rel > 0.03 ? 'good' : m.rel < -0.03 ? 'bad' : 'flat'), pctTxt(m.rel)));
      }
    }
    card.appendChild(line);
    const chips = h('div', 'chips');
    if (w.weak) chips.appendChild(h('span', 'chip weak', '약한 근거'));
    const seen = new Set();
    w.flags.forEach(f => { if (!seen.has(f[1])) { seen.add(f[1]); chips.appendChild(h('span', 'chip ' + f[0], f[1])); } });
    w.info.forEach(t => chips.appendChild(h('span', 'chip info', t)));
    if (chips.childNodes.length) card.appendChild(chips);
    if (m.na) {
      const rows = IMP_METRICS.filter(([k]) => w.m[k]).map(([k, label]) => {
        const x = w.m[k];
        return [k === 'plays' && e.plays_label ? '대전 판 수' : label, avgFmt(x.before), avgFmt(x.after), cellOf(x.chg), cellOf(x.site_chg), cellOf(x.rel)];
      });
      const tw = h('div', 'imp-tab');
      if (w.visits) rows.push([{ node: h('span', 'muted', '사이트 방문자') }, avgFmt(w.visits.before), avgFmt(w.visits.after), cellOf(w.visits.chg), '', '']);
      C.table(tw, ['일평균', '전', '후', '변화', '기준', '대비'], rows, { num: [1, 2, 3, 4, 5] });
      const span = ds => ds.length ? (ds[0] === ds[ds.length - 1] ? md(ds[0]) : `${md(ds[0])}–${md(ds[ds.length - 1])}`) : '없음';
      tw.appendChild(h('p', 'imp-note', `전 ${span(w.before_days)} · 후 ${span(w.after_days)} · 기준 = 같은 날들, 그 전부터 있던 다른 게임 ${fmt(w.yard_games)}개 합계의 변화 · 대비 = 기준 대비`));
      card.appendChild(tw);
    }
    // the daily series around the date: update day = vertical line, the compared windows shaded
    const ch = e.chart || {};
    if (ch.plays && ch.plays.some(x => x !== null)) {
      const i0 = DATA.days.indexOf(ch.from);
      const days = DATA.days.slice(i0, i0 + ch.plays.length);
      const di = days.indexOf(e.date);
      const k = +IMP_WIN;
      const box = h('div', 'imp-c');
      card.appendChild(box);
      const ui = di >= 0 ? di : days.length + Math.round((Date.parse(e.date) - Date.parse(days[days.length - 1])) / 864e5) - 1;
      C.line(box, days, [{ name: e.plays_label || '판 수', values: ch.plays, color: SERIES[0] }], {
        height: 92, unit: '판', endLabel: false, legend: false,
        markers: di >= 0 ? [{ i: di, label: '업데이트' }] : [],
        bands: [{ from: ui - k, to: ui - 1, opacity: 0.05 }, { from: ui + 1, to: ui + k, fill: '#3987e5', opacity: 0.1 }],
      });
    }
    return card;
  }

  function impactList() {
    const imp = DATA.impact || { events: [] };
    segButtons($('imp-win'), (imp.windows || [3, 7]).map(k => [String(k), `전후 ${k}일`]), IMP_WIN, v => { IMP_WIN = v; localStorage.setItem('pt-imp-win', v); impactList(); });
    segButtons($('imp-sort'), [['date', '최신 순'], ['score', '영향 큰 순']], IMP_SORT, v => { IMP_SORT = v; IMP_LIMIT = 12; impactList(); });
    const sel = $('imp-game');
    if (!sel.options.length) {
      const o = h('option', '', '모든 게임'); o.value = ''; sel.appendChild(o);
      const seen = {};
      imp.events.forEach(e => { if (!seen[e.game]) { seen[e.game] = 1; const x = h('option', '', e.name); x.value = e.game; sel.appendChild(x); } });
      sel.onchange = () => { IMP_GAME = sel.value; IMP_LIMIT = 12; impactList(); };
      $('imp-strong').onchange = ev => { IMP_STRONG = ev.target.checked; IMP_LIMIT = 12; impactList(); };
    }
    const el = $('impact');
    el.replaceChildren();
    let evs = imp.events.filter(e => (!IMP_GAME || e.game === IMP_GAME) && (!IMP_STRONG || (e.w[IMP_WIN] && !e.w[IMP_WIN].weak)));
    const relOf = e => { const w = e.w[IMP_WIN]; const r = w && w.m.plays ? w.m.plays.rel : null; return r === null || r === undefined ? null : r; };
    const byScore = (a, b) => { const ra = relOf(a), rb = relOf(b); if (ra === null && rb === null) return 0; if (ra === null) return 1; if (rb === null) return -1; return Math.abs(rb) - Math.abs(ra); };
    // newest first; within a day, the updates that can be compared come first
    evs = evs.slice().sort(IMP_SORT === 'score' ? byScore : (a, b) => b.date.localeCompare(a.date) || byScore(a, b));
    const done = imp.events.filter(e => e.w[IMP_WIN] && (e.w[IMP_WIN].m.plays || {}).na).length;
    const strong = imp.events.filter(e => e.w[IMP_WIN] && !e.w[IMP_WIN].weak).length;
    const sev = (imp.site_events || []).map(x => `${x.label}`).join(' · ');
    $('imp-desc').textContent = `업데이트 ${fmt(imp.events.length)}건(같은 게임·같은 날은 하나로) 중 ${fmt(done)}건은 이후 데이터가 있고, 근거가 약하지 않은 건 ${fmt(strong)}건이에요. 기준은 같은 날들의 ‘다른 기존 게임’(비교 시작 전부터 있던 다른 게임) 합계예요. 새 게임 출시(예: 히든 워드 11/26)가 사이트 전체 판 수를 끌어올려서, 사이트 전체로 비교하면 모든 게임이 떨어진 것처럼 보이거든요. ‘대비’ = (1+게임 변화) ÷ (1+기준 변화) − 1. 사이트 방문자 변화도 함께 적었어요. 플레이어는 회원만, GA 조회는 그 게임 페이지 합계.` + (sev ? ` 사이트 전체에 영향을 준 일: ${sev}.` : '') + (imp.skipped_old ? ` 데이터 시작(${md(DATA.days[0])}) 전 노트 ${imp.skipped_old}개는 뺐어요.` : '');
    const ready = e => e.w[IMP_WIN] && (e.w[IMP_WIN].m.plays || {}).na;
    const waiting = evs.filter(e => !ready(e));
    evs = evs.filter(ready);
    if (!evs.length && !waiting.length) return C.empty(el, '조건에 맞는 업데이트가 없어요');
    evs.slice(0, IMP_LIMIT).forEach(e => el.appendChild(impactCard(e)));
    if (evs.length > IMP_LIMIT) {
      const b = h('button', 'more-btn', `더 보기 (${fmt(evs.length - IMP_LIMIT)}건 남음)`);
      b.type = 'button';
      b.addEventListener('click', () => { IMP_LIMIT += 20; impactList(); });
      el.appendChild(b);
    }
    if (waiting.length) { // too recent: nothing after the update day has finished yet
      const d = h('details', 'imp-wait');
      d.appendChild(h('summary', '', `이후 데이터를 기다리는 업데이트 ${fmt(waiting.length)}건`));
      const ul = h('ul');
      waiting.forEach(e => ul.appendChild(h('li', '', `${md(e.date)} ${e.name} — ${e.titles[0]}${e.titles.length > 1 ? ` 외 ${e.titles.length - 1}` : ''} (${md(addDays(e.date, 2))} 아침부터)`)));
      d.appendChild(ul);
      el.appendChild(d);
    }
  }

  /* ---------------- signup & retention */
  function funnel() {
    const el = $('funnel');
    const f = DATA.funnel, a = rangeIdx();
    const s = k => sum((f[k] || []).slice(a));
    const visits = sum(sl(DATA.metrics.visits));
    const steps = [['방문자 (일별 합계)', visits], ['가입', s('signups')], ['닉네임 설정', s('nick')], ['1판 이상 기록', s('played1')], ['7일 안에 다시 옴', s('back7')], ['10판 이상 기록', s('played10')]];
    C.hbars(el, steps.map(([label, v], i) => ({
      label, value: v, color: FUNNEL[i],
      note: i === 0 ? '' : steps[i - 1][1] ? `${(100 * v / steps[i - 1][1]).toFixed(i === 1 ? 1 : 0)}%` : '',
      tip: i === 0 ? '' : `앞 단계의 ${steps[i - 1][1] ? (100 * v / steps[i - 1][1]).toFixed(1) : '—'}%`,
    })), { labelWidth: 124, valW: 90, rowH: 30 });
    const note = h('p', 'desc', '각 단계는 앞 단계를 모두 통과한 회원만 세요. 최근 7일 가입자는 아직 7일이 다 지나지 않아 뒤 두 단계가 낮게 나와요.');
    el.appendChild(note);
  }

  function cohorts() {
    const el = $('cohorts');
    const start = DATA.days[rangeIdx()];
    const cs = DATA.cohorts.filter(c => c.day >= start && c.day <= DATA.ref_day && c.size >= 5);
    const ks = ['1', '2', '3', '7', '14', '30'];
    const maxRate = Math.max(0.05, ...cs.flatMap(c => ks.map(k => (c.ret[k] === null || c.ret[k] === undefined ? 0 : c.ret[k] / c.size))));
    C.heatmap(el, cs.map(c => `${md(c.day)} · ${fmt(c.size)}`), ks.map(k => 'D' + k), (i, j) => {
      const c = cs[i], r = c.ret[ks[j]];
      if (r === null || r === undefined) return { v: null };
      const p = r / c.size;
      return { v: p / maxRate, label: Math.round(p * 100) + '%', tip: `${(p * 100).toFixed(1)}%`, tipSub: `${fmt(r)} / ${fmt(c.size)}명`, tipHead: `${mdw(c.day)} 가입 · D${ks[j]}` };
    }, { labelWidth: 78, maxCell: 54, cellH: 24, scale: ['0%', Math.round(maxRate * 100) + '%'] });
  }

  function hours() {
    const el = $('hours');
    const cells = DATA.hours.cells;
    $('hours-desc').textContent = DATA.hours.src === 'ga'
      ? '최근 28일 GA 세션을 요일·시간(한국 시간)별로 합쳤어요. 밝을수록 많아요.'
      : '최근 28일 게임 기록을 요일·시간(한국 시간)별로 합쳤어요. 밝을수록 많아요.';
    const grid = {};
    let mx = 1;
    cells.forEach(([d, hh, n]) => { grid[d + ':' + hh] = n; mx = Math.max(mx, n); });
    const names = ['월', '화', '수', '목', '금', '토', '일'];
    C.heatmap(el, names, Array.from({ length: 24 }, (_, i) => String(i)), (i, j) => {
      const n = grid[(i + 1) + ':' + j] || 0;
      return { v: n / mx, tip: fmt(n) + (DATA.hours.src === 'ga' ? ' 세션' : '판'), tipHead: `${names[i]}요일 ${j}시` };
    }, { labelWidth: 22, minCell: 11, maxCell: 32, cellH: 22, colEvery: 3, scale: ['적음', '많음'] });
  }

  /* ---------------- pieces, challenge maps, community */
  function pieces() {
    const el = $('piece-weeks');
    el.replaceChildren();
    const ws = DATA.pieces.weeks;
    if (!ws.length) return C.empty(el);
    const tok = {};
    (DATA.pieces.tokens || []).forEach(([p, holders, amt]) => { tok[p] = [holders, amt]; });
    C.table(el, ['주', '기간', '참여', '획득', '순', '징표'], ws.map(([p, s, e, players, net, earned]) =>
      [`${p}W`, `${s ? md(s) : '시작'} – ${e ? md(e) : ''}`, fmt(players) + '명', fmt(earned), fmt(net), tok[p] ? `${fmt(tok[p][1])} (${fmt(tok[p][0])}명)` : '—']), { num: [2, 3, 4, 5] });
    const g = $('piece-trends');
    g.replaceChildren();
    trendCard(g, '하드 AI 승리 (피스 대상)', 'hard_wins', { unit: '승', color: SERIES[0] });
    trendCard(g, '피스·블랙피스 사용', 'piece_spent', { unit: '개', color: SERIES[0] });
  }

  function challenge() {
    const st = DATA.stacks.challenge;
    if (!st || !st.keys.length) return C.empty($('challenge'));
    // fold past seven games into 기타 so no hue is reused
    const keys = st.keys.slice(0, 7);
    const vals = {};
    keys.forEach(k => { vals[k] = sl(st.values[k]); });
    if (st.keys.length > 7) {
      vals['기타'] = sl(DATA.days).map((_, i) => sum(st.keys.slice(7).map(k => sl(st.values[k])[i])));
      keys.push('기타');
    }
    C.stacked($('challenge'), sl(DATA.days), keys, vals, colorsFor(keys), { bars: true, unit: '회' });
  }

  function community() {
    const g = $('community');
    g.replaceChildren();
    const t = DATA.totals;
    trendCard(g, '라운지 메시지', 'lounge', {
      unit: '개', sub: `누적 ${fmt(t.lounge_messages)}개`,
      emptyMsg: `DB는 최근 50개만 남겨서 하루치를 거꾸로 셀 수 없어요. 오늘부터 매일 아침 누적 카운터(${fmt(t.lounge_messages)})를 기록해 내일부터 일별로 보여요.`,
    });
    trendCard(g, '어려움 클리어 인증', 'hard_clears', { unit: '건', sub: `누적 ${fmt(t.hard_clears)}건` });
    const card = h('section', 'card mini');
    card.appendChild(h('h3', '', '회원 · 후원'));
    const tl = h('div', 'tiles');
    tl.style.marginTop = '8px';
    [['전체 회원', t.members, '명'], ['후원자', t.supporters, '명'], ['도전 맵 누적 도전', t.challenge_runs, '회'], ['라운지 누적 메시지', t.lounge_messages, '개']].forEach(([k, v, u]) => {
      const x = h('div', 'tile');
      x.appendChild(h('p', 'k', k));
      const vv = h('p', 'v', fmt(v));
      vv.appendChild(h('small', '', u));
      x.appendChild(vv);
      tl.appendChild(x);
    });
    card.appendChild(tl);
    g.appendChild(card);
  }

  function footer() {
    const f = $('foot');
    f.replaceChildren();
    const p = (html) => { const x = h('p'); html.forEach(part => x.appendChild(typeof part === 'string' ? document.createTextNode(part) : part)); f.appendChild(x); };
    p([h('b', '', '출처 '), 'PUZZLTHINK DB(방문자·플레이·회원·리텐션·피스·도전 맵·라운지) · 구글 애널리틱스 4(사용자·세션·유입·랜딩·국가·기기·시간대) · 구글 서치 콘솔(검색).']);
    p([h('b', '', '정의 '), '방문자 = 사이트 자체 집계(같은 날 같은 브라우저 1명). 활동 회원 = 그날 접속 시간이 기록된 로그인 회원. 리텐션 Dk = 가입 k일 뒤 활동한 비율. 7일 평균 = 그날까지 7일 이동평균. 모든 날짜는 한국 시간.']);
    p([h('b', '', '인사이트 규칙 '), '① 어제 값의 z-점수(지난 28일, 7일 이상) |z| ≥ 2, 또는 28일 최고 ② 최근 7일 vs 그 전 7일 ±15% 이상 ③ 게임·유입 경로의 7일 변화 1위(오른 것/내린 것/새로 뜬 것) ④ 검색어 클릭 변화 1위와 TOP 20 새 진입 ⑤ 최신 코호트 D1이 직전 7개 평균과 5%p 이상 차이.']);
    const errs = Object.entries(DATA.errors || {});
    if (errs.length) errs.forEach(([k, v]) => { const x = h('p', 'err', `수집 실패 — ${k}: ${v}`); f.appendChild(x); });
    p([`데이터 ${DATA.days[0]} – ${DATA.ref_day} · 생성 ${DATA.generated_at} (KST)`]);
  }

  function rangeNote() {
    const days = sl(DATA.days);
    $('range-note').textContent = `${md(days[0])} – ${md(days[days.length - 1])} · ${days.length}일`;
    document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.range === RANGE)));
  }

  function renderRange() {
    rangeNote();
    trends();
    stackChart('channels', 'channels', { unit: '세션', height: 200 });
    sources();
    hbarStack('landing', 'landing', 10, '', { labelWidth: 150 });
    hbarStack('countries', 'countries', 6, '명', { labelWidth: 96 });
    hbarStack('devices', 'devices', 3, '명', { labelWidth: 70 });
    searchTrends();
    queries();
    pages();
    hbarStack('games', 'games', 15, '판', { labelWidth: 110, change: true });
    modes();
    rooms();
    gameTable();
    gameDetail();
    impactList();
    funnel();
    hbarStack('signup-sources', 'signup_sources', 9, '명', { labelWidth: 130 });
    cohorts();
    hours();
    pieces();
    challenge();
    community();
  }

  function renderAll() {
    header();
    insights();
    tiles();
    renderRange();
    footer();
  }

  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    RANGE = b.dataset.range;
    localStorage.setItem('pt-range', RANGE);
    C.hideTip();
    renderRange();
  }));
  let lastW = 0, timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (DATA && Math.abs(window.innerWidth - lastW) > 30) { lastW = window.innerWidth; renderRange(); } }, 150);
  });

  fetch('data.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    DATA = d;
    lastW = window.innerWidth;
    renderAll();
  }).catch(e => { $('asof').textContent = '데이터를 불러오지 못했어요 (' + e.message + ')'; });
})();
