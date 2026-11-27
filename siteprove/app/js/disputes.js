/* SiteProve prototype: problems with a delivery, settled with evidence.
   1. The buyer raises a problem (short, damaged, wrong or never arrived). The money stays frozen.
   2. The vendor replies inside SiteProve and attaches evidence: the signed waybill, delivery photos, the GPS stamp.
   3. SiteProve checks the evidence before anything goes back to the buyer.
   4. The buyer accepts the outcome or escalates.
   5. The district assembly desk mediates. If that fails, it is referred to the police or a consumer body.
   Every step shows who has it now, how long it has waited, and what happens next.
   Safety reports get the same tracker, and the reporter can escalate. */
(function () {
  'use strict';
  const U = window.BC_UI, V = window.BC_VIEWS, SD = window.BC_SUPPLY_DATA;
  const { esc, fmtDate, project, STATE, ACT, TODAY, chip } = U;
  const H = () => V.supplyHelpers || {};
  const me = () => STATE.user || {};
  const keys = u => (V.myKeys ? V.myKeys(u || me()) : []);
  const notify = (to, t, b, l) => V.notify && V.notify(to, t, b, l);
  const now = () => TODAY + ' ' + new Date().toTimeString().slice(0, 5);
  const days = d => Math.max(0, Math.round((new Date(TODAY) - new Date(d)) / 864e5));
  const cedis = n => 'GH¢' + Math.round(n).toLocaleString('en-GB');
  const vname = sid => (H().sup ? H().sup(sid).name : sid).replace(/ \(sample\)/, '');
  const rerender = () => window.BC_APP.render();
  const audit = what => STATE.audit && STATE.audit.unshift({ t: now(), who: me().name || 'System', what });

  const STAGES = [
    { k: 'vendor', n: 'Vendor replies', who: d => vname(d.sid), sla: 2 },
    { k: 'review', n: 'SiteProve checks the evidence', who: () => 'SiteProve', sla: 1 },
    { k: 'buyer', n: 'Buyer accepts or escalates', who: d => d.buyer, sla: 3 },
    { k: 'mediation', n: 'Assembly mediation', who: () => 'Assembly desk', sla: 7 },
    { k: 'referred', n: 'Police or consumer body', who: d => (d.referral || {}).to || 'Outside body', sla: null },
    { k: 'closed', n: 'Closed', who: () => '', sla: null }];
  const stageIx = d => STAGES.findIndex(s => s.k === d.stage);
  const OUT = { full: 'Release the full payment to the vendor', part: 'Refund part to the buyer, release the rest', refund: 'Refund the buyer in full', resend: 'Vendor sends the missing items, then release' };

  STATE.disputes = STATE.disputes || [];
  // ---------- Seeds ----------
  (function seed() {
    if (STATE.disputes.length) return;
    const base = STATE.sales.find(x => x.id === 'INV-56201');
    if (base) {
      const x = JSON.parse(JSON.stringify(base));
      Object.assign(x, { id: 'INV-56214', buyer: { name: 'Akosua Owusu', role: 'Home owner' }, project: 'SP-ACC-0200', date: '2026-11-19', delivered: '2026-11-20' });
      x.paid = Object.assign({}, x.paid, { mode: 'held', date: '2026-11-19', released: null, refunded: null, dispute: 'Fewer items than invoiced: 10 bags of cement missing' });
      STATE.sales.unshift(x);
      STATE.disputes.push({ id: 'DSP-0031', sale: x.id, sid: x.sid, buyer: 'Akosua Owusu', project: x.project, amount: H().saleTotal ? H().saleTotal(x) : 0,
        claim: 'Fewer items than invoiced', detail: '10 bags of cement missing. The driver left before we counted.', photos: 2, opened: '2026-11-21', stage: 'vendor', since: '2026-11-21',
        facts: { invoiced: '50 bags', waybill: 'Signed for 50 bags by "Kojo (site)"', gps: '38 m from the site', time: '20 Nov, 11:42' },
        log: [{ t: '2026-11-21 09:14', who: 'Akosua Owusu', what: 'Raised a problem with 2 photos. Money frozen.' }, { t: '2026-11-21 09:14', who: 'System', what: 'Sent to Kpone Building Supplies for a reply within 2 days' }] });
    }
    STATE.disputes.push({ id: 'DSP-0027', sale: null, sid: 's-temadepot', buyer: 'Solid Rock Builders Ltd', project: 'SP-ACC-0158', amount: 18400,
      claim: 'Wrong or damaged items', detail: 'Invoiced Y12 rods. 1.2 t delivered were Y10.', photos: 4, opened: '2026-11-12', stage: 'mediation', since: '2026-11-18',
      facts: { invoiced: '2.4 t Y12', waybill: 'Signed for 2.4 t, size not checked', gps: '22 m from the site', time: '11 Nov, 15:05' },
      vendorReply: { position: 'Delivered in full', note: 'Rods left our yard as Y12. Batch certificate attached.', files: ['batch-Y12-4471.pdf', 'yard-photo.jpg'] },
      review: { by: 'SiteProve operations', note: 'Waybill does not record the size. Buyer photos show Y10 marks on 18 bars.', proposal: 'part' },
      mediation: { place: 'Assembly offices, room 4', date: '2026-11-26', officer: 'Assembly officer (sample)' },
      log: [{ t: '2026-11-12 10:02', who: 'Solid Rock Builders Ltd', what: 'Raised a problem with 4 photos' }, { t: '2026-11-13 14:20', who: 'Tema Steel Depot', what: 'Replied: delivered in full, batch certificate attached' }, { t: '2026-11-14 09:05', who: 'SiteProve operations', what: 'Checked the evidence. Proposed a part refund for 1.2 t.' }, { t: '2026-11-18 16:40', who: 'Solid Rock Builders Ltd', what: 'Escalated: the vendor refuses the part refund' }, { t: '2026-11-19 10:00', who: 'Assembly desk', what: 'Mediation set for 26 Nov, assembly offices, room 4' }] });
    STATE.disputes.push({ id: 'DSP-0019', sale: null, sid: 's-kpone', buyer: 'Harbour Line Construction', project: 'SP-ACC-0166', amount: 9600, claim: 'Wrong or damaged items', detail: '6 roofing sheets bent in transit.', photos: 3, opened: '2026-11-02', stage: 'closed', since: '2026-11-06',
      outcome: { k: 'part', text: 'Refunded GH¢1,140 for 6 sheets. The rest released to the vendor.' }, log: [{ t: '2026-11-02 08:30', who: 'Harbour Line Construction', what: 'Raised a problem' }, { t: '2026-11-03 11:00', who: 'Kpone Building Supplies', what: 'Replied: our mistake, refund the bent sheets' }, { t: '2026-11-04 09:10', who: 'SiteProve operations', what: 'Approved and sent to the buyer' }, { t: '2026-11-06 12:00', who: 'Harbour Line Construction', what: 'Accepted. Closed.' }] });
  })();

  // ---------- Who can see and act ----------
  const isAdmin = u => u.role === 'admin' && !u.desk;
  const isBuyer = (d, u) => keys(u).includes('buyer:' + d.buyer);
  const isVendor = (d, u) => keys(u).includes('vendor:' + d.sid);
  const canSee = (d, u) => isAdmin(u) || u.desk || isBuyer(d, u) || isVendor(d, u);
  const mine = u => STATE.disputes.filter(d => canSee(d, u));
  const holderOf = d => STAGES[stageIx(d)].who(d);

  // ---------- The tracker: who has it, how long, what next ----------
  function tracker(d, compact) {
    const i = stageIx(d), st = STAGES[i], w = days(d.since), late = st.sla != null && w > st.sla;
    const path = d.stage === 'closed' && !d.mediation ? STAGES.filter(s => !/mediation|referred/.test(s.k)) : d.stage === 'closed' && !d.referral ? STAGES.filter(s => s.k !== 'referred') : STAGES;
    const ci = path.findIndex(s => s.k === d.stage);
    return `<div class="bic ${late ? 'late' : ''}">
      <ol class="bic-steps">${path.map((s, j) => `<li class="${j < ci ? 'done' : j === ci ? (d.stage === 'closed' ? 'done' : 'now') : ''}"><i></i><span>${esc(s.n)}</span></li>`).join('')}</ol>
      ${d.stage === 'closed' ? `<p class="bic-line"><b>Closed.</b> ${esc((d.outcome || {}).text || '')}</p>`
        : `<p class="bic-line"><span class="bic-who">With <b>${esc(holderOf(d))}</b></span><span class="bic-wait ${late ? 'late' : ''}">${w} day${w === 1 ? '' : 's'}${st.sla != null ? (late ? ' · overdue by ' + (w - st.sla) : ' of ' + st.sla) : ''}</span>${!compact && STAGES[i + 1] && d.stage !== 'referred' ? `<span class="bic-next">Next: ${esc(STAGES[i + 1].n.toLowerCase())}</span>` : ''}</p>`}
    </div>`;
  }
  V.disputeTracker = tracker;

  // ---------- Lists ----------
  function card(d, u) {
    const act = actionFor(d, u);
    return `<li class="dsp"><div class="dsp-head"><a href="#dispute-${d.id}"><b class="code">${d.id}</b></a><b>${esc(d.claim)}</b><span class="muted small">${esc(d.buyer)} → ${esc(vname(d.sid))} · ${cedis(d.amount)} frozen</span>${act ? `<span class="dsp-act">${act}</span>` : ''}</div>${tracker(d, true)}</li>`;
  }
  function actionFor(d, u) {
    if (d.stage === 'vendor' && isVendor(d, u)) return `<a class="btn sm primary" href="#dispute-${d.id}">Reply with evidence</a>`;
    if (d.stage === 'review' && isAdmin(u)) return `<a class="btn sm primary" href="#dispute-${d.id}">Check the evidence</a>`;
    if (d.stage === 'buyer' && isBuyer(d, u)) return `<a class="btn sm primary" href="#dispute-${d.id}">Accept or escalate</a>`;
    if (d.stage === 'mediation' && (u.desk || isAdmin(u))) return `<a class="btn sm primary" href="#dispute-${d.id}">Record the outcome</a>`;
    return '';
  }
  V.disputesPanel = function (u, title) {
    u = u || me(); const list = mine(u); if (!list.length) return '';
    const open = list.filter(d => d.stage !== 'closed');
    return `<section class="panel"><div class="panel-head"><h2>${esc(title || 'Problems with deliveries')}</h2><a class="btn sm quiet" href="#disputes">All (${list.length})</a></div><ol class="dsp-list">${(open.length ? open : list.slice(0, 1)).map(d => card(d, u)).join('')}</ol></section>`;
  };
  V.disputes = function () {
    const u = me(); if (!u.role) return V.signin();
    const list = mine(u), cases = safetyCases(u);
    const html = `<div class="pagehead"><div><h1>Problems and reports</h1><p>Each one shows who has it now, how long it has waited, and what happens next.</p></div></div>
      <section class="panel"><h2>Deliveries</h2><ol class="dsp-list">${list.map(d => card(d, u)).join('') || '<li class="muted">No problems raised.</li>'}</ol></section>
      ${cases.length ? `<section class="panel"><h2>Safety reports</h2><ol class="dsp-list">${cases.map(c => caseCard(c, u)).join('')}</ol></section>` : ''}`;
    return { title: 'Problems and reports', nav: 'portal', html };
  };

  // ---------- One dispute ----------
  V.dispute = function (id) {
    const u = me(), d = STATE.disputes.find(x => x.id === id);
    if (!d) return { title: 'Not found', html: '<div class="panel">No problem with that number.</div>' };
    if (!canSee(d, u)) return { title: 'Private', html: '<section class="panel stack" style="max-width:560px"><h1>Private</h1><p>Only the buyer, the vendor, the assembly desk and SiteProve can see this.</p><a class="btn primary" href="#signin">Sign in</a></section>' };
    const sale = d.sale && STATE.sales.find(x => x.id === d.sale);
    const facts = d.facts || {};
    const checks = [
      ['Invoiced', facts.invoiced || '', 'ok'],
      ['Waybill', facts.waybill || 'No waybill on file', facts.waybill ? 'ok' : 'bad'],
      ['Delivery photo place', facts.gps || 'No delivery photo', facts.gps ? 'ok' : 'warn'],
      ['Delivery photo time', facts.time || 'Not known', facts.time ? 'ok' : 'warn'],
      ['Buyer’s photos', d.photos + ' photo' + (d.photos === 1 ? '' : 's') + ' with the claim', d.photos ? 'ok' : 'warn']];
    const html = `<div class="pagehead"><div><div class="small muted"><span class="code">${d.id}</span> · opened ${fmtDate(d.opened)}${sale ? ' · invoice <a href="#" data-act="invoice" data-id="' + sale.id + '" class="code">' + sale.id + '</a>' : ''}${d.project ? ' · <a class="code" href="#p-' + d.project + '">' + d.project + '</a>' : ''}</div><h1>${esc(d.claim)}</h1><p>${esc(d.buyer)} → ${esc(vname(d.sid))} · <b>${cedis(d.amount)}</b> frozen in the SiteProve wallet</p></div></div>
      ${tracker(d)}
      <div class="dsp-grid">
        <div class="stack">
          <section class="panel"><h2>The claim</h2><p>${esc(d.detail)}</p><p class="small muted">${d.photos} photo${d.photos === 1 ? '' : 's'} attached by ${esc(d.buyer)}.</p></section>
          ${d.vendorReply ? `<section class="panel"><h2>Vendor’s answer</h2><p><b>${esc(d.vendorReply.position)}.</b> ${esc(d.vendorReply.note || '')}</p>${(d.vendorReply.files || []).length ? `<ul class="filechips">${d.vendorReply.files.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${d.stage === 'review' && !isAdmin(u) && !isVendor(d, u) ? '<p class="small muted">SiteProve is checking this before you see the outcome.</p>' : ''}</section>` : ''}
          ${d.review && (d.stage !== 'review') ? `<section class="panel"><h2>SiteProve’s check</h2><p>${esc(d.review.note || '')}</p><p><b>Proposed:</b> ${esc(OUT[d.review.proposal] || '')}${d.review.amount ? ' (' + cedis(d.review.amount) + ')' : ''}</p></section>` : ''}
          ${d.escalation ? `<section class="panel"><h2>Why it was escalated</h2><p>${esc(d.escalation)}</p></section>` : ''}
          ${d.mediation ? `<section class="panel"><h2>Mediation</h2><p>${esc(d.mediation.place)} · ${fmtDate(d.mediation.date)} · ${esc(d.mediation.officer)}</p>${d.mediation.result ? `<p><b>Result:</b> ${esc(d.mediation.result)}</p>` : ''}</section>` : ''}
          ${d.referral ? `<section class="panel"><h2>Referred</h2><p>${esc(d.referral.to)} · reference <span class="code">${esc(d.referral.ref)}</span>. The money stays frozen until they report back.</p></section>` : ''}
          ${actionsHtml(d, u)}
        </div>
        <aside class="stack">
          <section class="panel"><h2>Evidence on file</h2><ul class="findings">${checks.map(([k, v, s]) => `<li class="${s === 'ok' ? 'good' : s}"><i></i><span><b>${k}:</b> ${esc(v)}</span></li>`).join('')}</ul></section>
          <details class="cert-audit" open><summary>What happened (${d.log.length})</summary><ol>${d.log.slice().reverse().map(a => `<li><span class="code">${esc(a.t)}</span><b>${esc(a.who)}</b><span>${esc(a.what)}</span></li>`).join('')}</ol></details>
        </aside>
      </div>`;
    return { title: d.id, nav: 'portal', html };
  };
  function actionsHtml(d, u) {
    if (d.stage === 'vendor' && isVendor(d, u)) return `<section class="signbox"><h2>Reply with evidence</h2><p class="small">SiteProve checks your evidence before the buyer sees the answer. Reply by ${fmtDate(addD(d.since, 2))}.</p><button class="btn primary lg" data-act="dspreply" data-id="${d.id}">Reply</button></section>`;
    if (d.stage === 'review' && isAdmin(u)) return `<section class="signbox"><h2>Check the evidence</h2><p class="small">Nothing goes to the buyer until you approve it.</p><div class="row"><button class="btn primary" data-act="dspreview" data-id="${d.id}">Approve and send to the buyer</button><button class="btn quiet" data-act="dspmore" data-id="${d.id}">Ask the vendor for more</button></div></section>`;
    if (d.stage === 'buyer' && isBuyer(d, u)) return `<section class="signbox"><h2>Do you accept?</h2><p class="small">If you accept, the money moves as proposed. If not, the assembly desk mediates.</p><div class="row"><button class="btn primary" data-act="dspaccept" data-id="${d.id}">Accept</button><button class="btn quiet" data-act="dspescalate" data-id="${d.id}">Escalate to mediation</button></div></section>`;
    if (d.stage === 'mediation' && (u.desk || isAdmin(u))) return `<section class="signbox"><h2>Record the mediation outcome</h2><div class="row"><button class="btn primary" data-act="dspmedok" data-id="${d.id}">Agreed</button><button class="btn quiet" data-act="dspmedrefer" data-id="${d.id}">Not resolved: refer it</button></div></section>`;
    if (d.stage === 'referred' && isAdmin(u)) return `<section class="signbox"><h2>Outside body reported back?</h2><button class="btn primary" data-act="dspmedok" data-id="${d.id}">Record the final decision</button></section>`;
    if (d.stage === 'referred' && isBuyer(d, u)) return `<p class="small muted">Take the reference number to ${esc(d.referral.to)}. SiteProve sends them the evidence on request.</p>`;
    return '';
  }
  const addD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  function move(d, stage, who, what) { d.stage = stage; d.since = TODAY; d.log.push({ t: now(), who, what }); audit(d.id + ': ' + what); }

  // ---------- Raising a problem now opens a dispute ----------
  const wprobgo0 = ACT.wprobgo;
  ACT.wprobgo = el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id), claim = document.getElementById('wp-r').value, note = document.getElementById('wp-n').value;
    const photos = (U.picked('wp-ph') || []).length;
    wprobgo0(el);
    const qty = (x.items || []).reduce((a, i) => a + (+i.qty || 0), 0);
    const d = { id: 'DSP-' + String(32 + STATE.disputes.length).padStart(4, '0'), sale: x.id, sid: x.sid, buyer: x.buyer.name, project: x.project, amount: H().saleTotal(x), claim, detail: note || claim, photos, opened: TODAY, stage: 'vendor', since: TODAY,
      facts: { invoiced: qty + ' items on the invoice', waybill: x.waybill ? 'Signed waybill on file' : '', gps: x.delivered ? 'Delivery photo on file' : '', time: x.delivered ? fmtDate(x.delivered) : '' },
      log: [{ t: now(), who: x.buyer.name, what: 'Raised a problem' + (photos ? ' with ' + photos + ' photo' + (photos > 1 ? 's' : '') : '') + '. Money frozen.' }] };
    STATE.disputes.unshift(d);
    notify('vendor:' + x.sid, 'Problem raised on ' + x.id, x.buyer.name + ': ' + claim + '. Reply with evidence within 2 days.', 'dispute-' + d.id);
    notify('admin', 'New problem ' + d.id, x.buyer.name + ' → ' + vname(x.sid) + ': ' + claim, 'dispute-' + d.id);
    U.toast('Problem ' + d.id + ' raised. The money is frozen and the vendor must reply within 2 days.');
  };

  // ---------- Vendor reply ----------
  ACT.dspreply = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id);
    U.modal(`<h2>Reply to ${d.id}</h2><p class="small muted">${esc(d.claim)}: ${esc(d.detail)}</p>
      <label class="field" for="dr-p">Your answer<select id="dr-p"><option value="full">Delivered in full</option><option value="resend">Part delivered: we will send the rest</option><option value="part">Our mistake: refund the missing part</option><option value="refund">Our mistake: refund in full</option></select></label>
      <label class="field" for="dr-n">Explain<textarea id="dr-n" rows="3" placeholder="What happened at delivery"></textarea></label>
      <fieldset class="evpick"><legend>Evidence SiteProve already holds</legend>${[d.facts && d.facts.waybill, d.facts && d.facts.gps && 'Delivery photo: ' + d.facts.gps, d.facts && d.facts.time && 'Photo time: ' + d.facts.time].filter(Boolean).map((t, i) => `<label class="check"><input type="checkbox" checked data-ev="${esc(t)}"> ${esc(t)}</label>`).join('') || '<p class="small muted">None on file.</p>'}</fieldset>
      ${U.uploader({ id: 'dr-f', label: 'Add photos, the signed waybill or PDFs', kind: 'any' })}
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dspreplygo" data-id="${d.id}">Send to SiteProve</button></div>`);
  };
  ACT.dspreplygo = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), sel = document.getElementById('dr-p');
    const files = (U.picked('dr-f') || []).map(f => f.name).concat([...document.querySelectorAll('[data-ev]:checked')].map(i => i.dataset.ev));
    d.vendorReply = { position: sel.options[sel.selectedIndex].text, k: sel.value, note: document.getElementById('dr-n').value.trim(), files };
    U.clearPicked('dr-f');
    move(d, 'review', vname(d.sid), 'Replied: ' + d.vendorReply.position.toLowerCase() + ' (' + files.length + ' evidence item' + (files.length === 1 ? '' : 's') + ')');
    notify('admin', 'Evidence to check: ' + d.id, vname(d.sid) + ' replied. Nothing goes to the buyer until you approve it.', 'dispute-' + d.id);
    notify('buyer:' + d.buyer, 'The vendor replied to ' + d.id, 'SiteProve is checking the evidence. You hear back within 1 day.', 'dispute-' + d.id);
    U.closeModal(); U.toast('Sent. SiteProve checks your evidence before the buyer sees it.'); rerender();
  };
  // ---------- SiteProve review ----------
  ACT.dspreview = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), k = (d.vendorReply || {}).k || 'full';
    U.modal(`<h2>Approve and send to the buyer</h2><p class="small muted">Vendor’s answer: ${esc((d.vendorReply || {}).position || 'none')}</p>
      <label class="field" for="rv-o">Outcome to propose<select id="rv-o">${Object.entries(OUT).map(([v, t]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="field" for="rv-a">Refund amount, if any (GH¢)<input id="rv-a" type="number" min="0" step="1" value="${k === 'refund' ? Math.round(d.amount) : k === 'part' ? Math.round(d.amount * 0.2) : 0}"></label>
      <label class="field" for="rv-n">What the evidence shows (the buyer sees this)<textarea id="rv-n" rows="3" placeholder="For example: the waybill is signed for 50 bags at 11:42, 38 m from the site"></textarea></label>
      <div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dspreviewgo" data-id="${d.id}">Send to the buyer</button></div>`);
  };
  ACT.dspreviewgo = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), note = document.getElementById('rv-n').value.trim();
    if (!note) { U.toast('Say what the evidence shows. The buyer sees it.'); return; }
    const pr = document.getElementById('rv-o').value;
    d.review = { by: me().name, note, proposal: pr, amount: +document.getElementById('rv-a').value || 0 };
    move(d, 'buyer', 'SiteProve operations', 'Checked the evidence. Proposed: ' + OUT[pr].toLowerCase() + (pr === 'full' ? ' (refund refused)' : ''));
    notify('buyer:' + d.buyer, 'Outcome proposed for ' + d.id, OUT[pr] + '. Accept, or escalate to the assembly desk within 3 days.', 'dispute-' + d.id);
    notify('vendor:' + d.sid, 'SiteProve checked ' + d.id, 'Proposed: ' + OUT[pr].toLowerCase() + '. Waiting for the buyer.', 'dispute-' + d.id);
    U.closeModal(); U.toast('Sent to the buyer.'); rerender();
  };
  ACT.dspmore = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id);
    move(d, 'vendor', 'SiteProve operations', 'Asked the vendor for more evidence');
    notify('vendor:' + d.sid, 'More evidence needed: ' + d.id, 'Add the signed waybill and a delivery photo taken on site.', 'dispute-' + d.id);
    U.toast('Asked the vendor for more.'); rerender();
  };
  // ---------- Buyer ----------
  function settle(d, k, amount, text) {
    const x = d.sale && STATE.sales.find(s => s.id === d.sale);
    if (x && x.paid) {
      if (k === 'refund') { x.paid.refunded = TODAY; STATE.wallets[x.buyer.name] = (STATE.wallets[x.buyer.name] || 0) + d.amount; }
      else { x.paid.released = TODAY; if (k === 'part' && amount) { x.paid.partRefund = amount; STATE.wallets[x.buyer.name] = (STATE.wallets[x.buyer.name] || 0) + amount; } }
      x.paid.dispute = '';
    }
    d.outcome = { k, text };
  }
  const outText = (k, a) => k === 'refund' ? 'Refunded the buyer in full.' : k === 'part' ? 'Refunded ' + cedis(a) + ' to the buyer; the rest released to the vendor.' : k === 'resend' ? 'Vendor sends the missing items; payment released after delivery is signed.' : 'Full payment released to the vendor.';
  ACT.dspaccept = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), r = d.review || {};
    const text = outText(r.proposal, r.amount);
    settle(d, r.proposal, r.amount, text);
    move(d, 'closed', d.buyer, 'Accepted. ' + text);
    notify(['vendor:' + d.sid, 'admin'], d.id + ' closed', text, 'dispute-' + d.id);
    U.toast('Closed. ' + text); rerender();
  };
  ACT.dspescalate = el => {
    U.modal(`<h2>Escalate to mediation</h2><p class="small muted">The district assembly desk sets a meeting with you and the vendor. The money stays frozen.</p><label class="field" for="de-w">Why you do not accept<textarea id="de-w" rows="3"></textarea></label><div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dspescalatego" data-id="${el.dataset.id}">Escalate</button></div>`);
  };
  ACT.dspescalatego = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), w = document.getElementById('de-w').value.trim();
    if (!w) { U.toast('Say why.'); return; }
    d.escalation = w; d.mediation = { place: 'Assembly offices, room 4', date: addD(TODAY, 3), officer: 'Assembly officer (sample)' };
    move(d, 'mediation', d.buyer, 'Escalated to mediation: ' + w);
    notify(['desk', 'admin', 'vendor:' + d.sid], 'Mediation needed: ' + d.id, d.buyer + ' did not accept. Meeting proposed for ' + fmtDate(d.mediation.date) + '.', 'dispute-' + d.id);
    U.closeModal(); U.toast('Escalated. The assembly desk will confirm the meeting.'); rerender();
  };
  // ---------- Mediation and referral ----------
  ACT.dspmedok = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id);
    U.modal(`<h2>${d.stage === 'referred' ? 'Final decision' : 'Agreed at mediation'}</h2><label class="field" for="dm-o">Outcome<select id="dm-o">${Object.entries(OUT).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label><label class="field" for="dm-a">Refund amount, if any (GH¢)<input id="dm-a" type="number" min="0" value="0"></label><label class="field" for="dm-n">Note for both sides<textarea id="dm-n" rows="2"></textarea></label><div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dspmedokgo" data-id="${d.id}">Close the case</button></div>`);
  };
  ACT.dspmedokgo = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), k = document.getElementById('dm-o').value, a = +document.getElementById('dm-a').value || 0, n = document.getElementById('dm-n').value.trim();
    const text = outText(k, a) + (n ? ' ' + n : '');
    if (d.mediation) d.mediation.result = text;
    settle(d, k, a, text);
    move(d, 'closed', me().name, (d.stage === 'referred' ? 'Final decision: ' : 'Agreed at mediation: ') + text);
    notify(['buyer:' + d.buyer, 'vendor:' + d.sid, 'admin'], d.id + ' closed', text, 'dispute-' + d.id);
    U.closeModal(); U.toast('Closed. Both sides have been told.'); rerender();
  };
  ACT.dspmedrefer = el => {
    U.modal(`<h2>Refer it</h2><p class="small muted">SiteProve sends the evidence file to the body you choose. The money stays frozen until they report back.</p><label class="field" for="rf-t">Refer to<select id="rf-t"><option>Ghana Police Service, station near the site</option><option>A consumer protection body</option><option>Small claims court</option></select></label><div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dspmedrefergo" data-id="${el.dataset.id}">Refer</button></div>`);
  };
  ACT.dspmedrefergo = el => {
    const d = STATE.disputes.find(x => x.id === el.dataset.id), to = document.getElementById('rf-t').value;
    d.referral = { to, ref: 'REF-' + d.id.slice(4) + '-' + String(Date.now()).slice(-4) };
    if (d.mediation) d.mediation.result = 'Not resolved';
    move(d, 'referred', me().name, 'Not resolved at mediation. Referred to ' + to);
    notify(['buyer:' + d.buyer, 'vendor:' + d.sid, 'admin'], d.id + ' referred', 'Referred to ' + to + ', reference ' + d.referral.ref + '.', 'dispute-' + d.id);
    U.closeModal(); U.toast('Referred. Reference ' + d.referral.ref + '.'); rerender();
  };

  // ---------- Safety reports: same tracker, and the reporter can escalate ----------
  const CSTAGES = ['Received', 'Agency', 'Agent visit', 'SiteProve review', 'Engineer decides', 'Closed'];
  const cIx = c => /closed|resolved|stop work issued|done/i.test(c.status) ? 5 : /engineer/i.test(c.status) ? 4 : /report submitted|review/i.test(c.status) ? 3 : /agent/i.test(c.status) ? 2 : /agency/i.test(c.status) ? 1 : 0;
  const cWho = (c, i) => [() => 'SiteProve', () => 'Agency', () => 'Field agent', () => 'SiteProve', () => 'Engineer', () => ''][i]();
  function safetyCases(u) {
    const all = STATE.cases || [];
    if (isAdmin(u) || u.desk) return all;
    if (u.role === 'agency') return all.filter(c => c.agency === u.aid);
    return all.filter(c => c.by === u.name);
  }
  function caseCard(c, u) {
    const i = cIx(c), since = ((c.steps || []).slice(-1)[0] || {}).t || c.date, w = days(since.slice(0, 10)), sla = [1, 1, 2, 1, 2, null][i], late = sla != null && w > sla;
    return `<li class="dsp"><div class="dsp-head"><b class="code">${c.id}</b><b>${esc(c.kind)}</b><span class="muted small"><a class="code" href="#p-${c.project}">${c.project}</a> · ${esc(c.priority || '')}</span>
      ${!isAdmin(u) && c.by === u.name && (i === 5 || late) && !c.escalated ? `<span class="dsp-act"><button class="btn sm" data-act="caseesc" data-id="${c.id}">${i === 5 ? 'Not satisfied? Escalate' : 'Taking too long? Escalate'}</button></span>` : c.escalated ? `<span class="dsp-act">${chip('pending', 'Escalated to ' + c.escalated)}</span>` : ''}</div>
      <div class="bic ${late ? 'late' : ''}"><ol class="bic-steps">${CSTAGES.map((n, j) => `<li class="${j < i || i === 5 ? 'done' : j === i ? 'now' : ''}"><i></i><span>${n}</span></li>`).join('')}</ol>
      ${i === 5 ? `<p class="bic-line"><b>Closed.</b> ${esc(c.status)}</p>` : `<p class="bic-line"><span class="bic-who">With <b>${cWho(c, i)}</b></span><span class="bic-wait ${late ? 'late' : ''}">${w} day${w === 1 ? '' : 's'}${sla != null ? (late ? ' · overdue by ' + (w - sla) : ' of ' + sla) : ''}</span><span class="bic-next">Next: ${CSTAGES[i + 1].toLowerCase()}</span></p>`}</div></li>`;
  }
  ACT.caseesc = el => {
    U.modal(`<h2>Escalate this report</h2><p class="small muted">Choose who should act. SiteProve sends them the photos and the full record.</p><label class="field" for="ce-t">Escalate to<select id="ce-t"><option>Assembly enforcement (stop-work order)</option><option>Ghana National Fire Service</option><option>Police: danger to life</option></select></label><label class="field" for="ce-w">Why<textarea id="ce-w" rows="2"></textarea></label><div class="row spread" style="margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="caseescgo" data-id="${el.dataset.id}">Escalate</button></div>`);
  };
  ACT.caseescgo = el => {
    const c = STATE.cases.find(x => x.id === el.dataset.id), to = document.getElementById('ce-t').value;
    c.escalated = to.split(' (')[0].split(':')[0]; (c.steps = c.steps || []).push({ t: now(), who: me().name, what: 'Escalated to ' + to + ': ' + document.getElementById('ce-w').value });
    notify(['desk', 'admin'], 'Report escalated: ' + c.id, me().name + ' escalated to ' + to + '.', 'disputes');
    U.closeModal(); U.toast('Escalated to ' + to + '. You get an update within 72 hours.'); rerender();
  };

  // ---------- Show problems where people already look ----------
  const wb0 = V.walletBuyer; if (wb0) V.walletBuyer = name => wb0(name) + V.disputesPanel(me(), 'Problems you raised');
  const wv0 = V.walletVendor; if (wv0) V.walletVendor = sid => wv0(sid) + V.disputesPanel(me(), 'Problems raised by buyers');
  window.BC_DISPUTES = { tracker, mine, safetyCases };
})();
