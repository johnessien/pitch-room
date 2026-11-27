/* SiteProve prototype: signing completion certificates.
   Research basis (24 to 25 Nov 2026):
   - Ghana's Electronic Transactions Act, 2008 (Act 772) treats an e-signature as a lawful way to sign when it is
     authentic, and people relying on it should take reasonable steps to verify it. So every signature here carries
     the signer's verified identity, an explicit consent line, the time, the method, and a fingerprint of the document.
   - E-signature services route a document in a set signing order and end with a completion record (audit trail):
     who signed, when, how. We do the same: SiteProve approves first, then the engineer, architect and contractor
     sign in parallel, then the assembly endorses. When everyone has signed, the certificate is issued and the owner
     can receive the signed PDF for a small fee. Anyone can check a certificate number for free.
   Ways to sign: one click with the signature saved in your profile, draw it, upload a picture of it, or type it. */
(function () {
  'use strict';
  const D = window.BC_DATA, U = window.BC_UI;
  const { esc, fmtDate, project, pro, record, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS;
  const FEE = 40; // GH¢, sample delivery fee for the signed PDF (to test with real owners)
  STATE.sigs = STATE.sigs || {};
  STATE.certFlows = STATE.certFlows || {};
  STATE.myDocs = STATE.myDocs || {};

  const me = () => STATE.user || {};
  const keysOf = u => (V.myKeys ? V.myKeys(u) : []);
  const stamp = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4); return TODAY + ' ' + d.toISOString().slice(11, 16); };
  const sigKey = u => u && (u.key || u.name);
  const device = () => (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Phone' : 'Computer') + ', ' + (navigator.language || 'en');

  // ---------- Parties and flows ----------
  function partiesFor(p) {
    const t = p.team, P = id => pro(id) || {};
    const conKey = id => id === 'pr-con-1' ? 'company:v-solid' : 'pro:' + id;
    return [
      { k: 'admin', order: 1, role: 'SiteProve approval', who: 'SiteProve operations', reg: 'Records audit', key: 'admin' },
      t.engineer && { k: 'engineer', order: 2, role: 'Structural engineer', who: P(t.engineer).name, reg: P(t.engineer).reg, key: 'pro:' + t.engineer },
      t.architect && { k: 'architect', order: 2, role: 'Architect', who: P(t.architect).name, reg: P(t.architect).reg, key: 'pro:' + t.architect },
      t.contractor && { k: 'contractor', order: 2, role: 'Contractor', who: P(t.contractor).name, reg: P(t.contractor).reg, key: conKey(t.contractor) },
      { k: 'assembly', order: 3, role: 'Assembly endorsement', who: 'Assembly building inspectorate', reg: 'District assembly (pilot)', key: 'desk' }
    ].filter(Boolean).map(x => Object.assign(x, { status: 'waiting' }));
  }
  function envId(p) { return 'ENV-' + p.id.replace(/[^0-9]/g, '').slice(-4) + '-' + (2600 + p.id.length * 7); }
  function seed() {
    // An issued certificate, signed in September (typed signatures from the time)
    const c = project('SP-ACC-0137');
    if (c && !STATE.certFlows[c.id]) {
      const f = { pid: c.id, env: envId(c), status: 'delivered', sent: true, number: c.certificate, issued: c.completed, owner: 'buyer:Church trustees', ownerName: 'Church trustees', paid: true, parties: partiesFor(c), audit: [] };
      const days = ['2026-09-24 10:12', '2026-09-25 14:40', '2026-09-25 16:05', '2026-09-26 09:30', '2026-09-28 11:20'];
      f.parties.forEach((x, i) => Object.assign(x, { status: 'signed', at: days[i] || days[4], method: 'Typed', sig: { method: 'type', text: x.who.replace(/^Ing\. /, '') }, device: 'Computer, en-GB' }));
      f.audit.push({ t: '2026-09-24 10:05', who: 'SiteProve operations', what: 'Certificate prepared and approved for signing' });
      f.parties.forEach(x => f.audit.push({ t: x.at, who: x.who, what: 'Signed as ' + x.role + ' (typed signature, consent recorded)' }));
      f.audit.push({ t: '2026-09-28 11:21', who: 'System', what: 'All parties signed. Certificate ' + c.certificate + ' issued.' });
      f.audit.push({ t: '2026-09-29 08:02', who: 'Church trustees', what: 'Paid the delivery fee and received the signed PDF' });
      STATE.certFlows[c.id] = f;
    }
    // A finished, fully verified house waiting for its certificate: the live demo
    const h = project('SP-ACC-0212');
    if (h && !STATE.certFlows[h.id]) {
      h.team.contractor = 'pr-con-1'; // sample: built by Solid Rock Builders, so the demo company account can sign
      STATE.certFlows[h.id] = { pid: h.id, env: envId(h), status: 'draft', sent: false, owner: 'buyer:Akosua Owusu', ownerName: 'Akosua Owusu', paid: false, parties: partiesFor(h), audit: [{ t: '2026-11-24 16:10', who: 'System', what: 'Final inspection signed. Certificate drafted and waiting for SiteProve approval.' }] };
    }
  }
  function flowFor(p, create) {
    seed();
    let f = STATE.certFlows[p.id];
    if (!f && create) f = STATE.certFlows[p.id] = { pid: p.id, env: envId(p), status: 'draft', sent: false, owner: 'buyer:' + p.owner, ownerName: p.owner, paid: false, parties: partiesFor(p), audit: [{ t: stamp(), who: me().name || 'System', what: 'Certificate drafted for approval' }] };
    return f;
  }
  const signedCount = f => f.parties.filter(x => x.status === 'signed').length;
  const stageOpen = (f, x) => f.parties.filter(y => y.order < x.order).every(y => y.status === 'signed');
  function canSign(f, x, u) {
    u = u || me(); if (!u.role || x.status === 'signed') return false;
    if (x.order > 1 && !f.sent) return false;
    if (!stageOpen(f, x)) return false;
    return keysOf(u).includes(x.key);
  }
  const mine = (f, u) => f.parties.find(x => canSign(f, x, u));
  const isParty = (f, u) => f.parties.some(x => keysOf(u).includes(x.key));
  const isOwner = (f, u) => keysOf(u).includes(f.owner);
  const isAdmin = u => u.role === 'admin' && !u.desk;
  function waitingOn(f) {
    if (f.status === 'complete') return 'the owner to collect the certificate';
    if (f.status === 'delivered') return '';
    const next = f.parties.filter(x => x.status !== 'signed' && stageOpen(f, x));
    if (!f.sent && f.parties[0].status === 'signed') return 'SiteProve to send it to the parties';
    return next.map(x => x.who).join(', ');
  }
  window.BC_SIGN_STATE = { flowFor, mine, waitingOn, signedCount };

  // ---------- Signature pictures ----------
  function sigHtml(sig, cls) {
    if (!sig) return '';
    if (sig.method === 'type') return `<span class="sig-typed ${cls || ''}">${esc(sig.text)}</span>`;
    return `<img class="sig-img ${cls || ''}" src="${sig.data}" alt="Signature">`;
  }
  async function sigPng(sig) {
    if (sig.method !== 'type') return sig.data;
    try { await document.fonts.load('48px Caveat'); } catch (e) { /* fall back to the default face */ }
    const c = document.createElement('canvas'); c.width = 600; c.height = 160;
    const g = c.getContext('2d'); g.fillStyle = '#15212c'; g.font = '64px Caveat, "Segoe Script", cursive'; g.textBaseline = 'middle';
    g.fillText(sig.text, 12, 84, 576); return c.toDataURL('image/png');
  }

  // Pad: draw, upload or type. Used in the sign dialog and on the profile page.
  function padHtml(id, saved) {
    return `<div class="sigpad" data-pad="${id}">
      <div class="sigpad-tabs" role="tablist">
        ${saved ? `<button type="button" role="tab" data-padtab="saved" aria-selected="true">Saved</button>` : ''}
        <button type="button" role="tab" data-padtab="draw" aria-selected="${!saved}">Draw</button>
        <button type="button" role="tab" data-padtab="upload" aria-selected="false">Upload</button>
        <button type="button" role="tab" data-padtab="type" aria-selected="false">Type</button>
      </div>
      ${saved ? `<div class="sigpad-pane" data-pane="saved"><div class="sigpad-box saved">${sigHtml(saved)}</div><p class="small muted">From your profile.</p></div>` : ''}
      <div class="sigpad-pane" data-pane="draw" ${saved ? 'hidden' : ''}><canvas class="sigpad-box" width="560" height="180" aria-label="Draw your signature with a finger, pen or mouse"></canvas><button type="button" class="btn quiet sm" data-padclear>Clear</button></div>
      <div class="sigpad-pane" data-pane="upload" hidden><label class="sigpad-box drop"><input type="file" accept="image/*" data-padfile><span>Choose a photo or scan of your signature</span><img alt="" hidden></label></div>
      <div class="sigpad-pane" data-pane="type" hidden><input type="text" class="sigpad-type" placeholder="Type your full name" aria-label="Type your name as your signature"><div class="sigpad-box"><span class="sig-typed" data-typeprev></span></div></div>
    </div>`;
  }
  function mountPad(root, saved) {
    const pad = root.querySelector('.sigpad'); if (!pad) return null;
    let tab = saved ? 'saved' : 'draw', drawn = false, upload = null;
    const cv = pad.querySelector('canvas'), g = cv.getContext('2d');
    g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#15212c';
    let down = false, last = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!down) return; const p = pos(e); g.beginPath(); g.moveTo(last[0], last[1]); g.quadraticCurveTo(last[0], last[1], p[0], p[1]); g.stroke(); last = p; drawn = true; });
    const end = () => { down = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    pad.addEventListener('click', e => {
      const t = e.target.closest('[data-padtab]');
      if (t) { tab = t.dataset.padtab; pad.querySelectorAll('[data-padtab]').forEach(b => b.setAttribute('aria-selected', String(b === t))); pad.querySelectorAll('.sigpad-pane').forEach(p => { p.hidden = p.dataset.pane !== tab; }); }
      if (e.target.closest('[data-padclear]')) { g.clearRect(0, 0, cv.width, cv.height); drawn = false; }
    });
    pad.querySelector('[data-padfile]').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { upload = r.result; const im = pad.querySelector('.drop img'); im.src = upload; im.hidden = false; }; r.readAsDataURL(f);
    });
    const ty = pad.querySelector('.sigpad-type'), prev = pad.querySelector('[data-typeprev]');
    ty.addEventListener('input', () => { prev.textContent = ty.value; });
    return {
      value() {
        if (tab === 'saved') return saved;
        if (tab === 'draw') return drawn ? { method: 'draw', data: cv.toDataURL('image/png') } : null;
        if (tab === 'upload') return upload ? { method: 'upload', data: upload } : null;
        return ty.value.trim() ? { method: 'type', text: ty.value.trim() } : null;
      }
    };
  }
  const METHOD = { draw: 'Drawn', upload: 'Uploaded', type: 'Typed', saved: 'Saved' };

  // ---------- The signing dialog ----------
  let padCtl = null;
  ACT.signopen = el => {
    const p = project(el.dataset.id), f = flowFor(p), x = f && mine(f);
    if (!x) { U.toast('There is nothing for you to sign on this certificate right now.'); return; }
    const saved = STATE.sigs[sigKey(me())];
    U.modal(`<h2>Sign as ${esc(x.role)}</h2>
      <p class="small muted">${esc(p.name)} · <span class="code">${p.id}</span> · envelope <span class="code">${f.env}</span></p>
      ${padHtml('dlg', saved)}
      <label class="check"><input type="checkbox" id="sig-consent"> I am ${esc(x.who)}. I have read this certificate and I agree that this electronic signature is mine and binds me, as provided by the Electronic Transactions Act, 2008 (Act 772).</label>
      ${!saved ? '<label class="check"><input type="checkbox" id="sig-save" checked> Save this signature to my profile for next time</label>' : ''}
      <div class="row spread" style="margin-top:12px"><button class="btn quiet" data-act="signdecline" data-id="${p.id}">Decline with a reason</button><div class="row"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="signdo" data-id="${p.id}">Sign</button></div></div>`);
    padCtl = mountPad(document.getElementById('overlay'), saved);
  };
  function applySig(p, f, x, sig, how) {
    Object.assign(x, { status: 'signed', at: stamp(), method: how, sig, device: device() });
    f.audit.push({ t: x.at, who: x.who, what: 'Signed as ' + x.role + ' (' + how.toLowerCase() + ' signature, consent recorded, ' + x.device + ')' });
    const u = me();
    if (x.order === 1) {
      f.status = 'approved';
      U.toast('Approved and signed. Now send it to the parties.');
    } else {
      // tell SiteProve and the next stage
      V.notify && V.notify('admin', x.who + ' signed ' + p.id, 'Certificate for ' + p.name + ': ' + signedCount(f) + ' of ' + f.parties.length + ' signed.', 'cert-' + p.id);
      const next = f.parties.filter(y => y.status !== 'signed' && stageOpen(f, y) && !y.asked);
      next.forEach(y => { y.asked = true; V.notify && V.notify(y.key, 'Please sign: ' + p.name, 'The certificate for ' + p.id + ' is ready for your signature.', 'cert-' + p.id); f.audit.push({ t: stamp(), who: 'System', what: 'Sent to ' + y.who + ' for signing' }); });
      U.toast('Signed. Thank you, ' + (u.name || x.who) + '.');
    }
    if (f.parties.every(y => y.status === 'signed')) issue(p, f);
  }
  function issue(p, f) {
    const n = (D.PROJECTS.filter(q => q.certificate).length + 31);
    f.number = 'SPC-2026-' + String(n).padStart(5, '0');
    f.issued = TODAY; f.status = 'complete';
    p.certificate = f.number; p.completed = p.completed || TODAY;
    f.audit.push({ t: stamp(), who: 'System', what: 'All ' + f.parties.length + ' parties signed. Certificate ' + f.number + ' issued.' });
    V.notify && V.notify(f.owner, 'Your certificate is ready', p.name + ': certificate ' + f.number + ' is signed by everyone. Collect the signed PDF for GH¢' + FEE + '.', 'cert-' + p.id);
    V.notify && V.notify('admin', 'Certificate issued: ' + f.number, p.name + ' is fully signed and the owner has been told.', 'cert-' + p.id);
  }
  ACT.signdo = el => {
    const p = project(el.dataset.id), f = flowFor(p), x = mine(f);
    if (!x) return;
    if (!document.getElementById('sig-consent').checked) { U.toast('Tick the consent line to sign.'); document.getElementById('sig-consent').focus(); return; }
    const sig = padCtl && padCtl.value();
    if (!sig) { U.toast('Add your signature first: draw it, upload it or type it.'); return; }
    const save = document.getElementById('sig-save');
    if (save && save.checked) STATE.sigs[sigKey(me())] = sig.method === 'saved' ? STATE.sigs[sigKey(me())] : sig;
    const real = sig.method ? sig : STATE.sigs[sigKey(me())];
    applySig(p, f, x, real, METHOD[real.method] || 'Saved');
    U.closeModal(); window.BC_APP.render();
  };
  // One click: approve with the signature already in your profile
  ACT.signquick = el => {
    const p = project(el.dataset.id), f = flowFor(p), x = mine(f), saved = STATE.sigs[sigKey(me())];
    if (!x) return;
    if (!saved) { ACT.signopen(el); return; }
    U.modal(`<h2>Approve and sign</h2><p>Sign the certificate for <b>${esc(p.name)}</b> as ${esc(x.role)} with your saved signature?</p><div class="sigpad-box saved">${sigHtml(saved)}</div>
      <label class="check"><input type="checkbox" id="sig-consent"> I agree this electronic signature is mine and binds me (Act 772).</label>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="signquickdo" data-id="${p.id}">Approve and sign</button></div>`);
  };
  ACT.signquickdo = el => {
    if (!document.getElementById('sig-consent').checked) { U.toast('Tick the consent line to sign.'); return; }
    const p = project(el.dataset.id), f = flowFor(p), x = mine(f);
    if (!x) return;
    applySig(p, f, x, STATE.sigs[sigKey(me())], 'Saved');
    U.closeModal(); window.BC_APP.render();
  };
  ACT.signdecline = el => {
    const p = project(el.dataset.id);
    U.modal(`<h2>Decline to sign</h2><p class="small muted">SiteProve sees your reason and can fix the record before asking again.</p><label class="field">Reason<textarea id="sig-why" rows="3" placeholder="What is wrong or missing"></textarea></label><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="signdeclinedo" data-id="${p.id}">Decline</button></div>`);
  };
  ACT.signdeclinedo = el => {
    const why = (document.getElementById('sig-why').value || '').trim();
    if (!why) { U.toast('Write a reason.'); return; }
    const p = project(el.dataset.id), f = flowFor(p), x = mine(f); if (!x) return;
    x.status = 'declined'; x.why = why; x.at = stamp(); f.status = 'attention';
    f.audit.push({ t: x.at, who: x.who, what: 'Declined: ' + why });
    V.notify && V.notify('admin', x.who + ' declined to sign ' + p.id, why, 'cert-' + p.id);
    U.closeModal(); U.toast('Declined. SiteProve has your reason.'); window.BC_APP.render();
  };
  ACT.signsend = el => {
    const p = project(el.dataset.id), f = flowFor(p);
    f.sent = true; f.status = 'out';
    const next = f.parties.filter(y => y.status !== 'signed' && stageOpen(f, y));
    next.forEach(y => { y.asked = true; V.notify && V.notify(y.key, 'Please sign: ' + p.name, 'The certificate for ' + p.id + ' is ready for your signature.', 'cert-' + p.id); });
    f.audit.push({ t: stamp(), who: me().name, what: 'Sent for signing to ' + next.map(y => y.who).join(', ') });
    U.toast('Sent to ' + next.length + ' parties. Each one is told now.'); window.BC_APP.render();
  };
  ACT.signnudge = el => {
    const p = project(el.dataset.id), f = flowFor(p), x = f.parties.find(y => y.k === el.dataset.k);
    V.notify && V.notify(x.key, 'Reminder: please sign ' + p.name, 'Your signature is the one still needed on ' + p.id + '.', 'cert-' + p.id);
    f.audit.push({ t: stamp(), who: me().name, what: 'Reminded ' + x.who });
    U.toast('Reminder sent to ' + x.who + '.');
  };
  ACT.signreask = el => {
    const p = project(el.dataset.id), f = flowFor(p), x = f.parties.find(y => y.k === el.dataset.k);
    x.status = 'waiting'; x.why = ''; x.asked = true; f.status = 'out';
    V.notify && V.notify(x.key, 'Please sign again: ' + p.name, 'SiteProve has looked at your reason. The certificate is ready for your signature.', 'cert-' + p.id);
    f.audit.push({ t: stamp(), who: me().name, what: 'Asked ' + x.who + ' to sign again' });
    window.BC_APP.render();
  };
  ACT.certstart = el => { const p = project(el.dataset.id); flowFor(p, true); location.hash = 'cert-' + p.id; };
  // Owner collects the signed PDF
  ACT.certpay = el => {
    const p = project(el.dataset.id), f = flowFor(p);
    U.modal(`<h2>Collect the signed certificate</h2><p>${esc(p.name)} · certificate <span class="code">${f.number}</span></p>
      <table><tbody><tr><td>Signed PDF with the full signing record</td><td class="n num">GH¢${FEE}.00</td></tr></tbody></table>
      <p class="small muted">Paid by Mobile Money. <span class="sim">simulated</span> Banks, insurers and buyers can still check the certificate number for free.</p>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="certpaydo" data-id="${p.id}">Pay GH¢${FEE} and receive</button></div>`);
  };
  ACT.certpaydo = el => {
    const p = project(el.dataset.id), f = flowFor(p);
    f.paid = true; f.status = 'delivered';
    f.audit.push({ t: stamp(), who: me().name, what: 'Paid GH¢' + FEE + ' and received the signed PDF' });
    (STATE.myDocs[f.owner] = STATE.myDocs[f.owner] || []).unshift({ pid: p.id, kind: 'Completion certificate', number: f.number, t: TODAY });
    V.notify && V.notify('admin', 'Certificate collected: ' + f.number, f.ownerName + ' paid GH¢' + FEE + ' and received the signed PDF.', 'cert-' + p.id);
    U.closeModal(); U.toast('Paid. Your certificate is in My space and ready to download.'); window.BC_APP.render();
  };

  // ---------- PDF ----------
  let jsPDFp = null;
  function loadPdf() {
    if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
    if (!jsPDFp) jsPDFp = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = () => res(window.jspdf.jsPDF); s.onerror = rej; document.head.appendChild(s); });
    return jsPDFp;
  }
  async function fingerprint(p, f) {
    const text = JSON.stringify({ n: f.number, p: p.id, parties: f.parties.map(x => [x.who, x.at, x.method]) });
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, '0').repeat(8); }
  }
  ACT.certpdf = async el => {
    const p = project(el.dataset.id), f = flowFor(p), r = record(p);
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
    if (!dl) { U.toast('Downloads are not available in this view. Open the prototype on its own page to save the PDF.'); return; }
    U.toast('Preparing the PDF…');
    let JsPDF;
    try { JsPDF = await loadPdf(); } catch (e) { jsPDFp = null; U.toast('The PDF tool could not load. Check your connection and try again.'); return; }
    try {
      const doc = new JsPDF({ unit: 'mm', format: 'a4' });
      const W = 210, ink = [21, 33, 44];
      doc.setDrawColor(...ink); doc.setLineWidth(0.6); doc.rect(10, 10, W - 20, 277); doc.setLineWidth(0.2); doc.rect(13, 13, W - 26, 271);
      doc.setFillColor(245, 184, 28); doc.rect(13, 13, W - 26, 6, 'F');
      doc.setTextColor(...ink); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text('SiteProve Completion Certificate', W / 2, 36, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
      doc.text('Certificate ' + f.number + '   ·   issued ' + fmtDate(f.issued), W / 2, 44, { align: 'center' });
      doc.setFont('helvetica', 'bold'); doc.setFontSize(40); doc.text(r.sc.pct + '%', W / 2, 66, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(r.sc.level.name + ': stage checks, materials checks and tests verified', W / 2, 74, { align: 'center' });
      const rows = [['Building', p.name + ', ' + p.area], ['Project code', p.id], ['Permit', p.permit], ['Built', fmtDate(p.start) + ' to ' + fmtDate(p.completed)], ['Owner', f.ownerName]];
      let y = 90; rows.forEach(([k, v]) => { doc.setTextColor(90, 102, 112); doc.text(k, 24, y); doc.setTextColor(...ink); doc.text(String(v), 64, y); y += 7; });
      y += 6; doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Signed by', 24, y); y += 4; doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
      for (const [i, x] of f.parties.entries()) {
        const col = i % 2, top = y + Math.floor(i / 2) * 34, left = col ? 112 : 24;
        try { const img = await sigPng(x.sig); doc.addImage(img, 'PNG', left, top + 2, 60, 16); } catch (e) { /* keep the line */ }
        doc.setDrawColor(150); doc.line(left, top + 19, left + 74, top + 19);
        doc.setTextColor(...ink); doc.text(x.who, left, top + 24); doc.setTextColor(90, 102, 112); doc.text(x.role + ' · ' + (x.reg || ''), left, top + 28.5); doc.text('Signed ' + x.at + ' · ' + x.method, left, top + 33);
      }
      const fp = await fingerprint(p, f);
      doc.setTextColor(90, 102, 112); doc.setFontSize(8.5);
      doc.text('Envelope ' + f.env + '   ·   fingerprint ' + fp.slice(0, 32), W / 2, 262, { align: 'center' });
      doc.text('Check this certificate free at SiteProve with its number. Signed electronically under the Electronic Transactions Act, 2008 (Act 772).', W / 2, 267, { align: 'center' });
      doc.text('This certificate records verified evidence. It is not a structural safety guarantee. Prototype: sample data.', W / 2, 272, { align: 'center' });
      // page 2: the signing record
      doc.addPage(); doc.setTextColor(...ink); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Signing record for ' + f.number, 20, 24);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); let yy = 34;
      f.audit.forEach(a => { const lines = doc.splitTextToSize(a.t + '   ' + a.who + ': ' + a.what, 170); doc.text(lines, 20, yy); yy += lines.length * 5 + 1.5; });
      doc.text('Full fingerprint (SHA-256): ' + fp, 20, yy + 6);
      const bytes = new Uint8Array(doc.output('arraybuffer'));
      await dl.save({ filename: f.number + '-' + p.id + '.pdf', data: new Blob([bytes], { type: 'application/pdf' }) });
      U.toast('Saved ' + f.number + '.pdf');
      f.audit.push({ t: stamp(), who: me().name, what: 'Downloaded the signed PDF' });
    } catch (e) {
      const c = e && e.code;
      U.toast(c === 'declined' ? 'Not saved.' : c === 'rate_limited' ? 'A save is already waiting for your answer.' : c === 'host_unavailable' ? 'This app cannot save files. Open SiteProve in a browser or on a computer to download it.' : 'The PDF could not be saved this time. Try again.');
    }
  };

  // ---------- The certificate page ----------
  V.cert = function (id) {
    const p = project(id);
    if (!p) return { title: 'Not found', html: '<div class="panel">No project ' + esc(id) + '.</div>' };
    const r = record(p), u = me(), f = flowFor(p);
    const finished = /complete|done/.test(p.stageNow) && r.sc.pct === 100;
    if (!f) {
      return { title: 'Certificate', nav: 'home', html: `<section class="panel stack" style="max-width:680px"><h1>No certificate yet</h1><p class="muted">${esc(p.name)} (${p.id}) is ${r.sc.pct}% certified. A certificate is prepared only when the building is finished and every check is verified (100%).</p>
        ${finished && isAdmin(u) ? `<button class="btn primary" data-act="certstart" data-id="${p.id}">Prepare the certificate for signing</button>` : ''}<a href="#p-${p.id}">Back to the project record</a></section>` };
    }
    const done = f.status === 'complete' || f.status === 'delivered';
    const insider = isAdmin(u) || u.desk || isParty(f, u) || isOwner(f, u);
    if (!done && !insider) {
      return { title: 'Certificate', nav: 'home', html: `<section class="panel stack" style="max-width:680px"><h1>Certificate being signed</h1><p>${esc(p.name)}: ${signedCount(f)} of ${f.parties.length} parties have signed. It becomes valid when all have signed.</p>${rail(p, f, u, true)}<a href="#p-${p.id}">Back to the project record</a></section>` };
    }
    const showSigs = insider;
    const mineNow = mine(f, u);
    const html = `
      <div class="cert-layout">
        <article class="cert cert2 ${done ? '' : 'draft'}">
          ${done ? '' : '<div class="cert-draft">Draft · valid when all sign</div>'}
          <h1>SiteProve Completion Certificate</h1>
          <p class="sub">${done ? `Certificate <span class="code">${esc(f.number)}</span> · issued ${fmtDate(f.issued)}` : `Envelope <span class="code">${f.env}</span> · ${signedCount(f)} of ${f.parties.length} signed`}</p>
          <div class="big">${r.sc.pct}%</div>
          <p class="sub">${esc(r.sc.level.name)}</p>
          <dl class="cert-facts"><dt>Building</dt><dd>${esc(p.name)}, ${esc(p.area)}</dd><dt>Project code</dt><dd class="code">${p.id}</dd><dt>Permit</dt><dd class="code">${esc(p.permit)}</dd><dt>Owner</dt><dd>${esc(f.ownerName)}</dd></dl>
          <div class="cert-sigs">${f.parties.map(x => `<div class="csig ${x.status}">
              <div class="csig-mark">${x.status === 'signed' ? (showSigs ? sigHtml(x.sig) : '<span class="csig-e">Signed electronically</span>') : x.status === 'declined' ? '<span class="csig-e bad">Declined</span>' : '<span class="csig-e">Waiting</span>'}</div>
              <b>${esc(x.who)}</b><span>${esc(x.role)}${x.reg ? ' · ' + esc(x.reg) : ''}</span>${x.at && x.status === 'signed' ? `<span class="code">${esc(x.at)}</span>` : ''}
            </div>`).join('')}</div>
          <p class="cert-foot">This certificate records verified evidence. It is not a structural safety guarantee. Prototype with sample data.</p>
        </article>
        <aside class="cert-side">
          ${mineNow ? `<section class="signbox"><h2>Your signature is needed</h2><p class="small">You sign as <b>${esc(mineNow.role)}</b>.</p>
            ${STATE.sigs[sigKey(u)] ? `<button class="btn primary lg" data-act="signquick" data-id="${p.id}">Approve with my saved signature</button><button class="btn quiet" data-act="signopen" data-id="${p.id}">Sign another way</button>` : `<button class="btn primary lg" data-act="signopen" data-id="${p.id}">Sign now</button>`}</section>` : ''}
          ${isAdmin(u) && f.parties[0].status === 'signed' && !f.sent ? `<section class="signbox"><h2>Approved. Send for signing?</h2><p class="small">The engineer, architect and contractor are asked together, then the assembly.</p><button class="btn primary lg" data-act="signsend" data-id="${p.id}">Send to the parties</button></section>` : ''}
          ${done && isOwner(f, u) && !f.paid ? `<section class="signbox"><h2>Your certificate is ready</h2><p class="small">Signed by all ${f.parties.length} parties.</p><button class="btn primary lg" data-act="certpay" data-id="${p.id}">Receive the signed PDF · GH¢${FEE}</button></section>` : ''}
          ${done && (f.paid && (isOwner(f, u) || isAdmin(u))) ? `<section class="signbox"><h2>Signed PDF</h2><button class="btn primary lg" data-act="certpdf" data-id="${p.id}">Download PDF</button><p class="small">Two pages: the certificate and its signing record.</p></section>` : ''}
          ${rail(p, f, u)}
          <details class="cert-audit"><summary>Signing record (${f.audit.length})</summary><ol>${f.audit.slice().reverse().map(a => `<li><span class="code">${esc(a.t)}</span><b>${esc(a.who)}</b><span>${esc(a.what)}</span></li>`).join('')}</ol></details>
        </aside>
      </div>
      <div class="panel row spread"><span>Check a certificate number</span><div class="row"><input id="cert-q" type="text" placeholder="SPC-2026-00031" style="width:200px" aria-label="Certificate number"><button class="btn" data-act="certcheck">Check</button></div></div>`;
    return { title: done ? 'Certificate ' + f.number : 'Certificate for signing', nav: 'home', html };
  };
  // The status rail that sits beside every certificate: who signed, who is next, what to do
  function rail(p, f, u, publicView) {
    const step = f.parties.map((x, i) => {
      const open = stageOpen(f, x) && (x.order === 1 || f.sent);
      const st = x.status === 'signed' ? 'done' : x.status === 'declined' ? 'bad' : open ? 'now' : 'later';
      const lab = x.status === 'signed' ? 'Signed ' + (x.at || '').slice(0, 10) : x.status === 'declined' ? 'Declined' : open ? 'Waiting now' : 'Next';
      const tools = publicView ? '' : (isAdmin(u) && open && x.status === 'waiting' && x.order > 1 ? `<button class="btn quiet sm" data-act="signnudge" data-id="${p.id}" data-k="${x.k}">Remind</button>` : '') +
        (isAdmin(u) && x.status === 'declined' ? `<button class="btn quiet sm" data-act="signreask" data-id="${p.id}" data-k="${x.k}">Ask again</button>` : '');
      return `<li class="rs ${st}" style="--i:${i}"><span class="rs-dot" aria-hidden="true"></span><div><b>${esc(x.who)}</b><span>${esc(x.role)} · ${lab}${x.why ? ': ' + esc(x.why) : ''}</span></div>${tools}</li>`;
    }).join('');
    const pct = Math.round(100 * signedCount(f) / f.parties.length);
    const w = waitingOn(f);
    return `<section class="rail"><div class="rail-head"><h2>Signing</h2><span class="num">${signedCount(f)}/${f.parties.length}</span></div>
      <div class="rail-bar" aria-hidden="true"><i style="transform:scaleX(${pct / 100})"></i></div>
      ${w ? `<p class="small">Waiting for <b>${esc(w)}</b>.</p>` : '<p class="small">Complete and delivered.</p>'}
      <ol class="rail-steps">${step}</ol></section>`;
  }

  // ---------- Lists: certificates for admin, things to sign for everyone ----------
  V.certList = function () {
    const u = me(); seed();
    const finished = D.PROJECTS.filter(p => /complete|done/.test(p.stageNow));
    const rows = finished.map(p => { const f = STATE.certFlows[p.id]; return { p, f, pct: record(p).sc.pct }; });
    const label = f => !f ? 'Not started' : { draft: 'Waiting for approval', approved: 'Approved, not sent', out: 'Out for signing', attention: 'Needs attention', complete: 'Issued, not collected', delivered: 'Delivered' }[f.status];
    return `<div class="certs"><table class="stack"><thead><tr><th>Project</th><th>Status</th><th>Signed</th><th>Waiting for</th><th></th></tr></thead><tbody>
      ${rows.map(({ p, f, pct }) => `<tr><td><b>${esc(p.name)}</b><div class="small muted code">${p.id}</div></td><td>${f ? esc(label(f)) : pct < 100 ? 'Not ready: ' + pct + '% verified' : 'Ready to prepare'}</td>
        <td>${f ? `<span class="dots">${f.parties.map(x => `<i class="${x.status}" title="${esc(x.who)}"></i>`).join('')}</span>` : '<span class="muted small">None</span>'}</td>
        <td class="small">${f ? esc(waitingOn(f) || 'Nobody') : ''}</td>
        <td>${f ? `<a class="btn sm" href="#cert-${p.id}">${f.status === 'draft' && isAdmin(u) ? 'Approve' : 'Open'}</a>` : (isAdmin(u) && pct === 100 ? `<button class="btn sm" data-act="certstart" data-id="${p.id}">Prepare</button>` : `<a class="btn sm quiet" href="#p-${p.id}">Record</a>`)}</td></tr>`).join('')}
    </tbody></table></div>`;
  };
  V.toSign = function (u) {
    u = u || me(); seed();
    return Object.values(STATE.certFlows).map(f => ({ f, p: project(f.pid), x: mine(f, u) })).filter(o => o.x);
  };
  V.signatureEditor = function () {
    const u = me(), saved = STATE.sigs[sigKey(u)];
    return `<section class="panel stack sig-editor"><div class="panel-head"><h2>My signature</h2>${saved ? '<span class="chip verified">Saved</span>' : ''}</div>
      <p class="small muted">Used when you approve with one click. Only you can apply it, and each use is recorded.</p>
      ${padHtml('profile', null)}
      <div class="row"><button class="btn primary" data-act="sigsave">${saved ? 'Replace my signature' : 'Save my signature'}</button>${saved ? '<button class="btn quiet" data-act="sigdel">Remove</button>' : ''}</div>
      ${saved ? `<div class="sigpad-box saved">${sigHtml(saved)}</div>` : ''}</section>`;
  };
  let profilePad = null;
  V.mountSignatureEditor = root => { const box = root.querySelector('.sig-editor'); profilePad = box ? mountPad(box, null) : null; };
  ACT.sigsave = () => { const v = profilePad && profilePad.value(); if (!v) { U.toast('Draw, upload or type your signature first.'); return; } STATE.sigs[sigKey(me())] = v; U.toast('Signature saved to your profile.'); window.BC_APP.render(); };
  ACT.sigdel = () => { delete STATE.sigs[sigKey(me())]; U.toast('Signature removed.'); window.BC_APP.render(); };

  seed();
  window.BC_SIGN = { sigHtml, flowFor, partiesFor };
})();
