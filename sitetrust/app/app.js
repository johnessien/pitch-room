import { $, $$, esc, ic, BRAND, st, save, onChange, resetDemo, modal, mh, closeTop, closeAll, toast, log, notify, unread, initPlatform, aiLive, ghsK, viewDoc, PROS, TRADES } from './ui.js';
import { BODIES } from './data.js';
import { LandMap } from './map.js';
import * as Client from './client.js';
import * as Vendor from './vendor.js';
import * as Admin from './admin.js';
import { syncPros } from './admin.js';
import * as LC from './lc.js';

const app = $('#app');
let cleanup = [];
export const addCleanup = (f) => cleanup.push(f);

export const PERSONAS = {
  visitor: { label: 'Visitor', home: 'home' },
  client: { label: 'Client', home: 'client', name: 'Ama Asante', init: 'AA' },
  vendor: { label: 'Professional', home: 'vendor', name: 'Owusu Electricals Ltd', init: 'OE' },
  admin: { label: 'SiteTrust admin', home: 'admin', name: 'Abena Kyei', init: 'AK' },
  lc: { label: 'Lands Commission desk', home: 'lc', name: 'Yaw Nyarko', init: 'YN' },
};
const ROLE_OF = (r) => r.startsWith('client') ? 'client' : r.startsWith('vendor') ? 'vendor' : r.startsWith('admin') ? 'admin' : r.startsWith('lc') ? 'lc' : 'visitor';

export function go(route) { if (location.hash.slice(1) === route) render(); else location.hash = route; }
export function setPersona(p, route) { const S = st(); S.persona = p; if (p === 'client') S.client.signedIn = true; save(); go(route || PERSONAS[p].home); }

// ---------- persona switcher (prototype only) ----------
function personaBar() {
  let el = $('#persona'); if (!el) { el = document.createElement('div'); el.id = 'persona'; el.className = 'persona glass'; document.body.appendChild(el); }
  const p = st().persona;
  el.innerHTML = `<span class="lbl">Prototype: viewing as</span>${Object.entries(PERSONAS).map(([k, v]) => `<button data-p="${k}" class="${k === p ? 'on' : ''}">${v.label}</button>`).join('')}<span class="sep"></span><button data-reset title="Put the sample data back to the start">Reset demo</button>`;
  $$('[data-p]', el).forEach(b => b.onclick = () => setPersona(b.dataset.p));
  $('[data-reset]', el).onclick = () => { resetDemo(); toast('Sample data reset'); render(); };
}

// ---------- shells ----------
export function topbar(active, links) {
  const S = st(), p = S.persona, P = PERSONAS[p];
  const n = p === 'client' ? unread('client') : 0;
  return `<header class="topbar"><a class="brand" href="#${p === 'visitor' ? 'home' : P.home}">${BRAND}SiteTrust</a>
    <nav class="nav">${links.map(([r, l]) => `<a href="#${r}" class="${active === r ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <div class="who">${p === 'visitor' ? `<button class="btn ghost sm" data-signin>Sign in</button><button class="btn pri sm" data-join>Create account</button>`
      : `<button class="ib bell" data-notes aria-label="Notifications">${ic('bell')}${n ? `<i>${n}</i>` : ''}</button><button class="row" data-acct style="border:0;background:none;gap:8px"><span class="av">${P.init}</span><span class="small" style="font-weight:560">${esc(P.name)}</span></button>`}</div></header>`;
}
// ---------- workspace shell (light, sidebar) used by client, professional and admin ----------
export function shell(active, nav, o = {}) {
  const S = st(), p = S.persona, P = PERSONAS[p]; const n = unread(o.notesTo || p);
  const item = (g) => g.h ? `<div class="ws-h">${g.h}</div>` : `<a href="#${g[0]}" class="${active === g[0] ? 'on' : ''}">${ic(g[2] || 'grid')}<span>${g[1]}</span>${g[3] ? `<b class="${g[4] ? 'hot' : ''}">${g[3]}</b>` : ''}</a>`;
  return `<div class="ws" id="ws"><aside class="ws-side" aria-label="Main menu"><a class="brand" href="#${P.home}">${BRAND}<span>SiteTrust</span></a>
    <div class="ws-space"><span class="sq" style="background:${o.color || '#13294B'}">${esc(o.init || P.init)}</span><div class="grow" style="min-width:0"><b>${esc(o.space || P.name)}</b><div class="tiny muted">${esc(o.spaceSub || P.label)}</div></div></div>
    <nav class="ws-nav">${nav.map(item).join('')}</nav>
    ${o.projects ? `<div class="ws-h">${o.projectsTitle || 'Projects'}</div><div class="ws-proj">${o.projects.map(x => `<a href="#${x.l}" class="${x.on ? 'on' : ''}" title="${esc(x.t)}"><i style="background:${x.c}"></i><span>${esc(x.t)}</span></a>`).join('')}</div>` : ''}
    <div class="ws-foot">${o.foot || ''}</div></aside>
    <div class="ws-main"><header class="ws-top"><button class="ib ws-burger" data-burger aria-label="Open menu">${ic('grid')}</button><div class="crumb">${o.crumb || ''}</div>
      <label class="ws-search" data-cmdk>${ic('search')}<input placeholder="Search pages, projects, people" aria-label="Search" readonly><kbd>Ctrl K</kbd></label>
      <button class="ib bell" data-notes="${esc(o.notesTo || p)}" aria-label="Notifications">${ic('bell')}${n ? `<i>${n}</i>` : ''}</button><button class="row ws-me" data-acct><span class="av" style="background:${o.avColor || 'var(--ink)'}">${esc(P.init)}</span><span class="small" style="font-weight:560">${esc(P.name)}</span></button></header>
    <main class="page" id="main"></main></div></div>`;
}
let cmdItems = [];
export function setSearch(items) { cmdItems = items; }
function openCmdk() { let sel = 0;
  modal(`<div class="cmdk"><input placeholder="Type to search pages, projects and people" aria-label="Search"><div class="res"></div></div>`, { cls: 'wide', bind: (m) => {
    const inp = $('input', m), res = $('.res', m); let shown = [];
    const draw = () => { const q = inp.value.trim().toLowerCase(); shown = cmdItems.filter(x => !q || (x.t + ' ' + (x.k || '')).toLowerCase().includes(q)).slice(0, 12); sel = Math.min(sel, Math.max(0, shown.length - 1));
      res.innerHTML = shown.length ? shown.map((x, i) => `<button data-i="${i}" class="${i === sel ? 'on' : ''}">${ic(x.i || 'arrowR')}<span>${esc(x.t)}</span><small>${esc(x.k || '')}</small></button>`).join('') : '<div class="empty small" style="padding:18px">Nothing matches. Try a project, a professional or a page name.</div>';
      $$('[data-i]', res).forEach(b => b.onclick = () => pick(+b.dataset.i)); };
    const pick = (i) => { const x = shown[i]; if (!x) return; closeTop(); const S = st(); if (x.tab) S._ptab = x.tab; if (x.stage) S._case = x.stage; save(); go(x.l); };
    inp.oninput = () => { sel = 0; draw(); }; inp.onkeydown = (e) => { if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); } else if (e.key === 'Enter') pick(sel); };
    draw(); setTimeout(() => inp.focus(), 30); } }); }
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && document.getElementById('ws')) { e.preventDefault(); openCmdk(); } });
function bindTop() {
  const a = $('[data-signin]'); a && (a.onclick = () => openAuth('signin'));
  const b = $('[data-join]'); b && (b.onclick = () => openAuth('join'));
  const n = $('[data-notes]'); n && (n.onclick = () => openNotes(n.dataset.notes || st().persona));
  const c = $('[data-acct]'); c && (c.onclick = () => openAccount());
  const k = $('[data-cmdk]'); k && (k.onclick = (e) => { e.preventDefault(); openCmdk(); });
  const bg = $('[data-burger]'); bg && (bg.onclick = () => $('#ws').classList.toggle('open'));
  $$('.ws-side a').forEach(a => a.addEventListener('click', () => $('#ws')?.classList.remove('open')));
}
export function openNotes(to) { const S = st(); const list = S.notes.filter(x => x.to === to); list.forEach(x => x.read = true); save();
  modal(mh('Notifications') + `<div class="mb">${list.length ? list.map(x => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line2);align-items:flex-start"><span class="dot ${x.read ? '' : 'warn'}" style="margin-top:7px"></span><div class="grow"><div>${esc(x.text)}</div><div class="muted tiny">${x.t}</div></div>${x.link ? `<button class="btn xs" data-l="${x.link}">Open</button>` : ''}</div>`).join('') : '<div class="empty">Nothing new. Updates from your professionals, the Lands Commission desk and payments appear here.</div>'}</div>`,
    { bind: m => $$('[data-l]', m).forEach(b => b.onclick = () => { closeTop(); go(b.dataset.l); }) }); }
function openAccount() { const S = st(), p = S.persona, P = PERSONAS[p];
  modal(mh(esc(P.name), PERSONAS[p].label) + `<div class="mb stack">${p === 'client' ? `<div class="vis"><div class="grow"><b>Profile visibility</b><div class="small muted">${S.client.visibility === 'private' ? 'Private. Only professionals you contact or hire can see your name and details.' : 'Public requests on. Your name is still hidden until you reply to someone.'}</div></div><button class="btn sm" data-l="client-requests">Change</button></div>
    <button class="btn" data-verify>${ic('shield')} View my verification</button>` : ''}${p === 'vendor' ? `<button class="btn" data-l="vendor-verify">${ic('shield')} Verification and documents</button>` : ''}
    <button class="btn" data-out>Sign out</button></div>`, { bind: m => { $$('[data-l]', m).forEach(b => b.onclick = () => { closeTop(); go(b.dataset.l); }); const v = $('[data-verify]', m); v && (v.onclick = () => { closeTop(); openVerify('client'); }); $('[data-out]', m).onclick = () => { closeTop(); setPersona('visitor'); }; } }); }

// ---------- auth ----------
export function openAuth(mode = 'signin', then) {
  const body = () => `${mh(mode === 'join' ? 'Create your SiteTrust account' : 'Sign in to SiteTrust', 'One account works on the website and the phone app.')}<div class="mb stack">
    <button class="btn" style="width:100%;height:46px" data-g><span style="width:22px;height:22px;border-radius:50%;border:1.5px solid var(--line);display:grid;place-items:center;font-weight:700;font-size:12px">G</span>Continue with Google</button>
    <div class="row muted small"><span class="grow" style="height:1px;background:var(--line)"></span>or use your email<span class="grow" style="height:1px;background:var(--line)"></span></div>
    <div><label class="f" for="em">Email address</label><input class="in" id="em" type="email" placeholder="you@example.com" value=""></div>
    ${mode === 'join' ? `<div><label class="f" for="nm">Full name</label><input class="in" id="nm" placeholder="As it appears on your ID"></div>` : ''}
    <button class="btn pri" style="width:100%;height:46px" data-email>${mode === 'join' ? 'Create account' : 'Email me a sign-in link'}</button>
    <div class="small muted">No password to remember: we send a link to your email. ${mode === 'join' ? 'Already registered?' : 'New here?'} <a href="#" data-swap>${mode === 'join' ? 'Sign in' : 'Create an account'}</a></div>
    <div class="tiny muted" style="padding:10px 12px;background:var(--paper);border-radius:8px">Prototype: "Continue with Google" opens Google's own sign-in window in the live service. Here it signs you in with sample details, and no password is asked for or kept.</div></div>`;
  const bind = (m) => {
    $('[data-swap]', m).onclick = (e) => { e.preventDefault(); closeTop(); openAuth(mode === 'join' ? 'signin' : 'join', then); };
    $('[data-g]', m).onclick = () => { const b = $('[data-g]', m); b.disabled = true; b.innerHTML = 'Connecting to Google (demo)'; setTimeout(() => { closeTop(); afterSignIn('google', mode, then); }, 700); };
    $('[data-email]', m).onclick = () => { const em = $('#em', m).value.trim() || 'ama.asante@example.com';
      m.innerHTML = mh('Check your email') + `<div class="mb stack"><p>We sent a sign-in link to <b>${esc(em)}</b>. It works once and expires in 15 minutes.</p><div class="docpage" style="font-family:var(--f)"><span class="wm">Sample email</span><b>Sign in to SiteTrust</b><p class="small" style="margin-top:8px">Hello, use the button below to sign in. If you did not ask for this, ignore this email.</p><button class="btn pri sm" data-open>Sign in to SiteTrust</button></div><div class="tiny muted">Prototype: press the button in the sample email to continue.</div></div>`;
      $('[data-close]', m).onclick = closeTop; $('[data-open]', m).onclick = () => { closeTop(); afterSignIn('email', mode, then); }; };
  };
  modal(body(), { bind });
}
function afterSignIn(how, mode, then) {
  if (mode === 'signin' && !then) return chooseRole(how, true);
  chooseRole(how, false, then);
}
function chooseRole(how, returning, then) {
  modal(mh(returning ? 'Welcome back. Which account?' : 'What brings you to SiteTrust?', returning ? 'You can hold more than one role on one account.' : 'You can add another role later.') + `<div class="mb stack">
    ${[['client', 'home', "I'm building, or buying land", 'Find checked professionals, check a plot, keep your money in escrow.'], ['vendor', 'tool', 'I offer a trade or service', 'Builders, electricians, plumbers, architects, surveyors, interior designers, land lawyers. As yourself, a team or a company.'], ['seller', 'map', "I'm selling land", 'Families, stools and owners. Get certified through the Lands Commission desk before you list.']].map(([k, i, t, d]) => `<button class="check" style="width:100%;text-align:left" data-r="${k}"><span style="color:var(--ink)">${ic(i)}</span><span class="grow"><b>${t}</b><br><span class="small muted">${d}</span></span></button>`).join('')}
    <div class="small muted">SiteTrust staff and Lands Commission officers are added by invitation. In this prototype use the bar at the bottom to see their screens.</div></div>`,
    { bind: m => $$('[data-r]', m).forEach(b => b.onclick = () => { const r = b.dataset.r; closeTop(); log(r === 'vendor' ? 'Owusu Electricals Ltd' : 'Ama Asante', r, `Signed in with ${how === 'google' ? 'Google' : 'an email link'}`);
      if (returning) { setPersona(r === 'vendor' ? 'vendor' : 'client', then); return; }
      if (r === 'seller') { setPersona('client', 'client-land'); setTimeout(() => Client.openSeller(), 50); return; }
      openVerify(r === 'vendor' ? 'vendor' : 'client', () => setPersona(r === 'vendor' ? 'vendor' : 'client', then)); }) });
}

// verification walkthrough. Nothing is compulsory in the prototype; every step can be viewed and simulated.
export const VSTEPS = {
  client: [['phone', 'phone', 'Phone number', 'We text a 6-digit code.'], ['id', 'id', 'Ghana Card or passport', 'Checked against the national ID record. Diaspora clients can use a passport.'], ['selfie', 'camera', 'A short selfie video', 'Matched to the photo on your ID so nobody can open an account in your name.']],
  vendor: [['phone', 'phone', 'Phone number', 'We text a 6-digit code.'], ['id', 'id', 'Ghana Card of the owner or director', 'Checked against the national ID record.'], ['selfie', 'camera', 'A short selfie video', 'Matched to the ID photo.'], ['licence', 'shield', 'Trade licence or certificate', 'For electricians: Energy Commission certificate. Architects: ARC. Surveyors: licensed surveyor. We check with the issuing body.'], ['biz', 'building', 'Business registration', 'Companies and registered businesses only. Checked with the Office of the Registrar of Companies.'], ['work', 'grid', 'Work samples and references', 'Photos, drawings or videos of past jobs, and two people we can call.']],
};
export function openVerify(role, done) {
  const S = st(); const state = role === 'vendor' ? S.vendorVerify : S.client.verified; const steps = VSTEPS[role];
  const isDone = k => role === 'vendor' ? state[k] === 'done' : !!state[k];
  const draw = (m) => { const n = steps.filter(s => isDone(s[0])).length;
    m.innerHTML = mh('Verify your account', `${n} of ${steps.length} done. You can look at every step now and finish later.`) + `<div class="mb"><div class="bar" style="margin-bottom:16px"><i style="width:${n / steps.length * 100}%;background:var(--green)"></i></div><div class="vlist">${steps.map(([k, i, t, d]) => `<div class="vi ${isDone(k) ? 'done' : ''}"><div class="ic">${ic(isDone(k) ? 'check' : i)}</div><div class="grow"><b>${t}</b><div class="small muted">${d}</div></div>${isDone(k) ? '<span class="badge ok">Done</span>' : `<button class="btn sm" data-s="${k}">Open</button>`}</div>`).join('')}</div>
      <p class="small muted" style="margin-top:14px">Why this matters: clients only see professionals whose checks have passed, and professionals only see a client's name once the client contacts them.</p></div><div class="mf"><button class="btn" data-later>Finish later</button><button class="btn pri" data-fin>Continue</button></div>`;
    $('[data-close]', m).onclick = () => { closeTop(); done && done(); }; $('[data-later]', m).onclick = () => { closeTop(); done && done(); }; $('[data-fin]', m).onclick = () => { closeTop(); done && done(); };
    $$('[data-s]', m).forEach(b => b.onclick = () => step(m, b.dataset.s)); };
  const step = (m, k) => { const s = steps.find(x => x[0] === k);
    const what = { phone: `<label class="f">Code sent to +44 7700 900218</label><div class="row">${[1, 2, 3, 4, 5, 6].map(() => `<input class="in" style="width:46px;text-align:center" maxlength="1" inputmode="numeric">`).join('')}</div>`,
      id: `<div class="grid2"><div><div class="small muted" style="margin-bottom:6px">What you would upload</div>${''}<div data-doc="ghana-card"></div></div><div class="stack small"><div class="check"><input type="radio" name="idt" checked><span>Ghana Card</span></div><div class="check"><input type="radio" name="idt"><span>Passport (diaspora)</span></div><label class="btn sm" style="width:fit-content">${ic('upload')} Choose a file<input type="file" hidden accept="image/*,.pdf"></label><span class="muted">Optional in the prototype.</span></div></div>`,
      selfie: `<div class="row" style="gap:16px"><div style="width:160px;height:200px;border-radius:50%/40%;border:3px dashed var(--line);display:grid;place-items:center;color:var(--muted)">${ic('camera')}</div><div class="small muted">On a phone the camera opens and asks you to turn your head slowly. On a laptop with no camera you can finish this step later on your phone. In this prototype you can simulate it.</div></div>`,
      licence: `<div data-doc="licence"></div>`, biz: `<div data-doc="biz"></div>`,
      work: `<div class="small muted">Add at least three past jobs with photos or drawings. Your profile shows them to clients. <button class="btn xs" data-l="vendor-profile">See my profile</button></div>` }[k];
    m.innerHTML = mh(s[2], s[3]) + `<div class="mb">${what}</div><div class="mf"><button class="btn" data-back>Back</button><button class="btn pri" data-sim>Simulate this step</button></div>`;
    $$('[data-doc]', m).forEach(d => d.innerHTML = '' + docMini(d.dataset.doc));
    $('[data-close]', m).onclick = () => draw(m); $('[data-back]', m).onclick = () => draw(m);
    const l = $('[data-l]', m); l && (l.onclick = () => { closeAll(); go('vendor-profile'); });
    $('[data-sim]', m).onclick = () => { if (role === 'vendor') state[k] = 'done'; else state[k] = true; log(role === 'vendor' ? 'Owusu Electricals Ltd' : 'Ama Asante', role, `Verification step done: ${s[2]}`); save(); draw(m); toast(s[2] + ': done'); }; };
  modal('', { bind: draw, cls: 'wide' });
}
import { sampleDoc } from './ui.js';
const docMini = (k) => sampleDoc(k, k === 'licence' ? { body: 'Energy Commission', name: 'Kwabena Owusu', grade: 'Certified Electrical Wiring Professional (commercial)' } : {});

// ---------- landing ----------
async function landing() {
  const S = st();
  app.innerHTML = topbar('home', [['home', 'Overview'], ['home-pros', 'Professionals'], ['home-land', 'Land'], ['home-money', 'How payment works']]) + `
  <section class="hero" id="hero"><div class="s3wrap"><div class="stage3d" id="stage3d"></div><div id="hs"></div></div>
    <div class="copy glass"><h1 class="disp">Build in Ghana with people you can check.</h1>
      <p class="lede">Find verified builders, electricians and architects. Check a plot with the Lands Commission before you pay. Your money waits in escrow until each stage is done.</p>
      <div class="row wrap"><button class="btn pri" data-gate="client-pros">Find a professional</button><button class="btn" data-gate="client-land">Check a plot of land</button></div>
      <div class="row small muted" style="margin-top:16px;gap:14px"><span class="row" style="gap:6px">${ic('lock', 'icon')} Your details stay private</span><span class="row" style="gap:6px">${ic('shield', 'icon')} Every professional checked</span></div></div>
    <div class="ctl glass" id="ctl">
      <div class="lab"><span>Building stage</span><span data-o="stage">Finishes</span></div><input type="range" min="1" max="5" step="1" value="5" data-c="stage" aria-label="Building stage">
      <div class="ticks">${['Footings', 'Walls', 'Slab', 'Roof', 'Finishes'].map((t, i) => `<span data-tick="${i + 1}" class="${i === 4 ? 'on' : ''}">${t}</span>`).join('')}</div>
      <div class="lab"><span>Sun over Kasoa, 18 November</span><span data-o="hour">3:30 pm</span></div><input type="range" min="6.3" max="18" step=".05" value="15.5" data-c="hour" aria-label="Time of day">
      <div class="row" style="margin-top:12px;justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="seg" data-c="mode"><button data-v="clay" class="on">Model</button><button data-v="real">Materials</button></div>
        <div class="seg" data-c="storeys"><button data-v="1">1 storey</button><button data-v="2" class="on">2 storeys</button></div><div class="seg" data-c="roof"><button data-v="flat" class="on">Flat roof</button><button data-v="hip">Hipped</button></div></div></div>
    <div class="drag-hint glass" id="dragHint">Drag to turn the house. Tap the yellow points.</div></section>

  <section class="band why" id="home-why"><div class="in-band"><p class="eyebrowless">Why SiteTrust exists</p>
    <div class="whygrid">${[['GH¢ 10.4bn', 'of contractor claims the state rejected in its 2026 audit. The reasons included duplicate payment certificates, inflated invoices and work that was never done.', 'Modern Ghana', 'https://www.modernghana.com/news/1449198/the-gh104-billion-question-what-ghanas-budget.html'],
      ['2 collapses', 'in Accra between March and June 2026. At Adenta, the developers had ignored stop-work orders.', 'Citi Newsroom', 'https://www.citinewsroom.com/2026/06/adenta-building-collapse-developers-ignored-stop-work-orders-report/'],
      ['All-time low', 'is how the President described confidence in land governance, because the same land is sold more than once.', 'Information Services Department', 'https://www.isd.gov.gh/president-mahama-lifts-ban-on-state-land-transactions-with-new-safeguards/']].map(([n, t, src, u]) => `<div class="why1"><div class="disp n">${n}</div><p>${t}</p><a href="${u}" target="_blank" rel="noopener" class="tiny">Source: ${src}</a></div>`).join('')}</div>
    <p class="whyline">A photo in a chat, a quote in a PDF and a transfer on a bank statement each prove one thing. SiteTrust ties them to the same decision, so you can see who did what, what it cost and why money moved.</p></div></section>

  <section class="band sheets" id="home-only"><div class="in-band"><h2 class="disp">Twelve things SiteTrust does that a WhatsApp group, a bank transfer and a PDF cannot.</h2>
    <p class="sub">Each one works in this prototype today. Open any of them and try it.</p>
    <div class="sheetgrid">${SHEETS.map((x, i) => `<article class="sheet" style="--d:${i}"><div class="sh-top"><span class="sh-no">ST-${String(i + 1).padStart(2, '0')}</span><span class="sh-who">${x[4]}</span></div><div class="sh-big disp">${x[0]}</div><h3>${x[1]}</h3><p>${x[2]}</p><button class="sh-go" data-demo="${i}">${ic('play', 'icon', 2.2)} See it live</button></article>`).join('')}</div></div></section>

  <section class="band follow" id="home-follow"><div class="in-band"><h2 class="disp">Follow one stage, from escrow to payout.</h2><p class="sub">The real Stage 3 record of the sample Kasoa house. Scroll, and watch the money and the checks move together.</p>
    <div class="fgrid"><div class="fstick"><div class="fview" id="fview"><div class="fimg on" data-fi="0"></div><div class="fimg" data-fi="1"></div><div class="fimg" data-fi="2"></div><div class="fimg" data-fi="3"></div><div class="fimg" data-fi="4"></div><span class="tiny fnote">3D model of the sample house</span></div>
      <div class="fled" id="fled"><div class="frow"><span>Stage 3 in escrow</span><b data-fv="gross">GH¢ 160,000</b></div><div class="frow" data-fr="1"><span>Retention, 5%</span><b>− GH¢ 8,000</b></div><div class="frow" data-fr="2"><span>Advance recovery</span><b>− GH¢ 21,000</b></div><div class="frow tot"><span data-fs>Held until the inspector signs</span><b data-fv="net">GH¢ 0 released</b></div></div></div>
      <ol class="fsteps">${FOLLOW.map(([t, b, who], i) => `<li data-fstep="${i}"><span class="fn">${i + 1}</span><div><span class="tiny muted">${who}</span><h3>${t}</h3><p>${b}</p></div></li>`).join('')}</ol></div>
    <div class="row" style="gap:10px;margin-top:20px"><button class="btn pri" data-demo="0">Open the Stage 3 case file</button><span class="small muted">Sample project and amounts.</span></div></div></section>

  <section class="band" id="home-pros"><div class="in-band"><h2 class="disp">One record, four ways in.</h2>
    <p class="sub">Clients, professionals, SiteTrust's own checkers and Lands Commission officers each get their own screen. They all read and write the same project record, so nothing is retyped and nothing goes missing.</p>
    <div class="doors">${[['client', 'Clients', 'Building at home or from abroad.', 'Search professionals, compare up to three, keep your profile private, post a request when you want offers, follow every payment.', '#E7ECF3'],
      ['vendor', 'Professionals', 'Builders, electricians, architects and more.', 'Get matched to requests in your trade and area. No browsing clients and no chasing. Quote, deliver, get paid by stage.', '#13294B'],
      ['admin', 'SiteTrust admin', 'The back office.', 'Live service health, the database, verification queues, land pre-checks, escrow reconciliation and a full audit trail.', '#18222E'],
      ['lc', 'Lands Commission desk', 'For officers, by agreement (pilot concept).', 'Receive cases already pre-checked, compare them with the registry, approve or send a requisition with advice, witness sales.', '#123B2E']].map(([k, t, s, d, bg]) => `<button class="door" data-door="${k}"><div class="mini" style="background:${bg}">${doorMini(k)}</div><h3>${t}</h3><p>${s}</p><div class="sees">${d}</div></button>`).join('')}</div>
    <div class="flowline" id="whosees"></div></div></section>

  <section class="band" id="home-ads" style="background:#fff;padding-top:60px;padding-bottom:60px"><div class="in-band"><div class="row wrap" style="align-items:flex-end;gap:16px"><div class="grow"><h2 class="disp">Clients looking right now.</h2><p class="sub">Clients are private unless they choose to post a card saying what they need. Verified professionals bid with an itemised quote or reach out.</p></div><button class="btn pri" data-gate="vendor-ads">Register as a professional to bid</button></div>
    <div class="adgrid" style="margin-top:24px">${st().publicAds.slice(0, 3).map(a => Client.adCard(a)).join('')}</div><p class="tiny muted" style="margin-top:10px">Sample clients.</p></div></section>
  <section class="band" id="home-land" style="background:#E5E9E2"><div class="in-band mapband"><div><h2 class="disp">A plot is a place, not a promise.</h2>
    <p class="sub">The map is drawn from OpenStreetMap. Tap an area to see the family selling, the price and which papers have been checked. Tap a plot to see its pillars, side lengths and bearings, and open the same spot in Google Maps.</p>
    <div class="stack small" style="margin-top:20px"><div class="row">${ic('check')} Sellers are certified through the Lands Commission before they can list.</div><div class="row">${ic('check')} Your money for the land waits in escrow until approval.</div><div class="row">${ic('check')} A lawyer is optional. A Lands Commission officer can witness the sale instead.</div></div>
    <button class="btn pri" style="margin-top:22px" data-gate="client-land">Open the full map</button></div><div class="mapframe" id="landMini"></div></div></section>

  <section class="band" id="home-money"><div class="in-band"><h2 class="disp">Money moves when the work does.</h2><p class="sub">You pay into escrow by bank transfer, card or mobile money. An independent inspector checks each stage on site and signs it before anything is released. Five percent is kept back until the defects period ends, and the builder's start-up advance is recovered in equal parts.</p>
    <div class="flow" style="margin-top:30px">${[['Client', 'Pays a stage into escrow', 'GH¢ 160,000'], ['Escrow', 'Held by a licensed bank partner', 'Held'], ['Stage check', 'Independent inspector on site, signs with a PIN', 'Passed'], ['Builder', 'Paid the same day, less 5% retention and GH¢ 21,000 advance recovery', 'GH¢ 131,000'], ['Retention', '5% released after 6 months', 'GH¢ 8,000']].map((n, i, a) => `<div class="node"><div class="muted tiny">${n[0]}</div><div class="v">${n[2]}</div><div class="small">${n[1]}</div></div>${i < a.length - 1 ? `<div class="arrow">${ic('arrowR')}</div>` : ''}`).join('')}</div>
    <p class="small muted" style="margin-top:14px">Land fees go straight to the Lands Commission and are shown on the receipt. SiteTrust's own fee is shown before you pay. Amounts here are an example.</p></div></section>

  <section class="band" style="background:#fff"><div class="in-band"><h2 class="disp">Who checks what.</h2><p class="sub">Every licence on a profile is checked with the body that issued it. Where a trade has no licensing body, we say so and check work samples and references instead.</p>
    <table class="tbl" style="margin-top:24px"><thead><tr><th>Trade</th><th>What we check it against</th></tr></thead><tbody>${Object.entries(BODIES).map(([k, v]) => `<tr><td><b style="font-weight:560">${esc(TRADES[k].label)}</b></td><td>${esc(v)}</td></tr>`).join('')}<tr><td><b style="font-weight:560">Registered businesses</b></td><td>Office of the Registrar of Companies</td></tr><tr><td><b style="font-weight:560">Everyone</b></td><td>Ghana Card (National Identification Authority) or passport, plus a selfie match</td></tr></tbody></table></div></section>
  <footer class="foot"><div class="in-band"><span>SiteTrust prototype, November 2026.</span><span>People, businesses, plots and amounts are sample data.</span><span>Map data © OpenStreetMap contributors (ODbL).</span><span>The Lands Commission desk is a pilot concept and is not run by or endorsed by the Lands Commission.</span></div></footer>`;
  bindTop();
  $$('.nav a').forEach(a => a.onclick = (e) => { e.preventDefault(); const id = a.getAttribute('href').slice(1); const t = id === 'home' ? document.body : document.getElementById(id); t && t.scrollIntoView({ behavior: 'smooth' }); });
  $$('[data-gate]').forEach(b => b.onclick = () => gate(b.dataset.gate));
  $$('[data-door]').forEach(b => b.onclick = () => { const k = b.dataset.door; if (k === 'client' || k === 'vendor') openAuth('join', PERSONAS[k].home); else setPersona(k); });
  whoSees();
  // map
  const lm = new LandMap($('#landMini'), { compact: true, mode: 'visitor', onAction: () => gate('client-land') }); cleanup.push(() => lm.destroy());
  // 3D
  heroInit().then(() => followInit()); sheetsInit();
}
const SHEETS = [
  ['2 signatures', 'Money moves only after two signatures.', 'The independent inspector signs the stage with a PIN. Then you press and hold to release it. Without both, nothing leaves escrow.', ['client', 'client-case'], 'Inspector, owner'],
  ['GH¢ 107,000 paid', 'A dispute freezes only the disputed share.', 'Dispute GH¢ 24,000 of a GH¢ 160,000 stage and the rest still reaches the builder, so one argument does not stop the site.', ['client', 'client-case'], 'Owner, builder'],
  ['SP-213', 'A receipt entered twice never counts.', 'Same receipt number, same supplier: flagged on arrival and kept out of the spend total until the builder corrects it.', ['client', 'client-project', 'spend'], 'Builder, owner'],
  ['0 overwrites', 'Nothing on the record is overwritten.', 'Correct a site log or a receipt and the earlier version stays, with the reason, for everyone on the project to see.', ['vendor', 'vendor-jobs', 'spend'], 'Everyone'],
  ['Twi to table', 'Speak on site. Get a table.', 'A voice note becomes rows of materials, labour and work. If the pay rate is missing, SiteTrust asks before it saves.', ['vendor', 'vendor-jobs', 'logs'], 'Site lead'],
  ['Ask', 'Ask your house a question.', '"Why is my money held?" gets a short answer built from your own records, with each record one tap away.', ['client', 'client'], 'Owner'],
  ['IR-15', 'Type a record number. Land on it.', 'Every inspection, receipt, log, contract and land case has an ID. Press Ctrl K, type it, and you are on the record.', ['client', 'client'], 'Everyone'],
  ['1 day', 'A quiet builder is noticed in a day.', 'The contract sets how often each professional updates. Miss an agreed day and it shows in red on the owner\'s home screen.', ['client', 'client'], 'Owner, builder'],
  ['Line by line', 'Quotes you can read line by line.', 'Quantities, units and rates, worked into a total. Read from a photo of a paper quote, then sent as CSV, PDF or an image.', ['client', 'client-requests'], 'Owner, professional'],
  ['LC-2041', 'Land is checked before land money moves.', 'Papers are pre-checked, then reviewed on the Lands desk (a pilot concept). A correction goes back to the owner with advice.', ['client', 'client-docs'], 'Owner, Lands desk'],
  ['5 working days', 'Nobody sits on a passed stage.', 'If a passed stage is not released within 5 working days, operations sees it in the exceptions list and reminds the owner.', ['admin', 'admin'], 'Operations'],
  ['1 record', 'One record from plot to handover.', 'Download the whole build: contracts, logs, receipts, inspections and payments, ready for a buyer, a bank or a court.', ['client', 'client-record'], 'Owner'],
];
const FOLLOW = [
  ['GH¢ 160,000 waits in escrow.', 'Ama pays stage 3 from London before the slab starts. The builder can see it is there, so the crew keeps working.', 'Owner'],
  ['The builder sends proof from site.', 'The inspector asked for the 7-day cube test. Adom Builders attaches the lab certificate from the Today list on their phone.', 'Contractor'],
  ['The inspector checks it on site.', 'Esi Mensah records six slab readings and the cement count. The app confirms she was on the plot.', 'Independent inspector'],
  ['She signs IR-15 with her PIN.', 'Every check has passed, so the stage passes. Ama gets a notice that opens this exact record.', 'Independent inspector'],
  ['Ama holds the button. The builder is paid.', 'GH¢ 131,000 goes to Adom Builders. Retention and the advance recovery are worked out for her, and the ledger writes every line at once.', 'Owner'],
];
function demo(i) { const x = SHEETS[i]; const [p, r, tab] = x[3]; const S = st(); S._case = 3; if (tab) S._ptab = tab; if (p === 'admin') { S._dview = S._dview || {}; S._dview.admin = 'exc'; } save(); setPersona(p, r); }
function followInit() {
  const sec = $('#home-follow'); if (!sec) return; const steps = $$('[data-fstep]', sec), imgs = $$('.fimg', sec), led = $('#fled');
  const VIEWS = [[3, [40, 22, 46]], [3, [18, 9, 22]], [3, [-24, 15, 30]], [3, [26, 30, 18]], [4, [34, 14, 38]]];
  let made = false; const make = async () => { if (made || !hero) return; made = true; try { await hero.ready; VIEWS.forEach(([sg, v], i) => { const u = hero.snapshot({}, sg, v); imgs[i].style.backgroundImage = `url(${u})`; }); } catch (e) { } };
  const io0 = new IntersectionObserver((en) => { if (en.some(e => e.isIntersecting)) { make(); if (!hero) setTimeout(make, 1500); } }, { rootMargin: '400px' }); io0.observe(sec); cleanup.push(() => io0.disconnect());
  const set = (k) => { steps.forEach((s, i) => s.classList.toggle('on', i === k)); imgs.forEach((m, i) => m.classList.toggle('on', i === k));
    led.querySelectorAll('[data-fr]').forEach(r => r.classList.toggle('in', k >= 4)); const net = $('[data-fv=net]', led), lab = $('[data-fs]', led);
    if (k >= 4) { countTo(net, 0, 131000, (v) => 'GH¢ ' + Math.round(v).toLocaleString('en-GB') + ' paid'); lab.textContent = 'Released to Adom Builders'; led.classList.add('paid'); } else { net.textContent = k >= 3 ? 'Ready to release' : 'GH¢ 0 released'; lab.textContent = k >= 3 ? 'Inspector signed. Waiting for Ama' : 'Held until the inspector signs'; led.classList.remove('paid'); } };
  const io = new IntersectionObserver((en) => { en.forEach(e => { if (e.isIntersecting) set(+e.target.dataset.fstep); }); }, { rootMargin: '-45% 0px -45% 0px' }); steps.forEach(s => io.observe(s)); cleanup.push(() => io.disconnect()); set(0); }
function countTo(el, from, to, fmt, ms = 900) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; } const t0 = performance.now(); const f = (t) => { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function sheetsInit() { $$('[data-demo]').forEach(b => b.onclick = () => demo(+b.dataset.demo));
  const io = new IntersectionObserver((en) => en.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: .2 }); $$('.sheet, .why1').forEach(x => io.observe(x)); cleanup.push(() => io.disconnect()); }
function gate(route) { const S = st(); if (S.persona !== 'visitor') return go(route); if (route.startsWith('vendor')) return openAuth('join', route); openAuth('join', route); }
function doorMini(k) {
  const bar = (w, c = 'rgba(19,41,75,.18)') => `<i style="display:block;height:7px;border-radius:4px;background:${c};width:${w}%;margin:5px 0"></i>`;
  if (k === 'client') return `<div style="padding:12px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;height:100%">${['#2E5E4E', '#1F5C99', '#7A3E4A'].map(c => `<div style="background:#fff;border-radius:6px;padding:6px"><div style="height:34px;border-radius:4px;background:${c};opacity:.85"></div>${bar(80)}${bar(50)}</div>`).join('')}</div>`;
  if (k === 'vendor') return `<div style="padding:12px;height:100%;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:14px 14px"><div style="background:#fff;border-radius:6px;padding:8px;width:70%"><b style="font-size:11px;color:#13294B">New request near you</b>${bar(90)}${bar(60)}</div><div style="background:#F2B705;border-radius:6px;padding:6px 8px;width:46%;margin-top:8px;font-size:11px;font-weight:600;color:#13294B">Send a quote</div></div>`;
  if (k === 'admin') return `<div style="padding:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;height:100%">${['#7FD8AE', '#7FD8AE', '#F6C866', '#7FD8AE', '#9CC2F2', '#7FD8AE'].map(c => `<div style="background:#1F2B38;border-radius:5px;padding:6px"><i style="display:block;width:8px;height:8px;border-radius:50%;background:${c}"></i>${bar(70, '#2C3A4A')}</div>`).join('')}</div>`;
  return `<div style="padding:12px;height:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px"><div style="background:#F3F4EF;border-radius:6px;padding:6px">${bar(80)}${bar(60)}${bar(70, '#FFE9A8')}</div><div style="background:#F3F4EF;border-radius:6px;padding:6px">${bar(80)}${bar(60)}${bar(70)}</div></div>`;
}
function whoSees() { const el = $('#whosees'); if (!el) return;
  const rows = [['Client name and contact', ['Owner', 'Only after the client reaches out', 'Yes, for checks', 'Only on a land case']], ['Client project details', ['Owner', 'Only for requests sent to them', 'Yes', 'Land details only']], ['Professional profile and licences', ['Yes', 'Owner', 'Yes', 'No']], ['Land documents', ['Owner', 'No', 'Pre-check only', 'Yes, for the case']], ['Payments', ['Their own', 'Their own payouts', 'All, for reconciliation', 'Fees on their cases']]];
  el.innerHTML = `<div class="row" style="margin-bottom:12px"><h3 style="font-size:17px">Who sees what</h3><span class="muted small">Clients are private by default.</span></div><table class="tbl"><thead><tr><th></th><th>Client</th><th>Professional</th><th>SiteTrust admin</th><th>Lands Commission desk</th></tr></thead><tbody>${rows.map(([r, v]) => `<tr><td><b style="font-weight:560">${r}</b></td>${v.map(x => `<td class="${x === 'No' ? 'muted' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }

let hero = null;
async function heroInit() {
  const el = $('#stage3d'); if (!el) return;
  let H; try { H = await import('./hero3d.js'); } catch (e) { el.innerHTML = `<div class="empty">The 3D view could not load here.</div>`; return; }
  if (!document.body.contains(el)) return;
  const hs = $('#hs'); const LBL = { plot: ['Plot 14, Kasoa', 'Boundary checked'], build: ['Stage 3 of 5', 'Beams and slab'], money: ['GH¢ 160,000', 'Held in escrow'] };
  hs.innerHTML = Object.entries(LBL).map(([k, [a, b]]) => `<div class="hs" data-hs="${k}"><span class="pulse"></span><button class="glass"><i>${k === 'money' ? 'GH¢' : k === 'plot' ? ic('pin', 'icon', 2) : ic('building', 'icon', 2)}</i><span><b style="font-weight:620">${a}</b> <span class="muted">${b}</span></span></button></div>`).join('');
  $$('.hs i').forEach(i => { i.style.fontSize = '9px'; $$('svg', i).forEach(s => { s.style.width = '13px'; s.style.height = '13px'; }); });
  try { hero = new H.Hero(el, { offsetX: .6, onFrame: (pts) => pts.forEach(p => { const e = hs.querySelector(`[data-hs="${p.id}"]`); if (e) { e.style.transform = `translate(${p.x}px,${p.y}px) translate(-12px,-50%)`; e.style.display = p.vis ? '' : 'none'; } }), onInteract: () => { const d = $('#dragHint'); d && (d.style.opacity = 0); } }); }
  catch (e) { el.innerHTML = `<div class="empty" style="padding-top:200px">3D needs WebGL, which this browser has turned off.</div>`; return; }
  window.__hero = hero;
  cleanup.push(() => { hero && hero.dispose(); hero = null; });
  const C = $('#ctl'), stages = ['Footings', 'Walls to lintel', 'Beams and slab', 'Roof', 'Finishes'];
  const setStage = v => { hero.setStage(v); $('[data-o=stage]', C).textContent = stages[v - 1]; $$('[data-tick]', C).forEach(t => t.classList.toggle('on', +t.dataset.tick === v)); $('[data-c=stage]', C).value = v; };
  $('[data-c=stage]', C).oninput = e => setStage(+e.target.value); $$('[data-tick]', C).forEach(t => t.onclick = () => setStage(+t.dataset.tick));
  $('[data-c=hour]', C).oninput = e => { const h = +e.target.value; hero.setHour(h); const hh = Math.floor(h), mm = Math.round((h - hh) * 60 / 5) * 5; $('[data-o=hour]', C).textContent = `${hh > 12 ? hh - 12 : hh}:${String(mm % 60).padStart(2, '0')} ${hh >= 12 ? 'pm' : 'am'}`; };
  const seg = (k, f) => $$(`[data-c=${k}] button`, C).forEach(b => b.onclick = () => { $$(`[data-c=${k}] button`, C).forEach(x => x.classList.toggle('on', x === b)); f(b.dataset.v); });
  seg('mode', v => hero.setMode(v)); seg('storeys', v => hero.setVariant({ storeys: +v })); seg('roof', v => hero.setVariant({ roof: v }));
  $$('.hs').forEach(e => { e.onmouseenter = () => { hero.controls.autoRotate = false; }; e.querySelector('button').onclick = (ev) => { hero.controls.autoRotate = false; hotCard(e.dataset.hs, ev); }; });
}
function hotCard(k, ev) {
  $$('.hcard').forEach(x => x.remove()); const r = $('#hero').getBoundingClientRect();
  const T = { plot: ['Plot 14, Ansah family, Kasoa', 'Pillars checked by a licensed surveyor. Lands Commission search came back clean. The case is on the Lands Commission desk for approval.', 'See the plot on the map', 'client-land'],
    build: ['Stage 3: beams and slab', 'Adom Builders posted 6 site updates this week. The quantity surveyor visits on Friday to check the slab before money moves. Drag the building stage slider to see each stage.', 'Follow the build', 'client'],
    money: ['GH¢ 160,000 held in escrow', 'Paid by Ama from London on 10 November. It is released to the builder only after the stage check passes. 5% is kept back as retention.', 'See how payment works', 'client-money'] }[k];
  const c = document.createElement('div'); c.className = 'hcard glass'; const W = $('.s3wrap').getBoundingClientRect(); c.innerHTML = `<div class="row"><h4 class="grow">${T[0]}</h4><button class="ib" style="width:28px;height:28px" aria-label="Close">${ic('x')}</button></div><p class="small">${T[1]}</p><button class="btn pri sm">${T[2]}</button><div class="tiny muted" style="margin-top:8px">Sample project</div>`;
  const x = Math.max(8, Math.min(ev.clientX - W.left + 16, W.width - 308)), y = Math.min(Math.max(ev.clientY - W.top - 40, 10), W.height - 240); c.style.left = x + 'px'; c.style.top = y + 'px';
  $('.s3wrap').appendChild(c); c.querySelector('.ib').onclick = () => c.remove(); c.querySelector('.btn.pri').onclick = () => gate(T[3]);
}

// ---------- router ----------
function render() {
  cleanup.forEach(f => { try { f(); } catch (e) { } }); cleanup = []; closeAll();
  const S = st(); let r = location.hash.slice(1) || (S.persona === 'visitor' ? 'home' : PERSONAS[S.persona].home);
  const [base, ...rest] = r.split('-'); const role = ROLE_OF(r);
  if (role === 'visitor' && r.startsWith('home')) { if (S.persona !== 'visitor' && r === 'home') { /* allow signed-in people to view the public page too */ } landing(); if (r !== 'home') setTimeout(() => { const t = document.getElementById(r); t && t.scrollIntoView({ behavior: 'smooth' }); }, 60); }
  else if (role !== 'visitor') { if (S.persona !== role) { S.persona = role; if (role === 'client') S.client.signedIn = true; save(); }
    const mod = { client: Client, vendor: Vendor, admin: Admin, lc: LC }[role]; mod.render(app, r, { go, topbar, shell, setSearch, bindTop, addCleanup, openAuth, openVerify }); }
  else landing();
  personaBar(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
let rT = 0; onChange(() => { /* other roles' changes are visible on next view; refresh badges */ personaBar(); });
initPlatform().then(live => { window.__aiLive = live; });
syncPros();
render();
