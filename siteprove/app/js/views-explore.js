/* SiteProve prototype: public Explore (map and location) and public Analytics (charts, 3D, chat, data requests). */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE, U = window.BC_UI, E = window.BC_EVIDENCE, G = window.BC_GEO;
  const { esc, fmtDate, chip, levelChip, record, project, pro, STATE, ACT } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};
  const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];
  const LV = [['full', 'Fully certified'], ['high', 'Well certified'], ['part', 'Partly certified'], ['low', 'Low certification']];
  const LVC = { full: '#2c7a4b', high: '#1c5a8c', part: '#d99a06', low: '#b3261e' };

  STATE.radius = STATE.radius || 3;
  STATE.locTab = STATE.locTab || 'photo';
  STATE.dataRequests = STATE.dataRequests || D.DATA_REQUESTS.slice();

  function recs() { return D.PROJECTS.map(record); }
  function near(list) { if (!STATE.you) return list; list.forEach(r => { r.km = S.distanceKm(STATE.you, r.p); }); return list.filter(r => r.km <= STATE.radius).sort((a, b) => a.km - b.km); }
  const km = d => d < 1 ? Math.round(d * 1000) + ' m' : d.toFixed(1) + ' km';

  // ---------- Charts (SVG strings; every mark carries a tooltip) ----------
  function arc(cx, cy, r0, r1, a0, a1) {
    const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
    return `M${x0} ${y0}A${r1} ${r1} 0 ${large} 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 ${large} 0 ${x3} ${y3}Z`;
  }
  function donut(segs, o) {
    o = o || {};
    const S0 = o.size || 220, cx = S0 / 2, cy = S0 / 2, r1 = S0 / 2 - (o.explode ? 14 : 4), r0 = o.pie ? 0 : r1 - (o.thick || 26);
    const total = segs.reduce((a, s) => a + s.value, 0) || 1;
    let a = -Math.PI / 2;
    const gap = o.pie ? 0 : 0.012;
    const paths = segs.filter(s => s.value > 0).map((s, i) => {
      const a0 = a, a1 = a + s.value / total * Math.PI * 2; a = a1;
      const mid = (a0 + a1) / 2, ex = o.explode && i === 0 ? 12 : o.explode ? 4 : 0;
      const dx = Math.cos(mid) * ex, dy = Math.sin(mid) * ex;
      const pct = Math.round(s.value / total * 100);
      const lab = o.pie && s.value / total > 0.07 ? `<text x="${cx + dx + Math.cos(mid) * r1 * 0.62}" y="${cy + dy + Math.sin(mid) * r1 * 0.62 + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" pointer-events="none">${pct}%</text>` : '';
      return `<path d="${arc(cx + dx, cy + dy, Math.max(0.01, r0), r1, a0 + gap, a1 - gap)}" fill="${s.color}" stroke="#fff" stroke-width="${o.pie ? 2 : 0}" data-tip="${esc(s.label + ': ' + s.value + ' (' + pct + '%)')}" ${s.act || ''}></path>${lab}`;
    }).join('');
    const center = o.center ? `<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-family="Archivo, sans-serif" font-size="${S0 * 0.17}" font-weight="800" fill="#15212c">${esc(o.center[0])}</text><text x="${cx}" y="${cy + S0 * 0.1}" text-anchor="middle" font-size="12" fill="#4c5864">${esc(o.center[1])}</text>` : '';
    return `<svg viewBox="0 0 ${S0} ${S0}" role="img" aria-label="${esc(o.label || 'Chart')}" style="max-width:${S0}px;margin:0 auto">${paths}${center}</svg>`;
  }
  function gauge(pct, label) {
    const S0 = 220, cx = 110, cy = 110, r1 = 100, r0 = 90;
    const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * Math.min(0.9999, pct / 100);
    const col = pct >= 80 ? LVC.high : pct >= 50 ? LVC.part : LVC.low;
    return `<svg viewBox="0 0 ${S0} ${S0}" role="img" aria-label="${pct}% average certification" style="max-width:220px;margin:0 auto">
      <circle cx="${cx}" cy="${cy}" r="95" fill="none" stroke="rgba(21,33,44,.08)" stroke-width="10"/>
      <path d="${arc(cx, cy, r0, r1, a0, a1)}" fill="${col}" data-tip="${esc('Average certification: ' + pct + '%')}"/>
      ${[50, 80].map(t => { const a = a0 + Math.PI * 2 * t / 100; return `<line x1="${cx + 84 * Math.cos(a)}" y1="${cy + 84 * Math.sin(a)}" x2="${cx + 106 * Math.cos(a)}" y2="${cy + 106 * Math.sin(a)}" stroke="#15212c" stroke-width="1.5" opacity=".5"/>`; }).join('')}
      <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-family="Archivo, sans-serif" font-size="44" font-weight="800" fill="#15212c">${pct}%</text>
      <text x="${cx}" y="${cy + 32}" text-anchor="middle" font-size="12" fill="#4c5864">${esc(label)}</text></svg>`;
  }
  function hbars(rows, o) {
    o = o || {};
    const W = 520, rowH = 30, H = rows.length * rowH + 20, lx = 150, bw = W - lx - 50;
    const max = o.max || Math.max(...rows.map(r => r.value), 1);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Bar chart')}">
      ${[0, 50, 100].filter(t => !o.max || t <= o.max).map(t => `<line x1="${lx + bw * t / max}" y1="0" x2="${lx + bw * t / max}" y2="${H - 16}" stroke="rgba(21,33,44,.08)"/><text x="${lx + bw * t / max}" y="${H - 2}" font-size="10.5" fill="#4c5864" text-anchor="middle">${t}${o.unit || ''}</text>`).join('')}
      ${rows.map((r, i) => { const y = i * rowH + 4, w = Math.max(2, bw * r.value / max); return `<text x="${lx - 8}" y="${y + 15}" font-size="12.5" fill="#15212c" text-anchor="end">${esc(r.label)}</text><rect x="${lx}" y="${y + 4}" width="${w}" height="16" rx="4" fill="${r.color}" data-tip="${esc(r.tip || r.label + ': ' + r.value + (o.unit || ''))}"/><text x="${lx + w + 6}" y="${y + 16}" font-size="12" fill="#15212c" font-weight="600">${r.value}${o.unit || ''}</text>`; }).join('')}</svg>`;
  }
  function funnel(rows) {
    const W = 520, rowH = 34, H = rows.length * rowH, max = Math.max(...rows.map(r => r.value), 1);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Projects by the stage they have reached">
      ${rows.map((r, i) => { const w = Math.max(8, (W - 170) * r.value / max), x = 120 + ((W - 170) - w) / 2; return `<text x="110" y="${i * rowH + 21}" font-size="12.5" text-anchor="end" fill="#15212c">${esc(r.label)}</text><rect x="${x}" y="${i * rowH + 5}" width="${w}" height="24" rx="5" fill="${SERIES[0]}" opacity="${1 - i * 0.09}" data-tip="${esc(r.label + ': ' + r.value + ' projects have reached this stage')}"/><text x="${W - 40}" y="${i * rowH + 21}" font-size="12.5" font-weight="700" fill="#15212c">${r.value}</text>`; }).join('')}</svg>`;
  }
  function area(points, o) {
    const W = 640, H = 220, L = 34, B = 26, T = 10, max = Math.max(...points.map(p => p.v), 1);
    const X = i => L + (W - L - 10) * i / Math.max(1, points.length - 1), Y = v => T + (H - T - B) * (1 - v / max);
    const line = points.map((p, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(p.v)).join('');
    const areaP = line + `L${X(points.length - 1)} ${H - B}L${X(0)} ${H - B}Z`;
    const ticks = [0, Math.round(max / 2), max];
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}">
      <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SERIES[0]}" stop-opacity=".28"/><stop offset="1" stop-color="${SERIES[0]}" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map(t => `<line x1="${L}" x2="${W - 10}" y1="${Y(t)}" y2="${Y(t)}" stroke="rgba(21,33,44,.08)"/><text x="${L - 6}" y="${Y(t) + 4}" font-size="10.5" text-anchor="end" fill="#4c5864">${t}</text>`).join('')}
      <path d="${areaP}" fill="url(#ag)"/><path d="${line}" fill="none" stroke="${SERIES[0]}" stroke-width="2"/>
      ${points.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="${i === points.length - 1 ? 5 : 3.5}" fill="${i === points.length - 1 ? SERIES[0] : '#fff'}" stroke="${SERIES[0]}" stroke-width="2" data-tip="${esc(p.label + ': ' + p.v + ' ' + o.unit)}"/>${i % 2 === 0 || i === points.length - 1 ? `<text x="${X(i)}" y="${H - 6}" font-size="10.5" text-anchor="middle" fill="#4c5864">${esc(p.short)}</text>` : ''}`).join('')}</svg>`;
  }
  V.charts = { donut, gauge, hbars, funnel, area, SERIES, LVC };
  // Tooltip for any chart mark with data-tip
  let tipEl;
  document.addEventListener('mousemove', ev => {
    const t = ev.target.closest && ev.target.closest('.chart [data-tip]');
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'ctip'; document.body.appendChild(tipEl); }
    if (!t) { tipEl.style.display = 'none'; return; }
    tipEl.textContent = t.getAttribute('data-tip'); tipEl.style.display = 'block';
    tipEl.style.left = Math.min(window.innerWidth - 270, ev.clientX + 14) + 'px'; tipEl.style.top = (ev.clientY + 14) + 'px';
  });

  // ---------- Explore ----------
  const TABS = [['photo', 'Photo or video'], ['coords', 'Coordinates'], ['land', 'Land document'], ['search', 'Search'], ['board', 'Scan a board'], ['areas', 'Area list']];
  function locPanel() {
    const t = STATE.locTab;
    if (t === 'photo') return `${U.uploader({ id: 'exloc', label: 'Share a photo or video from where you are', hint: 'Phones save the location inside photos and videos. Nothing is uploaded.', kind: 'media', change: 'exlocfile', multiple: false })}`;
    if (t === 'coords') return `<label class="field" for="ex-c">GPS coordinates<input id="ex-c" type="text" placeholder="5.6912, -0.1021  or  5°41'28&quot;N 0°6'7&quot;W"></label><button class="btn primary" data-act="excoords">Go there</button><p class="small muted">From a phone's map app, a drone report or a GPS device.</p>`;
    if (t === 'land') return `<p class="small">Site plans and land title documents in Ghana give corner coordinates on the Ghana National Grid, in feet.</p>
      <div class="form-grid"><label class="field" for="ex-e">Easting (ft)<input id="ex-e" type="number" placeholder="1226131" value="${esc(STATE.landE || '')}"></label><label class="field" for="ex-n">Northing (ft)<input id="ex-n" type="number" placeholder="370847" value="${esc(STATE.landN || '')}"></label></div>
      <button class="btn primary" data-act="exland">Find this land</button>
      <p class="small muted">Converted from the Accra datum to GPS. Accurate to a few metres; a licensed surveyor confirms boundaries.</p>`;
    if (t === 'search') return `<label class="field" for="ex-q">A place, street, project name, code or contractor<input id="ex-q" type="search" placeholder="For example Adenta Housing Down, SP-ACC-0151 or Solid Rock" value="${esc(STATE.exQ || '')}"></label><button class="btn primary" data-act="exsearch">Search</button><div id="ex-out" aria-live="polite">${STATE.exOut || ''}</div>`;
    if (t === 'board') return `<p class="small">Photograph the QR code on any SiteProve site board to open its record.</p><button class="btn primary" data-act="scanmodal">Scan a site board</button>`;
    return `<div class="chips">${D.AREAS.map((a, i) => `<button data-act="exarea" data-i="${i}">${esc(a.name)}</button>`).join('')}</div>`;
  }

  V.explore = function () {
    const all = recs();
    const list = near(all);
    const you = STATE.you;
    const lv = {}; list.forEach(r => { lv[r.sc.level.key] = (lv[r.sc.level.key] || 0) + 1; });
    const avg = list.length ? Math.round(list.reduce((a, r) => a + r.sc.pct, 0) / list.length) : 0;
    const html = `
      <div class="pagehead"><div><h1>Explore building projects</h1><p>Share where you are, or point to any place or piece of land, to see every registered building site around it and how well each one is certified.</p></div>
        <div class="row"><a class="btn" href="#analytics">Open analytics</a><button class="btn primary" data-act="scanmodal">Scan a site board</button></div></div>
      <div class="explore">
        <aside class="stack">
          <section class="panel stack">
            ${you ? `<div class="youbar"><i></i><span><b>You are at</b> <span data-youplace>${esc(STATE.youPlace || you.label)}</span><br><span class="small muted num">${you.lat.toFixed(5)}, ${you.lng.toFixed(5)}</span></span></div>` : '<div class="youbar"><i></i><span>Choose how to share your location.<br><span class="small muted">Live GPS works in the phone app.</span></span></div>'}
            <div class="loc-tabs" role="group" aria-label="How to set your location">${TABS.map(([k, n]) => `<button data-act="loctab" data-k="${k}" aria-pressed="${STATE.locTab === k}">${n}</button>`).join('')}</div>
            <div class="stack">${locPanel()}</div>
            <label class="field" for="ex-r">Show projects within <b class="num">${STATE.radius} km</b><input id="ex-r" type="range" min="0.5" max="12" step="0.5" value="${STATE.radius}" data-change="exradius" style="accent-color:var(--steel)"></label>
          </section>
          <section class="panel">
            <div class="panel-head"><h3>${you ? 'Around you' : 'All registered projects'}</h3><span class="small muted">${list.length} projects</span></div>
            ${list.length ? `<div class="row" style="gap:16px;align-items:center"><div class="chart" style="width:120px">${donut(LV.map(([k, n]) => ({ label: n, value: lv[k] || 0, color: LVC[k] })), { size: 120, thick: 14, center: [avg + '%', 'average'], label: 'Projects by level' })}</div>
              <div class="stack" style="gap:4px;font-size:13px">${LV.map(([k, n]) => `<span><span class="chip lv-${k}">${lv[k] || 0}</span> ${n}</span>`).join('')}</div></div>
              <a class="btn sm" href="#analytics" style="margin-top:12px">Full analytics for ${you ? 'this area' : 'all projects'}</a>` : '<p class="muted small">No projects in this range. Increase the distance.</p>'}
          </section>
        </aside>
        <div class="stack">
          ${G.streetMap(all, { id: 'explore', you, radiusKm: you ? STATE.radius : 0, height: 560, pick: true })}
          <section class="panel"><div class="panel-head"><h3>${you ? 'Closest first' : 'Projects'}</h3>${you && list[0] ? `<span class="small">Closest: <b>${esc(list[0].p.name)}</b>, ${km(list[0].km)} away, <b>${list[0].sc.pct}% certified</b></span>` : ''}</div>
            <ul class="results">${(you ? list : all).slice(0, 12).map(r => `<li data-act="openproject" data-id="${r.p.id}" tabindex="0"><img class="res-thumb" src="${U.photoFor(r.p)}" alt="" loading="lazy" decoding="async" width="1280" height="720">${U.ring(r.sc.pct, r.sc.level, 52, '')}<span><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · ${esc((r.stages.find(s => s.state === 'current') || {}).name || 'Complete')} · ${esc((pro(r.p.team.contractor) || {}).name || '')}</div></span><span class="small num">${r.km != null && you ? km(r.km) : ''}<div>${levelChip(r.sc.level)}</div></span></li>`).join('')}</ul></section>
        </div>
      </div>`;
    return { title: 'Explore', nav: 'explore', html };
  };
  ACT.loctab = el => { STATE.locTab = el.dataset.k; window.BC_APP.render(); };
  CH.exradius = el => { STATE.radius = +el.value; window.BC_APP.render(); };
  CH.exlocfile = async el => {
    const f = el.files[0]; if (!f) return;
    let ll = null;
    if (/^video\//.test(f.type) || /\.(mp4|mov|3gp)$/i.test(f.name)) ll = await G.videoLocation(f);
    else { const ex = E.readExif(await f.arrayBuffer()); if (ex && ex.lat != null) ll = { lat: ex.lat, lng: ex.lng }; }
    if (!ll) { U.toast('No location found inside that file. Turn on location for the camera, or use another way.'); return; }
    G.setYou(ll.lat, ll.lng, 'the location in your ' + (/^video/.test(f.type) ? 'video' : 'photo'));
  };
  ACT.excoords = () => { const c = G.parseCoords(document.getElementById('ex-c').value); if (!c) { U.toast('Write the coordinates as latitude, longitude, for example 5.6912, -0.1021.'); return; } G.setYou(c.lat, c.lng, 'the coordinates you entered'); };
  ACT.exland = () => {
    const e = +(document.getElementById('ex-e').value || 1226131), n = +(document.getElementById('ex-n').value || 370847); STATE.landE = e; STATE.landN = n;
    if (!(e > 500000 && e < 2000000 && n > -100000 && n < 3000000)) { U.toast('Enter the easting and northing in feet, as printed on the site plan.'); return; }
    const ll = G.gngToWgs(e, n);
    G.setYou(ll.lat, ll.lng, 'your land (E ' + e + ', N ' + n + ' ft)');
  };
  ACT.exarea = el => { const a = D.AREAS[+el.dataset.i]; G.setYou(a.lat, a.lng, a.name); };
  ACT.exsearch = async () => {
    const q = (document.getElementById('ex-q').value || '').trim();
    STATE.exQ = q;
    if (!q) return;
    const ql = q.toLowerCase();
    const projs = recs().filter(r => (r.p.id + ' ' + r.p.name + ' ' + r.p.area + ' ' + ((pro(r.p.team.contractor) || {}).name || '')).toLowerCase().includes(ql)).slice(0, 5);
    const out = document.getElementById('ex-out');
    out.innerHTML = '<p class="small muted">Searching…</p>';
    let places = await G.searchPlace(q);
    let note = '';
    if (places.unavailable || places.error) { note = '<p class="small muted">Live place search uses your TomTom connection, which this view cannot reach. Showing the built-in list.</p>'; places = { results: G.localSearch(q) }; }
    STATE.exPlaces = places.results || [];
    STATE.exOut = (projs.length ? '<h4 style="margin-top:8px">Projects</h4><ul class="items">' + projs.map(r => `<li data-act="openproject" data-id="${r.p.id}" tabindex="0"><span><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · ${r.p.id}</div></span>${levelChip(r.sc.level)}</li>`).join('') + '</ul>' : '') +
      (STATE.exPlaces.length ? '<h4 style="margin-top:8px">Places</h4><ul class="items">' + STATE.exPlaces.map((p, i) => `<li data-act="explace" data-i="${i}" tabindex="0"><span><b>${esc(p.name)}</b><div class="small muted num">${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}</div></span><span class="small">Go</span></li>`).join('') + '</ul>' : '') + note ||
      '<p class="small muted">Nothing found. Try the area name or the contractor.</p>';
    out.innerHTML = STATE.exOut;
  };
  ACT.explace = el => { const p = STATE.exPlaces[+el.dataset.i]; STATE.exOut = ''; G.setYou(p.lat, p.lng, p.name); };

  // ---------- Analytics ----------
  V.analytics = function () {
    let list = recs();
    let scoped = STATE.you && STATE.anScope !== 'all';
    let emptyNote = '';
    if (scoped) { list = near(list); if (!list.length) { emptyNote = `<div class="notice info"><div>No registered projects within ${STATE.radius} km of ${esc(STATE.youPlace || STATE.you.label)}. Showing every project instead. <a href="#explore">Widen the distance on Explore</a>.</div></div>`; list = recs(); scoped = false; } }
    const n = list.length;
    const live = list.filter(r => r.p.stageNow !== 'complete');
    const avg = n ? Math.round(list.reduce((a, r) => a + r.sc.pct, 0) / n) : 0;
    const lv = {}; list.forEach(r => { lv[r.sc.level.key] = (lv[r.sc.level.key] || 0) + 1; });
    const types = {}; list.forEach(r => { types[r.p.type] = (types[r.p.type] || 0) + 1; });
    const typeRows = Object.entries(types).sort((a, b) => b[1] - a[1]);
    const typeSegs = typeRows.slice(0, 5).map(([k, v], i) => ({ label: k, value: v, color: SERIES[i] }));
    const other = typeRows.slice(5).reduce((a, r) => a + r[1], 0);
    if (other) typeSegs.push({ label: 'Other', value: other, color: '#9aa3a8' });
    const areas = {}; list.forEach(r => { const a = r.p.area.split(',')[0]; (areas[a] = areas[a] || []).push(r.sc.pct); });
    const areaRows = Object.entries(areas).map(([a, v]) => ({ label: a, value: Math.round(v.reduce((x, y) => x + y, 0) / v.length), n: v.length })).sort((a, b) => b.value - a.value).slice(0, 10)
      .map(r => ({ ...r, color: r.value >= 100 ? LVC.full : r.value >= 80 ? LVC.high : r.value >= 50 ? LVC.part : LVC.low, tip: r.label + ': ' + r.value + '% average across ' + r.n + ' projects' }));
    const order = ['site', 'found', 'gf', 'slab1', 'roof', 'elec', 'done', 'complete'];
    const reached = k => list.filter(r => { const i = order.indexOf(r.p.stageNow === 'slab2' || r.p.stageNow === 'slab3' ? 'slab1' : r.p.stageNow); return i >= order.indexOf(k); }).length;
    const fun = [['Foundation', 'found'], ['Ground floor', 'gf'], ['Upper floors', 'slab1'], ['Roof', 'roof'], ['Services', 'elec'], ['Finishing', 'done'], ['Completed', 'complete']].map(([l, k]) => ({ label: l, value: reached(k) }));
    // registrations per month, from project start dates
    const months = []; for (let i = 0; i < 17; i++) { const d = new Date(2025, 6 + i, 1); months.push({ key: d.toISOString().slice(0, 7), short: d.toLocaleDateString('en-GB', { month: 'short' }) + (d.getMonth() === 0 ? " '" + String(d.getFullYear()).slice(2) : ''), label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) }); }
    const pts = months.map(m => ({ ...m, v: list.filter(r => r.p.start.slice(0, 7) === m.key).length }));
    const cons = {}; list.forEach(r => { const c = r.p.team.contractor; if (!c) return; (cons[c] = cons[c] || []).push(r.sc.pct); });
    const board = Object.entries(cons).map(([id, v]) => ({ x: pro(id), avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length), n: v.length })).sort((a, b) => b.avg - a.avg);
    const workers = live.reduce((a, r) => a + (r.p.workers || 0), 0);
    STATE.chartData = { list, areaRows };
    const html = `
      <div class="pagehead"><div><h1>Building analytics</h1><p>${scoped ? `Projects within ${STATE.radius} km of ${esc(STATE.youPlace || STATE.you.label)}.` : 'Every registered project in the sample district.'} Hover any chart for detail.</p></div>
        <div class="row">${STATE.you ? `<div class="tabs" role="group" aria-label="Scope"><button data-act="anscope" data-s="near" aria-pressed="${scoped}">Around me</button><button data-act="anscope" data-s="all" aria-pressed="${!scoped}">All projects</button></div>` : '<a class="btn" href="#explore">Share your location for local analytics</a>'}</div></div>
      ${emptyNote}
      <div class="kpis">
        <div class="kpi"><b>${n}</b><span>Registered projects</span></div>
        <div class="kpi"><b>${live.length}</b><span>Under construction</span></div>
        <div class="kpi"><b>${avg}%</b><span>Average certified</span></div>
        <div class="kpi"><b>${lv.full || 0}</b><span>Fully certified</span></div>
        <div class="kpi"><b style="color:var(--bad)">${lv.low || 0}</b><span>Under 50% certified</span></div>
        <div class="kpi"><b>${workers}</b><span>Workers on site today</span></div>
      </div>
      <div class="charts">
        <section class="panel chart"><h3>Average certification</h3><p class="ttl">Ticks mark 50% and 80%</p>${gauge(avg, 'across ' + n + ' projects')}</section>
        <section class="panel chart"><h3>Projects by level</h3><p class="ttl">Share of projects at each certification level</p>${donut(LV.map(([k, nm]) => ({ label: nm, value: lv[k] || 0, color: LVC[k] })), { size: 220, thick: 30, center: [String(n), 'projects'], label: 'Projects by level' })}
          <div class="lgd">${LV.map(([k, nm]) => `<span><i style="background:${LVC[k]}"></i>${nm} · ${lv[k] || 0}</span>`).join('')}</div></section>
        <section class="panel chart"><h3>What is being built</h3><p class="ttl">By building type; the largest slice pulled out</p>${donut(typeSegs, { size: 220, pie: true, explode: true, label: 'Projects by building type' })}
          <div class="lgd">${typeSegs.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)} · ${s.value}</span>`).join('')}</div></section>
        <section class="panel chart w6"><h3>Average certification by area</h3><p class="ttl">Bars coloured by level band</p>${hbars(areaRows, { max: 100, unit: '%', label: 'Average certification by area' })}</section>
        <section class="panel chart w6"><h3>How far projects have got</h3><p class="ttl">Number of projects that have reached each stage</p>${funnel(fun)}</section>
        <section class="panel chart w8"><h3>New projects registered each month</h3><p class="ttl">By construction start date</p>${area(pts, { label: 'New projects per month', unit: 'projects' })}</section>
        <section class="panel w4"><h3>Contractors by average score</h3><ol class="items" style="padding:0">${board.map((b, i) => `<li><span><b>${i + 1}. ${esc(b.x.name)}</b><div class="small muted">${b.n} project${b.n === 1 ? '' : 's'}</div></span><span class="num"><b>${b.avg}%</b></span></li>`).join('')}</ol><a class="small" href="#pros">All professionals and vendors</a></section>
        <section class="panel w8 v3dchart"><div class="panel-head"><h3>Areas in 3D</h3><span class="small muted">Height = number of projects at each level. Drag to turn.</span></div><div data-3dchart="1"><canvas aria-label="3D bar chart of projects by area and level"></canvas></div><div class="lgd">${LV.map(([k, nm]) => `<span><i style="background:${LVC[k]}"></i>${nm}</span>`).join('')}</div></section>
        <section class="panel w4 chat"><h3>Ask about projects ${scoped ? 'near you' : 'here'}</h3>
          <div class="chat-log" id="chat-log">${(STATE.chat || []).map(m => `<div class="msg ${m.me ? 'me' : 'bot'}">${esc(m.t)}</div>`).join('') || '<div class="msg bot">Ask me anything about the projects in view: which are weakest, who is building them, what stage they are at.</div>'}</div>
          <div class="chips">${['Which projects are under 50%?', 'Who are the best contractors here?', 'What is being built most?'].map(q => `<button data-act="askchip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
          <div class="row"><input id="chat-q" type="text" placeholder="Type a question" aria-label="Your question" style="flex:1"><button class="btn primary" data-act="ask">Ask</button></div>
          <p class="small muted">Answers use only the public record. Private documents need a <a href="#" data-act="datareq">data request</a>.</p></section>
      </div>
      <section class="panel row spread"><div><h3>Need the private record?</h3><p class="small muted">Banks, insurers, buyers and tenants can request full inspection reports, invoices, lab results or drawings. The owner must agree, and a fee applies.</p></div><button class="btn primary" data-act="datareq">Request detailed records</button></section>`;
    return { title: 'Analytics', nav: 'analytics', html };
  };
  ACT.anscope = el => { STATE.anScope = el.dataset.s; window.BC_APP.render(); };

  // 3D bar chart: areas along one axis, levels along the other.
  V.mount3dChart = function (root) {
    const box = root.querySelector('[data-3dchart]');
    if (!box) return () => {};
    if (!window.THREE) { box.innerHTML = '<p class="muted small" style="padding:30px;text-align:center">The 3D chart could not load here. The bar chart above shows the same areas.</p>'; return () => {}; }
    const T = window.THREE, canvas = box.querySelector('canvas');
    const list = STATE.chartData.list;
    const areas = {}; list.forEach(r => { const a = r.p.area.split(',')[0]; areas[a] = areas[a] || { full: 0, high: 0, part: 0, low: 0, n: 0 }; areas[a][r.sc.level.key]++; areas[a].n++; });
    const names = Object.keys(areas).sort((a, b) => areas[b].n - areas[a].n).slice(0, 8);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 200);
    scene.add(new T.HemisphereLight(0xffffff, 0xcfc8bd, 0.9));
    const sun = new T.DirectionalLight(0xffffff, 0.6); sun.position.set(10, 20, 12); scene.add(sun);
    const keys = ['full', 'high', 'part', 'low'], cols = { full: 0x2c7a4b, high: 0x1c5a8c, part: 0xd99a06, low: 0xb3261e };
    const floor = new T.Mesh(new T.PlaneGeometry(names.length * 2 + 2, 10), new T.MeshStandardMaterial({ color: 0xf1efe9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(names.length - 1, 0, 3); scene.add(floor);
    const bars = [];
    names.forEach((a, i) => keys.forEach((k, j) => {
      const h = areas[a][k] * 1.1; if (!h) return;
      const geo = new T.BoxGeometry(1.2, h, 1.2); geo.translate(0, h / 2, 0);
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: cols[k], roughness: 0.6 }));
      m.position.set(i * 2, 0, j * 2); m.userData = { tip: a + ' · ' + LV[j][1] + ': ' + areas[a][k] + ' project' + (areas[a][k] === 1 ? '' : 's') };
      scene.add(m); bars.push(m);
    }));
    // area labels as sprites
    names.forEach((a, i) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
      x.font = '600 26px IBM Plex Sans, Arial'; x.fillStyle = '#15212c'; x.textAlign = 'center'; x.fillText(a.length > 16 ? a.slice(0, 15) + '…' : a, 128, 40);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true })); sp.scale.set(3.2, 0.8, 1); sp.position.set(i * 2, 0.2, -1.4); scene.add(sp);
    });
    const target = new T.Vector3(names.length - 1, 1.5, 3);
    let az = -0.6, el = 0.55, dist = Math.max(16, names.length * 2.2), drag = null;
    const place = () => { cam.position.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az)); cam.lookAt(target); };
    const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ray = new T.Raycaster(), ptr = new T.Vector2();
    const tip = document.querySelector('.ctip') || (() => { const t = document.createElement('div'); t.className = 'ctip'; document.body.appendChild(t); return t; })();
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, az, el }; });
    window.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointermove', e => {
      if (drag) { az = drag.az - (e.clientX - drag.x) * 0.008; el = Math.max(0.15, Math.min(1.3, drag.el + (e.clientY - drag.y) * 0.006)); return; }
      const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(bars)[0];
      bars.forEach(b => b.material.emissive.setHex(h && h.object === b ? 0x333333 : 0));
      if (h) { tip.textContent = h.object.userData.tip; tip.style.display = 'block'; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; } else tip.style.display = 'none';
    });
    canvas.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true, raf = 0, t0 = performance.now();
    const loop = now => { if (!alive) return; if (!drag && !reduce) az += 0.0015; const g = reduce ? 1 : Math.min(1, (now - t0) / 900); bars.forEach(b => { b.scale.y = Math.max(0.001, 1 - Math.pow(1 - g, 3)); }); place(); renderer.render(scene, cam); raf = requestAnimationFrame(loop); };
    size(); window.addEventListener('resize', size); raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', size); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); renderer.dispose(); };
  };

  // ---------- Chat about projects ----------
  STATE.chat = STATE.chat || [];
  let samplePromise = null;
  function getSample() { if (!samplePromise) samplePromise = (window.claude && window.claude.use) ? window.claude.use('sample').catch(() => null) : Promise.resolve(null); return samplePromise; }
  function localAnswer(q) {
    const list = (STATE.chartData && STATE.chartData.list) || recs();
    const ql = q.toLowerCase();
    if (/under|low|weak|50/.test(ql)) { const l = list.filter(r => r.sc.pct < 50); return l.length ? l.length + ' projects are under 50%:\n' + l.slice(0, 6).map(r => '• ' + r.p.name + ', ' + r.p.area + ': ' + r.sc.pct + '%').join('\n') : 'None of the projects in view are under 50%.'; }
    if (/contractor|best|builder/.test(ql)) { const c = {}; list.forEach(r => { const id = r.p.team.contractor; (c[id] = c[id] || []).push(r.sc.pct); }); return Object.entries(c).map(([id, v]) => [pro(id).name, Math.round(v.reduce((a, b) => a + b, 0) / v.length), v.length]).sort((a, b) => b[1] - a[1]).map(x => '• ' + x[0] + ': ' + x[1] + '% average over ' + x[2] + ' projects').join('\n'); }
    if (/built|type|most/.test(ql)) { const t = {}; list.forEach(r => { t[r.p.type] = (t[r.p.type] || 0) + 1; }); return Object.entries(t).sort((a, b) => b[1] - a[1]).map(x => '• ' + x[0] + ': ' + x[1]).join('\n'); }
    return 'I can answer from the public record: levels, stages, contractors and areas. Try one of the suggested questions.';
  }
  async function ask(q) {
    if (!q) return;
    STATE.chat.push({ me: true, t: q });
    const list = (STATE.chartData && STATE.chartData.list) || recs();
    const log = document.getElementById('chat-log');
    const draw = () => { if (log) { log.innerHTML = STATE.chat.map(m => `<div class="msg ${m.me ? 'me' : 'bot'}">${esc(m.t)}</div>`).join(''); log.scrollTop = log.scrollHeight; } };
    const bot = { me: false, t: 'Thinking…' }; STATE.chat.push(bot); draw();
    const sample = await getSample();
    if (!sample) { bot.t = localAnswer(q) + '\n\n(Quick answer from the data. The full assistant comes with the live version.)'; draw(); return; }
    const data = list.map(r => ({ code: r.p.id, name: r.p.name, type: r.p.type, area: r.p.area, stage: r.p.stageNow, certified: r.sc.pct, level: r.sc.level.name, contractor: (pro(r.p.team.contractor) || {}).name, engineerAssigned: !!r.p.team.engineer, distanceKm: r.km != null ? +r.km.toFixed(1) : undefined, started: r.p.start }));
    const prompt = 'You answer questions from members of the public on SiteProve, a building safety record in Ghana. Use ONLY this public data (sample projects): ' + JSON.stringify(data) + '\nRules: be short and plain (under 120 words), use bullet points for lists, cite project names and percentages, never invent facts, never say a building is safe or unsafe; say what is and is not verified. If they need private documents (invoices, drawings, full reports), tell them to use a data request, which needs the owner\'s consent and a fee.\nQuestion: ' + q;
    try { const res = await sample(prompt, { modelTier: 'quick', onText: ({ text }) => { bot.t = text; draw(); } }); bot.t = (res && res.text) || bot.t; }
    catch (e) { bot.t = localAnswer(q) + (e && e.code === 'rate_limited' ? '\n\n(The assistant is busy; this is a quick answer from the data.)' : ''); }
    draw();
  }
  ACT.askchip = el => ask(el.dataset.q);
  ACT.ask = () => { const i = document.getElementById('chat-q'); const q = i.value.trim(); i.value = ''; ask(q); };

  // ---------- Paid request for private records ----------
  ACT.datareq = (el, ev) => {
    if (ev) ev.preventDefault();
    const opts = D.PROJECTS.slice(0, 12).map(p => `<option value="${p.id}">${esc(p.name)}, ${esc(p.area)} (${p.id})</option>`).join('');
    U.modal(`<h3>Request detailed records</h3>
      <label class="field" for="dr-p">Project<select id="dr-p">${opts}</select></label>
      <fieldset class="stack" style="border:0;padding:0;margin:0"><legend class="small" style="margin-bottom:6px">What do you need?</legend>
        ${[['Full inspection reports with photos', 150], ['Material invoices and delivery photos', 100], ['Lab test results', 80], ['Approved drawings and revisions', 120]].map(([t, f], i) => `<label class="row small" for="dr${i}"><input id="dr${i}" type="checkbox" class="drck" data-fee="${f}" ${i === 0 ? 'checked' : ''}> ${t} <span class="muted">GH¢${f}</span></label>`).join('')}</fieldset>
      <div class="form-grid"><label class="field" for="dr-w">You are<select id="dr-w"><option>Buyer</option><option>Tenant</option><option>Bank or lender</option><option>Insurer</option><option>Lawyer</option><option>Neighbour</option></select></label><label class="field" for="dr-n">Your name or organisation<input id="dr-n" type="text"></label></div>
      <p class="small muted">The owner is asked to agree before anything is shared. You pay only if they agree. Fees and payment are simulated in this prototype.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="datareqgo">Send request</button></div>`);
  };
  ACT.datareqgo = () => {
    const fee = Array.from(document.querySelectorAll('.drck')).filter(c => c.checked).reduce((a, c) => a + +c.dataset.fee, 0);
    if (!fee) { U.toast('Choose at least one kind of record.'); return; }
    STATE.dataRequests.unshift({ id: 'r' + Date.now(), who: (document.getElementById('dr-n').value || 'Member of the public') + ' (' + document.getElementById('dr-w').value + ')', project: document.getElementById('dr-p').value, what: Array.from(document.querySelectorAll('.drck')).filter(c => c.checked).map(c => c.parentElement.textContent.replace(/GH¢\d+/, '').trim()).join('; '), why: document.getElementById('dr-w').value, fee, status: 'Waiting for owner consent', date: U.TODAY });
    U.closeModal(); U.toast('Request sent. The owner is asked to agree; you will be told the result. Fee GH¢' + fee + ' if approved.');
  };
})();
