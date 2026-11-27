/* SiteProve prototype, round 7:
   - Notifications for every account: a bell with a drop-down list, and pop-ups that slide in from the side.
   - Release and refund desk for administration: each held payment shows its evidence and a plain recommendation,
     so nobody has to read the invoice to know whether to release, wait or refund. Refunds need a written reason.
   - Open search: any item can be typed. Vendors' own listings are searchable, and a request can go out for
     something nobody lists yet.
   - Request a missing record from a project page: ask the builder for it, or send an agency to check.
   - A guide: where to click for each kind of user. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, U = window.BC_UI;
  const { esc, fmtDate, chip, project, record, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};
  const H = () => V.supplyHelpers;
  const cedis = n => 'GH¢' + Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ');
  const me = () => STATE.user || {};
  const days = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  function audit(what) { if (STATE.audit) STATE.audit.unshift({ t: stamp(), who: me().name || 'Visitor', what }); }

  // ================= Notifications =================
  STATE.inbox = STATE.inbox || [];
  function myKeys(u) {
    u = u || me(); if (!u.role) return [];
    if (u.role === 'admin') return u.desk ? ['desk'] : ['admin'];
    if (u.role === 'supplier') return ['vendor:' + u.sid];
    if (u.role === 'vendor') return ['buyer:' + u.name, 'company:' + u.vid];
    if (u.role === 'pro') return ['buyer:' + u.name, 'pro:' + u.pid];
    if (u.role === 'public') return ['buyer:' + u.name];
    if (u.role === 'agency') return ['agency:' + u.aid];
    if (u.role === 'agent') return ['agent:' + u.agid];
    return [];
  }
  V.myKeys = myKeys;
  const mine = () => { const k = myKeys(); return STATE.inbox.filter(n => k.includes(n.to)); };
  V.notify = function (to, title, body, link) {
    const keys = [].concat(to);
    keys.forEach(k => STATE.inbox.unshift({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), to: k, t: stamp(), title, body, link, read: false }));
    if (keys.some(k => myKeys().includes(k))) { pop(title, body, link); refreshBell(); }
  };
  // Pop-up stack, top right
  function stack() { let s = document.getElementById('npop'); if (!s) { s = document.createElement('div'); s.id = 'npop'; s.setAttribute('aria-live', 'polite'); document.body.appendChild(s); } return s; }
  function pop(title, body, link) {
    const card = document.createElement('div'); card.className = 'npop';
    card.innerHTML = `<i aria-hidden="true"></i><div><b>${esc(title)}</b><p>${esc(body)}</p>${link ? '<span class="small">Open</span>' : ''}</div><button aria-label="Dismiss">×</button>`;
    card.querySelector('button').onclick = e => { e.stopPropagation(); card.remove(); };
    card.onclick = () => { card.remove(); follow(link); };
    stack().prepend(card);
    setTimeout(() => card.classList.add('in'), 20);
    setTimeout(() => { card.classList.remove('in'); setTimeout(() => card.remove(), 400); }, 8000);
  }
  function follow(link) {
    if (!link) return;
    if (link.tab) STATE.adminTab = link.tab;
    if (link.hash) { if (location.hash === link.hash) window.BC_APP.render(); else location.hash = link.hash.slice(1); }
    if (link.act && ACT[link.act]) setTimeout(() => ACT[link.act]({ dataset: Object.assign({}, link), getAttribute: () => null }, null), link.hash ? 150 : 0);
  }
  // Bell in the top bar
  const origArea = V.signinArea;
  V.signinArea = function () {
    const base = origArea ? origArea() : '';
    if (!STATE.user) return base;
    const n = mine().filter(x => !x.read).length;
    return `<button class="bell" data-act="bell" aria-label="Notifications${n ? ', ' + n + ' new' : ''}" aria-expanded="${!!STATE.bellOpen}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.4A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.6L18 12.6V9a6 6 0 0 0-6-6Zm0 19a3 3 0 0 0 2.8-2H9.2A3 3 0 0 0 12 22Z" fill="currentColor"/></svg>${n ? `<span>${n > 9 ? '9+' : n}</span>` : ''}</button>` + base;
  };
  function refreshBell() { const sa = document.getElementById('signin-area'); if (sa) sa.innerHTML = V.signinArea(); if (STATE.bellOpen) drawPanel(); }
  function drawPanel() {
    let p = document.getElementById('npanel'); if (!p) { p = document.createElement('div'); p.id = 'npanel'; document.body.appendChild(p); }
    const list = mine();
    p.innerHTML = `<div class="np-head"><b>Notifications</b><div class="row"><button class="btn sm" data-act="bellread">Mark all read</button><button class="btn sm" data-act="bell" aria-label="Close">Close</button></div></div>
      <ul>${list.slice(0, 30).map(n => `<li class="${n.read ? '' : 'new'}" data-act="bellgo" data-id="${n.id}" tabindex="0"><b>${esc(n.title)}</b><span>${esc(n.body)}</span><small>${esc(n.t)}</small></li>`).join('') || '<li class="empty">Nothing yet. You are told here when something needs you.</li>'}</ul>`;
    p.classList.add('open');
  }
  window.addEventListener('hashchange', () => { if (STATE.bellOpen) { STATE.bellOpen = false; const p = document.getElementById('npanel'); if (p) p.classList.remove('open'); } });
  ACT.bell = () => { const st = document.getElementById('npop'); if (st) st.innerHTML = ''; STATE.bellOpen = !STATE.bellOpen; if (STATE.bellOpen) drawPanel(); else { const p = document.getElementById('npanel'); if (p) p.classList.remove('open'); } refreshBell(); };
  ACT.bellread = () => { mine().forEach(n => { n.read = true; }); refreshBell(); };
  ACT.bellgo = el => { const n = STATE.inbox.find(x => x.id === el.dataset.id); if (!n) return; n.read = true; STATE.bellOpen = false; const p = document.getElementById('npanel'); if (p) p.classList.remove('open'); refreshBell(); follow(n.link); };
  // On sign-in, show what is waiting
  const origSignas = ACT.signas;
  const clearPops = () => { const st = document.getElementById('npop'); if (st) st.innerHTML = ''; STATE.bellOpen = false; const p = document.getElementById('npanel'); if (p) p.classList.remove('open'); };
  const origOut = ACT.signout; ACT.signout = el => { clearPops(); origOut(el); };
  ACT.signas = el => { clearPops(); origSignas(el); setTimeout(() => { const n = mine().filter(x => !x.read); if (n.length) pop(n.length + ' new notification' + (n.length === 1 ? '' : 's'), n[0].title + (n.length > 1 ? ' and more. Open the bell at the top.' : ''), n[0].link); refreshBell(); }, 400); };
  // Admin case notes from round 5 also go to the bell
  V.syncNotesToBell = function () { (STATE.notes || []).forEach(n => { if (n.belled) return; n.belled = true; STATE.inbox.unshift({ id: 'nn' + Math.random().toString(36).slice(2, 8), to: 'admin', t: n.t, title: 'Report case update', body: n.text, link: { hash: '#admin', tab: 'reports', act: 'caseview', id: n.link }, read: !n.unread }); }); };

  // Wrap actions so every step tells the people concerned
  function wrap(name, after) { const o = ACT[name]; if (!o) return; ACT[name] = function (el, ev) { const before = after.pre ? after.pre(el) : null; const r = o(el, ev); const go = () => after(el, before); if (r && r.then) r.then(go); else go(); return r; }; }
  const sale = id => (STATE.sales || []).find(x => x.id === id);
  const order = id => (STATE.orders || []).find(x => x.id === id);
  const vname = sid => (H().sup(sid) || {}).name || 'The vendor';
  wrap('rfqsend', () => { const r = STATE.rfqs[0]; if (!r) return; r.vendors.forEach(sid => V.notify('vendor:' + sid, 'New request: ' + r.id, r.buyer.name + ' asks for ' + r.lines.length + ' item' + (r.lines.length === 1 ? '' : 's') + (r.project ? ' for ' + r.project : '') + '. Prepare a quotation.', { hash: '#supply', act: 'rview', rfq: r.id, id: (STATE.orders.find(o => o.rfq === r.id && o.sid === sid) || {}).id })); });
  ['matreqgo', 'bkreqgo'].forEach(n => wrap(n, () => { const r = STATE.rfqs[0]; if (r && !r.belled) { r.belled = true; r.vendors.forEach(sid => V.notify('vendor:' + sid, 'New request: ' + r.id, r.buyer.name + ' asks for ' + r.lines.length + ' item' + (r.lines.length === 1 ? '' : 's') + (r.project ? ' for ' + r.project : '') + '. Prepare a quotation.', { hash: '#supply' })); } }));
  wrap('qsend', el => { const o = order(el.dataset.id); if (o) V.notify('buyer:' + o.buyer.name, 'Quotation ' + o.quote.no + ' from ' + vname(o.sid), 'Prices for your request ' + (o.rfq || o.id) + ' are ready to compare and accept.', { act: 'qview', id: o.id }); });
  wrap('qaccept', el => { const o = order(el.dataset.id); if (o && o.invoice) V.notify('vendor:' + o.sid, 'Quotation accepted: invoice ' + o.invoice, o.buyer.name + ' accepted ' + o.quote.no + '. The tax invoice is made; wait for payment before dispatching unless they pay on delivery.', { act: 'doctab', id: o.invoice, k: 'invoice' }); });
  wrap('paygo', el => { const id = el.dataset.id; setTimeout(() => { const x = sale(id); if (!x || !x.paid) return; const held = x.paid.mode === 'held'; V.notify('vendor:' + x.sid, held ? 'Payment secured: dispatch ' + x.id : 'Payment received: ' + x.id, held ? cedis(H().saleTotal(x)) + ' is held in the SiteProve wallet for you. Dispatch with a waybill; it is released when the buyer signs for what arrived.' : x.buyer.name + ' paid ' + cedis(H().saleTotal(x)) + ' directly by ' + x.paid.method + '.', { act: 'doctab', id: x.id, k: 'receipt' }); if (held) V.notify('admin', 'Money held: ' + x.id, cedis(H().saleTotal(x)) + ' from ' + x.buyer.name + ' for ' + vname(x.sid) + ' is in the wallet.', { hash: '#admin', tab: 'money' }); }, 1800); });
  wrap('payrecordgo', el => { const x = sale(el.dataset.id); if (x && x.paid) V.notify('buyer:' + x.buyer.name, 'Payment recorded: ' + x.id, vname(x.sid) + ' recorded your payment of ' + cedis(H().saleTotal(x)) + '. Your receipt is ready.', { act: 'doctab', id: x.id, k: 'receipt' }); });
  wrap('dispatchgo', el => { const x = sale(el.dataset.id); if (x && x.waybill) V.notify('buyer:' + x.buyer.name, 'On the way: ' + x.waybill.no, vname(x.sid) + ' dispatched ' + x.id + ' in ' + x.waybill.truck + ' with ' + x.waybill.driver + '. Sign the waybill for what arrives.', { act: 'doctab', id: x.id, k: 'waybill' }); });
  wrap('wprobgo', el => { const x = sale(el.dataset.id); if (!x) return; V.notify('admin', 'Problem raised: ' + x.id, x.buyer.name + ': ' + x.paid.dispute + '. The money is frozen until you decide.', { hash: '#admin', tab: 'money' }); V.notify('vendor:' + x.sid, 'Problem raised on ' + x.id, x.buyer.name + ' reported: ' + x.paid.dispute + '. SiteProve will contact you.', { act: 'doctab', id: x.id, k: 'invoice' }); });
  wrap('casesend', el => { const c = STATE.cases.find(x => x.id === el.dataset.id); if (c) V.notify('agency:' + c.agency, 'New job: ' + c.kind, 'Case ' + c.id + ' at ' + project(c.project).name + ', ' + c.priority.toLowerCase() + '. Assign one of your agents.', { hash: '#agency' }); });
  wrap('agassign', el => { const c = STATE.cases.find(x => x.id === el.dataset.id); if (c) V.notify('agent:' + c.agent, 'New visit: ' + c.kind, project(c.project).name + ', ' + project(c.project).area + '. Accept the visit.', { hash: '#agent' }); });
  wrap('caseeng', el => { const c = STATE.cases.find(x => x.id === el.dataset.id); if (c && c.engineer) V.notify('pro:' + c.engineer, 'Site case for your decision', c.kind + ' at ' + project(c.project).name + '. The agent\'s assessment is attached.', { hash: '#portal-pro' }); });

  // ================= Release and refund desk (administration) =================
  function evidence(x) {
    const p = x.paid, w = x.waybill, since = days(p.date, TODAY);
    const sig = [
      ['ok', 'Paid into the wallet ' + fmtDate(p.date) + ' (' + since + ' day' + (since === 1 ? '' : 's') + ' ago)'],
      w ? ['ok', 'Dispatched on waybill ' + w.no + ' (' + fmtDate(w.date) + ')'] : [since > 3 ? 'bad' : 'wait', 'Not dispatched yet' + (since > 3 ? ': more than 3 days after payment' : '')],
      w && w.received ? [w.received.check === 'pass' ? 'ok' : w.received.check ? 'wait' : 'wait', 'Delivery photo: ' + (w.received.check === 'pass' ? 'taken at the site, live checks passed' : w.received.check ? 'needs review' : 'not taken')] : ['none', 'No delivery recorded yet'],
      p.confirmed ? [p.confirmed.short ? 'wait' : 'ok', 'Buyer signed for ' + (p.confirmed.short ? 'part: ' + cedis(p.confirmed.short) + ' short' : 'everything') + ' on ' + fmtDate(p.confirmed.date)] : ['none', 'Buyer has not signed for the goods'],
      p.dispute ? ['bad', 'Problem raised: ' + p.dispute] : ['ok', 'No problem raised'],
      H().sup(x.sid).status === 'Verified' ? ['ok', 'Vendor is approved and in good standing'] : ['bad', 'Vendor is ' + H().sup(x.sid).status.toLowerCase()]
    ];
    let rec;
    if (p.dispute) rec = { k: 'decide', text: 'Needs your decision', why: 'A problem was raised. Speak to both sides, then release or refund with a reason.' };
    else if (p.confirmed && p.confirmed.short) rec = { k: 'part', text: 'Release ' + cedis(p.confirmed.part) + ', refund ' + cedis(p.confirmed.short), why: 'The buyer signed for part of the goods.' };
    else if (p.confirmed) rec = { k: 'release', text: 'Ready to release', why: 'Dispatched, delivered and signed for by the buyer.' };
    else if (!w && since > 3) rec = { k: 'refund', text: 'Refund is justified', why: 'Paid ' + since + ' days ago and still not dispatched.' };
    else if (!w) rec = { k: 'wait', text: 'Do not release: not dispatched yet', why: 'The vendor has not sent the goods.' };
    else if (w && w.received && w.received.check === 'pass' && days(w.received.date, TODAY) >= 3) rec = { k: 'nudge', text: 'Delivered 3+ days ago: remind the buyer', why: 'A checked delivery photo exists but the buyer has not signed.' };
    else rec = { k: 'wait', text: 'Do not release yet: waiting for the buyer to sign', why: w && w.received ? 'Delivered; the buyer has not signed the waybill.' : 'On the way to the site.' };
    return { sig, rec, since };
  }
  const openHeld = () => (STATE.sales || []).filter(x => x.paid && x.paid.mode === 'held' && !x.paid.released && !x.paid.refunded);
  V.deskCount = () => openHeld().filter(x => ['decide', 'part', 'release', 'refund'].includes(evidence(x).rec.k)).length;
  V.walletAdmin = function () {
    const list = openHeld().map(x => ({ x, e: evidence(x) }));
    const order = { decide: 0, release: 1, part: 2, refund: 3, nudge: 4, wait: 5 };
    list.sort((a, b) => order[a.e.rec.k] - order[b.e.rec.k]);
    const f = STATE.deskF || 'all';
    const groups = [['all', 'All held', list.length], ['act', 'Needs you', list.filter(i => ['decide', 'release', 'part', 'refund'].includes(i.e.rec.k)).length], ['wait', 'Waiting', list.filter(i => ['wait', 'nudge'].includes(i.e.rec.k)).length]];
    const shown = list.filter(i => f === 'all' || (f === 'act' ? ['decide', 'release', 'part', 'refund'].includes(i.e.rec.k) : ['wait', 'nudge'].includes(i.e.rec.k)));
    const sum = l => l.reduce((a, i) => a + H().saleTotal(i.x), 0);
    return `<section class="panel wallet desk" style="margin-bottom:16px"><div class="panel-head"><div><h3>Release and refund desk</h3><p class="small muted" style="margin:2px 0 0">Money in the SiteProve wallet: ${cedis(sum(list))} for ${list.length} order${list.length === 1 ? '' : 's'}. It is not income. Each order shows its evidence and what to do; you do not need to read the invoice.</p></div>
      <div class="tabs" role="group" aria-label="Filter">${groups.map(([k, n, c]) => `<button data-act="deskf" data-k="${k}" aria-pressed="${f === k}">${n} <span class="muted">${c}</span></button>`).join('')}</div></div>
      <div class="desklist">${shown.map(({ x, e }) => `<article class="dcard r-${e.rec.k}">
        <div class="dc-top"><div><a href="#" data-act="doctab" data-id="${x.id}" data-k="receipt" class="mono"><b>${x.id}</b></a> · ${esc(x.buyer.name)} → ${esc(H().sup(x.sid).name)}<div class="small muted">${x.project || 'No project'} · held ${cedis(H().saleTotal(x))}</div></div><div class="dc-rec"><b>${esc(e.rec.text)}</b><span class="small">${esc(e.rec.why)}</span></div></div>
        <ul class="dc-sig">${e.sig.map(([k, t]) => `<li class="s-${k}"><i></i>${esc(t)}</li>`).join('')}</ul>
        <div class="row">${e.rec.k === 'release' || e.rec.k === 'part' ? `<button class="btn sm good" data-act="deskrel" data-id="${x.id}">${e.rec.k === 'part' ? 'Approve part release' : 'Approve release'}</button>` : `<button class="btn sm" data-act="deskrel" data-id="${x.id}" ${x.paid.confirmed || x.paid.dispute ? '' : 'disabled title="The buyer has not signed for the goods"'}>Release</button>`}
          <button class="btn sm ${e.rec.k === 'refund' ? 'danger' : ''}" data-act="deskref" data-id="${x.id}">Refund the buyer</button>
          ${e.rec.k === 'nudge' || e.rec.k === 'wait' && x.waybill ? `<button class="btn sm" data-act="desknudge" data-id="${x.id}">Remind the buyer to sign</button>` : ''}${!x.waybill ? `<button class="btn sm" data-act="desknudgev" data-id="${x.id}">Remind the vendor to dispatch</button>` : ''}
          <button class="btn sm" data-act="deskhist" data-id="${x.id}">History</button></div></article>`).join('') || '<p class="small muted">Nothing here.</p>'}</div>
      ${(STATE.deskLog || []).length ? `<details class="whist"><summary class="small">Decisions made (${STATE.deskLog.length})</summary><table><tbody>${STATE.deskLog.map(d => `<tr><td class="mono small">${d.id}</td><td class="small">${esc(d.what)}</td><td class="small">${esc(d.why)}</td><td class="small muted">${esc(d.t)} · ${esc(d.who)}</td></tr>`).join('')}</tbody></table></details>` : ''}</section>`;
  };
  ACT.deskf = el => { STATE.deskF = el.dataset.k; window.BC_APP.render(); };
  function logDesk(id, what, why) { (STATE.deskLog = STATE.deskLog || []).unshift({ id, what, why, t: stamp(), who: me().name || 'Admin' }); audit(id + ': ' + what + (why ? ' (' + why + ')' : '')); }
  ACT.deskrel = el => {
    const x = sale(el.dataset.id), e = evidence(x), c = x.paid.confirmed, part = c ? c.part : H().saleTotal(x), short = c ? c.short : 0;
    U.modal(`<h3>Release ${cedis(part)} to ${esc(H().sup(x.sid).name)}?</h3><ul class="findings">${e.sig.map(([k, t]) => `<li class="${k === 'ok' ? 'good' : k === 'bad' ? 'bad' : 'warn'}"><i></i><span>${esc(t)}</span></li>`).join('')}</ul>
      ${short ? `<p class="small">${cedis(short)} for what did not arrive goes back to ${esc(x.buyer.name)}'s wallet.</p>` : ''}
      ${e.rec.k !== 'release' && e.rec.k !== 'part' ? '<label class="field" for="dr-w">Why are you releasing without the usual evidence? (required)<input id="dr-w" type="text"></label>' : ''}
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn good" data-act="deskrelgo" data-id="${x.id}">Approve release</button></div>`);
  };
  ACT.deskrelgo = el => {
    const x = sale(el.dataset.id), w = document.getElementById('dr-w'), why = w ? w.value.trim() : 'Buyer signed for the goods';
    if (w && !why) { U.toast('Write why you are releasing.'); return; }
    const c = x.paid.confirmed, short = c ? c.short : 0, part = c ? c.part : H().saleTotal(x);
    x.paid.released = TODAY; x.paid.dispute = '';
    if (short) { x.paid.partRefund = short; STATE.wallets[x.buyer.name] = (STATE.wallets[x.buyer.name] || 0) + short; }
    logDesk(x.id, 'Released ' + cedis(part) + (short ? ', refunded ' + cedis(short) : ''), why);
    V.notify('vendor:' + x.sid, 'Payment released: ' + cedis(part), 'SiteProve approved the release for ' + x.id + '. It reaches your merchant account at the next payout (06:00).', { act: 'doctab', id: x.id, k: 'receipt' });
    V.notify('buyer:' + x.buyer.name, 'Payment completed: ' + x.id, 'SiteProve released ' + cedis(part) + ' to ' + H().sup(x.sid).name + (short ? '; ' + cedis(short) + ' is back in your wallet' : '') + '. Your payment receipt is ready.', { act: 'doctab', id: x.id, k: 'receipt' });
    U.closeModal(); U.toast('Released. The vendor and the buyer have been told.'); window.BC_APP.render();
  };
  ACT.deskref = el => {
    const x = sale(el.dataset.id), e = evidence(x), justified = e.rec.k === 'refund' || !!x.paid.dispute;
    U.modal(`<h3>Refund ${cedis(H().saleTotal(x))} to ${esc(x.buyer.name)}?</h3>
      <p class="small">${justified ? 'The evidence supports a refund: ' + esc(e.rec.why) : '<b>Careful:</b> the evidence does not point to a refund. ' + esc(e.rec.why)}</p>
      <label class="field" for="rf-r">Reason (required)<select id="rf-r"><option value="">Choose a reason</option><option>Not dispatched within 3 days of payment</option><option>Goods did not arrive</option><option>Wrong or damaged goods (checked)</option><option>Goods not certified as invoiced</option><option>Buyer and vendor agreed to cancel</option><option>Other</option></select></label>
      <label class="field" for="rf-n">Explain in a sentence (required; both sides see it)<input id="rf-n" type="text"></label>
      <p class="small muted">The money goes back to the buyer's SiteProve wallet and the invoice is cancelled. Simulated: no money moves.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="deskrefgo" data-id="${x.id}">Refund</button></div>`);
  };
  ACT.deskrefgo = el => {
    const x = sale(el.dataset.id), r = document.getElementById('rf-r').value, n = document.getElementById('rf-n').value.trim();
    if (!r || !n) { U.toast('Choose a reason and explain it: both sides will see it.'); return; }
    x.paid.refunded = TODAY; x.paid.refundWhy = r + ': ' + n; STATE.wallets[x.buyer.name] = (STATE.wallets[x.buyer.name] || 0) + H().saleTotal(x);
    logDesk(x.id, 'Refunded ' + cedis(H().saleTotal(x)) + ' to the buyer', r + ': ' + n);
    V.notify('buyer:' + x.buyer.name, 'Refunded: ' + x.id, cedis(H().saleTotal(x)) + ' is back in your wallet. Reason: ' + r + '.', { act: 'doctab', id: x.id, k: 'receipt' });
    V.notify('vendor:' + x.sid, 'Order refunded: ' + x.id, 'SiteProve refunded the buyer. Reason: ' + r + '. ' + n, { act: 'doctab', id: x.id, k: 'invoice' });
    U.closeModal(); window.BC_APP.render();
  };
  ACT.desknudge = el => { const x = sale(el.dataset.id); V.notify('buyer:' + x.buyer.name, 'Please sign for ' + x.id, 'Has the load from ' + H().sup(x.sid).name + ' arrived? Sign the waybill for what arrived so the vendor can be paid.', { act: 'doctab', id: x.id, k: 'waybill' }); logDesk(x.id, 'Reminded the buyer to sign', ''); U.toast('Reminder sent to ' + x.buyer.name + '.'); window.BC_APP.render(); };
  ACT.desknudgev = el => { const x = sale(el.dataset.id); V.notify('vendor:' + x.sid, 'Please dispatch ' + x.id, 'The buyer paid on ' + fmtDate(x.paid.date) + '. Dispatch with a waybill, or the buyer may be refunded.', { act: 'doctab', id: x.id, k: 'invoice' }); logDesk(x.id, 'Reminded the vendor to dispatch', ''); U.toast('Reminder sent to the vendor.'); window.BC_APP.render(); };
  ACT.deskhist = el => {
    const x = sale(el.dataset.id), p = x.paid, w = x.waybill;
    const ev = [[x.date, 'Invoice ' + x.id + ' made' + (x.quote ? ' from quotation ' + x.quote.no : '')], [p.date, 'Paid into the wallet by ' + p.method + ' (ref ' + p.ref + ')']]
      .concat(w ? [[w.date, 'Dispatched on ' + w.no + ', ' + w.truck + ', driver ' + w.driver]] : [])
      .concat(w && w.received ? [[w.received.date, 'Load down at the site; received by ' + w.received.name]] : [])
      .concat(p.confirmed ? [[p.confirmed.date, 'Buyer signed: ' + (p.confirmed.short ? cedis(p.confirmed.short) + ' short' : 'everything arrived')]] : [])
      .concat(p.dispute ? [[TODAY, 'Problem raised: ' + p.dispute]] : [])
      .concat((STATE.threads && STATE.threads[x.id] || []).map(m => [TODAY, (m.side === 'vendor' ? 'Vendor' : 'Buyer') + ' wrote: "' + m.t + '"']));
    U.drawer(`<div class="small muted">Held payment</div><h2>${x.id}</h2><p class="small">${esc(x.buyer.name)} → ${esc(H().sup(x.sid).name)} · ${cedis(H().saleTotal(x))}</p><ol class="chain">${ev.map(([d, t]) => `<li class="ok"><b>${esc(t)}</b><span class="small muted">${fmtDate(d)}</span></li>`).join('')}</ol><div class="row"><button class="btn sm" data-act="doctab" data-id="${x.id}" data-k="invoice">Invoice</button>${w ? `<button class="btn sm" data-act="doctab" data-id="${x.id}" data-k="waybill">Waybill</button>` : ''}<button class="btn sm" data-act="doctab" data-id="${x.id}" data-k="receipt">Deposit slip</button></div>`);
  };

  // ================= Open search over everything vendors list =================
  const norm = t => (t || '').toLowerCase().replace(/[^a-z0-9.\/ ]+/g, ' ');
  const SYN = { wire: 'cable', wires: 'cable', cables: 'cable', stones: 'chippings', stone: 'chippings', gravel: 'chippings', rods: 'rod', iron: 'rod', pipes: 'pipe', taps: 'tap', sockets: 'socket', switches: 'switch', bulbs: 'bulb', nails: 'nail', blocks: 'block', tiles: 'tiles', sheets: 'sheet' };
  const toks = q => norm(q).split(/\s+/).filter(t => t.length > 1).map(t => SYN[t] || t);
  function score(p, q) {
    const hay = norm(p.name + ' ' + p.cat), t = toks(q); if (!t.length) return 0;
    let n = 0; t.forEach(x => { if (hay.includes(x)) n++; else if (x.length > 3 && hay.includes(x.slice(0, -1))) n += 0.7; });
    return n / t.length;
  }
  V.vendorHasText = (v, q) => Object.keys(v.prices).some(pid => { const p = H().prod(pid); return p && score(p, q) >= 0.6; });
  V.vendorMatch = (v, q) => { let best = null, bs = 0; Object.keys(v.prices).forEach(pid => { const p = H().prod(pid); const s = p ? score(p, q) : 0; if (s > bs) { bs = s; best = pid; } }); return bs >= 0.6 ? best : null; };
  function search(q) {
    return SD.PRODUCTS.map(p => { const sellers = SD.SUPPLIERS.filter(v => v.prices[p.id] && v.status !== 'Suspended' && !v.hidden); return { p, s: score(p, q), sellers, low: sellers.length ? Math.min(...sellers.map(v => v.prices[p.id])) : 0 }; })
      .filter(x => x.s >= 0.5 && x.sellers.length).sort((a, b) => b.s - a.s || b.sellers.length - a.sellers.length).slice(0, 8);
  }
  V.searchResults = function () {
    const q = STATE.matQ; if (!q) return '';
    const res = search(q);
    return `<div class="sres"><div class="row spread"><b class="small">${res.length ? res.length + ' item' + (res.length === 1 ? '' : 's') + ' listed by vendors for "' + esc(q) + '"' : 'No vendor lists "' + esc(q) + '" yet'}</b><button class="btn sm" data-act="sresclose" aria-label="Close results">Close</button></div>
      <ul>${res.map(r => `<li data-act="sresgo" data-p="${r.p.id}" tabindex="0"><span><b>${esc(r.p.name)}</b><small>${esc(r.p.cat)} · per ${esc(r.p.unit)}${r.p.custom ? ' · listed by the vendor' : ''}</small></span><span class="small">${r.sellers.length} vendor${r.sellers.length === 1 ? '' : 's'} · from <b>${cedis(r.low)}</b></span></li>`).join('')}</ul>
      <button class="btn sm primary" data-act="sresask" style="margin-top:6px">${res.length ? 'Not the right thing? ' : ''}Ask vendors near me for "${esc(q)}"</button></div>`;
  };
  const origFind = ACT.matfind;
  ACT.matfind = () => {
    const i = document.getElementById('mat-s') || document.getElementById('buy-s'), q = (i && i.value || '').trim();
    if (!q) { U.toast('Type what you are looking for.'); return; }
    STATE.matQ = q; const res = search(q);
    if (res.length && res[0].p.name.toLowerCase() === q.toLowerCase()) STATE.matProduct = res[0].p.id;
    if (location.hash !== '#materials') location.hash = 'materials'; else window.BC_APP.render();
  };
  ACT.sresgo = el => { STATE.matProduct = el.dataset.p; STATE.matQ = ''; window.BC_APP.render(); };
  ACT.sresclose = () => { STATE.matQ = ''; window.BC_APP.render(); };
  ACT.sresask = () => { const q = STATE.matQ; STATE.rfqDraft = { lines: [{ pid: null, name: q, unit: '', qty: 1 }], project: STATE.lastProject || 'SP-ACC-0151', how: 'Delivery to site', pay: 'held', vendors: null }; STATE.matQ = ''; ACT.rfqnew(); };
  // More things vendors list themselves (samples): electrical, plumbing, finishing, timber, tools
  (function seedOwnItems() {
    if (SD.PRODUCTS.some(p => p.id === 'o-sock')) return;
    const add = (id, sid, name, cat, unit, price, stock) => { if (!SD.PRODUCTS.some(p => p.id === id)) SD.PRODUCTS.push({ id, name, cat, unit, base: price, custom: true, owner: sid }); const s = H().sup(sid); s.prices[id] = price; (s.stock = s.stock || {})[id] = stock; if (!SD.CATS.includes(cat)) SD.CATS.push(cat); };
    add('o-sock', 's-circle', 'Double socket outlet, 13 A', 'Electrical fittings', 'piece', 38, 240);
    add('o-swit', 's-circle', 'Light switch, 1 gang', 'Electrical fittings', 'piece', 18, 400);
    add('o-db12', 's-circle', 'Distribution board, 12 way', 'Electrical fittings', 'piece', 620, 14);
    add('o-mcb', 's-circle', 'Circuit breaker, 32 A', 'Electrical fittings', 'piece', 55, 160);
    add('o-cond', 's-circle', 'PVC conduit pipe 20 mm, 3 m', 'Electrical fittings', 'length', 14, 900);
    add('o-led', 's-circle', 'LED bulb 12 W', 'Electrical fittings', 'piece', 22, 600);
    add('o-ppr', 's-ogbojo', 'PPR water pipe 25 mm, 4 m', 'Plumbing fittings', 'length', 68, 300);
    add('o-wc', 's-ogbojo', 'Water closet (WC) set', 'Plumbing fittings', 'set', 1150, 22);
    add('o-tap', 's-ogbojo', 'Kitchen sink tap', 'Plumbing fittings', 'piece', 240, 40);
    add('o-tank', 's-ogbojo', 'Water storage tank, 1,000 litres', 'Plumbing fittings', 'piece', 1450, 9);
    add('o-bind', 's-elh', 'Binding wire, 25 kg roll', 'Tools and hardware', 'roll', 420, 35);
    add('o-nail', 's-elh', 'Wire nails 3 inch, 25 kg', 'Tools and hardware', 'box', 510, 28);
    add('o-paint', 's-elh', 'Emulsion paint, 18 litres', 'Paint', 'bucket', 690, 40);
    add('o-barrow', 's-elh', 'Wheelbarrow', 'Tools and hardware', 'piece', 780, 12);
    add('o-ply', 's-ashaiman', 'Plywood 18 mm sheet', 'Timber', 'sheet', 260, 80);
    add('o-tim', 's-ashaiman', 'Timber 2 x 4 inch, 12 ft', 'Timber', 'piece', 95, 400);
    add('o-bind2', 's-kpone', 'Binding wire, 25 kg roll', 'Tools and hardware', 'roll', 405, 60);
  })();

  // ================= Request a missing record from a project page =================
  STATE.recordReqs = STATE.recordReqs || [];
  function companyOf(p) { const v = D.VENDORS.find(x => x.pro && x.pro === p.team.contractor); return v ? v.id : null; }
  function requestBox(pid, label, why) {
    const reqs = STATE.recordReqs.filter(r => r.project === pid && r.item === label);
    return `<section class="reqbox"><h3>Something missing or wrong?</h3><p class="small muted">${esc(why)}</p>
      ${reqs.length ? `<ul class="items">${reqs.map(r => `<li><span class="small">${esc(r.kind === 'builder' ? 'Asked the builder' : 'Sent to an agency')} · ${esc(r.by)} · ${esc(r.t)}</span>${chip(r.status === 'Done' ? 'verified' : 'pending', r.status)}</li>`).join('')}</ul>` : ''}
      <div class="row"><button class="btn sm primary" data-act="recreq" data-p="${pid}" data-l="${esc(label)}" data-k="builder">Ask the builder for it</button><button class="btn sm" data-act="recreq" data-p="${pid}" data-l="${esc(label)}" data-k="agency">Ask an agency to check</button></div></section>`;
  }
  ACT.recreq = el => {
    const p = project(el.dataset.p), k = el.dataset.k;
    U.modal(`<h3>${k === 'builder' ? 'Ask the builder for this record' : 'Ask an agency to check'}</h3><p class="small"><b>${esc(el.dataset.l)}</b> · ${esc(p.name)}, ${esc(p.area)} <span class="code">${p.id}</span></p>
      <label class="field" for="rr-n">What do you need?<input id="rr-n" type="text" value="${k === 'builder' ? 'Please upload the evidence for this record' : 'Please visit and check this on site'}"></label>
      ${STATE.user ? '' : '<label class="field" for="rr-w">Your name and phone (kept private)<input id="rr-w" type="text"></label>'}
      <p class="small muted">${k === 'builder' ? 'The contractor and the site team are told and it shows on their dashboard. If nothing comes within 7 days, SiteProve can send an agency.' : 'This becomes a report case for SiteProve, which sends it to the right agency (usually the assembly works department). You are told at each step.'}</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="recreqgo" data-p="${p.id}" data-l="${esc(el.dataset.l)}" data-k="${k}">Send request</button></div>`);
  };
  ACT.recreqgo = el => {
    const p = project(el.dataset.p), k = el.dataset.k, label = el.dataset.l, note = document.getElementById('rr-n').value.trim();
    const by = me().name || ((document.getElementById('rr-w') || {}).value || '').trim() || 'Member of the public';
    STATE.recordReqs.unshift({ project: p.id, item: label, kind: k, note, by, t: stamp(), status: k === 'builder' ? 'Waiting for the builder' : 'Sent to SiteProve' });
    const co = companyOf(p);
    if (k === 'builder') {
      if (co) V.notify('company:' + co, 'Record requested: ' + label, by + ' asks for "' + label + '" on ' + p.name + ' (' + p.id + '): ' + note, { hash: '#p-' + p.id });
      V.notify('admin', 'Record requested from the builder', label + ' on ' + p.id + ', asked by ' + by + '.', { hash: '#p-' + p.id });
    } else {
      (STATE.reports = STATE.reports || []).push({ by, project: p.id, kind: 'Missing or doubtful record: ' + label, note, date: TODAY, files: [] });
      if (V.syncCases) V.syncCases();
      V.notify('admin', 'New case: missing record', label + ' on ' + p.id + '. Send it to an agency (the assembly works department checks site records).', { hash: '#admin', tab: 'reports' });
    }
    audit('Record request (' + k + '): ' + label + ' on ' + p.id);
    U.closeModal(); U.toast(k === 'builder' ? 'Sent. The builder is told and you will see when they upload it.' : 'Sent to SiteProve as a case. You are told when an agency is on it.');
  };
  // Add the box to the record drawers on the project page
  function after(name, fn) { const o = ACT[name]; if (!o) return; ACT[name] = function (el, ev) { const r = o(el, ev); try { const html = fn(el); const d = document.querySelector('#overlay .drawer'); if (html && d) d.insertAdjacentHTML('beforeend', html); } catch (e) { /* no box */ } return r; }; }
  after('itemdetail', el => {
    const r = record(project(el.dataset.p)); let it = null; r.stages.forEach(s => s.items.forEach(i => { if (i.id === el.dataset.item) it = i; }));
    if (!it || it.status === 'verified' || it.status === 'upcoming') return '';
    return requestBox(r.p.id, it.name, it.status === 'missing' ? 'This record is due and nothing has been submitted.' : it.status === 'failed' ? 'This check failed. You can ask for the fix to be recorded.' : 'This record is waiting. You can chase it.');
  });
  after('matdetail', el => { const m = D.MATERIALS.find(x => x.id === el.dataset.id); if (!m) return ''; const bad = !m.checks || m.checks.live !== 'pass' || m.checks.invoice !== 'match'; return requestBox('SP-ACC-0151', 'Delivery: ' + m.cat, bad ? 'Something about this delivery does not add up (photos, quantity or invoice).' : 'If what you see on site does not match this delivery, ask for it to be checked.'); });
  after('labdetail', el => { const l = (STATE.lab || []).find(x => x.id === el.dataset.id); if (!l) return ''; return requestBox('SP-ACC-0151', 'Lab result: ' + l.label, l.result ? 'If you doubt this result, ask for a check.' : 'The result is not in yet.'); });
  after('plandetail', el => requestBox('SP-ACC-0151', 'Building plan ' + (el.dataset.id || ''), 'Plans and changes are uploaded by the architect in the site workspace and approved by the assembly. If the building on site does not match the plan, ask for a check.'));

  // ================= Guide: where to click =================
  const GUIDE = [
    ['Anyone (no account)', null, [['See a building\'s record', 'Scan the board on a site, or type its code (for example SP-ACC-0151) on Explore.', '#explore'], ['Find buildings near you', 'Explore: share a photo, coordinates or a land document; set the range.', '#explore'], ['Compare material prices', 'Materials: type any item; see vendors near you and their prices.', '#materials'], ['Report a problem on a site', 'Open the building, then "Report a concern". Ask for a missing record from any record line.', '#p-SP-ACC-0151']]],
    ['Home owner or buyer (account)', 'public-owner', [['My space', 'Projects you follow, reports you sent with each step, record requests and offers, your wallet.', '#me'], ['Buy materials', 'Type what you need, send a request to vendors, accept the best quotation, pay.', '#materials'], ['Sign for a delivery', 'Open the waybill from the bell or your wallet: "Sign for what arrived".', '#me']]],
    ['Professional or company', 'ven-solid', [['Company portal', 'Jobs, documents, team certificates, projects, and Buy materials at the top.', '#portal-vendor'], ['Team and projects', 'Tasks, attendance, spending, audit trail.', '#team'], ['Request for quotation', 'Buy materials: "New list for quotation". Type any item. Quotations come back side by side.', '#portal-vendor'], ['Pay and confirm', 'Accept a quotation, pay through SiteProve, then sign the waybill when the goods arrive.', '#portal-vendor']]],
    ['Vendor (materials seller)', 'sup-kpone', [['Items, stock and prices', 'Add anything you sell, set prices and reorder levels, adjust stock.', '#supply'], ['Requests', 'Answer requests: tick what you have and your price. SiteProve makes the quotation.', '#supply'], ['Deliveries', 'Dispatch paid orders with a waybill. You are told when the buyer signs and when SiteProve releases the money.', '#supply']]],
    ['SiteProve administration', 'admin', [['Payments: release and refund desk', 'Each held payment says what to do: release, wait, or refund (with a reason).', '#admin'], ['Reports', 'Send each case to an agency; review the assessment; send to an engineer.', '#admin'], ['Verification', 'Open each applicant in full before deciding.', '#admin']]],
    ['Agency and field agent', 'agency-insp', [['Jobs from SiteProve', 'Assign one of your registered agents.', '#agency'], ['Agent on site', 'Accept the visit, then submit the assessment with photos.', '#agent']]]
  ];
  V.guide = function () {
    const html = `<div class="pagehead"><div><h1>How to use SiteProve</h1><p>Where to click for each kind of user. Each "Try it" signs you in as a demo account and opens the right page.</p></div></div>
      <div class="guide">${GUIDE.map(([who, acc, steps]) => `<section class="panel"><div class="panel-head"><h2>${esc(who)}</h2>${acc ? `<button class="btn sm primary" data-act="signas" data-acc="${acc}">Try it as this user</button>` : ''}</div>
        <ol class="gsteps">${steps.map(([t, d, h]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span><a class="small" href="${h}">Go there</a></li>`).join('')}</ol></section>`).join('')}</div>
      <section class="panel"><h2>The money, step by step</h2><ol class="gsteps"><li><b>Request</b><span>The buyer lists what they need and sends it to vendors.</span></li><li><b>Quotation</b><span>Each vendor confirms stock and price; the buyer accepts one.</span></li><li><b>Invoice and payment</b><span>Paid through SiteProve, the money is held in the wallet (deposit slip, not a receipt).</span></li><li><b>Waybill</b><span>The vendor dispatches; the receiver signs for what arrived.</span></li><li><b>Approval</b><span>SiteProve checks the evidence on the release desk and approves.</span></li><li><b>Receipt</b><span>The vendor is paid, anything short goes back to the buyer, and both are told.</span></li></ol></section>`;
    return { title: 'Guide', nav: 'guide', html };
  };

  // Seed: a delivered order the buyer has confirmed, so the desk has something ready to approve
  (function seed() {
    const x = sale('INV-12077');
    // Waybills that were already signed show the counted quantities, not empty boxes
    (STATE.sales || []).forEach(s => { if (s.waybill && s.waybill.received && !s.waybill.got && s.items) s.waybill.got = s.items.map(i => i.qty); });
    if (x && x.paid && x.paid.mode === 'held' && !x.paid.released && !x.paid.confirmed) x.paid.confirmed = { date: '2026-11-20', time: '09:15', by: 'Project owner', short: 0, part: H().saleTotal(x) };
    if (!STATE.inbox.length) {
      STATE.inbox.push({ id: 'ns1', to: 'admin', t: '2026-11-20 09:15', title: 'Release to approve: INV-12077', body: 'The project owner signed for the roofing sheets. ' + cedis(H().saleTotal(x)) + ' to Achimota Roofing Centre is waiting for your approval.', link: { hash: '#admin', tab: 'money' }, read: false });
      STATE.inbox.push({ id: 'ns2', to: 'admin', t: '2026-11-23 06:00', title: 'Refund may be due: INV-56188', body: 'Paid 6 days ago and still not dispatched by Kpone Building Supplies.', link: { hash: '#admin', tab: 'money' }, read: false });
      STATE.inbox.push({ id: 'ns3', to: 'vendor:s-kpone', t: '2026-11-23 06:00', title: 'Dispatch INV-56188', body: 'Harbour Line Construction paid on 17 Nov. Dispatch with a waybill, or the buyer may be refunded.', link: { act: 'doctab', id: 'INV-56188', k: 'invoice' }, read: false });
      STATE.inbox.push({ id: 'ns4', to: 'vendor:s-kpone', t: '2026-11-21 08:00', title: 'New request: RFQ-2190', body: 'Solid Rock Builders Ltd asks for 2 items for SP-ACC-0151. Prepare a quotation.', link: { hash: '#supply' }, read: false });
      V.syncNotesToBell();
    }
  })();
})();
