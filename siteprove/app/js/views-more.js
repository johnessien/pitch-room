/* SiteProve prototype: following a project, updates feed, daily photos and time-lapse,
   remote checks and visits, the project manager's inbox, the workers register and the detail drawers. */
(function () {
  'use strict';
  const D = window.BC_DATA, S = window.BC_SCORE, U = window.BC_UI, E = window.BC_EVIDENCE;
  const { esc, fmtDate, chip, levelChip, ring, record, project, pro, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};

  STATE.daily = STATE.daily || D.DAILY.slice();
  STATE.bookings = STATE.bookings || D.BOOKINGS.slice();
  STATE.visits = STATE.visits || D.VISITS.slice();
  STATE.follows = STATE.follows || {};
  STATE.workers = STATE.workers || D.WORKERS_REG.slice();

  function stageImg(stageId) { const k = D.STAGE_IMG[stageId]; return k ? 'img/' + k + '.jpg' : null; }

  // ---------- Updates feed for one project ----------
  function feed(p) {
    const r = record(p);
    const out = [];
    r.stages.forEach(st => st.items.forEach(it => {
      if (!it.date || it.status === 'upcoming') return;
      const kind = it.kind === 'material' ? 'Material' : it.kind === 'test' ? 'Lab test' : it.kind === 'document' ? 'Document' : 'Inspection';
      out.push({ date: it.date, sev: it.status === 'verified' ? 'good' : it.status === 'pending' ? 'warn' : 'bad', ico: kind.slice(0, 3), title: it.name, sub: st.name + ' · ' + (it.by || ''), status: it.status, act: 'itemdetail', data: 'data-p="' + p.id + '" data-item="' + it.id + '"' });
    }));
    STATE.daily.filter(d => d.project === p.id).forEach(d => out.push({ date: d.date, sev: '', img: d.src, title: 'End-of-day photo', sub: d.label, act: 'dailyview', data: 'data-src="' + esc(d.src) + '" data-label="' + esc(d.label) + '" data-date="' + d.date + '"' }));
    (STATE.notices[p.id] || []).forEach(n => out.push({ date: n.date, sev: 'bad', ico: '!', title: n.kind === 'bad' ? 'Notice' : 'Query', sub: n.text }));
    STATE.visits.filter(v => v.project === p.id).forEach(v => out.push({ date: v.date, sev: 'good', ico: 'Vis', title: v.kind, sub: v.who + ' · ' + v.result }));
    (p.id === 'SP-ACC-0151' ? D.PLANS.concat(STATE.revisions) : []).forEach(pl => out.push({ date: pl.date, sev: pl.pending ? 'warn' : 'good', ico: 'v' + pl.v, title: 'Plan version ' + pl.v + ': ' + pl.title, sub: pl.status, act: 'plandetail', data: 'data-v="' + pl.v + '"' }));
    out.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return out;
  }
  function feedHtml(items, n) {
    return '<ul class="feed">' + items.slice(0, n || 40).map(f => `<li ${f.act ? 'data-act="' + f.act + '" ' + f.data + ' tabindex="0" role="button"' : ''}>
      <span class="ico ${f.sev}">${f.img ? '<img src="' + f.img + '" alt="">' : esc(f.ico || '')}</span>
      <span><b>${esc(f.title)}</b><div class="small muted">${esc(f.sub || '')}</div></span>
      <span class="small muted num" style="white-space:nowrap">${fmtDate(f.date)}</span></li>`).join('') + '</ul>';
  }
  V.feed = feed; V.feedHtml = feedHtml;

  function frames(pid) {
    return STATE.daily.filter(d => d.project === pid).slice().sort((a, b) => a.date.localeCompare(b.date)).map(d => ({ src: d.src, date: d.date, label: d.label }));
  }
  V.frames = frames;

  // ---------- Follow a project ----------
  V.follow = function () {
    const q = (STATE.followQ || '').trim().toLowerCase();
    const recs = D.PROJECTS.map(record);
    let list = recs;
    if (q) list = recs.filter(r => {
      const t = r.p.team, names = Object.values(t).map(id => (pro(id) || {}).name || '').join(' ');
      return (r.p.id + ' ' + r.p.name + ' ' + r.p.area + ' ' + names).toLowerCase().includes(q);
    });
    if (STATE.followNear) { list = recs.slice().sort((a, b) => S.distanceKm(STATE.followNear, a.p) - S.distanceKm(STATE.followNear, b.p)).slice(0, 3); }
    const html = `
      <div class="pagehead"><div><h1>Follow a project</h1><p>Find the house you are building, or your contractor, and get every update: inspections, deliveries, lab results, notices and the end-of-day photo. Owners abroad get it on WhatsApp.</p></div></div>
      <div class="grid g-side">
        <section class="panel stack">
          <label class="field" for="fq">Project code, contractor, professional or area<input id="fq" type="search" value="${esc(STATE.followQ || '')}" placeholder="For example Solid Rock, East Legon or SP-ACC-0151" data-change="followq"></label>
          <div class="row"><button class="btn primary" data-act="followsearch">Search</button>${q || STATE.followNear ? '<button class="btn" data-act="followclear">Clear</button>' : ''}</div>
          <div class="tablewrap"><table><thead><tr><th>Project</th><th>Contractor</th><th class="n">Certified</th><th></th></tr></thead><tbody>
          ${list.map(r => `<tr><td><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · <span class="code">${r.p.id}</span></div></td><td>${esc((pro(r.p.team.contractor) || {}).name || '')}</td><td class="n num"><b>${r.sc.pct}%</b></td><td><a class="btn sm primary" href="#f-${r.p.id}">Open updates</a></td></tr>`).join('') || '<tr><td colspan="4" class="muted">No project matches. Try the contractor\'s name or the area.</td></tr>'}
          </tbody></table></div>
        </section>
        <aside class="stack">
          <section class="panel stack">
            <h3>Find it by where you are</h3>
            ${U.uploader({ id: 'fnear', label: 'Photo at the site', hint: 'Stand at the site and take a photo. The closest projects are listed.', kind: 'image', change: 'follownear', multiple: false })}
            ${STATE.followNear ? '<p class="small">Showing the 3 projects closest to your photo.</p>' : ''}
          </section>
          <section class="panel"><h3>Following</h3>${Object.keys(STATE.follows).length ? '<ul class="items">' + Object.keys(STATE.follows).map(id => '<li><a href="#f-' + id + '"><b>' + esc(project(id).name) + '</b></a><span class="small muted">' + esc(STATE.follows[id].channel) + '</span></li>').join('') + '</ul>' : '<p class="small muted">You are not following any project yet.</p>'}</section>
        </aside>
      </div>`;
    return { title: 'Follow a project', nav: 'follow', html };
  };
  CH.followq = el => { STATE.followQ = el.value; STATE.followNear = null; window.BC_APP.render(); };
  ACT.followsearch = () => { const i = document.getElementById('fq'); STATE.followQ = i ? i.value : ''; STATE.followNear = null; window.BC_APP.render(); };
  ACT.followclear = () => { STATE.followQ = ''; STATE.followNear = null; window.BC_APP.render(); };
  CH.follownear = async el => {
    const f = el.files[0]; if (!f) return;
    const ex = E.readExif(await f.arrayBuffer());
    if (!ex || ex.lat == null) { U.toast('That photo has no location inside. Turn on location for the camera and try again.'); return; }
    STATE.followNear = { lat: ex.lat, lng: ex.lng }; STATE.followQ = '';
    window.BC_APP.render();
  };

  V.followProject = function (id) {
    const p = project(id);
    if (!p) return { title: 'Not found', html: '<div class="panel">No project ' + esc(id) + '. <a href="#follow">Search again</a></div>' };
    const r = record(p);
    const fr = frames(p.id);
    const items = feed(p);
    const f = STATE.follows[p.id];
    const cur = r.stages.find(s => s.state === 'current');
    const html = `
      <div class="pagehead"><div><div class="small muted"><a href="#follow">Follow a project</a> · <span class="code">${p.id}</span></div><h1>${esc(p.name)}, ${esc(p.area)}</h1><p>${p.stageNow === 'complete' ? 'Completed.' : 'Now at: ' + esc(cur ? cur.name : '') + '.'} Contractor ${esc((pro(p.team.contractor) || {}).name || '')}. ${items.length} updates so far.</p></div>
        <div class="row">${ring(r.sc.pct, r.sc.level, 104)}<div class="stack" style="gap:6px">${f ? chip('verified', 'Following on ' + f.channel) : '<button class="btn primary" data-act="followme" data-id="' + p.id + '">Follow this project</button>'}<a class="btn sm" href="#p-${p.id}">Full public record</a></div></div></div>
      <div class="grid g-side">
        <section class="panel stack">
          <div class="panel-head"><h2>From the first day to today</h2><span class="small muted">End-of-day photos played fast</span></div>
          ${fr.length > 1 ? U.timelapse('tl-' + p.id, fr) : '<p class="muted">The time-lapse builds itself from the end-of-day photos. ' + (fr.length ? 'One photo so far.' : 'None uploaded yet for this project.') + '</p>'}
        </section>
        <aside class="stack">
          <section class="panel"><h3>What happens next</h3><ul class="items">${r.stages.filter(s => s.state !== 'done').slice(0, 3).map(s => '<li><div><b>' + esc(s.name) + '</b><div class="small muted">' + (n => n + ' check' + (n === 1 ? '' : 's') + ' still open')(s.items.filter(i => i.status !== 'verified').length) + (s.items.some(i => i.critical && i.status !== 'verified') ? ', including a hold point' : '') + '</div></div><div>' + chip(U.stageStatus(s)) + '</div></li>').join('') || '<li class="muted">All stages complete.</li>'}</ul></section>
          <section class="panel"><h3>Remote checks booked</h3>${STATE.bookings.filter(b => b.project === p.id).map(b => '<p class="small"><b>' + esc(b.kind) + '</b><br>' + esc(b.when) + ' · ' + esc(b.who) + '</p>').join('') || '<p class="small muted">None booked.</p>'}</section>
        </aside>
      </div>
      <section class="panel"><div class="panel-head"><h2>Updates</h2><span class="small muted">Newest first. Select any update for the evidence.</span></div>${feedHtml(items)}</section>`;
    return { title: 'Updates: ' + p.name, nav: 'follow', html };
  };
  ACT.followme = el => {
    U.modal(`<h3>Follow ${esc(project(el.dataset.id).name)}</h3>
      <label class="field" for="fw-ch">Send updates by<select id="fw-ch"><option>WhatsApp</option><option>SMS</option><option>Email</option></select></label>
      <label class="field" for="fw-to">Number or email<input id="fw-to" type="text" placeholder="+44 7700 900000"></label>
      <fieldset class="stack" style="border:0;padding:0;margin:0"><legend class="small" style="margin-bottom:6px">Tell me about</legend>
      ${['Every inspection signed or failed', 'Deliveries and invoice checks', 'The end-of-day photo', 'Notices, queries and stop-work orders', 'A weekly summary'].map((t, i) => '<label class="row small" for="fw' + i + '"><input id="fw' + i + '" type="checkbox" checked> ' + t + '</label>').join('')}</fieldset>
      <p class="small muted">Sending is simulated in this prototype.</p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="followgo" data-id="${el.dataset.id}">Follow</button></div>`);
  };
  ACT.followgo = el => { STATE.follows[el.dataset.id] = { channel: document.getElementById('fw-ch').value }; U.closeModal(); U.toast('Following. Updates will arrive on ' + STATE.follows[el.dataset.id].channel + '.'); window.BC_APP.render(); };

  // ---------- Site workspace: daily photos ----------
  V.siteExtra = V.siteExtra || {};
  V.siteExtra.daily = function (r) {
    const pid = r.p.id, fr = frames(pid);
    const today = STATE.daily.find(d => d.project === pid && d.date === TODAY);
    return `
      <section class="panel stack">
        <div class="panel-head"><h2>End-of-day photo</h2>${today ? chip('verified', 'Today done') : chip('missing', 'Due by 6 pm today')}</div>
        <p class="muted">Every evening, stand at the marked spot by the gate and take one photo of the whole building. Same spot, same angle, every day. The photos build the time-lapse that owners, buyers and the assembly can watch.</p>
        ${U.uploader({ id: 'daily', label: "Today's photo", hint: 'From the marked spot at the gate. Live checks run on it.', kind: 'image', change: 'dailyup', multiple: false })}
        <p class="small muted">With a sealed site camera installed, this photo is taken automatically every evening. <a href="#site-remote">Remote checks and cameras</a></p>
      </section>
      <section class="panel stack"><div class="panel-head"><h2>Time-lapse so far</h2><span class="small muted">${fr.length} photos from ${fmtDate(fr[0] && fr[0].date)}</span></div>${fr.length > 1 ? U.timelapse('tl-site', fr) : '<p class="muted">Two photos are needed to play.</p>'}
        <p class="small muted">At handover the full time-lapse is saved with the certificate. The photos here are illustrations of the sample site.</p></section>`;
  };
  CH.dailyup = async el => {
    const f = el.files[0]; if (!f) return;
    const p = project('SP-ACC-0151');
    try {
      const res = await E.analyse(f, { lat: p.lat, lng: p.lng }, STATE.known);
      STATE.known.push({ fp: res.fp, where: 'end-of-day photo ' + TODAY });
      STATE.daily.push({ project: p.id, date: TODAY, src: res.thumb, label: 'End of day, uploaded ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + (res.verdict === 'pass' ? '' : ' (check flagged)') });
      U.toast(res.verdict === 'pass' ? 'Today\'s photo added to the time-lapse.' : 'Photo added, but the live check flagged it: ' + res.findings.filter(x => x.sev !== 'good').map(x => x.text).join(' '));
    } catch (e) { U.toast(e.message || 'That file could not be read as a photo.'); }
    window.BC_APP.render();
  };

  // ---------- Site workspace: remote checks, visits and fees ----------
  const SERVICES = [
    { k: 'Remote surveyor video inspection', who: 'Panel engineer or surveyor', fee: 250, body: 'A registered engineer joins a live video call. Your site agent walks the element while the engineer directs, asks for a one-time code on paper, and signs or fails it.' },
    { k: 'Drone survey', who: 'Registered drone operator', fee: 1200, body: 'A flight maps every face of the building and measures storey heights and setbacks against the approved plan. Images go straight into the record.' },
    { k: 'Sealed site camera', who: 'SiteProve camera kit', fee: 900, body: 'A tamper-sealed camera takes a photo every hour and the end-of-day shot. Each image is signed and encrypted on the camera, so it cannot be swapped. Moving or covering it raises an alert.' },
    { k: 'Assembly officer visit', who: 'Assembly works department', fee: 0, body: 'Request or record an official visit. In the pilot, the officer logs the visit and result here; the legal paperwork still comes from the assembly.' }
  ];
  V.siteExtra.remote = function (r) {
    const pid = r.p.id;
    const bk = STATE.bookings.filter(b => b.project === pid);
    const vs = STATE.visits.filter(v => v.project === pid);
    const fees = D.FEES.filter(f => f.project === pid);
    return `
      <section class="panel stack">
        <div class="panel-head"><h2>Book a remote check</h2><span class="sim">fees are sample amounts</span></div>
        <div class="grid g2">${SERVICES.map(s => `<div class="svc"><div class="row spread"><b>${esc(s.k)}</b><span class="price">${s.fee ? 'GH¢' + s.fee.toLocaleString('en-GB') : 'No fee'}</span></div><span class="small muted">${esc(s.who)}</span><p class="small">${esc(s.body)}</p><button class="btn sm primary" data-act="book" data-k="${esc(s.k)}" style="justify-self:start">Book</button></div>`).join('')}</div>
      </section>
      <div class="grid g2">
        <section class="panel"><h3>Bookings</h3><ul class="items">${bk.map(b => '<li><div><b>' + esc(b.kind) + '</b><div class="small muted">' + esc(b.when) + ' · ' + esc(b.who) + '</div></div><div>' + chip(b.status === 'Booked' ? 'pending' : 'verified', b.status) + '</div></li>').join('') || '<li class="muted">No bookings yet.</li>'}</ul></section>
        <section class="panel"><h3>Visits on record</h3><ul class="items">${vs.map(v => '<li><div><b>' + esc(v.kind) + '</b><div class="small muted">' + fmtDate(v.date) + ' · ' + esc(v.who) + '</div></div><div class="meta">' + esc(v.result) + '</div></li>').join('')}</ul></section>
      </div>
      <section class="panel"><div class="panel-head"><h3>Levies and fees paid</h3><span class="sim">sample amounts</span></div><div class="tablewrap"><table><thead><tr><th>Date</th><th>For</th><th>Receipt</th><th class="n">Amount</th></tr></thead><tbody>${fees.map(f => '<tr><td>' + fmtDate(f.date) + '</td><td>' + esc(f.what) + '</td><td class="code">' + esc(f.ref) + '</td><td class="n num">GH¢' + f.amount.toLocaleString('en-GB') + '</td></tr>').join('')}<tr><td colspan="3"><b>Total</b></td><td class="n num"><b>GH¢${fees.reduce((a, f) => a + f.amount, 0).toLocaleString('en-GB')}</b></td></tr></tbody></table></div></section>`;
  };
  ACT.book = el => {
    const s = SERVICES.find(x => x.k === el.dataset.k);
    U.modal(`<h3>Book: ${esc(s.k)}</h3><p class="small muted">${esc(s.body)}</p>
      <div class="form-grid"><label class="field" for="bk-d">Date<input id="bk-d" type="date" value="2026-11-25"></label><label class="field" for="bk-t">Time<input id="bk-t" type="text" value="10:00"></label></div>
      <label class="field" for="bk-by">Who should do it<select id="bk-by"><option>SiteProve panel (fastest)</option><option>Assembly officer</option><option>My own engineer (must be registered)</option></select></label>
      <label class="field" for="bk-n">Note for the inspector<input id="bk-n" type="text" placeholder="For example: roof trusses on the east side"></label>
      <p class="small">Fee: <b>${s.fee ? 'GH¢' + s.fee.toLocaleString('en-GB') : 'none'}</b> <span class="sim">sample amount, payment simulated</span></p>
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="bookgo2" data-k="${esc(s.k)}">Confirm booking</button></div>`);
  };
  ACT.bookgo2 = el => {
    const s = SERVICES.find(x => x.k === el.dataset.k);
    STATE.bookings.unshift({ project: 'SP-ACC-0151', kind: s.k, when: document.getElementById('bk-d').value + ' ' + document.getElementById('bk-t').value, who: document.getElementById('bk-by').value, status: 'Booked', fee: s.fee });
    U.closeModal(); U.toast(s.k + ' booked. The owner and the project manager have been told.');
    window.BC_APP.render();
  };

  // ---------- Team: who can upload, and the project manager's inbox ----------
  V.teamInbox = function (r) {
    const t = D.TEAM[r.p.id];
    if (!t) return '';
    const inbox = t.inbox.filter(u => !u.done);
    return `
      <div class="grid g2">
        <section class="panel"><div class="panel-head"><h2>Project manager's inbox</h2><span class="small muted">${esc(t.pm.name)} approves before it goes on the record</span></div>
          <ul class="items">${inbox.map(u => `<li><div><b>${esc(u.what)}</b><div class="small muted">${esc(u.by)} · ${fmtDate(u.date)}</div></div><div class="row"><button class="btn sm good" data-act="pmok" data-id="${u.id}">Approve</button><button class="btn sm" data-act="pmback" data-id="${u.id}">Send back</button></div></li>`).join('') || '<li class="muted">Nothing waiting.</li>'}</ul></section>
        <section class="panel"><h2>Who can upload</h2><p class="small muted" style="margin-bottom:8px">Artisans can post their own photos and videos. Everything goes through the project manager first, then to the engineer.</p>
          <ul class="items">${t.uploaders.map((x, i) => `<li><div><b>${esc(x.name)}</b><div class="small muted">${esc(x.trade)}</div></div><label class="row small" for="up${i}"><input id="up${i}" type="checkbox" ${x.can ? 'checked' : ''} data-change="canup" data-i="${i}"> Can upload</label></li>`).join('')}</ul></section>
      </div>`;
  };
  ACT.pmok = el => {
    const t = D.TEAM['SP-ACC-0151'], u = t.inbox.find(x => x.id === el.dataset.id);
    u.done = true;
    STATE.over['SP-ACC-0151'] = STATE.over['SP-ACC-0151'] || {};
    STATE.over['SP-ACC-0151'][u.item] = { status: 'pending', s: 'pending', by: u.by + ', approved by ' + t.pm.name + '; waiting for engineer', date: TODAY };
    STATE.queue.push({ type: u.item === 'el-video' ? 'video' : 'inspection', project: 'SP-ACC-0151', item: u.item, name: u.what });
    U.toast('Approved. It is now with the engineer.');
    window.BC_APP.render();
  };
  ACT.pmback = el => { const u = D.TEAM['SP-ACC-0151'].inbox.find(x => x.id === el.dataset.id); u.done = true; U.toast('Sent back to ' + u.by + ' with a request for clearer photos.'); window.BC_APP.render(); };
  CH.canup = el => { D.TEAM['SP-ACC-0151'].uploaders[+el.dataset.i].can = el.checked; U.toast(el.checked ? 'Upload access given.' : 'Upload access removed.'); };

  // ---------- Workers register ----------
  V.workers = function () {
    const html = `
      <div class="pagehead"><div><h1>Certified workers</h1><p>Masons, steel fixers, carpenters, electricians, plumbers and tilers on SiteProve. Every inspection they work on is recorded against their name, so good work is visible and they get hired again.</p></div>
        <div class="row"><a class="btn" href="#pros">Professionals</a><button class="btn primary" data-act="regworker">Register as a worker</button></div></div>
      <section class="panel"><div class="tablewrap"><table><thead><tr><th>Name</th><th>Trade</th><th>Certificate</th><th class="n">Projects</th><th class="n">Inspections passed</th><th>Available</th><th></th></tr></thead><tbody>
      ${STATE.workers.map(w => `<tr data-act="workerdetail" data-id="${w.id}" tabindex="0"><td><b>${esc(w.name)}</b><div class="small muted">${esc(w.area)} · since ${w.since}</div></td><td>${esc(w.trade)}</td><td class="small">${esc(w.cert)}</td><td class="n num">${w.projects}</td><td class="n num"><b>${w.passed}%</b></td><td>${w.available === 'Busy' ? chip('upcoming', 'Busy') : chip('verified', w.available)}</td><td><button class="btn sm" data-act="hireworker" data-id="${w.id}">Contact</button></td></tr>`).join('')}
      </tbody></table></div><p class="small muted" style="margin-top:10px">Sample people. Certificates are checked with the issuing body in the live version.</p></section>`;
    return { title: 'Certified workers', nav: 'pros', html };
  };
  ACT.regworker = () => {
    U.modal(`<h3>Register as a worker</h3><div class="form-grid">
      <label class="field" for="wr-n">Full name<input id="wr-n" type="text"></label>
      <label class="field" for="wr-t">Trade<select id="wr-t"><option>Mason</option><option>Steel fixer</option><option>Carpenter (formwork)</option><option>Electrician</option><option>Plumber</option><option>Tiler</option><option>Labourer</option></select></label>
      <label class="field" for="wr-a">Area<input id="wr-a" type="text" placeholder="For example Kasoa"></label>
      <label class="field" for="wr-g">Ghana Card number<input id="wr-g" type="text" placeholder="GHA-000000000-0"></label></div>
      ${U.uploader({ id: 'wrc', label: 'Trade certificate', hint: 'Photograph it, or choose the file', kind: 'image', accept: 'image/*,.pdf', multiple: false })}
      ${U.uploader({ id: 'wrs', label: 'Selfie for the ID match', kind: 'image', multiple: false })}
      <div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="regworkergo">Register</button></div>`);
  };
  ACT.regworkergo = () => {
    const n = document.getElementById('wr-n').value.trim();
    if (!n) { U.toast('Enter your full name.'); return; }
    STATE.workers.unshift({ id: 'w' + Date.now(), name: n, trade: document.getElementById('wr-t').value, area: document.getElementById('wr-a').value || 'Not given', cert: U.picked('wrc').length ? 'Certificate uploaded, check pending' : 'No certificate yet', since: 2026, projects: 0, passed: 0, available: 'Now' });
    U.clearPicked('wrc'); U.clearPicked('wrs');
    U.closeModal(); U.toast('Registered. Your certificate and Ghana Card will be checked.'); window.BC_APP.render();
  };
  ACT.hireworker = (el, ev) => { ev.stopPropagation(); const w = STATE.workers.find(x => x.id === el.dataset.id); U.toast('Request sent to ' + w.name + ' through SiteProve (simulated).'); };
  ACT.workerdetail = (el, ev) => {
    if (ev.target.closest('button')) return;
    const w = STATE.workers.find(x => x.id === el.dataset.id);
    U.drawer(`<div class="small muted">${esc(w.trade)}</div><h2>${esc(w.name)}</h2><p class="small">${esc(w.area)} · working since ${w.since}</p>
      <div class="stats"><div class="stat"><b>${w.projects}</b><span>Projects</span></div><div class="stat"><b>${w.passed}%</b><span>Inspections passed</span></div></div>
      <h3>Certificate</h3><p class="small">${esc(w.cert)}</p>
      <h3>Recent work on record</h3><ul class="hist"><li class="good">Hold point signed, first time · Two-storey house, East Legon Hills</li><li class="good">Hold point signed after one fix · Primary school block</li><li>Joined SiteProve</li></ul>
      <button class="btn primary" data-act="hireworker" data-id="${w.id}">Contact through SiteProve</button>`);
  };

  // ---------- Detail drawers ----------
  function findItem(pid, itemId) {
    const r = record(project(pid));
    let out = null;
    r.stages.forEach(st => st.items.forEach(it => { if (it.id === itemId) out = { st, it, r }; }));
    return out;
  }
  ACT.itemdetail = (el, ev) => {
    if (ev && ev.target.closest('a, button') && ev.target.closest('a, button') !== el) return;
    const f = findItem(el.dataset.p, el.dataset.item);
    if (!f) return;
    const { st, it, r } = f;
    const img = r.p.id === 'SP-ACC-0151' || r.p.id === 'SP-ACC-0170' ? stageImg(st.id) : null;
    const mat = it.mat ? D.MATERIALS.find(m => m.id === it.mat) : null;
    const lab = it.lab ? STATE.lab.find(l => l.id === it.lab) : null;
    const hist = [];
    if (it.status !== 'upcoming' && it.status !== 'missing') hist.push(['', 'Evidence submitted by the site team']);
    if (it.status === 'verified') hist.push(['good', 'Verified: ' + (it.by || '') + (it.date ? ', ' + fmtDate(it.date) : '')]);
    if (it.status === 'pending') hist.push(['warn', 'Waiting: ' + (it.by || 'review')]);
    if (it.status === 'failed') hist.push(['bad', 'Failed: ' + (it.by || '') + (it.note ? '. ' + it.note : '')]);
    if (it.status === 'missing') hist.push(['bad', 'Due now, nothing submitted yet']);
    U.drawer(`<div class="small muted">${esc(st.name)} · <span class="code">${r.p.id}</span></div><h2>${esc(it.name)}</h2>
      <div class="row">${chip(it.status)}${it.critical ? '<span class="chip plain" style="color:var(--laterite)">Hold point</span>' : ''}<span class="chip plain">${esc(D.CATEGORIES[it.cat].name)}</span></div>
      ${img ? '<img class="shot" src="' + img + '" alt="Site at this stage"><p class="small muted">Site at this stage (illustration of the sample site)</p>' : ''}
      ${it.note ? '<p>' + esc(it.note) + '</p>' : ''}
      <h3>History</h3><ul class="hist">${hist.map(h => '<li class="' + h[0] + '">' + esc(h[1]) + '</li>').join('') || '<li>Not due yet.</li>'}</ul>
      ${mat ? '<h3>Delivery</h3><p class="small"><a href="#" data-act="matdetail" data-id="' + mat.id + '">' + esc(mat.cat + ': ' + mat.qty + ', ' + mat.brand) + '</a></p>' : ''}
      ${lab ? '<h3>Lab sample</h3><p class="small"><a href="#" data-act="labdetail" data-id="' + lab.id + '">' + esc(lab.label + ', ' + lab.lab) + '</a></p>' : ''}
      <p class="small muted">Counts ${it.status === 'verified' ? 'towards' : 'against'} the certification score in the "${esc(D.CATEGORIES[it.cat].name)}" part.</p>`);
  };
  ACT.matdetail = (el, ev) => {
    if (ev) ev.preventDefault();
    const m = D.MATERIALS.find(x => x.id === el.dataset.id);
    const st = (D.stageTemplate(2).find(s => s.id === m.stage) || {}).name || '';
    U.drawer(`<div class="small muted">Delivery · ${esc(st)}</div><h2>${esc(m.cat)}: ${esc(m.qty)}</h2>${chip(m.status)}
      ${stageImg(m.stage) ? '<img class="shot" src="' + stageImg(m.stage) + '" alt="Site at this stage"><p class="small muted">Site at the delivery stage (illustration)</p>' : ''}
      <dl class="small" style="display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0">
        <dt class="muted">Brand</dt><dd style="margin:0">${esc(m.brand)}</dd><dt class="muted">Size or grade</dt><dd style="margin:0">${esc(m.spec)}</dd>
        <dt class="muted">Supplier</dt><dd style="margin:0">${esc(m.supplier)}</dd><dt class="muted">Invoice</dt><dd style="margin:0"><span class="code">${esc(m.invoice)}</span>, ${esc(m.invoiceQty)}</dd>
        <dt class="muted">Photos</dt><dd style="margin:0">${m.photos}</dd><dt class="muted">Certification</dt><dd style="margin:0">${esc(m.cert)}</dd></dl>
      ${V.chainForInvoice ? V.chainForInvoice(m.invoice) : ''}
      <h3>Checks</h3><ul class="findings">
        <li class="${m.checks.live === 'pass' ? 'good' : 'warn'}"><i></i><span>Live photo checks: ${m.checks.live === 'pass' ? 'passed' : m.checks.live === 'none' ? 'no photos yet' : 'pending'}</span></li>
        <li class="${m.checks.invoice === 'match' ? 'good' : m.checks.invoice === 'gap' ? 'bad' : 'warn'}"><i></i><span>Invoice against photos: ${m.checks.invoice === 'match' ? 'quantities match' : m.checks.invoice === 'gap' ? 'quantity gap' : 'not yet matched'}</span></li>
        ${m.checks.ai ? '<li class="' + (m.checks.invoice === 'gap' ? 'bad' : 'good') + '"><i></i><span>AI review: ' + esc(m.checks.ai) + '</span></li>' : ''}
        ${m.checks.weigh ? '<li class="good"><i></i><span>Weigh check: ' + esc(m.checks.weigh) + '</span></li>' : ''}</ul>`);
  };
  ACT.labdetail = (el, ev) => {
    if (ev) ev.preventDefault();
    const l = STATE.lab.find(x => x.id === el.dataset.id);
    const exp = S.addWorkingDays(l.sent, S.TURNAROUND[l.service]);
    const left = U.daysBetween(TODAY, exp);
    U.drawer(`<div class="small muted">Lab sample</div><h2 class="code">${esc(l.label)}</h2><p>${esc(l.element)}</p>
      <div class="board" style="max-width:260px;margin:7px 7px 14px"><div class="top"><span>SAMPLE LABEL</span><span class="code">${esc(l.label)}</span></div><div class="mid" style="margin:10px 0 0"><div class="qr" data-qr="${esc(l.label)}"></div><div class="small"><b>${esc(l.element)}</b><br>Cast ${fmtDate(l.cast)}</div></div></div>
      <ul class="hist"><li>Cast and labelled, ${fmtDate(l.cast)}</li><li>Sent to ${esc(l.lab)}, ${l.service.toLowerCase()} service</li>
      ${l.result == null ? '<li class="warn">Result due ' + fmtDate(exp) + (left >= 0 ? ', in ' + left + ' days' : ', overdue by ' + (-left) + ' days') + '</li>' : '<li class="' + (l.result >= l.target ? 'good' : 'bad') + '">Result: ' + l.result + ' ' + (l.unit || 'MPa') + ' against a target of ' + l.target + '</li>'}</ul>
      ${l.result == null && left < 0 ? '<button class="btn" data-act="chaselab">Chase the lab</button>' : ''}`);
    U.renderQRs(document.getElementById('overlay'));
  };
  ACT.chaselab = () => U.toast('Reminder sent to the lab (simulated).');
  ACT.plandetail = el => {
    const v = +el.dataset.v;
    const pl = D.PLANS.concat(STATE.revisions).find(x => x.v === v);
    U.drawer(`<div class="small muted">Plan version ${pl.v} · ${fmtDate(pl.date)}</div><h2>${esc(pl.title)}</h2>${chip(pl.pending ? 'pending' : 'verified', pl.pending ? 'Pending' : 'Approved')}
      <div class="plan">${pl.file ? '<p class="small">File ' + esc(pl.file) + ', fingerprint <span class="code">' + esc(pl.hash) + '</span></p>' : V.floorPlan(pl, true)}</div>
      <p class="small"><b>Why:</b> ${esc(pl.reason)}</p><p class="small"><b>Status:</b> ${esc(pl.status)}</p><p class="small muted">${esc(pl.by)}</p>
      <a class="btn sm" href="#site-plans" data-act="closemodal">Open in plans and revisions</a>`);
  };
  ACT.dailyview = el => {
    U.drawer(`<div class="small muted">End-of-day photo · ${fmtDate(el.dataset.date)}</div><h2>${esc(el.dataset.label)}</h2><img class="shot" src="${esc(el.dataset.src)}" alt="End-of-day photo"><p class="small muted">Illustration of the sample site.</p>`);
  };
})();
