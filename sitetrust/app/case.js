// Stage case file: one record per stage for agreement, evidence, inspection and payout, shared by owner, professional and the inspection desk.
// Also: the project assistant ("Ask about this project"), the payment rules and the build record.
import { $, $$, esc, ic, st, save, modal, mh, closeTop, toast, log, notify, ghs, pro, aiLive } from './ui.js';
import { STAGES } from './data.js';
import { finish, signInspection, openDispute, correctRecord, updateFlags } from './project.js';

const RET = 0.05, RECOVER = 21000; // retention on each stage gross; mobilisation advance recovered over stages 2 to 5
const PLAN = [['2 Sep', '19 Sep'], ['22 Sep', '10 Oct'], ['15 Oct', '14 Nov'], ['17 Nov', '19 Dec'], ['5 Jan', '27 Feb']];
const REQ = [[/thickness/i, 'Readings at 6 points, taken on site', 'qs'], [/Steel/i, 'Photo of the steel with a tape measure', 'qs'], [/cube/i, 'Lab certificate for the 7-day cube test', 'vendor'], [/Cement used/i, 'Store count against the bill of quantities', 'qs']];
const SAMPLE_ANS = [/thickness/i, '150, 152, 149, 150, 151, 150'], CEMENT_ANS = '298 of 320 bags';
let FLASH = null; const LASTV = {}; export const flash = (f) => { FLASH = f; };
let M3 = null; // one 3D model kept across redraws
let SAMPLE = null; async function sampler() { if (SAMPLE !== null) return SAMPLE; try { SAMPLE = (window.claude && await window.claude.use('sample')) || false; } catch (e) { SAMPLE = false; } return SAMPLE; }

// ---------------- payment rules ----------------
const stageEntry = (k) => st().ledger.find(l => l.to === 'Escrow' && new RegExp('^Stage ' + k + ',').test(l.what) && !/frozen/i.test(l.what));
export const inspFor = (k) => st().inspections.find(r => r.stage === k);
export function calc(k) {
  const S = st(), base = STAGES[k - 1][1];
  const changes = (S.contract.changes || []).filter(c => (c.stage || S.project.stage) === k);
  const approved = changes.filter(c => c.st === 'approved').reduce((a, c) => a + (+c.cost || 0), 0);
  const gross = base + approved, ret = Math.round(gross * RET), rec = k >= 2 ? RECOVER : 0;
  const frozen = (S.disputes || []).filter(d => d.stage === k && !d.closed).reduce((a, d) => a + d.amt, 0);
  const net = gross - ret - rec, eligible = Math.max(0, net - frozen);
  const e = stageEntry(k), r = inspFor(k);
  const released = k < S.project.stage || (e && e.st === 'released');
  const funded = released || (e && e.st === 'held');
  const insp = released ? 'passed' : r ? r.status : (k > S.project.stage ? 'not yet' : 'passed');
  let state = released ? 'released' : !funded ? 'unfunded' : insp !== 'passed' ? (insp === 'ready' ? 'sign' : 'open') : frozen >= net ? 'hold' : frozen ? 'partial' : 'eligible';
  return { k, name: STAGES[k - 1][0], base, approved, pending: changes.filter(c => c.st !== 'approved'), changes, gross, ret, rec, frozen, net, eligible, funded, released, insp, state, entry: e, r };
}
const STATE = {
  unfunded: ['todo', 'Not funded yet', 'The owner pays this stage into escrow before work starts.'],
  open: ['prog', 'Inspection open', 'Money is held. The builder sends any missing proof and the inspector checks it.'],
  sign: ['wait', 'Waiting for signature', 'Every check has passed. The independent inspector signs the report.'],
  eligible: ['wait', 'Ready to release', 'The inspection passed. The owner confirms the release.'],
  partial: ['flag', 'Part in dispute', 'The disputed amount stays held. The rest can be released.'],
  hold: ['flag', 'On hold', 'The whole net amount is in dispute. Nothing can be released until it is settled.'],
  released: ['done', 'Released', 'Paid to the builder. Retention is kept until 6 months after handover.'],
};
const PILL = { todo: 'clock', prog: 'play', wait: 'eye', done: 'check', flag: 'flag' };
const pill = (k, t) => `<span class="pill ${k}">${ic(PILL[k], 'icon', 2.2)}${esc(t)}</span>`;
export function stageState(k) { const c = calc(k); return { c, s: STATE[c.state] }; }
export function nextActor(c) {
  if (c.state === 'unfunded') return ['Ama Asante (owner)', 'Fund the stage'];
  if (c.state === 'open') { const r = c.r; const v = r && r.items.some((it, i) => !it[1] && reqFor(it[0])[2] === 'vendor'); return v ? ['Adom Builders', 'Send the cube test certificate'] : ['Esi Mensah (inspector)', 'Finish the checks on site']; }
  if (c.state === 'sign') return ['Esi Mensah (inspector)', 'Sign ' + c.r.id];
  if (c.state === 'eligible' || c.state === 'partial') return ['Ama Asante (owner)', 'Confirm the release'];
  if (c.state === 'hold') return ['SiteTrust operations', 'Book a second verifier'];
  return c.k < 5 && !calc(c.k + 1).funded ? ['Ama Asante (owner)', `Fund stage ${c.k + 1} before it starts`] : ['Nobody', 'Stage closed'];
}
export function releaseStage(k, who = 'Ama Asante') {
  const S = st(), c = calc(k); if (!['eligible', 'partial'].includes(c.state) || !c.entry || c.entry.st === 'released') return false;
  c.entry.st = 'released';
  S.ledger.unshift({ t: 'Today', from: 'Escrow', to: 'Adom Builders Ltd', what: `Stage ${k} released after ${c.r ? c.r.id : 'its check'} passed, less ${ghs(c.rec)} advance recovery${c.frozen ? ` and ${ghs(c.frozen)} held in dispute` : ''}`, amt: c.eligible, how: 'Bank', st: 'paid' }, { t: 'Today', from: 'Escrow', to: 'Retention', what: `5% retention, stage ${k}`, amt: c.ret, how: 'Held', st: 'held' });
  if (c.frozen) S.ledger.unshift({ t: 'Today', from: 'Dispute hold', to: 'Escrow', what: `Stage ${k}, frozen in dispute`, amt: c.frozen, how: 'Held', st: 'held' });
  log(who, 'client', `Released stage ${k}: ${ghs(c.eligible)} to Adom Builders, ${ghs(c.ret)} retention, ${ghs(c.rec)} advance recovered${c.frozen ? ', ' + ghs(c.frozen) + ' still frozen' : ''}`, 'money');
  notify('vendor:adom', `Stage ${k} released: ${ghs(c.eligible)} is on its way`, 'vendor-case'); notify('admin', `Stage ${k} of the Kasoa house released: ${ghs(c.eligible)}`, 'admin-case'); save(); return true;
}
export function fundStage(k) { const S = st(), c = calc(k); if (c.funded) return false;
  S.ledger.unshift({ t: 'Today', from: 'Ama Asante', to: 'Escrow', what: `Stage ${k}, ${c.name.toLowerCase()}`, amt: c.gross, how: 'Bank transfer', st: 'held' });
  log('Ama Asante', 'client', `Paid ${ghs(c.gross)} into escrow for stage ${k}`, 'money'); notify('vendor:adom', `Stage ${k} is funded: ${ghs(c.gross)} held in escrow`, 'vendor-case'); save(); return true; }
export const reqFor = (q) => REQ.find(([re]) => re.test(q)) || [null, 'Evidence', 'qs'];

// ---------------- evidence: proof from the builder ----------------
export function sendProof(r, i, done) {
  const it = r.items[i], need = reqFor(it[0])[1];
  modal(mh(`Send proof for ${r.id}`, `${esc(it[0])}. Asked for: ${esc(need)}.`) + `<div class="mb stack"><label class="drop" style="display:flex;gap:10px;align-items:center;padding:14px;border:1.5px dashed var(--ws-line);border-radius:10px;cursor:pointer">${ic('upload')}<span class="grow small">Take a photo or choose the certificate<br><span class="muted tiny">Photo or image file. It is attached to ${r.id} and the stage record.</span></span><input type="file" accept="image/*" hidden data-f></label><div class="tiny muted" data-fn></div>
    <div><label class="f">What it shows</label><input class="in" id="pf-n" value="${/cube/i.test(it[0]) ? 'Cube test: 21.4 N/mm² at 7 days, Ghana Standards Authority lab, certificate CT-5531' : ''}"></div><button class="btn sm ghost" data-smp style="width:fit-content">Use a sample certificate</button></div>
    <div class="mf"><button class="btn" data-close>Cancel</button><button class="btn pri" data-ok>Send to the inspector</button></div>`, { cls: 'wide', bind: m => {
      let img = ''; $('[data-f]', m).onchange = (e) => { const f = e.target.files[0]; if (!f) return; $('[data-fn]', m).textContent = 'Attached: ' + f.name; const fr = new FileReader(); fr.onload = () => { img = fr.result.length < 400000 ? fr.result : ''; }; fr.readAsDataURL(f); };
      $('[data-smp]', m).onclick = () => { img = 'sample'; $('[data-fn]', m).textContent = 'Attached: sample lab certificate CT-5531.png'; };
      $('[data-ok]', m).onclick = () => { const note = $('#pf-n', m).value.trim(); if (!note) return toast('Say what the proof shows.'); if (!img) return toast('Attach a photo or use the sample certificate.');
        r.ev = r.ev || {}; (r.ev[i] = r.ev[i] || []).push({ by: 'Adom Builders', at: 'Today ' + new Date().toTimeString().slice(0, 5), note, img });
        it[1] = note; it[2] = null; (r.asks || []).forEach(a => { if (a.item === i && a.who === 'vendor') a.done = true; });
        notify('admin', `Adom Builders sent proof for ${r.id}: ${it[0]}`, 'admin-case'); notify('client', `New proof on ${r.id}: ${note.slice(0, 60)}`, 'client-case');
        log('Adom Builders Ltd', 'vendor', `Sent proof for ${r.id}: ${it[0]}`); finish(r); save(); closeTop(); toast('Sent. The inspector is told.'); FLASH = { row: i }; done && done(); };
    } });
}
// ---------------- inspection desk ----------------
function inspectorRecord(r, i, done) { const it = r.items[i]; const sample = /thickness/i.test(it[0]) ? SAMPLE_ANS[1] : /Cement/i.test(it[0]) ? CEMENT_ANS : 'Checked';
  modal(mh(`Record on site: ${r.id}`, esc(it[0])) + `<div class="mb stack"><div><label class="f">Reading or finding</label><input class="in" id="ir-a" value="${esc(it[1] || sample)}"></div><p class="tiny muted">In the live app this must be entered on site: the location check confirms it.</p></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn pri" data-ok>Save the reading</button></div>`,
    { bind: m => $('[data-ok]', m).onclick = () => { it[1] = $('#ir-a', m).value.trim(); it[2] = null; log('Esi Mensah (QS)', 'vendor', `Recorded on ${r.id}: ${it[0]} = ${it[1]}`); finish(r); save(); closeTop(); FLASH = { row: i }; done(); } }); }
function judge(r, i, ok, done) { const it = r.items[i];
  if (ok) { it[2] = true; log('Esi Mensah (QS)', 'vendor', `Passed check on ${r.id}: ${it[0]}`); finish(r); save(); FLASH = { row: i }; return done(); }
  modal(mh('Fail this check', esc(it[0])) + `<div class="mb"><label class="f">What must be fixed</label><textarea class="in" id="fj">Cube strength below 16 N/mm² at 7 days. Take new cubes from the next pour and send the lab result.</textarea></div><div class="mf"><button class="btn" data-close>Cancel</button><button class="btn warn" data-ok>Fail and send back</button></div>`,
    { bind: m => $('[data-ok]', m).onclick = () => { const why = $('#fj', m).value; it[2] = false; r.asks = r.asks || []; r.asks.push({ to: 'Adom Builders', who: 'vendor', q: why, item: i }); it[1] = '';
      notify('vendor:adom', `${r.id} sent back: ${why.slice(0, 70)}`, 'vendor-case'); notify('client', `${r.id}: a check failed and went back to the builder`, 'client-case'); log('Esi Mensah (QS)', 'vendor', `Failed check on ${r.id}: ${it[0]}. ${why}`, 'warn'); finish(r); save(); closeTop(); FLASH = { row: i }; done(); } }); }
function signModal(r, done) {
  modal(mh(`Sign ${r.id}`, 'Signing passes the stage. Only the assigned independent inspector can sign.') + `<div class="mb stack"><div class="small" style="background:#F6F8FB;border-radius:8px;padding:10px 12px">${r.items.map(it => `<div class="row" style="padding:3px 0">${ic('check')} <span class="grow">${esc(it[0])}</span><span class="muted">${esc(it[1])}</span></div>`).join('')}<div class="row" style="padding:3px 0">${ic('check')} <span class="grow">Inspector on site (location check)</span><span class="muted">Yes</span></div></div>
    <div><label class="f">Inspector PIN</label><input class="in" id="sg-p" inputmode="numeric" maxlength="4" placeholder="4 digits" style="max-width:160px;letter-spacing:.3em"></div><p class="tiny muted">Demo desk PIN: 2121. In a pilot the inspector signs on their own device.</p></div>
    <div class="mf"><button class="btn" data-close>Cancel</button><button class="btn pri" data-ok>Sign and pass stage ${r.stage}</button></div>`, { bind: m => $('[data-ok]', m).onclick = () => { if ($('#sg-p', m).value !== '2121') return toast('That PIN is not right. The demo PIN is 2121.'); signInspection(r); closeTop(); toast(`${r.id} signed. Stage ${r.stage} can be released.`); FLASH = { row: 'sig', sheet: true }; done(); } });
}

// ---------------- the case file ----------------
let ROLE = 'client';
export function caseFile(m, role, ctx) {
  ROLE = role; const S = st(); S._case = S._case || S.project.stage; const k = S._case; const c = calc(k), s = STATE[c.state], r = c.r; const tab = S._ctab || 'evidence';
  const desk = role === 'admin';
  const who = nextActor(c);
  const strip = STAGES.map(([n], i) => { const x = calc(i + 1); const ss = STATE[x.state]; return `<button class="cstage ${i + 1 === k ? 'on' : ''}" data-stage="${i + 1}" aria-pressed="${i + 1 === k}"><span class="tiny muted">Stage ${i + 1}</span><b>${esc(n)}</b>${pill(ss[0], ss[1])}</button>`; }).join('');
  const steps = [['Funded', c.funded], ['Proof in', r ? r.items.every(it => it[1]) : c.released], ['Checks passed', r ? r.items.every(it => it[2] === true) && r.gps : c.released], ['Inspector signed', c.insp === 'passed'], ['Owner released', c.released]];
  const firstOpen = steps.findIndex(x => !x[1]);
  m.innerHTML = `<div class="dhead"><div class="grow"><h1>Stage ${k} case file</h1><p>${esc(c.name)}. Contract ${esc(S.contract.id)}${r ? `, inspection ${r.id}` : ''}. ${role === 'client' ? 'Everything that decides this payment, in one place.' : role === 'vendor' ? 'What the owner and the inspector see for this stage.' : 'Inspection desk. You are acting as the independent inspector, Esi Mensah (demo).'}</p></div><button class="btn sm" data-l="${role}-project" data-tab="chat">${ic('chat')} Project chat</button></div>
  <div class="cstrip">${strip}</div>
  <div class="cgrid">
    <section class="card cmain"><div class="cgate"><div class="grow"><div class="tiny muted">Current gate</div><h2>${esc(s[1])}</h2><p class="small" style="margin:4px 0 0;color:var(--ws-2)">${esc(s[2])}</p></div><div class="cnext"><span class="tiny muted">Next to act</span><b>${esc(who[0])}</b><span class="small">${esc(who[1])}</span></div></div>
      <ol class="ctrack">${steps.map(([t, ok], i) => `<li class="${ok ? 'ok' : i === firstOpen ? 'now' : ''}"><i>${ok ? ic('check', 'icon', 2.6) : i + 1}</i><span>${t}</span></li>`).join('')}</ol>
      <div class="views" role="tablist" style="margin:10px 16px 0">${[['evidence', 'Evidence and checks', 'eye'], ['agreement', 'Agreement', 'doc'], ['payout', 'Payout', 'money'], ['history', 'History', 'clock']].map(([t, l, i]) => `<button role="tab" class="${t === tab ? 'on' : ''}" aria-selected="${t === tab}" data-ctab="${t}">${ic(i)}${l}</button>`).join('')}</div>
      <div class="cb" id="ctab"></div></section>
    <aside class="cside">${sheet(c, role)}<section class="card cmodel"><div class="ch"><h3 class="grow">The build, as checked</h3><span class="sub">3D, stage ${k}${k > S.project.stage ? ', as planned' : ''}</span></div><div id="cm3d-slot" class="cm3d"><div class="small muted" style="padding:16px">Loading the model…</div></div></section>${role === 'client' ? `<section class="card"><div class="ch"><h3 class="grow">Ask about this project</h3></div><div class="cb">${askBox('small')}</div></section>` : ''}</aside>
  </div>`;
  const redraw = () => caseFile(m, role, ctx);
  $$('[data-stage]', m).forEach(b => b.onclick = () => { st()._case = +b.dataset.stage; save(); redraw(); });
  $$('[data-ctab]', m).forEach(b => b.onclick = () => { st()._ctab = b.dataset.ctab; save(); redraw(); });
  $$('[data-l]', m).forEach(b => b.onclick = () => { if (b.dataset.tab) { st()._ptab = b.dataset.tab; save(); } ctx.go(b.dataset.l); });
  const el = $('#ctab', m); ({ evidence: tabEvidence, agreement: tabAgreement, payout: tabPayout, history: tabHistory }[tab] || tabEvidence)(el, c, role, redraw, ctx);
  bindSheet(m, c, role, redraw); bindAsk(m, ctx);
  // reactive feedback: highlight what changed and count money to its new value
  const prevV = LASTV[k], nowV = c.released ? c.net - c.frozen : c.eligible; LASTV[k] = nowV;
  if (FLASH) { const f = FLASH; FLASH = null;
    if (f.row != null) { const tr = $(`#ctab tr[data-row="${f.row}"]`, m); if (tr) { tr.classList.add('flash'); tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    if (f.sheet) { const sh = $('.csheet', m); sh.classList.add('flash'); setTimeout(() => sh.classList.remove('flash'), 1400); }
    const now = $('.ctrack li.now', m), prevDone = $$('.ctrack li.ok', m); prevDone.length && prevDone[prevDone.length - 1].classList.add('pop'); }
  if (prevV != null && prevV !== nowV) { const b = $('.csheet .crow.big b', m); if (b) countUp(b, prevV, nowV); }
  mount3D(m, c, ctx);
}
function countUp(el, a, b) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = performance.now(); const f = (t) => { const p = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - p, 3); el.textContent = ghs(Math.round(a + (b - a) * e)); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function pinsFor(c) { const r = c.r; const passed = r ? r.items.filter(it => it[2] === true).length : 0;
  return { build: [c.released || (r && r.status === 'passed') ? '#1baf7a' : '#eda100', r ? `${esc(c.name)}: ${passed} of ${r.items.length} checks passed` : esc(c.name), 'evidence'],
    plot: [r && r.gps ? '#1baf7a' : '#C9CFD8', r ? (r.gps ? 'Inspector was on site' : 'Inspector not on site yet') : 'Plot 14, Kasoa', 'evidence'],
    money: [c.released ? '#1baf7a' : c.funded ? '#2a78d6' : '#C9CFD8', c.released ? `${ghs(c.net - c.frozen)} paid` : c.funded ? `${ghs(c.gross)} held` : 'Not funded yet', 'payout'] }; }
async function mount3D(m, c, ctx) {
  const slot = $('#cm3d-slot', m); if (!slot) return;
  if (M3 && M3.dead) M3 = null;
  if (!M3) { M3 = { host: document.createElement('div') }; M3.host.style.cssText = 'position:absolute;inset:0'; M3.pins = document.createElement('div'); M3.host.appendChild(M3.pins);
    ctx.addCleanup(() => { if (M3) { M3.dead = true; try { M3.hero && M3.hero.dispose(); } catch (e) { } M3 = null; } });
    try { const H = await import('./hero3d.js'); if (!M3) return; M3.hero = new H.Hero(M3.host, { quality: 'low', stage: c.k, hour: 15.5, onFrame: (pts) => pts.forEach(p => { const e = M3 && M3.pins.querySelector(`[data-pin="${p.id}"]`); if (e) { const W = M3.host.clientWidth, x = Math.max(4, Math.min(p.x - 10, W - e.offsetWidth - 6)); e.style.transform = `translate(${x}px,${p.y}px) translate(0,-50%)`; e.style.display = p.vis ? '' : 'none'; } }) });
      M3.hero.camera.position.set(26, 16, 31); M3.hero.controls.autoRotateSpeed = .6; M3.stage = c.k; }
    catch (e) { M3.host.innerHTML = '<div class="small muted" style="padding:16px">The 3D view needs WebGL, which is off in this browser.</div>'; } }
  slot.innerHTML = ''; slot.appendChild(M3.host);
  if (M3.hero && M3.stage !== c.k) { M3.hero.setStage(c.k); M3.stage = c.k; }
  if (M3.hero) M3.hero.resize && M3.hero.resize();
  const P = pinsFor(c); M3.pins.innerHTML = Object.entries(P).map(([id, [col, t, tab]]) => `<button class="cpin" data-pin="${id}" data-pt="${tab}"><i style="background:${col}"></i>${t}</button>`).join('');
  M3.host.onmouseenter = () => { if (M3 && M3.hero) M3.hero.controls.autoRotate = false; }; M3.host.onmouseleave = () => { if (M3 && M3.hero) M3.hero.controls.autoRotate = true; };
  $$('[data-pin]', M3.pins).forEach(b => b.onclick = () => { st()._ctab = b.dataset.pt; save(); FLASH = b.dataset.pin === 'plot' ? { row: 'gps' } : b.dataset.pin === 'money' ? { sheet: true } : { row: 0 }; caseFile(m, ROLE, ctx); });
  if (M3.hero) M3.hero.dirty = 3;
}
function sheet(c, role) {
  const row = (l, v, cls = '') => `<div class="crow ${cls}"><span>${l}</span><b>${v}</b></div>`;
  const act = role === 'client' ? (c.state === 'unfunded' ? `<button class="btn pri" style="width:100%" data-fund>${ic('money')} Pay ${ghs(c.gross)} into escrow</button>`
    : ['eligible', 'partial'].includes(c.state) ? `<button class="holdbtn" style="width:100%" data-hold><span class="fill"></span><span class="lbl">Press and hold to release ${ghs(c.eligible)}</span></button><button class="btn sm" style="width:100%;margin-top:8px" data-disp>Dispute part of this stage</button>`
      : c.state === 'released' ? `<div class="small muted">Released. Retention of ${ghs(c.ret)} is paid back 6 months after handover if there are no defects.</div>` : `<div class="small muted">You can release once ${c.r ? c.r.id : 'the check'} is signed. You will get a notice.</div>`)
    : role === 'vendor' ? (c.state === 'open' ? `<div class="small muted">Send any proof asked of you in Evidence and checks. Payment follows the inspector's signature and the owner's release.</div>` : ['eligible', 'partial'].includes(c.state) ? `<div class="small muted">Passed. Waiting for the owner. If nothing happens in 5 working days, SiteTrust reminds the owner daily.</div>` : `<div class="small muted">${esc(STATE[c.state][2])}</div>`)
      : (c.state === 'sign' ? `<button class="btn pri" style="width:100%" data-sign>${ic('shield')} Sign ${c.r.id} as the inspector</button>` : ['eligible', 'partial'].includes(c.state) ? `<button class="btn" style="width:100%" data-remind>${ic('bell')} Remind the owner</button>` : c.state === 'hold' || c.frozen ? `<button class="btn" style="width:100%" data-verifier>${ic('users')} Book a second verifier</button>` : `<div class="small muted">${esc(STATE[c.state][2])}</div>`);
  return `<section class="card csheet"><div class="ch"><h3 class="grow">Payment for this stage</h3>${pill(STATE[c.state][0], STATE[c.state][1])}</div><div class="cb">
    ${row('Stage amount in the contract', ghs(c.base))}${c.approved ? row('Approved changes', '+ ' + ghs(c.approved)) + row('Gross for this stage', ghs(c.gross), 'tot') : ''}
    ${row('Retention, 5%', '− ' + ghs(c.ret), 'neg')}${c.rec ? row('Advance recovery', '− ' + ghs(c.rec), 'neg') : ''}${c.frozen ? row('Held in dispute', '− ' + ghs(c.frozen), 'neg flagged') : ''}
    ${row(c.released ? 'Paid to the builder' : 'Can be released', ghs(c.released ? c.net - c.frozen : c.eligible), 'big')}
    ${c.pending.length ? `<div class="tiny muted" style="margin:6px 0 10px">${c.pending.length} change request${c.pending.length > 1 ? 's' : ''} not yet approved by both sides: ${c.pending.map(x => `${x.id} (${ghs(x.cost)})`).join(', ')}. They do not change this amount until approved.</div>` : ''}
    <div style="margin-top:12px">${act}</div></div></section>`;
}
function bindSheet(m, c, role, redraw) {
  const f = $('[data-fund]', m); f && (f.onclick = () => { fundStage(c.k); toast(`${ghs(c.gross)} is held in escrow for stage ${c.k}.`); FLASH = { sheet: true }; redraw(); });
  const d = $('[data-disp]', m); d && (d.onclick = () => openDispute('client', redraw));
  const sg = $('[data-sign]', m); sg && (sg.onclick = () => signModal(c.r, redraw));
  const rm = $('[data-remind]', m); rm && (rm.onclick = () => { notify('client', `Reminder: stage ${c.k} passed ${c.r ? c.r.id : ''} and ${ghs(c.eligible)} is waiting for your release`, 'client-case'); log('SiteTrust operations', 'admin', `Reminded the owner to release stage ${c.k}`); save(); toast('Reminder sent to Ama Asante.'); });
  const vf = $('[data-verifier]', m); vf && (vf.onclick = () => { const D = st().disputes.find(x => x.stage === c.k && !x.closed); if (D) { D.step = Math.max(D.step, 2); } log('SiteTrust operations', 'admin', `Booked a second verifier for stage ${c.k}`); notify('client', `A second verifier is booked for stage ${c.k}`, 'client-case'); notify('vendor:adom', `A second verifier is booked for stage ${c.k}`, 'vendor-case'); save(); toast('Second verifier booked for Tuesday.'); redraw(); });
  const hb = $('[data-hold]', m); if (hb) { let t, start; const fill = $('.fill', hb); const stop = () => { clearInterval(t); fill.style.width = '0%'; };
    const go = () => { if (releaseStage(c.k)) { toast(`Released ${ghs(c.eligible)} to Adom Builders.`); FLASH = { sheet: true }; redraw(); } };
    hb.onpointerdown = () => { start = performance.now(); t = setInterval(() => { const p = Math.min(1, (performance.now() - start) / 1500); fill.style.width = p * 100 + '%'; if (p >= 1) { clearInterval(t); go(); } }, 30); };
    hb.onpointerup = hb.onpointerleave = stop; hb.onkeydown = (e) => { if (e.key === 'Enter') go(); }; }
}
function tabEvidence(el, c, role, redraw, ctx) {
  const S = st(), r = c.r;
  if (!r) { el.innerHTML = `<div class="small muted">${c.released ? 'This stage was checked and paid before the stage case file existed. Its inspection report is in the project.' : 'The inspection checklist for this stage is created when the stage is funded and work starts.'}</div>`; return; }
  const desk = role === 'admin';
  const rows = r.items.map((it, i) => { const [, need, whoK] = reqFor(it[0]); const ev = (r.ev || {})[i] || [];
    const status = it[2] === true ? pill('done', 'Passed') : it[2] === false ? pill('flag', 'Failed, sent back') : it[1] ? pill('wait', 'Waiting for the inspector') : pill('todo', whoK === 'vendor' ? 'Builder to send' : 'Inspector to record');
    const acts = [];
    if (role === 'vendor' && whoK === 'vendor' && !it[1] && r.status !== 'passed') acts.push(`<button class="btn xs pri" data-proof="${i}">${ic('upload')} Send proof</button>`);
    if (desk && r.status !== 'passed') { if (!it[1] && whoK === 'qs') acts.push(`<button class="btn xs" data-rec="${i}">Record reading</button>`); if (it[1] && it[2] !== true) acts.push(`<button class="btn xs pri" data-pass="${i}">Pass</button><button class="btn xs" data-fail="${i}">Fail</button>`); }
    return `<tr data-row="${i}"><td><b style="font-weight:600">${esc(it[0])}</b><div class="tiny muted">Needs: ${esc(need)}. From: ${whoK === 'vendor' ? 'Adom Builders' : 'Esi Mensah, on site'}</div>${it[1] ? `<div class="small" style="margin-top:3px">${esc(it[1])}</div>` : ''}${ev.map(e => `<div class="tiny" style="margin-top:4px;color:var(--ws-acc)">${ic('doc')} ${esc(e.by)}, ${esc(e.at)}${e.img && e.img !== 'sample' ? ` <a href="#" data-img="${i}">view photo</a>` : ''}</div>`).join('')}</td><td>${status}</td><td style="white-space:nowrap;text-align:right">${acts.join(' ')}</td></tr>`; }).join('');
  const gps = `<tr data-row="gps"><td><b style="font-weight:600">Inspector on site</b><div class="tiny muted">Location check when the checklist is opened</div></td><td>${r.gps ? pill('done', 'Confirmed') : pill('todo', 'Not yet')}</td><td style="text-align:right">${desk && !r.gps ? '<button class="btn xs" data-gps>Check in on site</button>' : ''}</td></tr>`;
  const sig = `<tr data-row="sig"><td><b style="font-weight:600">Inspector's signature</b><div class="tiny muted">Passes the stage and opens the release</div></td><td>${r.status === 'passed' ? pill('done', 'Signed ' + (r.signed ? r.signed.at : '')) : r.status === 'ready' ? pill('wait', 'Ready to sign') : pill('todo', 'After every check passes')}</td><td style="text-align:right">${desk && r.status === 'ready' ? '<button class="btn xs pri" data-signrow>Sign</button>' : ''}</td></tr>`;
  const rel = [...S.dailyLogs.slice(0, 3).map(l => [`${l.id}`, `Site log, ${l.d}${l.draft ? ' (draft)' : ''}`, 'logs', l.draft ? 'todo' : 'done', l.draft ? 'Draft' : 'Final']),
    ...S.spend.filter(x => x.stage === c.k).map(x => [x.id, `${x.item}, ${ghs(x.qty * x.rate)}`, 'spend', x.flag ? 'flag' : x.withdrawn ? 'todo' : 'done', x.flag ? 'Possible duplicate, not counted' : x.withdrawn ? 'Withdrawn' : 'Counted']),
    ...(S.drone.flights || []).slice(0, 1).map(f => [f.id, `Drone flight, ${f.d}: ${f.cover}`, 'drone', 'done', 'Filed'])];
  el.innerHTML = `${role === 'vendor' && r.items.some((it, i) => !it[1] && reqFor(it[0])[2] === 'vendor') ? `<div class="cnote">${ic('flag')} The inspector is waiting for proof from you. It is the only thing holding ${ghs(c.gross)} for this stage.</div>` : ''}
    <div class="lv" style="border:0"><table style="min-width:0"><thead><tr><th>Check on ${r.id}</th><th>Status</th><th></th></tr></thead><tbody>${rows}${gps}${sig}</tbody></table></div>
    <h4 style="margin:18px 0 6px;font-size:13.5px">Other records on this stage</h4><div class="lv" style="border:0"><table style="min-width:0"><tbody>${rel.map(([id, t, tab, k, lab]) => `<tr class="lr" data-rel="${tab}"><td style="width:80px"><b>${esc(id)}</b></td><td>${esc(t)}</td><td style="text-align:right">${pill(k, lab)}</td></tr>`).join('')}</tbody></table></div>
    <p class="tiny muted" style="margin-top:8px">Spend flags inform the owner. They never hold a payment on their own: only a failed inspection or a dispute does.</p>`;
  $$('[data-proof]', el).forEach(b => b.onclick = () => sendProof(r, +b.dataset.proof, redraw));
  $$('[data-rec]', el).forEach(b => b.onclick = () => inspectorRecord(r, +b.dataset.rec, redraw));
  $$('[data-pass]', el).forEach(b => b.onclick = () => judge(r, +b.dataset.pass, true, redraw));
  $$('[data-fail]', el).forEach(b => b.onclick = () => judge(r, +b.dataset.fail, false, redraw));
  const g = $('[data-gps]', el); g && (g.onclick = () => { r.gps = true; (r.asks || []).forEach(a => { if (a.gps) a.done = true; }); log('Esi Mensah (QS)', 'vendor', `Checked in on site for ${r.id} (location confirmed)`); finish(r); save(); FLASH = { row: 'gps' }; redraw(); });
  const sr = $('[data-signrow]', el); sr && (sr.onclick = () => signModal(r, redraw));
  $$('[data-img]', el).forEach(a => a.onclick = (e) => { e.preventDefault(); const ev = r.ev[+a.dataset.img].slice(-1)[0]; modal(mh('Proof', esc(ev.note)) + `<div class="mb"><img src="${ev.img}" style="width:100%;border-radius:8px" alt="Proof photo"></div>`, { cls: 'wide' }); });
  $$('[data-rel]', el).forEach(t => t.onclick = () => { st()._ptab = t.dataset.rel; save(); ctx.go(role === 'admin' ? 'admin-money' : role + (role === 'vendor' ? '-jobs' : '-project')); });
}
function tabAgreement(el, c) { const S = st(); const ch = c.changes;
  el.innerHTML = `<div class="seglist">${[['Contract', `${S.contract.id}, signed by both sides on ${S.contract.signed.client}`], ['This stage in the contract', `${esc(c.name)}: ${ghs(c.base)}`], ['Planned dates', `${PLAN[c.k - 1][0]} to ${PLAN[c.k - 1][1]}`], ['Who checks it', 'Esi Mensah, Mensah Cost Consult (independent QS)'], ['Release rule', 'Paid only after the inspector signs and the owner confirms. 5% retention. Advance recovered at GH¢ 21,000 a stage from stage 2.'], ['Dispute rule', 'Only the disputed amount is frozen. The rest can be released.']].map(([a, b]) => `<div style="grid-template-columns:200px 1fr"><span class="muted">${a}</span><span>${b}</span></div>`).join('')}</div>
  <h4 style="margin:18px 0 6px;font-size:13.5px">Changes on this stage</h4>${ch.length ? `<div class="lv" style="border:0"><table style="min-width:0"><tbody>${ch.map(x => `<tr><td><b>${x.id}</b> ${esc(x.text)}</td><td class="num">${ghs(x.cost)}, ${x.days} days</td><td>${x.st === 'approved' ? pill('done', 'Approved, in the amount') : pill('wait', 'Waiting for approval')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">No change requests on this stage. A change raised from the chat appears here and, once both sides approve it, updates the stage amount.</p>'}`; }
function tabPayout(el, c) { const S = st(); const L = S.ledger.filter(l => new RegExp('[Ss]tage ' + c.k + '\\b').test(l.what));
  el.innerHTML = `<div class="lv" style="border:0"><table style="min-width:0"><thead><tr><th>Date</th><th>From</th><th>To</th><th>For</th><th class="num" style="text-align:right">Amount</th><th>Status</th></tr></thead><tbody>${L.map(l => `<tr><td>${esc(l.t)}</td><td>${esc(l.from)}</td><td>${esc(l.to)}</td><td>${esc(l.what)}</td><td class="num">${ghs(l.amt)}</td><td>${l.st === 'held' ? pill('wait', 'Held') : l.st === 'released' ? pill('done', 'Released') : pill('done', 'Paid')}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No money has moved for this stage yet.</td></tr>'}</tbody></table></div>
  <p class="tiny muted" style="margin-top:8px">A stage can only be released once. The release writes every line above at the same moment, so the ledger always adds up.</p>`; }
function tabHistory(el, c) { const S = st(); const re = new RegExp(`stage ${c.k}\\b|${c.r ? c.r.id : '@@'}|SP-21|DS-`, 'i');
  const H = S.audit.filter(a => re.test(a.what)).slice(0, 30);
  el.innerHTML = `<div class="feed">${H.map(a => `<div><span class="av" style="background:${a.role === 'client' ? '#2a78d6' : a.role === 'admin' ? '#13294B' : a.role === 'system' ? '#838C9B' : '#eb6834'}">${esc((a.actor || '?').split(' ').map(w => w[0]).join('').slice(0, 2))}</span><span><b style="font-weight:600">${esc(a.actor)}</b> ${esc(a.what)}</span><span class="t">${esc(a.t)}</span></div>`).join('') || '<div class="small muted">Nothing recorded on this stage yet in this demo session. Actions you take here appear at once.</div>'}</div>`; }

// ---------------- ask about this project ----------------
const LINKS = [[/^IR-\d+$/, 'client-case'], [/^SP-\d+$/, 'client-project', 'spend'], [/^DL-\d+$/, 'client-project', 'logs'], [/^(SC|CO)-\d+$/, 'client-project', 'contract'], [/^LC-\d+$/, 'client-docs'], [/^DS-\d+$/, 'client-case'], [/^DF-\d+$/, 'client-project', 'drone'], [/^Q[A-Z]?-?\d+$/, 'client-requests']];
function facts() { const S = st(); const cs = [1, 2, 3, 4, 5].map(k => { const c = calc(k); return { stage: k, name: c.name, state: STATE[c.state][1], gross: c.gross, retention: c.ret, advanceRecovery: c.rec, frozen: c.frozen, releasable: c.eligible, nextActor: nextActor(c).join(': ') }; });
  const r = inspFor(S.project.stage);
  return { owner: 'Ama Asante', project: S.project.name, contract: { id: S.contract.id, sum: S.contract.sum, builder: 'Adom Builders Ltd' }, currentStage: S.project.stage, stages: cs,
    inspection: r && { id: r.id, status: r.status, checks: r.items.map(it => ({ check: it[0], answer: it[1] || null, passed: it[2], from: reqFor(it[0])[2] === 'vendor' ? 'Adom Builders' : 'Esi Mensah (QS)' })), inspectorOnSite: r.gps },
    spend: S.spend.map(x => ({ id: x.id, item: x.item, amount: x.qty * x.rate, flag: x.flag || null, withdrawn: !!x.withdrawn })), quotesWaiting: S.quotes.filter(q => q.status === 'sent').map(q => ({ id: q.id, from: pro(q.pro).name, amount: q.amount })),
    land: S.land.filter(x => x.who === 'Ama Asante').map(x => ({ id: x.id, parcel: x.parcel, status: x.status })), disputes: (S.disputes || []).map(d => ({ id: d.id, stage: d.stage, amount: d.amt })),
    changes: (S.contract.changes || []).map(x => ({ id: x.id, text: x.text, cost: x.cost, status: x.st })), updates: updateFlags().map(f => ({ who: pro(f.id).name, agreed: f.f, daysSinceLast: f.d, late: f.late })), schedule: 'Stage 3 is about one week behind plan' }; }
function ruleAnswer(q) { const S = st(), c = calc(S.project.stage), r = c.r; const t = q.toLowerCase();
  const openChecks = r ? r.items.filter(it => it[2] !== true) : [];
  if (/hold|held|release|money|pay|escrow|why/.test(t)) return c.state === 'open' ? `${ghs(c.gross)} for stage ${c.k} is held because inspection [${r.id}] is not finished: ${openChecks.length} check${openChecks.length === 1 ? '' : 's'} still open (${openChecks.map(it => it[0].toLowerCase()).join('; ')}). When it is signed, ${ghs(c.eligible)} can go to Adom Builders after 5% retention and the ${ghs(c.rec)} advance recovery.`
    : c.state === 'sign' ? `Every check on [${r.id}] has passed. It is waiting for Esi Mensah's signature. Then you can release ${ghs(c.eligible)}.` : ['eligible', 'partial'].includes(c.state) ? `[${r.id}] is signed. You can release ${ghs(c.eligible)} now${c.frozen ? `; ${ghs(c.frozen)} stays frozen in the dispute` : ''}.` : c.state === 'released' ? `Stage ${c.k} is paid. Stage ${c.k + 1} needs ${ghs(calc(c.k + 1).gross)} in escrow before the roof starts.` : STATE[c.state][2];
  if (/spend|receipt|cement|cost|flag/.test(t)) { const tr = S.spend.filter(x => !x.flag && !x.withdrawn).reduce((a, x) => a + x.qty * x.rate, 0); const f = S.spend.find(x => x.flag); return `Tracked spend on stage ${c.k} is ${ghs(tr)}.${f ? ` [${f.id}] is flagged: ${f.flag} It is not counted until Adom Builders corrects it.` : ' Nothing is flagged.'}`; }
  if (/land|title|paper|lands/.test(t)) { const L = S.land.filter(x => x.who === 'Ama Asante'); return L.length ? L.map(x => `[${x.id}] ${x.parcel}: ${x.status === 'requisition' ? 'the Lands desk asked for a correction' : x.status.replace('_', ' ')}`).join('. ') + '.' : 'You have no land cases open.'; }
  if (/quote|price|bid/.test(t)) { const Q = S.quotes.filter(x => x.status === 'sent'); return Q.length ? Q.map(x => `[${x.id}] from ${pro(x.pro).name}: ${ghs(x.amount)}`).join('. ') + '. Open Requests to compare the lines.' : 'No new quotes are waiting.'; }
  if (/late|behind|schedule|when|finish/.test(t)) return 'Stage 3 was planned to finish on 14 November and is about one week late. The slab pour is set for 22 November after the cube test result.';
  return `Next for you: ${nextActor(c)[0].startsWith('Ama') ? nextActor(c)[1].toLowerCase() : 'nothing right now; ' + nextActor(c)[0] + ' must ' + nextActor(c)[1].toLowerCase()}. Stage ${c.k} is "${STATE[c.state][1].toLowerCase()}" with ${ghs(c.gross)} held${r ? `, inspection [${r.id}]` : ''}.`; }
export function askBox(size = '') { return `<div class="ask ${size}"><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${['Why is my money held?', 'What do I need to do next?', 'Is any spending flagged?', 'Where are my land papers?'].map(q => `<button class="chip sm" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div><form class="row" data-ask style="gap:6px"><input class="in" name="q" placeholder="Ask in your own words" aria-label="Ask about this project" style="height:36px"><button class="btn sm pri">${ic('spark')} Ask</button></form><div class="ans" aria-live="polite"></div></div>`; }
export function bindAsk(root, ctx) { const f = $('[data-ask]', root); if (!f) return; const box = f.parentElement, out = $('.ans', box);
  const run = async (q) => { if (!q) return; out.innerHTML = `<div class="small muted">Reading the project record…</div>`; let a = '', live = false; const sp = await sampler();
    if (sp) { try { const res = await sp(`You answer questions from a home owner abroad about their building project in Ghana. Use ONLY these project records (JSON). Answer in 2 to 4 short, plain sentences. Name amounts in GH¢. Put record IDs you rely on in square brackets, such as [IR-15] or [SP-213]. If the records do not answer it, say so. No em dashes.\nRecords: ${JSON.stringify(facts())}\nQuestion: ${q}`, { modelTier: 'quick' }); a = (res && res.text || '').trim(); live = !!a; } catch (e) { } }
    if (!a) a = ruleAnswer(q);
    const html = esc(a).replace(/\[([A-Z]{1,3}-\d+)\]/g, (m0, id) => { const L = LINKS.find(([re]) => re.test(id)); return L ? `<button class="idlink" data-go="${L[1]}" ${L[2] ? `data-tab="${L[2]}"` : ''}>${id}</button>` : id; });
    out.innerHTML = `<div class="ansbox"><div class="small">${html}</div><div class="tiny muted" style="margin-top:6px">${live ? 'Answered by the AI from your project records.' : 'Answered from your project records.'} Tap a record to open it.</div></div>`;
    $$('[data-go]', out).forEach(b => b.onclick = () => { if (b.dataset.tab) { st()._ptab = b.dataset.tab; save(); } ctx.go(b.dataset.go); }); };
  f.onsubmit = (e) => { e.preventDefault(); const q = f.q.value.trim(); run(q); };
  $$('[data-q]', box).forEach(b => b.onclick = () => { f.q.value = b.dataset.q; run(b.dataset.q); }); }

// ---------------- build record and handover ----------------
export function buildRecord(m, ctx) { const S = st();
  const stages = [1, 2, 3, 4, 5].map(calc); const paid = stages.filter(c => c.released).length; const openD = (S.disputes || []).filter(d => !d.closed);
  const ret = S.ledger.filter(l => l.to === 'Retention' && l.st === 'held').reduce((a, l) => a + l.amt, 0);
  const checks = [['Main contract signed by both sides', !!(S.contract.signed.client && S.contract.signed.pro), `${S.contract.id}, ${S.contract.signed.client}`],
    ['Every stage paid after a signed inspection', paid === 5, `${paid} of 5 stages released`], ['No open disputes', !openD.length, openD.length ? openD.map(d => d.id).join(', ') + ' open' : 'None'],
    ['All flagged receipts resolved', !S.spend.some(x => x.flag), S.spend.some(x => x.flag) ? S.spend.filter(x => x.flag).map(x => x.id).join(', ') + ' flagged' : 'All clear'],
    ['Final inspection and snag list closed', false, 'After stage 5'], ['Retention paid back', false, `${ghs(ret)} held until 6 months after handover`]];
  const counts = [['Site logs', S.dailyLogs.length], ['Receipts', S.spend.length], ['Inspections', S.inspections.length], ['Ledger entries', S.ledger.length], ['Quotes', S.quotes.length], ['Change requests', (S.contract.changes || []).length], ['Drone flights', (S.drone.flights || []).length], ['Messages', Object.values(S.chats || {}).flat().length]];
  m.innerHTML = `<div class="dhead"><div class="grow"><h1>Build record</h1><p>Everything about the Kasoa house in one file you can keep: for handover, for a buyer, for a bank or for a court.</p></div><button class="btn sm pri" data-exp>${ic('download')} Download the record</button></div>
  <div class="dgrid"><section class="card c7"><div class="ch"><h3 class="grow">Ready for handover?</h3><span class="sub">${checks.filter(x => x[1]).length} of ${checks.length} done</span></div><div class="cb needs">${checks.map(([t, ok, d]) => `<div><span class="ic" style="background:${ok ? '#DDF2E3' : '#EDEFF3'}">${ic(ok ? 'check' : 'clock')}</span><span class="grow">${esc(t)}<div class="tiny muted">${esc(d)}</div></span>${ok ? pill('done', 'Done') : pill('todo', 'Open')}</div>`).join('')}</div></section>
  <section class="card c5"><div class="ch"><h3 class="grow">What the record holds</h3></div><div class="cb"><div class="seglist">${counts.map(([a, b]) => `<div style="grid-template-columns:1fr auto"><span class="muted">${a}</span><b style="font-weight:620">${b}</b></div>`).join('')}</div><p class="tiny muted" style="margin:12px 0 0">Every corrected log or receipt keeps its earlier versions in the download. Sample data for the prototype.</p></div></section></div>`;
  $('[data-exp]', m).onclick = async () => { const snap = { exported: new Date().toISOString(), project: S.project, contract: S.contract, stages: stages.map(c => ({ stage: c.k, name: c.name, state: STATE[c.state][1], gross: c.gross, retention: c.ret, advanceRecovery: c.rec, frozen: c.frozen })), inspections: S.inspections, dailyLogs: S.dailyLogs, receipts: S.spend.map(x => ({ ...x, img: x.img ? '[image]' : undefined })), ledger: S.ledger, quotes: S.quotes, disputes: S.disputes, drone: S.drone, audit: S.audit.slice(0, 200) };
    const data = JSON.stringify(snap, null, 2); const name = 'kasoa-house-build-record.json';
    try { const d = window.claude && await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data }); toast('Saved ' + name); return; } } catch (e) { if (e && e.code === 'declined') return; }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.click(); toast('Downloading ' + name); } catch (e) { modal(mh('Build record', 'Downloads are blocked here. Copy the text instead.') + `<div class="mb"><textarea class="in" style="min-height:300px;font-size:12px">${esc(data)}</textarea></div>`, { cls: 'wide' }); } }; }
