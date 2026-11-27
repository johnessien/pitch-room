/* SiteProve prototype: who sees what.
   Research basis (25 Nov 2026): public-record products keep safety information free and charge for depth
   (vehicle history checks: basic facts free, the full history paid; sellers often share the full report free).
   The SiteProve playbook adds: the checker is free, the party that gains pays, never charge the public for safety.
   So:
   - Visitor (no account): the score, level, last checks by level, notices and stop-work orders, report a concern.
   - Client (free account): plus who is building it, the inspection and test record and materials, for 5 sites a month.
   - Premium (GH¢30 a month, sample price to test): every site, plans and changes, purchases and contracts,
     comparisons and alerts.
   - Professionals, vendors, agencies, agents and SiteProve staff: their own workspace with a left sidebar that shows
     only their sections. In the live version the server enforces this; here the page only hides what a role may not see. */
(function () {
  'use strict';
  const D = window.BC_DATA, U = window.BC_UI;
  const { esc, fmtDate, project, record, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS;
  const PRICE = 30, FREE_SITES = 5;
  const me = () => STATE.user || null;
  const month = TODAY.slice(0, 7);
  STATE.recViews = STATE.recViews || {};
  STATE.agentTab = STATE.agentTab || 'jobs';
  STATE.agentReports = STATE.agentReports || [
    { id: 'AR-1A', agent: 'a1', project: 'SP-ACC-0151', title: 'Slab 2 props and rebar spacing', sev: 'Medium', findings: 'Props at 1.2 m centres on the east bay. Rebar spacing wider than drawn on two strips.', rec: 'Close the spacing before the pour and re-check.', meas: [['Y12 spacing', '150 mm', '160 to 175 mm'], ['Prop centres', '1.2 m', '1.2 m']], files: ['slab2-east.jpg', 'rebar-tape.jpg', 'site-notes.pdf'], status: 'Reviewed', date: '2026-11-18' },
    { id: 'AR-1B', agent: 'a1', project: 'SP-ACC-0160', title: 'Neighbour report: cracks on boundary wall', sev: 'Low', findings: 'Hairline shrinkage cracks in render only. No movement in the blockwork.', rec: 'Monitor. No action needed now.', meas: [['Crack width', 'under 0.3 mm', '0.2 mm']], files: ['wall-north.jpg'], status: 'Draft', date: '2026-11-24' }];

  // ---------- Access level ----------
  function access(u) {
    u = u === undefined ? me() : u;
    if (u && u.role === 'admin' && !u.desk && STATE.viewAs) return STATE.viewAs;
    if (!u) return 'visitor';
    if (u.role === 'public') return u.premium ? 'premium' : 'client';
    return 'pro';
  }
  function allowance(u) {
    const k = (u.key || u.name) + ':' + month;
    return (STATE.recViews[k] = STATE.recViews[k] || []);
  }
  function canSeeTier(tier, pid) {
    const a = access();
    if (a === 'pro' || a === 'premium') return true;
    if (a === 'visitor') return false;
    if (tier === 'premium') return false;
    const used = allowance(me());
    return used.includes(pid) || used.length < FREE_SITES;
  }
  function consume(pid) { const u = me(); if (access(u) !== 'client') return; const used = allowance(u); if (!used.includes(pid) && used.length < FREE_SITES) used.push(pid); }

  // ---------- Sidebars ----------
  const I = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', sign: 'M4 20h16M6 16l9.5-9.5a2.1 2.1 0 0 1 3 3L9 19H6z', check: 'M4 12l5 5L20 6',
    alert: 'M12 3l10 18H2zM12 10v5M12 18h.01', inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5', store: 'M4 9l2-5h12l2 5M4 9v11h16V9M4 9h16M9 20v-6h6v6',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', map: 'M9 4l6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14', doc: 'M6 3h9l5 5v13H6zM14 3v6h6',
    star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', truck: 'M2 6h12v10H2zM14 10h4l3 3v3h-7zM6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4'
  };
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k] || I.list}"/></svg>`;
  function toSignCount(u) { return V.toSign ? V.toSign(u).length : 0; }
  function nav(u) {
    const h = (location.hash || '#home').slice(1), sign = toSignCount(u);
    const dsp = () => { const k = V.myKeys ? V.myKeys(u) : []; return (STATE.disputes || []).filter(d => (d.stage === 'vendor' && k.includes('vendor:' + d.sid)) || (d.stage === 'review' && u.role === 'admin' && !u.desk) || (d.stage === 'buyer' && k.includes('buyer:' + d.buyer)) || (d.stage === 'mediation' && u.desk)).length; };
    const PROB = () => ({ label: 'Problems', icon: 'alert', href: '#disputes', on: /^dispute/.test(h), badge: dsp() });
    const A = (label, icon, href, on, badge) => ({ label, icon, href, on, badge });
    const T = (label, icon, k, badge) => ({ label, icon, act: 'atab', k, on: h === 'admin' && (STATE.adminTab || 'overview') === k, badge });
    const S = (label, icon, id, k, badge) => ({ label, icon, act: 'suptab', id, k, on: /^supply/.test(h) && ((STATE.supTab || {})[id] || 'overview') === k, badge });
    const G = (label, icon, k, badge) => ({ label, icon, act: 'agtab', k, on: h === 'agent' && STATE.agentTab === k, badge });
    const prof = A('Profile and signature', 'user', '#profile', h === 'profile');
    if (u.role === 'admin' && !u.desk) {
      const certs = Object.values(STATE.certFlows || {}).filter(f => /draft|attention/.test(f.status)).length;
      return [T('Overview', 'chart', 'overview'), T('Certificates', 'sign', 'certs', certs), T('Verification', 'check', 'verify'), T('Reports', 'alert', 'reports'), T('Data requests', 'inbox', 'requests'), T('Vendors', 'store', 'supply'), T('Price watch', 'chart', 'prices'), T('Agencies', 'map', 'agencies'), T('Payments', 'cash', 'money'), T('Audit log', 'list', 'audit'), PROB(), A('Ledger', 'cash', '#ledger', h === 'ledger'), A('Activity trail', 'clock', '#activity', h === 'activity'), A('See as others see', 'eye', '#seeas', h === 'seeas'), A('Assembly desk', 'map', '#desk', h === 'desk'), prof];
    }
    if (u.desk) return [A('Assembly desk', 'chart', '#desk', h === 'desk'), PROB(), A('To sign', 'sign', '#tosign', h === 'tosign', sign), prof];
    if (u.role === 'pro') return [A('My portal', 'home', '#portal-pro', h === 'portal-pro'), A('To sign', 'sign', '#tosign', h === 'tosign', sign), A('Site workspace', 'map', '#site-overview', /^site-/.test(h)), A('Materials', 'box', '#materials', h === 'materials'), prof];
    if (u.role === 'vendor') return [A('My company', 'home', '#portal-vendor', h === 'portal-vendor'), A('To sign', 'sign', '#tosign', h === 'tosign', sign), A('Team and projects', 'user', '#team', h === 'team'), A('Materials', 'box', '#materials', h === 'materials'), PROB(), prof];
    if (u.role === 'supplier') {
      const id = u.sid;
      if (id.startsWith('mk-')) return [S('Overview', 'chart', id, 'overview'), S('Batches', 'box', id, 'batches'), S('Where my products go', 'truck', id, 'sellers'), S('Certificates', 'doc', id, 'docs'), prof];
      return [S('Overview', 'chart', id, 'overview'), S('Business and visibility', 'eye', id, 'business'), S('Items, stock and prices', 'box', id, 'items'), S('Certified batches', 'check', id, 'stock'), S('Receive stock', 'truck', id, 'receive'), S('Sales and invoices', 'cash', id, 'sales'), S('Requests', 'inbox', id, 'orders'), S('Deliveries', 'truck', id, 'deliveries'), S('Staff today', 'user', id, 'staff'), S('Business documents', 'doc', id, 'docs'), PROB(), prof];
    }
    if (u.role === 'agency') return [A('Agency jobs', 'inbox', '#agency', h === 'agency'), A('Reports tracker', 'alert', '#disputes', /^dispute/.test(h)), prof];
    if (u.role === 'agent') {
      const open = (STATE.cases || []).filter(c => c.agent === u.agid && /Agent assigned|Accepted by agent/.test(c.status)).length;
      return [G('Jobs', 'inbox', 'jobs', open), G('My reports', 'doc', 'reports'), G('History', 'chart', 'history'), prof];
    }
    // public client
    const mine = Object.values(STATE.certFlows || {}).filter(f => V.myKeys && V.myKeys(u).includes(f.owner) && f.status === 'complete' && !f.paid).length;
    return [A('My space', 'home', '#me', h === 'me'), A('My documents', 'doc', '#docs', h === 'docs', mine), A('Explore sites', 'map', '#explore', h === 'explore'), Object.assign(PROB(), { label: 'Problems and reports' }), A(u.premium ? 'Premium plan' : 'Plans', 'star', '#plans', h === 'plans'), prof];
  }
  const WORKSPACE = /^(admin|activity|seeas|disputes|dispute-.+|ledger|desk|portal-pro|portal-vendor|supply.*|agency|agent|me|docs|profile|tosign|team|plans)$/;
  function wrap(view) {
    const u = me(), h = (location.hash || '#home').slice(1);
    if (!u || !WORKSPACE.test(h) || (h === 'plans' && !u)) return view;
    const items = nav(u);
    const roleKey = u.desk ? 'assembly' : u.role;
    const ROLE_LABEL = { admin: 'Administration', assembly: 'Assembly desk', supplier: 'Vendor workspace', vendor: 'Company workspace', pro: 'Professional', public: u.premium ? 'Client · Premium' : 'Client · Free', agency: 'Agency', agent: 'Field agent' };
    const side = `<aside class="side" aria-label="Your workspace">
      <div class="side-role"><span>${esc(ROLE_LABEL[roleKey] || 'Workspace')}</span><span>SiteProve</span></div>
      <div class="side-who"><i>${esc(u.ini)}</i><div><b>${esc(u.name)}</b><span>${esc(u.sub || '')}${u.premium ? ' · Premium' : ''}</span></div></div>
      <nav class="side-nav">${items.map(it => {
        const inner = `${ico(it.icon)}<span>${esc(it.label)}</span>${it.badge ? `<b class="side-badge">${it.badge}</b>` : ''}`;
        const cur = it.on ? ' aria-current="page"' : '';
        return it.href ? `<a class="side-i" href="${it.href}"${cur}>${inner}</a>` : `<button type="button" class="side-i" data-act="${it.act}" data-k="${it.k}" ${it.id ? `data-id="${it.id}"` : ''}${cur}>${inner}</button>`;
      }).join('')}</nav>
      <button type="button" class="side-out" data-act="signout">Sign out</button>
    </aside>`;
    return Object.assign({}, view, { html: `<div class="shell" data-role="${esc(u.role)}" data-look="${esc(roleKey)}">${side}<div class="shell-main">${view.html}</div></div>` });
  }
  ACT.agtab = el => { STATE.agentTab = el.dataset.k; if (location.hash !== '#agent') location.hash = 'agent'; else window.BC_APP.render(); };
  const supTab0 = ACT.suptab;
  ACT.suptab = el => { STATE.supTab = STATE.supTab || {}; STATE.supTab[el.dataset.id] = el.dataset.k; if (!/^#supply/.test(location.hash)) location.hash = 'supply'; else window.BC_APP.render(); };

  // ---------- Admin: one trail for everything, and previews as other people ----------
  V.activity = function () {
    const u = me(); if (!u || u.role !== 'admin') return V.signin();
    const rows = [];
    Object.values(STATE.certFlows || {}).forEach(f => { const p = project(f.pid); f.audit.forEach(a => rows.push({ t: a.t, who: a.who, what: a.what, kind: /Signed|Declined/.test(a.what) ? 'Signing' : 'Certificate', link: '#cert-' + f.pid, on: p.name })); });
    (STATE.audit || []).forEach(a => rows.push({ t: a.t, who: a.who, what: a.what, kind: /price|stock|item|certificate added|Hid|Showed|set as/i.test(a.what) ? 'Vendors' : /Report|case/i.test(a.what) ? 'Reports' : 'Approvals', link: '', on: '' }));
    (STATE.agentReports || []).filter(r => r.status === 'Submitted').forEach(r => rows.push({ t: r.date + ' 00:00', who: 'Field agent', what: 'Report submitted: ' + r.title, kind: 'Reports', link: '#p-' + r.project, on: r.project }));
    rows.sort((a, b) => (b.t || '').localeCompare(a.t || ''));
    const K = [['Signing', '#2f6f8f'], ['Certificate', '#4f8a68'], ['Approvals', '#d29d2b'], ['Vendors', '#7d6a9a'], ['Reports', '#c25b43']];
    const needs = V.toSign ? Object.values(STATE.certFlows || {}).filter(f => !/delivered/.test(f.status)) : [];
    const html = `<div class="pagehead"><div><h1>Activity trail</h1><p>What happened, who did it, and what still needs a signature. Select a slice to filter.</p></div></div>
      <div class="dash" data-xf="act">
        <div class="dash-kpis">${needs.map(f => { const p = project(f.pid); return `<a class="dk dk-link" href="#cert-${f.pid}"><b class="num">${f.parties.filter(x => x.status === 'signed').length}/${f.parties.length}</b><span>${esc(p.name)}: ${esc(window.BC_SIGN_STATE.waitingOn(f) || 'done')}</span></a>`; }).join('')}<div class="dk"><b class="num" data-xf-kpi="count" data-src="ev">${rows.length}</b><span>Events shown</span></div></div>
        <div class="xf-active-bar light" data-xf-active data-hint="Select a slice to filter. Esc clears."></div>
        <div class="dash-grid"><section class="dtile"><h3>By kind</h3>${window.BC_XF.donut({ src: 'ev', dim: 'kind', title: 'events', cats: K.map(([v, c]) => ({ v, label: v, color: c })) })}</section>
        <section class="dtile"><h3>Trail</h3><ol class="trail">${rows.slice(0, 80).map(r => `<li data-xf-row="ev" data-f-kind="${r.kind}"><span class="code">${esc(r.t)}</span><span class="tr-k" style="--c:${(K.find(k => k[0] === r.kind) || K[2])[1]}">${r.kind}</span><span><b>${esc(r.who)}</b> ${esc(r.what)}${r.on ? ' <span class="muted">· ' + esc(r.on) + '</span>' : ''}</span>${r.link ? `<a class="btn sm quiet" href="${r.link}">Open</a>` : '<span></span>'}</li>`).join('')}</ol><p class="muted small" data-xf-empty="ev" hidden>Nothing for this filter.</p></section></div>
      </div>`;
    return { title: 'Activity trail', nav: 'portal', html };
  };
  V.seeAs = function () {
    const u = me(); if (!u || u.role !== 'admin') return V.signin();
    const opts = [['visitor', 'Visitor', 'No account. Score, level, notices and checks by level.'], ['client', 'Free client', 'Plus who is building it and every check, 5 sites a month.'], ['premium', 'Premium client', 'Everything, including plans, purchases and contracts.']];
    const html = `<div class="pagehead"><div><h1>See as others see</h1><p>Open any project the way a visitor or client sees it. Your admin view stays one click away.</p></div></div>
      <div class="seg3 seeas" role="radiogroup" aria-label="View as">${opts.map(([k, n, d]) => `<button role="radio" aria-checked="${STATE.viewAs === k}" data-act="viewas" data-v="${k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
      <div class="row" style="margin-top:14px"><a class="btn primary" href="#p-SP-ACC-0151">Open the sample house</a><a class="btn" href="#materials">Open materials as a buyer</a>${STATE.viewAs ? '<button class="btn quiet" data-act="viewas" data-v="">Back to admin view</button>' : ''}</div>
      <p class="small muted" style="margin-top:12px">Vendor workspaces: sign in as the vendor from the sign-in page to see exactly what they see.</p>`;
    return { title: 'See as others see', nav: 'portal', html };
  };
  ACT.viewas = el => { STATE.viewAs = el.dataset.v || null; U.toast(STATE.viewAs ? 'Now seeing projects as: ' + el.textContent.trim().split('\n')[0] : 'Back to the admin view.'); window.BC_APP.render(); };

  // ---------- After render: lock sections the viewer may not see ----------
  function mount(root) {
    const h = (location.hash || '').slice(1), m = h.match(/^p-(.+)$/);
    if (m) {
      const pid = m[1], a = access();
      if (a === 'client') consume(pid);
      root.querySelectorAll('[data-tier]').forEach(sec => { if (!canSeeTier(sec.dataset.tier, pid)) lock(sec, sec.dataset.tier); });
      const head = root.querySelector('.pagehead');
      if (head && STATE.viewAs && me() && me().role === 'admin') head.insertAdjacentHTML('beforebegin', `<div class="tierbar viewas"><span>${ico('eye')}Admin preview: you are seeing this as a ${esc(STATE.viewAs)}.</span><button class="btn sm" data-act="viewas" data-v="">Back to admin view</button></div>`);
      if (head && a !== 'pro' && a !== 'premium') head.insertAdjacentHTML('afterend', tierBar(a));
    }
    if (V.mountSignatureEditor) V.mountSignatureEditor(root);
    return null;
  }
  function tierBar(a) {
    if (a === 'visitor') return `<div class="tierbar"><span>${ico('eye')}You are seeing the public summary. Safety facts are always free.</span><div class="row"><button class="btn sm primary" data-act="freeacct">Create a free account</button><a class="btn sm quiet" href="#plans">Plans</a></div></div>`;
    const left = Math.max(0, FREE_SITES - allowance(me()).length);
    return `<div class="tierbar"><span>${ico('star')}Free account: <b>${left} of ${FREE_SITES}</b> full site records left in ${new Date(TODAY).toLocaleString('en-GB', { month: 'long' })}.</span><a class="btn sm primary" href="#plans">Premium · GH¢${PRICE} a month</a></div>`;
  }
  function lock(sec, tier) {
    const title = (sec.querySelector('h2, h3') || {}).textContent || 'More detail';
    const visitor = access() === 'visitor';
    const msg = tier === 'premium' ? 'Plans, changes, purchases and contracts are part of Premium.' : visitor ? 'Create a free account to see who is building it and every check behind the score.' : 'You have used this month’s free site records.';
    const cta = visitor ? `<button class="btn primary sm" data-act="freeacct">Create a free account</button>` : `<a class="btn primary sm" href="#plans">See Premium · GH¢${PRICE} a month</a>`;
    sec.classList.add('locked');
    sec.innerHTML = `<div class="lockcard"><h3>${esc(title)}</h3><div class="lock-lines" aria-hidden="true"><i></i><i></i><i></i></div><p>${ico('eye')}${esc(msg)}</p>${cta}</div>`;
  }
  ACT.freeacct = () => {
    U.modal(`<h2>Create a free account</h2><p class="small muted">Free: see who is building a site and every check behind its score, for ${FREE_SITES} sites a month. Follow sites and report concerns.</p>
      <label class="field">Your name<input id="fa-name" type="text" autocomplete="name"></label>
      <label class="field">Phone number<input id="fa-phone" type="tel" inputmode="tel" placeholder="024 000 0000" autocomplete="tel"></label>
      <p class="small muted">We send a one-time code to this number.</p>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="freeacctdo">Create account</button></div>`);
  };
  ACT.freeacctdo = () => {
    const n = (document.getElementById('fa-name').value || '').trim();
    if (!n) { U.toast('Add your name.'); return; }
    const ph = (document.getElementById('fa-phone').value || '').replace(/\D/g, '');
    if (ph.length < 9) { U.toast('Enter your phone number (10 digits).'); return; }
    STATE.otp = { name: n, phone: ph, code: String(100000 + Math.floor(Math.random() * 899999)) };
    otpStep('');
  };
  function otpStep(msg) {
    const o = STATE.otp, box = document.querySelector('#overlay .modal');
    box.innerHTML = `<h2>Enter the code</h2><p class="small">We sent a 6-digit code to ${'*'.repeat(o.phone.length - 3)}${o.phone.slice(-3)}.</p><p class="small muted">Prototype: your code is <b class="code">${o.code}</b> <span class="sim">simulated SMS</span></p>
      <label class="field">Code<input id="fa-otp" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000"></label>${msg}
      <div class="row spread" style="margin-top:12px"><button class="btn quiet" data-act="otpnew">Send a new code</button><button class="btn primary" data-act="otpgo">Confirm</button></div>`;
    const i = document.getElementById('fa-otp'); if (i) i.focus();
  }
  ACT.otpnew = () => { STATE.otp.code = String(100000 + Math.floor(Math.random() * 899999)); STATE.tries && delete STATE.tries.otp; otpStep('<p class="small">New code sent. The old one no longer works.</p>'); };
  ACT.otpgo = () => {
    const o = STATE.otp, v = (document.getElementById('fa-otp').value || '').trim(), F = window.BC_FLOWS;
    const r = F ? F.attempt('otp', v === o.code) : { left: 3 };
    if (r.locked) { otpStep(V.nextBox({ tone: 'bad', title: 'Too many wrong codes', tries: 0, lines: ['For your safety, codes are paused for 10 minutes. Then send a new code.'] })); return; }
    if (v !== o.code) { otpStep(V.nextBox({ tone: 'warn', title: 'That code does not match', tries: r.left, lines: ['Check the latest SMS. Codes expire after 5 minutes.'] })); return; }
    const n = o.name;
    STATE.user = { role: 'public', key: 'client-' + n.toLowerCase().replace(/\W+/g, '-'), name: n, sub: 'Client, free plan', ini: n.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase() };
    U.closeModal(); U.toast('Welcome, ' + n + '. Your free account is ready.'); window.BC_APP.render();
  };

  // ---------- Plans ----------
  V.plans = function () {
    const a = access();
    const card = (k, name, price, per, pts, cta) => `<article class="plan ${a === k ? 'cur' : ''}"><h2>${name}</h2><p class="plan-price"><b class="num">${price}</b><span>${per}</span></p><ul>${pts.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${cta}</article>`;
    const html = `<div class="pagehead"><div><h1>Plans</h1><p>Safety facts stay free for everyone. Pay only for depth.</p></div></div>
      <div class="plans">
        ${card('visitor', 'Visitor', 'Free', 'no account', ['Score and level of every site', 'Stop-work orders and notices', 'Checks by level, on the map', 'Report a concern'], a === 'visitor' ? '<span class="plan-cur">You are here</span>' : '')}
        ${card('client', 'Client', 'Free', 'with an account', ['Everything for visitors', `Who is building it and every check, for ${FREE_SITES} sites a month`, 'Follow sites and get updates', 'Buy materials and track deliveries'], a === 'visitor' ? '<button class="btn primary" data-act="freeacct">Create a free account</button>' : a === 'client' ? '<span class="plan-cur">Your plan</span>' : '')}
        ${card('premium', 'Premium', 'GH¢' + PRICE, 'a month', ['Every site record, no limit', 'Plans, changes, purchases and contracts', 'Compare sites and contractors side by side', 'WhatsApp alerts when a site you follow changes', 'Certificates at member price'], a === 'premium' ? '<span class="plan-cur">Your plan</span>' : a === 'client' ? '<button class="btn primary" data-act="gopremium">Upgrade · Mobile Money</button>' : a === 'visitor' ? '<button class="btn" data-act="freeacct">Start with a free account</button>' : '')}
        ${card('pro', 'Professionals and vendors', 'Free', 'to list', ['A workspace for your sites, stock and team', 'Your public profile and score', 'Sign-offs and certificates', 'Paid tools come later'], a === 'pro' ? '<span class="plan-cur">Your workspace</span>' : '<a class="btn" href="#join">Join</a>')}
      </div>
      <p class="small muted">Prices are samples to test with real people before launch. Payments are simulated.</p>`;
    return { title: 'Plans', nav: 'home', html };
  };
  ACT.gopremium = () => {
    U.modal(`<h2>Upgrade to Premium</h2><table><tbody><tr><td>Premium, 1 month</td><td class="n num">GH¢${PRICE}.00</td></tr></tbody></table><p class="small muted">Mobile Money <span class="sim">simulated</span>. Cancel any time.</p><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="gopremiumdo">Pay GH¢${PRICE}</button></div>`);
  };
  ACT.gopremiumdo = () => { const u = me(); u.premium = true; u.sub = (u.sub || 'Client').replace(/, free plan$/, ''); U.closeModal(); U.toast('Premium is on. Every site record is open to you.'); window.BC_APP.render(); };

  // ---------- Profile ----------
  V.profile = function () {
    const u = me();
    if (!u) return { title: 'Profile', nav: 'signin', html: '<section class="panel stack" style="max-width:560px"><h1>Profile</h1><p>Sign in to see your profile.</p><a class="btn primary" href="#signin">Sign in</a></section>' };
    const p = u.pid ? window.BC_UI.pro(u.pid) : null;
    const facts = [['Account', u.sub || u.role], ['Identity', 'Ghana Card checked (simulated)'], p ? ['Licence', p.reg] : null, ['Phone', '024 *** **12 (sample)'], u.role === 'public' ? ['Plan', u.premium ? 'Premium' : 'Free'] : null].filter(Boolean);
    const html = `<div class="profile">
        <header class="profile-head"><i class="avatar-lg">${esc(u.ini)}</i><div><h1>${esc(u.name)}</h1><p>${esc(u.sub || '')}</p></div></header>
        <dl class="profile-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${V.signatureEditor ? V.signatureEditor() : ''}
        ${u.role === 'supplier' && !u.sid.startsWith('mk-') ? `<section class="panel"><h2>Visibility</h2><p class="small muted">Set it in Business and visibility.</p><button class="btn" data-act="suptab" data-id="${u.sid}" data-k="business">Open business settings</button></section>` : ''}
      </div>`;
    return { title: 'Profile', nav: 'portal', html };
  };

  // ---------- To sign, and documents ----------
  V.toSignPage = function () {
    const u = me(); if (!u) return V.signin();
    const list = V.toSign ? V.toSign(u) : [];
    const saved = (STATE.sigs || {})[u.key || u.name];
    const html = `<div class="pagehead"><div><h1>To sign</h1><p>${list.length ? list.length + ' certificate' + (list.length > 1 ? 's need' : ' needs') + ' your signature.' : 'Nothing waiting for your signature.'}</p></div></div>
      <ol class="signq">${list.map(({ p, f, x }) => `<li><img src="${U.photoFor(p)}" alt="" width="1280" height="720" loading="lazy"><div><b>${esc(p.name)}</b><span class="code">${p.id}</span><span>You sign as ${esc(x.role)} · ${f.parties.filter(y => y.status === 'signed').length} of ${f.parties.length} signed</span></div>
        <div class="row">${saved ? `<button class="btn primary" data-act="signquick" data-id="${p.id}">Approve with my signature</button>` : `<button class="btn primary" data-act="signopen" data-id="${p.id}">Sign</button>`}<a class="btn quiet" href="#cert-${p.id}">Read it first</a></div></li>`).join('')}</ol>
      ${!saved ? '<p class="small muted">Tip: save your signature in your profile and approve with one click next time. <a href="#profile">Profile</a></p>' : ''}`;
    return { title: 'To sign', nav: 'portal', html };
  };
  V.docs = function () {
    const u = me(); if (!u) return V.signin();
    const keys = V.myKeys ? V.myKeys(u) : [];
    const flows = Object.values(STATE.certFlows || {}).filter(f => keys.includes(f.owner));
    const html = `<div class="pagehead"><div><h1>My documents</h1><p>Certificates for buildings you own, and their signing progress.</p></div></div>
      <ol class="signq">${flows.map(f => { const p = project(f.pid); const s = f.parties.filter(y => y.status === 'signed').length;
        return `<li><img src="${U.photoFor(p)}" alt="" width="1280" height="720" loading="lazy"><div><b>${esc(p.name)}</b><span class="code">${f.number || f.env}</span><span>${f.status === 'delivered' ? 'Signed PDF received' : f.status === 'complete' ? 'Ready to collect' : 'Being signed: ' + s + ' of ' + f.parties.length}</span></div>
        <div class="row"><a class="btn ${f.status === 'complete' && !f.paid ? 'primary' : ''}" href="#cert-${p.id}">${f.status === 'complete' && !f.paid ? 'Collect' : 'Open'}</a></div></li>`; }).join('') || '<li class="muted">No certificates yet.</li>'}</ol>`;
    return { title: 'My documents', nav: 'portal', html };
  };

  // ---------- Field agent workspace: jobs, reports, history ----------
  const agentJobs = V.agentView;
  V.agentView = function () {
    const u = me();
    if (!u || u.role !== 'agent') return agentJobs();
    const tab = STATE.agentTab;
    if (tab === 'jobs') { const v = agentJobs(); return Object.assign(v, { html: `<div class="pagehead"><div><h1>Jobs</h1><p>Visits sent to you by your agency.</p></div></div>` + (v.html.indexOf('<div class="stack" style="max-width:720px">') >= 0 ? v.html.slice(v.html.indexOf('<div class="stack" style="max-width:720px">')) : v.html) }); }
    const mineCases = (STATE.cases || []).filter(c => c.agent === u.agid);
    if (tab === 'reports') return { title: 'My reports', nav: 'portal', html: reportsHtml(u, mineCases) };
    return { title: 'History', nav: 'portal', html: historyHtml(u, mineCases) };
  };
  function reportsHtml(u, cases) {
    const ed = STATE.agentEdit;
    const list = STATE.agentReports.filter(r => r.agent === u.agid);
    const done = cases.filter(c => c.assessment);
    const row = r => `<li><div><b>${esc(r.title)}</b><span class="code">${esc(r.project)}</span><span>${esc(r.status)} · ${esc(r.date)} · ${r.files.length} file${r.files.length === 1 ? '' : 's'}</span></div><div class="row">${r.status !== 'Reviewed' ? `<button class="btn sm" data-act="agrepedit" data-id="${r.id}">Edit</button>` : ''}</div></li>`;
    const form = ed ? (() => { const r = STATE.agentReports.find(x => x.id === ed) || { id: ed, project: (cases[0] || {}).project || '', title: '', findings: '', meas: [], sev: 'Medium', rec: '', files: [] };
      return `<section class="panel stack agrep"><h2>${r.title ? 'Edit report' : 'New report'}</h2>
        <div class="form-grid"><label class="field">Site<select id="ar-p">${D.PROJECTS.map(p => `<option value="${p.id}" ${p.id === r.project ? 'selected' : ''}>${esc(p.id + ' · ' + p.name)}</option>`).join('')}</select></label>
        <label class="field">Title<input id="ar-t" type="text" value="${esc(r.title)}" placeholder="What the visit was about"></label>
        <label class="field">Severity<select id="ar-s">${['Low', 'Medium', 'High', 'Danger'].map(s => `<option ${s === r.sev ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
        <label class="field">Findings<textarea id="ar-f" rows="4" placeholder="What you saw, measured and were told">${esc(r.findings)}</textarea></label>
        <div class="field"><span>Measurements</span><table class="meas"><thead><tr><th>Item</th><th>Required</th><th>Found</th></tr></thead><tbody>${(r.meas.length ? r.meas : [['', '', '']]).map((m, i) => `<tr><td><input aria-label="Item ${i + 1}" value="${esc(m[0])}"></td><td><input aria-label="Required ${i + 1}" value="${esc(m[1])}"></td><td><input aria-label="Found ${i + 1}" value="${esc(m[2])}"></td></tr>`).join('')}</tbody></table><button type="button" class="btn quiet sm" data-act="agrepmeas">Add a row</button></div>
        <label class="field">Recommendation<textarea id="ar-r" rows="2" placeholder="What should happen next">${esc(r.rec)}</textarea></label>
        ${U.uploader({ id: 'ar-files', label: 'Photos, videos and PDFs', hint: 'Photo time and place are checked against the site', kind: 'any' })}
        ${r.files.length ? `<p class="small muted">Already attached: ${r.files.map(esc).join(', ')}</p>` : ''}
        <div class="row"><button class="btn" data-act="agrepsave" data-id="${r.id}" data-s="Draft">Save draft</button><button class="btn primary" data-act="agrepsave" data-id="${r.id}" data-s="Submitted">Submit to SiteProve</button><button class="btn quiet" data-act="agrepcancel">Cancel</button></div></section>`; })() : '';
    return `<div class="pagehead"><div><h1>My reports</h1><p>Write, edit and submit reports with photos and PDFs. You can edit until SiteProve reviews it.</p></div>${!ed ? '<button class="btn primary" data-act="agrepnew">New report</button>' : ''}</div>
      ${form}
      <section class="panel"><h2>Reports</h2><ol class="signq slim">${list.map(row).join('')}${done.map(c => `<li><div><b>${esc(c.kind)}</b><span class="code">${esc(c.project)}</span><span>Visit report · ${esc(c.assessment.severity)} · ${esc(c.status)}</span></div></li>`).join('') || (list.length ? '' : '<li class="muted">No reports yet.</li>')}</ol></section>`;
  }
  ACT.agrepnew = () => { STATE.agentEdit = 'AR-' + Date.now().toString(36).toUpperCase(); window.BC_APP.render(); };
  ACT.agrepedit = el => { STATE.agentEdit = el.dataset.id; window.BC_APP.render(); };
  ACT.agrepcancel = () => { STATE.agentEdit = null; window.BC_APP.render(); };
  ACT.agrepmeas = () => { const tb = document.querySelector('.meas tbody'); const n = tb.rows.length + 1; tb.insertAdjacentHTML('beforeend', `<tr><td><input aria-label="Item ${n}"></td><td><input aria-label="Required ${n}"></td><td><input aria-label="Found ${n}"></td></tr>`); };
  ACT.agrepsave = el => {
    const u = me(), id = el.dataset.id, st = el.dataset.s;
    const title = document.getElementById('ar-t').value.trim();
    if (!title) { U.toast('Give the report a title.'); return; }
    let r = STATE.agentReports.find(x => x.id === id);
    if (!r) { r = { id, agent: u.agid, files: [] }; STATE.agentReports.unshift(r); }
    const files = U.picked('ar-files').map(f => f.name);
    Object.assign(r, { project: document.getElementById('ar-p').value, title, sev: document.getElementById('ar-s').value, findings: document.getElementById('ar-f').value, rec: document.getElementById('ar-r').value, status: st, date: TODAY,
      meas: [...document.querySelectorAll('.meas tbody tr')].map(tr => [...tr.querySelectorAll('input')].map(i => i.value)).filter(m => m.some(Boolean)), files: r.files.concat(files) });
    U.clearPicked('ar-files'); STATE.agentEdit = null;
    if (st === 'Submitted' && V.notify) V.notify('admin', 'Agent report: ' + title, u.name + ' submitted a report on ' + r.project + '.', 'admin');
    U.toast(st === 'Submitted' ? 'Submitted. SiteProve has been told.' : 'Draft saved.'); window.BC_APP.render();
  };
  function historyHtml(u, cases) {
    const X = window.BC_XF;
    const all = cases.map(c => ({ kind: c.kind, sev: (c.assessment || {}).severity || 'Not visited', status: c.status, p: c.project, date: c.date }))
      .concat(STATE.agentReports.filter(r => r.agent === u.agid).map(r => ({ kind: r.title, sev: r.sev, status: r.status, p: r.project, date: r.date })));
    const SEV = [['Low', '#4f8a68'], ['Medium', '#d29d2b'], ['High', '#c25b43'], ['Danger', '#8e2c1e'], ['Not visited', '#9aa3a8']];
    const visited = cases.filter(c => c.assessment).length;
    return `<div class="pagehead"><div><h1>History</h1><p>Your visits and reports. Select a slice to filter the list.</p></div></div>
      <div class="dash" data-xf="agent">
        <div class="dash-kpis"><div class="dk"><b class="num">${cases.length}</b><span>Jobs received</span></div><div class="dk"><b class="num">${visited}</b><span>Visits reported</span></div><div class="dk"><b class="num">${STATE.agentReports.filter(r => r.agent === u.agid).length}</b><span>Own reports</span></div><div class="dk"><b class="num" data-xf-kpi="count" data-src="h">${all.length}</b><span>Shown</span></div><div class="dk"><b class="num">1.4</b><span>Days to report (sample)</span></div></div>
        <div class="xf-active-bar light" data-xf-active data-hint="Select a slice to filter. Esc clears."></div>
        <div class="dash-grid"><section class="dtile"><h3>By severity</h3>${X.donut({ src: 'h', dim: 'sev', title: 'items', cats: SEV.map(([v, c]) => ({ v, label: v, color: c })) })}</section>
        <section class="dtile"><h3>All items</h3><ol class="dq">${all.map(a => `<li class="dq-row" data-xf-row="h" data-f-sev="${esc(a.sev)}"><span class="dq-dot" style="background:${(SEV.find(s => s[0] === a.sev) || SEV[4])[1]}"></span><span class="dq-main"><b>${esc(a.kind)}</b><span>${esc(a.p)} · ${esc(a.status)}</span></span><span class="dq-urg">${esc(a.date || '')}</span><a class="btn sm" href="#p-${esc(a.p)}">Site</a></li>`).join('')}</ol><p class="muted small" data-xf-empty="h" hidden>Nothing for this filter.</p></section></div>
      </div>`;
  }

  window.BC_ROLES = { wrap, mount, access, canSeeTier };
})();
