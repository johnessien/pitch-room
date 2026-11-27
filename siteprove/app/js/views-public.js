/* SiteProve prototype: public screens (anyone can open these without signing in). */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE, U = window.BC_UI, E = window.BC_EVIDENCE;
  const { esc, fmtDate, chip, levelChip, ring, record, project, pro, STATE, ACT } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};

  const AREAS = [
    { label: 'East Legon', lat: 5.6365, lng: -0.1560 }, { label: 'Adenta', lat: 5.7060, lng: -0.1680 },
    { label: 'Madina', lat: 5.6800, lng: -0.1680 }, { label: 'Spintex Road', lat: 5.6330, lng: -0.1050 },
    { label: 'Ashaley Botwe', lat: 5.6680, lng: -0.1450 }, { label: 'Tema Community 25', lat: 5.7400, lng: -0.0450 }
  ];

  function allRecords() { return D.PROJECTS.map(record); }

  // ---------- Home ----------
  V.home = function () {
    const recs = allRecords();
    const main = recs.find(r => r.p.id === 'SP-ACC-0151');
    const live = recs.filter(r => r.p.stageNow !== 'complete');
    const avg = Math.round(recs.reduce((a, r) => a + r.sc.pct, 0) / recs.length);
    const band = [recs.filter(r => r.sc.pct < 50).length, recs.filter(r => r.sc.pct >= 50 && r.sc.pct < 80).length, recs.filter(r => r.sc.pct >= 80).length];
    const bandPct = band.map(n => (100 * n / recs.length).toFixed(1));
    const low = recs.filter(r => r.sc.pct < 50).length;
    const html = `
      <section class="hero-ai" aria-labelledby="hero-title">
        <figure class="hero-ai-media">
          <img src="img/hero-ai-1920.webp" srcset="img/hero-ai-960.webp 960w, img/hero-ai-1920.webp 1920w" sizes="100vw" width="1920" height="1080" alt="AI-generated illustration: a two-storey concrete frame house under construction on red laterite soil in an Accra neighbourhood, early morning." fetchpriority="high" decoding="async">
          <video class="hero-ai-video" muted loop playsinline preload="none" poster="img/hero-ai-loop-poster.webp" aria-hidden="true" tabindex="-1" data-hero-video>
            <source data-src="img/hero-ai-loop.webm" type="video/webm"><source data-src="img/hero-ai-loop.mp4" type="video/mp4">
          </video>
        </figure>
        <div class="hero-ai-copy">
          <div class="hero-ai-text">
            <h1 id="hero-title">Is this building being built right?</h1>
            <p class="hero-ai-lead">Every SiteProve site has a reflective board at the gate. Scan it and you see the contractor, the architect, the engineer who signed each stage, the materials from foundation to roof, and how much of it has been checked.</p>
            <div class="row hero-ai-cta">
              <a class="btn primary lg" href="#explore">Find projects near me</a>
              <button class="btn quiet lg" data-act="scanmodal">or type a board code</button>
            </div>
          </div>
          <div class="hero-board" aria-label="The site board as it hangs on the gate">
            <span class="bolt b1" aria-hidden="true"></span><span class="bolt b2" aria-hidden="true"></span>
            ${U.board(main)}
          </div>
        </div>
        <dl class="titleblock" aria-label="Page details">
          <div><dt>Project</dt><dd>SiteProve, Greater Accra pilot</dd></div>
          <div><dt>Sheet</dt><dd>A1 Home</dd></div>
          <div><dt>Data</dt><dd>Sample, ${recs.length} sites</dd></div>
          <div><dt>Photo</dt><dd>AI-generated (Higgsfield), animated in code. Not a real site.</dd></div>
          <div><dt>Rev</dt><dd>C, 24 Nov 2026</dd></div>
        </dl>
      </section>
      ${window.BC_STORY.html()}
      ${window.BC_PROOF ? window.BC_PROOF.html() : ''}
      <section class="scale" aria-labelledby="scale-title">
        <div class="scale-head">
          <h2 id="scale-title" class="h-display"><span class="sheet">A3</span>From one house to a highway</h2>
          <div class="scale-nav"><button type="button" class="btn quiet" data-scale="-1" aria-label="Previous">Previous</button><button type="button" class="btn quiet" data-scale="1" aria-label="Next">Next</button></div>
        </div>
        <ol class="scale-track" tabindex="0" aria-label="Kinds of work SiteProve records. Use the arrow keys or swipe.">
          ${[['tower', 'Office towers', 'Every floor slab signed before the next is cast.'], ['apartments', 'Apartment blocks', 'Props, rebar and cube tests floor by floor.'], ['mall', 'Shops and offices', 'Pump pours logged with the batch and the engineer.'], ['hostel', 'Hostels', 'Fire escapes and loading checked before people move in.'], ['clinic', 'Clinics', 'Wiring and fire safety proven, not promised.'], ['school', 'Schools', 'Roof anchorage checked before the rainy season.'], ['church', 'Halls and churches', 'Long-span steel lifted only after the welds are checked.'], ['warehouse', 'Warehouses', 'Steel from certified mills, traced to the invoice.'], ['road', 'Roads', 'Layer thickness and asphalt tickets, kilometre by kilometre.'], ['bridge', 'Bridges and interchanges', 'Pier pours and beam lifts signed by the resident engineer.'], ['aerial', 'Drone checks', 'Storey counts and footprints measured from the air.'], ['conduit', 'Wiring and plumbing', 'Hidden work photographed before it is plastered over.']].map(([k, t, d]) => `<li class="scale-card"><img src="img/lib/${k}.webp" alt="" loading="lazy" decoding="async" width="1280" height="720"><div><b>${t}</b><span>${d}</span></div></li>`).join('')}
        </ol>
        <p class="small muted scale-note">AI illustrations. Roads, bridges and drone checks are where SiteProve goes next; the sample district has buildings only.</p>
      </section>
      ${window.BC_CLAY ? window.BC_CLAY.html() : ''}
      <section class="panel reveal">
        <div class="panel-head"><h2><span class="sheet">A5</span>Projects on SiteProve</h2><span class="muted small">${recs.length} registered, ${live.length} under construction, average ${avg}% certified, ${low} under 50%</span></div>
        <div class="tablewrap"><table>
          <thead><tr><th>Project</th><th>Area</th><th>Stage</th><th class="n">Certified</th><th>Level</th></tr></thead>
          <tbody>${recs.sort((a, b) => b.sc.pct - a.sc.pct).map(r => `
            <tr class="click" data-act="openproject" data-id="${r.p.id}" tabindex="0">
              <td><b>${esc(r.p.name)}</b><div class="small muted code">${r.p.id}</div></td>
              <td>${esc(r.p.area)}</td>
              <td>${r.p.stageNow === 'complete' ? 'Completed ' + fmtDate(r.p.completed) : esc((r.stages.find(s => s.state === 'current') || {}).name || '')}</td>
              <td class="n num"><b>${r.sc.pct}%</b></td>
              <td>${levelChip(r.sc.level)}</td>
            </tr>`).join('')}</tbody>
        </table></div>
      </section>
      <section class="whos" aria-labelledby="aud-title">
        <div class="whos-inner">
          <div class="whos-head reveal">
            <h2 id="aud-title" class="h-display"><span class="sheet">A6</span>Who uses SiteProve</h2>
            <p>Three kinds of people read the same record. Each link opens a working screen in this prototype.</p>
          </div>
          <div class="whos-grid spot-grid">
            <a class="wdoor wdoor-a reveal" href="#explore">
              <img src="img/stage-6-complete.jpg" alt="" loading="lazy" decoding="async" width="1380" height="776">
              <span class="wdoor-glass">
                <span class="wdoor-for">Neighbours, buyers and insurers</span>
                <b>Check a building before you rent, buy, insure or lend.</b>
                <span class="wdoor-more">See which stages were inspected and which materials were proven, and contact the architect or contractor of a building you like.</span>
                <span class="wdoor-go">Search near you</span>
              </span>
            </a>
            <a class="wdoor wdoor-b reveal" href="#site-overview">
              <img src="img/lib/apartments.webp" alt="" loading="lazy" decoding="async" width="1380" height="776">
              <span class="wdoor-glass">
                <span class="wdoor-for">Contractors and site teams</span>
                <b>Record the work as it happens.</b>
                <span class="wdoor-more">Record deliveries with photos and invoices, book inspections, track lab results and workers.</span>
                <span class="wdoor-go">Open the site workspace</span>
              </span>
            </a>
            <a class="wdoor wdoor-c reveal" href="#desk">
              <img src="img/lib/aerial.webp" alt="" loading="lazy" decoding="async" width="1380" height="776">
              <span class="wdoor-glass">
                <span class="wdoor-for">Engineers and assemblies</span>
                <b>Every site in the district, by risk.</b>
                <span class="wdoor-more">Review evidence remotely, sign stages with your licence, and order a drone survey or site visit where the record is weak.</span>
                <span class="wdoor-stats" aria-label="Sample district: ${band[0]} sites under 50% certified, ${band[1]} between 50 and 79%, ${band[2]} at 80% or more">
                  <span class="wdoor-bar"><i class="b-low" style="width:${bandPct[0]}%"></i><i class="b-mid" style="width:${bandPct[1]}%"></i><i class="b-high" style="width:${bandPct[2]}%"></i></span>
                  <span class="wdoor-key"><span><i class="b-low"></i>${band[0]} under 50%</span><span><i class="b-mid"></i>${band[1]} at 50–79%</span><span><i class="b-high"></i>${band[2]} at 80%+</span></span>
                </span>
                <span class="wdoor-go">Open the assembly desk</span>
              </span>
            </a>
          </div>
          <p class="whos-note">Pictures are AI illustrations.</p>
        </div>
      </section>`;
    return { title: 'SiteProve', nav: 'home', html };
  };

  ACT.scanmodal = () => {
    U.modal(`<h3>Open a site board</h3>
      ${U.uploader({ id: 'qr', label: 'Take a photo of the QR code', hint: 'Hold the phone square to the board. Works at night: the board is reflective.', kind: 'image', change: 'qrscan', multiple: false })}
      <div id="qr-out" aria-live="polite"></div>
      <label class="field" for="scan-code">Or type the code printed under the QR<input id="scan-code" type="text" placeholder="For example SP-ACC-0151" autocomplete="off"></label>
      <div class="small muted">Sample codes: ${D.PROJECTS.slice(0, 4).map(p => '<a href="#p-' + p.id + '" data-act="closemodal">' + p.id + '</a>').join(', ')}</div>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="scango">Open record</button></div>`);
  };
  ACT.scango = () => {
    const raw = (document.getElementById('scan-code') || {}).value || '';
    const code = raw.trim().toUpperCase().replace(/\s+/g, '').replace(/^SP(ACC|TEM)/, 'SP-$1-').replace(/^(SP-(?:ACC|TEM))(\d)/, '$1-$2');
    if (!code) { U.toast('Type the code printed under the QR, for example SP-ACC-0151.'); return; }
    if (!U.project(code)) { U.toast('No building with code ' + code + '. Check the board and try again.'); return; }
    U.closeModal(); location.hash = 'p-' + code;
  };
  async function decodeQR(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      if ('BarcodeDetector' in window) {
        try { const det = new window.BarcodeDetector({ formats: ['qr_code'] }); const r = await det.detect(img); if (r && r[0]) return r[0].rawValue; } catch (e) { /* fall back */ }
      }
      if (!window.jsQR) return null;
      for (const max of [1200, 800, 1600]) {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height);
        const r = window.jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
        if (r) return r.data;
      }
      return null;
    } finally { URL.revokeObjectURL(url); }
  }
  window.BC_CHANGE = window.BC_CHANGE || {};
  window.BC_CHANGE.qrscan = async el => {
    const f = el.files[0]; if (!f) return;
    const out = document.getElementById('qr-out');
    out.innerHTML = '<p class="small muted">Reading the code…</p>';
    const text = await decodeQR(f);
    const m = text && text.match(/SP-[A-Z]{3}-\d{4}/);
    if (m && project(m[0])) { U.closeModal(); location.hash = 'p-' + m[0]; U.toast('Board ' + m[0] + ' scanned.'); }
    else if (text) out.innerHTML = '<div class="notice bad"><div class="small">This QR code is not a SiteProve board. It says: ' + esc(text.slice(0, 80)) + '. A board that does not open a SiteProve record may be fake; report it.</div></div>';
    else out.innerHTML = '<div class="notice"><div class="small">No QR code found in that photo. Move closer so the code fills most of the picture, or type the code.</div></div>';
  };
  ACT.openproject = el => { location.hash = 'p-' + el.dataset.id; };
  ACT.plaque = () => {
    const r = record(project('SP-ACC-0137'));
    U.modal('<h3>What a scan opens</h3><p class="small muted">The illustrated house is a sample. This is the board of a real record in the prototype, a fully certified church in Adenta.</p>' + U.board(r) + '<div class="row spread"><button class="btn" data-act="closemodal">Close</button><a class="btn primary" href="#p-SP-ACC-0137" data-act="closemodal">Open the full record</a></div>');
    U.renderQRs(document.getElementById('overlay'));
  };

  // ---------- Nearby ----------
  V.near = function () {
    const recs = allRecords();
    const you = STATE.you;
    const radius = STATE.radius || 2;
    let listHtml, summary;
    if (you) {
      recs.forEach(r => { r.km = S.distanceKm(you, r.p); });
      recs.sort((a, b) => a.km - b.km);
      const inR = recs.filter(r => r.km <= radius);
      const c = recs[0];
      summary = `<p><b>${inR.length} project${inR.length === 1 ? '' : 's'}</b> within ${radius} km of ${esc(you.label)}. The closest is <a href="#p-${c.p.id}">${esc(c.p.name)}</a>, ${c.km < 1 ? Math.round(c.km * 1000) + ' m' : c.km.toFixed(1) + ' km'} away, at <b>${c.sc.pct}% certified</b>.</p>`;
      listHtml = recs.map(r => row(r, r.km)).join('');
    } else {
      summary = '<p class="muted">Choose how to set your location. Every project is shown until you do.</p>';
      listHtml = recs.map(r => row(r)).join('');
    }
    function row(r, km) {
      return `<tr class="click" data-act="openproject" data-id="${r.p.id}" tabindex="0"><td><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)}</div></td>
        <td class="n num">${km == null ? '' : km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km'}</td>
        <td class="n num"><b>${r.sc.pct}%</b></td><td>${levelChip(r.sc.level)}</td></tr>`;
    }
    const html = `
      <div class="pagehead"><div><h1>Projects near you</h1><p>Share where you are to see the building sites around you and how well each one is certified.</p></div></div>
      <div class="grid g-side">
        <div class="panel stack">
          ${U.mapSvg(recs, { you, radiusKm: radius, pick: true })}
          <p class="small muted">Tap anywhere on the map to set your position there.</p>
        </div>
        <div class="stack">
          <div class="panel stack">
            <h3>Set your location</h3>
            ${U.uploader({ id: 'loc', label: "Use a photo's location", hint: 'Take a photo where you are. SiteProve reads the location saved inside it.', kind: 'image', change: 'locphoto', multiple: false })}
            <label class="field" for="loc-area">Or choose an area<select id="loc-area" data-change="locarea"><option value="">Choose an area</option>${AREAS.map((a, i) => '<option value="' + i + '"' + (you && you.label === a.label ? ' selected' : '') + '>' + a.label + '</option>').join('')}</select></label>
            <label class="field" for="loc-radius">Search within<select id="loc-radius" data-change="locradius">${[1, 2, 5, 10, 30].map(k => '<option value="' + k + '"' + (k === radius ? ' selected' : '') + '>' + k + ' km</option>').join('')}</select></label>
            <p class="small muted">Live GPS from the phone works in the app. This page cannot read device location, so it uses the photo, the area list or the map.</p>
          </div>
          <div class="panel">${summary}</div>
        </div>
      </div>
      <section class="panel"><div class="tablewrap"><table><thead><tr><th>Project</th><th class="n">Distance</th><th class="n">Certified</th><th>Level</th></tr></thead><tbody>${listHtml}</tbody></table></div></section>`;
    return { title: 'Projects near you', nav: 'home', html };
  };

  window.BC_CHANGE = window.BC_CHANGE || {};
  const CH = window.BC_CHANGE;
  CH.locarea = el => { const a = AREAS[+el.value]; if (!a) return; STATE.you = { lat: a.lat, lng: a.lng, label: a.label }; window.BC_APP.render(); };
  CH.locradius = el => { STATE.radius = +el.value; window.BC_APP.render(); };
  CH.locphoto = async el => {
    const f = el.files[0]; if (!f) return;
    const ex = E.readExif(await f.arrayBuffer());
    if (!ex || ex.lat == null) { U.toast('This photo has no location saved in it. Turn on location for the camera, or choose an area.'); return; }
    STATE.you = { lat: ex.lat, lng: ex.lng, label: 'your photo\'s location' };
    window.BC_APP.render();
    U.toast('Location read from the photo: ' + ex.lat.toFixed(4) + ', ' + ex.lng.toFixed(4));
  };
  ACT.mappick = (el, ev) => {
    if (ev.target.closest('.pin')) return;
    const b = JSON.parse(el.dataset.bounds);
    const r = el.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width * b.W, y = (ev.clientY - r.top) / r.height * b.H;
    const lng = b.minLng + x / b.W * (b.maxLng - b.minLng), lat = b.minLat + (b.H - y) / b.H * (b.maxLat - b.minLat);
    STATE.you = { lat, lng, label: 'the point you chose' };
    window.BC_APP.render();
  };

  // ---------- Public project page (what a QR scan opens) ----------
  V.project = function (id) {
    if (STATE.recView == null) STATE.recView = window.THREE ? '3d' : 'draw'; // the 3D model leads when it can run
    const p = project(id);
    if (!p) return { title: 'Not found', html: '<div class="panel"><h2>No project with code ' + esc(id) + '</h2><p class="muted">Check the code on the site board, or <a href="#explore">search near you</a>.</p></div>' };
    const r = record(p);
    const sel = STATE.elevSel && STATE.elevSel.project === p.id ? STATE.elevSel.stage : null;
    const cur = r.stages.find(s => s.state === 'current');
    const t = p.team;
    const people = [['Contractor', t.contractor], ['Architect', t.architect], ['Structural engineer', t.engineer], ['Electrician', t.electrician], ['Quantity surveyor', t.surveyor]];
    const notices = (STATE.notices[p.id] || []).slice();
    if (p.flag) notices.push({ kind: 'bad', text: p.flag });
    if (p.nearDone && r.sc.pct < 50) notices.push({ kind: 'warn', text: 'Near completion but under 50% certified. The assembly has been alerted and a remote check is proposed.' });
    const mats = D.MATERIALS.filter(m => m.project === p.id);
    const insp = [];
    r.stages.forEach(st => st.items.forEach(it => { if ((it.kind === 'inspection' || it.kind === 'test') && it.status !== 'upcoming') insp.push({ st, it }); }));
    insp.sort((a, b) => (b.it.date || '').localeCompare(a.it.date || ''));
    const plans = p.id === 'SP-ACC-0151' ? D.PLANS.concat(STATE.revisions) : [];
    const selStage = sel ? r.stages.find(s => s.id === sel) : null;

    const html = `
      <div class="pagehead">
        <div>
          <div class="row small muted"><span class="code">${p.id}</span><span>${esc(p.type)}</span><span>${esc(p.area)}</span></div>
          <h1 style="margin-top:6px">${esc(p.name)}</h1>
          <p>${p.stageNow === 'complete' ? 'Completed ' + fmtDate(p.completed) + '.' : 'Under construction since ' + fmtDate(p.start) + '. Now at: ' + esc(cur ? cur.name : '') + '.'} ${p.floors} storey${p.floors > 1 ? 's' : ''}. Permit <span class="code">${esc(p.permit)}</span> <span class="sim">register check simulated</span></p>
        </div>
        <div class="row">${ring(r.sc.pct, r.sc.level, 128)}<div class="stack" style="gap:6px">${levelChip(r.sc.level)}<span class="small muted">${r.sc.pending}% awaiting review<br>${r.sc.gaps}% missing or failed</span>${p.certificate ? '<a class="btn sm good" href="#cert-' + p.id + '">View certificate</a>' : (window.BC_SIGN && window.BC_SIGN.flowFor(p)) ? '<a class="btn sm" href="#cert-' + p.id + '">Certificate: being signed</a>' : ''}</div></div>
      </div>
      <div class="photo-banner"><img src="${U.photoFor(p)}" alt="${esc(p.name)} under construction (AI illustration)" width="1280" height="720" decoding="async"><span>${esc(p.type)} · AI illustration, not a photo of this site</span></div>
      ${notices.map(n => '<div class="notice ' + (n.kind === 'bad' ? 'bad' : '') + '"><div><b>' + (n.kind === 'bad' ? 'Notice' : 'Alert') + '</b> ' + esc(n.text) + (n.date ? ' <span class="muted small">' + fmtDate(n.date) + '</span>' : '') + '</div></div>').join('')}
      <div class="grid g-side">
        <section class="panel">
          <div class="panel-head"><h2>Building record by level</h2><div class="tabs" role="group" aria-label="View"><button data-act="recview" data-v="draw" aria-pressed="${STATE.recView !== '3d'}">Drawing</button><button data-act="recview" data-v="3d" aria-pressed="${STATE.recView === '3d'}">3D model</button></div></div>
          ${STATE.recView === '3d' ? window.BC_3D.html(r) : '<div class="elev">' + U.elevation(r, sel) + '</div>'}
          <div class="row spread" style="margin-top:8px">${U.legend()}<span class="small muted">Select a level to see its checks.</span></div>
          ${selStage ? stageDetail(selStage) : ''}
        </section>
        <aside class="stack">
          <section class="panel" data-tier="client">
            <h3>Who is building it</h3>
            <ul class="items">${people.map(([role, pid]) => {
              const x = pro(pid);
              return '<li><div><div class="small muted">' + role + '</div>' + (x ? '<b>' + esc(role === 'Electrician' ? x.name.split(' ')[0] + ' ' + x.name.split(' ').slice(-1)[0][0] + '.' : x.name) + '</b><div class="small muted">' + esc(x.firm !== x.name ? x.firm : x.body) + ' · <span class="code">' + esc(x.reg) + '</span></div>' : '<span class="muted">Not assigned</span>') + '</div>' +
                (x ? '<div class="stack" style="gap:4px;justify-items:end">' + chip('verified', 'Registered') + '<button class="btn sm" data-act="contact" data-pro="' + x.id + '">Contact</button></div>' : chip('missing', 'Missing')) + '</li>';
            }).join('')}</ul>
            <p class="small muted" style="margin-top:8px">Licences are checked with the issuing body <span class="sim">simulated</span>. Owner details and full drawings stay private.</p>
          </section>
          <section class="panel">
            <h3>Workers on site</h3>
            <p>${p.workers ? '<b class="num">' + p.workers + '</b> registered on the latest daily log' : 'No active site team'}</p>
          </section>
          <section class="panel stack">
            <h3>See something wrong?</h3>
            <p class="small muted">Work after a stop order, missing props, a crack, an extra floor. Send a photo to the assembly desk.</p>
            <button class="btn" data-act="report" data-id="${p.id}">Report a concern</button>
          </section>
        </aside>
      </div>
      <section class="panel" data-tier="client">
        <div class="panel-head"><h2>Materials used</h2><span class="small muted">${mats.length ? 'Each delivery needs photos and an invoice that match' : 'Detailed delivery records are shown for the sample house SP-ACC-0151'}</span></div>
        ${mats.length ? `<div class="tablewrap"><table><thead><tr><th>Level</th><th>Material</th><th>Brand and size</th><th>Proof</th><th>Certification</th><th>Status</th></tr></thead><tbody>
          ${mats.map(m => { const st = r.stages.find(s => s.id === m.stage); return `<tr data-act="matdetail" data-id="${m.id}" tabindex="0"><td>${esc(st ? st.level : '')}</td><td><b>${esc(m.cat)}</b><div class="small muted">${esc(m.qty)}</div></td><td>${esc(m.brand)}<div class="small muted">${esc(m.spec)}</div></td>
            <td class="small">${m.photos} photo${m.photos === 1 ? '' : 's'}, invoice ${esc(m.invoice)}<div>${m.checks.invoice === 'match' ? chip('verified', 'Invoice matches photos') : m.checks.invoice === 'gap' ? chip('failed', 'Quantity gap') : chip('pending', 'Not yet matched')}</div></td>
            <td class="small">${esc(m.cert)}</td><td>${chip(m.status)}</td></tr>`; }).join('')}
        </tbody></table></div>` : materialSummary(r)}
      </section>
      ${V.projectPurchases ? '<div data-tier="premium"><h2 class="sr-only">Purchases and contracts</h2>' + V.projectPurchases(p.id) + '</div>' : ''}
      <div class="grid g2">
        <section class="panel" data-tier="client">
          <h2>Inspection and test record</h2>
          <ul class="items">${insp.slice(0, 10).map(({ st, it }) => `<li data-act="itemdetail" data-p="${p.id}" data-item="${it.id}" tabindex="0"><div><b>${esc(it.name)}</b><div class="small muted">${esc(st.name)}</div></div><div>${chip(it.status)}</div><div class="meta">${it.date ? fmtDate(it.date) + ' · ' : ''}${esc(it.by || (it.status === 'missing' ? 'No inspection booked' : ''))}${it.note ? ' · ' + esc(it.note) : ''}</div></li>`).join('') || '<li class="muted">No inspections yet.</li>'}</ul>
        </section>
        <section class="panel" data-tier="premium">
          <h2>Plans and changes</h2>
          ${plans.length ? '<ul class="items">' + plans.map(pl => '<li data-act="plandetail" data-v="' + pl.v + '" tabindex="0"><div><b>Version ' + pl.v + ': ' + esc(pl.title) + '</b><div class="small muted">' + fmtDate(pl.date) + ' · ' + esc(pl.by) + '</div></div><div>' + chip(pl.pending ? 'pending' : 'verified', pl.pending ? 'Pending' : 'Approved') + '</div><div class="meta">' + esc(pl.status) + '</div></li>').join('') + '</ul><p class="small muted" style="margin-top:8px">Drawings themselves are private. The public sees that an approved plan is on file and every change to it.</p>'
            : '<p>' + (r.stages[0].items[1].status === 'verified' ? 'Approved drawings are on file. ' : 'Approved drawings are not yet on file. ') + '<span class="muted">The change history is shown for the sample house SP-ACC-0151.</span></p>'}
        </section>
      </div>`;
    return { title: p.name + ' ' + p.id, nav: 'home', html };
  };

  function materialSummary(r) {
    const rows = [];
    r.stages.forEach(st => st.items.forEach(it => { if (it.kind === 'material' && it.status !== 'upcoming') rows.push({ st, it }); }));
    if (!rows.length) return '<p class="muted">No materials recorded yet.</p>';
    return '<ul class="items">' + rows.map(({ st, it }) => '<li><div><b>' + esc(it.name) + '</b><div class="small muted">' + esc(st.level) + '</div></div><div>' + chip(it.status) + '</div></li>').join('') + '</ul>';
  }

  function stageDetail(st) {
    const pid = (STATE.elevSel && STATE.elevSel.project) || 'SP-ACC-0151';
    return `<div style="margin-top:14px"><h3>${esc(st.name)}</h3><ul class="items">${st.items.map(it => `<li data-act="itemdetail" data-p="${pid}" data-item="${it.id}" tabindex="0"><div>${esc(it.name)}${it.critical ? ' <span class="small" style="color:var(--laterite);font-weight:600">critical</span>' : ''}</div><div>${chip(it.status)}</div>${it.by || it.note ? '<div class="meta">' + (it.date ? fmtDate(it.date) + ' · ' : '') + esc(it.by || '') + (it.note ? ' · ' + esc(it.note) : '') + '</div>' : ''}</li>`).join('')}</ul></div>`;
  }
  V.stageDetail = stageDetail;

  ACT.recview = el => { STATE.recView = el.dataset.v; window.BC_APP.render(); };
  ACT.elev = el => {
    const pid = (location.hash.match(/^#p-(.+)$/) || [])[1] || 'SP-ACC-0151';
    STATE.elevSel = { project: pid, stage: el.dataset.stage };
    window.BC_APP.render();
  };

  ACT.contact = el => {
    const x = pro(el.dataset.pro);
    U.modal(`<h3>Contact ${esc(x.name)}</h3><p class="muted small">${esc(x.role)} · ${esc(x.firm)} · <span class="code">${esc(x.reg)}</span></p>
      <label class="field" for="msg-body">Your message<textarea id="msg-body">Hello, I saw your work on SiteProve and would like to discuss a project.</textarea></label>
      <p class="small">Phone (sample): <b>${esc(x.phone)}</b></p>
      <p class="small muted">In the live version this message goes through SiteProve so your number stays private until you choose to share it. <span class="sim">sending simulated</span></p>
      <div class="row spread"><a href="#pro-${x.id}" data-act="closemodal">View profile</a><div class="row"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="sendmsg">Send message</button></div></div>`);
  };
  ACT.sendmsg = () => { U.closeModal(); U.toast('Message saved for this demo. Nothing was sent.'); };

  ACT.report = el => {
    U.modal(`<h3>Report a concern</h3><p class="muted small">Project <span class="code">${esc(el.dataset.id)}</span>. Your report goes to the assembly desk and the panel engineer.</p>
      <label class="field" for="rep-kind">What did you see?<select id="rep-kind"><option>Work going on after a stop order</option><option>Missing or weak props under a slab</option><option>Cracks or sagging</option><option>Extra floor being added</option><option>People living in the building during construction</option><option>Building on a road reserve or drain</option><option>Building in a waterway or flood area</option><option>Land or boundary dispute</option><option>Fake or uncertified materials on site</option><option>Fire risk</option><option>Engineer not registered or signing falsely</option><option>Illegal quarry or sand winning</option><option>Environmental problem (dust, dumping, noise)</option><option>Something else</option></select></label>
      <label class="field" for="rep-note">Details<textarea id="rep-note" placeholder="What, where and when"></textarea></label>
      ${U.uploader({ id: 'rep', label: 'Add a photo or video', hint: 'Optional. Your location is read from the photo.', kind: 'media' })}
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="sendreport" data-id="${esc(el.dataset.id)}">Send report</button></div>`);
  };
  ACT.sendreport = el => {
    STATE.reports.push({ by: STATE.user ? STATE.user.name : 'Member of the public', project: el.dataset.id, kind: document.getElementById('rep-kind').value, note: document.getElementById('rep-note').value, date: U.TODAY, files: U.picked('rep').map(f => f.name) });
    U.clearPicked('rep');
    U.closeModal();
    U.toast('Report sent to the assembly desk. It now appears in their queue.');
  };

  // ---------- Certificate ----------
  V.cert = function (id) {
    const p = project(id);
    if (!p) return { title: 'Not found', html: '<div class="panel">No project ' + esc(id) + '.</div>' };
    const r = record(p);
    const items = r.stages.reduce((a, s) => a + s.items.length, 0);
    const ver = r.stages.reduce((a, s) => a + s.items.filter(i => i.status === 'verified').length, 0);
    const t = p.team;
    if (!p.certificate) {
      return { title: 'Certificate', nav: 'home', html: `<div class="panel stack"><h1>No certificate yet</h1><p class="muted">The SiteProve certificate is issued when a project is complete and the final inspection is signed. ${esc(p.name)} (${p.id}) is ${r.sc.pct}% certified so far.</p><a href="#p-${p.id}">Back to the project record</a></div>` };
    }
    const html = `
      <div class="cert">
        <h1>SiteProve Completion Certificate</h1>
        <p class="sub">Certificate <span class="code">${esc(p.certificate)}</span> · issued ${fmtDate(p.completed)}</p>
        <div class="big">${r.sc.pct}%</div>
        <p class="sub">${esc(r.sc.level.name)}: ${ver} of ${items} stage checks, materials checks and tests verified</p>
        <div class="grid g2" style="margin-top:24px">
          <dl class="small" style="margin:0;display:grid;grid-template-columns:auto 1fr;gap:4px 14px">
            <dt class="muted">Building</dt><dd style="margin:0">${esc(p.name)}, ${esc(p.area)}</dd>
            <dt class="muted">Project code</dt><dd style="margin:0" class="code">${p.id}</dd>
            <dt class="muted">Permit</dt><dd style="margin:0" class="code">${esc(p.permit)}</dd>
            <dt class="muted">Built</dt><dd style="margin:0">${fmtDate(p.start)} to ${fmtDate(p.completed)}</dd>
          </dl>
          <dl class="small" style="margin:0;display:grid;grid-template-columns:auto 1fr;gap:4px 14px">
            <dt class="muted">Contractor</dt><dd style="margin:0">${esc(pro(t.contractor).name)}</dd>
            <dt class="muted">Architect</dt><dd style="margin:0">${esc(pro(t.architect).name)}</dd>
            <dt class="muted">Engineer</dt><dd style="margin:0">${esc(pro(t.engineer).name)}</dd>
            <dt class="muted">Electrician</dt><dd style="margin:0">${esc(pro(t.electrician).name)}</dd>
          </dl>
        </div>
        <div class="sigs">
          <div class="sig">${esc(pro(t.engineer).name)}<br><span class="muted code">${esc(pro(t.engineer).reg)}</span><br>Final structural inspection</div>
          <div class="sig">SiteProve panel review<br><span class="muted">Evidence and records audit</span></div>
          <div class="sig">Assembly endorsement<br><span class="muted">Pilot, not an official document</span></div>
        </div>
        <p class="small muted" style="margin-top:24px;text-align:center">Insurers, banks and buyers can confirm this certificate by its number on SiteProve. Prototype: sample certificate, not a legal document.</p>
      </div>
      <div class="panel row spread"><span>Check another certificate number</span><div class="row"><input id="cert-q" type="text" placeholder="SPC-2026-00031" style="width:200px" aria-label="Certificate number"><button class="btn" data-act="certcheck">Check</button></div></div>`;
    return { title: 'Certificate ' + p.certificate, nav: 'home', html };
  };
  ACT.certcheck = () => {
    const v = (document.getElementById('cert-q').value || '').trim().toUpperCase();
    const p = D.PROJECTS.find(x => x.certificate === v);
    U.toast(p ? 'Valid: ' + v + ' belongs to ' + p.name + ', ' + p.area + '.' : 'No certificate with number ' + (v || '(empty)') + '. It may be fake or mistyped.');
  };

  // ---------- Professionals register ----------
  V.pros = function () {
    const role = STATE.proRole || 'All';
    const roles = ['All', ...new Set(D.PROS.map(x => x.role))];
    const recs = allRecords();
    const list = D.PROS.filter(x => role === 'All' || x.role === role).map(x => {
      const on = recs.filter(r => Object.values(r.p.team).includes(x.id));
      const avg = on.length ? Math.round(on.reduce((a, r) => a + r.sc.pct, 0) / on.length) : null;
      return { x, on, avg };
    }).sort((a, b) => (b.avg || 0) - (a.avg || 0));
    const html = `
      <div class="pagehead"><div><h1>Professionals</h1><p>Architects, engineers, electricians, surveyors and contractors registered on SiteProve. The average shows how well their projects are certified, so good work brings new clients.</p></div>
      <div class="row" role="group" aria-label="Filter by role"><a class="btn sm" href="#companies">Companies and teams</a><a class="btn sm" href="#vendors">Material vendors</a><a class="btn sm" href="#workers">Certified workers</a>${roles.map(r => '<button class="btn sm' + (r === role ? ' primary' : '') + '" data-act="prorole" data-role="' + esc(r) + '">' + esc(r) + '</button>').join('')}</div></div>
      <section class="panel"><div class="tablewrap"><table><thead><tr><th>Name</th><th>Role</th><th>Registration</th><th class="n">Projects</th><th class="n">Average certified</th><th></th></tr></thead><tbody>
      ${list.map(({ x, on, avg }) => `<tr><td><b><a href="#pro-${x.id}">${esc(x.name)}</a></b><div class="small muted">${esc(x.firm)}, ${esc(x.area)}</div></td><td>${esc(x.role)}</td><td><span class="code">${esc(x.reg)}</span><div class="small muted">${esc(x.body)}</div></td><td class="n num">${on.length}</td><td class="n num">${avg == null ? '' : '<b>' + avg + '%</b>'}</td><td>${chip('verified', 'Licence checked')}</td></tr>`).join('')}
      </tbody></table></div><p class="small muted" style="margin-top:10px">Registration numbers are samples. Licence checks with the issuing bodies are simulated.</p></section>`;
    return { title: 'Professionals', nav: 'pros', html };
  };
  ACT.prorole = el => { STATE.proRole = el.dataset.role; window.BC_APP.render(); };

  V.pro = function (id) {
    const x = pro(id);
    if (!x) return { title: 'Not found', html: '<div class="panel">No professional with that id.</div>' };
    const recs = allRecords().filter(r => Object.values(r.p.team).includes(x.id));
    const html = `
      <div class="pagehead"><div><div class="small muted">${esc(x.role)}</div><h1>${esc(x.name)}</h1><p>${esc(x.firm)}, ${esc(x.area)}. Registered with ${esc(x.body)} as <span class="code">${esc(x.reg)}</span> <span class="sim">check simulated</span></p></div>
      <button class="btn primary" data-act="contact" data-pro="${x.id}">Contact</button></div>
      <section class="panel"><h2>Projects on SiteProve</h2><div class="tablewrap"><table><thead><tr><th>Project</th><th>Area</th><th class="n">Certified</th><th>Level</th></tr></thead><tbody>
      ${recs.map(r => '<tr class="click" data-act="openproject" data-id="' + r.p.id + '" tabindex="0"><td><b>' + esc(r.p.name) + '</b><div class="small muted code">' + r.p.id + '</div></td><td>' + esc(r.p.area) + '</td><td class="n num"><b>' + r.sc.pct + '%</b></td><td>' + levelChip(r.sc.level) + '</td></tr>').join('') || '<tr><td colspan="4" class="muted">No projects yet.</td></tr>'}
      </tbody></table></div></section>`;
    return { title: x.name, nav: 'pros', html };
  };

  // ---------- How scoring works ----------
  V.rules = function () {
    const st = D.stageTemplate(3);
    const html = `
      <div class="pagehead"><div><h1>How the certification score works</h1><p>Draft rules for discussion with engineers and the assembly. Only checks that a registered engineer, a lab or a verified record has confirmed count as certified. Evidence that is waiting for review is shown, but does not count.</p></div></div>
      <div class="grid g2">
        <section class="panel">
          <h2>What the score is made of</h2>
          <div class="tablewrap"><table><thead><tr><th>Part of the record</th><th class="n">Share of score</th></tr></thead><tbody>
          ${Object.values(D.CATEGORIES).map(c => '<tr><td>' + esc(c.name) + '</td><td class="n num">' + c.weight + '%</td></tr>').join('')}
          </tbody></table></div>
          <p class="small muted" style="margin-top:10px">Inside each part, every check that is due counts equally. During construction the score covers only work done so far, so a new project can be 100% at foundation stage.</p>
        </section>
        <section class="panel">
          <h2>Levels</h2>
          <ul class="items">
            <li><div>${levelChip(S.level(100))}</div><div class="num">100%</div><div class="meta">Every due check verified. Completed projects receive the SiteProve certificate and award mark.</div></li>
            <li><div>${levelChip(S.level(85))}</div><div class="num">80 to 99%</div></li>
            <li><div>${levelChip(S.level(60))}</div><div class="num">50 to 79%</div></li>
            <li><div>${levelChip(S.level(10))}</div><div class="num">under 50%</div><div class="meta">Near completion, this triggers a remote check: drone survey, agent visit, or a site camera for one or two days. Unanswered items lead to a query and a charge.</div></li>
          </ul>
        </section>
      </div>
      <section class="panel">
        <h2>Stage checks for a three-storey building</h2>
        <p class="muted small" style="margin-bottom:10px">Items marked critical are hold points. The next stage shows as uncertified until they are signed.</p>
        <div class="grid g3">${st.map(s => '<div><h4>' + esc(s.name) + '</h4><ul class="items">' + s.items.map(it => '<li><div class="small">' + esc(it.name) + (it.critical ? ' <span style="color:var(--laterite);font-weight:600">critical</span>' : '') + '</div></li>').join('') + '</ul></div>').join('')}</div>
      </section>
      <section class="panel">
        <h2>How photos are checked</h2>
        <ul class="items">
          <li><div><b>Same picture used before</b><div class="small muted">Every photo gets a fingerprint. A match with any earlier photo is flagged, even if it was resized.</div></div><div>${chip('verified', 'Live now')}</div></li>
          <li><div><b>Capture time, location and camera</b><div class="small muted">Read from inside the photo. Old, far away, missing or edited photos are flagged.</div></div><div>${chip('verified', 'Live now')}</div></li>
          <li><div><b>Screenshots</b><div class="small muted">Screen sizes with no camera details are flagged.</div></div><div>${chip('verified', 'Live now')}</div></li>
          <li><div><b>One-time code in the picture</b><div class="small muted">The engineer can ask for a fresh photo with a code written on paper. The AI review checks the code is visible.</div></div><div>${chip('verified', 'Live now')}</div></li>
          <li><div><b>AI review</b><div class="small muted">Reads brand and size marks, counts bundles or coils, and compares them with the claim and the invoice.</div></div><div>${chip('pending', 'Needs permission')}</div></li>
          <li><div><b>Capture only through the app</b><div class="small muted">The phone app will sign each photo when it is taken, so files from the gallery cannot be passed off as new.</div></div><div>${chip('upcoming', 'Phone app')}</div></li>
        </ul>
      </section>
      <section class="panel">
        <h2>What is simulated in this prototype</h2>
        <p class="muted">Licence lookups, the permit register, the levy and fees, scratch-code checks on cement and rods, messages to professionals, and drone or agent bookings. The sample projects, people, brands and numbers are examples. The rebar tolerance (4.5%) is set for the prototype and must be confirmed against Ghana's rod standard GS 788.</p>
      </section>`;
    return { title: 'How scoring works', nav: 'rules', html };
  };
})();
