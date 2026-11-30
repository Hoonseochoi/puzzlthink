/* Tiny SVG chart kit for the PUZZLTHINK 지표 page. No dependencies.
 * Marks follow the dataviz spec: 2px lines, ≤24px bars with 4px rounded data ends, 2px surface gaps,
 * hairline grid, crosshair + one tooltip listing every series, labels set with textContent only. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const SURFACE = '#17191a';

  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, cls, anchor) {
    const t = svgEl('text', { x, y, class: cls, 'text-anchor': anchor || 'start' }, parent);
    t.textContent = str;
    return t;
  }
  function h(tag, cls, str) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (str !== undefined) e.textContent = str;
    return e;
  }

  /* numbers */
  function fmt(v, digits) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    return Number(v).toLocaleString('ko-KR', { maximumFractionDigits: digits || 0, minimumFractionDigits: digits || 0 });
  }
  function compact(v) {
    const a = Math.abs(v);
    const trim = x => x.replace(/\.0$/, '');
    if (a >= 1e8) return trim(fmt(v / 1e8, a >= 1e9 ? 0 : 1)) + '억';
    if (a >= 1e4) return trim(fmt(v / 1e4, a >= 1e5 ? 0 : 1)) + '만';
    return fmt(v, a < 10 && v % 1 ? 1 : 0);
  }
  function niceStep(raw) {
    if (raw <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function niceScale(min, max, n) {
    if (max === min) max = min + 1;
    const step = niceStep((max - min) / (n || 3));
    return { lo: Math.floor(min / step) * step, hi: Math.ceil(max / step) * step, step };
  }
  function md(d) { return (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)); }
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function mdw(d) { const x = new Date(d + 'T00:00:00'); return md(d) + '(' + DOW[x.getDay()] + ')'; }

  function movingAvg(vals, k) {
    return vals.map((_, i) => {
      if (i < k - 1) return null;
      const win = vals.slice(i - k + 1, i + 1);
      if (win.some(v => v === null || v === undefined)) return null;
      return win.reduce((a, b) => a + b, 0) / k;
    });
  }

  /* tooltip */
  const tip = () => document.getElementById('tip');
  function showTip(evt, head, rows) {
    const t = tip();
    t.replaceChildren();
    if (head) t.appendChild(h('div', 't-h', head));
    rows.forEach(r => {
      const row = h('div', 't-r');
      if (r.color) { const i = h('i'); i.style.background = r.color; row.appendChild(i); }
      row.appendChild(h('b', '', r.value));
      if (r.label) row.appendChild(h('span', '', r.label));
      t.appendChild(row);
    });
    t.style.opacity = 1;
    const pad = 12, w = t.offsetWidth, hh = t.offsetHeight;
    let x = evt.clientX + pad, y = evt.clientY - hh - pad;
    if (x + w > window.innerWidth - 6) x = evt.clientX - w - pad;
    if (x < 6) x = 6;
    if (y < 6) y = evt.clientY + pad + 8;
    t.style.left = x + 'px';
    t.style.top = y + 'px';
  }
  function hideTip() { const t = tip(); if (t) t.style.opacity = 0; }
  document.addEventListener('scroll', hideTip, { passive: true });

  function legend(el, items) {
    const lg = h('div', 'legend');
    items.forEach(it => {
      const s = h('span');
      const i = h('i', (it.line ? 'line' : '') + (it.faint ? ' faint' : ''));
      i.style.background = it.color;
      s.appendChild(i);
      s.appendChild(document.createTextNode(it.name));
      lg.appendChild(s);
    });
    el.appendChild(lg);
  }

  function empty(el, msg) { el.replaceChildren(h('p', 'empty', msg || '아직 데이터가 없어요')); }

  /* x axis: ~5 date ticks */
  function xTicks(g, days, X, y, every) {
    const n = days.length;
    const step = every || Math.max(1, Math.ceil(n / 5));
    for (let i = n - 1; i >= 0; i -= step) text(g, X(i), y, md(days[i]), 'tick', i === n - 1 ? 'end' : 'middle');
  }

  /* -------- line: [{name, values, color, faint, width}] on one y-axis. opts: fmt, invert, partialFrom, height, unit */
  function line(el, days, series, opts) {
    opts = opts || {};
    el.replaceChildren();
    const all = series.flatMap(s => s.values).filter(v => v !== null && v !== undefined);
    if (!all.length) return empty(el, opts.emptyMsg);
    if (opts.legend !== false && series.length > 1) legend(el, series.map(s => ({ name: s.name, color: s.color, line: true, faint: s.faint })));
    const W = Math.max(260, el.clientWidth || 320), H = opts.height || 150;
    const padL = 42, padR = opts.endLabel === false ? 8 : 44, padT = 10, padB = 22;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img', 'aria-label': opts.aria || '' }, el);
    let mn = Math.min(...all), mx = Math.max(...all);
    if (!opts.invert && opts.zero !== false) mn = Math.min(0, mn);
    const sc = niceScale(mn, mx, 3);
    const n = days.length;
    const X = i => padL + (n === 1 ? (W - padL - padR) / 2 : (W - padL - padR) * i / (n - 1));
    const Y = v => {
      const t = (v - sc.lo) / (sc.hi - sc.lo);
      return opts.invert ? padT + (H - padT - padB) * t : H - padB - (H - padT - padB) * t;
    };
    const g = svgEl('g', {}, svg);
    for (let v = sc.lo; v <= sc.hi + 1e-9; v += sc.step) {
      svgEl('line', { x1: padL, x2: W - padR, y1: Y(v), y2: Y(v), class: v === sc.lo && !opts.invert ? 'axisline' : 'gridline' }, g);
      text(g, padL - 6, Y(v) + 3.5, (opts.tickFmt || compact)(v), 'tick', 'end');
    }
    xTicks(g, days, X, H - 6);
    if (opts.partialFrom !== undefined && opts.partialFrom < n) {
      const x0 = X(Math.max(0, opts.partialFrom - 0.5));
      svgEl('rect', { x: x0, y: padT, width: W - padR - x0, height: H - padT - padB, fill: '#ffffff', opacity: 0.035 }, g);
    }
    // shaded windows ({from, to} indices, inclusive) and vertical markers ({i, label}) — e.g. an update date
    (opts.bands || []).forEach(b => {
      if (b.to < 0 || b.from > n - 1) return;
      const x0 = X(Math.max(0, b.from - 0.5)), x1 = X(Math.min(n - 1, b.to + 0.5));
      svgEl('rect', { x: x0, y: padT, width: Math.max(0, x1 - x0), height: H - padT - padB, fill: b.fill || '#ffffff', opacity: b.opacity || 0.05 }, g);
    });
    (opts.markers || []).forEach(m => {
      if (m.i < 0 || m.i > n - 1) return;
      svgEl('line', { x1: X(m.i), x2: X(m.i), y1: padT, y2: H - padB, class: 'marker' }, g);
      if (m.label) { const right = X(m.i) + 52 > W - padR; text(g, right ? X(m.i) - 3 : X(m.i) + 3, padT + 9, m.label, 'mklab', right ? 'end' : 'start'); }
    });
    series.forEach(s => {
      let d = '', pen = false;
      s.values.forEach((v, i) => {
        if (v === null || v === undefined) { pen = false; return; }
        d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1);
        pen = true;
      });
      if (s.area) {
        const idx = s.values.map((v, i) => (v === null || v === undefined ? null : i)).filter(i => i !== null);
        if (idx.length > 1) {
          let a = `M${X(idx[0])},${Y(Math.max(sc.lo, 0))}`;
          idx.forEach(i => { a += `L${X(i).toFixed(1)},${Y(s.values[i]).toFixed(1)}`; });
          a += `L${X(idx[idx.length - 1])},${Y(Math.max(sc.lo, 0))}Z`;
          svgEl('path', { d: a, fill: s.color, opacity: 0.1 }, g);
        }
      }
      svgEl('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: s.faint ? 0.45 : 1 }, g);
    });
    // end label on the emphasised (last) series
    const main = series[series.length - 1];
    let li = -1;
    for (let i = n - 1; i >= 0; i--) if (main.values[i] !== null && main.values[i] !== undefined) { li = i; break; }
    if (li >= 0) {
      svgEl('circle', { cx: X(li), cy: Y(main.values[li]), r: 4, fill: main.color, stroke: SURFACE, 'stroke-width': 2 }, g);
      if (opts.endLabel !== false) text(g, X(li) + 7, Y(main.values[li]) + 4, (opts.fmtEnd || (v => fmt(v, opts.digits)))(main.values[li]), 'endlab');
    }
    // crosshair
    const cross = svgEl('line', { y1: padT, y2: H - padB, class: 'cross', opacity: 0 }, svg);
    const dots = series.map(s => svgEl('circle', { r: 4, fill: s.color, stroke: SURFACE, 'stroke-width': 2, opacity: 0 }, svg));
    const hit = svgEl('rect', { x: padL - 6, y: 0, width: W - padL - padR + 12, height: H, fill: 'transparent' }, svg);
    const move = e => {
      const r = svg.getBoundingClientRect();
      const px = (e.clientX - r.left) * (W / r.width);
      const i = Math.max(0, Math.min(n - 1, Math.round((px - padL) / ((W - padL - padR) / Math.max(1, n - 1)))));
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('opacity', 1);
      series.forEach((s, k) => {
        const v = s.values[i];
        if (v === null || v === undefined) dots[k].setAttribute('opacity', 0);
        else { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(v)); dots[k].setAttribute('opacity', 1); }
      });
      const rows = series.slice().reverse().map(s => ({ color: s.color, value: s.values[i] === null || s.values[i] === undefined ? '—' : fmt(s.values[i], s.digits !== undefined ? s.digits : opts.digits) + (opts.unit || ''), label: s.name }));
      showTip(e, mdw(days[i]) + (opts.partialFrom !== undefined && i >= opts.partialFrom ? ' · 집계 중' : ''), rows);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { cross.setAttribute('opacity', 0); dots.forEach(d => d.setAttribute('opacity', 0)); hideTip(); });
  }

  /* -------- stacked area / stacked columns over days. keys (bottom→top), values {k: []}, colors {k: color} */
  function stacked(el, days, keys, values, colors, opts) {
    opts = opts || {};
    el.replaceChildren();
    const n = days.length;
    const totals = days.map((_, i) => keys.reduce((a, k) => a + (values[k][i] || 0), 0));
    if (!totals.some(v => v > 0)) return empty(el);
    legend(el, keys.map(k => ({ name: k, color: colors[k] })));
    const W = Math.max(260, el.clientWidth || 320), H = opts.height || 190;
    const padL = 42, padR = 8, padT = 10, padB = 22;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' }, el);
    const sc = niceScale(0, Math.max(...totals), 3);
    const bars = opts.bars;
    const band = (W - padL - padR) / n;
    const X = bars ? (i => padL + band * (i + 0.5)) : (i => padL + (n === 1 ? (W - padL - padR) / 2 : (W - padL - padR) * i / (n - 1)));
    const Y = v => H - padB - (H - padT - padB) * (v - sc.lo) / (sc.hi - sc.lo);
    const g = svgEl('g', {}, svg);
    for (let v = sc.lo; v <= sc.hi + 1e-9; v += sc.step) {
      svgEl('line', { x1: padL, x2: W - padR, y1: Y(v), y2: Y(v), class: v === 0 ? 'axisline' : 'gridline' }, g);
      text(g, padL - 6, Y(v) + 3.5, compact(v), 'tick', 'end');
    }
    xTicks(g, days, X, H - 6);
    const base = days.map(() => 0);
    if (bars) {
      const bw = Math.min(24, Math.max(1.5, band - 2));
      keys.forEach((k, ki) => {
        days.forEach((_, i) => {
          const v = values[k][i] || 0;
          if (v <= 0) return;
          const y0 = Y(base[i]), y1 = Y(base[i] + v);
          const top = ki === keys.length - 1 || keys.slice(ki + 1).every(k2 => !(values[k2][i] > 0));
          const hgt = Math.max(0, y0 - y1 - (base[i] > 0 ? 2 : 0)); // 2px surface gap between segments
          if (hgt <= 0) { base[i] += v; return; }
          const r = top ? Math.min(4, bw / 2, hgt) : 0;
          const x = X(i) - bw / 2, y = y1;
          const d = `M${x},${y + hgt}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${y + hgt}Z`;
          svgEl('path', { d, fill: colors[k] }, g);
          base[i] += v;
        });
      });
    } else {
      const prev = days.map(() => 0);
      keys.forEach(k => {
        const tops = days.map((_, i) => prev[i] + (values[k][i] || 0));
        let d = '';
        days.forEach((_, i) => { d += (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(tops[i]).toFixed(1); });
        for (let i = n - 1; i >= 0; i--) d += 'L' + X(i).toFixed(1) + ',' + Y(prev[i]).toFixed(1);
        svgEl('path', { d: d + 'Z', fill: colors[k], opacity: 0.85 }, g);
        let edge = '';
        days.forEach((_, i) => { edge += (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(tops[i]).toFixed(1); });
        svgEl('path', { d: edge, fill: 'none', stroke: SURFACE, 'stroke-width': 1.5 }, g); // surface gap between layers
        tops.forEach((t, i) => { prev[i] = t; });
      });
    }
    const cross = svgEl('line', { y1: padT, y2: H - padB, class: 'cross', opacity: 0 }, svg);
    const hit = svgEl('rect', { x: padL - 4, y: 0, width: W - padL - padR + 8, height: H, fill: 'transparent' }, svg);
    const move = e => {
      const r = svg.getBoundingClientRect();
      const px = (e.clientX - r.left) * (W / r.width);
      const i = bars ? Math.max(0, Math.min(n - 1, Math.floor((px - padL) / band)))
        : Math.max(0, Math.min(n - 1, Math.round((px - padL) / ((W - padL - padR) / Math.max(1, n - 1)))));
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('opacity', bars ? 0 : 1);
      const rows = keys.slice().reverse().map(k => ({ color: colors[k], value: fmt(values[k][i] || 0) + (opts.unit || ''), label: k + (totals[i] ? ` ${Math.round(100 * (values[k][i] || 0) / totals[i])}%` : '') }));
      rows.unshift({ value: fmt(totals[i]) + (opts.unit || ''), label: '합계' });
      showTip(e, mdw(days[i]), rows);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { cross.setAttribute('opacity', 0); hideTip(); });
  }

  /* -------- horizontal bars: [{label, value, color, note, tip}] — one colour unless an item gives its own */
  function hbars(el, items, opts) {
    opts = opts || {};
    el.replaceChildren();
    if (!items.length || !items.some(it => it.value > 0)) return empty(el);
    const W = Math.max(260, el.clientWidth || 320), rowH = opts.rowH || 26;
    const labW = Math.min(opts.labelWidth || 120, W * 0.4), valW = opts.valW || 64;
    const H = rowH * items.length + 4;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' }, el);
    const mx = Math.max(...items.map(it => it.value)) || 1;
    items.forEach((it, i) => {
      const y = i * rowH + 2;
      const g = svgEl('g', { tabindex: 0 }, svg);
      svgEl('rect', { x: 0, y, width: W, height: rowH, fill: 'transparent' }, g);
      const lab = text(g, labW - 8, y + rowH / 2 + 4, it.label, 'lab', 'end');
      // trim long labels (measure, never clip mid-glyph)
      let s = it.label;
      while (lab.getComputedTextLength && lab.getComputedTextLength() > labW - 10 && s.length > 3) { s = s.slice(0, -1); lab.textContent = s + '…'; }
      const bw = Math.max(2, (W - labW - valW) * it.value / mx);
      const bh = Math.min(16, rowH - 8), by = y + (rowH - bh) / 2, r = Math.min(4, bw / 2);
      svgEl('path', { d: `M${labW},${by}H${labW + bw - r}Q${labW + bw},${by} ${labW + bw},${by + r}V${by + bh - r}Q${labW + bw},${by + bh} ${labW + bw - r},${by + bh}H${labW}Z`, fill: it.color || 'var(--series-1)' }, g);
      text(g, labW + bw + 6, y + rowH / 2 + 4, (opts.fmt || fmt)(it.value) + (opts.unit || '') + (it.note ? '  ' + it.note : ''), 'val');
      const show = e => showTip(e, it.label, [{ value: (opts.fmt || fmt)(it.value) + (opts.unit || ''), label: it.tip || '' }]);
      g.addEventListener('pointermove', show);
      g.addEventListener('pointerdown', show);
      g.addEventListener('pointerleave', hideTip);
    });
  }

  /* -------- heatmap. rows/cols: labels; cell(r, c) → {v (0..1 or null), label, tip} */
  function ramp(t) { // sequential blue on the dark surface: near-surface → bright
    const stops = [[0x1d, 0x27, 0x33], [0x18, 0x4f, 0x95], [0x2a, 0x78, 0xd6], [0x6d, 0xa7, 0xec], [0xcd, 0xe2, 0xfb]];
    const x = Math.max(0, Math.min(1, t)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
    const c = stops[i].map((a, k) => Math.round(a + (stops[i + 1][k] - a) * f));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  function heatmap(el, rows, cols, cell, opts) {
    opts = opts || {};
    el.replaceChildren();
    if (!rows.length) return empty(el);
    const wrap = h('div', 'scroll-x');
    el.appendChild(wrap);
    const avail = Math.max(260, el.clientWidth || 320);
    const labW = opts.labelWidth || 44, padT = 18;
    const cw = Math.max(opts.minCell || 10, Math.min(opts.maxCell || 46, (avail - labW) / cols.length));
    const ch = opts.cellH || Math.min(26, Math.max(14, cw));
    const W = labW + cw * cols.length, H = padT + ch * rows.length + 2;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' }, wrap);
    const every = opts.colEvery || 1;
    cols.forEach((c, j) => { if (j % every === 0) text(svg, labW + cw * j + cw / 2, 12, c, 'tick', 'middle'); });
    rows.forEach((r, i) => {
      text(svg, labW - 6, padT + ch * i + ch / 2 + 4, r, 'tick', 'end');
      cols.forEach((c, j) => {
        const v = cell(i, j);
        if (!v) return;
        const g = svgEl('g', {}, svg);
        const x = labW + cw * j, y = padT + ch * i;
        svgEl('rect', { x: x + 1, y: y + 1, width: cw - 2, height: ch - 2, rx: 3, fill: v.v === null ? 'transparent' : ramp(v.v), stroke: v.v === null ? '#2a2c2d' : 'none', 'stroke-dasharray': null }, g);
        if (v.label && cw >= 28 && v.v !== null) { const tl = text(g, x + cw / 2, y + ch / 2 + 4, v.label, 'tick', 'middle'); tl.style.fill = v.v > 0.55 ? '#0b0b0b' : '#f0efec'; tl.style.fontWeight = '700'; } // CSSOM, allowed by the CSP
        if (v.tip) {
          const show = e => showTip(e, v.tipHead || `${r} · ${c}`, [{ value: v.tip, label: v.tipSub || '' }]);
          g.addEventListener('pointermove', show);
          g.addEventListener('pointerdown', show);
          g.addEventListener('pointerleave', hideTip);
        }
      });
    });
    if (opts.scale) {
      const s = h('div', 'hm-scale');
      s.appendChild(h('span', '', opts.scale[0]));
      const b = h('span', 'bar');
      b.style.background = `linear-gradient(90deg, ${ramp(0)}, ${ramp(0.25)}, ${ramp(0.5)}, ${ramp(0.75)}, ${ramp(1)})`;
      s.appendChild(b);
      s.appendChild(h('span', '', opts.scale[1]));
      el.appendChild(s);
    }
  }

  /* -------- sparkline into an existing <svg> */
  function spark(svg, values, color) {
    const W = 120, H = 30;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const vals = values.filter(v => v !== null && v !== undefined);
    if (vals.length < 2) return;
    const mn = Math.min(...vals), mx = Math.max(...vals), n = values.length;
    const X = i => 2 + (W - 4) * i / (n - 1), Y = v => H - 3 - (H - 6) * (mx === mn ? 0.5 : (v - mn) / (mx - mn));
    let d = '', pen = false;
    values.forEach((v, i) => { if (v === null || v === undefined) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); pen = true; });
    svgEl('path', { d, fill: 'none', stroke: '#6b6d6e', 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }, svg);
    const li = values.length - 1;
    if (values[li] !== null && values[li] !== undefined) svgEl('circle', { cx: X(li), cy: Y(values[li]), r: 2.5, fill: color }, svg);
  }

  /* -------- table (with an optional colour dot per row) */
  function table(el, headers, rows, opts) {
    opts = opts || {};
    const t = h('table');
    const tr = h('tr');
    headers.forEach((x, i) => { const th = h('th', (opts.num || []).includes(i) ? 'n' : '', x); tr.appendChild(th); });
    t.appendChild(tr);
    rows.forEach(r => {
      const row = h('tr');
      r.forEach((c, i) => {
        const td = h('td', (opts.num || []).includes(i) ? 'n' : (i === 0 ? 'q' : ''));
        if (c && typeof c === 'object' && c.node) td.appendChild(c.node);
        else td.textContent = c === null || c === undefined ? '—' : String(c);
        row.appendChild(td);
      });
      t.appendChild(row);
    });
    if (opts.details) {
      const d = h('details');
      d.appendChild(h('summary', '', opts.details));
      d.appendChild(t);
      el.appendChild(d);
    } else el.appendChild(t);
  }

  window.Charts = { line, stacked, hbars, heatmap, spark, table, legend, empty, fmt, compact, md, mdw, movingAvg, ramp, h, showTip, hideTip };
})();
