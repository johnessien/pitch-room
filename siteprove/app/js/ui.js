/* SiteProve prototype: shared state, helpers and drawing components. */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE;

  // In-memory state for this visit (resets on reload).
  const STATE = window.BC_STATE = {
    over: {},            // projectId -> itemId -> { status, by, date, note }
    uploads: [],         // photos checked this visit
    known: [],           // fingerprints: { fp, where }
    queue: [],           // extra review items raised this visit
    notices: {},         // projectId -> [{ kind, text, date }]
    remote: D.REMOTE.slice(),
    revisions: [],       // plan revisions uploaded this visit
    reports: [],         // public concerns
    lab: D.LAB.slice(),
    weigh: D.WEIGH.slice(),
    you: null,           // { lat, lng, label }
    challenge: null
  };
  STATE.notices['SP-ACC-0160'] = [{ kind: 'bad', text: 'Query notice: second floor rods failed the weigh check. Engineer re-inspection required before the next pour.', date: '2026-11-15' }];

  const TODAY = '2026-11-23';
  const ACT = {}; // click actions by name

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + (iso.length === 10 ? 'T12:00:00' : ''));
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  // A picture for every project, by its type and stage (AI illustrations, labelled where shown)
  function photoFor(p) {
    const n = (p.name + ' ' + p.type).toLowerCase();
    if (/office/.test(n)) return 'img/lib/tower.webp';
    if (/apartment|townhouse/.test(n)) return 'img/lib/apartments.webp';
    if (/hostel/.test(n)) return 'img/lib/hostel.webp';
    if (/clinic|health|hospital/.test(n)) return 'img/lib/clinic.webp';
    if (/school/.test(n)) return 'img/lib/school.webp';
    if (/church/.test(n)) return 'img/lib/church.webp';
    if (/shop|commercial|mall|plaza/.test(n)) return 'img/lib/mall.webp';
    if (/warehouse|industrial|factory/.test(n)) return 'img/lib/warehouse.webp';
    if (/road/.test(n)) return 'img/lib/road.webp';
    if (/bridge|interchange/.test(n)) return 'img/lib/bridge.webp';
    const st = { found: 'stage-2-foundation', gf: 'stage-3-ground', slab1: 'stage-4-slab', slab2: 'stage-4-slab', roof: 'stage-5-roof', elec: 'stage-5-roof', done: 'stage-6-complete', complete: 'stage-6-complete' }[p.stageNow] || 'stage-1-site';
    return 'img/' + st + '.jpg';
  }
  function project(id) { return D.PROJECTS.find(p => p.id === id); }
  function pro(id) { return D.PROS.find(x => x.id === id); }

  function record(p) {
    const stages = S.buildRecord(p);
    const ov = STATE.over[p.id] || {};
    stages.forEach(st => st.items.forEach(it => { if (ov[it.id]) { Object.assign(it, ov[it.id]); } }));
    stages.forEach(st => { if (st.state === 'upcoming' && st.items.some(it => it.status !== 'upcoming')) st.state = 'current'; });
    const sc = S.score(p, stages);
    return { p, stages, sc, prog: S.progress(stages) };
  }

  function stageStatus(st) {
    const due = st.items.filter(i => i.status !== 'upcoming');
    if (!due.length) return 'upcoming';
    if (due.some(i => i.status === 'failed')) return 'failed';
    if (due.some(i => i.status === 'missing')) return 'missing';
    if (due.some(i => i.status === 'pending')) return 'pending';
    return 'verified';
  }

  const STATUS_TEXT = { verified: 'Verified', pending: 'Awaiting review', failed: 'Failed', missing: 'Missing', upcoming: 'Not due yet' };
  function chip(status, text) { return '<span class="chip st-' + status + '">' + esc(text || STATUS_TEXT[status] || status) + '</span>'; }
  function levelChip(lv) { return '<span class="chip lv-' + lv.key + '">' + esc(lv.name) + '</span>'; }
  const LEVEL_COLOR = { full: 'var(--good)', high: 'var(--steel)', part: 'var(--reflect-deep)', low: 'var(--bad)' };

  function ring(pct, lv, size, label) {
    const r = size / 2 - 7, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + pct + '% certified">' +
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(21,33,44,.09)" stroke-width="9"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + LEVEL_COLOR[lv.key] + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>' +
      '<div class="v"><div><b style="font-size:' + Math.round(size * 0.27) + 'px">' + pct + '%</b><span>' + esc(label || 'certified') + '</span></div></div></div>';
  }

  function scoreBar(sc) {
    return '<div class="bar" role="img" aria-label="' + sc.pct + '% certified, ' + sc.pending + '% awaiting review, ' + sc.gaps + '% missing or failed">' +
      '<i class="g" style="width:' + sc.pct + '%"></i><i class="w" style="width:' + sc.pending + '%"></i><i class="b" style="width:' + sc.gaps + '%"></i></div>';
  }

  // ---------- Building elevation (2D, drawn from the stage record) ----------
  const FILL = {
    verified: ['rgba(44,122,75,.16)', '#2c7a4b'],
    pending: ['rgba(217,154,6,.2)', '#a96b10'],
    failed: ['url(#hatch-bad)', '#b3261e'],
    missing: ['url(#hatch-bad)', '#b3261e'],
    upcoming: ['rgba(255,255,255,.4)', 'rgba(21,33,44,.35)']
  };
  function elevation(rec, selected) {
    const st = rec.stages, p = rec.p;
    const floors = p.floors, W = 640, storeyH = 70, groundY = 70 + floors * storeyH + 40, x0 = 150, bw = 340;
    const H = groundY + 92;
    const byId = id => st.find(s => s.id === id);
    let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Elevation of ' + esc(p.name) + ' coloured by certification status">';
    out += '<defs><pattern id="hatch-bad" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="rgba(179,38,30,.08)"/><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(179,38,30,.45)" stroke-width="2"/></pattern></defs>';
    // ground
    out += '<line x1="20" y1="' + groundY + '" x2="' + (W - 20) + '" y2="' + groundY + '" stroke="#15212c" stroke-width="1.5"/>';
    for (let gx = 24; gx < W - 20; gx += 14) out += '<line x1="' + gx + '" y1="' + (groundY + 1) + '" x2="' + (gx - 8) + '" y2="' + (groundY + 9) + '" stroke="rgba(21,33,44,.35)"/>';
    function part(stage, shape, labelY, label) {
      if (!stage) return '';
      const s = stageStatus(stage);
      const f = FILL[s];
      const sel = selected === stage.id;
      return '<g class="part" tabindex="0" role="button" data-act="elev" data-stage="' + stage.id + '" aria-label="' + esc(stage.name) + ': ' + STATUS_TEXT[s] + '">' +
        shape.replace(/FILL/g, f[0]).replace(/STROKE/g, f[1]).replace(/DASH/g, s === 'upcoming' ? '5 4' : '0').replace(/SW/g, sel ? '3' : '1.5') +
        '<line x1="' + (x0 + bw + 8) + '" y1="' + labelY + '" x2="' + (x0 + bw + 30) + '" y2="' + labelY + '" stroke="rgba(21,33,44,.3)"/>' +
        '<text x="' + (x0 + bw + 36) + '" y="' + (labelY + 4) + '" font-size="12.5" fill="#15212c" font-weight="' + (sel ? 700 : 500) + '">' + esc(label) + '</text>' +
        '<text x="' + (x0 + bw + 36) + '" y="' + (labelY + 19) + '" font-size="11.5" fill="' + f[1] + '">' + STATUS_TEXT[s] + '</text></g>';
    }
    const rect = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="FILL" stroke="STROKE" stroke-width="SW" stroke-dasharray="DASH" rx="2"/>';
    // site strip
    out += part(byId('site'), '<rect x="40" y="' + (groundY - 6) + '" width="' + (W - 230) + '" height="6" fill="FILL" stroke="STROKE" stroke-width="SW" stroke-dasharray="DASH"/>', groundY + 62, 'Site and setting out');
    // foundation
    out += part(byId('found'), rect(x0 - 14, groundY + 4, bw + 28, 26) + '<rect x="' + (x0 - 4) + '" y="' + (groundY + 30) + '" width="30" height="14" fill="FILL" stroke="STROKE" stroke-width="SW" stroke-dasharray="DASH"/><rect x="' + (x0 + bw - 26) + '" y="' + (groundY + 30) + '" width="30" height="14" fill="FILL" stroke="STROKE" stroke-width="SW" stroke-dasharray="DASH"/>', groundY + 20, 'Foundation');
    // ground floor
    let y = groundY - storeyH;
    let cols = '';
    [0, 1, 2, 3].forEach(i => { const cx = x0 + i * (bw - 18) / 3; cols += '<rect x="' + cx + '" y="' + y + '" width="18" height="' + storeyH + '" fill="STROKE" opacity=".22"/>'; });
    out += part(byId('gf'), rect(x0, y, bw, storeyH) + cols + '<rect x="' + (x0 + 40) + '" y="' + (y + 18) + '" width="50" height="36" fill="none" stroke="STROKE" stroke-width="1"/><rect x="' + (x0 + bw / 2 - 20) + '" y="' + (y + 14) + '" width="40" height="' + (storeyH - 14) + '" fill="none" stroke="STROKE" stroke-width="1"/><rect x="' + (x0 + bw - 90) + '" y="' + (y + 18) + '" width="50" height="36" fill="none" stroke="STROKE" stroke-width="1"/>', y + storeyH / 2, 'Ground floor');
    // upper floors
    for (let k = 1; k < floors; k++) {
      y -= storeyH;
      let c2 = '';
      [0, 1, 2, 3].forEach(i => { const cx = x0 + i * (bw - 18) / 3; c2 += '<rect x="' + cx + '" y="' + y + '" width="18" height="' + storeyH + '" fill="STROKE" opacity=".22"/>'; });
      out += part(byId('slab' + k), '<rect x="' + (x0 - 6) + '" y="' + (y + storeyH - 9) + '" width="' + (bw + 12) + '" height="10" fill="STROKE" opacity=".35"/>' + rect(x0, y, bw, storeyH - 9) + c2 + '<rect x="' + (x0 + 40) + '" y="' + (y + 14) + '" width="50" height="34" fill="none" stroke="STROKE" stroke-width="1"/><rect x="' + (x0 + bw / 2 - 25) + '" y="' + (y + 14) + '" width="50" height="34" fill="none" stroke="STROKE" stroke-width="1"/><rect x="' + (x0 + bw - 90) + '" y="' + (y + 14) + '" width="50" height="34" fill="none" stroke="STROKE" stroke-width="1"/>', y + storeyH / 2, byId('slab' + k) ? byId('slab' + k).level : '');
    }
    // roof
    out += part(byId('roof'), '<path d="M' + (x0 - 20) + ' ' + y + ' L' + (x0 + bw / 2) + ' ' + (y - 48) + ' L' + (x0 + bw + 20) + ' ' + y + ' Z" fill="FILL" stroke="STROKE" stroke-width="SW" stroke-dasharray="DASH" stroke-linejoin="round"/>', y - 22, 'Roof');
    // services column on the left
    const services = [['elec', 'Electrical'], ['plumb', 'Plumbing'], ['done', 'Completion']];
    services.forEach((sv, i) => {
      const stg = byId(sv[0]); if (!stg) return;
      const s = stageStatus(stg), f = FILL[s], sel = selected === stg.id;
      const sy = y - 30 + i * 52;
      out += '<g class="part" tabindex="0" role="button" data-act="elev" data-stage="' + stg.id + '" aria-label="' + esc(stg.name) + ': ' + STATUS_TEXT[s] + '">' +
        '<rect x="20" y="' + sy + '" width="104" height="40" rx="6" fill="' + f[0] + '" stroke="' + f[1] + '" stroke-width="' + (sel ? 3 : 1.5) + '" stroke-dasharray="' + (s === 'upcoming' ? '5 4' : '0') + '"/>' +
        '<text x="30" y="' + (sy + 17) + '" font-size="12" font-weight="600" fill="#15212c">' + sv[1] + '</text>' +
        '<text x="30" y="' + (sy + 32) + '" font-size="11" fill="' + f[1] + '">' + STATUS_TEXT[s] + '</text></g>';
    });
    out += '</svg>';
    return out;
  }
  function legend() {
    return '<div class="legend"><span><i style="background:rgba(44,122,75,.3);border:1.5px solid #2c7a4b"></i>Verified</span><span><i style="background:rgba(217,154,6,.3);border:1.5px solid #a96b10"></i>Awaiting review</span><span><i style="background:rgba(179,38,30,.15);border:1.5px solid #b3261e"></i>Missing or failed</span><span><i style="border:1.5px dashed rgba(21,33,44,.4)"></i>Not built yet</span></div>';
  }

  // ---------- Schematic area map ----------
  function mapSvg(list, opts) {
    opts = opts || {};
    const pts = list.map(r => ({ r, lat: r.p.lat, lng: r.p.lng }));
    if (opts.you) pts.push({ you: true, lat: opts.you.lat, lng: opts.you.lng });
    let minLat = Math.min(...pts.map(p => p.lat)), maxLat = Math.max(...pts.map(p => p.lat));
    let minLng = Math.min(...pts.map(p => p.lng)), maxLng = Math.max(...pts.map(p => p.lng));
    const padLat = Math.max(0.006, (maxLat - minLat) * 0.15), padLng = Math.max(0.006, (maxLng - minLng) * 0.15);
    minLat -= padLat; maxLat += padLat; minLng -= padLng; maxLng += padLng;
    const k = Math.cos((minLat + maxLat) / 2 * Math.PI / 180);
    const W = 900, H = Math.max(300, Math.min(440, Math.round(W * (maxLat - minLat) / ((maxLng - minLng) * k))));
    const X = lng => (lng - minLng) / (maxLng - minLng) * W;
    const Y = lat => H - (lat - minLat) / (maxLat - minLat) * H;
    const bounds = { minLat, maxLat, minLng, maxLng, W, H };
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" data-bounds="' + esc(JSON.stringify(bounds)) + '" ' + (opts.pick ? 'data-act="mappick"' : '') + ' role="img" aria-label="Schematic map of projects">';
    s += '<rect width="' + W + '" height="' + H + '" fill="#eef1ee"/>';
    const step = 0.01; // about 1.1 km
    for (let g = Math.ceil(minLng / step) * step; g < maxLng; g += step) s += '<line x1="' + X(g) + '" y1="0" x2="' + X(g) + '" y2="' + H + '" stroke="rgba(21,33,44,.07)"/>';
    for (let g = Math.ceil(minLat / step) * step; g < maxLat; g += step) s += '<line x1="0" y1="' + Y(g) + '" x2="' + W + '" y2="' + Y(g) + '" stroke="rgba(21,33,44,.07)"/>';
    // scale bar: 1 km
    const kmPx = 1 / (111.32 * k) / (maxLng - minLng) * W;
    s += '<g transform="translate(' + (W - kmPx - 24) + ',' + (H - 22) + ')"><rect x="-6" y="-16" width="' + (kmPx + 12) + '" height="26" fill="rgba(255,255,255,.8)" rx="4"/><line x1="0" y1="0" x2="' + kmPx + '" y2="0" stroke="#15212c" stroke-width="2"/><line x1="0" y1="-4" x2="0" y2="4" stroke="#15212c" stroke-width="2"/><line x1="' + kmPx + '" y1="-4" x2="' + kmPx + '" y2="4" stroke="#15212c" stroke-width="2"/><text x="' + kmPx / 2 + '" y="-6" font-size="11" text-anchor="middle" fill="#15212c">1 km</text></g>';
    if (opts.you && opts.radiusKm) {
      const rpx = opts.radiusKm / (111.32 * k) / (maxLng - minLng) * W;
      s += '<circle cx="' + X(opts.you.lng) + '" cy="' + Y(opts.you.lat) + '" r="' + rpx + '" fill="rgba(28,90,140,.06)" stroke="rgba(28,90,140,.4)" stroke-dasharray="4 4"/>';
    }
    pts.filter(p => !p.you).forEach(p => {
      const lv = p.r.sc.level, x = X(p.lng), y = Y(p.lat), hi = opts.highlight === p.r.p.id;
      s += '<g class="pin" data-act="openproject" data-id="' + p.r.p.id + '" style="cursor:pointer" role="button" tabindex="0" aria-label="' + esc(p.r.p.name + ', ' + p.r.sc.pct + '% certified') + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + (hi ? 15 : 12) + '" fill="#fff" stroke="' + LEVEL_COLOR[lv.key] + '" stroke-width="' + (hi ? 4 : 3) + '"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" font-size="10" font-weight="700" text-anchor="middle" fill="#15212c">' + p.r.sc.pct + '</text>' +
        '<text x="' + (x + 17) + '" y="' + (y + 4) + '" font-size="11.5" fill="#15212c" font-weight="600" paint-order="stroke" stroke="#eef1ee" stroke-width="4">' + esc(p.r.p.name) + '</text></g>';
    });
    if (opts.you) {
      const x = X(opts.you.lng), y = Y(opts.you.lat);
      s += '<g><circle cx="' + x + '" cy="' + y + '" r="9" fill="#1c5a8c" stroke="#fff" stroke-width="3"/><text x="' + (x + 13) + '" y="' + (y - 8) + '" font-size="11.5" font-weight="700" fill="#1c5a8c" paint-order="stroke" stroke="#eef1ee" stroke-width="4">You</text></g>';
    }
    s += '</svg>';
    return '<div class="map">' + s + '<span class="note">Schematic area map, grid about 1.1 km. Street maps connect in the live version.</span></div>';
  }

  // ---------- Reflective QR site board ----------
  function board(rec) {
    const p = rec.p, t = p.team;
    const con = pro(t.contractor), arc = pro(t.architect), eng = pro(t.engineer), ele = pro(t.electrician);
    const initials = x => x ? x.name.replace(/^Ing\. /, '').split(' ').map(w => w[0]).join('') + '.' : 'Not assigned';
    return '<div class="board" aria-label="Site board for ' + esc(p.id) + '">' +
      '<div class="top"><span>SITEPROVE SITE BOARD</span><span class="code">' + esc(p.id) + '</span></div>' +
      '<div class="mid"><div class="qr" data-qr="' + esc(p.id) + '"></div><div>' +
      '<div class="pct">' + rec.sc.pct + '%</div><div class="lvl">' + esc(rec.sc.level.name) + '</div>' +
      '<dl style="margin-top:8px"><dt>Permit</dt><dd class="code">' + esc(p.permit) + '</dd><dt>Started</dt><dd>' + fmtDate(p.start) + '</dd></dl></div></div>' +
      '<dl><dt>Contractor</dt><dd>' + esc(con ? con.name : 'Not registered') + (con ? ' (registered)' : '') + '</dd>' +
      '<dt>Architect</dt><dd>' + esc(arc ? arc.name : 'Not assigned') + '</dd>' +
      '<dt>Engineer</dt><dd>' + esc(eng ? initials(eng) + ' ' + eng.reg : 'Not assigned') + '</dd>' +
      '<dt>Electrician</dt><dd>' + esc(ele ? initials(ele) + ' ' + ele.reg : 'Not assigned') + '</dd></dl>' +
      '<div class="foot"><span>Scan to see every check, material and inspection</span><span>Reflective, scannable at night</span></div></div>';
  }
  function renderQRs(root) {
    root.querySelectorAll('[data-qr]').forEach(el => {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      const text = el.dataset.qrurl || ('https://johnessien.github.io/pitch-room/siteprove/app/#p-' + el.dataset.qr);
      if (window.QRCode) {
        try { new window.QRCode(el, { text, width: 116, height: 116, colorDark: '#15212c', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M }); return; } catch (e) { /* fall through */ }
      }
      el.innerHTML = '<svg viewBox="0 0 21 21" width="116" height="116" role="img" aria-label="QR code placeholder">' + fakeQR(el.dataset.qr) + '</svg>';
    });
  }
  function fakeQR(seed) {
    let s = '';
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on;
      if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else on = S.hash(seed + x + ',' + y) > 0.5;
      if (on) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#15212c"/>';
    }
    return s;
  }

  // ---------- Small charts ----------
  function headcountChart(vals) {
    const W = 320, H = 90, n = vals.length, max = Math.max(...vals, 1), bw = W / n - 4;
    let s = '<svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="Workers on site over the last 14 days">';
    s += '<line x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '" stroke="rgba(21,33,44,.2)"/>';
    vals.forEach((v, i) => {
      const h = v / max * (H - 16), x = i * (W / n) + 2;
      s += '<rect x="' + x + '" y="' + (H - h) + '" width="' + bw + '" height="' + h + '" rx="2" fill="' + (i === n - 1 ? 'var(--steel)' : 'rgba(28,90,140,.35)') + '"/>';
      if (v === 0) s += '<rect x="' + x + '" y="' + (H - 2) + '" width="' + bw + '" height="2" fill="rgba(21,33,44,.2)"/>';
    });
    s += '<text x="' + (W - 2) + '" y="' + (H - vals[n - 1] / max * (H - 16) - 4) + '" font-size="11" text-anchor="end" fill="#15212c" font-weight="700">' + vals[n - 1] + ' today</text>';
    s += '<text x="0" y="' + (H + 14) + '" font-size="10.5" fill="#4c5864">14 days ago</text><text x="' + W + '" y="' + (H + 14) + '" font-size="10.5" text-anchor="end" fill="#4c5864">Today</text></svg>';
    return '<div class="spark">' + s + '</div>';
  }

  function catBars(sc) {
    return '<div class="catbars">' + Object.keys(D.CATEGORIES).map(k => {
      const c = sc.cats[k], cat = D.CATEGORIES[k];
      if (!c.due) return '<div class="r"><span>' + esc(cat.name) + ' <span class="muted small">(' + cat.weight + '%)</span></span><span class="muted small">none due</span><div class="bar"></div></div>';
      const g = 100 * c.verified / c.due, w = 100 * c.pending / c.due, b = 100 - g - w;
      return '<div class="r"><span>' + esc(cat.name) + ' <span class="muted small">(' + cat.weight + '%)</span></span><span class="num small" style="text-align:right">' + c.verified + '/' + c.due + '</span>' +
        '<div class="bar"><i class="g" style="width:' + g + '%"></i><i class="w" style="width:' + w + '%"></i><i class="b" style="width:' + b + '%"></i></div></div>';
    }).join('') + '</div>';
  }

  // ---------- Modal and toast ----------
  function modal(html) {
    const ov = document.getElementById('overlay');
    ov.innerHTML = '<div class="modal-back" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    const first = ov.querySelector('input, textarea, select, button');
    if (first) first.focus();
  }
  function closeModal() { document.getElementById('overlay').innerHTML = ''; }
  let toastTimer;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 3600);
  }


  // ---------- Uploader: camera first, then files ----------
  // kind: 'image' | 'video' | 'media' | 'any'. change: handler name in BC_CHANGE; default stores files for later.
  function uploader(o) {
    const kind = o.kind || 'image';
    const camAccept = kind === 'video' ? 'video/*' : 'image/*';
    const fileAccept = o.accept || (kind === 'image' ? 'image/*' : kind === 'video' ? 'video/*' : kind === 'media' ? 'image/*,video/*' : '*/*');
    const ch = o.change || 'pick';
    return '<div class="uploader drop" data-up="' + o.id + '">' +
      '<div class="up-text"><b>' + esc(o.label) + '</b>' + (o.hint ? '<span class="small">' + esc(o.hint) + '</span>' : '') + '</div>' +
      '<div class="row up-btns">' +
      (kind !== 'any' ? '<label class="btn sm primary" for="' + o.id + '-cam"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 6.5h3l1.5-2h5L14 6.5h3v9H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="11" r="2.8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>' + (kind === 'video' ? 'Record video' : 'Take photo') + '<input id="' + o.id + '-cam" type="file" accept="' + camAccept + '" capture="environment" data-change="' + ch + '" data-up="' + o.id + '"' + (o.multiple ? ' multiple' : '') + '></label>' : '') +
      (kind === 'media' ? '<label class="btn sm" for="' + o.id + '-vid">Record video<input id="' + o.id + '-vid" type="file" accept="video/*" capture="environment" data-change="' + ch + '" data-up="' + o.id + '"></label>' : '') +
      '<label class="btn sm" for="' + o.id + '-file">Choose files<input id="' + o.id + '-file" type="file" accept="' + fileAccept + '" data-change="' + ch + '" data-up="' + o.id + '"' + (o.multiple !== false ? ' multiple' : '') + '></label>' +
      '</div><div class="picked" id="' + o.id + '-picked">' + pickedHtml(o.id) + '</div></div>';
  }
  function pickedHtml(id) {
    const f = (STATE.picked && STATE.picked[id]) || [];
    if (!f.length) return '';
    return f.map(x => '<span class="pk">' + (x.thumb ? '<img src="' + x.thumb + '" alt="">' : '') + esc(x.file.name) + '</span>').join('');
  }
  function picked(id) { return ((STATE.picked && STATE.picked[id]) || []).map(x => x.file); }
  function clearPicked(id) { if (STATE.picked) delete STATE.picked[id]; }
  window.BC_CHANGE = window.BC_CHANGE || {};
  window.BC_CHANGE.pick = el => {
    const id = el.dataset.up;
    STATE.picked = STATE.picked || {};
    const list = STATE.picked[id] = (STATE.picked[id] || []).concat(Array.from(el.files || []).map(file => ({ file, thumb: /^image\//.test(file.type) ? URL.createObjectURL(file) : '' })));
    const box = document.getElementById(id + '-picked');
    if (box) box.innerHTML = pickedHtml(id);
    el.value = '';
    return list;
  };

  // ---------- Detail drawer ----------
  function drawer(html) {
    const ov = document.getElementById('overlay');
    ov.innerHTML = '<div class="drawer-back" data-act="closemodal"><aside class="drawer" role="dialog" aria-modal="true"><button class="btn sm drawer-x" data-act="closemodal" aria-label="Close">Close</button>' + html + '</aside></div>';
    const b = ov.querySelector('.drawer');
    if (b) { b.setAttribute('tabindex', '-1'); b.focus(); }
  }

  // ---------- Time-lapse player ----------
  // frames: [{ src, date, label }]
  function timelapse(id, frames) {
    STATE.tl = STATE.tl || {};
    STATE.tl[id] = { frames, i: 0, playing: false };
    return '<div class="tl" id="' + id + '">' +
      '<div class="tl-view">' + frames.map((f, i) => '<img src="' + f.src + '" alt="' + esc(f.label + ', ' + fmtDate(f.date)) + '" class="' + (i ? '' : 'on') + '" data-i="' + i + '" loading="lazy">').join('') +
      '<div class="tl-cap"><b class="tl-date">' + fmtDate(frames[0].date) + '</b><span class="tl-label">' + esc(frames[0].label) + '</span></div><span class="tl-day">Day <b class="num">1</b></span></div>' +
      '<div class="tl-ctl row"><button class="btn sm primary" data-act="tlplay" data-id="' + id + '">Play time-lapse</button>' +
      '<input type="range" min="0" max="' + (frames.length - 1) + '" value="0" step="1" data-change="tlseek" data-id="' + id + '" aria-label="Time-lapse position" class="tl-range">' +
      '<span class="small muted">' + frames.length + ' end-of-day photos</span></div></div>';
  }
  function tlShow(id, i) {
    const t = STATE.tl[id], root = document.getElementById(id);
    if (!t || !root) return;
    t.i = i;
    root.querySelectorAll('.tl-view img').forEach(im => im.classList.toggle('on', +im.dataset.i === i));
    const f = t.frames[i];
    root.querySelector('.tl-date').textContent = fmtDate(f.date);
    root.querySelector('.tl-label').textContent = f.label;
    root.querySelector('.tl-day b').textContent = daysBetween(t.frames[0].date, f.date) + 1;
    root.querySelector('.tl-range').value = i;
  }
  ACT.tlplay = el => {
    const id = el.dataset.id, t = STATE.tl[id];
    if (!t) return;
    if (t.playing) { clearInterval(t.timer); t.playing = false; el.textContent = 'Play time-lapse'; return; }
    t.playing = true; el.textContent = 'Pause';
    if (t.i >= t.frames.length - 1) tlShow(id, 0);
    t.timer = setInterval(() => {
      if (!document.getElementById(id)) { clearInterval(t.timer); return; }
      if (t.i >= t.frames.length - 1) { clearInterval(t.timer); t.playing = false; el.textContent = 'Play again'; return; }
      tlShow(id, t.i + 1);
    }, 700);
  };
  window.BC_CHANGE.tlseek = el => tlShow(el.dataset.id, +el.value);

  ACT.closemodal = (el, ev) => { if (ev.target === el || el.matches('button')) closeModal(); };

  window.BC_UI = { photoFor, uploader, picked, clearPicked, drawer, timelapse, STATE, ACT, TODAY, esc, fmtDate, daysBetween, project, pro, record, stageStatus, STATUS_TEXT, chip, levelChip, ring, scoreBar, elevation, legend, mapSvg, board, renderQRs, headcountChart, catBars, modal, closeModal, toast, LEVEL_COLOR };
})();
