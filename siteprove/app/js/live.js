/* SiteProve prototype: the live side of administration.
   - Live control map: every site as a pin (colour = level), active sites pulse, deliveries move along the road,
     stop-work sites and "danger now" reports flash red. Click a pin to open the site.
   - Danger now: anyone on or near a site can raise a red alert (crack, missing props, collapse risk, fire, live
     wires). It reaches the assembly desk and SiteProve at once with a timer that runs until someone responds.
   - Ledger: levies, fees and payouts with actions on every row (mark paid or unpaid, adjust, waive). Every action
     needs a reason and goes in the audit log. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, U = window.BC_UI, V = window.BC_VIEWS, G = window.BC_GEO;
  const { esc, project, record, STATE, ACT, TODAY, chip } = U;
  const me = () => STATE.user || {};
  const notify = (to, t, b, l) => V.notify && V.notify(to, t, b, l);
  const isAdmin = u => u.role === 'admin' && !u.desk;
  const staff = u => u.role === 'admin';
  const audit = what => STATE.audit && STATE.audit.unshift({ t: TODAY + ' ' + new Date().toTimeString().slice(0, 5), who: me().name || 'System', what });
  const rerender = () => window.BC_APP.render();
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  // ---------- Danger now ----------
  STATE.dangers = STATE.dangers || [{ id: 'DN-0007', pid: 'SP-ACC-0160', what: 'Leaning or bulging wall', detail: 'Gable wall on the second floor is leaning out over the lane.', people: true, at: Date.now() - 6.5 * 60000, by: 'Passer-by (sample)', status: 'Open' }];
  STATE.notices = STATE.notices || {};
  if (!(STATE.notices['SP-ACC-0160'] || []).some(n => n.kind === 'bad')) (STATE.notices['SP-ACC-0160'] = STATE.notices['SP-ACC-0160'] || []).push({ kind: 'bad', text: 'Stop-work notice issued by the assembly on 2 Nov. No work may continue until it is lifted.', date: '2026-11-02' });
  const WHAT = ['Crack in a column, beam or slab', 'Missing or removed props', 'Leaning or bulging wall', 'Collapse has started', 'Fire or exposed live wires', 'Something else that could hurt people'];
  ACT.danger = el => {
    const pid = el.dataset.id;
    U.modal(`<div class="danger-modal"><h2>Danger now</h2><p class="small">For danger to people now. ${pid ? 'Site <span class="code">' + esc(pid) + '</span>.' : ''} <b>If anyone is hurt or trapped, call 112 first.</b></p>
      <div class="dn-what" role="radiogroup" aria-label="What is happening">${WHAT.map((w, i) => `<label><input type="radio" name="dn-w" value="${esc(w)}" ${i === 0 ? 'checked' : ''}><span>${esc(w)}</span></label>`).join('')}</div>
      <label class="check"><input type="checkbox" id="dn-p"> People are on or next to the site right now</label>
      ${U.uploader({ id: 'dn-ph', label: 'Photo, if it is safe to take one', kind: 'image', multiple: false })}
      <label class="field" for="dn-n">Anything else<input id="dn-n" type="text" placeholder="Which side, which floor"></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger lg" data-act="dangergo" data-id="${esc(pid || '')}">Send red alert</button></div></div>`);
  };
  ACT.dangergo = el => {
    const pid = el.dataset.id || 'SP-ACC-0151', what = (document.querySelector('[name=dn-w]:checked') || {}).value;
    const d = { id: 'DN-' + String(8 + STATE.dangers.length).padStart(4, '0'), pid, what, detail: document.getElementById('dn-n').value.trim(), people: document.getElementById('dn-p').checked, at: Date.now(), by: me().name || 'Anonymous', byKey: (V.myKeys ? V.myKeys()[0] : ''), status: 'Open' };
    STATE.dangers.unshift(d); U.clearPicked('dn-ph');
    notify(['desk', 'admin'], 'DANGER NOW: ' + what, project(pid).name + ' (' + pid + ')' + (d.people ? '. People at risk.' : '.'), 'desk');
    audit('Danger now ' + d.id + ' at ' + pid + ': ' + what);
    U.closeModal(); U.toast('Red alert sent to the assembly desk. Keep away from the structure. If anyone is hurt, call 112.'); rerender();
  };
  ACT.dangerresp = el => {
    const d = STATE.dangers.find(x => x.id === el.dataset.id);
    d.status = 'Responding'; d.resp = { by: me().name, at: Date.now() };
    audit(d.id + ': responding after ' + mmss(d.resp.at - d.at));
    if (d.byKey) notify(d.byKey, 'Help is on the way', 'The assembly is responding to your report at ' + project(d.pid).name + '.', 'p-' + d.pid);
    U.toast('Marked as responding after ' + mmss(d.resp.at - d.at) + '. The reporter has been told.'); rerender();
  };
  ACT.dangerclose = el => {
    U.modal(`<h2>Close the alert</h2><label class="field" for="dc-a">What was done<select id="dc-a"><option>Site made safe on the spot</option><option>Stop-work notice issued</option><option>Area cordoned, engineer called</option><option>False alarm, checked on site</option></select></label><div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dangerclosego" data-id="${el.dataset.id}">Close</button></div>`);
  };
  ACT.dangerclosego = el => {
    const d = STATE.dangers.find(x => x.id === el.dataset.id), a = document.getElementById('dc-a').value;
    d.status = 'Closed'; d.closed = { by: me().name, at: Date.now(), action: a };
    if (/Stop-work/.test(a)) (STATE.notices[d.pid] = STATE.notices[d.pid] || []).push({ kind: 'bad', text: 'Stop-work notice issued by the assembly after a danger report. No work may continue until it is lifted.', date: TODAY });
    audit(d.id + ' closed: ' + a); U.closeModal(); U.toast('Closed: ' + a + '.'); rerender();
  };
  function alertsHtml(u) {
    const open = STATE.dangers.filter(d => d.status !== 'Closed');
    if (!open.length || !staff(u)) return '';
    return `<section class="redalerts" aria-live="polite">${open.map(d => { const p = project(d.pid); return `<div class="ra ${d.status === 'Open' ? 'open' : 'resp'}">
      <span class="ra-dot" aria-hidden="true"></span>
      <div><b>DANGER NOW · ${esc(d.what)}</b><span>${esc(p.name)}, ${esc(p.area)} · <span class="code">${d.pid}</span>${d.people ? ' · people at risk' : ''}${d.detail ? ' · ' + esc(d.detail) : ''}</span></div>
      <div class="ra-timer"><span>${d.status === 'Open' ? 'No response for' : 'Responded after'}</span><b class="num" data-since="${d.at}" ${d.resp ? `data-until="${d.resp.at}"` : ''}>${mmss((d.resp ? d.resp.at : Date.now()) - d.at)}</b></div>
      <div class="row">${d.status === 'Open' ? `<button class="btn sm primary" data-act="dangerresp" data-id="${d.id}">Respond</button>` : ''}<button class="btn sm" data-act="dangerclose" data-id="${d.id}">Close</button><a class="btn sm quiet" href="#p-${d.pid}">Site</a></div></div>`; }).join('')}</section>`;
  }

  // ---------- Live control map ----------
  function liveMap() {
    const recs = D.PROJECTS.map(record).filter(r => G.inMap(r.p.lat, r.p.lng));
    const pts = recs.map(r => ({ r, ...G.toPx(r.p.lat, r.p.lng) }));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    let x0 = Math.min(...xs) - 90, x1 = Math.max(...xs) + 90, y0 = Math.min(...ys) - 70, y1 = Math.max(...ys) + 70;
    let w = Math.min(G.MAP.size, Math.max(x1 - x0, y1 - y0)), h = w;
    x0 = Math.max(0, Math.min((x0 + x1) / 2 - w / 2, G.MAP.size - w)); y0 = Math.max(0, Math.min((y0 + y1) / 2 - h / 2, G.MAP.size - h));
    const stop = id => (STATE.notices[id] || []).some(n => n.kind === 'bad');
    const danger = STATE.dangers.filter(d => d.status !== 'Closed');
    const trucks = [];
    SD.SUPPLIERS.forEach(s => (s.fleet || []).forEach(f => { const p = project(f.to); if (p && /road/i.test(f.status) && G.inMap(s.lat, s.lng)) trucks.push({ a: G.toPx(s.lat, s.lng), b: G.toPx(p.lat, p.lng), f, s }); }));
    // a few deliveries from recent sales, so the map always shows movement
    STATE.sales.filter(x => x.project && !x.delivered && project(x.project)).slice(0, 3).forEach(x => { const s = SD.SUPPLIERS.find(v => v.id === x.sid), p = project(x.project); if (s && G.inMap(s.lat, s.lng) && !trucks.some(t => t.f.sale === x.id)) trucks.push({ a: G.toPx(s.lat, s.lng), b: G.toPx(p.lat, p.lng), f: { load: x.id, to: x.project, sale: x.id }, s }); });
    const col = r => ({ full: '#2c7a4b', high: '#3d6b8c', part: '#d99a06', low: '#b5432f' })[r.sc.level.key];
    const k = w / 520, R = 6 * k;
    const svg = `<svg class="live-svg" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="Live map: ${pts.length} sites, ${trucks.length} deliveries on the road, ${danger.length} danger alerts">
      <image href="${G.MAP.src}" x="0" y="0" width="${G.MAP.size}" height="${G.MAP.size}" opacity=".55" preserveAspectRatio="none"/>
      <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#0e1316" opacity=".55"/>
      ${trucks.map((t, i) => `<g class="truck"><path id="tr${i}" d="M${t.a.x},${t.a.y} L${t.b.x},${t.b.y}" stroke="#f5b81c" stroke-width="${1.4 * k}" stroke-dasharray="${5 * k} ${4 * k}" fill="none" opacity=".75"/>
        <circle r="${4.5 * k}" fill="#f5b81c" stroke="#0e1316" stroke-width="${1.2 * k}">${still() ? `<animateMotion dur="1s" fill="freeze" keyPoints=".6;.6" keyTimes="0;1" calcMode="linear"><mpath href="#tr${i}"/></animateMotion>` : `<animateMotion dur="${9 + i * 3}s" repeatCount="indefinite" rotate="auto"><mpath href="#tr${i}"/></animateMotion>`}<title>${esc(t.f.load)} to ${esc(t.f.to)}</title></circle></g>`).join('')}
      ${pts.map(p => { const s = stop(p.r.p.id), active = p.r.p.stageNow !== 'complete';
        return `<a href="#p-${p.r.p.id}" class="pin ${s ? 'stop' : ''}" aria-label="${esc(p.r.p.name)}: ${p.r.sc.pct}%${s ? ', stop-work' : ''}">
          ${active && !still() ? `<circle cx="${p.x}" cy="${p.y}" r="${R}" fill="none" stroke="${s ? '#ff5a3c' : col(p.r)}" stroke-width="${1.5 * k}" class="pulse"/>` : ''}
          ${s ? `<rect x="${p.x - R}" y="${p.y - R}" width="${2 * R}" height="${2 * R}" fill="#e0422b" transform="rotate(45 ${p.x} ${p.y})" class="${still() ? '' : 'blink'}"/>` : `<circle cx="${p.x}" cy="${p.y}" r="${R * .8}" fill="${col(p.r)}" stroke="#fff" stroke-width="${1.2 * k}"/>`}
          <title>${esc(p.r.p.name)} · ${p.r.sc.pct}%${s ? ' · STOP-WORK' : ''}</title></a>`; }).join('')}
      ${danger.map(d => { const p = project(d.pid), q = G.toPx(p.lat, p.lng); return `<a href="#p-${d.pid}" class="dz" aria-label="Danger now at ${esc(p.name)}"><circle cx="${q.x}" cy="${q.y}" r="${R * 3}" fill="#e0422b" opacity=".22" class="${still() ? '' : 'dzp'}"/><circle cx="${q.x}" cy="${q.y}" r="${R * 1.3}" fill="#e0422b" stroke="#fff" stroke-width="${1.5 * k}"/><text x="${q.x + R * 2}" y="${q.y - R * 1.6}" fill="#fff" font-size="${11 * k}" font-family="IBM Plex Mono, monospace" font-weight="700">DANGER ${d.status === 'Open' ? 'NOW' : '· RESPONDING'}</text></a>`; }).join('')}
    </svg>`;
    const stops = pts.filter(p => stop(p.r.p.id)).length;
    return `<section class="live"><div class="live-head"><h2>Live control</h2><span class="live-dot" aria-hidden="true"></span><span class="small">Updated ${new Date().toTimeString().slice(0, 5)}</span></div>
      <div class="live-kpis"><a href="#explore"><b class="num">${pts.filter(p => p.r.p.stageNow !== 'complete').length}</b><span>Sites building now</span></a><a href="#admin" data-act="atab" data-k="money"><b class="num">${trucks.length}</b><span>Deliveries on the road</span></a><a href="#desk" class="${stops ? 'warn' : ''}"><b class="num">${stops}</b><span>Stop-work orders</span></a><a href="#desk" class="${danger.length ? 'bad' : ''}"><b class="num">${danger.length}</b><span>Danger alerts open</span></a></div>
      <div class="live-body"><div class="live-map">${svg}</div><div class="live-feed"><h3>Happening now</h3><ol>
        ${danger.map(d => { const p = project(d.pid); return `<li class="bad"><a href="#p-${d.pid}"><b>Danger: ${esc(d.what)}</b><span>${esc(p.name)} · ${d.status === 'Open' ? 'no response yet' : 'responding'}</span></a></li>`; }).join('')}
        ${pts.filter(p => stop(p.r.p.id)).map(p => `<li class="warn"><a href="#p-${p.r.p.id}"><b>Stop-work order</b><span>${esc(p.r.p.name)}, ${esc(p.r.p.area.split(',')[0])}</span></a></li>`).join('')}
        ${trucks.map(t => `<li class="move"><a href="#p-${t.f.to}"><b>On the road: ${esc(t.f.load)}</b><span>${esc(t.s.name.replace(/ \(sample\)/, ''))} → ${esc(project(t.f.to).name)}</span></a></li>`).join('')}
        ${(STATE.disputes || []).filter(d => d.stage !== 'closed').map(d => `<li class="dsp"><a href="#dispute-${d.id}"><b>Problem ${d.id}: ${esc(d.claim.toLowerCase())}</b><span>With ${esc(d.stage === 'vendor' ? 'the vendor' : d.stage === 'review' ? 'SiteProve' : d.stage === 'buyer' ? 'the buyer' : d.stage === 'mediation' ? 'the assembly desk' : 'an outside body')}</span></a></li>`).join('')}
      </ol></div></div><div class="live-legend"><span><i style="background:#2c7a4b"></i>100%</span><span><i style="background:#3d6b8c"></i>80 to 99%</span><span><i style="background:#d99a06"></i>50 to 79%</span><span><i style="background:#b5432f"></i>Under 50%</span><span><i class="tr"></i>Delivery</span><span><i class="st"></i>Stop-work</span></div></section>`;
  }
  V.liveMap = liveMap;

  // ---------- Ledger with actions on every row ----------
  function seedLedger() {
    if (STATE.ledger) return;
    const L = STATE.ledger = [];
    D.PROJECTS.forEach((p, i) => L.push({ id: 'LV-' + p.id.slice(-4), kind: 'Registration levy', party: p.owner, project: p.id, amount: 150, due: '2026-10-31', status: i % 5 === 1 ? 'Unpaid' : i % 7 === 3 ? 'Overdue' : 'Paid' }));
    D.PROJECTS.filter(p => p.floors > 1).slice(0, 10).forEach((p, i) => L.push({ id: 'IN-' + p.id.slice(-4), kind: 'Panel inspection fee', party: p.owner, project: p.id, amount: 600, due: '2026-11-15', status: i % 4 === 2 ? 'Unpaid' : 'Paid' }));
    STATE.sales.slice(0, 12).forEach((x, i) => L.push({ id: 'VF-' + x.id.slice(-5), kind: 'Vendor invoice fee', party: SD.SUPPLIERS.find(s => s.id === x.sid).name.replace(/ \(sample\)/, ''), project: x.project || '', amount: 2, due: '2026-11-30', status: i % 6 === 0 ? 'Unpaid' : 'Paid' }));
    STATE.sales.filter(x => x.paid && x.paid.mode === 'held').forEach(x => L.push({ id: 'PO-' + x.id.slice(-5), kind: 'Payout to vendor', party: SD.SUPPLIERS.find(s => s.id === x.sid).name.replace(/ \(sample\)/, ''), project: x.project || '', amount: Math.round((V.supplyHelpers.saleTotal(x)) || 0), due: x.paid.date || TODAY, status: x.paid.released ? 'Paid' : x.paid.dispute ? 'On hold' : 'Unpaid' }));
  }
  const ST = [['Paid', '#2c7a4b'], ['Unpaid', '#d99a06'], ['Overdue', '#b5432f'], ['On hold', '#3d6b8c'], ['Waived', '#9aa3a8']];
  V.ledger = function () {
    const u = me(); if (!isAdmin(u)) return V.signin(); seedLedger();
    const L = STATE.ledger, X = window.BC_XF, kinds = [...new Set(L.map(r => r.kind))];
    const sum = f => L.filter(f).reduce((a, r) => a + r.amount, 0);
    const html = `<div class="pagehead"><div><h1>Ledger</h1><p>Levies, fees and payouts. Select a slice to filter. Every change needs a reason and is logged.</p></div></div>
      <div class="dash" data-xf="ledger">
        <div class="dash-kpis"><div class="dk"><b class="num">GH¢${sum(r => r.status === 'Paid').toLocaleString('en-GB')}</b><span>Paid</span></div><div class="dk"><b class="num">GH¢${sum(r => /Unpaid|Overdue/.test(r.status)).toLocaleString('en-GB')}</b><span>Waiting to be paid</span></div><div class="dk"><b class="num">${L.filter(r => r.status === 'Overdue').length}</b><span>Overdue</span></div><div class="dk"><b class="num" data-xf-kpi="count" data-src="lg">${L.length}</b><span>Rows shown</span></div></div>
        <div class="xf-active-bar light" data-xf-active data-hint="Select a slice or bar to filter. Esc clears."></div>
        <div class="dash-grid"><section class="dtile"><h3>By status</h3>${X.donut({ src: 'lg', dim: 'st', title: 'rows', cats: ST.map(([v, c]) => ({ v, label: v, color: c })) })}</section>
          <section class="dtile"><h3>By kind</h3>${X.bars({ src: 'lg', dim: 'kind', title: 'Rows by kind', cats: kinds.map(k => ({ v: k, label: k })) })}</section></div>
        <section class="dtile"><div class="tablewrap"><table class="ledger"><thead><tr><th>Ref</th><th>Kind</th><th>Who</th><th>Project</th><th class="n">Amount</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>
          ${L.map(r => `<tr data-xf-row="lg" data-f-st="${r.status}" data-f-kind="${esc(r.kind)}"><td class="code">${r.id}</td><td>${esc(r.kind)}</td><td>${esc(r.party)}</td><td>${r.project ? `<a class="code" href="#p-${r.project}">${r.project}</a>` : ''}</td><td class="n num">GH¢${r.amount.toLocaleString('en-GB')}</td><td class="small">${U.fmtDate(r.due)}</td><td>${chip(r.status === 'Paid' ? 'verified' : r.status === 'Overdue' ? 'failed' : r.status === 'Waived' ? 'upcoming' : 'pending', r.status)}</td>
            <td><div class="row nw">${r.status !== 'Paid' ? `<button class="btn sm" data-act="ledg" data-id="${r.id}" data-a="paid">Mark paid</button>` : `<button class="btn sm quiet" data-act="ledg" data-id="${r.id}" data-a="unpaid">Mark unpaid</button>`}<button class="btn sm quiet" data-act="ledg" data-id="${r.id}" data-a="adjust">Adjust</button>${/Unpaid|Overdue/.test(r.status) ? `<button class="btn sm quiet" data-act="ledg" data-id="${r.id}" data-a="waive">Waive</button>` : ''}</div></td></tr>`).join('')}
        </tbody></table></div><p class="muted small" data-xf-empty="lg" hidden>Nothing for this filter.</p></section>
      </div>`;
    return { title: 'Ledger', nav: 'portal', html };
  };
  const LBL = { paid: 'Mark as paid', unpaid: 'Mark as unpaid', adjust: 'Adjust the amount', waive: 'Waive it' };
  ACT.ledg = el => {
    const r = STATE.ledger.find(x => x.id === el.dataset.id), a = el.dataset.a;
    U.modal(`<h2>${LBL[a]}: ${r.id}</h2><p class="small muted">${esc(r.kind)} · ${esc(r.party)} · GH¢${r.amount.toLocaleString('en-GB')}</p>
      ${a === 'adjust' ? `<label class="field" for="lg-a">New amount (GH¢)<input id="lg-a" type="number" min="0" value="${r.amount}"></label>` : ''}
      ${a === 'paid' ? `<label class="field" for="lg-r">Payment reference<input id="lg-r" type="text" placeholder="MoMo or bank reference"></label>` : ''}
      <label class="field" for="lg-w">Reason (required, kept in the audit log)<textarea id="lg-w" rows="2"></textarea></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="ledggo" data-id="${r.id}" data-a="${a}">Save</button></div>`);
  };
  ACT.ledggo = el => {
    const r = STATE.ledger.find(x => x.id === el.dataset.id), a = el.dataset.a, why = document.getElementById('lg-w').value.trim();
    if (!why) { U.toast('A reason is required.'); document.getElementById('lg-w').focus(); return; }
    const before = r.status + ', GH¢' + r.amount;
    if (a === 'paid') { r.status = 'Paid'; r.ref = (document.getElementById('lg-r') || {}).value; }
    if (a === 'unpaid') r.status = 'Unpaid';
    if (a === 'waive') r.status = 'Waived';
    if (a === 'adjust') r.amount = +document.getElementById('lg-a').value || 0;
    audit('Ledger ' + r.id + ': ' + LBL[a].toLowerCase() + ' (was ' + before + '). Reason: ' + why);
    U.closeModal(); U.toast(r.id + ' updated and logged.'); rerender();
  };

  // ---------- Put it on the screens ----------
  const admin0 = V.admin;
  V.admin = function () {
    const v = admin0.apply(this, arguments), u = me();
    if (!isAdmin(u)) return v;
    const top = alertsHtml(u) + ((STATE.adminTab || 'overview') === 'overview' ? liveMap() : '');
    return Object.assign({}, v, { html: v.html.replace('<div class="admin-tabs"', top + '<div class="admin-tabs"') });
  };
  const desk0 = V.desk;
  if (desk0) V.desk = function () { const v = desk0.apply(this, arguments); return Object.assign({}, v, { html: alertsHtml(me()) + v.html }); };

  // The red button on project pages and in the site workspace
  function mount(root) {
    const h = location.hash, m = h.match(/^#(?:p|site)-(SP-[A-Z]+-\d+)/) || (/^#site-/.test(h) ? [0, 'SP-ACC-0151'] : null);
    if (m && !root.querySelector('.dangerbtn')) {
      const rep = root.querySelector('[data-act=report]'), host = rep ? rep.closest('section') : root.querySelector('.pagehead');
      if (host) host.insertAdjacentHTML(rep ? 'afterbegin' : 'beforeend', `<button class="btn dangerbtn" data-act="danger" data-id="${m[1]}"><span aria-hidden="true">!</span>Danger now</button>`);
    }
    const timers = root.querySelectorAll('[data-since]');
    if (!timers.length) return null;
    const iv = setInterval(() => timers.forEach(t => { if (!t.dataset.until) t.textContent = mmss(Date.now() - +t.dataset.since); }), 1000);
    return () => clearInterval(iv);
  }
  window.BC_LIVE = { mount, liveMap };
})();
