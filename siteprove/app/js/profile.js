/* SiteProve prototype: profiles worth opening.
   A profile is a person's trust record at a glance: who they are (checked), what they have earned, how their
   score has moved, where they work, what they signed, and a card they can share with a QR code.
   Every role has one, the admin included. Badges that are not earned yet show how to earn them. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, U = window.BC_UI, V = window.BC_VIEWS, G = window.BC_GEO;
  const { esc, project, record, pro, STATE, ACT, TODAY } = U;
  const me = () => STATE.user || null;
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

  function projectsOf(u) {
    if (u.role === 'admin') return D.PROJECTS.slice();
    if (u.role === 'pro') return D.PROJECTS.filter(p => Object.values(p.team).includes(u.pid));
    if (u.role === 'vendor') return D.PROJECTS.filter(p => u.vid === 'v-solid' ? p.team.contractor === 'pr-con-1' : p.team.electrician === 'pr-ele-2');
    if (u.role === 'supplier') { const ids = new Set(STATE.sales.filter(x => x.sid === u.sid && x.project).map(x => x.project)); return D.PROJECTS.filter(p => ids.has(p.id)); }
    if (u.role === 'agent' || u.role === 'agency') { const ids = new Set((STATE.cases || []).filter(c => u.agid ? c.agent === u.agid : c.agency === u.aid).map(c => c.project)); return D.PROJECTS.filter(p => ids.has(p.id)); }
    const own = Object.values(STATE.certFlows || {}).filter(f => V.myKeys && V.myKeys(u).includes(f.owner)).map(f => f.pid);
    return D.PROJECTS.filter(p => own.includes(p.id) || p.id === 'SP-ACC-0200' && u.name === 'Akosua Owusu');
  }
  function scoreOf(u, ps) {
    if (u.role === 'supplier') { const s = SD.SUPPLIERS.find(x => x.id === u.sid); return s && V.supplyHelpers ? V.supplyHelpers.chainPct(s) : 90; }
    if (!ps.length) return 72 + hash(u.name) % 20;
    return Math.round(ps.map(p => record(p).sc.pct).reduce((a, b) => a + b, 0) / ps.length);
  }
  function history(u, now) {
    let v = Math.max(30, now - 18 - hash(u.name) % 10); const out = [];
    for (let i = 0; i < 12; i++) { v = Math.min(100, v + ((hash(u.name + i) % 9) - 2)); out.push(i === 11 ? now : v); }
    return out;
  }
  const LABEL = { pro: 'Average score of their sites', vendor: 'Average score of their sites', supplier: 'Stock with a full certificate chain', public: 'Average score of sites they own', admin: 'District average score', agent: 'Average score of sites visited', agency: 'Average score of sites visited' };

  function badges(u, ps) {
    const signed = Object.values(STATE.certFlows || {}).reduce((a, f) => a + f.parties.filter(x => x.status === 'signed' && V.myKeys && V.myKeys(u).includes(x.key)).length, 0);
    const sig = !!(STATE.sigs || {})[u.key || u.name];
    const b = [
      ['id', 'Ghana Card checked', true, 'Identity matched once at sign-up'],
      ['phone', 'Phone confirmed', true, 'One-time code on sign-up'],
      ['sig', 'Signature on file', sig, sig ? 'Approve with one click' : 'Save it below'],
    ];
    if (u.role === 'pro') b.push(['lic', 'Licence verified', true, (pro(u.pid) || {}).reg || ''], ['ten', '10 sign-offs', ps.length >= 2, 'Signed stage checks on 10 or more items'], ['clean', 'No failed checks in 90 days', hash(u.name) % 3 !== 0, 'Keep every check passing']);
    if (u.role === 'vendor') b.push(['reg', 'Company registered', true, 'Registrar of Companies'], ['tax', 'Tax number checked', true, 'Ghana Revenue Authority'], ['team', 'Licensed team', true, 'Leader holds the licence']);
    if (u.role === 'supplier') { const s = SD.SUPPLIERS.find(x => x.id === u.sid) || {}; b.push(['reg', 'Business registered', true, 'Registrar of Companies'], ['chain', 'Full certificate chain', V.supplyHelpers && V.supplyHelpers.chainPct(s) === 100, 'Every batch traced to a certified maker'], ['fast', 'Answers within 24 hours', !s.hidden, 'Reply to requests the same day'], ['dealer', 'Authorised dealer', !!(s.authorised || []).length || !!s.factoryCert, 'Add a maker’s certificate']); }
    if (u.role === 'public') b.push(['owner', 'Home owner', ps.length > 0, 'A building on SiteProve in your name'], ['reporter', 'Safety reporter', (STATE.cases || []).some(c => c.by === u.name), 'Report a concern that gets checked'], ['prem', 'Premium member', !!u.premium, 'Upgrade on the Plans page']);
    if (u.role === 'admin') b.push(['audit', 'Every action logged', true, 'All views and changes are recorded'], ['two', 'Two-step sign-in', true, 'Required for staff'], ['cert', signed + ' certificates signed', signed > 0, 'Approve certificates for signing']);
    if (u.role === 'agent' || u.role === 'agency') b.push(['field', 'Field-checked photos', true, 'Live photo checks on every visit'], ['ontime', 'Reports on time', true, 'Submit within 48 hours of a visit']);
    if (signed) b.push(['signed', signed + ' certificate' + (signed > 1 ? 's' : '') + ' signed', true, 'Online, with consent recorded']);
    return b;
  }
  function timeline(u) {
    const ev = [];
    Object.values(STATE.certFlows || {}).forEach(f => f.parties.forEach(x => { if (x.status === 'signed' && V.myKeys && V.myKeys(u).includes(x.key)) ev.push({ t: x.at, what: 'Signed the certificate for ' + project(f.pid).name, k: 'sign', href: '#cert-' + f.pid }); }));
    (STATE.cases || []).forEach(c => (c.steps || []).forEach(s => { if (s.who === u.name) ev.push({ t: s.t, what: s.what + ' · ' + c.id, k: 'case', href: '#disputes' }); }));
    (STATE.disputes || []).forEach(d => d.log.forEach(s => { if (s.who === u.name || s.who === u.name.replace(/ \(sample\)/, '')) ev.push({ t: s.t, what: s.what + ' · ' + d.id, k: 'dsp', href: '#dispute-' + d.id }); }));
    (STATE.audit || []).filter(a => a.who === u.name).slice(0, 8).forEach(a => ev.push({ t: a.t, what: a.what, k: 'act' }));
    if (u.role === 'pro') projectsOf(u).slice(0, 4).forEach((p, i) => ev.push({ t: '2026-1' + (i % 2) + '-' + String(4 + i * 6).padStart(2, '0') + ' 10:0' + i, what: 'Signed off a stage check on ' + p.name, k: 'sign', href: '#p-' + p.id }));
    return ev.sort((a, b) => (b.t || '').localeCompare(a.t || '')).slice(0, 10);
  }
  function spark(vals) {
    const w = 520, h = 120, mn = Math.min(...vals) - 6, mx = Math.max(...vals) + 4, X = i => 10 + i * (w - 20) / (vals.length - 1), Y = v => h - 18 - (v - mn) / (mx - mn) * (h - 34);
    const d = vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Score over the last 12 months, from ${vals[0]}% to ${vals[11]}%">
      <path d="${d} L${X(11)},${h - 18} L${X(0)},${h - 18}Z" fill="rgba(245,184,28,.14)"/><path d="${d}" fill="none" stroke="#15212c" stroke-width="2"/>
      ${vals.map((v, i) => `<g class="spk"><circle cx="${X(i)}" cy="${Y(v)}" r="${i === 11 ? 5 : 3.2}" fill="${i === 11 ? '#f5b81c' : '#fff'}" stroke="#15212c" stroke-width="1.5"/><title>${MONTHS[i]}: ${v}%</title><text x="${X(i)}" y="${h - 3}" text-anchor="middle">${MONTHS[i]}</text></g>`).join('')}
    </svg>`;
  }
  function miniMap(ps) {
    const pts = ps.filter(p => G.inMap(p.lat, p.lng)).map(p => ({ p, r: record(p), ...G.toPx(p.lat, p.lng) }));
    if (!pts.length) return '<p class="small muted">No sites yet.</p>';
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y), pad = 80;
    let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    const w = Math.max(x1 - x0, 260), h = Math.max(y1 - y0, w * 0.6); x0 = (x0 + x1) / 2 - w / 2; y0 = (y0 + y1) / 2 - h / 2; const k = w / 500;
    const col = r => ({ full: '#2c7a4b', high: '#3d6b8c', part: '#d99a06', low: '#b5432f' })[r.sc.level.key];
    return `<svg class="pmap" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="${pts.length} sites on the map"><image href="${G.MAP.src}" x="0" y="0" width="${G.MAP.size}" height="${G.MAP.size}" preserveAspectRatio="none" opacity=".8"/>
      ${pts.map(p => `<a href="#p-${p.p.id}"><circle cx="${p.x}" cy="${p.y}" r="${9 * k}" fill="${col(p.r)}" stroke="#fff" stroke-width="${2 * k}"/><title>${esc(p.p.name)} · ${p.r.sc.pct}%</title></a>`).join('')}</svg>`;
  }
  const ICON = { id: 'M4 6h16v12H4zM8 10h3M8 14h5M15 10h2v4h-2z', phone: 'M8 3h8v18H8zM11 18h2', sig: 'M4 18c3-6 5-6 6-2s3 2 5-3 3 0 5 1M4 21h16', lic: 'M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6zM9 12l2 2 4-4', ten: 'M5 12l4 4L19 6', clean: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6', reg: 'M6 3h9l5 5v13H6zM9 13h6M9 17h6', tax: 'M5 5h14v14H5zM9 9l6 6M15 9h.01M9 15h.01', team: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0M12 20a6 6 0 0 1 10 0', chain: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', fast: 'M13 3L4 14h7l-1 7 9-11h-7z', dealer: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z', owner: 'M3 11l9-7 9 7v9H3z', reporter: 'M12 3l10 18H2zM12 10v5', prem: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z', audit: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5', two: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z', cert: 'M6 3h12v14l-6-3-6 3z', field: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', ontime: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', signed: 'M4 18c3-6 5-6 6-2s3 2 5-3 3 0 5 1' };
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || ICON.ten}"/></svg>`;
  function publicLink(u) { return u.role === 'pro' ? '#pro-' + u.pid : u.role === 'supplier' ? '#supply-' + u.sid : u.role === 'vendor' ? '#companies' : '#profile'; }

  V.profile = function () {
    const u = me();
    if (!u) return { title: 'Profile', nav: 'signin', html: '<section class="panel stack" style="max-width:560px"><h1>Profile</h1><p>Sign in to see your profile.</p><a class="btn primary" href="#signin">Sign in</a></section>' };
    const ps = projectsOf(u), sc = scoreOf(u, ps), hist = history(u, sc), bs = badges(u, ps), earned = bs.filter(b => b[2]).length;
    const p = u.pid ? pro(u.pid) : null, tl = timeline(u);
    const since = 2017 + hash(u.name) % 8;
    const html = `<div class="prof">
      <section class="prof-hero">
        <div class="prof-id"><i class="prof-av">${esc(u.ini)}</i><div><span class="prof-role">${esc(u.sub || u.role)}${u.premium ? ' · Premium' : ''}</span><h1>${esc(u.name)}</h1><p>${p ? esc(p.reg) + ' · ' + esc(p.body || '') : u.role === 'supplier' ? esc((SD.SUPPLIERS.find(x => x.id === u.sid) || {}).area || '') : u.role === 'admin' ? 'SiteProve administration' : 'Accra'} · on SiteProve since ${since}</p>
          <div class="prof-chips">${bs.filter(b => b[2]).slice(0, 4).map(b => `<span>${ico(b[0])}${esc(b[1])}</span>`).join('')}</div></div></div>
        <div class="prof-score"><div class="prof-ring" style="--p:${sc}"><b class="num">${sc}%</b></div><span>${esc(LABEL[u.role] || 'Score')}</span><span class="prof-delta ${hist[11] >= hist[10] ? 'up' : 'down'}">${hist[11] >= hist[10] ? '+' : ''}${hist[11] - hist[10]} this month</span></div>
      </section>
      <div class="prof-grid">
        <section class="panel prof-badges"><div class="panel-head"><h2>Badges</h2><span class="small muted">${earned} of ${bs.length} earned</span></div>
          <ul>${bs.map(b => `<li class="${b[2] ? 'on' : 'off'}" tabindex="0"><span class="bdg">${ico(b[0])}</span><b>${esc(b[1])}</b><span>${esc(b[3])}</span></li>`).join('')}</ul></section>
        <section class="panel"><div class="panel-head"><h2>Score over 12 months</h2><span class="small muted">Sample history · hover a month</span></div>${spark(hist)}</section>
        <section class="panel"><div class="panel-head"><h2>${u.role === 'admin' ? 'All sites' : 'Sites'}</h2><span class="small muted">${ps.length} on the map</span></div>${miniMap(ps)}</section>
        <section class="panel prof-share"><h2>Share my card</h2>
          <div class="pcard"><div><span class="pcard-k">SiteProve verified</span><b>${esc(u.name)}</b><span>${esc(u.sub || '')}</span>${p ? `<span class="code">${esc(p.reg)}</span>` : ''}<span class="pcard-sc">${sc}% · ${earned} badges</span></div><div class="qr" data-qr="${esc(u.key || u.name)}" data-qrurl="https://johnessien.github.io/pitch-room/siteprove/app/${publicLink(u)}"></div></div>
          <div class="row"><button class="btn primary" data-act="profshare" data-url="${publicLink(u)}">Share</button><button class="btn quiet" data-act="profcopy" data-url="${publicLink(u)}">Copy link</button></div>
          <p class="small muted">Anyone who scans it sees your checked details and score, never your phone number or documents.</p></section>
        <section class="panel prof-tl"><div class="panel-head"><h2>Recent activity</h2></div><ol>${tl.map(e => `<li class="${e.k}"><span class="code">${esc((e.t || '').slice(0, 10))}</span>${e.href ? `<a href="${e.href}">${esc(e.what)}</a>` : `<span>${esc(e.what)}</span>`}</li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ol></section>
        ${V.signatureEditor ? V.signatureEditor() : ''}
        ${u.role === 'supplier' && !u.sid.startsWith('mk-') ? `<section class="panel"><h2>Visibility</h2><p class="small muted">${(SD.SUPPLIERS.find(x => x.id === u.sid) || {}).hidden ? 'Hidden from the public map.' : 'Shown on the public map.'}</p><button class="btn" data-act="suptab" data-id="${u.sid}" data-k="business">Business settings</button></section>` : ''}
      </div></div>`;
    return { title: 'Profile', nav: 'portal', html };
  };
  const full = url => 'https://johnessien.github.io/pitch-room/siteprove/app/' + url;
  ACT.profcopy = async el => { try { await navigator.clipboard.writeText(full(el.dataset.url)); U.toast('Link copied.'); } catch (e) { U.toast('Copy this link: ' + full(el.dataset.url)); } };
  ACT.profshare = async el => { if (navigator.share) { try { await navigator.share({ title: 'My SiteProve card', url: full(el.dataset.url) }); return; } catch (e) { return; } } ACT.profcopy(el); };
})();
