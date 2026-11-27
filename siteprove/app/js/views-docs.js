/* SiteProve prototype: business documents, quotations, the wallet and waybills.
   Flow: the buyer lists what they need and sends it to one or more vendors (request for quotation)
   > each vendor confirms stock and prices line by line > the system makes the QUOTATION
   > the buyer accepts one > the system makes the TAX INVOICE > the buyer pays (held in the SiteProve wallet,
   direct, on delivery or on pickup) > the PAYMENT RECEIPT > the vendor dispatches with a WAYBILL
   > the driver delivers with a checked photo > the buyer confirms > held money is released to the vendor.
   All four documents are A4-style papers with full tables, tax lines, stamps and a QR code to check them. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, U = window.BC_UI, E = window.BC_EVIDENCE;
  const { esc, fmtDate, chip, project, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};
  const H = () => V.supplyHelpers;
  const sup = id => H().sup(id), prod = id => H().prod(id), maker = id => H().maker(id);
  const cedis = n => 'GH¢' + Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ');
  const nowTime = () => new Date().toTimeString().slice(0, 5);
  const me = () => STATE.user || {};
  function audit(what) { if (STATE.audit) STATE.audit.unshift({ t: stamp(), who: me().name || 'Visitor', what }); }
  const addDays = (d, n) => new Date(new Date(d + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
  STATE.rfqs = STATE.rfqs || [];
  STATE.wallets = STATE.wallets || {};

  // ---------- Amount in words (Ghana cedis and pesewas) ----------
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function w999(n) { const h = Math.floor(n / 100), r = n % 100; const t = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : ''); return (h ? ONES[h] + ' hundred' + (r ? ' and ' : '') : '') + t; }
  function words(n) {
    let c = Math.floor(n), p = Math.round((n - c) * 100); if (p === 100) { c++; p = 0; }
    const parts = []; [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']].forEach(([v, l]) => { if (c >= v) { parts.push(w999(Math.floor(c / v)) + ' ' + l); c %= v; } });
    if (c || !parts.length) parts.push(w999(c) || 'zero');
    const s = parts.join(', ') + ' Ghana cedis' + (p ? ' and ' + w999(p) + ' pesewas' : ' only');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // ---------- Vendor letterhead details (samples) ----------
  const vIndex = sid => Math.max(0, SD.SUPPLIERS.findIndex(s => s.id === sid));
  const vendorNo = sid => 'V-' + String(1001 + vIndex(sid) * 37);
  const vendorTin = sid => 'C00' + String(40712 + vIndex(sid) * 911).padStart(8, '0').slice(0, 8);
  const vendorPhone = sid => '+233 30 2' + String(431 + vIndex(sid) * 17).slice(0, 3) + ' ' + String(2205 + vIndex(sid) * 113).slice(-4);
  const gps = sid => 'GA-' + String(214 + vIndex(sid) * 23) + '-' + String(5530 + vIndex(sid) * 71).slice(-4);
  const ini = name => name.replace(/\(.*\)/, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  // ---------- Lines for the documents ----------
  function lineInfo(pid, lotId, sid) {
    const p = prod(pid), s = sup(sid), lot = lotId && s ? s.lots.find(l => l.id === lotId) : null;
    const m = lot ? maker(lot.maker) : (p.custom && p.maker && maker(p.maker)) || (!p.custom ? SD.MAKERS.find(k => k.products.includes(pid)) : null);
    const sub = [m ? m.name.replace(' (sample brand)', '').replace(' (sample)', '') : (p.custom ? 'Vendor\'s own item' : ''), lot ? 'batch ' + lot.batch : '', m ? m.cert.no.replace(' (sample)', '') : ''].filter(Boolean).join(' · ');
    return { name: p.name, unit: p.unit, sub };
  }
  const saleLines = sale => sale.items.map(i => Object.assign(lineInfo(i.pid, i.lot, sale.sid), { qty: i.qty, price: i.price, back: i.backorder }));

  // ---------- The paper ----------
  const TITLES = { request: 'Material request', quote: 'Quotation', invoice: 'Tax invoice', invoiceNV: 'Invoice', deposit: 'Wallet deposit', receipt: 'Payment receipt', waybill: 'Waybill' };
  function letterhead(s) {
    const vat = H().vatOn(s);
    return `<div class="ph-from"><div class="ph-logo" aria-hidden="true">${esc(ini(s.name))}</div><div><b class="ph-name">${esc(s.name.replace(' (sample)', ''))}</b><div>${esc(s.kind)} · ${esc(s.area)}, Greater Accra</div><div>${esc(gps(s.id))} · Tel ${esc(vendorPhone(s.id))}</div><div>TIN ${esc(vendorTin(s.id))} · ${vat ? 'VAT registered · E-VAT' : 'Not VAT registered'}</div><div class="ph-approved">SiteProve approved vendor ${vendorNo(s.id)}</div></div></div>`;
  }
  function parties(buyer, projId, extra) {
    const p = projId ? project(projId) : null;
    return `<section class="pp-parties"><div><h4>Bill to</h4><b>${esc(buyer.name)}</b><div>${esc(buyer.role)}</div></div>
      <div><h4>Deliver to</h4>${p ? `<b>${esc(p.name)}</b><div>${esc(p.area)}</div><div class="mono">${p.id} · GPS ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}</div>` : '<b>Collect at the shop</b><div>No project code</div>'}</div>
      <div><h4>Reference</h4>${extra}</div></section>`;
  }
  function itemsTable(lines, opts) {
    opts = opts || {};
    return `<table class="pt"><thead><tr><th class="c">No.</th><th>Description</th><th class="n">Qty</th><th>Unit</th>${opts.noPrice ? '<th class="c">Checked on arrival</th>' : '<th class="n">Unit price</th><th class="n">Amount</th>'}</tr></thead><tbody>
      ${lines.map((l, i) => `<tr class="${l.na ? 'na' : ''}"><td class="c">${i + 1}</td><td><b>${esc(l.name)}</b>${l.sub ? `<div class="pt-sub">${esc(l.sub)}</div>` : ''}${l.note ? `<div class="pt-sub">${esc(l.note)}</div>` : ''}${l.back ? '<div class="pt-sub bad">To follow: not enough certified stock</div>' : ''}${l.na ? '<div class="pt-sub bad">Not available from this vendor</div>' : ''}</td><td class="n">${l.na ? '-' : Number(l.qty).toLocaleString('en-GB')}</td><td>${esc(l.unit)}</td>${opts.noPrice ? `<td class="c">${l.got == null ? '<span class="box"></span>' : l.got >= l.qty ? '<b class="okc">' + Number(l.got).toLocaleString('en-GB') + ' received</b>' : '<b class="badc">' + Number(l.got).toLocaleString('en-GB') + ' received, ' + Number(l.qty - l.got).toLocaleString('en-GB') + ' short</b>'}</td>` : `<td class="n">${l.na ? '-' : cedis(l.price)}</td><td class="n">${l.na ? '-' : cedis(l.qty * l.price)}</td>`}</tr>`).join('')}
      ${Array.from({ length: Math.max(0, 4 - lines.length) }, () => `<tr class="blank"><td></td><td></td><td></td><td></td>${opts.noPrice ? '<td></td>' : '<td></td><td></td>'}</tr>`).join('')}
    </tbody></table>`;
  }
  function totalsBlock(t, note) {
    return `<section class="pp-sum"><div class="pp-words"><h4>Amount in words</h4><p>${esc(words(t.total))}</p>${note ? `<p class="pp-note">${note}</p>` : ''}</div>
      <table class="ptot"><tbody><tr><td>Subtotal</td><td class="n">${cedis(t.sub)}</td></tr>${t.del ? `<tr><td>Delivery</td><td class="n">${cedis(t.del)}</td></tr>` : ''}
      ${t.vatReg ? `<tr><td>VAT 15%</td><td class="n">${cedis(t.vat)}</td></tr><tr><td>NHIL 2.5%</td><td class="n">${cedis(t.nhil)}</td></tr><tr><td>GETFund levy 2.5%</td><td class="n">${cedis(t.getf)}</td></tr>` : '<tr><td colspan="2" class="muted">Vendor not VAT registered: no VAT charged</td></tr>'}
      <tr class="grand"><td>Total</td><td class="n">${cedis(t.total)}</td></tr></tbody></table></section>`;
  }
  function foot(no, lines, sigs) {
    return `<footer class="pf"><div class="qr" data-qr="${esc(no)}" data-qrurl="https://johnessien.github.io/pitch-room/siteprove/app/#inv-${esc(no)}"></div>
      <div class="pf-text">${lines.map(l => `<div>${l}</div>`).join('')}</div>
      <div class="pf-sig">${sigs.map(([k, v]) => `<div><span class="sigline">${v ? esc(v) : ''}</span><small>${esc(k)}</small></div>`).join('')}</div></footer>`;
  }
  function paperWrap(kind, s, title, metaRows, body, stampTxt, stampKind) {
    return `<article class="paper paper-${kind}" id="paper">
      <header class="ph">${letterhead(s)}<div class="ph-title"><h1>${esc(title)}</h1><dl>${metaRows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>${stampTxt ? `<div class="pstamp ${stampKind || ''}">${esc(stampTxt)}</div>` : ''}</div></header>
      ${body}</article>`;
  }

  function requestPaper(r, o) {
    const p = r.project ? project(r.project) : null;
    const lines = r.lines.map(l => { const info = l.pid ? lineInfo(l.pid, null, o ? o.sid : r.vendors[0]) : { name: l.name, unit: l.unit || 'piece', sub: 'Described by the buyer' }; return { name: info.name, unit: info.unit, sub: '', qty: l.qty, note: l.note || '' }; });
    return `<article class="paper paper-request" id="paper">
      <header class="ph"><div class="ph-from"><div class="ph-logo" aria-hidden="true">${esc(ini(r.buyer.name))}</div><div><b class="ph-name">${esc(r.buyer.name)}</b><div>${esc(r.buyer.role)}</div>${p ? `<div>For ${esc(p.name)}, ${esc(p.area)}</div>` : ''}<div class="ph-approved">Sent through SiteProve</div></div></div>
        <div class="ph-title"><h1>${TITLES.request}</h1><dl><dt>Request no.</dt><dd><span class="mono">${r.id}</span></dd><dt>Date</dt><dd>${fmtDate(r.date)}</dd><dt>Needed by</dt><dd>${fmtDate(r.needBy || addDays(r.date, 3))}</dd><dt>Sent to</dt><dd>${r.vendors.length} vendor${r.vendors.length === 1 ? '' : 's'}</dd></dl><div class="pstamp info">${r.accepted ? 'Ordered' : 'Open'}</div></div></header>
      <section class="pp-parties"><div><h4>To</h4>${o ? `<b>${esc(sup(o.sid).name.replace(' (sample)', ''))}</b><div>${esc(sup(o.sid).area)}</div>` : r.vendors.map(v => `<div><b>${esc(sup(v).name.replace(' (sample)', ''))}</b></div>`).join('')}</div>
        <div><h4>Deliver to</h4>${p ? `<b>${esc(p.name)}</b><div>${esc(p.area)}</div><div class="mono">${p.id} · GPS ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}</div>` : '<b>Buyer collects</b>'}</div>
        <div><h4>Terms asked for</h4><div>${esc(r.how)}</div><div>Payment: ${esc((H().MODES || {})[r.pay] || 'to agree')}</div></div></section>
      <table class="pt"><thead><tr><th class="c">No.</th><th>Item needed</th><th class="n">Qty</th><th>Unit</th><th>Vendor to fill: have it, price</th></tr></thead><tbody>
        ${lines.map((l, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(l.name)}</b>${l.note ? `<div class="pt-sub">${esc(l.note)}</div>` : ''}</td><td class="n">${Number(l.qty).toLocaleString('en-GB')}</td><td>${esc(l.unit)}</td><td class="fillin"></td></tr>`).join('')}
        ${Array.from({ length: Math.max(0, 4 - lines.length) }, () => '<tr class="blank"><td></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table>
      <section class="pp-rules"><h4>For the vendor</h4><ol><li>Confirm in SiteProve which lines you have, how many and your price. SiteProve makes the quotation from your answer.</li><li>Certified items (cement, rods, cables, roofing, blocks, stones, sand, pipes) must come from stock traced to a certified maker.</li><li>The project code goes on the invoice and the waybill so the goods count on the building record.</li></ol></section>
      ${foot(r.id, ['Material request sent through SiteProve to approved vendors only.'], [['Requested by', r.buyer.name], ['Received by vendor', '']])}</article>`;
  }
  V.openRequest = function (rid, oid) {
    const r = STATE.rfqs.find(x => x.id === rid); if (!r) return;
    const o = oid ? STATE.orders.find(x => x.id === oid) : null;
    const u = me(), vendorSide = o && u.role === 'supplier' && u.sid === o.sid;
    U.drawer(`<div class="docbar"><div class="tabs"><button aria-pressed="true">Material request</button>${o && o.quote ? `<button data-act="qview" data-id="${o.id}">Quotation</button>` : ''}${o && o.invoice ? `<button data-act="invoice" data-id="${o.invoice}">Invoice</button>` : ''}</div><div class="row"><button class="btn sm" data-act="docpdf" data-name="${r.id}">Download PDF</button></div></div>
      <div class="paperwrap">${requestPaper(r, o)}</div>
      ${vendorSide && (o.status === 'Quote requested' || o.status === 'New') ? `<div class="paybox"><div><b>Answer this request</b><div class="small muted">Tick what you have and your price. SiteProve makes the quotation.</div></div><button class="btn sm primary" data-act="qprep" data-id="${o.id}">Prepare quotation</button></div>` : ''}`);
    const d = document.querySelector('.drawer'); if (d) d.classList.add('wide'); U.renderQRs(document.getElementById('overlay'));
  };
  ACT.rview = (el, ev) => { if (ev) ev.preventDefault(); V.openRequest(el.dataset.rfq, el.dataset.id); };
  function quotePaper(o) {
    const s = sup(o.sid), q = o.quote;
    const lines = q.lines.map(l => ({ name: l.name, sub: l.sub, unit: l.unit, qty: l.qtyOffer, price: l.price, na: !l.ok, note: l.note }));
    const t = H().totalsOf({ sid: o.sid, items: q.lines.filter(l => l.ok).map(l => ({ qty: l.qtyOffer, price: l.price })), deliveryFee: q.deliveryFee });
    return paperWrap('quote', s, TITLES.quote, [['Quotation no.', `<span class="mono">${q.no}</span>`], ['Date', fmtDate(q.date)], ['Valid until', fmtDate(q.valid)], ['Your request', `<span class="mono">${o.rfq || o.id}</span>`]],
      parties(o.buyer, o.project, `<div>Request <span class="mono">${esc(o.rfq || o.id)}</span></div><div>${esc(o.how)}</div><div>Payment: ${esc((H().MODES || {})[o.pay] || 'to choose')}</div>`)
      + itemsTable(lines) + totalsBlock(t, `Prices confirmed by the vendor on ${fmtDate(q.date)} against stock in the yard. ${q.lines.some(l => !l.ok) ? 'Lines marked not available are not included in the total.' : 'Every line is available.'}`)
      + foot(q.no, ['Accept this quotation in SiteProve to turn it into a tax invoice. Prices hold until the date above.', 'Every certified item is traced to its maker, batch and certificate.'], [['Prepared by', q.by || ''], ['Accepted by', o.status === 'Accepted' ? o.buyer.name : '']]),
      o.status === 'Accepted' ? 'Accepted' : 'Quotation', o.status === 'Accepted' ? 'ok' : 'info');
  }
  function invoicePaper(sale, pub) {
    const s = sup(sale.sid), t = H().totalsOf(sale), paid = sale.paid;
    const held = paid && paid.mode === 'held' && !paid.released;
    const due = held ? 'Held in SiteProve wallet' : paid ? 'Settled' : sale.payOn === 'delivery' ? 'On delivery' : sale.payOn === 'pickup' ? 'On pickup' : fmtDate(addDays(sale.date, 3));
    const payNote = paid ? (held ? 'Paid into the SiteProve wallet on ' + fmtDate(paid.date) + '. Held until the buyer confirms delivery, then released to the vendor.' : 'Paid ' + fmtDate(paid.date) + ' (' + esc(paid.method) + ', ref ' + esc(paid.ref) + ').') : 'Pay through SiteProve (held until delivery), directly to the vendor, on delivery or on pickup.';
    return paperWrap('invoice', s, t.vatReg ? TITLES.invoice : TITLES.invoiceNV, [['Invoice no.', `<span class="mono">${sale.id}</span>`], ['Date', fmtDate(sale.date)], ['Payment due', due], ...(sale.quote ? [['Quotation', `<span class="mono">${sale.quote.no}</span>`]] : []), ...(sale.waybill ? [['Waybill', `<span class="mono">${sale.waybill.no}</span>`]] : [])],
      parties(pub ? { name: 'Private', role: 'Buyer: ' + sale.buyer.role } : sale.buyer, sale.project, `${sale.order ? `<div>Order <span class="mono">${esc(sale.order)}</span></div>` : ''}<div>E-VAT <span class="mono">${esc(sale.evat || 'Not applicable')}</span></div>`)
      + (pub ? itemsTable(saleLines(sale).map(l => Object.assign({}, l, { got: null })), { noPrice: true }).replace('Checked on arrival', 'Delivered') + `<p class="pp-note">This is the public check. Prices, totals and the buyer's name are private to the buyer, the vendor and SiteProve.</p>` : itemsTable(saleLines(sale)) + totalsBlock(t, payNote))
      + (sale.flag ? `<p class="pp-flag">${esc(sale.flag)}</p>` : '')
      + foot(sale.id, [t.vatReg ? 'Tax invoice under the Value Added Tax Act, 2025 (Act 1151). E-VAT certification simulated in this prototype.' : 'Vendor not VAT registered.', 'Scan the code to check this invoice is genuine. Goods counted on the building record ' + (sale.project || '(none)') + '.'], [['Issued by', s.staff && s.staff[0] ? s.staff.find(x => /sales|owner|manager/i.test(x.role))?.name || s.staff[0].name : ''], ['Received by', sale.waybill && sale.waybill.received ? sale.waybill.received.name : '']]),
      paid ? (held ? 'Payment held' : 'Paid') : 'Unpaid', paid ? (held ? 'info' : 'ok') : 'warn');
  }
  function depositPaper(sale) {
    const s = sup(sale.sid), t = H().totalsOf(sale), p = sale.paid, no = 'WD-' + sale.id.replace('INV-', '');
    const frozen = !!p.dispute, refunded = !!p.refunded;
    return `<article class="paper paper-deposit" id="paper">
      <header class="ph"><div class="ph-from"><div class="ph-logo bc" aria-hidden="true">SP</div><div><b class="ph-name">SiteProve wallet</b><div>Money held for building materials until delivery is confirmed</div><div>Held for the buyer and the vendor; not SiteProve income</div></div></div>
        <div class="ph-title"><h1>${TITLES.deposit}</h1><dl><dt>Deposit no.</dt><dd><span class="mono">${no}</span></dd><dt>Date</dt><dd>${fmtDate(p.date)}</dd><dt>For invoice</dt><dd><span class="mono">${sale.id}</span></dd><dt>Reference</dt><dd><span class="mono">${esc(p.ref)}</span></dd></dl><div class="pstamp ${refunded ? 'warn' : frozen ? 'warn' : 'info'}">${refunded ? 'Refunded' : frozen ? 'Frozen' : 'Held'}</div></div></header>
      ${parties(sale.buyer, sale.project, `<div>Paid by ${esc(p.method)}${p.phone ? ' · ' + esc(p.phone) : ''}</div><div>To be paid to <b>${esc(s.name.replace(' (sample)', ''))}</b></div>`)}
      <section class="pp-held"><div><h4>Amount held</h4><b class="held-amt">${cedis(t.total)}</b><p>${esc(words(t.total))}</p></div>
        <div><h4>Status</h4><p><b>${refunded ? 'Returned to the buyer\'s wallet on ' + fmtDate(p.refunded) : frozen ? 'Frozen: a problem was raised and SiteProve is checking' : p.confirmed ? 'Buyer confirmed receipt on ' + fmtDate(p.confirmed.date) + ': waiting for SiteProve to approve the release' : 'Not yet paid to the vendor'}</b></p><p>${refunded ? esc(p.refundWhy || '') : 'The vendor can see the money is secured and should dispatch now. It is paid to the vendor when the receiver signs the waybill for what arrived.'}</p></div></section>
      <section class="pp-escrow"><h4>Where the money is</h4>${tracker(sale)}</section>
      <section class="pp-rules"><h4>How the money is released</h4><ol><li>The vendor dispatches the goods with a waybill.</li><li>At the site, the receiver checks each line and signs for what arrived. The driver's photo is checked against the site location.</li><li>SiteProve checks the evidence and approves the release. The vendor is paid for what arrived; anything short goes back to the buyer's wallet.</li><li>A refund needs a written reason, checked against the evidence (for example: not dispatched within 3 days).</li><li>A problem raised freezes the money until SiteProve decides with both sides.</li></ol></section>
      ${foot(sale.id, ['This is a deposit slip, not a payment receipt. The payment receipt is issued when the money is released to the vendor.', 'Simulated in this prototype: no money moved.'], [['For SiteProve', 'SiteProve operations'], ['Paid by', sale.buyer.name]])}</article>`;
  }
  function receiptPaper(sale) {
    if (sale.paid.mode === 'held' && !sale.paid.released) return depositPaper(sale);
    const s = sup(sale.sid), t = H().totalsOf(sale), p = sale.paid, held = false;
    const no = 'RCT-' + sale.id.replace('INV-', '');
    const how = { held: 'Through SiteProve: held in the wallet, released to the vendor ' + fmtDate(p.released), direct: 'Directly to the vendor', delivery: 'On delivery, in person', pickup: 'On pickup at the shop' }[p.mode] || 'Paid';
    return paperWrap('receipt', s, TITLES.receipt, [['Receipt no.', `<span class="mono">${no}</span>`], ['Date', fmtDate(p.date)], ['For invoice', `<span class="mono">${sale.id}</span>`], ['Reference', `<span class="mono">${esc(p.ref)}</span>`]],
      parties(sale.buyer, sale.project, `<div>${esc(p.method)}${p.phone ? ' · ' + esc(p.phone) : ''}</div><div>${esc(how)}</div>`)
      + `<table class="pt"><thead><tr><th>Description</th><th class="n">Amount</th></tr></thead><tbody><tr><td><b>Payment for invoice ${esc(sale.id)}</b><div class="pt-sub">${saleLines(sale).map(l => esc(l.name) + ' x ' + l.qty).join(', ')}</div></td><td class="n">${cedis(t.total)}</td></tr><tr class="blank"><td></td><td></td></tr></tbody></table>`
      + `<section class="pp-sum"><div class="pp-words"><h4>Amount received in words</h4><p>${esc(words(t.total))}</p></div><table class="ptot"><tbody><tr><td>Invoice total</td><td class="n">${cedis(t.total)}</td></tr>${p.partRefund ? `<tr><td>Short delivery returned to the buyer</td><td class="n">-${cedis(p.partRefund)}</td></tr><tr><td>Paid to the vendor</td><td class="n">${cedis(t.total - p.partRefund)}</td></tr>` : `<tr><td>Paid</td><td class="n">${cedis(t.total)}</td></tr>`}<tr class="grand"><td>Balance</td><td class="n">${cedis(0)}</td></tr></tbody></table></section>`
      + (p.mode === 'held' ? `<section class="pp-escrow"><h4>SiteProve wallet</h4>${tracker(sale)}<p>${held ? 'The money is in the SiteProve wallet. It goes to the vendor when you confirm delivery' + (sale.delivered ? ', or automatically on ' + fmtDate(addDays(sale.delivered, 3)) + ' if you raise no problem.' : '.') : 'Released to the vendor on ' + fmtDate(p.released) + '.'}</p></section>` : '')
      + foot(sale.id, ['Payment recorded through SiteProve. Simulated in this prototype: no money moved.'], [['Received for the vendor', s.name.replace(' (sample)', '')], ['Paid by', sale.buyer.name]]),
      held ? 'Held in wallet' : 'Paid', held ? 'info' : 'ok');
  }
  function waybillPaper(sale) {
    const s = sup(sale.sid), w = sale.waybill, bulk = sale.items.some(i => prod(i.pid).bulk);
    const lines = saleLines(sale).map((l, i) => Object.assign({}, l, { got: w.got ? w.got[i] : null }));
    return paperWrap('waybill', s, TITLES.waybill, [['Waybill no.', `<span class="mono">${w.no}</span>`], ['Date', fmtDate(w.date)], ['Left the yard', esc(w.left || '')], ['Invoice', `<span class="mono">${sale.id}</span>`]],
      `<section class="pp-parties"><div><h4>From</h4><b>${esc(s.name.replace(' (sample)', ''))}</b><div>${esc(s.area)} yard · ${esc(gps(s.id))}</div></div>
        <div><h4>To</h4>${sale.project ? `<b>${esc(project(sale.project).name)}</b><div>${esc(project(sale.project).area)}</div><div class="mono">${sale.project} · GPS ${project(sale.project).lat.toFixed(4)}, ${project(sale.project).lng.toFixed(4)}</div>` : '<b>Buyer collects</b>'}</div>
        <div><h4>Vehicle</h4><b class="mono">${esc(w.truck)}</b><div>Driver ${esc(w.driver)}</div><div>${esc(w.phone || '')}</div>${bulk ? `<div>Minerals Commission waybill <span class="mono">${esc(w.mc || 'missing')}</span></div>` : ''}</div></section>`
      + itemsTable(lines, { noPrice: true })
      + `<section class="pp-escrow"><h4>On arrival</h4>${w.received ? `<p><b>Received by ${esc(w.received.name)}</b> on ${fmtDate(w.received.date)} at ${esc(w.received.time)}. Delivery photo: ${w.received.check === 'pass' ? 'live checks passed, taken at the site' : w.received.check ? 'needs review' : 'not taken'}.${w.received.note ? ' Note: ' + esc(w.received.note) : ''}</p>` : '<p>The receiver checks each line, signs, and the driver takes a photo at the site. Its GPS is checked against the project location.</p>'}</section>`
      + foot(w.no, ['Goods travel under this waybill. Check quantities before signing.', 'Prices are on invoice ' + sale.id + '.'], [['Loaded by', w.loadedBy || ''], ['Driver', w.driver], ['Received by', w.received ? w.received.name : '']]),
      w.received ? 'Delivered' : 'In transit', w.received ? 'ok' : 'info');
  }

  // ---------- Wallet tracker ----------
  function stageOf(sale) {
    const p = sale.paid; if (!p || p.mode !== 'held') return null;
    if (p.refunded) return { k: 'refunded', text: 'Refunded to the buyer' };
    if (p.released) return { k: 'released', text: 'Released to the vendor' };
    if (p.dispute) return { k: 'dispute', text: 'Problem raised: SiteProve is checking' };
    if (p.confirmed) return { k: 'approve', text: 'Buyer confirmed receipt: waiting for SiteProve to approve the release' };
    if (sale.delivered) return { k: 'confirm', text: 'Delivered: waiting for the buyer to confirm' };
    if (sale.waybill) return { k: 'transit', text: 'On the way to the site' };
    return { k: 'dispatch', text: 'Waiting for the vendor to dispatch' };
  }
  function tracker(sale) {
    const st = stageOf(sale); if (!st) return '';
    const steps = [['paid', 'Paid into wallet'], ['dispatch', 'Dispatched'], ['transit', 'Delivered'], ['confirm', 'Buyer confirmed'], ['released', 'Released to vendor']];
    const at = { dispatch: 1, transit: 2, confirm: 3, approve: 4, released: 5, dispute: 3, refunded: 5 }[st.k];
    return `<ol class="track ${st.k}">${steps.map((x, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><i></i><span>${x[1]}</span></li>`).join('')}</ol><p class="small"><b>${esc(st.text)}</b>${st.k === 'confirm' ? ' · the buyer signs the waybill for what arrived' : ''}</p>`;
  }
  V.walletTracker = tracker;
  V.walletStage = stageOf;
  const heldSales = () => (STATE.sales || []).filter(x => x.paid && x.paid.mode === 'held');

  V.walletBuyer = function (name) {
    const mine = heldSales().filter(x => x.buyer.name === name), open = mine.filter(x => !x.paid.released && !x.paid.refunded);
    const bal = STATE.wallets[name] || 0, sum = open.reduce((a, x) => a + H().saleTotal(x), 0);
    if (!mine.length && !bal) return `<section class="panel wallet"><div class="wallet-head"><div><div class="small muted">My SiteProve wallet</div><b class="wallet-amt">${cedis(0)}</b><div class="small muted">Nothing held. When you pay through SiteProve, the money waits here until your goods arrive.</div></div></div></section>`;
    return `<section class="panel wallet"><div class="wallet-head"><div><div class="small muted">My SiteProve wallet</div><b class="wallet-amt">${cedis(sum)}</b><div class="small muted">Held for ${open.length} order${open.length === 1 ? '' : 's'} until you confirm delivery</div></div>
      <div><div class="small muted">Available to withdraw</div><b class="wallet-amt sm">${cedis(bal)}</b>${bal ? '<button class="btn sm" data-act="wdraw">Withdraw to Mobile Money</button>' : '<div class="small muted">Refunds land here</div>'}</div></div>
      ${open.length ? `<ul class="witems">${open.map(x => `<li><div class="row spread"><span><a href="#" data-act="invoice" data-id="${x.id}"><b class="mono">${x.id}</b></a> · ${esc(sup(x.sid).name)}<div class="small muted">${x.project || 'No project'} · ${cedis(H().saleTotal(x))}</div></span>
        <span class="row"><button class="btn sm" data-act="doctab" data-id="${x.id}" data-k="receipt">Deposit slip</button>${!x.paid.dispute ? `<button class="btn sm good" data-act="payrelease" data-id="${x.id}">Sign for what arrived</button><button class="btn sm" data-act="wprob" data-id="${x.id}">Raise a problem</button>` : ''}</span></div>${tracker(x)}</li>`).join('')}</ul>` : '<p class="small muted">Nothing held right now.</p>'}
      ${mine.length > open.length ? `<details class="whist"><summary class="small">Released and refunded (${mine.length - open.length})</summary><table><tbody>${mine.filter(x => x.paid.released || x.paid.refunded).map(x => `<tr><td class="mono small"><a href="#" data-act="doctab" data-id="${x.id}" data-k="receipt">${x.id}</a></td><td class="small">${esc(sup(x.sid).name)}</td><td class="n num small">${cedis(H().saleTotal(x) - (x.paid.partRefund || 0))}</td><td class="small">${x.paid.refunded ? 'Refunded ' + fmtDate(x.paid.refunded) : 'Released ' + fmtDate(x.paid.released)}${x.paid.partRefund ? ' · ' + cedis(x.paid.partRefund) + ' back to you' : ''}</td></tr>`).join('')}</tbody></table></details>` : ''}</section>`;
  };
  V.walletVendor = function (sid) {
    const list = heldSales().filter(x => x.sid === sid), open = list.filter(x => !x.paid.released && !x.paid.refunded);
    const sum = open.reduce((a, x) => a + H().saleTotal(x), 0), done = list.filter(x => x.paid.released).reduce((a, x) => a + H().saleTotal(x), 0);
    return `<section class="panel wallet"><div class="wallet-head"><div><div class="small muted">Held for you in the SiteProve wallet</div><b class="wallet-amt">${cedis(sum)}</b><div class="small muted">${open.length} order${open.length === 1 ? '' : 's'}: paid by buyers, released when they confirm delivery</div></div><div><div class="small muted">Released to you</div><b class="wallet-amt sm">${cedis(done)}</b><div class="small muted">Paid out daily at 06:00 to your merchant account</div></div></div>
      ${open.length ? `<ul class="witems">${open.map(x => `<li><div class="row spread"><span><a href="#" data-act="invoice" data-id="${x.id}"><b class="mono">${x.id}</b></a> · ${esc(x.buyer.name)}<div class="small muted">${x.project || 'No project'} · ${cedis(H().saleTotal(x))}</div></span>${!x.waybill ? `<button class="btn sm primary" data-act="dispatch" data-id="${x.id}">Dispatch with waybill</button>` : ''}</div>${tracker(x)}</li>`).join('')}</ul>` : ''}</section>`;
  };
  V.walletAdmin = function () {
    const held = heldSales(), open = held.filter(x => !x.paid.released && !x.paid.refunded), disp = open.filter(x => x.paid.dispute);
    const by = k => open.filter(x => stageOf(x).k === k);
    const sum = l => l.reduce((a, x) => a + H().saleTotal(x), 0);
    return `<section class="panel wallet" style="margin-bottom:16px"><div class="panel-head"><h3>SiteProve wallet (money held until delivery)</h3><span class="small muted">Money held is not income: it belongs to the buyer until delivery is confirmed, then to the vendor.</span></div>
      <div class="wstages">${[['dispatch', 'Waiting for the vendor to dispatch'], ['transit', 'On the way'], ['confirm', 'Delivered, waiting for the buyer'], ['dispute', 'Problem raised']].map(([k, n]) => `<div class="${k}"><b>${cedis(sum(by(k)))}</b><span>${n} · ${by(k).length}</span></div>`).join('')}</div>
      <div class="tablewrap"><table><thead><tr><th>Invoice</th><th>Buyer to vendor</th><th>Project</th><th class="n">Held</th><th>Waiting for</th><th></th></tr></thead><tbody>
      ${open.map(x => `<tr><td class="nw"><a href="#" data-act="invoice" data-id="${x.id}" class="mono">${x.id}</a><div class="small muted">${fmtDate(x.paid.date)}</div></td><td class="small">${esc(x.buyer.name)} → ${esc(sup(x.sid).name)}</td><td class="mono small nw">${x.project || '-'}</td><td class="n num"><b>${cedis(H().saleTotal(x))}</b></td><td class="small">${esc(stageOf(x).text)}${x.paid.dispute ? '<div style="color:var(--bad)">"' + esc(x.paid.dispute) + '"</div>' : ''}</td><td class="nw"><div class="row" style="flex-wrap:nowrap"><button class="btn sm good" data-act="wrel" data-id="${x.id}">Release</button><button class="btn sm danger" data-act="wref" data-id="${x.id}">Refund buyer</button></div></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Nothing held in the demo right now. Pay an invoice through SiteProve to see it here.</td></tr>'}
      </tbody></table></div><p class="small muted">Rules (to agree): released when the buyer confirms, or automatically 3 days after a checked delivery photo if no problem is raised. A problem freezes the money until SiteProve decides. ${disp.length ? disp.length + ' problem(s) waiting for you.' : ''}</p></section>`;
  };
  ACT.wrel = el => { const x = STATE.sales.find(s => s.id === el.dataset.id); x.paid.released = TODAY; x.paid.dispute = ''; audit('Wallet: released ' + x.id + ' to ' + sup(x.sid).name); U.toast('Released to ' + sup(x.sid).name + '.'); window.BC_APP.render(); };
  ACT.wref = el => { const x = STATE.sales.find(s => s.id === el.dataset.id); U.modal(`<h3>Refund ${cedis(H().saleTotal(x))} to ${esc(x.buyer.name)}?</h3><p class="small">The money goes back to the buyer's SiteProve wallet; they can withdraw it to Mobile Money. The invoice is cancelled. Simulated here.</p><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="wrefgo" data-id="${x.id}">Refund</button></div>`); };
  ACT.wrefgo = el => { const x = STATE.sales.find(s => s.id === el.dataset.id); x.paid.refunded = TODAY; STATE.wallets[x.buyer.name] = (STATE.wallets[x.buyer.name] || 0) + H().saleTotal(x); audit('Wallet: refunded ' + x.id + ' to ' + x.buyer.name); U.closeModal(); window.BC_APP.render(); };
  ACT.wprob = el => { const x = STATE.sales.find(s => s.id === el.dataset.id); U.modal(`<h3>Raise a problem: ${x.id}</h3><label class="field" for="wp-r">What is wrong<select id="wp-r"><option>Goods have not arrived</option><option>Fewer items than invoiced</option><option>Wrong or damaged items</option><option>Items do not look certified</option></select></label><label class="field" for="wp-n">Details<input id="wp-n" type="text"></label>${U.uploader({ id: 'wp-ph', label: 'Photo of the problem', kind: 'image', multiple: false })}<p class="small muted">The money stays frozen in the wallet until SiteProve decides with you and the vendor.</p><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="wprobgo" data-id="${x.id}">Raise problem</button></div>`); };
  ACT.wprobgo = el => { const x = STATE.sales.find(s => s.id === el.dataset.id); x.paid.dispute = document.getElementById('wp-r').value + (document.getElementById('wp-n').value ? ': ' + document.getElementById('wp-n').value : ''); U.clearPicked('wp-ph'); audit('Wallet: problem raised on ' + x.id); U.closeModal(); U.toast('Problem raised. The money is frozen until SiteProve decides.'); window.BC_APP.render(); };
  ACT.wdraw = () => { const n = me().name; U.modal(`<h3>Withdraw ${cedis(STATE.wallets[n] || 0)}</h3><label class="field" for="wd-p">Mobile Money number<input id="wd-p" type="tel" placeholder="024 000 0000"></label><p class="small muted">Simulated: no money moves.</p><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="wdrawgo">Withdraw</button></div>`); };
  ACT.wdrawgo = () => { const n = me().name; audit('Wallet withdrawal ' + cedis(STATE.wallets[n] || 0)); STATE.wallets[n] = 0; U.closeModal(); U.toast('Sent to your Mobile Money (simulated).'); window.BC_APP.render(); };

  // ---------- Document viewer ----------
  V.openDoc = function (saleOrId, kind) {
    const sale = typeof saleOrId === 'string' ? STATE.sales.find(x => x.id === saleOrId) : saleOrId;
    if (!sale) return;
    const heldNow = sale.paid && sale.paid.mode === 'held' && !sale.paid.released;
    const avail = (sale.rfq && STATE.rfqs.some(r => r.id === sale.rfq) ? [['request', 'Material request']] : []).concat(sale.quote ? [['quote', 'Quotation']] : []).concat([['invoice', H().vatOn(sup(sale.sid)) ? 'Tax invoice' : 'Invoice']]).concat(sale.paid ? [['receipt', heldNow ? 'Wallet deposit' : 'Payment receipt']] : []).concat(sale.waybill ? [['waybill', 'Waybill']] : []);
    if (!avail.some(a => a[0] === kind)) kind = 'invoice';
    const u = me(), vendorSide = u.role === 'supplier' && u.sid === sale.sid, isAdmin = u.role === 'admin';
    const buyerSide = !vendorSide && !isAdmin && (!!sale.fresh || sale.buyer.name === u.name);
    if (kind === 'request') { const r = STATE.rfqs.find(x => x.id === sale.rfq), o = STATE.orders.find(x => x.invoice === sale.id); U.drawer(`<div class="docbar"><div class="tabs" role="tablist">${avail.map(([k, n]) => `<button role="tab" data-act="doctab" data-id="${sale.id}" data-k="${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div><div class="row"><button class="btn sm" data-act="docpdf" data-name="${r.id}">Download PDF</button></div></div><div class="paperwrap">${requestPaper(r, o)}</div>`); const dd = document.querySelector('.drawer'); if (dd) dd.classList.add('wide'); U.renderQRs(document.getElementById('overlay')); return; }
    const paperHtml = kind === 'quote' ? quotePaper({ ...sale, ...(sale.orderObj || {}), sid: sale.sid, quote: sale.quote, status: 'Accepted', buyer: sale.buyer, project: sale.project, how: sale.how || '', rfq: sale.rfq }) : kind === 'receipt' ? receiptPaper(sale) : kind === 'waybill' ? waybillPaper(sale) : invoicePaper(sale);
    const actions = kind === 'invoice' || kind === 'receipt' ? H().payBlock(sale, { buyer: buyerSide || isAdmin, public: !buyerSide && !vendorSide && !isAdmin }) : '';
    const signBox = kind === 'waybill' && sale.waybill && !sale.waybill.got && (buyerSide || isAdmin) ? `<div class="paybox"><div><b>Has the load arrived?</b><div class="small muted">Count each line and sign. ${heldNow ? 'This releases the held money to the vendor for what arrived.' : 'Shortages are recorded.'}</div></div><button class="btn sm primary" data-act="wbsign" data-id="${sale.id}">Sign for what arrived</button></div>` : '';
    const vend = vendorSide && !sale.waybill && sale.project ? `<div class="paybox"><div><b>Ready to dispatch?</b><div class="small muted">Make the waybill with the truck and driver. It travels with the goods.</div></div><button class="btn sm primary" data-act="dispatch" data-id="${sale.id}">Dispatch with waybill</button></div>` : '';
    U.drawer(`<div class="docbar"><div class="tabs" role="tablist">${avail.map(([k, n]) => `<button role="tab" data-act="doctab" data-id="${sale.id}" data-k="${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>
      <div class="row"><button class="btn sm" data-act="docpdf" data-name="${esc(kind + '-' + sale.id)}">Download PDF</button><a class="btn sm" href="#inv-${sale.id}">Open as a page</a></div></div>
      <div class="paperwrap">${paperHtml}</div>${signBox}${actions}${vend}`);
    const d = document.querySelector('.drawer'); if (d) d.classList.add('wide');
    U.renderQRs(document.getElementById('overlay'));
  };
  ACT.doctab = el => V.openDoc(el.dataset.id, el.dataset.k);
  ACT.invoice = (el, ev) => { if (ev) ev.preventDefault(); V.openDoc(el.dataset.id, 'invoice'); };
  V.invoicePage = function (id) {
    const sale = STATE.sales.find(x => x.id === id || (x.waybill && x.waybill.no === id) || (x.quote && x.quote.no === id) || 'RCT-' + x.id.replace('INV-', '') === id);
    if (!sale) return { title: 'Not found', nav: 'materials', html: `<section class="panel stack" style="max-width:640px"><h1>${esc(id)}</h1>${chip('failed', 'Not found')}<p>No document with this number was issued through SiteProve. It may be typed wrongly, or it may not be genuine. Ask the vendor to send it through SiteProve, or report it.</p><div class="row"><a class="btn" href="#materials">Back to materials</a></div></section>` };
    const kind = id.startsWith('WB-') ? 'waybill' : id.startsWith('QT-') ? 'quote' : id.startsWith('RCT-') ? 'receipt' : 'invoice';
    const html = `<div class="pagehead"><div><h1>${esc(TITLES[kind] || 'Invoice')} ${esc(id)}</h1><p>${chip('verified', 'Genuine: issued through SiteProve by an approved vendor')}</p></div><div class="row"><button class="btn" data-act="docpdf" data-name="${esc(id)}">Download PDF</button><a class="btn" href="#materials">Find materials</a></div></div>
      <div class="paperwrap page">${(() => { const u = me(), priv = u.role === 'admin' || (u.role === 'supplier' && u.sid === sale.sid) || sale.buyer.name === u.name; return !priv ? invoicePaper(sale, true) : kind === 'waybill' ? waybillPaper(sale) : kind === 'receipt' && sale.paid ? receiptPaper(sale) : invoicePaper(sale); })()}</div>`;
    return { title: id, nav: 'materials', html };
  };
  // PDF: loads html2canvas and jsPDF only when asked
  function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector('script[src="' + src + '"]')) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  ACT.docpdf = async el => {
    const node = document.querySelector('#overlay .paper') || document.querySelector('.paperwrap .paper');
    if (!node) return;
    U.toast('Making the PDF…');
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      const canvas = await window.html2canvas(node, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      const w = 210, h = canvas.height * w / canvas.width, img = canvas.toDataURL('image/jpeg', 0.92);
      let y = 0; pdf.addImage(img, 'JPEG', 0, y, w, h); while (h + y > 297) { y -= 297; pdf.addPage(); pdf.addImage(img, 'JPEG', 0, y, w, h); }
      pdf.save((el.dataset.name || 'siteprove-document') + '.pdf');
      U.toast('PDF saved.');
    } catch (e) { U.toast('This view blocked the download. Use "Open as a page" and download from there.'); }
  };

  // ---------- Requests for quotation ----------
  const nextNo = (prefix, base) => prefix + String(base + (STATE.docSeq = (STATE.docSeq || 0) + 1));
  function createRFQ(r) {
    const rfq = Object.assign({ id: nextNo('RFQ-', 2200), date: TODAY }, r);
    STATE.rfqs.unshift(rfq);
    rfq.vendors.forEach(sid => {
      const o = { id: nextNo('ORD-', 1100), rfq: rfq.id, sid, date: TODAY, buyer: rfq.buyer, project: rfq.project, how: rfq.how, pay: rfq.pay, items: rfq.lines.map(l => ({ pid: l.pid, name: l.name, unit: l.unit, qty: l.qty })), status: 'Quote requested' };
      STATE.orders.unshift(o);
      if (sid !== 's-kpone') setTimeout(() => { autoQuote(o); if (document.getElementById('rfq-' + rfq.id) || location.hash === '#materials') window.BC_APP.render(); }, 900 + Math.random() * 900);
    });
    audit('Request for quotation ' + rfq.id + ' sent to ' + rfq.vendors.length + ' vendor(s)');
    return rfq;
  }
  function quoteLine(s, it, ok, qty, price, note) {
    const p = it.pid ? prod(it.pid) : null, info = p ? lineInfo(it.pid, null, s.id) : { name: it.name, unit: it.unit || 'piece', sub: '' };
    return { pid: it.pid || null, name: info.name, unit: info.unit, sub: info.sub, qtyAsk: it.qty, qtyOffer: qty, price: price || 0, ok, note: note || '' };
  }
  V.autoQuote = o => autoQuote(o);
  function autoQuote(o) {
    const s = sup(o.sid);
    const lines = o.items.map(it => { if (!it.pid && V.vendorMatch) { const m = V.vendorMatch(s, it.name || ''); if (m) { const st0 = H().stockOf(s, m); return Object.assign(quoteLine(s, { pid: m, qty: it.qty }, st0 > 0, Math.min(st0, it.qty), s.prices[m], 'You asked for "' + it.name + '"'), {}); } } const price = it.pid && s.prices[it.pid], st = it.pid ? H().stockOf(s, it.pid) : 0; return price && st > 0 ? quoteLine(s, it, true, Math.min(st, it.qty), price, st < it.qty ? 'Only ' + st + ' in stock' : '') : quoteLine(s, it, false, 0, 0, it.pid ? 'Not stocked' : 'Not stocked: describe it in a message'); });
    o.quote = { no: nextNo('QT-', 5100), date: TODAY, valid: addDays(TODAY, 7), lines, deliveryFee: o.how === 'Delivery to site' && s.delivery ? (o.items.some(i => i.pid && prod(i.pid).bulk) ? 450 : 250) : 0, by: (s.staff[0] || {}).name || 'Sales desk' };
    o.status = 'Quoted';
  }
  const quoteTotal = o => H().totalsOf({ sid: o.sid, items: o.quote.lines.filter(l => l.ok).map(l => ({ qty: l.qtyOffer, price: l.price })), deliveryFee: o.quote.deliveryFee }).total;

  // Buyer: build a list and send it
  ACT.rfqnew = (el, ev) => {
    if (ev) ev.preventDefault();
    const d = STATE.rfqDraft = STATE.rfqDraft || { lines: (STATE.basket || []).map(b => ({ pid: b.pid, qty: b.qty })), project: STATE.lastProject || 'SP-ACC-0151', how: 'Delivery to site', pay: 'held', vendors: el && el.dataset.id ? [el.dataset.id] : null };
    const sold = SD.PRODUCTS.filter(p => SD.SUPPLIERS.some(v => v.prices[p.id]));
    const me0 = H().here(), range = Math.min(STATE.matRange || 10, (SD.PLANS.find(p => p.id === STATE.plan) || { range: 20 }).range);
    const has = (v, l) => l.pid ? !!v.prices[l.pid] : (V.vendorHasText ? V.vendorHasText(v, l.name || '') : false);
    let cands = SD.SUPPLIERS.filter(v => v.status === 'Verified' && !v.hidden && d.lines.some(l => has(v, l))).map(v => ({ v, d: window.BC_SCORE.distanceKm(me0, v), n: d.lines.filter(l => has(v, l)).length })).filter(x => x.d <= Math.max(range, 20)).sort((a, b) => b.n - a.n || a.d - b.d).slice(0, 8);
    if (d.lines.some(l => !l.pid)) { const extra = SD.SUPPLIERS.filter(v => v.status === 'Verified' && !cands.some(c => c.v.id === v.id) && /hardware|wholesal|depot|shop/i.test(v.kind)).map(v => ({ v, d: window.BC_SCORE.distanceKm(me0, v), n: d.lines.filter(l => has(v, l)).length, open: true })).filter(x => x.d <= Math.max(range, 20)).sort((a, b) => a.d - b.d).slice(0, 4); cands = cands.concat(extra); }
    if (!d.vendors) d.vendors = cands.slice(0, 3).map(x => x.v.id);
    U.modal(`<h3>Ask vendors for a quotation</h3><p class="small muted">List what you need. Each vendor confirms what they have and their price, and SiteProve turns each answer into a quotation you can compare and accept.</p>
      <datalist id="rfq-items">${sold.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>
      <div class="rfqlines">${d.lines.map((l, i) => `<div class="row"><input type="text" list="rfq-items" value="${esc(l.pid ? prod(l.pid).name : (l.name || ''))}" placeholder="Type any item, for example 'PPR pipe 25 mm' or pick from the list" data-change="rfql" data-i="${i}" data-f="item" aria-label="Item" style="flex:1">${l.pid ? `<span class="chip st-verified">${esc(prod(l.pid).unit)}</span>` : `<input type="text" value="${esc(l.unit || '')}" placeholder="Unit (bag, piece, m)" data-change="rfql" data-i="${i}" data-f="unit" aria-label="Unit" style="width:120px">`}<input type="number" min="1" value="${l.qty}" data-change="rfql" data-i="${i}" data-f="qty" aria-label="Quantity" style="width:90px"><button class="btn sm danger" data-act="rfqdel" data-i="${i}" aria-label="Remove line">Remove</button></div>`).join('')}<div><button class="btn sm" data-act="rfqadd">Add a line</button></div>
      <p class="small muted">Type anything you need. Items vendors already list are matched; anything else goes out as described, and vendors answer with what they have.</p></div>
      <div class="form-grid"><label class="field" for="rf-c">Project code<input id="rf-c" type="text" value="${esc(d.project)}" data-change="rfqf" data-f="project"></label>
        <label class="field" for="rf-h">Delivery<select id="rf-h" data-change="rfqf" data-f="how"><option ${d.how === 'Delivery to site' ? 'selected' : ''}>Delivery to site</option><option ${d.how === 'I will pick up' ? 'selected' : ''}>I will pick up</option></select></label>
        <label class="field" for="rf-p">How you will pay<select id="rf-p" data-change="rfqf" data-f="pay">${Object.entries(H().MODES).map(([k, v]) => `<option value="${k}" ${d.pay === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label></div>
      <h4 style="margin:4px 0 0">Send to</h4><div class="vpick">${cands.map(x => `<label for="rv-${x.v.id}"><input id="rv-${x.v.id}" type="checkbox" data-change="rfqv" data-id="${x.v.id}" ${d.vendors.includes(x.v.id) ? 'checked' : ''}><span><b>${esc(x.v.name)}</b><small>${esc(x.v.kind)} · ${x.d < 10 ? x.d.toFixed(1) : Math.round(x.d)} km · ${x.n ? 'lists ' + x.n + ' of ' + d.lines.length : 'general shop: can answer an open request'}</small></span></label>`).join('') || '<p class="small muted">Choose items first.</p>'}</div>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="rfqsend">Send to ${d.vendors.length} vendor${d.vendors.length === 1 ? '' : 's'}</button></div>`);
  };
  CH.rfql = el => {
    const l = STATE.rfqDraft.lines[+el.dataset.i], f = el.dataset.f;
    if (f === 'item') { const v = el.value.trim(), hit = SD.PRODUCTS.find(p => p.name.toLowerCase() === v.toLowerCase() && SD.SUPPLIERS.some(x => x.prices[p.id])); if (hit) { l.pid = hit.id; l.name = ''; } else { l.pid = null; l.name = v; } ACT.rfqnew(); return; }
    l[f] = f === 'qty' ? Math.max(1, +el.value || 1) : el.value;
  };
  CH.rfqf = el => { STATE.rfqDraft[el.dataset.f] = el.value; };
  CH.rfqv = el => { const v = STATE.rfqDraft.vendors; const i = v.indexOf(el.dataset.id); if (el.checked && i < 0) v.push(el.dataset.id); if (!el.checked && i >= 0) v.splice(i, 1); const b = document.querySelector('[data-act=rfqsend]'); if (b) b.textContent = 'Send to ' + v.length + ' vendor' + (v.length === 1 ? '' : 's'); };
  ACT.rfqadd = () => { STATE.rfqDraft.lines.push({ pid: null, name: '', qty: 1 }); ACT.rfqnew(); };
  ACT.rfqdel = el => { STATE.rfqDraft.lines.splice(+el.dataset.i, 1); ACT.rfqnew(); };
  ACT.rfqsend = () => {
    const d = STATE.rfqDraft, code = (d.project || '').trim().toUpperCase();
    if (!d.lines.length) { U.toast('Add at least one item.'); return; }
    if (d.lines.some(l => !l.pid && !(l.name || '').trim())) { U.toast('Type what you need on each line, or remove empty lines.'); return; }
    if (!d.vendors.length) { U.toast('Choose at least one vendor.'); return; }
    if (code && !project(code)) { U.toast('No project with code ' + code + '.'); return; }
    const rfq = createRFQ({ buyer: { name: me().name || 'Public buyer', role: me().role === 'vendor' ? 'Main contractor' : me().sub || 'Buyer' }, project: code, how: d.how, pay: d.pay, vendors: d.vendors.slice(), lines: d.lines.map(l => l.pid ? { pid: l.pid, qty: l.qty } : { pid: null, name: l.name.trim(), unit: (l.unit || '').trim() || 'piece', qty: l.qty }) });
    STATE.rfqDraft = null; STATE.lastProject = code || STATE.lastProject;
    U.closeModal(); U.toast(rfq.id + ' sent. Quotations appear under "My requests and quotations" as vendors answer.');
    if (/^#(materials|portal-pro|portal-vendor|me|team)$/.test(location.hash)) window.BC_APP.render();
  };
  // Single-vendor requests from the map now go through a quotation too
  ACT.matreqgo = el => {
    const pid = document.getElementById('rq-p').value, qty = +document.getElementById('rq-q').value || 0, code = (document.getElementById('rq-c').value || '').trim().toUpperCase();
    if (!qty) { U.toast('Enter a quantity.'); return; }
    if (code && !project(code)) { U.toast('No project with code ' + code + '.'); return; }
    const rfq = createRFQ({ buyer: { name: document.getElementById('rq-n').value.trim() || me().name || 'Public buyer', role: document.getElementById('rq-r').value }, project: code, how: document.getElementById('rq-h').value, pay: (document.getElementById('rq-pay') || {}).value || 'held', vendors: [el.dataset.id], lines: [{ pid, qty }] });
    STATE.lastProject = code || STATE.lastProject; U.closeModal();
    if (el.dataset.id === 's-kpone') U.modal(`<h3>Request sent</h3><p>${esc(sup(el.dataset.id).name)} has your request <b>${rfq.id}</b>. They confirm stock and price, and SiteProve sends you the quotation.</p><p class="small muted">To see the vendor's side, sign in as the demo Kpone Building Supplies account and open Requests.</p><div class="row spread"><button class="btn" data-act="closemodal">Close</button><button class="btn primary" data-act="signas" data-acc="sup-kpone">Open the vendor's workspace (demo)</button></div>`);
    else { U.toast('Request sent. The quotation comes back in a moment (simulated).'); setTimeout(() => { const o = STATE.orders.find(x => x.rfq === rfq.id); if (o && o.quote) V.openQuote(o.id); }, 2100); }
  };
  ACT.bkreqgo = el => {
    const code = (document.getElementById('rq-c').value || '').trim().toUpperCase();
    if (code && !project(code)) { U.toast('No project with code ' + code + '.'); return; }
    const rfq = createRFQ({ buyer: { name: document.getElementById('rq-n').value.trim() || me().name || 'Public buyer', role: document.getElementById('rq-r').value }, project: code, how: document.getElementById('rq-h').value, pay: (document.getElementById('rq-pay') || {}).value || 'held', vendors: [el.dataset.id], lines: STATE.bkItems.map(i => ({ pid: i.pid, qty: i.qty })) });
    U.closeModal(); U.toast(rfq.id + ' sent. The quotation comes back as the vendor answers.');
    if (el.dataset.id !== 's-kpone') setTimeout(() => { const o = STATE.orders.find(x => x.rfq === rfq.id); if (o && o.quote) V.openQuote(o.id); }, 2100);
  };

  // Buyer: see and accept a quotation
  V.openQuote = function (oid) {
    const o = STATE.orders.find(x => x.id === oid); if (!o || !o.quote) return;
    const u = me(), vendorSide = u.role === 'supplier' && u.sid === o.sid;
    U.drawer(`<div class="docbar"><div class="tabs"><button aria-pressed="true">Quotation</button></div><div class="row"><button class="btn sm" data-act="docpdf" data-name="${o.quote.no}">Download PDF</button></div></div>
      <div class="paperwrap">${quotePaper(o)}</div>
      ${o.status === 'Quoted' && !vendorSide ? `<div class="paybox"><div><b>Accept this quotation?</b><div class="small muted">SiteProve turns it into a tax invoice${o.pay ? ' and you pay ' + esc(H().MODES[o.pay].toLowerCase()) : ''}.</div></div><div class="row"><button class="btn sm primary" data-act="qaccept" data-id="${o.id}">Accept and get the invoice</button><button class="btn sm" data-act="msg" data-id="${o.id}">Ask the vendor</button><button class="btn sm danger" data-act="qdecline" data-id="${o.id}">Decline</button></div></div>` : o.invoice ? `<p><a href="#" data-act="invoice" data-id="${o.invoice}">Open invoice ${o.invoice}</a></p>` : ''}`);
    const d = document.querySelector('.drawer'); if (d) d.classList.add('wide'); U.renderQRs(document.getElementById('overlay'));
  };
  ACT.qview = (el, ev) => { if (ev) ev.preventDefault(); V.openQuote(el.dataset.id); };
  ACT.qaccept = el => {
    const o = STATE.orders.find(x => x.id === el.dataset.id), s = sup(o.sid), q = o.quote;
    const items = q.lines.filter(l => l.ok && l.qtyOffer > 0).map(l => {
      if (!l.pid) { const p = { id: 'x-' + Date.now().toString(36) + Math.floor(Math.random() * 99), name: l.name, cat: 'Other building items', unit: l.unit || 'piece', base: l.price, custom: true, owner: s.id }; SD.PRODUCTS.push(p); s.prices[p.id] = l.price; (s.stock = s.stock || {})[p.id] = l.qtyOffer; l.pid = p.id; }
      return { pid: l.pid, qty: l.qtyOffer, price: l.price };
    });
    if (!items.length) { U.toast('Nothing in this quotation is available.'); return; }
    const sale = H().acceptOrder(Object.assign({}, o, { items: items.map(i => ({ pid: i.pid, qty: i.qty })) }));
    sale.items.forEach(it => { const q2 = items.find(i => i.pid === it.pid); if (q2) it.price = q2.price; });
    sale.quote = q; sale.deliveryFee = q.deliveryFee; sale.rfq = o.rfq; sale.how = o.how; sale.payOn = o.pay === 'delivery' || o.pay === 'pickup' ? o.pay : '';
    o.status = 'Accepted'; o.invoice = sale.id;
    const rfq = STATE.rfqs.find(r => r.id === o.rfq); if (rfq) { rfq.accepted = o.id; STATE.orders.filter(x => x.rfq === rfq.id && x.id !== o.id && (x.status === 'Quoted' || x.status === 'Quote requested')).forEach(x => { x.status = 'Not chosen'; }); }
    audit('Quotation ' + q.no + ' accepted: invoice ' + sale.id);
    U.closeModal(); window.BC_APP.render(); V.openDoc(sale, 'invoice');
    U.toast('Invoice ' + sale.id + ' made from quotation ' + q.no + '.');
  };
  ACT.qdecline = el => { const o = STATE.orders.find(x => x.id === el.dataset.id); o.status = 'Declined by buyer'; audit('Quotation ' + o.quote.no + ' declined'); U.closeModal(); window.BC_APP.render(); };

  // Buyer's list of requests and the quotations that came back, side by side
  V.rfqPanel = function (name) {
    const list = STATE.rfqs.filter(r => r.buyer.name === name);
    return `<section class="panel"><div class="panel-head"><h2>My requests and quotations</h2><button class="btn sm primary" data-act="rfqnew">New list for quotation</button></div>
      ${list.length ? list.map(r => { const os = STATE.orders.filter(o => o.rfq === r.id); const quoted = os.filter(o => o.quote); const best = quoted.filter(o => o.status === 'Quoted').sort((a, b) => quoteTotal(a) - quoteTotal(b))[0];
        return `<div class="rfq" id="rfq-${r.id}"><div class="row spread"><span><a href="#" data-act="rview" data-rfq="${r.id}"><b class="mono">${r.id}</b></a> · ${r.lines.length} item${r.lines.length === 1 ? '' : 's'} · ${r.project || 'no project'} · ${fmtDate(r.date)}</span>${r.accepted ? chip('verified', 'Accepted') : quoted.length ? chip('pending', quoted.length + ' of ' + os.length + ' quoted') : chip('upcoming', 'Waiting for vendors')}</div>
        <div class="tablewrap"><table><thead><tr><th>Vendor</th><th>Has</th><th class="n">Delivery</th><th class="n">Total with taxes</th><th>Valid until</th><th></th></tr></thead><tbody>${os.map(o => `<tr><td><b>${esc(sup(o.sid).name)}</b></td><td class="small">${o.quote ? o.quote.lines.filter(l => l.ok).length + ' of ' + o.quote.lines.length : '<span class="muted">Waiting</span>'}</td><td class="n num">${o.quote ? cedis(o.quote.deliveryFee) : ''}</td><td class="n num">${o.quote ? '<b>' + cedis(quoteTotal(o)) + '</b>' + (best && best.id === o.id && quoted.length > 1 ? ' ' + chip('verified', 'Lowest') : '') : ''}</td><td class="small">${o.quote ? fmtDate(o.quote.valid) : ''}</td><td>${o.quote ? `<div class="row"><button class="btn sm" data-act="qview" data-id="${o.id}">View quotation</button>${o.status === 'Quoted' ? `<button class="btn sm primary" data-act="qaccept" data-id="${o.id}">Accept</button>` : o.invoice ? `<button class="btn sm" data-act="invoice" data-id="${o.invoice}">Invoice</button>` : chip('upcoming', o.status)}</div>` : chip('upcoming', o.status)}</td></tr>`).join('')}</tbody></table></div></div>`; }).join('') : '<p class="small muted">Make a list of what you need and send it to several vendors at once. Their quotations appear here side by side.</p>'}</section>`;
  };
  // Wrap the buy panel: wallet, then requests and quotations, then the existing panel
  const origBuy = V.buyPanel;
  V.buyPanel = (name, compact) => V.walletBuyer(name) + V.rfqPanel(name) + (origBuy ? origBuy(name, compact) : '');

  // ---------- Vendor side: requests and quotations ----------
  V.vendorRequests = function (s) {
    const orders = STATE.orders.filter(o => o.sid === s.id);
    return `<h2>Requests and quotations</h2><p class="small muted">Buyers send lists of what they need. Confirm what you have and your price for each line; SiteProve makes the quotation. When the buyer accepts, the tax invoice is made.</p>
      <ul class="items">${orders.map(o => `<li><span><b class="mono">${o.id}</b> · ${esc(o.buyer.name)}, ${esc(o.buyer.role)}<div class="small muted">${o.items.map(i => esc(i.pid ? prod(i.pid).name : i.name) + ' x ' + i.qty).join(', ')} · ${o.project ? 'for ' + o.project : 'no project code'} · ${esc(o.how)} · ${fmtDate(o.date)}</div></span>
        <span class="row">${o.rfq ? `<button class="btn sm" data-act="rview" data-rfq="${o.rfq}" data-id="${o.id}">Request</button>` : ''}${o.status === 'Quote requested' || o.status === 'New' ? `<button class="btn sm primary" data-act="qprep" data-id="${o.id}">Prepare quotation</button><button class="btn sm" data-act="ordno" data-id="${o.id}">Decline</button>` : o.status === 'Quoted' ? `${chip('pending', 'Quotation ' + o.quote.no + ' sent')}<button class="btn sm" data-act="qview" data-id="${o.id}">View</button>` : o.invoice ? `<button class="btn sm" data-act="invoice" data-id="${o.invoice}">Invoice ${o.invoice}</button> ${(STATE.sales.find(x => x.id === o.invoice) || {}).paid ? chip('verified', 'Paid') : chip('pending', 'Not paid yet')}` : chip('upcoming', o.status)}<button class="btn sm" data-act="msg" data-id="${o.invoice || o.id}">Messages${(STATE.threads[o.invoice || o.id] || []).length ? ' (' + STATE.threads[o.invoice || o.id].length + ')' : ''}</button></span></li>`).join('') || '<li class="muted">No requests yet.</li>'}</ul>`;
  };
  ACT.qprep = el => {
    const o = STATE.orders.find(x => x.id === el.dataset.id), s = sup(o.sid);
    if (!o.draft) { autoQuote(o); o.draft = o.quote; o.quote = null; o.status = o.status === 'New' ? 'Quote requested' : o.status; }
    const q = o.draft, own = Object.keys(s.prices);
    U.modal(`<h3>Quotation for ${esc(o.buyer.name)}</h3><p class="small muted">Request <span class="mono">${o.rfq || o.id}</span> · ${o.project || 'no project'} · ${esc(o.how)}. Prices are filled from your price list; change any line.</p>
      <div class="tablewrap"><table class="qedit"><thead><tr><th>Asked for</th><th class="n">Qty asked</th><th>Have it</th><th class="n">Qty you give</th><th class="n">Unit price</th><th>Note</th></tr></thead><tbody>
      ${q.lines.map((l, i) => `<tr><td><b>${esc(l.name)}</b>${!l.pid ? `<div><select data-change="qmap" data-id="${o.id}" data-i="${i}" aria-label="Match to one of your items"><option value="">Match to one of your items (optional)</option>${own.map(pid => `<option value="${pid}">${esc(prod(pid).name)}</option>`).join('')}</select></div>` : ''}</td><td class="n num">${l.qtyAsk}</td><td><input type="checkbox" data-change="qline" data-id="${o.id}" data-i="${i}" data-f="ok" ${l.ok ? 'checked' : ''} aria-label="Have it"></td><td class="n"><input type="number" min="0" value="${l.qtyOffer}" data-change="qline" data-id="${o.id}" data-i="${i}" data-f="qtyOffer" style="width:80px;text-align:right" aria-label="Quantity offered"></td><td class="n"><input type="number" min="0" step="0.1" value="${l.price}" data-change="qline" data-id="${o.id}" data-i="${i}" data-f="price" style="width:100px;text-align:right" aria-label="Unit price"></td><td><input type="text" value="${esc(l.note)}" data-change="qline" data-id="${o.id}" data-i="${i}" data-f="note" placeholder="Substitute, brand, date" aria-label="Note"></td></tr>`).join('')}
      </tbody></table></div>
      <div class="form-grid"><label class="field" for="qd-d">Delivery fee (GH¢)<input id="qd-d" type="number" min="0" value="${q.deliveryFee}" data-change="qline" data-id="${o.id}" data-i="-1" data-f="deliveryFee"></label><label class="field" for="qd-v">Valid for<select id="qd-v" data-change="qline" data-id="${o.id}" data-i="-1" data-f="days"><option value="3">3 days</option><option value="7" selected>7 days</option><option value="14">14 days</option></select></label></div>
      <p class="small" id="qd-t">${qtot(o)}</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="qsend" data-id="${o.id}">Send quotation</button></div>`);
  };
  function qtot(o) { const q = o.draft, t = H().totalsOf({ sid: o.sid, items: q.lines.filter(l => l.ok).map(l => ({ qty: l.qtyOffer, price: l.price })), deliveryFee: q.deliveryFee }); return `Subtotal ${cedis(t.sub)} · delivery ${cedis(t.del)}${t.vatReg ? ' · VAT, NHIL and GETFund ' + cedis(t.tax) : ''} · <b>total ${cedis(t.total)}</b>`; }
  CH.qline = el => { const o = STATE.orders.find(x => x.id === el.dataset.id), q = o.draft, i = +el.dataset.i, f = el.dataset.f; if (i < 0) { if (f === 'days') q.valid = addDays(TODAY, +el.value); else q.deliveryFee = +el.value || 0; } else { const l = q.lines[i]; l[f] = f === 'ok' ? el.checked : f === 'note' ? el.value : +el.value || 0; if (f === 'ok' && el.checked && !l.qtyOffer) l.qtyOffer = l.qtyAsk; } const t = document.getElementById('qd-t'); if (t) t.innerHTML = qtot(o); };
  CH.qmap = el => { const o = STATE.orders.find(x => x.id === el.dataset.id), l = o.draft.lines[+el.dataset.i], s = sup(o.sid); if (!el.value) return; const info = lineInfo(el.value, null, s.id); Object.assign(l, { pid: el.value, name: info.name + ' (for "' + l.name + '")', unit: info.unit, sub: info.sub, price: s.prices[el.value], ok: true, qtyOffer: l.qtyAsk }); ACT.qprep({ dataset: { id: o.id } }); };
  ACT.qsend = el => { const o = STATE.orders.find(x => x.id === el.dataset.id); o.quote = Object.assign(o.draft, { by: me().name || 'Sales desk', date: TODAY }); o.draft = null; o.status = 'Quoted'; audit('Quotation ' + o.quote.no + ' sent to ' + o.buyer.name); U.closeModal(); U.toast('Quotation ' + o.quote.no + ' sent. The buyer is told on WhatsApp (simulated).'); window.BC_APP.render(); };

  // ---------- Dispatch with a waybill ----------
  V.vendorDeliveries = function (s) {
    const mine = STATE.sales.filter(x => x.sid === s.id && x.project && x.date >= '2026-11-01');
    const ready = mine.filter(x => !x.waybill && !x.delivered && !(x.paid && x.paid.refunded));
    const moving = mine.filter(x => x.waybill);
    return `<h2>Deliveries and waybills</h2><p class="small muted">Dispatch each order with a waybill (truck, driver, and for stones and sand the Minerals Commission waybill). The driver takes a photo when the load is down; its GPS is checked against the site, and the receiver signs.</p>
      <h3>Ready to dispatch</h3><ul class="items">${ready.map(x => `<li><span><b class="mono">${x.id}</b> · ${esc(x.buyer.name)}<div class="small muted">${x.items.map(i => esc(prod(i.pid).name) + ' x ' + i.qty).join(', ')} · to ${x.project} ${esc(project(x.project).area)}</div></span><button class="btn sm primary" data-act="dispatch" data-id="${x.id}">Dispatch with waybill</button></li>`).join('') || '<li class="muted small">Nothing waiting.</li>'}</ul>
      <h3>On the road and delivered</h3><ul class="items">${moving.map(x => `<li><span><b class="mono">${x.waybill.no}</b> · ${x.id} · ${esc(x.waybill.truck)} · ${esc(x.waybill.driver)}<div class="small muted">To ${x.project} ${esc(project(x.project).area)} · left ${esc(x.waybill.left)}${x.waybill.received ? ' · received by ' + esc(x.waybill.received.name) : ''}</div></span><span class="row"><button class="btn sm" data-act="doctab" data-id="${x.id}" data-k="waybill">Waybill</button>${x.waybill.received ? chip('verified', 'Delivered') : `<button class="btn sm good" data-act="wbdeliver" data-id="${x.id}">Load is down: confirm</button>`}</span></li>`).join('') || '<li class="muted small">None.</li>'}</ul>`;
  };
  ACT.dispatch = el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id), s = sup(x.sid), bulk = x.items.some(i => prod(i.pid).bulk);
    const drivers = s.staff.filter(m => /driver/i.test(m.role)).map(m => m.name).concat(['Hired driver']);
    U.modal(`<h3>Dispatch ${x.id} with a waybill</h3><div class="form-grid">
      <label class="field" for="wb-t">Truck registration<input id="wb-t" type="text" value="GT 4471-22"></label>
      <label class="field" for="wb-d">Driver<select id="wb-d">${drivers.map(d => `<option>${esc(d)}</option>`).join('')}</select></label>
      <label class="field" for="wb-p">Driver's phone<input id="wb-p" type="tel" value="024 555 0193"></label>
      <label class="field" for="wb-l">Loaded by<select id="wb-l">${s.staff.map(m => `<option>${esc(m.name)}</option>`).join('')}</select></label>
      ${bulk ? '<label class="field" for="wb-m">Minerals Commission waybill no.<input id="wb-m" type="text" placeholder="Needed for stones, chippings and sand"></label>' : ''}</div>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="dispatchgo" data-id="${x.id}">Make waybill and dispatch</button></div>`);
  };
  ACT.dispatchgo = el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id), s = sup(x.sid), mcEl = document.getElementById('wb-m');
    if (mcEl && !mcEl.value.trim()) { U.toast('Stones, chippings and sand need the Minerals Commission waybill number.'); return; }
    x.waybill = { no: 'WB-' + x.id.replace('INV-', ''), date: TODAY, left: nowTime(), truck: document.getElementById('wb-t').value.trim() || 'Not given', driver: document.getElementById('wb-d').value, phone: document.getElementById('wb-p').value, loadedBy: document.getElementById('wb-l').value, mc: mcEl ? mcEl.value.trim() : '' };
    const f = (s.fleet || []).find(t => t.sale === x.id); if (f) Object.assign(f, { status: 'On the road', left: x.waybill.left, truck: x.waybill.truck, driver: x.waybill.driver });
    audit('Dispatched ' + x.id + ' with waybill ' + x.waybill.no);
    U.closeModal(); window.BC_APP.render(); V.openDoc(x, 'waybill');
  };
  ACT.wbdeliver = el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id);
    U.modal(`<h3>Load is down at ${esc(x.project)}</h3><div class="form-grid"><label class="field" for="wr-n">Received by (name)<input id="wr-n" type="text" placeholder="Site manager or owner"></label><label class="field" for="wr-x">Note<input id="wr-x" type="text" placeholder="For example 2 bags torn"></label></div>${U.uploader({ id: 'wr-ph', label: 'Photo of the load on site', hint: 'Its GPS is checked against the project', kind: 'image', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="wbdelivergo" data-id="${x.id}">Confirm delivery</button></div>`);
  };
  ACT.wbdelivergo = async el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id), p = project(x.project), file = U.picked('wr-ph')[0];
    const name = document.getElementById('wr-n').value.trim(); if (!name) { U.toast('Enter who received the goods.'); return; }
    let check = '';
    if (file) { try { check = (await E.analyse(file, { lat: p.lat, lng: p.lng }, STATE.known || [])).verdict; } catch (e) { check = 'review'; } }
    x.waybill.received = { name, date: TODAY, time: nowTime(), check, note: document.getElementById('wr-x').value.trim() };
    x.delivered = TODAY; U.clearPicked('wr-ph');
    const f = (sup(x.sid).fleet || []).find(t => t.sale === x.id); if (f) { f.status = 'Delivered'; f.check = check; }
    audit('Delivered ' + x.id + ', received by ' + name + (check ? ' (photo ' + check + ')' : ''));
    U.closeModal(); U.toast(x.paid && x.paid.mode === 'held' ? 'Delivered. The buyer is asked to confirm so the held money is released.' : 'Delivered and added to the building record.'); window.BC_APP.render();
  };

  // ---------- Signing for what arrived (the receiver, on the waybill) ----------
  ACT.payrelease = el => ACT.wbsign(el);
  ACT.wbsign = el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id), lines = saleLines(x), w = x.waybill;
    const held = x.paid && x.paid.mode === 'held' && !x.paid.released;
    U.modal(`<h3>Sign for what arrived: ${w ? 'waybill ' + w.no : x.id}</h3><p class="small muted">Count each line. ${held ? 'SiteProve pays the vendor for what arrived; anything short goes back to your wallet.' : 'Shortages are recorded on the waybill and the vendor is told.'}</p>
      <div class="tablewrap"><table class="qedit"><thead><tr><th>Item</th><th class="n">On the waybill</th><th class="n">Received</th><th>Condition</th></tr></thead><tbody>
      ${lines.map((l, i) => `<tr><td><b>${esc(l.name)}</b><div class="small muted">per ${esc(l.unit)}</div></td><td class="n num">${Number(l.qty).toLocaleString('en-GB')}</td><td class="n"><input id="ws-q${i}" type="number" min="0" max="${l.qty}" value="${l.qty}" data-change="wsq" data-id="${x.id}" style="width:90px;text-align:right" aria-label="Received quantity for ${esc(l.name)}"></td><td><select id="ws-c${i}" aria-label="Condition"><option>Good</option><option>Some damaged</option><option>Wrong item</option></select></td></tr>`).join('')}
      </tbody></table></div>
      <div class="form-grid"><label class="field" for="ws-n">Received by (name)<input id="ws-n" type="text" value="${esc(w && w.received ? w.received.name : (me().name || ''))}"></label><label class="field" for="ws-x">Note<input id="ws-x" type="text" placeholder="For example 2 bags torn"></label></div>
      ${U.uploader({ id: 'ws-ph', label: 'Photo of the goods on site', hint: 'Location and time are checked against the site', kind: 'image', multiple: false })}
      <p class="small" id="ws-t"></p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="wbsigngo" data-id="${x.id}">${held ? 'Sign and release payment' : 'Sign for delivery'}</button></div>`);
    CH.wsq(null, null, x);
  };
  function receivedTotals(x) {
    const got = x.items.map((it, i) => { const e = document.getElementById('ws-q' + i); return Math.max(0, Math.min(it.qty, e ? +e.value || 0 : it.qty)); });
    const full = H().totalsOf(x).total, part = H().totalsOf(Object.assign({}, x, { items: x.items.map((it, i) => Object.assign({}, it, { qty: got[i] })) })).total;
    return { got, full, part, short: Math.max(0, Math.round((full - part) * 100) / 100) };
  }
  CH.wsq = (el, ev, xIn) => { const x = xIn || STATE.sales.find(s => s.id === el.dataset.id), t = receivedTotals(x), box = document.getElementById('ws-t'); if (box) box.innerHTML = t.short ? `Short by <b>${cedis(t.short)}</b>. ${x.paid && x.paid.mode === 'held' && !x.paid.released ? 'The vendor gets ' + cedis(t.part) + '; ' + cedis(t.short) + ' goes back to your wallet.' : 'This is recorded and the vendor is told.'}` : 'Everything arrived.'; };
  ACT.wbsigngo = async el => {
    const x = STATE.sales.find(s => s.id === el.dataset.id), t = receivedTotals(x), name = document.getElementById('ws-n').value.trim();
    if (!name) { U.toast('Enter who received the goods.'); return; }
    const file = U.picked('ws-ph')[0], p = x.project ? project(x.project) : sup(x.sid);
    let check = x.waybill && x.waybill.received ? x.waybill.received.check : '';
    if (file) { try { check = (await E.analyse(file, { lat: p.lat, lng: p.lng }, STATE.known || [])).verdict; } catch (e) { check = 'review'; } }
    if (!x.waybill) x.waybill = { no: 'WB-' + x.id.replace('INV-', ''), date: TODAY, left: '', truck: x.how === 'I will pick up' ? 'Collected by the buyer' : 'Not recorded', driver: '-', loadedBy: '' };
    x.waybill.got = t.got;
    x.waybill.received = { name, date: TODAY, time: nowTime(), check, note: document.getElementById('ws-x').value.trim() + (x.items.some((it, i) => document.getElementById('ws-c' + i) && document.getElementById('ws-c' + i).value !== 'Good') ? ' Some lines not in good condition.' : '') };
    x.delivered = x.delivered || TODAY; U.clearPicked('ws-ph');
    if (x.paid && x.paid.mode === 'held' && !x.paid.released) {
      x.paid.confirmed = { date: TODAY, time: nowTime(), by: name, short: t.short, part: t.part };
      audit('Waybill ' + x.waybill.no + ' signed by ' + name + ': buyer confirmed receipt of ' + cedis(t.part) + (t.short ? ' (' + cedis(t.short) + ' short)' : '') + '; release sent to SiteProve for approval');
      if (V.notify) {
        V.notify('vendor:' + x.sid, 'Buyer confirmed receipt: ' + x.id, x.buyer.name + ' signed waybill ' + x.waybill.no + (t.short ? ' with ' + cedis(t.short) + ' short' : ' for everything') + '. SiteProve now approves the release of ' + cedis(t.part) + ' to you.', { act: 'doctab', id: x.id, k: 'receipt' });
        V.notify('admin', 'Release to approve: ' + x.id, x.buyer.name + ' confirmed receipt (' + (t.short ? cedis(t.short) + ' short' : 'everything arrived') + '). ' + cedis(t.part) + ' to ' + sup(x.sid).name + ' is waiting for your approval.', { hash: '#admin', tab: 'money' });
      }
      U.closeModal(); window.BC_APP.render(); V.openDoc(x, 'receipt');
      U.toast('Confirmed. SiteProve approves the release next; the vendor has been told.');
    } else {
      if (t.short) x.flag = 'Short delivery: ' + cedis(t.short) + ' of goods not received (waybill ' + x.waybill.no + ')';
      audit('Waybill ' + x.waybill.no + ' signed by ' + name + (t.short ? ' with a shortfall of ' + cedis(t.short) : ''));
      U.closeModal(); window.BC_APP.render(); V.openDoc(x, 'waybill');
    }
  };

  // ---------- Seed: documents for the sample sales ----------
  (function seed() {
    const s1 = STATE.sales.find(x => x.id === 'INV-56201');
    if (s1 && !s1.waybill) { s1.waybill = { no: 'WB-56201', date: '2026-11-21', left: '09:40', truck: 'GT 4471-22', driver: 'Isaac Ofori', phone: '024 555 0193', loadedBy: 'Kofi Nyarko' }; s1.paid = { mode: 'held', method: 'MTN MoMo', ref: 'MP561201011', date: '2026-11-19', phone: '***410' }; }
    const s2 = STATE.sales.find(x => x.id === 'INV-56150');
    if (s2 && !s2.waybill) { s2.waybill = { no: 'WB-56150', date: '2026-11-13', left: '07:15', truck: 'GN 1180-24', driver: 'Isaac Ofori', phone: '024 555 0193', loadedBy: 'Kofi Nyarko', received: { name: 'Kwesi Boakye', date: '2026-11-13', time: '10:02', check: 'pass' } }; s2.deliveryFee = 250; }
    const s3 = STATE.sales.find(x => x.id === 'INV-56188');
    if (s3 && !s3.paid) { s3.paid = { mode: 'held', method: 'Telecel Cash', ref: 'MP561880042', date: '2026-11-17', phone: '***227' }; s3.deliveryFee = 450; }
    const s4 = STATE.sales.find(x => x.id === 'INV-12077');
    if (s4 && !s4.waybill) { s4.waybill = { no: 'WB-12077', date: '2026-11-19', left: '08:30', truck: 'GR 2290-23', driver: 'Hired driver', phone: '020 444 1180', loadedBy: 'Manager', received: { name: 'Project owner', date: '2026-11-19', time: '13:40', check: 'pass' } }; s4.delivered = '2026-11-19'; s4.paid = { mode: 'held', method: 'MTN MoMo', ref: 'MP120770031', date: '2026-11-14', phone: '***882' }; }
    // The seeded Kpone request becomes a request for quotation
    const o = STATE.orders.find(x => x.id === 'ORD-1041');
    if (o && o.status === 'New') { o.status = 'Quote requested'; o.rfq = 'RFQ-2190'; o.pay = 'held'; if (!STATE.rfqs.some(r => r.id === 'RFQ-2190')) STATE.rfqs.push({ id: 'RFQ-2190', date: o.date, buyer: o.buyer, project: o.project, how: o.how, pay: 'held', vendors: ['s-kpone'], lines: o.items.map(i => ({ pid: i.pid, qty: i.qty })) }); }
  })();
  // Admin payments: the wallet first
  if (V.adminOverride) { const m = V.adminOverride.money; V.adminOverride.money = () => V.walletAdmin() + m(); }
  V.docWords = words;
})();
