/* SiteProve prototype: the site team workspace for one project (contractor, site agent, electrician). */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE, U = window.BC_UI, E = window.BC_EVIDENCE;
  const { esc, fmtDate, chip, levelChip, ring, record, project, pro, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};
  const PID = 'SP-ACC-0151';

  const TABS = [
    ['overview', 'Overview'], ['stages', 'Stages and inspections'], ['materials', 'Materials and deliveries'],
    ['photos', 'Photo check'], ['daily', 'Daily photos'], ['lab', 'Lab samples'], ['plans', 'Plans and revisions'], ['remote', 'Remote checks and visits'], ['team', 'Team and workers']
  ];

  function shell(tab, inner, r) {
    const open = r.stages.reduce((a, s) => a + s.items.filter(i => i.status === 'missing' || i.status === 'failed').length, 0);
    return `
      <div class="pagehead">
        <div><div class="small muted">Site workspace · <span class="code">${PID}</span> · ${esc(pro(r.p.team.contractor).name)}</div><h1>${esc(r.p.name)}, ${esc(r.p.area)}</h1></div>
        <div class="row"><a class="btn" href="#p-${PID}">See the public page</a></div>
      </div>
      <div class="grid g-side-l">
        <nav class="sidenav" aria-label="Site workspace">${TABS.map(([k, n]) => '<a href="#site-' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + n + (k === 'stages' && open ? '<span class="count">' + open + '</span>' : '') + '</a>').join('')}</nav>
        <div class="stack" style="gap:20px">${inner}</div>
      </div>`;
  }

  // ---------- Overview ----------
  function overview(r) {
    const due = [];
    r.stages.forEach(st => st.items.forEach(it => { if (it.status === 'missing' || it.status === 'failed') due.push({ st, it }); }));
    const pend = [];
    r.stages.forEach(st => st.items.forEach(it => { if (it.status === 'pending') pend.push({ st, it }); }));
    const labs = STATE.lab.filter(l => l.project === PID && l.result == null);
    const wk = D.HEADCOUNT.slice(-7).reduce((a, b) => a + b, 0);
    return `
      <div class="grid g2">
        <section class="panel row" style="gap:20px;align-items:center">
          ${ring(r.sc.pct, r.sc.level, 140)}
          <div class="stack" style="gap:8px;flex:1;min-width:200px">
            ${levelChip(r.sc.level)}
            ${U.scoreBar(r.sc)}
            <div class="small"><b class="num">${r.sc.pct}%</b> certified · <b class="num">${r.sc.pending}%</b> waiting for review · <b class="num">${r.sc.gaps}%</b> missing or failed</div>
            <div class="small muted">Building progress about ${r.prog}%. Clearing the items waiting for review would take the score to ${Math.min(100, r.sc.pct + r.sc.pending)}%.</div>
          </div>
        </section>
        <section class="panel"><h3>Score by part of the record</h3>${U.catBars(r.sc)}</section>
      </div>
      <div class="grid g2">
        <section class="panel">
          <div class="panel-head"><h3>Needs action</h3><a class="small" href="#site-stages">All stages</a></div>
          <ul class="items">${due.map(({ st, it }) => `<li data-act="itemdetail" data-p="${PID}" data-item="${it.id}" tabindex="0"><div><b>${esc(it.name)}</b><div class="small muted">${esc(st.name)}</div></div><div>${chip(it.status)}</div><div class="meta">${actionFor(it)}</div></li>`).join('') || '<li class="muted">Nothing missing. Well done.</li>'}</ul>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Waiting for others</h3></div>
          <ul class="items">${pend.map(({ st, it }) => `<li data-act="itemdetail" data-p="${PID}" data-item="${it.id}" tabindex="0"><div><b>${esc(it.name)}</b><div class="small muted">${esc(st.name)}${it.by ? ' · ' + esc(it.by) : ''}</div></div><div>${chip('pending')}</div></li>`).join('')}
          ${labs.map(l => { const exp = S.addWorkingDays(l.sent, S.TURNAROUND[l.service]); const left = U.daysBetween(TODAY, exp); return `<li><div><b>Lab: ${esc(l.element)}</b><div class="small muted">${esc(l.lab)}, ${l.service.toLowerCase()} service</div></div><div class="small num">${left >= 0 ? 'due in ' + left + ' days' : 'overdue ' + (-left) + ' days'}</div></li>`; }).join('')}</ul>
        </section>
      </div>
      <div class="grid g2">
        <section class="panel">
          <div class="panel-head"><h3>Workers on site</h3><a class="small" href="#site-team">Daily log</a></div>
          ${U.headcountChart(D.HEADCOUNT)}
          <p class="small muted" style="margin-top:6px">${wk} worker-days in the last 7 days. ${r.p.workers} people registered on the project.</p>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Your site board</h3><span class="small muted">Updates itself as checks are verified</span></div>
          ${U.board(r)}
        </section>
      </div>`;
  }

  function actionFor(it) {
    if (it.id === 'el-video') return '<a class="btn sm primary" href="#site-team">Add wiring video</a>';
    if (it.kind === 'inspection') return '<button class="btn sm primary" data-act="bookinsp" data-item="' + it.id + '">Request inspection</button>';
    if (it.kind === 'material') return '<a class="btn sm" href="#site-materials">Record delivery</a>';
    if (it.kind === 'test') return '<a class="btn sm" href="#site-lab">Log a lab sample</a>';
    return '<button class="btn sm" data-act="uploaddoc" data-item="' + it.id + '">Upload document</button>';
  }

  ACT.bookinsp = el => {
    const r = record(project(PID));
    let item;
    r.stages.forEach(st => st.items.forEach(it => { if (it.id === el.dataset.item) item = { st, it }; }));
    U.modal(`<h3>Request inspection</h3><p><b>${esc(item.it.name)}</b><br><span class="muted small">${esc(item.st.name)}</span></p>
      <label class="field" for="insp-when">Ready from<input id="insp-when" type="date" value="2026-11-24"></label>
      <label class="field" for="insp-mode">How<select id="insp-mode"><option>Panel engineer visits site</option><option>Remote review: site agent streams a video walk-through</option></select></label>
      <p class="small muted">Your engineer, ${esc(pro(project(PID).team.engineer).name)}, gets a WhatsApp alert. Work on this element should wait for the sign-off.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="bookgo" data-item="${item.it.id}">Send request</button></div>`);
  };
  ACT.bookgo = el => {
    const id = el.dataset.item;
    STATE.over[PID] = STATE.over[PID] || {};
    STATE.over[PID][id] = { status: 'pending', s: 'pending', by: 'Inspection requested for ' + fmtDate(document.getElementById('insp-when').value), date: TODAY };
    STATE.queue.push({ type: 'inspection', project: PID, item: id, when: document.getElementById('insp-when').value, mode: document.getElementById('insp-mode').value });
    U.closeModal(); U.toast('Inspection requested. It is now in the engineer\'s queue.');
    window.BC_APP.render();
  };
  ACT.uploaddoc = el => {
    STATE.over[PID] = STATE.over[PID] || {};
    STATE.over[PID][el.dataset.item] = { status: 'pending', s: 'pending', by: 'Document uploaded, waiting for review', date: TODAY };
    STATE.queue.push({ type: 'document', project: PID, item: el.dataset.item });
    U.toast('Document recorded and sent for review.');
    window.BC_APP.render();
  };

  // ---------- Stages ----------
  function stages(r) {
    return `<section class="panel"><div class="panel-head"><h2>Stages and hold points</h2><span class="small muted">Critical items must be signed before the next stage counts</span></div>
      ${r.stages.map((st, i) => {
        const items = st.items;
        const n = items.length, v = items.filter(x => x.status === 'verified').length, w = items.filter(x => x.status === 'pending').length, b = items.filter(x => x.status === 'failed' || x.status === 'missing').length;
        return `<details class="stage" data-state="${st.state}" ${st.state === 'current' ? 'open' : ''}><summary><span class="idx">${i + 1}</span><span><b>${esc(st.name)}</b><div class="bar" style="margin-top:6px;max-width:320px"><i class="g" style="width:${100 * v / n}%"></i><i class="w" style="width:${100 * w / n}%"></i><i class="b" style="width:${100 * b / n}%"></i></div></span><span class="small muted num">${v}/${n} verified</span></summary>
          <div class="body"><ul class="items">${items.map(it => `<li data-act="itemdetail" data-p="${PID}" data-item="${it.id}" tabindex="0"><div>${esc(it.name)}${it.critical ? ' <span class="small" style="color:var(--laterite);font-weight:600">critical</span>' : ''}</div><div>${chip(it.status)}</div><div class="meta">${it.date ? fmtDate(it.date) + ' · ' : ''}${esc(it.by || '')}${it.note ? ' · ' + esc(it.note) : ''}${(it.status === 'missing' || it.status === 'failed') ? ' ' + actionFor(it) : ''}</div></li>`).join('')}</ul></div></details>`;
      }).join('')}</section>
      <section class="panel"><div class="panel-head"><h3>Building record</h3>${U.legend()}</div><div class="elev">${U.elevation(r, null)}</div></section>`;
  }

  // ---------- Materials ----------
  function materials(r) {
    const mats = D.MATERIALS.filter(m => m.project === PID);
    const w = STATE.weigh;
    const last = STATE.lastWeigh;
    return `
      <section class="panel">
        <div class="panel-head"><h2>Deliveries</h2><button class="btn primary" data-act="newdelivery">Record a delivery</button></div>
        <div class="tablewrap"><table><thead><tr><th>Material</th><th>Brand and size</th><th>Supplier and invoice</th><th>Checks</th><th>Status</th></tr></thead><tbody>
        ${mats.map(m => `<tr data-act="matdetail" data-id="${m.id}" tabindex="0"><td><b>${esc(m.cat)}</b><div class="small muted">${esc(m.qty)} · ${esc((r.stages.find(s => s.id === m.stage) || {}).level || '')}</div></td>
          <td>${esc(m.brand)}<div class="small muted">${esc(m.spec)}</div></td>
          <td>${esc(m.supplier)}<div class="small muted code">${esc(m.invoice)} · ${esc(m.invoiceQty)}</div></td>
          <td class="small"><div>Photos: ${m.photos ? m.photos + ', ' + (m.checks.live === 'pass' ? 'live checks passed' : 'checks pending') : '<b style="color:var(--bad)">none yet</b>'}</div><div>Invoice: ${m.checks.invoice === 'match' ? 'matches photos' : m.checks.invoice === 'gap' ? '<b style="color:var(--bad)">quantity gap</b>' : 'uploaded'}</div>${m.checks.ai ? '<div class="muted">AI: ' + esc(m.checks.ai) + '</div>' : ''}${m.checks.weigh ? '<div>Weigh check: ' + esc(m.checks.weigh) + '</div>' : ''}</td>
          <td>${chip(m.status)}</td></tr>`).join('')}
        ${STATE.uploads.filter(u => u.project === PID && u.delivery).map(u => `<tr><td><b>${esc(u.delivery.cat)}</b><div class="small muted">${esc(u.delivery.qty)}</div></td><td>${esc(u.delivery.brand)}<div class="small muted">${esc(u.delivery.spec)}</div></td><td>${esc(u.delivery.supplier)}<div class="small muted code">${esc(u.delivery.invoice)} · ${esc(u.delivery.invoiceQty)}</div></td><td class="small">Photo check: <span class="verdict ${u.verdict}">${u.verdict === 'pass' ? 'passed' : u.verdict === 'review' ? 'needs review' : 'failed'}</span>${u.ai && u.ai.shows ? '<div class="muted">AI: ' + esc(u.ai.shows) + '</div>' : ''}</td><td>${chip(u.verdict === 'fail' ? 'failed' : 'pending')}</td></tr>`).join('')}
        </tbody></table></div>
      </section>
      <div class="grid g2">
        <section class="panel stack">
          <h3>Rebar weigh check</h3>
          <p class="small muted">Cut or mark one metre of a rod from each bundle and weigh it on a hook scale. Undersized rods weigh less than the standard mass for their size.</p>
          <div class="form-grid">
            <label class="field" for="wz">Marked size<select id="wz">${[8, 10, 12, 16, 20, 25].map(z => '<option' + (z === 12 ? ' selected' : '') + '>' + z + '</option>').join('')}</select></label>
            <label class="field" for="wl">Length weighed (m)<input id="wl" type="number" step="0.01" value="1.00" min="0.1"></label>
            <label class="field" for="wm">Weight (kg)<input id="wm" type="number" step="0.001" value="0.850" min="0"></label>
          </div>
          <div class="row"><button class="btn primary" data-act="weigh">Check this rod</button></div>
          ${last ? `<div class="notice ${last.pass ? 'good' : 'bad'}"><div><b>${last.pass ? 'Pass' : 'Fail'}: weighs as ${last.d.toFixed(2)} mm</b><div class="small">${last.perM.toFixed(3)} kg per metre against ${last.nominal.toFixed(3)} kg for a ${last.size} mm rod (${last.dev > 0 ? '+' : ''}${last.dev.toFixed(1)}%, allowed ±${last.tol}%).${last.pass ? '' : ' Do not use this bundle. The engineer has been notified.'}</div></div></div>` : ''}
          <div class="tablewrap"><table><thead><tr><th>Date</th><th class="n">Size</th><th class="n">kg per m</th><th class="n">Weighs as</th><th>Result</th></tr></thead><tbody>
          ${w.slice().reverse().map(x => { const c = S.rebar(x.size, x.length, x.mass); return '<tr><td>' + fmtDate(x.date) + '</td><td class="n num">' + x.size + ' mm</td><td class="n num">' + c.perM.toFixed(3) + '</td><td class="n num">' + c.d.toFixed(2) + ' mm</td><td>' + chip(c.pass ? 'verified' : 'failed', c.pass ? 'Pass' : 'Fail') + '</td></tr>'; }).join('')}
          </tbody></table></div>
          <p class="small muted">Standard mass uses 0.00785 kg per mm² per metre. Tolerance of 4.5% is a prototype setting, to confirm against GS 788.</p>
        </section>
        <section class="panel stack">
          <h3>Scratch code on cement and rods</h3>
          <p class="small muted">Where the manufacturer prints a scratch-off code on the bag or bundle tag, the site agent enters it here. SiteProve asks the manufacturer if it is genuine and links the batch to this project.</p>
          <label class="field" for="scratch">Code under the scratch panel<input id="scratch" type="text" placeholder="12 digits" inputmode="numeric" autocomplete="off"></label>
          <div class="row"><button class="btn" data-act="scratch">Check code</button><span class="sim">manufacturer link simulated</span></div>
          <div id="scratch-out"></div>
          <h3 style="margin-top:8px">Suppliers</h3>
          <p class="small muted">Later, registered sellers will record each sale against the project's location, so every bag and bundle bought for this site, by anyone, lands on one record.</p>
        </section>
      </div>`;
  }

  ACT.weigh = () => {
    const size = +document.getElementById('wz').value, len = +document.getElementById('wl').value, mass = +document.getElementById('wm').value;
    if (!(len > 0) || !(mass > 0)) { U.toast('Enter the length and the weight.'); return; }
    const c = S.rebar(size, len, mass);
    STATE.lastWeigh = { ...c, size };
    STATE.weigh.push({ date: TODAY, size, length: len, mass, by: 'Site agent' });
    window.BC_APP.render();
  };
  ACT.scratch = () => {
    const v = (document.getElementById('scratch').value || '').replace(/\s/g, '');
    const out = document.getElementById('scratch-out');
    if (!/^\d{12}$/.test(v)) { out.innerHTML = '<div class="notice"><div>Enter the 12 digits printed under the scratch panel.</div></div>'; return; }
    const genuine = S.hash(v) > 0.25;
    out.innerHTML = genuine ? '<div class="notice good"><div><b>Genuine</b> · batch linked to this project. <span class="sim">simulated answer</span></div></div>' : '<div class="notice bad"><div><b>Not recognised</b> · this code was not issued or was already used. Keep the bag aside and tell the engineer. <span class="sim">simulated answer</span></div></div>';
  };

  ACT.newdelivery = () => {
    const code = STATE.challenge || (STATE.challenge = E.challengeCode());
    U.modal(`<h3>Record a delivery</h3>
      <div class="form-grid">
        <label class="field" for="d-cat">Material<select id="d-cat"><option>Iron rods</option><option>Cement</option><option>Electrical cable</option><option>Sandcrete blocks</option><option>Roofing sheets</option><option>Pipes and fittings</option><option>Tiles</option></select></label>
        <label class="field" for="d-brand">Brand<input id="d-brand" type="text" placeholder="As printed on the product"></label>
        <label class="field" for="d-spec">Size or grade<input id="d-spec" type="text" placeholder="For example Y12, 42.5R, 2.5 mm2"></label>
        <label class="field" for="d-qty">Quantity delivered<input id="d-qty" type="text" placeholder="For example 40 bundles"></label>
        <label class="field" for="d-sup">Supplier<input id="d-sup" type="text"></label>
        <label class="field" for="d-inv">Invoice number and quantity<input id="d-inv" type="text" placeholder="INV-1234, 40 bundles"></label>
      </div>
      <div class="stack" style="gap:6px"><span class="small">For a live photo, write this code on paper and keep it in the picture:</span><span class="challenge">${code}</span></div>
      ${U.uploader({ id: 'dlv', label: 'Delivery photos', hint: 'Show the full stack with brand and size marks readable', kind: 'image', multiple: true })}
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="savedelivery">Check photos and save</button></div>`);
  };
  ACT.savedelivery = async el => {
    const g = id => document.getElementById(id).value.trim();
    const files = U.picked('dlv');
    const inv = g('d-inv');
    const del = { cat: g('d-cat'), brand: g('d-brand') || 'Not given', spec: g('d-spec') || 'Not given', qty: g('d-qty') || 'Not given', supplier: g('d-sup') || 'Not given', invoice: inv.split(',')[0] || 'Not given', invoiceQty: (inv.split(',')[1] || '').trim() || 'Not given' };
    if (!files.length) { U.toast('Add at least one photo of the delivery.'); return; }
    el.disabled = true; el.textContent = 'Checking photos…';
    const claim = del.qty + ' of ' + del.cat + ', brand ' + del.brand + ', ' + del.spec + ', invoice says ' + del.invoiceQty;
    for (const f of files) {
      const res = await runCheck(f, claim, 'delivery: ' + del.cat);
      res.delivery = del;
    }
    STATE.challenge = null;
    U.clearPicked('dlv');
    U.closeModal();
    U.toast('Delivery saved. Photo results are on the Photo check page and in the engineer\'s queue.');
    window.BC_APP.render();
  };

  async function runCheck(file, claim, where) {
    const p = project(PID);
    const res = await E.analyse(file, { lat: p.lat, lng: p.lng }, STATE.known);
    res.project = PID; res.claim = claim; res.where = where; res.date = TODAY; res.challenge = STATE.challenge;
    STATE.known.push({ fp: res.fp, where: where + ' (' + file.name + ')' });
    STATE.uploads.unshift(res);
    STATE.queue.push({ type: 'photo', ref: res });
    res.ai = { running: true };
    E.aiReview(file, claim, STATE.challenge).then(ai => { res.ai = ai; if (/^#site-photos|^#site-materials|^#review/.test(location.hash)) window.BC_APP.render(); });
    return res;
  }

  // ---------- Photo check ----------
  function photos() {
    const code = STATE.challenge || (STATE.challenge = E.challengeCode());
    const list = STATE.uploads.filter(u => u.project === PID);
    return `
      <section class="panel stack">
        <div class="panel-head"><h2>Is this photo live?</h2><span class="small muted">Checks run in your browser. Nothing is uploaded.</span></div>
        <p class="muted">Add any photo to see what SiteProve catches: reused pictures, screenshots, old or edited photos, and photos taken away from the site. Try adding the same photo twice.</p>
        <div class="grid g2">
          <div class="stack">
            <label class="field" for="pc-claim">What should the photo show?<input id="pc-claim" type="text" value="Roofing sheets delivered: 96 sheets, Harmattan Roofing 0.45 mm"></label>
            ${U.uploader({ id: 'pc', label: 'Photos to check', hint: 'Photos straight from the phone camera keep their time and location', kind: 'image', change: 'photocheck', multiple: true })}
          </div>
          <div class="stack" style="align-content:start">
            <span class="small">One-time code for a live photo. Write it on paper and keep it in the shot:</span>
            <span class="challenge">${code}</span>
            <button class="btn sm" data-act="newcode" style="justify-self:start">New code</button>
            <p class="small muted">The AI review checks the code is visible. A downloaded or old picture cannot contain a code made a minute ago.</p>
          </div>
        </div>
      </section>
      <section class="stack">${list.map(evCard).join('') || '<div class="panel muted">No photos checked yet in this visit.</div>'}</section>`;
  }
  ACT.evappeal = el => { U.modal(`<h2>Ask for a review</h2><p class="small muted">Explain why the photo is genuine. The engineer sees your note with the warnings.</p><label class="field" for="ea-w">Why<textarea id="ea-w" rows="3" placeholder="For example: taken on site, the phone had location switched off"></textarea></label><div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="evappealgo" data-fp="${el.dataset.fp}">Send to the engineer</button></div>`); };
  ACT.evappealgo = el => { const w = document.getElementById('ea-w').value.trim(); if (!w) { U.toast('Write why.'); return; } const u = STATE.uploads.find(x => x.fp === el.dataset.fp); if (u) u.appeal = w; if (V.notify) V.notify('pro:pr-eng-1', 'Photo review asked', w, 'review'); U.closeModal(); U.toast('Sent to the engineer.'); window.BC_APP.render(); };
  ACT.newcode = () => { STATE.challenge = E.challengeCode(); window.BC_APP.render(); };
  CH.photocheck = async el => {
    const files = Array.from(el.files || []);
    const claim = document.getElementById('pc-claim').value;
    for (const f of files) {
      try { await runCheck(f, claim, 'photo check'); } catch (e) { U.toast(e.message || 'This file could not be checked.'); }
    }
    window.BC_APP.render();
  };

  function evCard(u) {
    const ai = u.ai || {};
    let aiHtml;
    if (ai.running) aiHtml = '<div class="ai">AI review running…</div>';
    else if (ai.unavailable) aiHtml = '<div class="ai">AI review is off in this view. In the full version, it reads the brand and size marks, counts items and checks the one-time code.</div>';
    else if (ai.error) aiHtml = '<div class="ai">' + esc(ai.error) + '</div>';
    else aiHtml = '<div class="ai"><b>AI review:</b> ' + esc(ai.shows || '') + (ai.matchesClaim ? ' Matches the claim: <b>' + esc(ai.matchesClaim) + '</b>.' : '') + (ai.markings ? ' Marks read: ' + esc(ai.markings) + '.' : '') + (ai.countEstimate ? ' Count: ' + esc(ai.countEstimate) + '.' : '') + (u.challenge ? ' Code ' + esc(u.challenge) + ' visible: <b>' + esc(ai.challengeCodeVisible || 'unclear') + '</b>.' : '') + (ai.looksLikeScreenOrScreenshot === 'yes' ? ' <b>Looks like a photo of a screen.</b>' : '') + (ai.looksLikeStockOrInternetImage === 'yes' ? ' <b>Looks like an internet image.</b>' : '') + (ai.concerns && ai.concerns.length ? '<div>Concerns: ' + ai.concerns.map(esc).join('; ') + '</div>' : '') + '</div>';
    return `<article class="ev"><img src="${u.thumb}" alt="Photo checked: ${esc(u.name)}"><div>
      <div class="row spread"><b>${esc(u.name)}</b><span class="verdict ${u.verdict}">${u.verdict === 'pass' ? 'Passed' : u.verdict === 'review' ? 'Needs review' : 'Failed'}</span></div>
      <div class="small muted" style="margin-bottom:6px">${u.w} x ${u.h} px · ${(u.size / 1024).toFixed(0)} KB · for ${esc(u.where)}</div>
      <ul class="findings">${u.findings.map(f => '<li class="' + f.sev + '"><i></i><span>' + esc(f.text) + '</span></li>').join('')}</ul>${aiHtml}
      ${u.verdict === 'pass' ? '' : u.appeal ? `<p class="small"><b>Review asked:</b> ${esc(u.appeal)}. The engineer decides; it does not count until then.</p>` : V.nextBox ? V.nextBox({ tone: u.verdict === 'fail' ? 'bad' : 'warn', title: u.verdict === 'fail' ? 'This photo does not count toward the score' : 'This photo counts only after the engineer approves it',
        lines: [u.verdict === 'fail' ? 'Retake it on site with location on, and keep today\u2019s code in the shot.' : 'The engineer sees the warnings above before deciding.'],
        actions: [`<button class="btn sm" data-act="newcode">Get a new code</button>`, `<button class="btn sm quiet" data-act="evappeal" data-fp="${esc(u.fp)}">Ask for a review</button>`] }) : ''}</div></article>`;
  }
  V.evCard = evCard;

  // ---------- Lab samples ----------
  function lab() {
    const list = STATE.lab.filter(l => l.project === PID);
    return `
      <section class="panel">
        <div class="panel-head"><h2>Lab samples</h2><button class="btn primary" data-act="newsample">Log a sample</button></div>
        <p class="small muted" style="margin-bottom:10px">Each sample gets a QR label linked to the pour it came from. Expected dates use the Ghana Standards Authority's published turnaround: normal 21, urgent 10, express 5 working days.</p>
        <div class="tablewrap"><table><thead><tr><th>Label</th><th>From</th><th>Lab and service</th><th>Sent</th><th>Result due</th><th class="n">Result</th><th>Status</th></tr></thead><tbody>
        ${list.map(l => { const exp = S.addWorkingDays(l.sent, S.TURNAROUND[l.service]); const left = U.daysBetween(TODAY, exp); const unit = l.unit || 'MPa';
          const st = l.result == null ? (left < 0 ? chip('failed', 'Overdue') : chip('pending', left + ' days left')) : (l.result >= l.target ? chip('verified', 'Pass') : chip('failed', 'Below target'));
          return `<tr data-act="labdetail" data-id="${l.id}" tabindex="0"><td class="code">${esc(l.label)}</td><td>${esc(l.element)}</td><td>${esc(l.lab)}<div class="small muted">${l.service}</div></td><td>${fmtDate(l.sent)}</td><td>${fmtDate(exp)}</td><td class="n num">${l.result == null ? '' : '<b>' + l.result + '</b> ' + unit + '<div class="small muted">target ' + l.target + '</div>'}</td><td>${st}</td></tr>`; }).join('')}
        </tbody></table></div>
      </section>
      <section class="panel"><h3>While results are pending</h3><p class="muted">A stage can be signed on site evidence while cubes are at the lab. If a result comes back below target, SiteProve reopens that stage, alerts the engineer and asks for core tests before more load is added.</p></section>`;
  }
  ACT.newsample = () => {
    U.modal(`<h3>Log a lab sample</h3><div class="form-grid">
      <label class="field" for="s-el">Taken from<select id="s-el"><option>Roof beam pour</option><option>First floor slab (retest)</option><option>Sandcrete blocks</option><option>Iron rods, tensile test</option></select></label>
      <label class="field" for="s-lab">Lab<select id="s-lab"><option>Ghana Standards Authority civil lab</option><option>CSIR-BRRI</option></select></label>
      <label class="field" for="s-sv">Service<select id="s-sv"><option>Normal</option><option>Urgent</option><option>Express</option></select></label>
      <label class="field" for="s-date">Sent on<input id="s-date" type="date" value="${TODAY}"></label></div>
      <p class="small muted">Urgent costs twice the normal charge and express three times, per the GSA testing page.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="savesample">Save and print label</button></div>`);
  };
  ACT.savesample = () => {
    const n = STATE.lab.length + 1;
    STATE.lab.push({ id: 'c' + n, project: PID, label: 'CUBE-0151-N' + n, element: document.getElementById('s-el').value, lab: document.getElementById('s-lab').value, service: document.getElementById('s-sv').value, sent: document.getElementById('s-date').value || TODAY, target: 25, result: null });
    U.closeModal(); U.toast('Sample logged. Its QR label is ready to print in the app.');
    window.BC_APP.render();
  };

  // ---------- Plans and revisions ----------
  function plans() {
    const all = D.PLANS.concat(STATE.revisions);
    const sel = STATE.planSel || 2;
    const cmp = STATE.planCompare !== false;
    const cur = all.find(p => p.v === sel) || all[0];
    return `
      <div class="grid g-side">
        <section class="panel stack plan">
          <div class="panel-head"><h2>Version ${cur.v}: ${esc(cur.title)}</h2><label class="row small" for="cmp"><input id="cmp" type="checkbox" data-change="plancompare" ${cmp ? 'checked' : ''}> Highlight changes from version ${Math.max(1, cur.v - 1)}</label></div>
          ${cur.file ? '<div class="notice info"><div>Uploaded file: <b>' + esc(cur.file) + '</b>, fingerprint <span class="code">' + esc(cur.hash) + '</span>. Viewing uploaded drawings comes with the live version.</div></div>' : floorPlan(cur, cmp)}
          <p class="small muted">${esc(cur.reason)}. ${esc(cur.status)}.</p>
        </section>
        <aside class="stack">
          <section class="panel stack">
            <h3>All versions</h3>
            <ul class="versions">${all.map(p => `<li><button data-act="plansel" data-v="${p.v}" aria-pressed="${p.v === cur.v}"><span class="row spread"><b>Version ${p.v}</b>${chip(p.pending ? 'pending' : 'verified', p.pending ? 'Pending' : 'Approved')}</span><span class="small">${esc(p.title)}</span><span class="small muted">${fmtDate(p.date)} · ${esc(p.by)}</span></button></li>`).join('')}</ul>
            <button class="btn primary" data-act="newrev">Upload a revision</button>
          </section>
          <section class="panel"><h3>Built to plan?</h3><p class="small">Each stage inspection is checked against the latest approved version. At completion the as-built record is compared with the full history.</p>${all.some(p => p.pending) ? '<div class="notice" style="margin-top:10px"><div class="small"><b>Pending change.</b> The roof terrace adds load to the first floor slab. It needs the structural engineer\'s check and a permit amendment before work starts.</div></div>' : ''}</section>
        </aside>
      </div>`;
  }
  ACT.plansel = el => { STATE.planSel = +el.dataset.v; window.BC_APP.render(); };
  CH.plancompare = el => { STATE.planCompare = el.checked; window.BC_APP.render(); };
  ACT.newrev = () => {
    U.modal(`<h3>Upload a revision</h3>
      <label class="field" for="rv-title">What changed<input id="rv-title" type="text" placeholder="For example: staircase moved to the west wall"></label>
      <label class="field" for="rv-why">Why<input id="rv-why" type="text" placeholder="For example: site meeting on 20 Nov with the owner"></label>
      <label class="field" for="rv-who">Uploaded by<select id="rv-who"><option>Ama Owusu-Ansah (architect)</option><option>Ing. Efua Mensah (structural engineer)</option></select></label>
      ${U.uploader({ id: 'rv', label: 'Drawing (PDF, image or 3D model)', hint: 'Photograph a paper drawing, or choose the file', kind: 'image', accept: '.pdf,image/*,.dwg,.ifc,.skp,.glb', multiple: false })}
      <p class="small muted">SiteProve stores a fingerprint of the file, so nobody can swap a drawing later without it showing.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="saverev">Save revision</button></div>`);
  };
  ACT.saverev = async () => {
    const f = U.picked('rv')[0]; U.clearPicked('rv');
    const title = document.getElementById('rv-title').value.trim();
    if (!title) { U.toast('Say what changed in this revision.'); return; }
    let hash = 'no file attached';
    if (f && window.crypto && crypto.subtle) {
      const h = await crypto.subtle.digest('SHA-256', await f.arrayBuffer());
      hash = Array.from(new Uint8Array(h)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    const v = D.PLANS.length + STATE.revisions.length + 1;
    STATE.revisions.push({ v, date: TODAY, title, by: document.getElementById('rv-who').value, status: 'Waiting for approval', reason: document.getElementById('rv-why').value.trim() || 'No reason given', changes: [], pending: true, file: f ? f.name : null, hash });
    STATE.planSel = v;
    U.closeModal(); U.toast('Revision ' + v + ' saved and sent for approval.');
    window.BC_APP.render();
  };

  V.floorPlan = (ver, cmp) => floorPlan(ver, cmp);
  // Simple drawn floor plan of the sample house (ground floor), with changed rooms highlighted.
  function floorPlan(ver, compare) {
    const hi = k => compare && ver.changes.includes(k);
    const kitchenRight = ver.v >= 2;
    const room = (x, y, w, h, name, key) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${hi(key) ? 'rgba(245,184,28,.28)' : 'none'}" stroke="#15212c" stroke-width="3"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="13" fill="#15212c">${name}</text></g>`;
    let s = '<svg viewBox="0 0 620 400" role="img" aria-label="Ground floor plan, version ' + ver.v + '">';
    s += '<rect x="40" y="30" width="540" height="330" fill="none" stroke="#15212c" stroke-width="6"/>';
    s += room(40, 30, 200, 150, 'Living room', 'living');
    s += kitchenRight ? room(400, 30, 180, 150, 'Kitchen', 'kitchen') + room(240, 30, 160, 150, 'Dining', 'dining') : room(240, 30, 160, 150, 'Kitchen', 'kitchen') + room(400, 30, 180, 150, 'Dining', 'dining');
    s += room(40, 180, 180, 180, 'Bedroom 1', 'bed1') + room(220, 180, 120, 180, 'Stair and hall', 'hall') + room(340, 180, 120, 100, 'Bath', 'bath') + room(460, 180, 120, 180, 'Store', 'store');
    s += room(340, 280, 120, 80, 'WC', 'wc');
    // window W3 on the living room wall
    const ww = ver.v >= 2 ? 120 : 80;
    s += `<g><rect x="${140 - ww / 2}" y="24" width="${ww}" height="12" fill="${hi('w3') ? 'rgba(245,184,28,.9)' : '#fff'}" stroke="#15212c" stroke-width="1.5"/><text x="140" y="18" text-anchor="middle" font-size="11" fill="#4c5864">W3 ${ver.v >= 2 ? '1.8 m' : '1.2 m'}</text></g>`;
    if (ver.v >= 3) s += `<g><rect x="40" y="180" width="180" height="180" fill="${hi('terrace') ? 'rgba(245,184,28,.18)' : 'none'}" stroke="#b0502c" stroke-width="2" stroke-dasharray="8 6"/><text x="130" y="350" text-anchor="middle" font-size="11.5" fill="#b0502c">Terrace above (proposed)</text></g>`;
    s += '<g transform="translate(560,385)"><line x1="-100" y1="0" x2="0" y2="0" stroke="#15212c" stroke-width="2"/><text x="-50" y="-5" text-anchor="middle" font-size="10.5" fill="#4c5864">5 m</text></g>';
    s += '<text x="40" y="385" font-size="11" fill="#4c5864">Ground floor · drawn from sample plan</text></svg>';
    return s;
  }

  // ---------- Team ----------
  function team(r) {
    const t = r.p.team;
    const roles = [['Contractor', t.contractor], ['Architect', t.architect], ['Structural engineer', t.engineer], ['Electrician', t.electrician], ['Quantity surveyor', t.surveyor]];
    return `
      <div class="grid g2">
        <section class="panel"><h2>Registered professionals</h2><ul class="items">${roles.map(([role, id]) => { const x = pro(id); return '<li><div><div class="small muted">' + role + '</div><b>' + esc(x ? x.name : 'Not assigned') + '</b>' + (x ? '<div class="small muted code">' + esc(x.reg) + '</div>' : '') + '</div><div>' + (x ? chip('verified', 'Licence checked') : chip('missing', 'Needed')) + '</div></li>'; }).join('')}</ul></section>
        <section class="panel"><h2>Workers by trade</h2><div class="tablewrap"><table><tbody>${D.WORKERS.map(w => '<tr><td>' + esc(w.trade) + '</td><td class="n num"><b>' + w.n + '</b></td></tr>').join('')}<tr><td><b>Total registered</b></td><td class="n num"><b>${r.p.workers}</b></td></tr></tbody></table></div>
          <h3 style="margin-top:16px">Daily headcount</h3>${U.headcountChart(D.HEADCOUNT)}</section>
      </div>
      <section class="panel"><div class="panel-head"><h2>Artisans on record</h2><span class="small muted">Recorded by Ghana Card on each inspection. Builds a work record for each artisan.</span></div>
        <div class="tablewrap"><table><thead><tr><th>Name</th><th>Trade</th><th>Ghana Card</th><th>Record</th></tr></thead><tbody>${D.ARTISANS.map(a => '<tr><td>' + esc(a.name) + '</td><td>' + esc(a.trade) + '</td><td class="code">' + esc(a.card) + '</td><td class="small">' + esc(a.cert) + '</td></tr>').join('')}</tbody></table></div></section>
      ${V.teamInbox ? V.teamInbox(r) : ''}
      <section class="panel stack"><h3>Wiring video</h3><p class="small muted">Before plastering, the electrician records a short walk-through of the conduits, cable runs and distribution board. It counts towards the electrical part of the score once the engineer reviews it.</p>
        ${U.uploader({ id: 'wire', label: 'Wiring video', hint: 'Up to 2 minutes, before plastering', kind: 'video', change: 'wirevid', multiple: false })}</section>`;
  }
  CH.wirevid = el => {
    const f = el.files[0]; if (!f) return;
    STATE.over[PID] = STATE.over[PID] || {};
    STATE.over[PID]['el-video'] = { status: 'pending', s: 'pending', by: 'Video ' + f.name + ' uploaded, waiting for review', date: TODAY };
    STATE.queue.push({ type: 'video', project: PID, item: 'el-video', name: f.name });
    U.toast('Wiring video added and sent for review.');
    window.BC_APP.render();
  };

  V.site = function (tab) {
    const r = record(project(PID));
    const own = { overview, stages, materials, photos, lab, plans, team };
    const fn = own[tab] || (V.siteExtra && V.siteExtra[tab]) || overview;
    const known = own[tab] || (V.siteExtra && V.siteExtra[tab]);
    return { title: 'Site workspace', nav: 'site', html: shell(known ? tab : 'overview', fn(r), r) };
  };
})();
