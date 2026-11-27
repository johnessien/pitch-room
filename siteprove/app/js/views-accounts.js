/* SiteProve prototype: accounts. Sign in, joining as a professional or a vendor (individual or team),
   the professional portal, the vendor portal, the vendors directory and the admin console.
   Sign-in is a demo: real accounts would use a phone number, a one-time code and a Ghana Card check. */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE, U = window.BC_UI, G = window.BC_GEO;
  const { esc, fmtDate, chip, levelChip, record, project, pro, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};

  STATE.signups = STATE.signups || D.SIGNUPS.map(s => ({ ...s, status: 'Waiting' }));
  STATE.audit = STATE.audit || [
    { t: '2026-11-21 08:12', who: 'Ing. Efua Mensah', what: 'Signed hold point: first floor props, SP-ACC-0151 (earlier)' },
    { t: '2026-11-20 16:40', who: 'System', what: 'Photo flagged as reused on SP-ACC-0160' },
    { t: '2026-11-20 10:05', who: 'Assembly officer (sample)', what: 'Query issued to SP-ACC-0160' }
  ];
  STATE.reportsSeed = STATE.reportsSeed || [
    { project: 'SP-ACC-0142', kind: 'Extra floor being added', note: 'A fifth floor started this week', date: '2026-11-18', status: 'New' },
    { project: 'SP-ACC-0160', kind: 'Work going on after a stop order', note: 'Pouring at night', date: '2026-11-16', status: 'Agent sent' }
  ];
  STATE.jobsTaken = STATE.jobsTaken || {};
  STATE.quotes = STATE.quotes || {};
  STATE.myProjects = STATE.myProjects || [];
  function audit(what) { STATE.audit.unshift({ t: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' '), who: (STATE.user && STATE.user.name) || 'Visitor', what }); }

  const ACCOUNTS = {
    'pro-eng': { role: 'pro', pid: 'pr-eng-1', name: 'Ing. Efua Mensah', sub: 'Structural engineer', ini: 'EM' },
    'pro-arc': { role: 'pro', pid: 'pr-arc-1', name: 'Ama Owusu-Ansah', sub: 'Architect', ini: 'AO' },
    'ven-solid': { role: 'vendor', vid: 'v-solid', name: 'Solid Rock Builders Ltd', sub: 'Construction company', ini: 'SR' },
    'ven-volta': { role: 'vendor', vid: 'v-volta', name: 'Volta Line Electricals', sub: 'Electrical team', ini: 'VL' },
    'sup-kpone': { role: 'supplier', sid: 's-kpone', name: 'Kpone Building Supplies', sub: 'Wholesaler', ini: 'KB' },
    'sup-elh': { role: 'supplier', sid: 's-elh', name: 'East Legon Hardware', sub: 'Hardware shop', ini: 'EH' },
    'sup-volta': { role: 'supplier', sid: 'mk-volta', name: 'Volta Steel', sub: 'Steel mill', ini: 'VS' },
    'public-owner': { role: 'public', name: 'Akosua Owusu', sub: 'Home owner, free plan', ini: 'AO' },
    'public-prem': { role: 'public', premium: true, name: 'Yaw Darko', sub: 'Buyer and investor', ini: 'YD' },
    'agency-insp': { role: 'agency', aid: 'ag-insp', name: 'Assembly building inspectorate', sub: 'Administration level 2', ini: 'AI' },
    'agency-drone': { role: 'agency', aid: 'ag-drone', name: 'SkyMap Drone Services', sub: 'Administration level 2', ini: 'SD' },
    'agent-kofi': { role: 'agent', aid: 'ag-insp', agid: 'a1', name: 'Kofi Asare', sub: 'Field inspector', ini: 'KA' },
    'admin': { role: 'admin', name: 'SiteProve operations', sub: 'Administrator', ini: 'SP' },
    'assembly': { role: 'admin', name: 'Assembly officer (sample)', sub: 'Assembly desk', ini: 'AS', desk: true }
  };
  Object.keys(ACCOUNTS).forEach(k => { ACCOUNTS[k].key = k; });
  function portalHash(u) { return !u ? '#signin' : u.role === 'pro' ? '#portal-pro' : u.role === 'vendor' ? '#portal-vendor' : u.role === 'supplier' ? '#supply' : u.role === 'public' ? '#me' : u.role === 'agency' ? '#agency' : u.role === 'agent' ? '#agent' : u.desk ? '#desk' : '#admin'; }

  // Top bar: sign in / join, or who is signed in.
  V.signinArea = function () {
    const u = STATE.user;
    if (!u) return '<a class="btn sm" href="#signin">Sign in</a><a class="btn sm primary" href="#join" aria-label="Join as a professional or vendor"><span class="lbl-long">Join as a professional or vendor</span><span class="lbl-short">Join</span></a>';
    return `<a class="who ${u.role === 'admin' ? 'admin' : ''}" href="${portalHash(u)}" title="Open my portal" aria-label="Open my portal: ${esc(u.name)}"><i>${esc(u.ini)}</i><span class="who-name">${esc(u.name)}</span></a><button class="btn sm" data-act="signout">Sign out</button>`;
  };
  ACT.signout = () => { STATE.user = null; location.hash = 'home'; window.BC_APP.render(); U.toast('Signed out.'); };
  ACT.signas = el => { STATE.user = ACCOUNTS[el.dataset.acc]; audit('Signed in (demo)'); location.hash = portalHash(STATE.user).slice(1); };

  // ---------- Sign in ----------
  V.signin = function () {
    const WAYS = [
      { k: 'public', tag: 'Public', title: 'Anyone', line: 'Look up a site, follow it, report a concern.', img: 'lib/tower', pts: ['Explore the map', 'Follow a site on WhatsApp', 'Report a concern', 'Ask for private records'],
        accs: [['link', '#explore', 'Continue without an account', 'No sign-in needed'], ['public-owner', '', 'Akosua Owusu', 'Home owner, free'], ['public-prem', '', 'Yaw Darko', 'Premium client']] },
      { k: 'pro', tag: 'Professional', title: 'Engineers, architects, builders', line: 'Sign off stages, run your sites, buy materials.', img: 'lib/apartments', pts: ['Licence checked once', 'Sign-offs and your projects', 'Buy materials near the site'],
        accs: [['pro-eng', '', 'Ing. Efua Mensah', 'Engineer, on her own'], ['pro-arc', '', 'Ama Owusu-Ansah', 'Architect'], ['ven-solid', '', 'Solid Rock Builders Ltd', 'Construction company'], ['ven-volta', '', 'Volta Line Electricals', 'Electrical team']] },
      { k: 'vendor', tag: 'Vendor', title: 'Material sellers', line: 'Stock, orders and invoices tied to sites.', img: 'lib/warehouse', pts: ['A private space for stock and staff', 'Orders paid by Mobile Money', 'Every invoice tied to a site'],
        accs: [['sup-kpone', '', 'Kpone Building Supplies', 'Wholesaler'], ['sup-elh', '', 'East Legon Hardware', 'Small shop'], ['sup-volta', '', 'Volta Steel', 'Producer'], ['link', '#vendors', 'What a vendor needs to join', 'Requirements']] },
      { k: 'admin', tag: 'Administration 1', title: 'SiteProve staff', line: 'Approve sign-ups, run cases, release payments.', img: 'lib/aerial', pts: ['Approve sign-ups', 'Run report cases', 'Release or refund payments', 'Audit log of every action'],
        accs: [['admin', '', 'SiteProve administrator', 'Operations']] },
      { k: 'agency', tag: 'Administration 2', title: 'Agencies and agents', line: 'Take jobs, send agents, issue notices.', img: 'lib/road', pts: ['Jobs sent by SiteProve', 'Send your own agents', 'Notices and levies at the desk'],
        accs: [['agency-insp', '', 'Assembly building inspectorate', 'Agency'], ['agency-drone', '', 'SkyMap Drone Services', 'Drone partner'], ['agent-kofi', '', 'Kofi Asare', 'Field agent'], ['assembly', '', 'Assembly officer', 'District desk']] }
    ];
    const open = STATE.wayOpen || '';
    const acc = a => a[0] === 'link'
      ? `<a class="way-acc quiet" href="${a[1]}"><b>${esc(a[2])}</b><span>${esc(a[3])}</span></a>`
      : `<button class="way-acc" data-act="signas" data-acc="${a[0]}"><b>${esc(a[2])}</b><span>${esc(a[3])}</span></button>`;
    const html = `
      <div class="ways-head"><h1>Sign in</h1><p>Pick who you are. <span class="chip-sample">Demo accounts</span></p></div>
      <div class="ways${open ? ' has-open' : ''}" data-ways>
        ${WAYS.map((w, i) => `<article class="way${open === w.k ? ' open' : ''}" data-k="${w.k}" style="--i:${i}">
          <img src="img/${w.img}.webp" alt="" loading="lazy" decoding="async">
          <button type="button" class="way-head" data-act="wayopen" data-k="${w.k}" aria-expanded="${open === w.k}">
            <span class="way-tag">${esc(w.tag)}</span>
            <span class="way-title">${esc(w.title)}</span>
            <span class="way-line">${esc(w.line)}</span>
          </button>
          <div class="way-body" ${open === w.k ? '' : 'inert'}>
            <ul class="way-pts">${w.pts.map(x => '<li>' + esc(x) + '</li>').join('')}</ul>
            <div class="way-accs">${w.accs.map(acc).join('')}</div>
            <button type="button" class="way-back" data-act="wayopen" data-k="">All ways in</button>
          </div>
        </article>`).join('')}
      </div>
      <p class="ways-foot small muted">Live version: sign in with your phone number and a one-time code. Pictures are AI illustrations. <a href="#join">Join as a professional or vendor</a></p>`;
    return { title: 'Sign in', nav: 'signin', html };
  };
  ACT.wayopen = el => {
    const box = el.closest('[data-ways]'); const k = el.dataset.k;
    const cur = STATE.wayOpen || '';
    STATE.wayOpen = k && k !== cur ? k : '';
    const ways = [...box.querySelectorAll('.way')];
    const first = new Map(ways.map(w => [w, w.getBoundingClientRect()]));
    box.classList.toggle('has-open', !!STATE.wayOpen);
    ways.forEach(w => {
      const on = w.dataset.k === STATE.wayOpen;
      w.classList.toggle('open', on);
      w.querySelector('.way-head').setAttribute('aria-expanded', String(on));
      const body = w.querySelector('.way-body'); if (on) body.removeAttribute('inert'); else body.setAttribute('inert', '');
    });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) ways.forEach(w => {
      const a = w.getBoundingClientRect(), b = first.get(w);
      if (Math.abs(a.left - b.left) > 1) w.animate([{ transform: `translateX(${b.left - a.left}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
    const o = box.querySelector('.way.open .way-accs > *'); if (o) setTimeout(() => o.focus({ preventScroll: true }), 380);
  };

  // ---------- Join wizard ----------
  const PRO_TYPES = [['Architect', 'Architects Registration Council'], ['Structural or civil engineer', 'Ghana Institution of Engineering'], ['Quantity surveyor', 'Ghana Institution of Surveyors'], ['Land surveyor', 'Ghana Institution of Surveyors'], ['Electrical wiring professional', 'Energy Commission'], ['Building inspector', 'Assembly or professional body']];
  const VEN_TYPES = [['Construction company or contractor', 'Builds whole projects'], ['Specialist team', 'Electrical, plumbing, roofing, steel fixing, tiling'], ['Testing laboratory', 'Concrete, blocks, rods, soil'], ['Drone or survey operator', 'Aerial surveys and mapping'], ['Equipment hire', 'Props, scaffolding, mixers, cranes']];
  const SUP_TYPES = [['Retail shop', 'Sells to builders and owners over the counter'], ['Wholesaler or depot', 'Sells in bulk to shops and contractors'], ['Manufacturer or producer', 'Makes rods, cement, cables, roofing, blocks or tiles. Needs a Ghana Standards Authority product certificate'], ['Quarry or sand winner', 'Stones, chippings, quarry dust, sand. Needs a Minerals Commission lease or permit and an EPA permit'], ['Importer', 'Brings products in through the port'], ['Haulage and logistics', 'Delivers materials to sites in tippers and trucks']];
  const STEPS_ALL = { pro: ['Who you are', 'Alone or a team', 'Details and proof', 'Your team', 'Current projects', 'Check and send'], supplier: ['Kind of business', 'Size and staff', 'Business documents', 'Your staff', 'Products and makers', 'Check and send'] };
  let STEPS = STEPS_ALL.pro;
  const typesFor = t => t === 'supplier' ? SUP_TYPES : PRO_TYPES.concat(VEN_TYPES);
  function J() { const j = STATE.join || (STATE.join = { step: 0, track: 'pro', type: PRO_TYPES[1][0], mode: 'individual', members: [{ name: '', role: '', cert: '' }], projects: [], products: [] }); j.products = j.products || []; return j; }
  function save() {
    const j = J();
    document.querySelectorAll('[data-j]').forEach(el => { j[el.dataset.j] = el.type === 'checkbox' ? el.checked : el.value; });
    document.querySelectorAll('[data-jm]').forEach(el => { const [i, k] = el.dataset.jm.split(':'); if (j.members[+i]) j.members[+i][k] = el.value; });
  }
  V.join = function () {
    const j = J(), st = j.step;
    STEPS = j.track === 'supplier' ? STEPS_ALL.supplier : STEPS_ALL.pro;
    const SUPD = window.BC_SUPPLY_DATA;
    let body = '';
    if (st === 0) {
      body = `<div class="tabs" role="group" aria-label="Track"><button data-act="jtrack" data-t="pro" aria-pressed="${j.track !== 'supplier'}">Professional</button><button data-act="jtrack" data-t="supplier" aria-pressed="${j.track === 'supplier'}">Vendor (sells materials)</button></div>
        <p class="small muted">${j.track === 'supplier' ? 'Approved sellers of building materials: shops, wholesalers, depots, producers, quarries and importers, small or large. You get a private workspace for stock, staff, sales, payments and deliveries.' : 'People and companies who design, build, check and install. Join on your own, or as a company or team.'}</p>
        <div class="choice">${typesFor(j.track).map(([t, d], i) => `<label for="jt${i}"><input id="jt${i}" type="radio" name="jt" value="${esc(t)}" data-change="jtype" ${j.type === t ? 'checked' : ''}><b>${esc(t)}</b><span>${esc(PRO_TYPES.some(x => x[0] === t) ? 'Licence from: ' + d : d)}</span></label>`).join('')}</div>
        ${j.track === 'supplier' && V.vendorRequirements ? V.vendorRequirements(true) : ''}`;
    } else if (st === 1 && j.track === 'supplier') {
      body = `<div class="choice">${['Small business', 'Medium business', 'Large business'].map((z, i) => `<label for="jz${i}"><input id="jz${i}" type="radio" name="jz" value="${z}" data-change="jsize" ${(j.size || 'Small business') === z ? 'checked' : ''}><b>${z}</b><span>${['Up to 10 staff, one shop', '10 to 50 staff, a yard or warehouse', 'More than 50 staff or several branches'][i]}</span></label>`).join('')}</div>
        <label class="field" for="jtn">Business name, as registered<input id="jtn" type="text" data-j="teamName" value="${esc(j.teamName || '')}" placeholder="For example Kpone Building Supplies"></label>
        <p class="small muted">The workspace is the same for every size: a small shop uses fewer parts of it.</p>`;
    } else if (st === 2 && j.track === 'supplier') {
      body = `<div class="form-grid">
        <label class="field" for="jn">Owner or manager's full name<input id="jn" type="text" data-j="name" value="${esc(j.name || '')}"></label>
        <label class="field" for="jg">Ghana Card number<input id="jg" type="text" data-j="card" value="${esc(j.card || '')}" placeholder="GHA-000000000-0"></label>
        <label class="field" for="jr">Registration number (Office of the Registrar of Companies)<input id="jr" type="text" data-j="reg" value="${esc(j.reg || '')}"></label>
        <label class="field" for="jtin">Tax number (TIN or Ghana Card PIN)<input id="jtin" type="text" data-j="tin" value="${esc(j.tin || '')}"></label>
        <label class="field" for="jvat">VAT<select id="jvat" data-j="vat"><option ${j.vat === 'VAT registered, using E-VAT' ? 'selected' : ''}>VAT registered, using E-VAT</option><option ${j.vat === 'VAT registered, not yet on E-VAT' ? 'selected' : ''}>VAT registered, not yet on E-VAT</option><option ${j.vat === 'Not VAT registered' ? 'selected' : ''}>Not VAT registered</option></select></label>
        <label class="field" for="ja">Shop or warehouse location<input id="ja" type="text" data-j="area" value="${esc(j.area || '')}" placeholder="Area and GhanaPost GPS address"></label>
        <label class="field" for="jp">Phone (WhatsApp)<input id="jp" type="text" data-j="phone" value="${esc(j.phone || '')}" placeholder="+233"></label>
        </div>
        <div class="grid g3">
          ${U.uploader({ id: 'j-lic', label: 'Certificate of registration or incorporation', hint: 'Photograph it or choose the file', kind: 'image', accept: 'image/*,.pdf', multiple: false })}
          ${U.uploader({ id: 'j-card', label: 'Owner\'s Ghana Card, front', kind: 'image', multiple: false })}
          ${U.uploader({ id: 'j-self', label: 'Photo of the shop or warehouse front', hint: 'Taken there: its GPS sets your pin on the map', kind: 'image', multiple: false })}
        </div>
        ${/Manufacturer|Importer/.test(j.type) ? U.uploader({ id: 'j-gsa', label: 'Ghana Standards Authority product certificate', hint: 'Needed before your products can be sold through SiteProve', kind: 'image', accept: 'image/*,.pdf', multiple: false }) : ''}`;
    } else if (st === 3 && j.track === 'supplier') {
      body = `<p class="small">Add your staff. Mark who holds a certificate (forklift, driver's licence, stores, electrical). You record who is at work each morning in your workspace.</p>
        <div class="stack">${j.members.map((m, i) => `<div class="teamrow"><label class="field" for="mn${i}">Name<input id="mn${i}" type="text" data-jm="${i}:name" value="${esc(m.name)}"></label><label class="field" for="mr${i}">Role<input id="mr${i}" type="text" data-jm="${i}:role" value="${esc(m.role)}" placeholder="For example storekeeper"></label><label class="field" for="mc${i}">Certificate (optional)<input id="mc${i}" type="text" data-jm="${i}:cert" value="${esc(m.cert)}"></label><button class="btn sm danger" data-act="jdel" data-i="${i}" aria-label="Remove member">Remove</button></div>`).join('')}</div>
        <button class="btn sm" data-act="jadd">Add a staff member</button>`;
    } else if (st === 4 && j.track === 'supplier') {
      body = `<p class="small">What do you sell, and who makes it? Products from a maker without a valid certificate cannot be invoiced through SiteProve.</p>
        <div class="row"><select id="jpp" aria-label="Product" style="flex:1">${SUPD.PRODUCTS.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select><select id="jpm" aria-label="Maker" style="flex:1">${SUPD.MAKERS.map(m => `<option value="${m.id}">${esc(m.name)}${m.cert.status !== 'valid' ? ' (certificate expired)' : ''}</option>`).join('')}<option value="other">Other maker</option></select><button class="btn" data-act="jprod">Add</button></div>
        <ul class="items">${j.products.map((x, i) => { const m = SUPD.MAKERS.find(k => k.id === x.maker); return `<li><span><b>${esc(SUPD.PRODUCTS.find(p => p.id === x.pid).name)}</b><div class="small muted">${esc(m ? m.name : 'Other maker: upload their certificate later')}</div></span><span class="row">${!m ? chip('pending', 'Certificate needed') : m.cert.status !== 'valid' ? chip('failed', 'Maker certificate expired') : !m.products.includes(x.pid) ? chip('pending', 'Maker does not list this item') : chip('verified', 'Certified maker')}<button class="btn sm danger" data-act="jproddel" data-i="${i}">Remove</button></span></li>`; }).join('') || '<li class="muted small">No products added yet.</li>'}</ul>`;
    } else if (st === 1) {
      body = `<div class="choice"><label for="jm1"><input id="jm1" type="radio" name="jm" value="individual" data-change="jmode" ${j.mode === 'individual' ? 'checked' : ''}><b>On my own</b><span>Just me, with my own licence or business.</span></label>
        <label for="jm2"><input id="jm2" type="radio" name="jm" value="team" data-change="jmode" ${j.mode === 'team' ? 'checked' : ''}><b>As a company or team</b><span>I lead a company or team. Not everyone needs a certificate: my certification can cover members who work under me, where the rules allow.</span></label></div>
        ${j.mode === 'team' ? `<label class="field" for="jtn">Team or company name<input id="jtn" type="text" data-j="teamName" value="${esc(j.teamName || '')}" placeholder="For example Volta Line Electricals"></label>` : ''}`;
    } else if (st === 2) {
      const body0 = (PRO_TYPES.find(t => t[0] === j.type) || [])[1] || '';
      body = `<div class="form-grid">
        <label class="field" for="jn">${j.track === 'vendor' && j.mode === 'team' ? 'Leader\'s full name' : 'Full name'}<input id="jn" type="text" data-j="name" value="${esc(j.name || '')}"></label>
        <label class="field" for="jg">Ghana Card number<input id="jg" type="text" data-j="card" value="${esc(j.card || '')}" placeholder="GHA-000000000-0"></label>
        <label class="field" for="jp">Phone (WhatsApp)<input id="jp" type="text" data-j="phone" value="${esc(j.phone || '')}" placeholder="+233"></label>
        <label class="field" for="ja">Area you work in<input id="ja" type="text" data-j="area" value="${esc(j.area || '')}" placeholder="For example Adenta and Madina"></label>
        ${j.track === 'pro' ? `<label class="field" for="jl">Licence or registration number<input id="jl" type="text" data-j="licence" value="${esc(j.licence || '')}"></label><label class="field" for="jb">Issued by<input id="jb" type="text" data-j="body" value="${esc(j.body || body0)}"></label>`
          : `<label class="field" for="jr">Business registration number<input id="jr" type="text" data-j="reg" value="${esc(j.reg || '')}"></label><label class="field" for="jl2">Leader's licence or trade certificate (if any)<input id="jl2" type="text" data-j="licence" value="${esc(j.licence || '')}"></label>`}
        </div>
        <div class="grid g3">
          ${U.uploader({ id: 'j-lic', label: j.track === 'pro' ? 'Licence certificate' : 'Business registration', hint: 'Photograph it or choose the file', kind: 'image', accept: 'image/*,.pdf', multiple: false })}
          ${U.uploader({ id: 'j-card', label: 'Ghana Card, front', kind: 'image', multiple: false })}
          ${U.uploader({ id: 'j-self', label: 'Selfie for the ID match', kind: 'image', multiple: false })}
        </div>`;
    } else if (st === 3) {
      body = j.mode !== 'team' ? '<p class="muted">You are joining on your own. Skip this step, or go back and choose "As a team".</p>' : `
        <p class="small">Add everyone who will work on SiteProve projects. Members without their own certificate are recorded as working under your certification.</p>
        <div class="stack">${j.members.map((m, i) => `<div class="teamrow"><label class="field" for="mn${i}">Name<input id="mn${i}" type="text" data-jm="${i}:name" value="${esc(m.name)}"></label><label class="field" for="mr${i}">Role<input id="mr${i}" type="text" data-jm="${i}:role" value="${esc(m.role)}" placeholder="For example apprentice electrician"></label><label class="field" for="mc${i}">Own certificate number (optional)<input id="mc${i}" type="text" data-jm="${i}:cert" value="${esc(m.cert)}"></label><button class="btn sm danger" data-act="jdel" data-i="${i}" aria-label="Remove member">Remove</button></div>`).join('')}</div>
        <button class="btn sm" data-act="jadd">Add a member</button>
        <p class="small muted">${j.members.filter(m => m.cert).length} of ${j.members.length} members have their own certificate. The rest work under the leader.</p>`;
    } else if (st === 4) {
      const mine = j.projects;
      body = `<p class="small">Which projects are you working on now? The project owner confirms before your name shows on the record.</p>
        <div class="row"><input id="jpc" type="text" placeholder="Project code from the site board, e.g. SP-ACC-0151" style="flex:1" aria-label="Project code"><select id="jpr" aria-label="Your role"><option>Main contractor</option><option>Structural engineer</option><option>Architect</option><option>Electrical works</option><option>Plumbing works</option><option>Supplier</option><option>Testing</option></select><button class="btn" data-act="jproj">Add</button></div>
        <ul class="items">${mine.map((x, i) => `<li><span><b>${esc(project(x.code).name)}</b><div class="small muted">${x.code} · ${esc(x.role)}</div></span><button class="btn sm danger" data-act="jprojdel" data-i="${i}">Remove</button></li>`).join('') || '<li class="muted small">No projects added. You can add them later.</li>'}</ul>`;
    } else {
      body = `<dl class="small" style="display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:0">
        <dt class="muted">Joining as</dt><dd style="margin:0">${j.track === 'pro' ? 'Professional' : j.track === 'supplier' ? 'Vendor' : 'Professional company'}: ${esc(j.type)}${j.track === 'supplier' ? ', ' + esc(j.size || 'Small business') : ''}</dd>
        <dt class="muted">How</dt><dd style="margin:0">${j.mode === 'team' ? 'Team: ' + esc(j.teamName || '(no name)') + ', ' + j.members.filter(m => m.name).length + ' members' : 'On my own'}</dd>
        <dt class="muted">Name</dt><dd style="margin:0">${esc(j.name || 'Not given')}</dd><dt class="muted">Ghana Card</dt><dd style="margin:0">${esc(j.card || 'Not given')}</dd>
        <dt class="muted">Licence</dt><dd style="margin:0">${esc(j.licence || 'Not given')}${j.body ? ', ' + esc(j.body) : ''}</dd>
        <dt class="muted">Documents</dt><dd style="margin:0">${['j-lic', 'j-card', 'j-self'].map(k => U.picked(k).length ? '✓ ' + U.picked(k)[0].name : '').filter(Boolean).join(', ') || 'None yet'}</dd>
        ${j.track === 'supplier' ? `<dt class="muted">Products</dt><dd style="margin:0">${j.products.map(x => esc(SUPD.PRODUCTS.find(p => p.id === x.pid).name)).join(', ') || 'None yet'}</dd><dt class="muted">Tax and VAT</dt><dd style="margin:0">${esc(j.tin || 'No tax number')} · ${esc(j.vat || 'VAT registered, using E-VAT')}</dd>` : `<dt class="muted">Projects</dt><dd style="margin:0">${j.projects.map(x => x.code).join(', ') || 'None yet'}</dd>`}</dl>
        <p class="small muted">SiteProve checks your Ghana Card and licence with the issuing body. Usually within 2 working days. You can use your portal while it is pending, but you cannot sign anything yet.</p>`;
    }
    const html = `
      <div class="pagehead"><div><h1>Join SiteProve</h1><p>Professionals (people and companies who design, build, check and install) and vendors (approved sellers of building materials). Come alone or bring your team.</p></div></div>
      <section class="panel stack">
        <div class="steps">${STEPS.map((s, i) => `<span class="${i === st ? 'on' : i < st ? 'done' : ''}">${s}</span>`).join('')}</div>
        <h2>${STEPS[st]}</h2>
        ${body}
        <div class="row spread"><button class="btn" data-act="jback" ${st === 0 ? 'disabled' : ''}>Back</button>${st < 5 ? '<button class="btn primary" data-act="jnext">Continue</button>' : '<button class="btn good" data-act="jsend">Send for checking</button>'}</div>
      </section>`;
    return { title: 'Join SiteProve', nav: 'join', html };
  };
  ACT.jtrack = el => { save(); const j = J(); j.track = el.dataset.t; j.type = typesFor(j.track)[j.track === 'supplier' ? 0 : 1][0]; j.mode = j.track === 'supplier' ? 'team' : 'individual'; window.BC_APP.render(); };
  CH.jsize = el => { J().size = el.value; };
  ACT.jprod = () => { save(); J().products.push({ pid: document.getElementById('jpp').value, maker: document.getElementById('jpm').value }); window.BC_APP.render(); };
  ACT.jproddel = el => { J().products.splice(+el.dataset.i, 1); window.BC_APP.render(); };
  CH.jtype = el => { const j = J(); j.type = el.value; if (j.track !== 'supplier') { const co = VEN_TYPES.some(t => t[0] === el.value); j.track = co ? 'vendor' : 'pro'; if (co) j.mode = 'team'; } };
  CH.jmode = el => { save(); J().mode = el.value; window.BC_APP.render(); };
  ACT.jnext = () => { save(); const j = J(); if (j.step === 2 && !j.name) { U.toast('Enter your full name to continue.'); return; } j.step = Math.min(5, j.step + (j.step === 2 && j.mode !== 'team' ? 2 : 1)); window.BC_APP.render(); };
  ACT.jback = () => { save(); const j = J(); j.step = Math.max(0, j.step - (j.step === 4 && j.mode !== 'team' ? 2 : 1)); window.BC_APP.render(); };
  ACT.jadd = () => { save(); J().members.push({ name: '', role: '', cert: '' }); window.BC_APP.render(); };
  ACT.jdel = el => { save(); J().members.splice(+el.dataset.i, 1); window.BC_APP.render(); };
  ACT.jproj = () => { const c = (document.getElementById('jpc').value || '').trim().toUpperCase(); if (!project(c)) { U.toast('No project with code ' + (c || '(empty)') + '. Check the site board.'); return; } save(); J().projects.push({ code: c, role: document.getElementById('jpr').value }); window.BC_APP.render(); };
  ACT.jprojdel = el => { J().projects.splice(+el.dataset.i, 1); window.BC_APP.render(); };
  ACT.jsend = () => {
    const j = J();
    const name = j.mode === 'team' && j.teamName ? j.teamName : j.name;
    const sup = j.track === 'supplier';
    STATE.signups.unshift({ id: 's' + Date.now(), kind: j.track === 'pro' ? 'Professional' : sup ? 'Vendor (materials)' : 'Professional company', name, what: j.type + (sup ? ', ' + (j.size || 'Small business') + ', ' + j.products.length + ' products' : j.mode === 'team' ? ', team of ' + j.members.filter(m => m.name).length : ', individual'), docs: ['j-lic', 'j-card', 'j-self', 'j-gsa'].filter(k => U.picked(k).length).map(k => ({ 'j-lic': sup ? 'Business registration' : 'Licence or registration', 'j-card': 'Ghana Card', 'j-self': sup ? 'Shop photo' : 'Selfie', 'j-gsa': 'GSA product certificate' }[k])), date: TODAY, team: j.members.filter(m => m.name).length, status: 'Waiting', fresh: true });
    audit('New sign-up: ' + name);
    const lbl = { 'j-lic': sup ? 'Business registration' : j.track === 'pro' ? 'Licence certificate' : 'Business registration', 'j-card': 'Ghana Card', 'j-self': sup ? 'Shop photo' : 'Selfie', 'j-gsa': 'GSA product certificate' };
    const thumbs = {}, docs = {};
    ['j-lic', 'j-card', 'j-self', 'j-gsa'].forEach(k => { const f = (STATE.picked && STATE.picked[k]) || []; if (f.length) { docs[lbl[k]] = true; if (f[0].thumb) thumbs[lbl[k]] = f[0].thumb; } });
    STATE.signups[0].detail = Object.assign(JSON.parse(JSON.stringify(j)), { docs }); STATE.signups[0].thumbs = thumbs;
    ['j-lic', 'j-card', 'j-self', 'j-gsa'].forEach(U.clearPicked);
    STATE.join = null;
    U.modal(`<h3>Sent for checking</h3><p>Thank you, ${esc(name)}. Your application is in the SiteProve verification queue. You will get a WhatsApp message when it is approved.</p><p class="small muted">To see what the administrator sees, sign in as the demo administrator.</p><div class="row spread"><a class="btn" href="#home" data-act="closemodal">Back to the start</a><button class="btn primary" data-act="signas" data-acc="admin">Open admin as demo</button></div>`);
  };

  // ---------- Professional portal ----------
  V.portalPro = function () {
    const u = STATE.user;
    if (!u || u.role !== 'pro') return gate('professional', 'pro-eng');
    const me = pro(u.pid);
    const recs = D.PROJECTS.map(record);
    const mine = recs.filter(r => Object.values(r.p.team).includes(me.id));
    const avg = mine.length ? Math.round(mine.reduce((a, r) => a + r.sc.pct, 0) / mine.length) : 0;
    const qn = D.MATERIALS.filter(m => m.status === 'pending').length + STATE.queue.filter(q => !q.done).length;
    // open jobs: multi-storey projects with no engineer, and missing inspections on projects of mine
    let jobs = recs.filter(r => !r.p.team.engineer && r.p.floors > 1 && r.p.stageNow !== 'complete').map(r => ({ r, what: 'Panel engineer needed: no structural engineer on a ' + r.p.floors + '-storey building', fee: 600 }));
    recs.filter(r => r.p.nearDone && r.sc.pct < 50).forEach(r => jobs.push({ r, what: 'Remote check ordered by the assembly: near completion, ' + r.sc.pct + '% certified', fee: 250 }));
    if (STATE.you) jobs.forEach(j => { j.km = S.distanceKm(STATE.you, j.r.p); });
    jobs.sort((a, b) => (a.km || 0) - (b.km || 0));
    const isEng = /engineer/i.test(me.role);
    const html = `
      <div class="portal-head"><span class="avatar">${esc(u.ini)}</span><div><div class="small muted">Professional portal · ${esc(me.role)}</div><h1>${esc(me.name)}</h1><p class="small">${esc(me.firm)} · <span class="code">${esc(me.reg)}</span> · ${esc(me.body)} ${chip('verified', 'Licence verified')}</p></div>
        <div class="row" style="margin-left:auto"><label class="row small" for="avail"><input id="avail" type="checkbox" ${STATE.available !== false ? 'checked' : ''} data-change="avail"> Available for new jobs</label><a class="btn" href="#materials">Find materials near me</a><a class="btn" href="#pro-${me.id}">My public profile</a></div></div>
      ${V.engineerCases ? V.engineerCases(me.id) : ''}
      ${V.buyPanel ? V.buyPanel(me.name, true) : ''}
      <div class="kpis">
        ${isEng ? `<a class="kpi" href="#review" style="text-decoration:none;color:inherit"><b>${qn}</b><span>Waiting for my review</span></a>` : ''}
        <div class="kpi"><b>${mine.length}</b><span>My projects</span></div>
        <div class="kpi"><b>${avg}%</b><span>Average score of my projects</span></div>
        <div class="kpi"><b>GH¢${(mine.length * 600).toLocaleString('en-GB')}</b><span>Fees this year (sample)</span></div>
      </div>
      <div class="grid g-side">
        <section class="panel stack">
          <div class="panel-head"><h2>Work near you</h2><span class="small muted">${STATE.you ? 'Closest first from ' + esc(STATE.youPlace || STATE.you.label) : 'Share your location to sort by distance'}</span></div>
          ${G.streetMap(jobs.map(j => j.r), { id: 'projobs', you: STATE.you, radiusKm: STATE.you ? 5 : 0, height: 340, pick: true })}
          <ul class="items">${jobs.map(j => { const taken = STATE.jobsTaken[j.r.p.id]; return `<li><span><b>${esc(j.r.p.name)}, ${esc(j.r.p.area)}</b><div class="small muted">${esc(j.what)}${j.km != null ? ' · ' + (j.km < 1 ? Math.round(j.km * 1000) + ' m' : j.km.toFixed(1) + ' km') : ''}</div></span><span class="row">${taken ? chip('verified', 'Accepted') : (STATE.jobsPassed || {})[j.r.p.id] ? chip('upcoming', 'Passed to ' + STATE.jobsPassed[j.r.p.id].to) : `<button class="btn sm primary" data-act="takejob" data-id="${j.r.p.id}">Accept · GH¢${j.fee}</button><button class="btn sm quiet" data-act="passjob" data-id="${j.r.p.id}">Not for me</button>`}</span></li>`; }).join('') || '<li class="muted">No open jobs.</li>'}</ul>
          <p class="small muted">An unanswered job moves to the next nearest engineer after 24 hours. After 3 days the assembly assigns a panel engineer.</p>
        </section>
        <aside class="stack">
          <section class="panel stack"><h3>Share my location</h3><p class="small muted">So the system can send you the nearest jobs and owners can see you are close by.</p>
            ${U.uploader({ id: 'proloc', label: 'Photo where you are', kind: 'image', change: 'exlocfile', multiple: false })}
            <div class="chips">${D.AREAS.slice(0, 6).map((a, i) => `<button data-act="exarea" data-i="${i}">${esc(a.name)}</button>`).join('')}</div></section>
          ${isEng ? `<section class="panel"><h3>Sign-off queue</h3><p class="small">${qn} items with evidence waiting for you.</p><a class="btn primary" href="#review">Open review queue</a></section>` : ''}
          <section class="panel"><h3>My team</h3><ul class="items"><li><span><b>${esc(me.name)}</b><div class="small muted">Leader, licensed</div></span>${chip('verified', 'Licensed')}</li><li><span><b>2 graduate engineers</b><div class="small muted">Work under the leader's licence</div></span>${chip('upcoming', 'Covered')}</li></ul></section>
        </aside>
      </div>
      <section class="panel"><h2>My projects</h2><div class="tablewrap"><table><thead><tr><th>Project</th><th>My role</th><th>Stage</th><th class="n">Certified</th><th>Level</th></tr></thead><tbody>
        ${mine.map(r => `<tr class="click" data-act="openproject" data-id="${r.p.id}" tabindex="0"><td><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · <span class="code">${r.p.id}</span></div></td><td>${esc(Object.entries(r.p.team).find(([, v]) => v === me.id)[0].replace(/^./, c => c.toUpperCase()))}</td><td>${esc((r.stages.find(s => s.state === 'current') || {}).name || 'Complete')}</td><td class="n num"><b>${r.sc.pct}%</b></td><td>${levelChip(r.sc.level)}</td></tr>`).join('')}
      </tbody></table></div></section>`;
    return { title: 'Professional portal', nav: 'portal', html };
  };
  CH.avail = el => { STATE.available = el.checked; U.toast(el.checked ? 'You are shown as available.' : 'You are hidden from new job offers.'); };
  ACT.takejob = el => { STATE.jobsTaken[el.dataset.id] = true; audit('Accepted job on ' + el.dataset.id); U.toast('Job accepted. The owner and the project manager have been told.'); window.BC_APP.render(); };

  function gate(kind, acc) {
    return { title: 'Sign in', nav: 'signin', html: `<section class="panel stack" style="max-width:560px"><h1>Sign in needed</h1><p class="muted">This page is for ${kind}s.</p><div class="row"><button class="btn primary" data-act="signas" data-acc="${acc}">Continue as the demo ${kind}</button><a class="btn" href="#signin">Other ways in</a></div></section>` };
  }

  // ---------- Vendor portal ----------
  V.portalVendor = function () {
    const u = STATE.user;
    if (!u || u.role !== 'vendor') return gate('vendor', 'ven-solid');
    const v = D.VENDORS.find(x => x.id === u.vid);
    const recs = D.PROJECTS.map(record);
    const mine = v.pro ? recs.filter(r => r.p.team.contractor === v.pro) : recs.filter(r => r.p.team.electrician === 'pr-ele-2');
    const certified = v.team.filter(m => m.cert).length;
    const done = mine.filter(r => r.p.stageNow === 'complete').length;
    const avg = mine.length ? Math.round(mine.reduce((a, r) => a + r.sc.pct, 0) / mine.length) : 0;
    const html = `
      <div class="portal-head"><span class="avatar v">${esc(u.ini)}</span><div><div class="small muted">Professional portal · company · ${esc(v.kind)}</div><h1>${esc(v.name)}</h1><p class="small">${esc(v.area)} · on SiteProve since ${v.since} ${chip(v.status === 'Verified' ? 'verified' : 'pending', v.status)}</p></div><div class="row" style="margin-left:auto"><a class="btn primary" href="#team">Team and projects</a><a class="btn" href="#companies">Public listing</a></div></div>
      <div class="kpis"><div class="kpi"><b>${mine.length}</b><span>Projects on record</span></div><div class="kpi"><b>${avg}%</b><span>Average score</span></div><div class="kpi"><b>${done}</b><span>Completed</span></div><div class="kpi"><b>${v.requests.length}</b><span>New job requests</span></div></div>
      ${V.buyPanel ? V.buyPanel(v.name) : ''}
      <div class="grid g2">
        <section class="panel"><div class="panel-head"><h2>Job requests</h2><span class="small muted">From owners and contractors</span></div>
          <ul class="items">${v.requests.map((q, i) => `<li><span><b>${esc(q.what)}</b><div class="small muted">${esc(q.from)} · ${fmtDate(q.date)}</div></span><span>${STATE.quotes[v.id + i] ? chip('verified', 'Quote sent: GH¢' + STATE.quotes[v.id + i]) : `<button class="btn sm primary" data-act="quote" data-k="${v.id + i}">Send quote</button>`}</span></li>`).join('') || '<li class="muted">No requests right now.</li>'}</ul></section>
        <section class="panel"><div class="panel-head"><h2>Documents</h2><button class="btn sm" data-act="vdoc">Add a document</button></div>
          <ul class="items">${v.docs.map(d => `<li><span>${esc(d[0])}</span>${chip(d[1] === 'Verified' ? 'verified' : /Expires/.test(d[1]) ? 'pending' : 'upcoming', d[1])}</li>`).join('')}</ul></section>
      </div>
      <section class="panel"><div class="panel-head"><h2>Team</h2><span class="small muted">${certified} of ${v.team.length} with their own certificate; the rest work under the leader</span></div>
        <div class="bar" style="max-width:360px;margin-bottom:12px"><i class="g" style="width:${100 * certified / v.team.length}%"></i></div>
        <div class="tablewrap"><table><thead><tr><th>Name</th><th>Role</th><th>Certificate</th><th></th></tr></thead><tbody>${v.team.map(m => `<tr><td><b>${esc(m.name)}</b>${m.lead ? ' <span class="chip plain">Leader</span>' : ''}</td><td>${esc(m.role)}</td><td class="small">${m.cert ? esc(m.cert) : '<span class="muted">Works under the leader</span>'}</td><td>${m.cert ? chip('verified', 'On file') : chip('upcoming', 'Covered')}</td></tr>`).join('')}</tbody></table></div>
        <button class="btn sm" data-act="vmember" style="margin-top:10px">Add a team member</button></section>
      <section class="panel"><div class="panel-head"><h2>Projects we are working on</h2><div class="row"><input id="vp" type="text" placeholder="Add by project code" aria-label="Project code" style="width:200px"><button class="btn sm" data-act="vproj">Add</button></div></div>
        <div class="tablewrap"><table><thead><tr><th>Project</th><th>Stage</th><th class="n">Workers</th><th class="n">Certified</th><th></th></tr></thead><tbody>
        ${mine.map(r => `<tr><td><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · <span class="code">${r.p.id}</span></div></td><td>${esc((r.stages.find(s => s.state === 'current') || {}).name || 'Complete')}</td><td class="n num">${r.p.workers}</td><td class="n num"><b>${r.sc.pct}%</b></td><td>${r.p.id === 'SP-ACC-0151' ? '<a class="btn sm primary" href="#site-overview">Open site workspace</a>' : `<a class="btn sm" href="#p-${r.p.id}">Record</a>`}</td></tr>`).join('')}
        ${STATE.myProjects.filter(x => x.v === v.id).map(x => `<tr><td><b>${esc(project(x.code).name)}</b><div class="small muted code">${x.code}</div></td><td colspan="3">${chip('pending', 'Waiting for the owner to confirm')}</td><td></td></tr>`).join('')}
        </tbody></table></div></section>`;
    return { title: 'Company portal', nav: 'portal', html };
  };
  ACT.quote = el => {
    U.modal(`<h3>Send a quote</h3><label class="field" for="qa">Amount (GH¢)<input id="qa" type="number" value="450000"></label><label class="field" for="qn">Note<textarea id="qn">Price includes SiteProve stage inspections and the site board.</textarea></label>${U.uploader({ id: 'qdoc', label: 'Bill of quantities', hint: 'Optional', kind: 'any', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="quotego" data-k="${el.dataset.k}">Send quote</button></div>`);
  };
  ACT.quotego = el => { STATE.quotes[el.dataset.k] = (+document.getElementById('qa').value || 0).toLocaleString('en-GB'); U.closeModal(); audit('Quote sent'); U.toast('Quote sent through SiteProve (simulated).'); window.BC_APP.render(); };
  ACT.vdoc = () => { U.modal(`<h3>Add a document</h3><label class="field" for="vdn">Document<select id="vdn"><option>Tax clearance</option><option>Insurance certificate</option><option>Product certificate</option><option>Safety training record</option></select></label>${U.uploader({ id: 'vdf', label: 'The document', hint: 'Photograph it or choose the file', kind: 'image', accept: 'image/*,.pdf', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="vdocgo">Upload</button></div>`); };
  ACT.vdocgo = () => { const v = D.VENDORS.find(x => x.id === STATE.user.vid); v.docs.push([document.getElementById('vdn').value, 'Uploaded']); U.clearPicked('vdf'); U.closeModal(); audit('Document uploaded'); window.BC_APP.render(); };
  ACT.vmember = () => { U.modal(`<h3>Add a team member</h3><div class="form-grid"><label class="field" for="tmn">Name<input id="tmn" type="text"></label><label class="field" for="tmr">Role<input id="tmr" type="text"></label><label class="field" for="tmc">Own certificate (optional)<input id="tmc" type="text"></label></div>${U.uploader({ id: 'tmf', label: 'Certificate or Ghana Card', kind: 'image', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="vmembergo">Add</button></div>`); };
  ACT.vmembergo = () => { const n = document.getElementById('tmn').value.trim(); if (!n) { U.toast('Enter a name.'); return; } D.VENDORS.find(x => x.id === STATE.user.vid).team.push({ name: n, role: document.getElementById('tmr').value || 'Team member', cert: document.getElementById('tmc').value }); U.clearPicked('tmf'); U.closeModal(); audit('Team member added: ' + n); window.BC_APP.render(); };
  ACT.vproj = () => { const c = (document.getElementById('vp').value || '').trim().toUpperCase(); if (!project(c)) { U.toast('No project with code ' + (c || '(empty)') + '.'); return; } STATE.myProjects.push({ v: STATE.user.vid, code: c }); audit('Asked to join ' + c); U.toast('Sent to the owner of ' + c + ' to confirm.'); window.BC_APP.render(); };

  // ---------- Vendors directory ----------
  V.companies = function () {
    const html = `
      <div class="pagehead"><div><h1>Companies and teams</h1><p>Construction companies, specialist teams, labs and drone operators on SiteProve, with their documents, team and track record.</p></div><div class="row"><a class="btn" href="#pros">Professionals</a><a class="btn" href="#vendors">Material vendors</a><a class="btn" href="#workers">Certified workers</a><a class="btn primary" href="#join">Join</a></div></div>
      <section class="panel"><div class="tablewrap"><table><thead><tr><th>Vendor</th><th>Kind</th><th class="n">Team</th><th>Certified members</th><th>Status</th></tr></thead><tbody>
      ${D.VENDORS.map(v => { const c = v.team.filter(m => m.cert).length; return `<tr><td><b>${esc(v.name)}</b><div class="small muted">${esc(v.area)} · since ${v.since}</div></td><td>${esc(v.kind)}</td><td class="n num">${v.team.length}</td><td><div class="bar" style="width:120px"><i class="g" style="width:${100 * c / v.team.length}%"></i></div><span class="small muted">${c} of ${v.team.length}</span></td><td>${chip(v.status === 'Verified' ? 'verified' : 'pending', v.status)}</td></tr>`; }).join('')}
      </tbody></table></div></section>`;
    return { title: 'Companies and teams', nav: 'pros', html };
  };

  // ---------- Admin console ----------
  const TABS = [['overview', 'Overview'], ['verify', 'Verification'], ['reports', 'Reports'], ['requests', 'Data requests'], ['certs', 'Certificates'], ['supply', 'Vendors'], ['prices', 'Price watch'], ['agencies', 'Agencies'], ['money', 'Payments'], ['audit', 'Audit log']];
  V.admin = function () {
    const u = STATE.user;
    if (!u || u.role !== 'admin') return gate('administrator', 'admin');
    if (u.desk) return { title: 'Assembly desk', nav: 'portal', html: `<section class="panel stack" style="max-width:620px"><h1>This console is for SiteProve staff</h1><p>Assembly officers work from the assembly desk: alerts, remote checks, query and stop-work notices, levies.</p><div class="row"><a class="btn primary" href="#desk">Open the assembly desk</a></div></section>` };
    const tab = STATE.adminTab || 'overview';
    const recs = D.PROJECTS.map(record);
    const reports = STATE.reportsSeed.concat(STATE.reports.map(r => ({ ...r, status: r.status || 'New' })));
    const waiting = STATE.signups.filter(s => s.status === 'Waiting').length;
    const reqs = STATE.dataRequests.filter(r => /Waiting/.test(r.status)).length;
    if (V.syncCases) V.syncCases();
    const counts = { verify: waiting, reports: (STATE.cases || []).filter(c => c.status === 'New' || c.status === 'Report submitted').length, requests: reqs, money: V.deskCount ? V.deskCount() : 0, supply: window.BC_SUPPLY_DATA ? window.BC_SUPPLY_DATA.BATCH_ALERTS.length + window.BC_SUPPLY_DATA.MAKERS.filter(m => m.cert.status !== 'valid').length : 0 };
    let body = '';
    if (tab === 'overview') {
      const X = window.BC_XF, T = U.TODAY;
      const age = d => { const n = U.daysBetween ? U.daysBetween(d, T) : 0; return n > 3 ? 'old' : 'new'; };
      const q = [];
      STATE.signups.filter(s => s.status === 'Waiting').forEach(s => q.push({ type: 'signup', urg: age(s.date), title: s.name, sub: s.what || s.kind, date: s.date, act: `data-act="sview" data-id="${s.id}"`, cta: 'Review' }));
      (STATE.cases || []).filter(c => c.status !== 'Closed').forEach(c => q.push({ type: 'case', urg: c.priority === 'Urgent' ? 'urgent' : age(c.date), title: c.kind, sub: (project(c.project) || {}).name + ' · ' + c.status, date: c.date, act: `data-act="caseview" data-id="${c.id}"`, cta: 'Open case' }));
      STATE.dataRequests.filter(r => !/Released|Refused/.test(r.status)).forEach(r => q.push({ type: 'data', urg: age(r.date), title: r.who + ' asks for records', sub: r.project + ' · ' + r.status, date: r.date, act: 'data-act="atab" data-k="requests"', cta: 'Decide' }));
      const rel = counts.money || 0;
      if (rel) q.push({ type: 'money', urg: 'urgent', title: rel + ' payment' + (rel > 1 ? 's' : '') + ' waiting for release or refund', sub: 'Release and refund desk', date: T, act: 'data-act="atab" data-k="money"', cta: 'Open desk', w: rel });
      const order = { urgent: 0, old: 1, new: 2 };
      q.sort((a, b) => order[a.urg] - order[b.urg] || (a.date < b.date ? -1 : 1));
      const TYPES = [['case', 'Report cases', '#c25b43'], ['signup', 'Sign-ups', '#4f7795'], ['data', 'Data requests', '#8a8f5a'], ['money', 'Payments', '#d29d2b']];
      const LV = [['low', 'Under 50%', '#c25b43'], ['part', '50 to 79%', '#d29d2b'], ['high', '80 to 99%', '#4f7795'], ['full', 'Fully certified', '#4f8a68']];
      const areas = [...new Set(recs.map(r => r.p.area))].map(a => [a, recs.filter(r => r.p.area === a).length]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
      const URG = { urgent: 'Urgent', old: 'Over 3 days', new: 'This week' };
      body = `<div class="dash" data-xf="admin">
        <div class="dash-kpis">
          <div class="dk"><b class="num" data-xf-kpi="count" data-src="q">${q.length}</b><span>Need you</span></div>
          <div class="dk"><b class="num" data-xf-kpi="count" data-src="site">${recs.length}</b><span>Projects</span></div>
          <div class="dk"><b class="num" data-xf-kpi="avg:pct" data-src="site" data-suffix="%">0</b><span>Average certified</span></div>
          <div class="dk"><b class="num" data-xf-kpi="lt:pct,50" data-src="site">0</b><span>Under 50%</span></div>
          <div class="dk"><b class="num">${D.PROS.length + D.VENDORS.length}</b><span>Pros and vendors</span></div>
        </div>
        <div class="xf-active-bar light" data-xf-active data-hint="Select any part of a chart to filter. Esc clears."></div>
        <div class="dash-grid">
          <section class="dtile">
            <h3>What needs you</h3>
            ${X.donut({ src: 'q', dim: 'type', title: 'to do', cats: TYPES.map(([v, l, c]) => ({ v, label: l, color: c })) })}
            <h4 class="dtile-sub">How long it has waited</h4>
            ${X.bars({ src: 'q', dim: 'urg', title: 'Waiting time', color: '#15212c', cats: [['urgent', 'Urgent'], ['old', 'Over 3 days'], ['new', 'This week']].map(([v, l]) => ({ v, label: l })) })}
          </section>
          <section class="dtile dtile-q">
            <h3>Your queue</h3>
            <ol class="dq">${q.map(x => `<li class="dq-row" data-xf-row="q" data-f-type="${x.type}" data-f-urg="${x.urg}" ${x.w ? 'data-w="' + x.w + '"' : ''}>
                <span class="dq-dot t-${x.type}" aria-hidden="true"></span>
                <span class="dq-main"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></span>
                <span class="dq-urg u-${x.urg}">${URG[x.urg]}</span>
                <button class="btn sm" ${x.act}>${x.cta}</button>
              </li>`).join('')}</ol>
            <p class="muted small" data-xf-empty="q" hidden>Nothing waiting for this filter.</p>
          </section>
          <section class="dtile">
            <h3>Projects by level</h3>
            ${X.donut({ src: 'site', dim: 'level', title: 'projects', cats: LV.map(([v, l, c]) => ({ v, label: l, color: c })) })}
          </section>
          <section class="dtile dtile-q">
            <h3>Projects by area</h3>
            ${X.bars({ src: 'site', dim: 'area', title: 'Projects by area', color: '#4f7795', cats: areas.map(a => ({ v: a, label: a })) })}
            <ol class="dp">${recs.slice().sort((a, b) => a.sc.pct - b.sc.pct).map(r => `<li class="dp-row" data-xf-row="site" data-pct="${r.sc.pct}" data-f-level="${r.sc.level.key}" data-f-area="${esc(r.p.area)}"><a href="#p-${r.p.id}"><b>${esc(r.p.name)}</b><span class="code">${r.p.id}</span></a><span class="dp-bar" aria-hidden="true"><i style="transform:scaleX(${r.sc.pct / 100})"></i></span><b class="num">${r.sc.pct}%</b></li>`).join('')}</ol>
          </section>
        </div>
        <div class="grid g2 dash-low">
          <section class="dtile"><h3>From agencies and agents</h3><ul class="items">${(STATE.notes || []).slice(0, 4).map(n => `<li><span>${n.link ? `<a href="#" data-act="caseview" data-id="${n.link}">${esc(n.text)}</a>` : esc(n.text)}<div class="small muted">${esc(n.t)}</div></span></li>`).join('') || '<li class="muted small">None.</li>'}</ul></section>
          <section class="dtile"><h3>Latest activity</h3><ul class="items">${STATE.audit.slice(0, 4).map(a => `<li><span>${esc(a.what)}<div class="small muted">${esc(a.who)} · ${esc(a.t)}</div></span></li>`).join('')}</ul></section>
        </div>
      </div>`;
    } else if (tab === 'verify') {
      body = `<div class="tablewrap"><table><thead><tr><th>Applicant</th><th>Kind</th><th>Documents</th><th>Sent</th><th>Status</th><th></th></tr></thead><tbody>
        ${STATE.signups.map(s => `<tr class="click" data-act="sview" data-id="${s.id}" tabindex="0"><td><b>${esc(s.name)}</b><div class="small muted">${esc(s.what)}</div></td><td>${esc(s.kind)}</td><td class="small">${(s.docs.length ? s.docs : ['None uploaded']).map(esc).join(', ')}</td><td>${fmtDate(s.date)}</td><td>${chip(s.status === 'Approved' ? 'verified' : s.status === 'Rejected' ? 'failed' : 'pending', s.status)}</td>
          <td><button class="btn sm primary" data-act="sview" data-id="${s.id}">Review in full</button></td></tr>`).join('')}
      </tbody></table></div><p class="small muted" style="margin-top:8px">Open an applicant to see every detail, document and automatic check before you decide. Each approval checks the Ghana Card with the identity service and the licence with the issuing body (simulated here).</p>`;
    } else if (tab === 'reports') {
      body = `<ul class="items">${reports.map((r, i) => `<li><span><b>${esc(r.kind)}</b> · <a href="#p-${r.project}">${esc(project(r.project).name)}</a> <span class="small muted code">${r.project}</span><div class="small muted">${fmtDate(r.date)}${r.note ? ' · "' + esc(r.note) + '"' : ''}${r.files && r.files.length ? ' · ' + r.files.length + ' file(s)' : ''}</div></span><span class="row">${chip(r.status === 'New' ? 'missing' : r.status === 'Closed' ? 'verified' : 'pending', r.status)}${r.status !== 'Closed' ? `<button class="btn sm" data-act="rep" data-i="${i}" data-s="Agent sent">Send agent</button><button class="btn sm" data-act="rep" data-i="${i}" data-s="With engineer">To engineer</button><button class="btn sm" data-act="rep" data-i="${i}" data-s="Closed">Close</button>` : ''}</span></li>`).join('')}</ul>`;
    } else if (tab === 'requests') {
      body = `<div class="tablewrap"><table><thead><tr><th>From</th><th>Project</th><th>Records</th><th class="n">Fee</th><th>Status</th><th></th></tr></thead><tbody>
        ${STATE.dataRequests.map(r => `<tr><td><b>${esc(r.who)}</b><div class="small muted">${esc(r.why)} · ${fmtDate(r.date)}</div></td><td class="code">${r.project}</td><td class="small">${esc(r.what)}</td><td class="n num">GH¢${r.fee}</td><td>${chip(/Released/.test(r.status) ? 'verified' : /Refused/.test(r.status) ? 'failed' : 'pending', r.status)}</td>
          <td>${/Released|Refused/.test(r.status) ? '' : `<div class="row">${/Waiting/.test(r.status) ? `<button class="btn sm" data-act="dreq" data-id="${r.id}" data-s="Approved by owner">Owner agreed</button>` : `<button class="btn sm good" data-act="dreq" data-id="${r.id}" data-s="Released after payment">Release</button>`}<button class="btn sm danger" data-act="dreq" data-id="${r.id}" data-s="Refused">Refuse</button></div>`}</td></tr>`).join('')}
      </tbody></table></div>`;
    } else if (tab === 'certs' && V.certList) {
      body = V.certList();
    } else if (tab === 'certs') {
      const done = recs.filter(r => r.p.stageNow === 'complete');
      body = `<div class="tablewrap"><table><thead><tr><th>Project</th><th class="n">Certified</th><th>Certificate</th><th></th></tr></thead><tbody>
        ${done.map(r => `<tr><td><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · <span class="code">${r.p.id}</span></div></td><td class="n num"><b>${r.sc.pct}%</b></td><td>${r.p.certificate ? `<a href="#cert-${r.p.id}" class="code">${r.p.certificate}</a>` : '<span class="muted small">Not issued</span>'}</td>
          <td>${r.p.certificate ? `<button class="btn sm danger" data-act="cert" data-id="${r.p.id}" data-s="revoke">Revoke</button>` : r.sc.pct === 100 ? `<button class="btn sm good" data-act="cert" data-id="${r.p.id}" data-s="issue">Issue certificate</button>` : `<span class="small muted">Needs 100% (now ${r.sc.pct}%)</span>`}</td></tr>`).join('')}
      </tbody></table></div>`;
    } else if ((tab === 'supply' || tab === 'prices') && V.adminSupply) {
      body = V.adminSupply(tab);
    } else if (tab === 'money') {
      const reg = recs.length * 150, insp = D.FEES.reduce((a, f) => a + f.amount, 0), dr = STATE.dataRequests.filter(r => /Released/.test(r.status)).reduce((a, r) => a + r.fee, 0);
      const rem = (STATE.remote || []).length * 600;
      const subs = (STATE.subs || []).reduce((a, x) => a + x.fee, 0), invFees = (STATE.sales || []).length * 2;
      body = `<p class="small muted">All amounts are samples to agree with the assembly and partners.</p><div class="tablewrap"><table><tbody>
        <tr><td>Registration levies (${recs.length} projects at GH¢150)</td><td class="n num">GH¢${reg.toLocaleString('en-GB')}</td></tr>
        <tr><td>Panel inspection fees (sample house)</td><td class="n num">GH¢${insp.toLocaleString('en-GB')}</td></tr>
        <tr><td>Remote checks charged to developers</td><td class="n num">GH¢${rem.toLocaleString('en-GB')}</td></tr>
        <tr><td>Data requests released</td><td class="n num">GH¢${dr.toLocaleString('en-GB')}</td></tr>
        <tr><td>Paid search plans for materials (${(STATE.subs || []).length})</td><td class="n num">GH¢${subs.toLocaleString('en-GB')}</td></tr>
        <tr><td>Supplier invoice fees (${(STATE.sales || []).length} invoices at GH¢2)</td><td class="n num">GH¢${invFees.toLocaleString('en-GB')}</td></tr>
        <tr><td><b>Total</b></td><td class="n num"><b>GH¢${(reg + insp + rem + dr + subs + invFees).toLocaleString('en-GB')}</b></td></tr></tbody></table></div>`;
    } else {
      body = `<ul class="items">${STATE.audit.map(a => `<li><span>${esc(a.what)}<div class="small muted">${esc(a.who)}</div></span><span class="small muted num">${esc(a.t)}</span></li>`).join('')}</ul>`;
    }
    if (V.adminOverride && V.adminOverride[tab]) body = V.adminOverride[tab]();
    const html = `
      <div class="portal-head"><span class="avatar v">${esc(u.ini)}</span><div><div class="small muted">Administration level 1 · SiteProve</div><h1>${esc(u.name)}</h1><p class="small muted">Everything that comes in from the public, professionals and vendors.</p></div>${u.desk ? '<a class="btn primary" href="#desk" style="margin-left:auto">Open assembly desk</a>' : ''}</div>
      <div class="admin-tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-act="atab" data-k="${k}" aria-pressed="${k === tab}">${n}${counts[k] ? '<span class="count">' + counts[k] + '</span>' : ''}</button>`).join('')}</div>
      <section class="${tab === 'overview' ? 'dash-panel' : 'panel'}">${body}</section>`;
    return { title: 'Administration', nav: 'portal', html };
  };
  ACT.atab = (el, ev) => { if (ev && el.getAttribute('href') === '#') ev.preventDefault(); STATE.adminTab = el.dataset.k; if (location.hash !== '#admin' && el.getAttribute('href') !== '#admin') location.hash = 'admin'; else window.BC_APP.render(); };
  ACT.sgo = el => { const s = STATE.signups.find(x => x.id === el.dataset.id); s.status = el.dataset.s; audit(el.dataset.s + ': ' + s.name); U.toast(s.name + ': ' + el.dataset.s.toLowerCase() + '. They have been told on WhatsApp (simulated).'); window.BC_APP.render(); };
  ACT.rep = el => { const all = STATE.reportsSeed.concat(STATE.reports); const r = all[+el.dataset.i]; r.status = el.dataset.s; audit('Report on ' + r.project + ': ' + el.dataset.s); window.BC_APP.render(); };
  ACT.dreq = el => { const r = STATE.dataRequests.find(x => x.id === el.dataset.id); r.status = el.dataset.s; audit('Data request ' + r.project + ': ' + el.dataset.s); window.BC_APP.render(); };
  ACT.cert = el => { const p = project(el.dataset.id); if (el.dataset.s === 'issue') { p.certificate = 'SPC-2026-' + String(Math.floor(Math.random() * 90000) + 10000); audit('Certificate issued for ' + p.id); } else { audit('Certificate revoked for ' + p.id + ' (' + p.certificate + ')'); p.certificate = null; } window.BC_APP.render(); };
})();
