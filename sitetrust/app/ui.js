// Shared helpers: DOM, state store, modals, icons, sample drawings, AI.
import { seedState, PROS, TRADES } from './data.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ghs = (v) => 'GH¢ ' + Math.round(v).toLocaleString('en-GB');
export const ghsK = (v) => 'GH¢ ' + (v >= 1e6 ? (v / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'm' : Math.round(v / 1000) + 'k');
export const pro = (id) => PROS.find(p => p.id === id);
export const now = () => { const d = new Date(); return d.toTimeString().slice(0, 5); };

// ---------- store ----------
const KEY = 'sitetrust-web-v1';
let S;
try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
if (!S || S.v !== 4) S = { v: 4, ...seedState() };
export const st = () => S;
const subs = new Set();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } subs.forEach(f => f()); }
export function onChange(f) { subs.add(f); return () => subs.delete(f); }
export function resetDemo() { const p = S.persona; S = { v: 4, ...seedState() }; S.persona = p; save(); }
// every action across roles goes into one audit stream, which the admin console reads
export function log(actor, role, what, kind = 'info') { S.audit.unshift({ t: now(), actor, role, what, kind }); if (S.audit.length > 200) S.audit.length = 200; }
export function notify(to, text, link) { S.notes.unshift({ to, text, link, t: now(), read: false }); }
export const unread = (to) => S.notes.filter(n => n.to === to && !n.read).length;

// ---------- icons (simple line icons) ----------
const P = {
  check: 'M5 12.5l4.2 4.2L19 7', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z', lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z', eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14', doc: 'M7 3h7l5 5v13H7zM14 3v5h5M9.5 13h7M9.5 17h7', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-7 7-7s7 3.1 7 7M16 3.5a4 4 0 0 1 0 7.5M18 14c2.4.8 4 3.2 4 6',
  money: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6 7v10M18 7v10', home: 'M3 11l9-7 9 7M5 9.5V20h14V9.5', bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z', inbox: 'M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z', chat: 'M4 5h16v11H9l-5 4z',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', ruler: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', download: 'M12 4v12M7 11l5 5 5-5M4 20h16', db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  cloud: 'M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4 4 0 0 1 17.5 18z', flag: 'M5 21V4M5 4h11l-2 4 2 4H5', clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2', play: 'M8 5l11 7-11 7z',
  scale: 'M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8', tool: 'M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9a4 4 0 0 0-2-2zM14 6l2-2', id: 'M3 5h18v14H3zM8 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM13 10h5M13 14h4',
  camera: 'M4 7h4l2-3h4l2 3h4v12H4zM12 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z', phone: 'M7 3h10v18H7zM11 18h2', building: 'M4 21V7l8-4 8 4v14M9 21v-5h6v5M8 10h2M14 10h2M8 13h2M14 13h2',
  arrowR: 'M5 12h14M13 6l6 6-6 6', back: 'M19 12H5M11 6l-6 6 6 6', filter: 'M3 5h18l-7 8v6l-4 2v-8z', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', send: 'M3 11l18-8-8 18-2-8z', more: 'M5 12h.01M12 12h.01M19 12h.01',
};
export const ic = (n, c = 'icon', sw = 1.7) => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || ''}"/></svg>`;
export const BRAND = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="8" fill="#13294B"/><path d="M8 22.5L16 9l8 13.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M11.5 22.5h9" stroke="#F2B705" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="9" r="2" fill="#F2B705"/></svg>`;
export const stars = (r) => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));
export const logo = (p, cls = 'logo') => `<div class="${cls}" style="background:${p.color}">${esc(p.mono)}</div>`;

// ---------- overlays ----------
let openStack = [];
export function closeTop() { const o = openStack.pop(); if (o) { o.el.remove(); o.onClose && o.onClose(); } }
export function closeAll() { while (openStack.length) closeTop(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && openStack.length) closeTop(); });
export function modal(html, { cls = '', onClose, bind } = {}) {
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  sc.addEventListener('mousedown', e => { if (e.target === sc) closeTop(); });
  document.body.appendChild(sc); openStack.push({ el: sc, onClose });
  $$('[data-close]', sc).forEach(b => b.onclick = closeTop);
  const m = $('.modal', sc); bind && bind(m); const f = m.querySelector('input,textarea,select'); if (f && !f.dataset.nofocus) setTimeout(() => f.focus(), 30);
  return m;
}
export function drawer(html, { onClose, bind } = {}) {
  const sc = document.createElement('div'); sc.innerHTML = `<div class="scrim" style="background:rgba(19,41,75,.18)"></div><aside class="drawer" role="dialog" aria-modal="true">${html}</aside>`;
  sc.firstChild.onclick = closeTop; document.body.appendChild(sc); openStack.push({ el: sc, onClose });
  $$('[data-close]', sc).forEach(b => b.onclick = closeTop); const d = $('.drawer', sc); bind && bind(d); return d;
}
export function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
export const mh = (title, sub = '') => `<div class="mh"><div class="grow"><h2>${title}</h2>${sub ? `<div class="muted small" style="margin-top:4px">${sub}</div>` : ''}</div><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>`;

// ---------- AI (uses the platform when available, otherwise a transparent local rule) ----------
let SAMPLE = null;
export async function initPlatform() { try { if (window.claude && window.claude.use) { SAMPLE = await window.claude.use('sample'); } } catch (e) { SAMPLE = null; } return !!SAMPLE; }
export const aiLive = () => !!SAMPLE;
export async function askJSON(prompt, fallback) {
  if (SAMPLE) { try { const r = await (SAMPLE.json ? SAMPLE.json(prompt, { modelTier: 'quick' }) : SAMPLE(prompt, { modelTier: 'quick' })); const o = typeof r === 'string' ? JSON.parse(r.slice(r.indexOf('{'), r.lastIndexOf('}') + 1)) : (r && r.json) || r; if (o) return { ...o, live: true }; } catch (e) { } }
  await new Promise(r => setTimeout(r, 650)); return { ...fallback(), live: false };
}
export function detectTrades(text) {
  const t = text.toLowerCase(); const found = [];
  Object.entries(TRADES).forEach(([k, v]) => { if (v.words.some(w => t.includes(w))) found.push(k); });
  return found.length ? found : ['builder'];
}

// ---------- sample drawings (SVG) used for portfolios ----------
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function drawing(kind, seed = 1, w = 600, h = 400) {
  const R = rng(seed * 97 + kind.length); const ink = '#1D3557', faint = '#9AA9BD', bg = '#F7F8F4';
  let s = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="${bg}"/>`;
  for (let x = 0; x < w; x += 20) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#E4E8E1" stroke-width="1"/>`;
  for (let y = 0; y < h; y += 20) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#E4E8E1" stroke-width="1"/>`;
  const X = 70, Y = 50, W = w - 140, H = h - 110;
  const rooms = []; const cut = .35 + R() * .3, cut2 = .4 + R() * .25;
  rooms.push([X, Y, W * cut, H * cut2, 'Bedroom 1'], [X + W * cut, Y, W * (1 - cut) * .55, H * cut2, 'Bath'], [X + W * cut + W * (1 - cut) * .55, Y, W * (1 - cut) * .45, H * cut2, 'Bedroom 2'], [X, Y + H * cut2, W * .62, H * (1 - cut2), 'Living and dining'], [X + W * .62, Y + H * cut2, W * .38, H * (1 - cut2), 'Kitchen']);
  if (kind === 'plan' || kind === 'wiring' || kind === 'plumb') {
    s += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#fff" stroke="${ink}" stroke-width="6"/>`;
    rooms.forEach(([x, y, rw, rh, n]) => { s += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="none" stroke="${ink}" stroke-width="2.5"/>`; if (kind === 'plan') s += `<text x="${x + rw / 2}" y="${y + rh / 2}" font-family="Archivo,sans-serif" font-size="12" fill="${ink}" text-anchor="middle">${n}</text><text x="${x + rw / 2}" y="${y + rh / 2 + 15}" font-family="Archivo,sans-serif" font-size="10" fill="${faint}" text-anchor="middle">${(rw / 28).toFixed(1)} × ${(rh / 28).toFixed(1)} m</text>`; });
    // doors and windows
    rooms.forEach(([x, y, rw, rh]) => { const dx = x + rw * .2; s += `<path d="M${dx} ${y + rh} a26 26 0 0 1 26 -26" fill="none" stroke="${faint}" stroke-width="1.2"/>`; });
    s += `<line x1="${X + W * .1}" y1="${Y}" x2="${X + W * .25}" y2="${Y}" stroke="#fff" stroke-width="4"/><line x1="${X + W * .1}" y1="${Y}" x2="${X + W * .25}" y2="${Y}" stroke="${ink}" stroke-width="1"/>`;
    // dimensions
    s += `<line x1="${X}" y1="${Y + H + 26}" x2="${X + W}" y2="${Y + H + 26}" stroke="${faint}"/><text x="${X + W / 2}" y="${Y + H + 42}" font-family="Archivo,sans-serif" font-size="11" fill="${faint}" text-anchor="middle">${(W / 28).toFixed(2)} m</text>`;
    if (kind === 'wiring') {
      const db = [X + 14, Y + H - 14]; s += `<rect x="${db[0] - 8}" y="${db[1] - 12}" width="22" height="16" fill="#C7372C"/><text x="${db[0] + 20}" y="${db[1]}" font-size="10" font-family="Archivo" fill="#C7372C">DB</text>`;
      rooms.forEach(([x, y, rw, rh], i) => { const cx = x + rw / 2, cy = y + rh / 2; s += `<circle cx="${cx}" cy="${cy}" r="7" fill="none" stroke="#C7372C" stroke-width="1.6"/><path d="M${cx - 5} ${cy - 5}l10 10M${cx + 5} ${cy - 5}l-10 10" stroke="#C7372C" stroke-width="1.2"/>`;
        s += `<path d="M${db[0]} ${db[1]} Q ${(db[0] + cx) / 2} ${cy - 40 + R() * 30} ${cx} ${cy}" fill="none" stroke="#C7372C" stroke-width="1.2" stroke-dasharray="4 3"/>`;
        for (let k = 0; k < 2; k++) { const px = x + 10 + R() * (rw - 20), py = y + rh - 6; s += `<rect x="${px - 5}" y="${py - 5}" width="10" height="6" fill="none" stroke="#C7372C" stroke-width="1.3"/>`; } });
      s += `<g font-family="Archivo" font-size="10" fill="${ink}"><text x="${X + W - 150}" y="${Y + H + 42}">Lighting circuits L1 to L5, 1.5 mm²</text></g>`;
    }
    if (kind === 'plumb') {
      const tank = [X + W - 30, Y - 22]; s += `<rect x="${tank[0] - 18}" y="${tank[1] - 14}" width="36" height="22" rx="4" fill="#DCEBF5" stroke="#1F6FA8"/><text x="${tank[0]}" y="${tank[1] + 2}" font-size="9" text-anchor="middle" fill="#1F6FA8" font-family="Archivo">Tank</text>`;
      [[1, .5], [4, .4], [2, .6]].forEach(([ri, f]) => { const [x, y, rw, rh] = rooms[ri]; const tx = x + rw * f, ty = y + rh * .6; s += `<path d="M${tank[0]} ${tank[1] + 8} V ${ty - 30} H ${tx} V ${ty}" fill="none" stroke="#1F6FA8" stroke-width="2"/><circle cx="${tx}" cy="${ty}" r="5" fill="#1F6FA8"/>`; s += `<path d="M${tx} ${ty} L ${tx + 30} ${Y + H + 10}" stroke="#7A5A2E" stroke-width="2" stroke-dasharray="6 4"/>`; });
      s += `<text x="${X}" y="${Y + H + 42}" font-family="Archivo" font-size="10" fill="#1F6FA8">Cold water supply, 20 mm PPR</text><text x="${X + 190}" y="${Y + H + 42}" font-family="Archivo" font-size="10" fill="#7A5A2E">Waste to septic, 110 mm</text>`;
    }
  } else if (kind === 'survey') {
    const pts = [[X + 40 + R() * 30, Y + 20], [X + W - 30 - R() * 40, Y + 10 + R() * 20], [X + W - 10, Y + H - 20 - R() * 30], [X + 20, Y + H - 10]];
    s += `<path d="M${pts.map(p => p.join(' ')).join(' L ')} Z" fill="rgba(199,55,44,.06)" stroke="#C7372C" stroke-width="2.5"/>`;
    pts.forEach((p, i) => { const q = pts[(i + 1) % 4]; s += `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff" stroke="#C7372C" stroke-width="2"/><text x="${p[0] + 10}" y="${p[1] - 8}" font-size="11" font-family="Archivo" fill="#C7372C">SGG ${1200 + Math.round(R() * 800)}/${i + 1}</text>`;
      s += `<text x="${(p[0] + q[0]) / 2}" y="${(p[1] + q[1]) / 2 - 6}" font-size="10.5" font-family="Archivo" fill="${ink}" text-anchor="middle">${(Math.hypot(q[0] - p[0], q[1] - p[1]) / 14).toFixed(2)} m</text>`; });
    s += `<text x="${X + W / 2}" y="${Y + H / 2}" font-family="Archivo" font-size="14" fill="${ink}" text-anchor="middle">0.16 acre</text><path d="M${w - 50} 40 l0 30 M${w - 50} 40 l-6 12 M${w - 50} 40 l6 12" stroke="${ink}" stroke-width="1.5" fill="none"/><text x="${w - 50}" y="86" font-size="11" font-family="Archivo" fill="${ink}" text-anchor="middle">N</text>`;
    s += `<path d="M0 ${h - 40} C ${w * .3} ${h - 60} ${w * .6} ${h - 20} ${w} ${h - 46}" stroke="#E0B95A" stroke-width="14" fill="none"/><text x="${w * .5}" y="${h - 30}" font-size="10" font-family="Archivo" fill="#7A5A1E" text-anchor="middle">Access road</text>`;
  } else if (kind === 'interior') {
    const cols = ['#7A3E4A', '#C89A6A', '#E9E2D4', '#2F4B3A', '#D9A441', '#3B3F45'];
    s = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="#EFE9E0"/>`;
    s += `<rect x="0" y="${h * .66}" width="${w}" height="${h * .34}" fill="#B88A5E"/>`;
    for (let i = 0; i < 14; i++) s += `<line x1="${i * 46}" y1="${h * .66}" x2="${i * 46 - 30}" y2="${h}" stroke="#A47A50" stroke-width="2"/>`;
    s += `<rect x="${w * .08}" y="${h * .2}" width="${w * .3}" height="${h * .46}" fill="${cols[3]}"/><rect x="${w * .1}" y="${h * .23}" width="${w * .12}" height="${h * .4}" fill="#26402F"/><rect x="${w * .24}" y="${h * .23}" width="${w * .12}" height="${h * .4}" fill="#26402F"/>`;
    s += `<rect x="${w * .45}" y="${h * .48}" width="${w * .42}" height="${h * .12}" rx="10" fill="${cols[0]}"/><rect x="${w * .45}" y="${h * .38}" width="${w * .42}" height="${h * .12}" rx="12" fill="#8E4E5A"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${w * .5 + i * 26}" y="${h * .41}" width="18" height="18" fill="${cols[(i + 4) % 6]}"/>`;
    s += `<rect x="${w * .55}" y="${h * .63}" width="${w * .22}" height="${h * .05}" fill="${cols[1]}"/><circle cx="${w * .72}" cy="${h * .18}" r="22" fill="#F4E1A6"/><line x1="${w * .72}" y1="0" x2="${w * .72}" y2="${h * .18 - 22}" stroke="#555"/>`;
    cols.forEach((c, i) => s += `<rect x="${w - 60}" y="${20 + i * 34}" width="40" height="28" fill="${c}" stroke="#fff" stroke-width="2"/>`);
  }
  return s + `<text x="12" y="${h - 10}" font-family="Archivo,sans-serif" font-size="10.5" fill="#8A95A3">Sample drawing for the prototype</text></svg>`;
}

// ---------- rendered sample documents (for viewing without upload) ----------
export function sampleDoc(kind, d = {}) {
  const wm = `<span class="wm">Sample for the prototype</span>`;
  if (kind === 'ghana-card') return `<div class="docpage" style="font-family:var(--f);background:linear-gradient(135deg,#F2F6F0,#E6EEF6);max-width:420px">${wm}<div style="font-weight:700;color:#13294B;margin-bottom:12px">National identity card (sample layout)</div><div class="row" style="align-items:flex-start"><div style="width:88px;height:108px;border-radius:6px;background:#C9D3DD;display:grid;place-items:center;color:#5A6B7E">${ic('users', 'icon', 1.4)}</div><div class="small" style="line-height:1.7"><div>Surname: <b>${esc(d.surname || 'Owusu')}</b></div><div>Given names: <b>${esc(d.given || 'Kwabena')}</b></div><div>Personal ID: <b>GHA-7XXXXXXXX-X</b></div><div>Date of birth: <b>xx/xx/1984</b></div></div></div></div>`;
  if (kind === 'licence') return `<div class="docpage">${wm}<h5>${esc(d.body || 'Energy Commission')}</h5><p style="text-align:center">This certifies that</p><p style="text-align:center;font-size:18px"><b>${esc(d.name || 'Kwabena Owusu')}</b></p><p style="text-align:center">is registered as a <b>${esc(d.grade || 'Certified Electrical Wiring Professional')}</b></p><p class="small" style="text-align:center">Certificate no. ${esc(d.no || 'EC/CEWP/XXXX')} &nbsp; Valid to Dec 2027</p><p class="small" style="color:#8A7F6C;text-align:center">Layout shown for illustration. The real certificate is checked with the issuing body.</p></div>`;
  if (kind === 'biz') return `<div class="docpage">${wm}<h5>Certificate of incorporation (sample layout)</h5><p>Company name: <b>${esc(d.name || 'Owusu Electricals Ltd')}</b></p><p>Registration number: <b>${esc(d.no || 'CS-552-2017')}</b></p><p>Date of incorporation: 14 March 2017</p><p class="small" style="color:#8A7F6C">Checked against the Office of the Registrar of Companies.</p></div>`;
  if (kind === 'indenture') return `<div class="docpage">${wm}<h5>INDENTURE (draft, sample)</h5><p>THIS INDENTURE is made the ___ day of ________ 2026 BETWEEN <span class="${d.hl === 'grantor' ? 'hl' : ''}">the ANSAH FAMILY of Kasoa, acting by its head and principal elders</span> (the Grantor) AND <b>AMA ASANTE</b> of London (the Grantee).</p><p>The Grantor, in consideration of the sum of <span class="${d.hl === 'price' ? 'hl' : ''}">GH¢ 120,000</span>, grants to the Grantee ALL THAT piece of land situate at Kasoa, containing an approximate area of <span class="${d.hl === 'area' ? 'hl' : ''}">0.16 acre</span>, and more particularly delineated on the site plan annexed hereto (Plot 14).</p><p>FOR a term of 99 years from the date hereof.</p><p>SIGNED by the Grantor ____________ &nbsp; SIGNED by the Grantee ____________</p><p>WITNESS ____________ <span class="small" style="color:#8A7F6C">(a lawyer is optional; a Lands Commission officer can witness through SiteTrust)</span></p></div>`;
  if (kind === 'siteplan') return `<div class="docpage" style="padding:16px">${wm}<h5>SITE PLAN, PLOT 14 (sample)</h5>${drawing('survey', 14, 560, 340)}<p class="small" style="margin:8px 0 0">Drawn by a licensed surveyor. Scale 1:500. Coordinates on the Ghana national grid.</p></div>`;
  if (kind === 'registry') return `<div class="docpage" style="font-family:var(--f)">${wm}<h5 style="font-family:var(--f)">Registry extract (sample)</h5><dl class="kv"><dt>Parcel</dt><dd>${esc(d.parcel)}</dd><dt>Recorded owner</dt><dd>${esc(d.owner)}</dd><dt>Encumbrances</dt><dd>${esc(d.enc)}</dd><dt>Searched</dt><dd>12 Nov 2026</dd></dl></div>`;
  if (kind === 'allocation') return `<div class="docpage">${wm}<h5>ALLOCATION NOTE (sample)</h5><p>The ${esc(d.family || 'Nii Ayi family')}, owners of the customary land described below, allocate to <b>${esc(d.to || 'the bearer')}</b> the land shown on the attached plan, being <span class="${d.hl ? 'hl' : ''}">plots 1 to 12</span> at ${esc(d.place || 'Somanya')}.</p><p>Signed by the head of family and two principal elders.</p><p>Head of family ____________ &nbsp; Elder ____________ &nbsp; Elder ____________</p></div>`;
  if (kind === 'authority') return `<div class="docpage">${wm}<h5>AUTHORITY TO SELL (sample)</h5><p>We, the principal elders of the ${esc(d.family || 'family')}, authorise our head of family to sell and execute indentures for the family land at ${esc(d.place || 'the stated location')}.</p><p>Dated this ___ day of ________ 2026.</p><p>Signatures of elders ____________ ____________ ____________</p></div>`;
  if (kind === 'landcert') return `<div class="docpage">${wm}<h5>LAND CERTIFICATE (sample layout)</h5><dl class="kv" style="font-family:var(--f)"><dt>Certificate no.</dt><dd>${esc(d.parcel || 'ER-AB-03-1120')}</dd><dt>Registered proprietor</dt><dd>${esc(d.owner || 'Comfort Asamoah')}</dd><dt>Term</dt><dd>99 years from 2012</dd></dl></div>`;
  return `<div class="docpage">${wm}<h5>${esc(kind)}</h5><p>Sample document. In the live service this is the file the applicant uploaded.</p></div>`;
}
export function docKind(n) { return /Indenture/i.test(n) ? 'indenture' : /Site plan/i.test(n) ? 'siteplan' : /Card|ID\b/i.test(n) ? 'ghana-card' : /Registry/i.test(n) ? 'registry' : /Allocation/i.test(n) ? 'allocation' : /Authority/i.test(n) ? 'authority' : /certificate/i.test(n) ? 'landcert' : n; }
export function viewDoc(title, kind, d) { modal(mh(title, 'Sample layout, viewable without uploading anything') + `<div class="mb">${sampleDoc(kind, d)}</div>`, { cls: 'wide' }); }

// ---------- tiny sparkline ----------
export function spark(vals, col = '#7FB3F0') { const max = Math.max(...vals), min = Math.min(...vals); const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 100},${26 - ((v - min) / ((max - min) || 1)) * 22}`).join(' '); return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`; }

export { PROS, TRADES };
