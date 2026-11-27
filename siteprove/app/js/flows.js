/* SiteProve prototype: what happens when things go wrong.
   Every flow must say what failed, what it means for the person, and the next step.
   - A vendor declines or does not answer within 48 hours: the buyer is told and the request moves to the next
     nearest vendor that sells the items. It never looks accepted.
   - A professional passes on a job: it is offered to the next engineer and SiteProve is told.
   - An agent cannot go: the agency is told with the reason and reassigns.
   - A typed code (board, certificate, licence) does not match: say so, show tries left, suggest close codes,
     and offer to report a possible fake. After 3 tries the check pauses for 10 minutes. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, U = window.BC_UI, V = window.BC_VIEWS, S = window.BC_SCORE;
  const { esc, project, STATE, ACT, TODAY } = U;
  const me = () => STATE.user || {};
  const H = () => V.supplyHelpers || {};
  const notify = (to, t, b, l) => V.notify && V.notify(to, t, b, l);
  const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const audit = what => STATE.audit && STATE.audit.unshift({ t: TODAY + ' ' + new Date().toTimeString().slice(0, 5), who: me().name || 'System', what });
  const rerender = () => window.BC_APP && window.BC_APP.render();

  // ---------- A shared "what now" box ----------
  function nextBox(o) {
    return `<div class="nextbox ${o.tone || 'warn'}" role="alert"><div class="nb-head"><span class="nb-ic" aria-hidden="true">${o.tone === 'bad' ? '!' : '?'}</span><b>${esc(o.title)}</b>${o.tries != null ? `<span class="nb-tries">${o.tries > 0 ? o.tries + ' tr' + (o.tries === 1 ? 'y' : 'ies') + ' left' : 'Paused 10 min'}</span>` : ''}</div>
      ${(o.lines || []).map(l => `<p>${l}</p>`).join('')}
      ${o.actions && o.actions.length ? `<div class="row">${o.actions.join('')}</div>` : ''}</div>`;
  }
  V.nextBox = nextBox;

  // ---------- Tries: 3 wrong codes, then a 10 minute pause ----------
  STATE.tries = STATE.tries || {};
  function attempt(key, ok) {
    const t = STATE.tries[key] = STATE.tries[key] || { n: 0, until: 0 };
    if (t.until && Date.now() < t.until) return { locked: true, left: 0 };
    if (t.until && Date.now() >= t.until) { t.n = 0; t.until = 0; }
    if (ok) { t.n = 0; return { left: 3 }; }
    t.n++; if (t.n >= 3) t.until = Date.now() + 10 * 60 * 1000;
    return { left: Math.max(0, 3 - t.n), locked: t.n >= 3 };
  }
  const isLocked = key => { const t = STATE.tries[key]; return !!(t && t.until && Date.now() < t.until); };
  function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  const close = (code, list) => list.map(x => [x, lev(code, x)]).filter(([, d]) => d > 0 && d <= 2).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([x]) => x);
  function showIn(sel, html) { const host = document.querySelector('#overlay .modal') || document.getElementById('overlay'); let box = host.querySelector(sel); if (!box) { box = document.createElement('div'); box.className = sel.slice(1); host.appendChild(box); } box.innerHTML = html; box.scrollIntoView({ block: 'nearest' }); }

  // Board code typed on the scan dialog
  ACT.scango = () => {
    const raw = (document.getElementById('scan-code') || {}).value || '';
    const code = raw.trim().toUpperCase().replace(/\s+/g, '').replace(/^SP(ACC|TEM)/, 'SP-$1-').replace(/^(SP-(?:ACC|TEM))(\d)/, '$1-$2');
    if (!code) { U.toast('Type the code printed under the QR, for example SP-ACC-0151.'); return; }
    if (isLocked('board')) { showIn('.mm', nextBox({ tone: 'bad', title: 'Too many codes that do not match', tries: 0, lines: ['Checks are paused for 10 minutes. If the board looks wrong, report it now.'], actions: [`<button class="btn primary sm" data-act="fakereport" data-k="board" data-code="${esc(code)}">Report a possible fake board</button>`] })); return; }
    const ok = !!project(code), r = attempt('board', ok);
    if (ok) { U.closeModal(); location.hash = 'p-' + code; return; }
    const near = close(code, D.PROJECTS.map(p => p.id));
    showIn('.mm', nextBox({ tone: r.locked ? 'bad' : 'warn', title: 'No building has the code ' + code, tries: r.left,
      lines: ['Check each character on the board. A real board always has a code that opens a record.', near.length ? 'Did you mean: ' + near.map(c => `<button class="linkbtn" data-act="scanpick" data-code="${c}">${c}</button>`).join(' ') + '?' : 'If the code is right, the board may be fake or the site unregistered.'],
      actions: [`<button class="btn sm" data-act="fakereport" data-k="board" data-code="${esc(code)}">Report a possible fake board</button>`, `<button class="btn sm quiet" data-act="askbc" data-about="Board code ${esc(code)}">Ask SiteProve</button>`] }));
  };
  ACT.scanpick = el => { U.closeModal(); location.hash = 'p-' + el.dataset.code; };

  // Certificate number check
  ACT.certcheck = () => {
    const inp = document.getElementById('cert-q'); const v = (inp.value || '').trim().toUpperCase().replace(/\s+/g, '');
    const host = inp.closest('.panel'); let box = host.nextElementSibling && host.nextElementSibling.classList.contains('certres') ? host.nextElementSibling : null;
    if (!box) { box = document.createElement('div'); box.className = 'certres'; host.after(box); }
    if (!v) { U.toast('Type the certificate number, for example SPC-2026-00031.'); return; }
    if (isLocked('cert')) { box.innerHTML = nextBox({ tone: 'bad', title: 'Too many numbers that do not match', tries: 0, lines: ['Checks are paused for 10 minutes.'], actions: [`<button class="btn sm primary" data-act="fakereport" data-k="certificate" data-code="${esc(v)}">Report a possible fake certificate</button>`] }); return; }
    const p = D.PROJECTS.find(x => x.certificate === v), r = attempt('cert', !!p);
    if (p) { const f = (STATE.certFlows || {})[p.id]; box.innerHTML = `<div class="nextbox good"><div class="nb-head"><span class="nb-ic" aria-hidden="true">✓</span><b>Valid: ${esc(v)}</b></div><p>${esc(p.name)}, ${esc(p.area)} · completed ${U.fmtDate(p.completed)}${f ? ' · signed by ' + f.parties.length + ' parties' : ''}.</p><div class="row"><a class="btn sm" href="#cert-${p.id}">Open the certificate</a><a class="btn sm quiet" href="#p-${p.id}">Building record</a></div></div>`; return; }
    const near = close(v, D.PROJECTS.filter(x => x.certificate).map(x => x.certificate));
    box.innerHTML = nextBox({ tone: r.locked ? 'bad' : 'warn', title: 'No certificate has the number ' + v, tries: r.left,
      lines: ['It may be mistyped, or the paper may not be genuine. A real SiteProve certificate always opens here.', near.length ? 'Close numbers: ' + near.map(c => `<button class="linkbtn" data-act="certpick" data-code="${c}">${c}</button>`).join(' ') : ''].filter(Boolean),
      actions: [`<button class="btn sm" data-act="fakereport" data-k="certificate" data-code="${esc(v)}">Report a possible fake certificate</button>`, `<button class="btn sm quiet" data-act="askbc" data-about="Certificate ${esc(v)}">Ask SiteProve</button>`] });
  };
  ACT.certpick = el => { document.getElementById('cert-q').value = el.dataset.code; ACT.certcheck(); };

  // Licence number check on the professionals register
  const pros0 = V.pros;
  if (pros0) V.pros = function () {
    const v = pros0.apply(this, arguments);
    const box = `<section class="panel licbox"><div class="row spread"><div><h2>Check a licence number</h2><p class="small muted">Before you hire, check the number on their card or certificate.</p></div>
      <div class="row"><input id="lic-q" type="text" placeholder="GHIE-M-2231" aria-label="Licence or registration number" style="width:200px"><button class="btn primary" data-act="liccheck">Check</button></div></div><div id="lic-res"></div></section>`;
    return Object.assign({}, v, { html: box + v.html });
  };
  ACT.liccheck = () => {
    const v = (document.getElementById('lic-q').value || '').trim().toUpperCase().replace(/\s+/g, ''), out = document.getElementById('lic-res');
    if (!v) { U.toast('Type the licence or registration number.'); return; }
    if (isLocked('lic')) { out.innerHTML = nextBox({ tone: 'bad', title: 'Too many numbers that do not match', tries: 0, lines: ['Checks are paused for 10 minutes.'] }); return; }
    const p = D.PROS.find(x => x.reg.toUpperCase() === v), r = attempt('lic', !!p);
    if (p) { out.innerHTML = `<div class="nextbox good"><div class="nb-head"><span class="nb-ic" aria-hidden="true">✓</span><b>${esc(p.reg)} belongs to ${esc(p.name)}</b></div><p>${esc(p.role)} · ${esc(p.body || 'issuing body')} · active <span class="sim">simulated</span>. Make sure the person in front of you is ${esc(p.name.replace(/^Ing\. /, ''))}: ask to see their Ghana Card.</p><div class="row"><a class="btn sm" href="#pro-${p.id}">Open their profile</a></div></div>`; return; }
    const near = close(v, D.PROS.map(x => x.reg.toUpperCase()));
    out.innerHTML = nextBox({ tone: r.locked ? 'bad' : 'warn', title: 'No professional has the number ' + v, tries: r.left,
      lines: ['Do not let anyone sign off work on this number until it checks out.', near.length ? 'Close numbers: ' + near.map(c => `<button class="linkbtn" data-act="licpick" data-code="${c}">${c}</button>`).join(' ') : ''].filter(Boolean),
      actions: [`<button class="btn sm" data-act="fakereport" data-k="licence" data-code="${esc(v)}">Report someone using a false licence</button>`] });
  };
  ACT.licpick = el => { document.getElementById('lic-q').value = el.dataset.code; ACT.liccheck(); };

  // Reporting a possible fake, and asking SiteProve
  STATE.fakes = STATE.fakes || [];
  ACT.fakereport = el => {
    const k = el.dataset.k, code = el.dataset.code;
    U.modal(`<h2>Report a possible fake ${esc(k)}</h2><p class="small muted">Code typed: <span class="code">${esc(code)}</span>. The assembly desk and SiteProve see this. Your name is not shown to the site.</p>
      ${U.uploader({ id: 'fk-ph', label: 'Photo of the ' + k, kind: 'image', multiple: false })}
      <label class="field" for="fk-w">Where is it<input id="fk-w" type="text" placeholder="Street, landmark or GhanaPost address"></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="fakereportgo" data-k="${esc(k)}" data-code="${esc(code)}">Send report</button></div>`);
  };
  ACT.fakereportgo = el => {
    const r = { id: 'FK-' + (310 + STATE.fakes.length), k: el.dataset.k, code: el.dataset.code, where: document.getElementById('fk-w').value.trim(), t: TODAY, by: me().name || 'Anonymous' };
    STATE.fakes.unshift(r); U.clearPicked('fk-ph');
    notify(['desk', 'admin'], 'Possible fake ' + r.k + ': ' + r.code, (r.where || 'Place not given') + '. Reported by ' + r.by + '.', 'desk');
    audit('Possible fake ' + r.k + ' reported: ' + r.code);
    U.closeModal(); U.toast('Reported as ' + r.id + '. The assembly desk will check it. You get an update within 72 hours.');
  };
  ACT.askbc = el => { notify('admin', 'Question from ' + (me().name || 'a visitor'), el.dataset.about, 'admin'); U.toast('Sent to SiteProve. Reply by WhatsApp or SMS within a working day (simulated).'); };

  // ---------- Vendor declines a request, or does not answer in time ----------
  function nextVendor(o) {
    const taken = STATE.orders.filter(x => (o.rfq && x.rfq === o.rfq) || x.id === o.id).map(x => x.sid);
    const pids = o.items.map(i => i.pid).filter(Boolean);
    const at = o.project && project(o.project) ? project(o.project) : (H().here ? H().here() : { lat: 5.65, lng: -0.15 });
    return SD.SUPPLIERS.filter(s => s.status === 'Verified' && !s.hidden && !taken.includes(s.id) && (pids.length ? pids.some(pid => s.prices[pid]) : /hardware/i.test(s.kind)))
      .map(s => ({ s, km: S.distanceKm(at, s) })).sort((a, b) => a.km - b.km)[0];
  }
  let seq = 0;
  function forward(o, why) {
    const n = nextVendor(o), buyerKey = 'buyer:' + o.buyer.name;
    if (!n) {
      notify(buyerKey, 'No vendor could take your request', (why ? why + '. ' : '') + 'No other verified vendor nearby sells these items. Try a wider area or edit the list.', 'me');
      return null;
    }
    const o2 = Object.assign({}, o, { id: 'ORD-' + (1300 + (++seq)), sid: n.s.id, status: 'Quote requested', date: TODAY, deadline: addDays(TODAY, 2), forwardedFrom: o.id, quote: null, draft: null });
    STATE.orders.unshift(o2);
    const rfq = (STATE.rfqs || []).find(r => r.id === o.rfq); if (rfq && !rfq.vendors.includes(n.s.id)) rfq.vendors.push(n.s.id);
    notify(buyerKey, H().sup(o.sid).name.replace(/ \(sample\)/, '') + ' could not take your request', (why ? why + '. ' : '') + 'Sent to ' + n.s.name.replace(/ \(sample\)/, '') + ' instead (' + n.km.toFixed(1) + ' km).', 'me');
    notify('vendor:' + n.s.id, 'New request ' + o2.id, o.buyer.name + ' needs ' + o.items.length + ' item' + (o.items.length > 1 ? 's' : '') + '. Please answer within 48 hours.', 'supply');
    if (n.s.id !== 's-kpone' && V.autoQuote) setTimeout(() => { if (o2.status === 'Quote requested') { V.autoQuote(o2); notify(buyerKey, 'Quotation from ' + n.s.name.replace(/ \(sample\)/, ''), 'Your forwarded request ' + o2.id + ' has a quotation.', 'me'); if (/^#(me|materials|portal)/.test(location.hash)) rerender(); } }, 2500);
    return n.s;
  }
  ACT.ordno = el => {
    const o = STATE.orders.find(x => x.id === el.dataset.id);
    U.modal(`<h2>Decline request ${esc(o.id)}</h2><p class="small muted">The buyer is told at once, and the request goes to the next nearest vendor that sells these items.</p>
      <label class="field" for="od-w">Reason<select id="od-w"><option>Out of stock</option><option>Cannot deliver to that area</option><option>Cannot meet the date</option><option>Price has changed</option><option>Other</option></select></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="ordnogo" data-id="${o.id}">Decline and pass it on</button></div>`);
  };
  ACT.ordnogo = el => {
    const o = STATE.orders.find(x => x.id === el.dataset.id), why = document.getElementById('od-w').value;
    o.status = 'Declined by vendor'; o.why = why; audit('Request ' + o.id + ' declined: ' + why);
    const to = forward(o, why);
    U.closeModal(); U.toast(to ? 'Declined. The buyer has been told and the request went to ' + to.name.replace(/ \(sample\)/, '') + '.' : 'Declined. The buyer has been told. No other vendor nearby sells these items.'); rerender();
  };
  function sweepVisits() {
    (STATE.cases || []).forEach(c => {
      if (c.status !== 'Agent assigned' || !c.agent) return;
      const last = ((c.steps || []).slice(-1)[0] || {}).t || c.date;
      if (addDays(last.slice(0, 10), 1) < TODAY) {
        c.steps.push({ t: TODAY + ' 08:00', who: 'System', what: 'No answer from the agent in 24 hours. Back to the agency.' });
        c.status = 'Sent to agency'; c.declined = { by: 'No answer', why: 'No answer in 24 hours', t: TODAY }; c.agent = '';
        notify('agency:' + c.agency, 'Visit not accepted: ' + c.id, 'The agent did not answer in 24 hours. Please assign another.', 'agency');
      }
    });
  }
  function sweep() {
    sweepVisits();
    (STATE.orders || []).forEach(o => {
      if (o.status === 'Quote requested' && o.deadline && o.deadline < TODAY) {
        o.status = 'No answer in 48 hours'; audit('Request ' + o.id + ' timed out at ' + H().sup(o.sid).name);
        notify('vendor:' + o.sid, 'Request ' + o.id + ' expired', 'You did not answer within 48 hours, so it went to another vendor. Late answers lower your response score.', 'supply');
        forward(o, 'No answer within 48 hours');
      }
    });
  }
  // Seed: a request Akosua sent that nobody answered
  (function seedTimeout() {
    if ((STATE.rfqs || []).some(r => r.id === 'RFQ-2195')) return;
    const r = { id: 'RFQ-2195', date: '2026-11-19', buyer: { name: 'Akosua Owusu', role: 'Home owner' }, project: 'SP-ACC-0200', how: 'Delivery to site', pay: 'held', vendors: ['s-elh'], lines: [{ pid: 'cem-425', qty: 40 }] };
    (STATE.rfqs = STATE.rfqs || []).push(r);
    STATE.orders.push({ id: 'ORD-1296', rfq: r.id, sid: 's-elh', date: r.date, deadline: '2026-11-21', buyer: r.buyer, project: r.project, how: r.how, pay: r.pay, items: [{ pid: 'cem-425', qty: 40 }], status: 'Quote requested' });
  })();
  // Every new request gets a 48 hour answer window
  ['rfqsend', 'matreqgo', 'bkreqgo'].forEach(k => { const f = ACT[k]; if (f) ACT[k] = function () { const r = f.apply(this, arguments); (STATE.orders || []).forEach(o => { if (!o.deadline && o.status === 'Quote requested' && o.date === TODAY) o.deadline = addDays(TODAY, 2); }); return r; }; });

  // ---------- A professional passes on a job ----------
  STATE.jobsPassed = STATE.jobsPassed || {};
  ACT.passjob = el => {
    U.modal(`<h2>Not for you?</h2><p class="small muted">The job goes to the next nearest engineer straight away. Passing does not count against you.</p>
      <label class="field" for="pj-w">Reason<select id="pj-w"><option>Too far</option><option>Fully booked</option><option>Not my field</option><option>Conflict of interest</option></select></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="passjobgo" data-id="${el.dataset.id}">Pass it on</button></div>`);
  };
  ACT.passjobgo = el => {
    const p = project(el.dataset.id), why = document.getElementById('pj-w').value, u = me();
    const next = D.PROS.filter(x => /engineer/i.test(x.role) && x.id !== u.pid).map(x => ({ x, n: Math.abs(x.name.length - p.name.length) }))[0];
    const to = next ? next.x.name : 'the assembly';
    STATE.jobsPassed[p.id] = { by: u.name, to, why };
    notify('admin', u.name + ' passed a job', p.name + ' (' + p.id + '): ' + why + '. Offered to ' + to + '.', 'admin');
    audit('Job on ' + p.id + ' passed to ' + to + ': ' + why);
    U.closeModal(); U.toast('Passed. Offered to ' + to + ' next. The owner has been told.'); rerender();
  };

  // ---------- An agent cannot go ----------
  const agdecline0 = ACT.agdecline;
  ACT.agdecline = el => {
    U.modal(`<h2>Cannot go?</h2><p class="small muted">Your agency is told now and assigns another agent. The person who reported it is told the visit is being reassigned.</p>
      <label class="field" for="ad-w">Reason<select id="ad-w"><option>Too far today</option><option>Already on another visit</option><option>Unwell</option><option>Conflict of interest</option></select></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="agdeclinego" data-id="${el.dataset.id}">Send back to the agency</button></div>`);
  };
  ACT.agdeclinego = el => {
    const c = STATE.cases.find(x => x.id === el.dataset.id), why = document.getElementById('ad-w').value, u = me();
    agdecline0(el);
    c.declined = { by: u.name, why, t: TODAY };
    notify('agency:' + c.agency, 'Agent could not go: ' + c.id, u.name + ': ' + why + '. Please assign another agent.', 'agency');
    notify('admin', 'Visit reassigned: ' + c.id, u.name + ' could not go (' + why + ').', 'admin');
    U.closeModal(); U.toast('Sent back to your agency with the reason.');
  };

  // Seed: a visit waiting for agent Kofi to accept or decline
  if (STATE.cases && !STATE.cases.some(c => c.id === 'CASE-0424')) STATE.cases.push({ id: 'CASE-0424', project: 'SP-ACC-0158', kind: 'Missing props under a fresh slab', note: 'Props removed two days after the pour', date: '2026-11-22', by: 'Site worker (sample)', files: ['props.jpg'], agency: 'ag-insp', agent: 'a1', priority: 'Urgent', status: 'Agent assigned',
    steps: [{ t: '2026-11-22 16:05', who: 'Public', what: 'Report received with 1 photo' }, { t: '2026-11-22 16:30', who: 'SiteProve operations', what: 'Sent to Assembly building inspectorate, urgent' }, { t: '2026-11-23 08:10', who: 'Assembly building inspectorate', what: 'Assigned to agent Kofi Asare' }] });
  sweep();
  // ---------- Run checks after each render ----------
  window.BC_FLOWS = { mount() { sweep(); return null; }, nextBox, attempt };
})();
