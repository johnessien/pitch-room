// Small SVG chart kit for the SiteTrust dashboards.
// Light theme only. Categorical order: blue, orange, aqua (validated reference order).
import { esc } from './ui.js';

export const C = { s1: '#2a78d6', s2: '#eb6834', s3: '#1baf7a', s4: '#eda100', gray: '#C9CFD8', grayDark: '#8A93A3' };
export const fmtK = (v) => { const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'm' : a >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); };
export const cedi = (v) => 'GH¢ ' + Math.round(v).toLocaleString('en-GB');
export const cediK = (v) => 'GH¢ ' + fmtK(v);

function nice(max, n = 4) { if (max <= 0) return { top: 1, step: 1 }; const raw = max / n; const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; const st = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; return { top: Math.ceil(max / st) * st, step: st }; }
const tipRow = (c, name, val) => `<div><span><i style="background:${c}"></i>${esc(name)}</span><b style="margin:0;color:inherit;font-weight:650">${esc(val)}</b></div>`;
const tipAttr = (title, rows) => esc(`<b>${esc(title)}</b>` + rows.join(''));
const colPath = (x, y, w, base, r = 4) => { const h = base - y; if (h <= 0) return ''; const rr = Math.min(r, h, w / 2); return `M${x},${base}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${base}Z`; };
const barPath = (x0, y, len, h, r = 4) => { if (len <= 0) return ''; const rr = Math.min(r, len, h / 2); return `M${x0},${y}H${x0 + len - rr}Q${x0 + len},${y} ${x0 + len},${y + rr}V${y + h - rr}Q${x0 + len},${y + h} ${x0 + len - rr},${y + h}H${x0}Z`; };

// Line chart. series: [{name, color, vals:[number|null], dash?, area?}]
export function line({ x, series, h = 220, fmt = cediK, tipFmt = cedi, W = 640, label = '' }) {
  const L = 52, R = 16, T = 12, B = 26; const iw = W - L - R, ih = h - T - B;
  const max = Math.max(...series.flatMap(s => s.vals.filter(v => v != null))); const { top, step } = nice(max);
  const X = (i) => L + (x.length === 1 ? iw / 2 : (i / (x.length - 1)) * iw), Y = (v) => T + ih - (v / top) * ih;
  let g = '';
  for (let v = 0; v <= top + 1e-9; v += step) g += `<line class="${v === 0 ? 'base' : 'grid'}" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  x.forEach((l, i) => g += `<text x="${X(i)}" y="${h - 6}" text-anchor="middle">${esc(l)}</text>`);
  series.forEach(s => {
    const pts = s.vals.map((v, i) => v == null ? null : [X(i), Y(v)]); const segs = []; let cur = [];
    pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } }); if (cur.length) segs.push(cur);
    segs.forEach(sg => { if (s.area && sg.length > 1) g += `<path d="M${sg[0][0]},${Y(0)}L${sg.map(p => p.join(',')).join('L')}L${sg[sg.length - 1][0]},${Y(0)}Z" fill="${s.color}" opacity=".1"/>`; g += `<polyline points="${sg.map(p => p.join(',')).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`; });
    const last = pts.map((p, i) => [p, i]).filter(([p]) => p).pop(); if (last && !s.dash) g += `<circle cx="${last[0][0]}" cy="${last[0][1]}" r="4.5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`;
  });
  // hover columns
  const bw = x.length > 1 ? iw / (x.length - 1) : iw;
  x.forEach((l, i) => { const rows = series.filter(s => s.vals[i] != null).map(s => tipRow(s.color, s.name, tipFmt(s.vals[i]))); if (!rows.length) return; g += `<rect class="hit" x="${Math.max(L, X(i) - bw / 2)}" y="${T}" width="${Math.min(bw, W - R - Math.max(L, X(i) - bw / 2))}" height="${ih}" data-tip="${tipAttr(l, rows)}" data-xh="${X(i)}"/>`; });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(label)}"><line class="xh" x1="0" x2="0" y1="${T}" y2="${T + ih}" style="display:none"/>${g}</svg>`;
}

// Column chart, one or two series side by side. series: [{name,color,vals}]
export function cols({ x, series, h = 200, fmt = cediK, tipFmt = cedi, W = 640, label = '', note = [] }) {
  const L = 48, R = 10, T = 14, B = 26; const iw = W - L - R, ih = h - T - B;
  const max = Math.max(...series.flatMap(s => s.vals)); const { top, step } = nice(max); const Y = (v) => T + ih - (v / top) * ih;
  const band = iw / x.length, n = series.length, bw = Math.min(24, (band * .62) / n); let g = '';
  for (let v = 0; v <= top + 1e-9; v += step) g += `<line class="${v === 0 ? 'base' : 'grid'}" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  x.forEach((l, i) => { const cx = L + band * i + band / 2; const gx = cx - (n * bw + (n - 1) * 2) / 2;
    series.forEach((s, k) => { const v = s.vals[i]; g += `<path d="${colPath(gx + k * (bw + 2), Y(v), bw, Y(0))}" fill="${s.color}" ${s.light && s.light[i] ? 'opacity=".45"' : ''}/>`; });
    if (n === 1 && (series[0].label || []).includes(i)) g += `<text class="lab" x="${cx}" y="${Y(series[0].vals[i]) - 6}" text-anchor="middle">${fmt(series[0].vals[i])}</text>`;
    g += `<text x="${cx}" y="${h - 6}" text-anchor="middle">${esc(l)}</text>`;
    g += `<rect class="hit" x="${L + band * i}" y="${T}" width="${band}" height="${ih}" data-tip="${tipAttr(l + (note[i] ? ' (' + note[i] + ')' : ''), series.map(s => tipRow(s.color, s.name, tipFmt(s.vals[i]))))}"/>`; });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(label)}">${g}</svg>`;
}

// Horizontal bars, drawn in HTML so text stays at full size in narrow cards. rows: [{l, v, c?, sub?}]
export function hbars({ rows, fmt = (v) => String(v), tipFmt, label = '', color = C.s1, labelW = 130 }) {
  const max = Math.max(...rows.map(r => r.v), 1);
  return `<div class="hb" role="img" aria-label="${esc(label)}" style="--lw:${labelW}px">${rows.map(r => `<div class="hbr" data-tip="${tipAttr(r.l, [tipRow(r.c || color, r.sub || 'Value', (tipFmt || fmt)(r.v))])}"><span class="hbl">${esc(r.l)}</span><span class="hbt"><i style="width:${(r.v / max) * 100}%;background:${r.c || color}${r.v ? '' : ';min-width:0'}"></i></span><b>${esc(fmt(r.v))}</b></div>`).join('')}</div>`;
}

// KPI sparkline: de-emphasis gray with the current point in the accent
export function kspark(vals, color = C.s1) { const W = 120, H = 26; const max = Math.max(...vals), min = Math.min(...vals); const X = (i) => (i / (vals.length - 1)) * W, Y = (v) => H - 3 - ((v - min) / ((max - min) || 1)) * (H - 6);
  return `<svg class="kspark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${vals.map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="#B9C2D0" stroke-width="1.5" vector-effect="non-scaling-stroke"/><circle cx="${X(vals.length - 1)}" cy="${Y(vals[vals.length - 1])}" r="3" fill="${color}"/></svg>`; }

// data table for the "Table" toggle
export function dtable(head, rows) { return `<table class="dtable"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }

// A chart card with a Table toggle
export function card({ cls = 'c6', title, sub = '', legend = '', chart, table, extra = '' }) {
  return `<section class="card ${cls}"><div class="ch"><div class="grow" style="min-width:0"><h3>${title}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${table ? '<button class="tgl" data-tgl aria-pressed="false">Table</button>' : ''}</div><div class="cb"><div data-chart>${legend ? `<div class="legend">${legend}</div>` : ''}${chart}</div>${table ? `<div data-table hidden>${table}</div>` : ''}${extra}</div></section>`;
}
export const leg = (items) => items.map(([c, t, kind]) => `<span><i class="${kind || ''}" style="${kind === 'dash' ? '' : 'background:' + c}"></i>${esc(t)}</span>`).join('');

// hover layer + table toggles for everything inside root
let tipEl;
export function bindCharts(root) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'vtip'; tipEl.hidden = true; document.body.appendChild(tipEl); }
  root.querySelectorAll('[data-tip]').forEach(el => {
    el.addEventListener('mousemove', (e) => { tipEl.innerHTML = el.getAttribute('data-tip'); tipEl.hidden = false; const r = tipEl.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14; if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14; tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
      const xh = el.dataset.xh && el.ownerSVGElement?.querySelector('.xh'); if (xh) { xh.setAttribute('x1', el.dataset.xh); xh.setAttribute('x2', el.dataset.xh); xh.style.display = ''; } });
    el.addEventListener('mouseleave', () => { tipEl.hidden = true; const xh = el.ownerSVGElement?.querySelector('.xh'); if (xh) xh.style.display = 'none'; });
  });
  root.querySelectorAll('[data-tgl]').forEach(b => b.onclick = () => { const c = b.closest('.card'); const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Chart' : 'Table'; c.querySelector('[data-chart]').hidden = on; c.querySelector('[data-table]').hidden = !on; });
}
export function hideTip() { if (tipEl) tipEl.hidden = true; }
