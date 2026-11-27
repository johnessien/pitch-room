/* SiteProve prototype: Power BI style boards on the remaining dashboards.
   Click a donut slice or a bar and everything on the board filters to match: the other charts recount, the list
   shrinks, the figures update. Hover shows details; each row opens its record. Esc clears. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, U = window.BC_UI, V = window.BC_VIEWS;
  const { esc, record, STATE } = U;
  const X = () => window.BC_XF;
  const me = () => STATE.user || {};
  const LV = [['full', 'Fully certified', '#2c7a4b'], ['high', 'Highly certified', '#3d6b8c'], ['part', 'Partly certified', '#d99a06'], ['low', 'Low', '#b5432f']];
  const STAGE = p => p.stageNow === 'complete' ? 'Completed' : /done/.test(p.stageNow) ? 'Finishing' : /elec|plumb/.test(p.stageNow) ? 'Services' : /roof/.test(p.stageNow) ? 'Roof' : /slab|gf/.test(p.stageNow) ? 'Frame' : 'Foundation';
  const STAGES = ['Foundation', 'Frame', 'Roof', 'Services', 'Finishing', 'Completed'];
  const area = p => p.area.split(',')[0];
  const cedis = n => 'GH¢' + Math.round(n).toLocaleString('en-GB');
  const insertTop = (html, board) => { const i = html.search(/<div class="kpis"|<section|<div class="grid/); return i < 0 ? board + html : html.slice(0, i) + board + html.slice(i); };

  // Sites board: used by Analytics, the professional portal and the company portal
  function sitesBoard(name, recs, title) {
    if (!X() || !recs.length) return '';
    const areas = [...new Set(recs.map(r => area(r.p)))].slice(0, 10), types = [...new Set(recs.map(r => r.p.type))].slice(0, 8);
    return `<div class="dash board-in" data-xf="${name}">
      <div class="dash-kpis"><div class="dk"><b class="num" data-xf-kpi="count" data-src="${name}">${recs.length}</b><span>${esc(title)}</span></div><div class="dk"><b class="num" data-xf-kpi="avg:pct" data-src="${name}" data-suffix="%">${Math.round(recs.reduce((a, r) => a + r.sc.pct, 0) / recs.length)}%</b><span>Average certified</span></div><div class="dk"><b class="num" data-xf-kpi="lt:pct,50" data-src="${name}">${recs.filter(r => r.sc.pct < 50).length}</b><span>Under 50%</span></div></div>
      <div class="xf-active-bar light" data-xf-active data-hint="Select any slice or bar to filter. Esc clears."></div>
      <div class="dash-grid three">
        <section class="dtile"><h3>By level</h3>${X().donut({ src: name, dim: 'lvl', title: 'sites', cats: LV.map(([v, l, c]) => ({ v, label: l, color: c })) })}</section>
        <section class="dtile"><h3>By stage</h3>${X().bars({ src: name, dim: 'stage', title: 'Sites by stage', cats: STAGES.map(s => ({ v: s, label: s })) })}</section>
        <section class="dtile"><h3>By area</h3>${X().bars({ src: name, dim: 'area', title: 'Sites by area', cats: areas.map(a => ({ v: a, label: a })), color: '#3d6b8c' })}</section>
      </div>
      <section class="dtile"><h3>Sites</h3><ol class="dq">${recs.map(r => `<li class="dq-row" data-xf-row="${name}" data-xf-id="${r.p.id}" data-f-lvl="${r.sc.level.key}" data-f-stage="${STAGE(r.p)}" data-f-area="${esc(area(r.p))}" data-f-type="${esc(r.p.type)}" data-pct="${r.sc.pct}" title="${esc(r.p.name)}: ${r.sc.pct}% · ${esc(r.p.type)} · ${esc(r.p.area)}">
        <span class="dq-dot" style="background:${(LV.find(l => l[0] === r.sc.level.key) || LV[3])[2]}"></span><span class="dq-main"><b>${esc(r.p.name)}</b><span>${esc(r.p.type)} · ${esc(r.p.area)} · <span class="code">${r.p.id}</span></span></span><span class="dq-urg num">${r.sc.pct}%</span><a class="btn sm" href="#p-${r.p.id}">Open</a></li>`).join('')}</ol><p class="muted small" data-xf-empty="${name}" hidden>Nothing for this filter.</p></section>
      ${types.length > 1 ? '' : ''}
    </div>`;
  }

  const an0 = V.analytics;
  V.analytics = function () { const v = an0.apply(this, arguments); return Object.assign({}, v, { html: insertTop(v.html, sitesBoard('an', D.PROJECTS.map(record), 'Sites shown')) }); };

  const pp0 = V.portalPro;
  V.portalPro = function () {
    const v = pp0.apply(this, arguments), u = me(); if (u.role !== 'pro') return v;
    const recs = D.PROJECTS.filter(p => Object.values(p.team).includes(u.pid)).map(record);
    return Object.assign({}, v, { html: insertTop(v.html, sitesBoard('pp', recs, 'My sites')) });
  };
  const pv0 = V.portalVendor;
  V.portalVendor = function () {
    const v = pv0.apply(this, arguments), u = me(); if (u.role !== 'vendor') return v;
    const recs = D.PROJECTS.filter(p => u.vid === 'v-solid' ? p.team.contractor === 'pr-con-1' : p.team.electrician === 'pr-ele-2').map(record);
    return Object.assign({}, v, { html: insertTop(v.html, sitesBoard('pv', recs, 'Company sites')) });
  };

  // Agency: cases by status, priority and kind
  const ag0 = V.agency;
  V.agency = function () {
    const v = ag0.apply(this, arguments), u = me(); if (u.role !== 'agency' || !X()) return v;
    const cs = (STATE.cases || []).filter(c => c.agency === u.aid); if (!cs.length) return v;
    const st = c => /closed|engineer/i.test(c.status) ? 'Done' : /report submitted/i.test(c.status) ? 'Reported' : /agent/i.test(c.status) ? 'With an agent' : 'Needs an agent';
    const S = [['Needs an agent', '#b5432f'], ['With an agent', '#d99a06'], ['Reported', '#3d6b8c'], ['Done', '#2c7a4b']];
    const pr = [...new Set(cs.map(c => c.priority || 'Normal'))];
    const board = `<div class="dash board-in" data-xf="ag"><div class="dash-kpis"><div class="dk"><b class="num" data-xf-kpi="count" data-src="ag">${cs.length}</b><span>Jobs shown</span></div><div class="dk"><b class="num">${cs.filter(c => st(c) === 'Needs an agent').length}</b><span>Need an agent</span></div><div class="dk"><b class="num">${cs.filter(c => c.declined).length}</b><span>Declined by an agent</span></div></div>
      <div class="xf-active-bar light" data-xf-active data-hint="Select a slice or bar to filter. Esc clears."></div>
      <div class="dash-grid"><section class="dtile"><h3>By status</h3>${X().donut({ src: 'ag', dim: 'st', title: 'jobs', cats: S.map(([v, c]) => ({ v, label: v, color: c })) })}</section><section class="dtile"><h3>By priority</h3>${X().bars({ src: 'ag', dim: 'pr', title: 'Jobs by priority', cats: pr.map(p => ({ v: p, label: p })), color: '#b5432f' })}</section></div>
      <section class="dtile"><h3>Jobs</h3><ol class="dq">${cs.map(c => `<li class="dq-row" data-xf-row="ag" data-f-st="${st(c)}" data-f-pr="${esc(c.priority || 'Normal')}" title="${esc(c.note || '')}"><span class="dq-dot" style="background:${(S.find(s => s[0] === st(c)) || S[0])[1]}"></span><span class="dq-main"><b>${esc(c.kind)}</b><span><span class="code">${c.id}</span> · ${esc(c.project)} · ${esc(c.status)}${c.declined ? ' · declined by ' + esc(c.declined.by) + ': ' + esc(c.declined.why) : ''}</span></span><span class="dq-urg">${esc(c.priority || '')}</span><a class="btn sm" href="#p-${c.project}">Site</a></li>`).join('')}</ol><p class="muted small" data-xf-empty="ag" hidden>Nothing for this filter.</p></section></div>`;
    return Object.assign({}, v, { html: insertTop(v.html, board) });
  };

  // Payments: the latest 240 transactions, weighted by amount
  const pay0 = V.adminPayments;
  if (pay0 && V.paymentsData) V.adminPayments = function () {
    const tx = V.paymentsData().slice().sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time)).slice(0, 240);
    const ST = [['Successful', '#2c7a4b'], ['Pending', '#d99a06'], ['Failed', '#b5432f'], ['Refunded', '#3d6b8c']];
    const sts = [...new Set(tx.map(t => t.status))], methods = [...new Set(tx.map(t => t.method))], types = [...new Set(tx.map(t => t.type))];
    const cats = sts.map(s => ({ v: s, label: s, color: (ST.find(x => x[0] === s) || [0, '#9aa3a8'])[1] }));
    const board = `<div class="dash board-in" data-xf="px"><div class="dash-kpis"><div class="dk"><b class="num" data-xf-kpi="count" data-src="px">${tx.length}</b><span>Latest payments shown</span></div><div class="dk"><b class="num" data-xf-kpi="avg:amt" data-src="px">${Math.round(tx.reduce((a, t) => a + t.amount, 0) / tx.length)}</b><span>Average amount (GH¢)</span></div></div>
      <div class="xf-active-bar light" data-xf-active data-hint="Charts show money, not counts. Select to filter. Esc clears."></div>
      <div class="dash-grid three"><section class="dtile"><h3>Money by status</h3>${X().donut({ src: 'px', dim: 'st', title: 'GH¢', cats })}</section><section class="dtile"><h3>Money by method</h3>${X().bars({ src: 'px', dim: 'm', title: 'Money by method', cats: methods.map(m => ({ v: m, label: m })) })}</section><section class="dtile"><h3>Money by kind</h3>${X().bars({ src: 'px', dim: 'ty', title: 'Money by kind', cats: types.map(m => ({ v: m, label: m })), color: '#3d6b8c' })}</section></div>
      <section class="dtile"><h3>Payments</h3><ol class="dq dq-scroll">${tx.map(t => `<li class="dq-row" data-xf-row="px" data-w="${t.amount}" data-amt="${t.amount}" data-f-st="${esc(t.status)}" data-f-m="${esc(t.method)}" data-f-ty="${esc(t.type)}" title="${esc(t.payer)} → ${esc(t.payee)}"><span class="dq-dot" style="background:${(ST.find(x => x[0] === t.status) || [0, '#9aa3a8'])[1]}"></span><span class="dq-main"><b>${esc(t.type)} · ${cedis(t.amount)}</b><span><span class="code">${t.id}</span> · ${esc(t.method)} · ${esc(t.day)} ${esc(t.time)}</span></span><span class="dq-urg">${esc(t.status)}</span><button class="btn sm" data-act="paytx" data-id="${t.id}">Open</button></li>`).join('')}</ol><p class="muted small" data-xf-empty="px" hidden>Nothing for this filter.</p></section></div>`;
    return board + pay0.apply(this, arguments);
  };

  // Vendor workspace: sales by project and payment state
  const sup0 = V.supply;
  V.supply = function (id) {
    const v = sup0.apply(this, arguments), u = me();
    const sid = id || (u.role === 'supplier' ? u.sid : '');
    if (!sid || sid.startsWith('mk-') || ((STATE.supTab || {})[sid] || 'overview') !== 'overview' || !X()) return v;
    const sales = STATE.sales.filter(x => x.sid === sid); if (!sales.length) return v;
    const H = V.supplyHelpers, pst = x => !x.paid ? 'Not paid' : x.paid.dispute ? 'Problem raised' : x.paid.mode === 'held' && !x.paid.released && !x.paid.refunded ? 'Held' : x.paid.refunded ? 'Refunded' : 'Paid';
    const P = [['Paid', '#2c7a4b'], ['Held', '#3d6b8c'], ['Not paid', '#d99a06'], ['Problem raised', '#b5432f'], ['Refunded', '#9aa3a8']];
    const projs = [...new Set(sales.map(x => x.project || 'No project'))].slice(0, 8);
    const board = `<div class="dash board-in" data-xf="vs"><div class="dash-kpis"><div class="dk"><b class="num" data-xf-kpi="count" data-src="vs">${sales.length}</b><span>Invoices shown</span></div><div class="dk"><b class="num" data-xf-kpi="avg:amt" data-src="vs">${Math.round(sales.reduce((a, x) => a + H.saleTotal(x), 0) / sales.length)}</b><span>Average invoice (GH¢)</span></div></div>
      <div class="xf-active-bar light" data-xf-active data-hint="Select a slice or bar to filter. Esc clears."></div>
      <div class="dash-grid"><section class="dtile"><h3>Money by payment state</h3>${X().donut({ src: 'vs', dim: 'ps', title: 'GH¢', cats: P.map(([v, c]) => ({ v, label: v, color: c })) })}</section><section class="dtile"><h3>Money by project</h3>${X().bars({ src: 'vs', dim: 'pj', title: 'Money by project', cats: projs.map(p => ({ v: p, label: p })) })}</section></div>
      <section class="dtile"><h3>Invoices</h3><ol class="dq dq-scroll">${sales.map(x => `<li class="dq-row" data-xf-row="vs" data-w="${Math.round(H.saleTotal(x))}" data-amt="${Math.round(H.saleTotal(x))}" data-f-ps="${pst(x)}" data-f-pj="${esc(x.project || 'No project')}"><span class="dq-dot" style="background:${(P.find(p => p[0] === pst(x)) || P[0])[1]}"></span><span class="dq-main"><b>${x.id} · ${cedis(H.saleTotal(x))}</b><span>${esc(x.buyer.name)} · ${esc(x.project || 'no project')} · ${esc(x.date || '')}</span></span><span class="dq-urg">${pst(x)}</span><button class="btn sm" data-act="invoice" data-id="${x.id}">Open</button></li>`).join('')}</ol><p class="muted small" data-xf-empty="vs" hidden>Nothing for this filter.</p></section></div>`;
    const i = v.html.indexOf('<section class="panel">');
    return Object.assign({}, v, { html: i < 0 ? v.html + board : v.html.slice(0, i) + board + v.html.slice(i) });
  };
})();
