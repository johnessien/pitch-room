/* SiteProve prototype: engineer review queue and the assembly desk (pilot). */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE, U = window.BC_UI;
  const { esc, fmtDate, chip, levelChip, record, project, pro, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};
  const ME = D.PROS.find(x => x.id === 'pr-eng-1');

  function findItem(pid, itemId) {
    const r = record(project(pid));
    let out = null;
    r.stages.forEach(st => st.items.forEach(it => { if (it.id === itemId) out = { st, it, r }; }));
    return out;
  }
  function setItem(pid, itemId, status, by, note) {
    STATE.over[pid] = STATE.over[pid] || {};
    STATE.over[pid][itemId] = { status, s: status, by, date: TODAY, note: note || '' };
  }

  // ---------- Engineer review ----------
  V.review = function () {
    const cards = [];
    // Materials waiting for review on projects this engineer covers.
    D.MATERIALS.filter(m => m.status === 'pending').forEach(m => cards.push({ kind: 'material', m }));
    // Requests and evidence raised in this visit.
    STATE.queue.forEach((q, i) => { if (!q.done) cards.push({ kind: q.type, q, i }); });
    // Pending items on generated projects where this engineer is assigned.
    D.PROJECTS.filter(p => p.team.engineer === ME.id && p.id !== 'SP-ACC-0151').forEach(p => {
      const r = record(p);
      r.stages.forEach(st => st.items.forEach(it => { if (it.status === 'pending') cards.push({ kind: 'item', p, st, it }); }));
    });
    const mine = D.PROJECTS.filter(p => p.team.engineer === ME.id).map(record);
    const html = `
      <div class="pagehead"><div><div class="small muted">Panel engineer</div><h1>${esc(ME.name)}</h1><p>${esc(ME.firm)} · <span class="code">${esc(ME.reg)}</span>. Review evidence, sign hold points and ask for fresh photos. Every signature is recorded with your licence number.</p></div></div>
      <div class="stats">
        <div class="stat"><b>${cards.length}</b><span>Waiting for you</span></div>
        <div class="stat"><b>${mine.length}</b><span>Your projects</span></div>
        <div class="stat"><b>${mine.length ? Math.round(mine.reduce((a, r) => a + r.sc.pct, 0) / mine.length) : 0}%</b><span>Average certified</span></div>
      </div>
      <section class="stack">${cards.map(card).join('') || '<div class="panel muted">Your queue is clear.</div>'}</section>
      <section class="panel"><h2>Your projects</h2><div class="tablewrap"><table><thead><tr><th>Project</th><th>Stage</th><th class="n">Certified</th><th>Level</th></tr></thead><tbody>
        ${mine.map(r => '<tr class="click" data-act="openproject" data-id="' + r.p.id + '" tabindex="0"><td><b>' + esc(r.p.name) + '</b><div class="small muted code">' + r.p.id + '</div></td><td>' + esc((r.stages.find(s => s.state === 'current') || {}).name || 'Complete') + '</td><td class="n num"><b>' + r.sc.pct + '%</b></td><td>' + levelChip(r.sc.level) + '</td></tr>').join('')}
      </tbody></table></div></section>`;
    return { title: 'Engineer review', nav: 'review', html };
  };

  function card(c) {
    if (c.kind === 'material') {
      const m = c.m;
      return `<article class="panel stack"><div class="row spread"><div><div class="small muted">Material delivery · <span class="code">${m.project}</span></div><h3>${esc(m.cat)}: ${esc(m.qty)}</h3></div>${chip('pending')}</div>
        <div class="small">${esc(m.brand)} · ${esc(m.spec)} · ${esc(m.supplier)} · invoice <span class="code">${esc(m.invoice)}</span> (${esc(m.invoiceQty)})</div>
        <ul class="findings">
          <li class="${m.photos ? 'good' : 'bad'}"><i></i><span>${m.photos ? m.photos + ' photos, live checks passed' : 'No photos uploaded yet'}</span></li>
          <li class="${m.checks.invoice === 'match' ? 'good' : m.checks.invoice === 'gap' ? 'bad' : 'warn'}"><i></i><span>${m.checks.invoice === 'gap' ? 'Invoice and photos do not match' : m.checks.invoice === 'match' ? 'Invoice matches photos' : 'Invoice uploaded, not yet matched to photos'}</span></li>
          ${m.checks.ai ? '<li class="warn"><i></i><span>AI: ' + esc(m.checks.ai) + '</span></li>' : ''}
        </ul>
        <div class="row"><button class="btn good" data-act="approvemat" data-id="${m.id}">Approve and sign</button><button class="btn" data-act="askphoto" data-id="${m.id}">Ask for a live photo</button><button class="btn danger" data-act="rejectmat" data-id="${m.id}">Reject</button></div></article>`;
    }
    if (c.kind === 'photo') {
      return `<div><div class="small muted" style="margin:0 0 6px 4px">Photo evidence · <span class="code">${c.q.ref.project}</span></div>${V.evCard(c.q.ref)}<div class="row" style="margin-top:8px"><button class="btn good" data-act="qdone" data-i="${c.i}" data-ok="1" ${c.q.ref.verdict === 'fail' ? 'disabled' : ''}>Accept photo</button><button class="btn danger" data-act="qdone" data-i="${c.i}" data-ok="0">Reject photo</button></div></div>`;
    }
    if (c.kind === 'inspection' || c.kind === 'document' || c.kind === 'video') {
      const f = findItem(c.q.project, c.q.item);
      return `<article class="panel stack"><div class="row spread"><div><div class="small muted">${c.kind === 'inspection' ? 'Inspection request' : c.kind === 'video' ? 'Wiring video' : 'Document'} · <span class="code">${c.q.project}</span></div><h3>${esc(f.it.name)}</h3></div>${chip('pending')}</div>
        <div class="small muted">${esc(f.st.name)}${c.q.when ? ' · ready from ' + fmtDate(c.q.when) : ''}${c.q.mode ? ' · ' + esc(c.q.mode) : ''}${c.q.name ? ' · ' + esc(c.q.name) : ''}</div>
        <div class="row"><button class="btn good" data-act="signitem" data-i="${c.i}">${c.kind === 'inspection' ? 'Inspect and sign' : 'Approve'}</button><button class="btn danger" data-act="failitem" data-i="${c.i}">Fail with fix list</button></div></article>`;
    }
    if (c.kind === 'item') {
      return `<article class="panel row spread"><div><div class="small muted">${esc(c.p.name)} · <span class="code">${c.p.id}</span> · ${esc(c.st.name)}</div><b>${esc(c.it.name)}</b></div><div class="row"><button class="btn sm good" data-act="quickok" data-p="${c.p.id}" data-item="${c.it.id}">Approve</button><button class="btn sm danger" data-act="quickfail" data-p="${c.p.id}" data-item="${c.it.id}">Fail</button></div></article>`;
    }
    return '';
  }

  function scoreChange(pid, fn) {
    const before = record(project(pid)).sc.pct;
    fn();
    const after = record(project(pid)).sc.pct;
    return before === after ? '' : ' Score ' + before + '% to ' + after + '%.';
  }

  ACT.approvemat = el => {
    const m = D.MATERIALS.find(x => x.id === el.dataset.id);
    if (!m.photos) { U.toast('There are no photos to approve. Ask for a live photo first.'); return; }
    const itemFor = { m4: 'el-cable', m5: 'roof-mat' }[m.id];
    const msg = scoreChange(m.project, () => {
      m.status = 'verified'; m.checks.invoice = 'match'; m.cert = 'Approved by ' + ME.name + ' after checking the remaining stock';
      if (itemFor) setItem(m.project, itemFor, 'verified', ME.name + ', ' + ME.reg);
    });
    U.toast('Signed with ' + ME.reg + '.' + msg);
    window.BC_APP.render();
  };
  ACT.askphoto = el => {
    const code = window.BC_EVIDENCE.challengeCode();
    U.modal(`<h3>Ask for a live photo</h3><p>The site agent gets this on WhatsApp:</p>
      <div class="notice info"><div class="small">Please send a new photo of the ${esc(D.MATERIALS.find(x => x.id === el.dataset.id).cat.toLowerCase())} with the code <b class="code">${code}</b> written on paper in the picture, taken in the SiteProve app within the next 2 hours.</div></div>
      <p class="small muted">A photo taken earlier, or downloaded, cannot show a code that did not exist until now. <span class="sim">WhatsApp sending simulated</span></p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="closemodal">Send request</button></div>`);
  };
  ACT.rejectmat = el => {
    const m = D.MATERIALS.find(x => x.id === el.dataset.id);
    const itemFor = { m4: 'el-cable', m5: 'roof-mat' }[m.id];
    const msg = scoreChange(m.project, () => { m.status = 'failed'; if (itemFor) setItem(m.project, itemFor, 'failed', ME.name + ': evidence rejected'); });
    U.toast('Rejected. The site team must replace the evidence.' + msg);
    window.BC_APP.render();
  };
  ACT.qdone = el => {
    const q = STATE.queue[+el.dataset.i]; q.done = true;
    q.ref.verdict = el.dataset.ok === '1' ? 'pass' : 'fail'; q.ref.accepted = el.dataset.ok === '1';
    q.ref.reviewed = true;
    U.toast(el.dataset.ok === '1' ? 'Photo accepted.' : 'Photo rejected. The site team has been told why.');
    window.BC_APP.render();
  };
  ACT.signitem = el => {
    const q = STATE.queue[+el.dataset.i];
    const f = findItem(q.project, q.item);
    if (q.type !== 'inspection') {
      const msg = scoreChange(q.project, () => setItem(q.project, q.item, 'verified', ME.name + ', ' + ME.reg));
      q.done = true; U.toast('Approved.' + msg); window.BC_APP.render(); return;
    }
    const code = window.BC_EVIDENCE.challengeCode();
    U.modal(`<h3>Sign: ${esc(f.it.name)}</h3><p class="small muted">${esc(f.st.name)} · <span class="code">${q.project}</span></p>
      <fieldset class="stack" style="border:0;padding:0;margin:0"><legend class="small" style="margin-bottom:6px">Confirm what you checked</legend>
        ${['Members and sizes match the approved drawings (version 2)', 'Bracing, fixings and anchorage in place', 'Materials match the recorded deliveries', 'Site photos taken with code ' + code + ' in view'].map((t, i) => '<label class="row small" for="ck' + i + '"><input id="ck' + i + '" type="checkbox" class="signck"> ' + esc(t) + '</label>').join('')}
      </fieldset>
      <label class="field" for="sign-note">Note for the record<input id="sign-note" type="text" placeholder="Optional"></label>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn good" data-act="signgo" data-i="${el.dataset.i}">Sign with ${esc(ME.reg)}</button></div>`);
  };
  ACT.signgo = el => {
    const all = Array.from(document.querySelectorAll('.signck')).every(c => c.checked);
    if (!all) { U.toast('Tick every check before signing, or fail the item with a fix list.'); return; }
    const q = STATE.queue[+el.dataset.i];
    const msg = scoreChange(q.project, () => setItem(q.project, q.item, 'verified', ME.name + ', ' + ME.reg + ' (on site)', document.getElementById('sign-note').value));
    q.done = true;
    U.closeModal(); U.toast('Hold point signed.' + msg);
    window.BC_APP.render();
  };
  ACT.failitem = el => {
    const q = STATE.queue[+el.dataset.i];
    U.modal(`<h3>Fail with a fix list</h3><label class="field" for="fix">What must be fixed before a re-check<textarea id="fix">Add bracing to the truss ends; replace two damaged purlins.</textarea></label>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="failgo" data-i="${el.dataset.i}">Fail and book re-check</button></div>`);
  };
  ACT.failgo = el => {
    const q = STATE.queue[+el.dataset.i];
    const msg = scoreChange(q.project, () => setItem(q.project, q.item, 'failed', ME.name + ': fix list issued', document.getElementById('fix').value));
    q.done = true; U.closeModal(); U.toast('Failed. Fix list sent; re-check booked.' + msg); window.BC_APP.render();
  };
  ACT.quickok = el => { const msg = scoreChange(el.dataset.p, () => setItem(el.dataset.p, el.dataset.item, 'verified', ME.name + ', ' + ME.reg)); U.toast('Approved.' + msg); window.BC_APP.render(); };
  ACT.quickfail = el => { const msg = scoreChange(el.dataset.p, () => setItem(el.dataset.p, el.dataset.item, 'failed', ME.name + ': failed')); U.toast('Failed.' + msg); window.BC_APP.render(); };

  // ---------- Assembly desk (pilot) ----------
  const FEES = { 'Drone survey': 1200, 'Agent visit': 400, 'Site camera, 48 hours': 900 }; // sample amounts in GH¢
  V.desk = function () {
    const recs = D.PROJECTS.map(record);
    const q = (STATE.deskQ || '').toLowerCase();
    const lv = STATE.deskLv || 'all';
    const alerts = [];
    recs.forEach(r => {
      if (r.p.nearDone && r.sc.pct < 50) alerts.push({ r, sev: 'bad', text: 'Near completion and only ' + r.sc.pct + '% certified.', suggest: 'Drone survey' });
      if (r.p.flag) alerts.push({ r, sev: 'bad', text: r.p.flag + '.', suggest: 'Agent visit' });
      if (!r.p.team.engineer && r.p.floors > 1) alerts.push({ r, sev: 'warn', text: 'Multi-storey building with no structural engineer assigned.', suggest: 'Agent visit' });
      const fails = r.stages.reduce((a, s) => a + s.items.filter(i => i.status === 'failed' && i.critical).length, 0);
      if (fails && !r.p.flag) alerts.push({ r, sev: 'warn', text: fails + ' critical check' + (fails > 1 ? 's' : '') + ' failed.', suggest: 'Agent visit' });
    });
    STATE.reports.forEach(rep => { const r = recs.find(x => x.p.id === rep.project); if (r) alerts.unshift({ r, sev: 'bad', text: 'Public report: ' + rep.kind + (rep.note ? '. "' + rep.note + '"' : '') + '.', suggest: 'Agent visit', report: true }); });
    const list = recs.filter(r => (!q || (r.p.id + r.p.name + r.p.area).toLowerCase().includes(q)) && (lv === 'all' || r.sc.level.key === lv));
    const levy = recs.length * 150;
    const fees = STATE.remote.filter(x => FEES[x.kind]).reduce((a, x) => a + FEES[x.kind], 0);
    // one row per site: all its reasons together, the worst one decides the colour and the suggested action
    const groups = [];
    alerts.forEach(a => {
      let g = groups.find(x => x.r.p.id === a.r.p.id);
      if (!g) { g = { r: a.r, why: [], sev: 'warn', suggest: a.suggest, report: false }; groups.push(g); }
      g.why.push(a.text); if (a.report) g.report = true;
      if (a.sev === 'bad' && g.sev !== 'bad') { g.sev = 'bad'; g.suggest = a.suggest; }
    });
    groups.sort((a, b) => (a.sev === 'bad' ? 0 : 1) - (b.sev === 'bad' ? 0 : 1) || a.r.sc.pct - b.r.sc.pct);
    const LV = [['low', 'Under 50%', '#d0664c'], ['part', '50 to 79%', '#d8a93a'], ['high', '80 to 99%', '#7fa3c0'], ['full', 'Fully certified', '#6bb38a']];
    const areas = [...new Set(recs.map(r => r.p.area))].map(a => [a, recs.filter(r => r.p.area === a).length]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
    const X = window.BC_XF;
    const row = r => `data-f-level="${r.sc.level.key}" data-f-area="${esc(r.p.area)}"`;
    const html = `
      <div class="desk" data-xf="desk">
      <section class="ctrl" aria-labelledby="desk-title">
        <div class="ctrl-inner">
          <div class="ctrl-copy">
            <p class="ctrl-kicker">Greater Accra sample district <span class="sim">pilot, not an official system</span></p>
            <h1 id="desk-title">Assembly desk</h1>
            <p class="ctrl-lede">Every site in the district, by risk. Select a slice or a bar and the whole desk follows.</p>
          </div>
          <div class="ctrl-charts">
            ${X.donut({ src: 'site', dim: 'level', title: 'sites', theme: 'dark', cats: LV.map(([v, l, c]) => ({ v, label: l, color: c })) })}
            <div class="ctrl-areas"><h2 class="ctrl-h">By area</h2>${X.bars({ src: 'site', dim: 'area', title: 'Sites by area', cats: areas.map(a => ({ v: a, label: a })) })}</div>
          </div>
        </div>
        <div class="ctrl-tiles">
          <div class="ctile"><b class="num" data-xf-kpi="count" data-src="site">${recs.length}</b><span>Sites</span></div>
          <div class="ctile"><b class="num" data-xf-kpi="avg:pct" data-src="site" data-suffix="%">0</b><span>Average certified</span></div>
          <div class="ctile warn"><b class="num" data-xf-kpi="lt:pct,50" data-src="site">0</b><span>Under 50%</span></div>
          <div class="ctile bad"><b class="num" data-xf-kpi="count" data-src="alert">${groups.length}</b><span>Sites with alerts</span></div>
          <div class="ctile"><b class="num">${STATE.remote.length}</b><span>Remote checks</span></div>
        </div>
      </section>
      <div class="xf-active-bar" data-xf-active data-hint="Tip: select any part of a chart to filter. Esc clears."></div>
      <div class="grid g-side">
        <section class="panel"><div class="panel-head"><h2>Alerts</h2><span class="small muted">Worst first</span></div>
          <ol class="al2-list">${groups.map(g => `<li class="al2 al-${g.sev}" data-xf-row="alert" ${row(g.r)}>
              <div class="al2-main">
                <div class="al2-top"><a href="#p-${g.r.p.id}">${esc(g.r.p.name)}</a><span class="code">${g.r.p.id}</span><span class="al2-area">${esc(g.r.p.area)}</span></div>
                <ul class="al2-why">${g.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
              </div>
              <div class="al2-pct"><b class="num">${g.r.sc.pct}%</b><span class="al-meter" aria-hidden="true"><i style="width:${g.r.sc.pct}%"></i></span></div>
              <div class="al2-act">
                <button class="btn sm primary" data-act="remote" data-id="${g.r.p.id}" data-kind="${g.suggest}">Order ${g.suggest.toLowerCase()}</button>
                <button class="btn sm al2-more" type="button" data-act="almore" aria-expanded="false" aria-label="More actions for ${esc(g.r.p.name)}">More</button>
                <div class="al2-tray"><button class="btn sm" data-act="remote" data-id="${g.r.p.id}" data-kind="Site camera, 48 hours">Site camera, 48 h</button><button class="btn sm" data-act="query" data-id="${g.r.p.id}">Issue query</button><button class="btn sm danger" data-act="stopwork" data-id="${g.r.p.id}">Stop-work notice</button></div>
              </div>
            </li>`).join('') || '<li class="muted">No alerts.</li>'}</ol>
          <p class="muted small" data-xf-empty="alert" hidden>No alerts for this filter.</p>
        </section>
        <aside class="stack">
          <section class="panel"><h3>Remote checks</h3><ul class="items">${STATE.remote.map(x => '<li><div><b>' + esc(x.kind) + '</b><div class="small muted code">' + esc(x.project) + '</div><div class="small">' + esc(x.note) + '</div></div><div>' + chip(x.status === 'Proposed' ? 'pending' : 'verified', x.status) + '</div></li>').join('')}</ul></section>
          <section class="panel"><h3>Levies and charges <span class="sim">sample</span></h3>
            <table><tbody><tr><td>Registration levy, ${recs.length} sites at GH¢150</td><td class="n num">GH¢${levy.toLocaleString('en-GB')}</td></tr><tr><td>Remote checks charged to developers</td><td class="n num">GH¢${fees.toLocaleString('en-GB')}</td></tr></tbody></table></section>
        </aside>
      </div>
      <section class="panel stack">
        <div class="panel-head"><h2>Project register</h2><div class="row"><input id="desk-q" type="search" placeholder="Search code, name or area" value="${esc(STATE.deskQ || '')}" data-change="deskq" aria-label="Search projects" style="width:240px"></div></div>
        ${U.mapSvg(list.length ? list : recs, {})}
        <div class="tablewrap"><table><thead><tr><th>Project</th><th>Area</th><th>Contractor</th><th>Stage</th><th class="n">Workers</th><th class="n">Certified</th><th>Level</th></tr></thead><tbody>
        ${list.map(r => '<tr class="click" data-act="openproject" data-id="' + r.p.id + '" tabindex="0" data-xf-row="site" data-xf-id="' + r.p.id + '" data-pct="' + r.sc.pct + '" ' + row(r) + '><td><b>' + esc(r.p.name) + '</b><div class="small muted code">' + r.p.id + '</div></td><td>' + esc(r.p.area) + '</td><td>' + esc(pro(r.p.team.contractor).name) + '</td><td>' + esc(r.p.stageNow === 'complete' ? 'Complete' : (r.stages.find(s => s.state === 'current') || {}).name || '') + '</td><td class="n num">' + r.p.workers + '</td><td class="n num"><b>' + r.sc.pct + '%</b></td><td>' + levelChip(r.sc.level) + '</td></tr>').join('') || '<tr><td colspan="7" class="muted">No projects match.</td></tr>'}
        </tbody></table></div>
        <p class="muted small" data-xf-empty="site" hidden>No sites for this filter.</p>
      </section>
      </div>`;
    return { title: 'Assembly desk', nav: 'desk', html };
  };
  CH.deskq = el => { STATE.deskQ = el.value; window.BC_APP.render(); const i = document.getElementById('desk-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
  ACT.almore = el => { const li = el.closest('.al2'); const open = !li.classList.contains('open'); li.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open)); el.textContent = open ? 'Less' : 'More'; };
  CH.desklv = el => { STATE.deskLv = el.value; window.BC_APP.render(); };
  ACT.remote = el => {
    const kind = el.dataset.kind, id = el.dataset.id;
    U.modal(`<h3>Order: ${esc(kind)}</h3><p><b>${esc(project(id).name)}</b> <span class="code small">${id}</span></p>
      <p class="small">${kind === 'Drone survey' ? 'A registered drone operator flies the site, maps every face of the building and measures storeys against the approved plan.' : kind === 'Agent visit' ? 'A SiteProve agent or assembly officer visits, photographs the flagged items with a one-time code, and takes samples if needed.' : 'A tamper-sealed camera is installed for 48 hours. The engineer reviews the footage remotely.'}</p>
      <p class="small">Fee charged to the developer: <b>GH¢${FEES[kind].toLocaleString('en-GB')}</b> <span class="sim">sample amount</span></p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="remotego" data-id="${id}" data-kind="${esc(kind)}">Order and notify developer</button></div>`);
  };
  ACT.remotego = el => {
    STATE.remote.unshift({ project: el.dataset.id, kind: el.dataset.kind, status: 'Ordered ' + fmtDate(TODAY), note: 'Ordered from the assembly desk' });
    U.closeModal(); U.toast(el.dataset.kind + ' ordered. The developer has been notified of the charge.');
    window.BC_APP.render();
  };
  ACT.query = el => {
    const id = el.dataset.id;
    (STATE.notices[id] = STATE.notices[id] || []).push({ kind: 'warn', text: 'Query from the assembly: answer the open items within 14 days, or a site inspection will be charged.', date: TODAY });
    U.toast('Query issued. It now shows on the public record and the site board.');
    window.BC_APP.render();
  };
  ACT.stopwork = el => {
    const id = el.dataset.id;
    U.modal(`<h3>Issue a stop-work notice?</h3><p>${esc(project(id).name)} <span class="code small">${id}</span></p><p class="small muted">The notice shows on the public record at once. Anyone who scans the board will see it, and neighbours can report work that continues. In the pilot this is a record only; the legal notice still comes from the assembly.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="stopgo" data-id="${id}">Issue notice</button></div>`);
  };
  ACT.stopgo = el => {
    const id = el.dataset.id;
    (STATE.notices[id] = STATE.notices[id] || []).push({ kind: 'bad', text: 'Stop-work notice issued by the assembly. No work may continue until it is lifted.', date: TODAY });
    U.closeModal(); U.toast('Stop-work notice recorded and shown publicly.');
    window.BC_APP.render();
  };
})();
