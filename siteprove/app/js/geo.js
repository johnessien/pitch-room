/* SiteProve prototype: geography.
   - Street basemap of eastern Accra (OpenStreetMap tiles, zoom 14) with pins placed by Web Mercator maths.
   - Ghana National Grid (land documents, Gold Coast feet, Accra datum) to GPS coordinates.
   - Reading GPS coordinates from coordinates text, photos and phone videos.
   - Live place search through the viewer's TomTom Maps connector, when the page is allowed to use it. */
(function () {
  'use strict';
  const U = window.BC_UI, STATE = U.STATE, ACT = U.ACT;
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};

  // ---------- Basemap tiles ----------
  const MAP = { src: 'img/map-accra-east.jpg', z: 14, x0: 8183, y0: 7929, size: 2048 };
  function toPx(lat, lng) {
    const n = 256 * Math.pow(2, MAP.z);
    const gx = (lng + 180) / 360 * n;
    const s = Math.sin(lat * Math.PI / 180);
    const gy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
    return { x: gx - MAP.x0 * 256, y: gy - MAP.y0 * 256 };
  }
  function toLatLng(x, y) {
    const n = 256 * Math.pow(2, MAP.z);
    const gx = x + MAP.x0 * 256, gy = y + MAP.y0 * 256;
    return { lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * gy / n))) * 180 / Math.PI, lng: gx / n * 360 - 180 };
  }
  const metresPerPx = lat => 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, MAP.z);
  const inMap = (lat, lng) => { const p = toPx(lat, lng); return p.x >= 0 && p.y >= 0 && p.x <= MAP.size && p.y <= MAP.size; };

  // Map view state per map id: centre in map pixels and a zoom factor.
  STATE.maps = STATE.maps || {};
  function view(id, def) { return STATE.maps[id] || (STATE.maps[id] = Object.assign({ cx: 1000, cy: 1050, k: 0.62 }, def || {})); }

  // recs: [{ p, sc }]; opts: { id, you, radiusKm, height, highlight, pick, focus }
  function streetMap(recs, opts) {
    opts = opts || {};
    const id = opts.id || 'map';
    const v = view(id, opts.focus ? (() => { const f = toPx(opts.focus.lat, opts.focus.lng); return { cx: f.x, cy: f.y, k: opts.zoom || 1 }; })() : null);
    const H = opts.height || 520;
    const pins = recs.filter(r => inMap(r.p.lat, r.p.lng)).map(r => {
      const pt = toPx(r.p.lat, r.p.lng);
      const c = U.LEVEL_COLOR[r.sc.level.key];
      const hi = opts.highlight === r.p.id;
      return `<button class="pin2${hi ? ' hi' : ''}" style="left:${pt.x}px;top:${pt.y}px;--c:${c}" data-act="openproject" data-id="${r.p.id}" data-tip="${U.esc(r.p.name + ' · ' + r.p.area + ' · ' + r.sc.pct + '% certified')}" aria-label="${U.esc(r.p.name + ', ' + r.p.area + ', ' + r.sc.pct + '% certified')}"><span>${r.sc.pct}</span></button>`;
    }).join('');
    const marks = (opts.markers || []).filter(m => inMap(m.lat, m.lng)).map(m => {
      const pt = toPx(m.lat, m.lng);
      return `<button class="pin3" style="left:${pt.x}px;top:${pt.y}px;--c:${m.color}" data-act="${m.act}" data-id="${m.id}" data-tip="${U.esc(m.tip)}" aria-label="${U.esc(m.tip)}"><span>${U.esc(String(m.label))}</span></button>`;
    }).join('');
    let you = '';
    if (opts.you && inMap(opts.you.lat, opts.you.lng)) {
      const y = toPx(opts.you.lat, opts.you.lng);
      const rpx = opts.radiusKm ? opts.radiusKm * 1000 / metresPerPx(opts.you.lat) : 0;
      you = (rpx ? `<span class="radius" style="left:${y.x}px;top:${y.y}px;width:${rpx * 2}px;height:${rpx * 2}px"></span>` : '') + `<span class="you" style="left:${y.x}px;top:${y.y}px"><i></i><b>You</b></span>`;
    }
    return `<div class="smap" data-map="${id}" style="height:${H}px" ${opts.pick ? 'data-pick="1"' : ''}>
      <div class="smap-world" style="width:${MAP.size}px;height:${MAP.size}px;transform:translate(${-v.cx * v.k}px, ${-v.cy * v.k}px) scale(${v.k})">
        <img src="${MAP.src}" alt="" draggable="false" width="${MAP.size}" height="${MAP.size}">${you}${pins}${marks}
      </div>
      <div class="smap-ctl"><button data-act="mapzoom" data-id="${id}" data-d="1.4" aria-label="Zoom in">+</button><button data-act="mapzoom" data-id="${id}" data-d="0.714" aria-label="Zoom out">−</button>${opts.you ? `<button data-act="mapcenter" data-id="${id}" aria-label="Centre on you">◎</button>` : ''}</div>
      <div class="smap-tip" role="status"></div>
      <span class="smap-credit">Map data © OpenStreetMap contributors</span>
      ${opts.pick ? '<span class="smap-hint">Drag to move · double-click to set your location</span>' : '<span class="smap-hint">Drag to move</span>'}
    </div>`;
  }

  // Map interaction: drag to pan (with the centre kept in map pixels), wheel only with Ctrl, double-click to pick.
  function mountMaps(root) {
    const offs = [];
    root.querySelectorAll('.smap').forEach(el => {
      const id = el.dataset.map, v = view(id), world = el.querySelector('.smap-world'), tip = el.querySelector('.smap-tip');
      const W = () => el.clientWidth, Hh = () => el.clientHeight;
      function apply() {
        v.k = Math.max(0.35, Math.min(2.4, v.k));
        const halfW = W() / 2 / v.k, halfH = Hh() / 2 / v.k;
        v.cx = Math.max(Math.min(halfW, MAP.size / 2), Math.min(MAP.size - Math.min(halfW, MAP.size / 2), v.cx));
        v.cy = Math.max(Math.min(halfH, MAP.size / 2), Math.min(MAP.size - Math.min(halfH, MAP.size / 2), v.cy));
        world.style.transform = `translate(${W() / 2 - v.cx * v.k}px, ${Hh() / 2 - v.cy * v.k}px) scale(${v.k})`;
        el.style.setProperty('--pin-scale', (1 / v.k).toFixed(3));
      }
      el._apply = apply;
      apply();
      let drag = null;
      const down = e => { if (e.target.closest('.pin2, .pin3, .smap-ctl')) return; drag = { x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy, moved: 0 }; el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add('dragging'); };
      const move = e => {
        if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy)); v.cx = drag.cx - dx / v.k; v.cy = drag.cy - dy / v.k; apply(); return; }
        const pin = e.target.closest('.pin2, .pin3');
        if (pin) { const r = el.getBoundingClientRect(); tip.textContent = pin.dataset.tip; tip.style.display = 'block'; tip.style.left = (e.clientX - r.left + 12) + 'px'; tip.style.top = (e.clientY - r.top + 12) + 'px'; }
        else tip.style.display = 'none';
      };
      const up = () => { drag = null; el.classList.remove('dragging'); };
      const wheel = e => { if (!e.ctrlKey) return; e.preventDefault(); v.k *= e.deltaY < 0 ? 1.15 : 0.87; apply(); };
      const dbl = e => {
        if (!el.dataset.pick || e.target.closest('.pin2, .pin3, .smap-ctl')) return;
        const r = el.getBoundingClientRect();
        const x = v.cx + (e.clientX - r.left - W() / 2) / v.k, y = v.cy + (e.clientY - r.top - Hh() / 2) / v.k;
        const ll = toLatLng(x, y);
        setYou(ll.lat, ll.lng, 'the point you chose on the map');
      };
      el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('dblclick', dbl);
      el.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
      const rs = () => apply(); window.addEventListener('resize', rs);
      offs.push(() => window.removeEventListener('resize', rs));
    });
    return () => offs.forEach(f => f());
  }
  ACT.mapzoom = el => { const m = document.querySelector('.smap[data-map="' + el.dataset.id + '"]'); const v = view(el.dataset.id); v.k *= +el.dataset.d; if (m && m._apply) m._apply(); };
  ACT.mapcenter = el => { if (!STATE.you) return; const v = view(el.dataset.id), p = toPx(STATE.you.lat, STATE.you.lng); v.cx = p.x; v.cy = p.y; v.k = Math.max(v.k, 1); const m = document.querySelector('.smap[data-map="' + el.dataset.id + '"]'); if (m && m._apply) m._apply(); };

  function setYou(lat, lng, label, opts) {
    STATE.you = { lat, lng, label };
    if (!inMap(lat, lng)) U.toast('That point is outside the area mapped in this prototype (eastern Accra and Tema). Distances still work.');
    const p = toPx(lat, lng);
    Object.keys(STATE.maps).forEach(k => { const v = STATE.maps[k]; if (inMap(lat, lng)) { v.cx = p.x; v.cy = p.y; v.k = Math.max(v.k, 0.9); } });
    STATE.youPlace = null;
    reverse(lat, lng);
    if (!(opts && opts.silent)) window.BC_APP.render();
  }

  // ---------- Ghana National Grid (Accra datum, Gold Coast feet) to WGS 84 ----------
  // Transverse Mercator: origin 4°40'N 1°W, k0 0.99975, false easting 900000 ft; War Office ellipsoid a 6378300 m, 1/f 296.
  // Datum shift: EPSG position vector, dX -171.16, dY 17.29, dZ 325.21 m, rZ 0.814", scale -0.38 ppm.
  const FT = 0.304799710181509;
  function gngToWgs(E, N) {
    const a = 6378300, f = 1 / 296, e2 = 2 * f - f * f, ep2 = e2 / (1 - e2), k0 = 0.99975;
    const lat0 = (4 + 40 / 60) * Math.PI / 180, lon0 = -1 * Math.PI / 180;
    const x = (E - 900000) * FT, y = N * FT;
    const M = lat => a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * lat - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * lat) + (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * lat) - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * lat));
    const M1 = M(lat0) + y / k0;
    const mu = M1 / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256));
    const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    const phi1 = mu + (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) + (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu) + (1097 * Math.pow(e1, 4) / 512) * Math.sin(8 * mu);
    const C1 = ep2 * Math.cos(phi1) ** 2, T1 = Math.tan(phi1) ** 2, N1 = a / Math.sqrt(1 - e2 * Math.sin(phi1) ** 2), R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(phi1) ** 2, 1.5), D = x / (N1 * k0);
    const lat = phi1 - (N1 * Math.tan(phi1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4) / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6) / 720);
    const lon = lon0 + (D - (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5) / 120) / Math.cos(phi1);
    // Accra geodetic -> geocentric -> WGS 84 geocentric -> WGS 84 geodetic
    const n0 = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
    const X = n0 * Math.cos(lat) * Math.cos(lon), Y = n0 * Math.cos(lat) * Math.sin(lon), Z = n0 * (1 - e2) * Math.sin(lat);
    const rz = 0.814 / 3600 * Math.PI / 180, ds = -0.38e-6;
    const X2 = -171.16 + (1 + ds) * (X - rz * Y), Y2 = 17.29 + (1 + ds) * (rz * X + Y), Z2 = 325.21 + (1 + ds) * Z;
    const A = 6378137, F = 1 / 298.257223563, E2 = 2 * F - F * F;
    const p = Math.hypot(X2, Y2);
    let la = Math.atan2(Z2, p * (1 - E2));
    for (let i = 0; i < 6; i++) { const Nn = A / Math.sqrt(1 - E2 * Math.sin(la) ** 2); la = Math.atan2(Z2 + E2 * Nn * Math.sin(la), p); }
    return { lat: la * 180 / Math.PI, lng: Math.atan2(Y2, X2) * 180 / Math.PI };
  }

  // ---------- Coordinates typed in many shapes ----------
  function parseCoords(txt) {
    if (!txt) return null;
    const t = txt.trim().toUpperCase().replace(/[°º]/g, ' ').replace(/[′']/g, ' ').replace(/[″"]/g, ' ');
    // degrees minutes seconds with hemispheres: 5 39 2 N 0 7 52 W
    const dms = t.match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*(\d+(?:\.\d+)?)?\s*([NS])[ ,;]+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*(\d+(?:\.\d+)?)?\s*([EW])/);
    if (dms) {
      const lat = (+dms[1] + +dms[2] / 60 + +(dms[3] || 0) / 3600) * (dms[4] === 'S' ? -1 : 1);
      const lng = (+dms[5] + +dms[6] / 60 + +(dms[7] || 0) / 3600) * (dms[8] === 'W' ? -1 : 1);
      return { lat, lng };
    }
    const nums = t.match(/-?\d+(?:\.\d+)?/g);
    if (!nums || nums.length < 2) return null;
    let lat = +nums[0], lng = +nums[1];
    if (/W/.test(t) && lng > 0) lng = -lng;
    if (/S/.test(t) && lat > 0) lat = -lat;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat, lng };
  }

  // ---------- GPS from phone videos (MP4/MOV "©xyz" location tag) ----------
  async function videoLocation(file) {
    const size = Math.min(file.size, 8 * 1024 * 1024);
    const chunks = [file.slice(0, size), file.slice(Math.max(0, file.size - size))];
    for (const c of chunks) {
      const txt = new TextDecoder('latin1').decode(new Uint8Array(await c.arrayBuffer()));
      const m = txt.match(/([+-]\d{1,2}\.\d{3,})([+-]\d{1,3}\.\d{3,})/);
      if (m) return { lat: +m[1], lng: +m[2] };
    }
    return null;
  }

  // ---------- Live place search and place names through TomTom (viewer's connector) ----------
  let mcpP = null;
  function mcp() { if (!mcpP) mcpP = (window.claude && window.claude.use) ? window.claude.use('mcp').catch(() => null) : Promise.resolve(null); return mcpP; }
  async function tomtom(tool, input) {
    const m = await mcp();
    if (!m) return { unavailable: true };
    try {
      const res = await m.callTool('TomTom Maps', tool, input);
      return { payload: res && (res.payload !== undefined ? res.payload : res) };
    } catch (e) { return { error: (e && (e.message || e.code)) || 'TomTom did not answer' }; }
  }
  function asJson(p) { if (typeof p === 'string') { try { return JSON.parse(p); } catch (e) { return null; } } if (p && p.content && p.content[0] && p.content[0].text) { try { return JSON.parse(p.content[0].text); } catch (e) { return null; } } return p; }
  async function searchPlace(q) {
    const r = await tomtom('tomtom-geocode', { query: q, countries: ['GH'], limit: 5 });
    if (r.unavailable || r.error) return r;
    const j = asJson(r.payload);
    const feats = (j && j.features) || [];
    return { results: feats.map(f => ({ name: (f.properties && f.properties.address && f.properties.address.freeformAddress) || q, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })) };
  }
  async function reverse(lat, lng) {
    const r = await tomtom('tomtom-reverse-geocode', { position: [+lng.toFixed(6), +lat.toFixed(6)] });
    const j = r.payload ? asJson(r.payload) : null;
    const a = j && j.properties && j.properties.address;
    if (a) { STATE.youPlace = [a.streetName, a.municipalitySubdivision || a.municipality].filter(Boolean).join(', '); const el = document.querySelector('[data-youplace]'); if (el) el.textContent = STATE.youPlace; }
  }
  // Built-in fallback when TomTom is not connected for the viewer.
  function localSearch(q) {
    q = q.toLowerCase();
    return window.BC_DATA.AREAS.filter(a => a.name.toLowerCase().includes(q)).map(a => ({ name: a.name + ' (built-in list)', lat: a.lat, lng: a.lng }));
  }

  window.BC_GEO = { MAP, toPx, toLatLng, inMap, streetMap, mountMaps, setYou, gngToWgs, parseCoords, videoLocation, searchPlace, localSearch, reverse, mcp };
})();
