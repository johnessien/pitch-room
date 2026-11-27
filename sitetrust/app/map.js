// Interactive land map drawn from OpenStreetMap data bundled with the site (© OpenStreetMap contributors, ODbL).
import { esc, ghsK, ic, toast } from './ui.js';

export const PLACES = {
  kasoa: { name: 'Kasoa', region: 'Central Region' }, aburi: { name: 'Aburi', region: 'Eastern Region' },
  somanya: { name: 'Somanya', region: 'Eastern Region' }, ada: { name: 'Ada Foah', region: 'Greater Accra Region' },
};
const ZD = {
  kasoa: [['k1', 'Ansah family', ['flat'], 120000, ['surveyed', 'search', 'indenture'], true], ['k2', 'Essel family', ['flat'], 95000, ['surveyed', 'search'], true], ['k3', 'Amoah family', ['flat'], 130000, ['surveyed', 'search', 'indenture', 'title'], true], ['k4', 'Awutu stool land', ['flat', 'slope'], 55000, ['surveyed'], false], ['k5', 'Quansah family', ['flat'], 110000, ['surveyed', 'search'], true], ['k6', 'Kwofie family', ['slope'], 70000, ['surveyed', 'search'], true]],
  aburi: [['a1', 'Asiedu family', ['hill'], 210000, ['surveyed', 'search', 'indenture'], true], ['a2', 'Comfort Asamoah', ['slope', 'hill'], 160000, ['surveyed', 'search'], true], ['a3', 'Boafo family', ['flat'], 95000, ['surveyed'], false], ['a4', 'Nkansah family', ['slope'], 175000, ['surveyed', 'search', 'indenture', 'title'], true], ['a5', 'Adjei family', ['slope'], 120000, ['surveyed', 'search'], true], ['a6', 'Darko family', ['hill'], 230000, ['surveyed', 'search', 'indenture'], false]],
  somanya: [['s1', 'Nii Ayi family', ['flat'], 48000, ['surveyed'], true], ['s2', 'Narh family', ['hill', 'slope'], 75000, ['surveyed', 'search'], true], ['s3', 'Kwao family', ['flat'], 90000, ['surveyed', 'search', 'indenture'], true], ['s4', 'Ayeh family', ['slope'], 40000, [], false], ['s5', 'Odonkor family', ['slope'], 62000, ['surveyed', 'search'], true], ['s6', 'Teye family', ['hill'], 68000, ['surveyed'], true]],
  ada: [['d1', 'Lawer family', ['beach'], 300000, ['surveyed', 'search', 'indenture'], true], ['d2', 'Puplampu family', ['beach', 'flat'], 160000, ['surveyed', 'search'], true], ['d3', 'Akorli family', ['river', 'flat'], 120000, ['surveyed'], false], ['d4', 'Tekpertey family', ['flat'], 90000, ['surveyed', 'search', 'indenture', 'title'], true], ['d5', 'Narteh family', ['flat'], 70000, ['surveyed', 'search'], true], ['d6', 'Dugbatey family', ['beach'], 220000, ['surveyed', 'search'], true]],
};
export const SETS = { hill: 'Hill with a view', slope: 'Gentle slope', flat: 'Flat', beach: 'Near the beach', river: 'Near a river or lagoon' };
export const PAPERS = { surveyed: 'Surveyed', search: 'Clean Lands Commission search', indenture: 'Indenture ready', title: 'Registered title' };
const PW = 21.34, PD = 30.48;
const CACHE = {};
export async function loadPlace(p) { if (!CACHE[p]) CACHE[p] = fetch('map/' + p + '.json').then(r => r.ok ? r.json() : null).catch(() => null); return CACHE[p]; }
export const zonesOf = (pl) => ZD[pl].map(a => ({ id: a[0], fam: a[1], set: a[2], price: a[3], st: a[4], verified: a[5], place: pl }));

function zoneRect(m, pad = 0) { const W = m.cols * PW + pad, H = m.rows * PD + pad, c = Math.cos(m.a), s = Math.sin(m.a); return [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([x, y]) => [m.cx + x * c - y * s, m.cy + x * s + y * c]); }
function plotPoly(m, i, j, dx = 0) { const W = m.cols * PW, H = m.rows * PD, c = Math.cos(m.a), s = Math.sin(m.a); const x0 = -W / 2 + i * PW + dx, y0 = -H / 2 + j * PD; return [[x0, y0], [x0 + PW, y0], [x0 + PW, y0 + PD], [x0, y0 + PD]].map(([x, y]) => [m.cx + x * c - y * s, m.cy + x * s + y * c]); }
export function plotsOf(m) { const out = []; let n = 0; for (let j = 0; j < m.rows; j++) for (let i = 0; i < m.cols; i++) { n++; if (n > m.n) break; out.push({ no: n, i, j, poly: plotPoly(m, i, j) }); } return out; }
const inPoly = (p, P) => { let c = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[k], b = P[i]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / ((b[1] - a[1]) || 1e-9) + a[0]) c = !c; } return c; };
export const toLL = (d, x, y) => [d.c[0] + y / d.ky, d.c[1] + x / d.kx];
const bearing = (a, b) => { const t = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 360) % 360; const D = Math.floor(t), M = Math.round((t - D) * 60); return `${String(D).padStart(3, '0')}° ${String(M % 60).padStart(2, '0')}′`; };
const areaOf = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
// plot status, stable per plot
export function plotState(zid, no) { if (zid === 'k1' && no === 14) return 'mine'; const h = (zid.charCodeAt(1) * 31 + no * 17 + zid.charCodeAt(0)) % 10; return h < 3 ? 'sold' : h < 4 ? 'reserved' : 'free'; }
const ROADW = { trunk: 15, trunk_link: 9, primary: 13, primary_link: 8, secondary: 11, secondary_link: 7, tertiary: 9, unclassified: 7, residential: 6, living_street: 5, service: 3.6, track: 3, path: 1.4, footway: 1.4, steps: 1.4 };
const ROADC = { trunk: ['#E8A83A', '#FCD889'], trunk_link: ['#E8A83A', '#FCD889'], primary: ['#E3A94E', '#FDE2A0'], primary_link: ['#E3A94E', '#FDE2A0'], secondary: ['#D8BC66', '#FFF1B0'], secondary_link: ['#D8BC66', '#FFF1B0'], tertiary: ['#CFCBC3', '#FFFFFF'] };
const FILL = { 'u:residential': '#EFEDE8', 'u:commercial': '#F3EAE6', 'u:retail': '#F3EAE6', 'u:farmland': '#EAF0D8', 'u:grass': '#D3EDC6', 'n:wood': '#C2E3B2', 'n:scrub': '#D3E9C2', 'n:wetland': '#D4EBE2', 'n:beach': '#F8EFC6', 'n:sand': '#F8EFC6', 'l:garden': '#C9E8BB', 'l:park': '#C9E8BB', 'l:pitch': '#B9E0BE', 'l:swimming_pool': '#A7D0F7', 'a:school': '#F1E8D9', 'a:college': '#F1E8D9', 'a:university': '#F1E8D9', 'a:police': '#ECE7EE', 'a:hospital': '#F9E1E1', 'a:marketplace': '#F3EAE6', 'a:parking': '#ECEBEA', water: '#A7CBF6', 'n:water': '#A7CBF6', sea: '#A7CBF6' };
const POIC = t => /restaurant|fast_food|bar|cafe|pub/.test(t) ? ['#E8710A', 'F', 'Food and drink'] : /hotel|guest_house|lodge/.test(t) ? ['#D85690', 'H', 'Place to stay'] : /bank|atm|bureau|insurance|money/.test(t) ? ['#4F7DD6', 'B', 'Bank'] : /fuel/.test(t) ? ['#4F7DD6', 'G', 'Fuel station'] : /hospital|clinic|pharmacy|doctors/.test(t) ? ['#D9473B', '+', 'Health'] : /school|college|educational/.test(t) ? ['#8C6A4F', 'S', 'School'] : /place_of_worship/.test(t) ? ['#76808C', '†', 'Place of worship'] : /post_office|government|townhall|police/.test(t) ? ['#76808C', 'P', 'Public office'] : /attraction|viewpoint/.test(t) ? ['#14A0A8', '★', 'Attraction'] : ['#8A8F98', '•', t.replace(/_/g, ' ')];
const band = v => v < 80000 ? '#3B8FD9' : v < 150000 ? '#8462D6' : '#D99A16';

export class LandMap {
  constructor(host, opts = {}) {
    this.host = host; this.o = Object.assign({ place: 'kasoa', mode: 'client', compact: false, onAction: () => { } }, opts);
    this.place = this.o.place; this.V = { s: .5, x: 0, y: 0, ts: .5, tx: 0, ty: 0 }; this.F = { max: 320000, set: [], st: [], verified: false };
    this.sel = null; this.plot = null; this.hover = null; this.layer = 'map'; this.tool = null; this.meas = []; this.mouse = null;
    host.classList.add('mapwrap'); if (this.o.compact) host.classList.add('compact'); if (this.o.height) host.style.height = this.o.height;
    host.innerHTML = `<canvas aria-label="Land map"></canvas>
      <div class="mtools">${this.o.compact ? '' : `<div style="position:relative"><div class="msearch">${ic('search')}<input placeholder="Search families, plots, roads, places" aria-label="Search the map"><button class="ib" style="border:0" data-k="clear" aria-label="Clear">${ic('x')}</button></div><div class="msug hide"></div></div>`}
        <div class="mpills">${Object.entries(PLACES).map(([k, p]) => `<button class="chip ${k === this.place ? 'on' : ''}" data-place="${k}">${p.name}</button>`).join('')}</div></div>
      ${this.o.compact ? '' : `<div class="mpills" style="position:absolute;left:12px;top:64px;z-index:3" data-k="filters"></div>`}
      <div class="mzoom"><button data-k="in" aria-label="Zoom in">+</button><button data-k="out" aria-label="Zoom out">−</button><button data-k="fit" aria-label="Show all" style="font-size:14px">${ic('grid', 'icon', 1.6)}</button>${this.o.compact ? '' : `<button data-k="measure" aria-label="Measure" title="Measure a distance">${ic('ruler', 'icon', 1.6)}</button>`}</div>
      ${this.o.compact ? '' : `<div class="mlayers">${[['map', 'Map', 'linear-gradient(135deg,#F6F4F0 40%,#FCD889 41% 47%,#F6F4F0 48%)'], ['plots', 'Plots', 'linear-gradient(135deg,#8462D6,#3B8FD9)'], ...(this.o.mode === 'lc' || this.o.mode === 'admin' ? [['registry', 'Registry', 'repeating-linear-gradient(45deg,#123B2E 0 6px,#2F6B55 6px 12px)']] : [])].map(([k, n, bg]) => `<button data-layer="${k}" class="${k === 'map' ? 'on' : ''}" style="background:${bg}">${n}</button>`).join('')}</div>`}
      <div class="mscale"><i></i><span></span></div><div class="mattr">© OpenStreetMap contributors</div><div class="mtip hide"></div><div class="mcoord hide"></div><div class="mcard hide"></div>`;
    this.cv = host.querySelector('canvas'); this.c = this.cv.getContext('2d');
    this.bindUI(); this.bindInput();
    this.ro = new ResizeObserver(() => { this.size(); this.dirty = true; }); this.ro.observe(host);
    this.setPlace(this.place, this.o.focus);
    const loop = () => { if (this.dead) return; this.raf = requestAnimationFrame(loop); this.step(); }; loop();
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); }
  q(s) { return this.host.querySelector(s); }
  size() { const r = this.host.getBoundingClientRect(); this.w = r.width; this.h = r.height; const d = Math.min(2, window.devicePixelRatio || 1); this.cv.width = r.width * d; this.cv.height = r.height * d; this.c.setTransform(d, 0, 0, d, 0, 0); }
  W2S(x, y) { return [this.w / 2 + (x - this.V.x) * this.V.s, this.h / 2 - (y - this.V.y) * this.V.s]; }
  S2W(px, py) { return [(px - this.w / 2) / this.V.s + this.V.x, -(py - this.h / 2) / this.V.s + this.V.y]; }
  zones() { return zonesOf(this.place); }
  match(z) { return z.price <= this.F.max && (!this.F.set.length || this.F.set.some(s => z.set.includes(s))) && this.F.st.every(s => z.st.includes(s)) && (!this.F.verified || z.verified); }
  async setPlace(p, focus) {
    this.place = p; this.sel = null; this.plot = null; this.meas = []; this.card(); this.host.querySelectorAll('[data-place]').forEach(b => b.classList.toggle('on', b.dataset.place === p));
    this.d = null; this.dirty = true; const d = await loadPlace(p); if (this.place !== p) return; this.d = d;
    if (d && !d._p) { const flat = f => { const q = []; for (let i = 2; i < f.length; i += 2) q.push([f[i], f[i + 1]]); return q; }; d._p = d.f.map(f => ({ k: f[0], n: d.names[f[1]], p: flat(f) })); }
    this.size(); this.fit(true); this.filters();
    if (focus) { const z = this.zones().find(z => z.id === focus.zone); if (z) { this.pick(z, focus.plot, true); if (focus.nocard) this.q('.mcard').classList.add('hide'); } }
    this.dirty = true;
  }
  fit(now) { const d = this.d; if (!d) return; const zs = Object.values(d.zones); const xs = zs.map(m => m.cx), ys = zs.map(m => m.cy);
    const w = Math.max(...xs) - Math.min(...xs) + 220, h = Math.max(...ys) - Math.min(...ys) + 220;
    Object.assign(this.V, { tx: (Math.max(...xs) + Math.min(...xs)) / 2, ty: (Math.max(...ys) + Math.min(...ys)) / 2, ts: Math.min(this.w / w, (this.h - 60) / h) });
    if (now) Object.assign(this.V, { x: this.V.tx, y: this.V.ty, s: this.V.ts }); }
  focusZone(z, plotNo) { const m = this.d && this.d.zones[z.id]; if (!m) return; let cx = m.cx, cy = m.cy, sc = Math.min(6, Math.min(this.w * .55 / (m.cols * PW + 40), (this.h - 160) / (m.rows * PD + 60)));
    if (plotNo) { const pt = plotsOf(m).find(q => q.no === plotNo); if (pt) { cx = pt.poly.reduce((a, b) => a + b[0], 0) / 4; cy = pt.poly.reduce((a, b) => a + b[1], 0) / 4; sc = Math.min(5, this.h / (this.o.compact ? 170 : 240)); } }
    const shift = this.w > 760 && !this.o.compact ? 190 / sc : 0; Object.assign(this.V, { tx: cx + shift, ty: cy, ts: sc }); }
  pick(z, plotNo = null, instant) { this.sel = z; this.plot = plotNo; this.focusZone(z, plotNo); if (instant) Object.assign(this.V, { x: this.V.tx, y: this.V.ty, s: this.V.ts }); this.card(); this.dirty = true; }
  step() { const V = this.V; let moved = false; ['s', 'x', 'y'].forEach(q => { const t = V['t' + q], d = t - V[q]; if (Math.abs(d) > (q === 's' ? 1e-4 : .05)) { V[q] += d * .2; moved = true; } else V[q] = t; });
    if (moved || this.dirty) { this.draw(); this.dirty = false; } }
  path(pts, close) { const c = this.c; c.beginPath(); pts.forEach(([x, y], i) => { const [sx, sy] = this.W2S(x, y); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }); if (close) c.closePath(); }
  halo(t, x, y, col, size, wt) { const c = this.c; c.font = `${wt} ${size}px Archivo,system-ui,sans-serif`; c.textAlign = 'center'; c.lineWidth = 3.2; c.strokeStyle = 'rgba(255,255,255,.96)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  rr(x, y, w, h, r) { const c = this.c; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  draw() {
    const c = this.c, d = this.d, s = this.V.s, W = this.w, H = this.h; if (!W) return;
    c.fillStyle = '#F6F4F0'; c.fillRect(0, 0, W, H);
    if (!d) { c.fillStyle = '#5f6368'; c.font = '14px Archivo,system-ui'; c.textAlign = 'center'; c.fillText(this.d === null && CACHE[this.place] ? 'Loading the map' : 'Loading the map', W / 2, H / 2); return; }
    const FP = d._p, faded = this.layer !== 'map';
    c.globalAlpha = faded ? .45 : 1;
    FP.forEach(f => { const col = FILL[f.k]; if (!col || f.k === 'b') return; this.path(f.p, true); c.fillStyle = col; c.fill(); });
    FP.forEach(f => { if (!f.k.startsWith('w:')) return; this.path(f.p, false); c.strokeStyle = '#A7CBF6'; c.lineWidth = Math.max(1.5, (f.k === 'w:river' ? 14 : 3.5) * s); c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); });
    FP.forEach(f => { if (f.k !== 'n:coastline') return; this.path(f.p, false); c.strokeStyle = '#8DB8EE'; c.lineWidth = 1.2; c.stroke(); });
    if (s > .4) { c.fillStyle = '#E6E2DC'; c.strokeStyle = '#D3CEC6'; c.lineWidth = .7; FP.forEach(f => { if (f.k !== 'b') return; this.path(f.p, true); c.fill(); if (s > 1) c.stroke(); }); }
    const order = ['path', 'footway', 'steps', 'track', 'service', 'living_street', 'residential', 'unclassified', 'tertiary', 'secondary_link', 'secondary', 'primary_link', 'primary', 'trunk_link', 'trunk'];
    if (!d._roads) d._roads = FP.filter(f => f.k.startsWith('h:')).map(f => ({ ...f, cls: f.k.slice(2) })).sort((a, b) => order.indexOf(a.cls) - order.indexOf(b.cls));
    const roads = d._roads; c.lineCap = 'round'; c.lineJoin = 'round';
    [0, 1].forEach(pass => roads.forEach(r => { const w = ROADW[r.cls] || 5, px = Math.max(1.4, w * s);
      if (/path|footway|steps/.test(r.cls)) { if (pass) { this.path(r.p, false); c.setLineDash([3, 3]); c.strokeStyle = '#B7B2AA'; c.lineWidth = 1; c.stroke(); c.setLineDash([]); } return; }
      const col = ROADC[r.cls] || ['#D7D3CC', '#FFFFFF']; const hov = this.hover && this.hover.road === r; this.path(r.p, false); c.strokeStyle = pass ? (hov ? '#FFF6CC' : col[1]) : (hov ? '#B98500' : col[0]); c.lineWidth = pass ? px : px + (s > 1 ? 2 : 1.4); c.stroke(); }));
    c.globalAlpha = 1;
    // zones and plots
    const zs = this.zones(); const showPlots = this.layer === 'plots' || this.layer === 'registry';
    zs.forEach(z => { const m = d.zones[z.id]; if (!m) return; const ok = this.match(z), sel = this.sel && this.sel.id === z.id, hov = this.hover && this.hover.zone === z && !this.hover.plot, col = band(z.price);
      this.path(zoneRect(m), true); c.globalAlpha = sel ? .14 : ok ? (hov ? .42 : .28) : .07; c.fillStyle = col; c.fill(); c.globalAlpha = ok || sel ? 1 : .25; c.strokeStyle = sel ? '#1A73E8' : col; c.lineWidth = sel || hov ? 3 : 1.8; c.setLineDash(sel ? [] : [6, 3]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      if (sel || showPlots || s > 1.6) plotsOf(m).forEach(pt => { const ps = plotState(z.id, pt.no); this.path(pt.poly, true);
        const hp = this.hover && this.hover.zone === z && this.hover.plot === pt.no;
        c.fillStyle = ps === 'mine' ? 'rgba(26,115,232,.22)' : ps === 'sold' ? 'rgba(90,90,90,.18)' : ps === 'reserved' ? 'rgba(217,154,22,.22)' : hp ? 'rgba(26,115,232,.12)' : 'rgba(255,255,255,0)'; c.fill();
        c.strokeStyle = sel ? 'rgba(26,115,232,.75)' : 'rgba(0,0,0,.28)'; c.lineWidth = hp ? 2 : 1; c.stroke();
        if (s > 2) { const cx = pt.poly.reduce((a, p) => a + p[0], 0) / 4, cy = pt.poly.reduce((a, p) => a + p[1], 0) / 4, [sx, sy] = this.W2S(cx, cy); c.font = '600 10.5px Archivo,system-ui'; c.textAlign = 'center'; c.fillStyle = ps === 'mine' ? '#1A73E8' : ps === 'sold' ? '#777' : '#3D4350'; c.fillText(String(pt.no), sx, sy + 3);
          if (s > 3) { c.font = '9.5px Archivo,system-ui'; c.fillText(ps === 'mine' ? 'Yours, in escrow' : ps === 'sold' ? 'Sold' : ps === 'reserved' ? 'Reserved' : 'Available', sx, sy + 15); } } });
    });
    // registry overlay (Lands desk): recorded parcels, with an overlap drawn where the records disagree
    if (this.layer === 'registry') zs.forEach(z => { const m = d.zones[z.id]; if (!m) return; plotsOf(m).forEach(pt => { const off = (this.o.overlaps || {})[z.id + ':' + pt.no] || 0; const rp = plotPoly(m, pt.i, pt.j, off * PW);
      this.path(rp, true); c.strokeStyle = '#123B2E'; c.lineWidth = 1.4; c.setLineDash([2, 3]); c.stroke(); c.setLineDash([]);
      if (off) { const ov = plotPoly(m, pt.i + 1, pt.j, -(1 - off) * PW); const o2 = [ov[0], [ov[0][0] + (ov[1][0] - ov[0][0]) * off, ov[0][1] + (ov[1][1] - ov[0][1]) * off], [ov[3][0] + (ov[2][0] - ov[3][0]) * off, ov[3][1] + (ov[2][1] - ov[3][1]) * off], ov[3]];
        this.path(o2, true); c.fillStyle = 'rgba(217,71,59,.45)'; c.fill(); const [sx, sy] = this.W2S(o2[1][0], (o2[1][1] + o2[2][1]) / 2); this.halo('Overlap ' + Math.round(off * 100) + '%', sx, sy - 10, '#B3261E', 11, 700); } }); });
    // selected plot boundary
    if (this.sel && this.plot) { const m = d.zones[this.sel.id]; const pt = m && plotsOf(m).find(q => q.no === this.plot); if (pt) { this.path(pt.poly, true); c.fillStyle = 'rgba(234,67,53,.16)'; c.fill(); c.strokeStyle = '#EA4335'; c.lineWidth = 3; c.stroke();
      const ctr = pt.poly.reduce((a, b) => [a[0] + b[0] / 4, a[1] + b[1] / 4], [0, 0]), [cx2, cy2] = this.W2S(ctr[0], ctr[1]);
      pt.poly.forEach((p, i) => { const [sx, sy] = this.W2S(p[0], p[1]); c.beginPath(); c.arc(sx, sy, 5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#EA4335'; c.lineWidth = 2.4; c.stroke();
        const q = pt.poly[(i + 1) % 4], [mx, my] = this.W2S((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); this.halo(Math.hypot(q[0] - p[0], q[1] - p[1]).toFixed(1) + ' m', mx, my + 4, '#B3261E', 10.5, 600);
        const ux = sx - cx2, uy = sy - cy2, ul = Math.hypot(ux, uy) || 1; this.halo('P' + (i + 1), sx + ux / ul * 13, sy + uy / ul * 13 + 4, '#B3261E', 11, 700); }); } }
    // labels
    const boxes = []; const free = (x, y, w, h) => { if (x < 0 || x + w > W || y < 0 || y + h > H) return false; if (boxes.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1])) return false; boxes.push([x, y, w, h]); return true; };
    const named = {}; roads.forEach(r => { if (r.n) (named[r.n] = named[r.n] || []).push(r); });
    c.font = '500 11px Archivo,system-ui';
    Object.entries(named).forEach(([n, rs]) => { let best = null; rs.forEach(r => { for (let i = 0; i < r.p.length - 1; i++) { const a = this.W2S(...r.p[i]), b = this.W2S(...r.p[i + 1]); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (mx < 30 || mx > W - 30 || my < 20 || my > H - 20) continue; if (!best || L > best.L) best = { L, a, b, mx, my }; } });
      const tw = c.measureText(n).width; if (!best || best.L < tw * .75) return; let ang = Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      if (!free(best.mx - tw / 2, best.my - 8, tw, 16)) return; c.save(); c.translate(best.mx, best.my); c.rotate(ang); c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.strokeText(n, 0, 4); c.fillStyle = '#5D6066'; c.fillText(n, 0, 4); c.restore(); });
    zs.forEach(z => { const m = d.zones[z.id]; if (!m) return; const ok = this.match(z), sel = this.sel && this.sel.id === z.id; const [sx, sy] = this.W2S(m.cx, m.cy); const t = ghsK(z.price);
      c.font = '650 12px Archivo,system-ui'; const w = c.measureText(t).width + 18; if (sx < -40 || sx > W + 40 || sy < -10 || sy > H + 10) return;
      const yy = sel ? sy - (m.rows * PD * s) / 2 - 22 : sy - 11; boxes.push([sx - w / 2, yy, w, 22]); c.globalAlpha = ok || sel ? 1 : .35; this.rr(sx - w / 2, yy, w, 22, 11); c.fillStyle = sel ? '#1A73E8' : '#fff'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = sel ? '#fff' : '#202124'; c.textAlign = 'center'; c.fillText(t, sx, yy + 15); c.globalAlpha = 1; });
    if (s > .55 && !faded) d.pois.forEach(([t, n, x, y]) => { if (/^(town|village|suburb|hamlet)$/.test(t)) return; const [sx, sy] = this.W2S(x, y); if (sx < 8 || sx > W - 8 || sy < 8 || sy > H - 8) return; const [col, g] = POIC(t);
      c.font = '500 11px Archivo,system-ui'; const tw = c.measureText(n).width; if (!free(sx - 7, sy - 7, tw + 22, 14)) return; c.beginPath(); c.arc(sx, sy, 7, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#fff'; c.font = '700 8.5px system-ui'; c.textAlign = 'center'; c.fillText(g, sx, sy + 3); c.textAlign = 'left'; c.font = '500 11px Archivo,system-ui'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.strokeText(n, sx + 11, sy + 4); c.fillStyle = col; c.fillText(n, sx + 11, sy + 4); });
    d.pois.filter(p => /^(town|village|suburb|hamlet)$/.test(p[0])).forEach(([t, n, x, y]) => { const [sx, sy] = this.W2S(x, y); this.halo(n, sx, sy, '#3C4043', t === 'town' ? 17 : 13, 700); });
    if (!d.pois.some(p => p[0] === 'town')) this.halo(PLACES[this.place].name, ...this.W2S(d.town[0], d.town[1]), '#3C4043', 17, 700);
    // measure
    if (this.meas.length) { c.strokeStyle = '#1A73E8'; c.lineWidth = 2.5; c.setLineDash([]); this.path(this.mouse && this.tool === 'measure' ? [...this.meas, this.mouse] : this.meas, false); c.stroke(); let tot = 0;
      this.meas.forEach((p, i) => { const [sx, sy] = this.W2S(...p); c.beginPath(); c.arc(sx, sy, 4.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke(); if (i) { const L = Math.hypot(p[0] - this.meas[i - 1][0], p[1] - this.meas[i - 1][1]); tot += L; this.halo(L.toFixed(1) + ' m', ...this.W2S((p[0] + this.meas[i - 1][0]) / 2, (p[1] + this.meas[i - 1][1]) / 2), '#1A73E8', 11, 650); } });
      if (this.meas.length > 1) { const lp = this.meas[this.meas.length - 1], [lx, ly] = this.W2S(...lp); this.halo('Total ' + (tot < 1000 ? tot.toFixed(1) + ' m' : (tot / 1000).toFixed(2) + ' km'), lx, ly - 14, '#0B57D0', 12.5, 700); } }
    // scale
    const cand = [5, 10, 20, 50, 100, 200, 500, 1000, 2000]; const m = cand.find(v => v * s >= 70) || 2000; const sc = this.q('.mscale'); sc.querySelector('i').style.width = Math.round(m * s) + 'px'; sc.querySelector('span').textContent = m >= 1000 ? m / 1000 + ' km' : m + ' m';
  }
  // --- hit testing ---
  hit(px, py) { const d = this.d; if (!d) return null; const w = this.S2W(px, py);
    for (const z of this.zones()) { const m = d.zones[z.id]; if (!m) continue; if (inPoly(w, zoneRect(m, 6))) { const pt = (this.V.s > 1.4 || (this.sel && this.sel.id === z.id) || this.layer !== 'map') ? plotsOf(m).find(q => inPoly(w, q.poly)) : null; return { zone: z, plot: pt ? pt.no : null }; } }
    for (const p of d.pois) { const [sx, sy] = this.W2S(p[2], p[3]); if (Math.hypot(sx - px, sy - py) < 9) return { poi: p }; }
    let best = null; (d._roads || []).forEach(r => { if (!r.n) return; for (let i = 0; i < r.p.length - 1; i++) { const dd = segDist(w, r.p[i], r.p[i + 1]) * this.V.s; if (dd < 7 && (!best || dd < best.dd)) best = { road: r, dd }; } }); return best ? { road: best.road } : null; }
  bindInput() {
    const cv = this.cv, ptrs = new Map(); let pinch = null, tap = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = pos(e); ptrs.set(e.pointerId, p); tap = ptrs.size === 1 ? { x: p[0], y: p[1], t: performance.now() } : null;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: this.V.ts, c: this.S2W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; } });
    cv.addEventListener('pointermove', e => { const p = pos(e); const d = this.d;
      if (d) { const ll = toLL(d, ...this.S2W(...p)); const co = this.q('.mcoord'); if (!this.o.compact) { co.classList.remove('hide'); co.textContent = ll[0].toFixed(5) + ', ' + ll[1].toFixed(5); } }
      if (this.tool === 'measure') { this.mouse = this.S2W(...p); this.dirty = true; }
      if (!ptrs.has(e.pointerId)) { this.hoverAt(p[0], p[1]); return; }
      const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, p);
      if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()]; const dd = Math.hypot(a[0] - b[0], a[1] - b[1]); const ns = Math.max(.2, Math.min(9, pinch.s * dd / pinch.d)); const mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        Object.assign(this.V, { s: ns, ts: ns }); this.V.tx = this.V.x = pinch.c[0] - (mm[0] - this.w / 2) / ns; this.V.ty = this.V.y = pinch.c[1] + (mm[1] - this.h / 2) / ns; this.dirty = true; return; }
      if (ptrs.size === 1) { cv.classList.add('drag'); this.V.tx = this.V.x -= (p[0] - prev[0]) / this.V.s; this.V.ty = this.V.y += (p[1] - prev[1]) / this.V.s; this.dirty = true; this.tip(null); } });
    const end = e => { if (!ptrs.has(e.pointerId)) return; const p = pos(e); ptrs.delete(e.pointerId); cv.classList.remove('drag'); if (ptrs.size < 2) pinch = null;
      if (tap && !ptrs.size && Math.hypot(p[0] - tap.x, p[1] - tap.y) < 6 && performance.now() - tap.t < 500) this.click(p[0], p[1]); tap = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { this.tip(null); this.hover = null; this.dirty = true; this.q('.mcoord').classList.add('hide'); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); const w = this.S2W(...p); const ns = Math.max(.2, Math.min(9, this.V.ts * Math.exp(-e.deltaY * .0015)));
      Object.assign(this.V, { s: ns, ts: ns }); this.V.tx = this.V.x = w[0] - (p[0] - this.w / 2) / ns; this.V.ty = this.V.y = w[1] + (p[1] - this.h / 2) / ns; this.dirty = true; }, { passive: false });
    cv.addEventListener('dblclick', e => { if (this.tool === 'measure') { this.tool = null; cv.classList.remove('measure'); this.q('[data-k=measure]').style.background = ''; this.mouse = null; this.dirty = true; return; } const w = this.S2W(...pos(e)); Object.assign(this.V, { tx: w[0], ty: w[1], ts: Math.min(9, this.V.ts * 2) }); });
  }
  hoverAt(px, py) { const h = this.hit(px, py); const same = JSON.stringify([h && h.zone && h.zone.id, h && h.plot, h && h.poi && h.poi[1], h && h.road && h.road.n]) === this._hk; this._hk = JSON.stringify([h && h.zone && h.zone.id, h && h.plot, h && h.poi && h.poi[1], h && h.road && h.road.n]);
    this.hover = h; if (!same) this.dirty = true; this.cv.style.cursor = this.tool === 'measure' ? 'crosshair' : h && (h.zone || h.poi) ? 'pointer' : '';
    if (!h || this.tool === 'measure') return this.tip(null);
    if (h.zone) { const z = h.zone, m = this.d.zones[z.id]; const ps = h.plot && plotState(z.id, h.plot);
      return this.tip(px, py, h.plot ? `<b>${esc(z.fam)}, plot ${h.plot}</b><br>${ps === 'mine' ? 'Your plot, money held in escrow' : ps === 'sold' ? 'Sold' : ps === 'reserved' ? 'Reserved by another buyer' : 'Available, ' + ghsK(z.price)}<br><span class="muted">21.3 × 30.5 m (70 × 100 ft). Click for the boundary.</span>`
        : `<b>${esc(z.fam)}</b> ${z.verified ? '<span class="badge ok" style="font-size:10.5px">Verified seller</span>' : '<span class="badge warn" style="font-size:10.5px">Not yet verified</span>'}<br>${ghsK(z.price)} a plot, ${m.n} plots<br><span class="muted">${z.st.map(s => PAPERS[s]).join(', ') || 'No papers checked yet'}</span>`); }
    if (h.poi) return this.tip(px, py, `<b>${esc(h.poi[1])}</b><br><span class="muted">${esc(POIC(h.poi[0])[2])}</span>`);
    if (h.road) return this.tip(px, py, `<b>${esc(h.road.n)}</b><br><span class="muted">${h.road.cls.replace('_', ' ')} road</span>`); }
  tip(x, y, html) { const t = this.q('.mtip'); if (x == null) { t.classList.add('hide'); return; } t.innerHTML = html; t.classList.remove('hide'); const r = t.getBoundingClientRect(); t.style.left = Math.min(x, this.w - r.width - 20) + 'px'; t.style.top = Math.min(y, this.h - r.height - 20) + 'px'; }
  click(px, py) {
    if (this.tool === 'measure') { this.meas.push(this.S2W(px, py)); this.dirty = true; return; }
    const h = this.hit(px, py);
    if (h && h.zone) { if (this.sel && this.sel.id === h.zone.id && h.plot) { this.plot = h.plot; this.focusZone(h.zone, h.plot); this.card(); this.dirty = true; return; } this.pick(h.zone, null); return; }
    if (h && h.poi) { const [x, y] = [h.poi[2], h.poi[3]]; Object.assign(this.V, { tx: x, ty: y, ts: Math.max(this.V.ts, 2) }); return; }
    if (this.sel) { this.sel = null; this.plot = null; this.card(); this.dirty = true; }
  }
  // --- UI ---
  bindUI() {
    this.host.querySelectorAll('[data-place]').forEach(b => b.onclick = () => this.setPlace(b.dataset.place));
    this.q('[data-k=in]').onclick = () => this.V.ts = Math.min(9, this.V.ts * 1.6);
    this.q('[data-k=out]').onclick = () => this.V.ts = Math.max(.2, this.V.ts / 1.6);
    this.q('[data-k=fit]').onclick = () => { this.sel = null; this.plot = null; this.card(); this.fit(); this.dirty = true; };
    const mb = this.q('[data-k=measure]'); if (mb) mb.onclick = () => { if (this.tool === 'measure') { this.tool = null; this.meas = []; mb.style.background = ''; this.cv.classList.remove('measure'); } else { this.tool = 'measure'; this.meas = []; mb.style.background = '#E8F0FE'; this.cv.classList.add('measure'); toast('Click points on the map to measure. Double-click to finish.'); } this.dirty = true; };
    this.host.querySelectorAll('[data-layer]').forEach(b => b.onclick = () => { this.layer = b.dataset.layer; this.host.querySelectorAll('[data-layer]').forEach(x => x.classList.toggle('on', x === b)); this.dirty = true; });
    const inp = this.q('.msearch input'); if (inp) { const sug = this.q('.msug');
      const run = () => { const t = inp.value.trim().toLowerCase(); if (!t) { sug.classList.add('hide'); return; } const out = [];
        Object.entries(PLACES).forEach(([k, p]) => { if (p.name.toLowerCase().includes(t)) out.push({ ic: 'pin', l: p.name, s: p.region, go: () => this.setPlace(k) }); });
        Object.keys(ZD).forEach(pl => zonesOf(pl).forEach(z => { if (z.fam.toLowerCase().includes(t)) out.push({ ic: 'users', l: z.fam, s: PLACES[pl].name + ', ' + ghsK(z.price) + ' a plot', go: async () => { if (this.place !== pl) await this.setPlace(pl); this.pick(z); } }); }));
        const pm = t.match(/plot\s*(\d+)/); if (pm) this.zones().forEach(z => { const m = this.d && this.d.zones[z.id]; if (m && +pm[1] <= m.n) out.push({ ic: 'grid', l: `${z.fam}, plot ${pm[1]}`, s: PLACES[this.place].name, go: () => this.pick(z, +pm[1]) }); });
        if (this.d) { this.d.pois.forEach(p => { if (p[1].toLowerCase().includes(t)) out.push({ ic: 'pin', l: p[1], s: POIC(p[0])[2], go: () => Object.assign(this.V, { tx: p[2], ty: p[3], ts: 3 }) }); });
          const seen = new Set(); (this.d._roads || []).forEach(r => { if (r.n && r.n.toLowerCase().includes(t) && !seen.has(r.n)) { seen.add(r.n); const mid = r.p[Math.floor(r.p.length / 2)]; out.push({ ic: 'map', l: r.n, s: 'Road', go: () => Object.assign(this.V, { tx: mid[0], ty: mid[1], ts: 1.6 }) }); } }); }
        sug.innerHTML = out.slice(0, 7).map((o, i) => `<button data-i="${i}">${ic(o.ic)}<span class="grow"><b style="font-weight:560">${esc(o.l)}</b><br><span class="muted small">${esc(o.s)}</span></span></button>`).join('') || `<div class="empty small">Nothing found here. Try a family name, a road, or "plot 3".</div>`;
        sug.classList.remove('hide'); sug.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { out[+b.dataset.i].go(); sug.classList.add('hide'); inp.value = out[+b.dataset.i].l; }); };
      inp.oninput = run; inp.onfocus = run; inp.onkeydown = e => { if (e.key === 'Enter') { const b = sug.querySelector('[data-i]'); b && b.click(); } if (e.key === 'Escape') sug.classList.add('hide'); };
      this.q('[data-k=clear]').onclick = () => { inp.value = ''; sug.classList.add('hide'); }; }
  }
  filters() { const el = this.q('[data-k=filters]'); if (!el) return; const F = this.F;
    const n = this.zones().filter(z => this.match(z)).length;
    el.innerHTML = `<button class="chip ${F.max < 320000 ? 'on' : ''}" data-f="max">Up to ${ghsK(F.max)} ${ic('filter', 'icon', 1.5)}</button>
      ${Object.entries({ flat: 'Flat', hill: 'Hill', beach: 'Beach' }).map(([k, v]) => `<button class="chip ${F.set.includes(k) ? 'on' : ''}" data-set="${k}">${v}</button>`).join('')}
      <button class="chip ${F.st.includes('search') ? 'on' : ''}" data-st="search">Clean search</button><button class="chip ${F.st.includes('indenture') ? 'on' : ''}" data-st="indenture">Indenture ready</button>
      <button class="chip ${F.verified ? 'on' : ''}" data-ver>Verified sellers</button><span class="chip" style="background:rgba(255,255,255,.9);pointer-events:none">${n} of 6 areas</span>`;
    el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const k = b.dataset.set; F.set = F.set.includes(k) ? F.set.filter(x => x !== k) : [...F.set, k]; this.filters(); this.dirty = true; });
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const k = b.dataset.st; F.st = F.st.includes(k) ? F.st.filter(x => x !== k) : [...F.st, k]; this.filters(); this.dirty = true; });
    el.querySelector('[data-ver]').onclick = () => { F.verified = !F.verified; this.filters(); this.dirty = true; };
    el.querySelector('[data-f=max]').onclick = (e) => { const pop = document.createElement('div'); pop.className = 'msug'; pop.style.cssText = 'top:40px;width:300px;padding:14px'; pop.innerHTML = `<label class="f">Most you would pay for a plot: <b data-o>${ghsK(F.max)}</b></label><input type="range" min="40000" max="320000" step="5000" value="${F.max}"><div class="ticks"><span>GH¢ 40k</span><span>GH¢ 320k</span></div>`;
      el.appendChild(pop); const r = pop.querySelector('input'); r.oninput = () => { F.max = +r.value; pop.querySelector('[data-o]').textContent = ghsK(F.max); this.dirty = true; }; r.onchange = () => { pop.remove(); this.filters(); }; setTimeout(() => document.addEventListener('mousedown', function h(ev) { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('mousedown', h); } }), 0); };
  }
  card() { const el = this.q('.mcard'); if (!el) return; const z = this.sel, d = this.d; if (!z || !d || !d.zones[z.id]) { el.classList.add('hide'); return; }
    const m = d.zones[z.id], P = PLACES[this.place], mode = this.o.mode; const pt = this.plot && plotsOf(m).find(q => q.no === this.plot);
    const road = m.road && m.road.m != null ? `${m.road.m < 1000 ? m.road.m + ' m' : (m.road.m / 1000).toFixed(1) + ' km'} to ${m.road.name || (/trunk|primary/.test(m.road.cls) ? 'the main highway' : 'the main road')}` : '';
    el.classList.remove('hide');
    if (!pt) { const plots = plotsOf(m); const free = plots.filter(p => plotState(z.id, p.no) === 'free').length;
      el.innerHTML = `<div class="hd"><div class="row"><div class="grow"><h3 style="font-size:18px">${esc(z.fam)}</h3><div class="muted small">${P.name}, ${P.region}</div></div><button class="ib" data-x aria-label="Close">${ic('x')}</button></div>
        <div class="row wrap" style="margin-top:10px;gap:6px">${z.verified ? `<span class="badge ok">${ic('shield', 'icon', 2)} Seller verified with the Lands Commission</span>` : '<span class="badge warn">Seller not yet verified</span>'}</div></div>
        <div class="bd"><div class="row" style="gap:20px;margin-bottom:12px"><div><div class="muted tiny">Price a plot</div><b style="font-size:20px;font-stretch:110%">${ghsK(z.price)}</b></div><div><div class="muted tiny">Available</div><b style="font-size:20px">${free} of ${m.n}</b></div></div>
        <div class="small muted" style="margin-bottom:10px">${esc(road)}. ${m.town < 1000 ? m.town + ' m' : (m.town / 1000).toFixed(1) + ' km'} from ${P.name} centre. ${z.set.map(s => SETS[s]).join(', ')}.</div>
        <div class="stack small">${Object.entries(PAPERS).map(([k, v]) => `<div class="row">${z.st.includes(k) ? `<span style="color:var(--green)">${ic('check', 'icon', 2.2)}</span>` : `<span style="color:#B7B2AA">${ic('x', 'icon', 2)}</span>`}<span class="${z.st.includes(k) ? '' : 'muted'}">${v}</span></div>`).join('')}</div>
        <div style="margin-top:14px;font-size:13px;font-weight:560">Pick a plot</div><div class="row wrap" style="gap:6px;margin-top:8px">${plots.map(p => { const s = plotState(z.id, p.no); return `<button class="btn xs ${s === 'mine' ? 'pri' : ''}" data-plot="${p.no}" ${s === 'sold' ? 'style="opacity:.45;text-decoration:line-through"' : s === 'reserved' ? 'style="border-color:#E2C17A"' : ''}>${p.no}</button>`; }).join('')}</div>
        <div class="tiny muted" style="margin-top:12px">Sample seller and plots drawn on the real map of ${P.name}.</div></div>`;
      el.querySelectorAll('[data-plot]').forEach(b => b.onclick = () => { this.plot = +b.dataset.plot; this.focusZone(z, this.plot); this.card(); this.dirty = true; });
    } else { const LL = pt.poly.map(p => toLL(d, p[0], p[1])); const ps = plotState(z.id, pt.no); const c = LL.reduce((a, b) => [a[0] + b[0] / 4, a[1] + b[1] / 4], [0, 0]);
      el.innerHTML = `<div class="hd"><div class="row"><button class="ib" data-back aria-label="Back">${ic('back')}</button><div class="grow"><h3 style="font-size:18px">Plot ${pt.no}, ${esc(z.fam)}</h3><div class="muted small">${Math.round(areaOf(pt.poly))} m², about ${(areaOf(pt.poly) / 4046.86).toFixed(2)} acre</div></div><button class="ib" data-x aria-label="Close">${ic('x')}</button></div>
        <div style="margin-top:8px">${ps === 'mine' ? '<span class="badge info">Yours. Price held in escrow until the Lands Commission approves</span>' : ps === 'sold' ? '<span class="badge">Sold</span>' : ps === 'reserved' ? '<span class="badge warn">Reserved by another buyer</span>' : `<span class="badge ok">Available, ${ghsK(z.price)}</span>`}</div></div>
        <div class="bd"><table class="tbl" style="font-size:13px"><thead><tr><th>Side</th><th>Length</th><th>Bearing</th></tr></thead><tbody>${pt.poly.map((p, i) => { const q = pt.poly[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return `<tr><td>P${i + 1} to P${(i + 1) % 4 + 1}</td><td>${L.toFixed(2)} m</td><td>${bearing(p, q)}</td></tr>`; }).join('')}</tbody></table>
        <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:560">Pillar coordinates (WGS 84)</summary><table class="tbl" style="font-size:12.5px;margin-top:6px"><tbody>${LL.map((q, i) => `<tr><td>P${i + 1}</td><td>${q[0].toFixed(6)}</td><td>${q[1].toFixed(6)}</td></tr>`).join('')}</tbody></table></details>
        <div class="row wrap" style="margin-top:14px;gap:8px">${mode === 'lc' ? `<button class="btn sm pri" data-act="registry">Compare with registry</button>` : ps === 'free' ? `<button class="btn sm pri" data-act="reserve">Reserve with escrow</button><button class="btn sm" data-act="search">Ask for a search</button>` : ps === 'mine' ? `<button class="btn sm pri" data-act="mydocs">My land papers</button>` : ''}
          <button class="btn sm" data-copy>Copy coordinates</button><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${c[0].toFixed(6)},${c[1].toFixed(6)}">Open in Google Maps</a></div>
        <div class="tiny muted" style="margin-top:12px">In the live service the pillars come from the licensed surveyor's site plan and the Lands Commission record. Here they are sample plots placed on the real map.</div></div>`;
      el.querySelector('[data-back]').onclick = () => { this.plot = null; this.focusZone(z); this.card(); this.dirty = true; };
      el.querySelector('[data-copy]').onclick = async () => { const t = LL.map((q, i) => `P${i + 1} ${q[0].toFixed(6)}, ${q[1].toFixed(6)}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('Coordinates copied'); } catch (e) { toast('Copy is blocked here. ' + LL[0][0].toFixed(6) + ', ' + LL[0][1].toFixed(6)); } };
      el.querySelectorAll('[data-act]').forEach(b => b.onclick = () => this.o.onAction(b.dataset.act, { zone: z, plot: pt.no, place: this.place })); }
    el.querySelector('[data-x]').onclick = () => { this.sel = null; this.plot = null; this.card(); this.dirty = true; };
  }
}
