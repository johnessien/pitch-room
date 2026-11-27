// SiteTrust dashboards: owner (client), professional / contractor (vendor) and operations (admin).
// Each has an Overview with analytics plus List, Board and Timeline views, in the light workspace shell.
import { $, $$, esc, ic, st, save, toast, ghs, pro } from './ui.js';
import { STAGES } from './data.js';
import { updateFlags } from './project.js';
import { C, cedi, cediK, fmtK, line, cols, hbars, kspark, dtable, card, leg, bindCharts, hideTip } from './charts.js';
import { calc, inspFor, reqFor, nextActor, sendProof, askBox, bindAsk, stageState } from './case.js';
import { correctRecord } from './project.js';
import { modal, mh, closeTop, log, notify } from './ui.js';

const TODAY = new Date('2026-11-20T09:00:00');
const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
const MSTART = new Date('2026-09-01'), MEND = new Date('2027-04-01');
const pos = (d) => Math.max(0, Math.min(100, ((new Date(d) - MSTART) / (MEND - MSTART)) * 100));
const pct = (a, b) => Math.round((a / b) * 100);
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dshort = (iso) => { const [y, mo, d] = iso.split('-').map(Number); return d + ' ' + MN[mo - 1]; };
const PILL = { todo: ['To do', 'clock'], prog: ['In progress', 'play'], wait: ['Waiting check', 'eye'], done: ['Done', 'check'], flag: ['Flagged', 'flag'] };
export const pill = (k, t) => `<span class="pill ${k}">${ic(PILL[k][1], 'icon', 2.2)}${esc(t || PILL[k][0])}</span>`;
const av = (init, c) => `<span style="background:${c}">${esc(init)}</span>`;
const who = (id) => { if (id === 'me') return av('AA', '#13294B'); const p = pro(id); return p ? av(p.mono, p.color) : ''; };

function views(key, list, meta = '') {
  const S = st(); S._dview = S._dview || {}; const cur = S._dview[key] || list[0][0];
  return { cur, html: `<div class="views" role="tablist">${list.map(([k, l, i]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-view="${k}">${ic(i)}${l}</button>`).join('')}<span class="sp"></span>${meta ? `<span class="meta">${meta}</span>` : ''}</div>` };
}
function bindViews(m, key, redraw) { $$('[data-view]', m).forEach(b => b.onclick = () => { const S = st(); S._dview = S._dview || {}; S._dview[key] = b.dataset.view; save(); hideTip(); redraw(); }); }
const kpi = ({ l, v, d = '', spark = '', meter = null, link = '', icon = '' }) => `<${link ? 'button' : 'div'} class="kpi" ${link ? `data-l="${link}"` : ''}><span class="l">${icon ? ic(icon) : ''}${esc(l)}</span><span class="v">${v}</span>${d ? `<span class="d">${d}</span>` : ''}${meter != null ? `<span class="meter"><i style="width:${meter}%"></i></span>` : ''}${spark}</${link ? 'button' : 'div'}>`;

// ============================================================================
// OWNER (client) dashboard
// ============================================================================
const PLAN = [['2026-09-02', '2026-09-19'], ['2026-09-22', '2026-10-10'], ['2026-10-15', '2026-11-14'], ['2026-11-17', '2026-12-19'], ['2027-01-05', '2027-02-27']];
const ACT = [['2026-09-02', '2026-09-18', '2026-09-20'], ['2026-09-22', '2026-10-13', '2026-10-14'], ['2026-10-15', null, null], [null, null, null], [null, null, null]];
function ownerTasks() {
  const S = st(); const dup = S.spend.find(x => x.flag); const qsDone = S.qsPassed;
  return [
    { g: 3, t: 'Formwork for the first floor slab', who: 'adom', st: 'done', due: '14 Nov', ev: '6 photos', link: ['client-project', 'logs'] },
    { g: 3, t: 'Steel fixing, Y12 at 150 mm both ways', who: 'adom', st: 'prog', due: '19 Nov', ev: '4 photos, drone', link: ['client-project', 'logs'] },
    ...(dup ? [{ g: 3, t: `Receipt ${dup.id} looks like a duplicate`, who: 'adom', st: 'flag', due: 'Now', ev: dup.flag, link: ['client-project', 'spend'] }] : []),
    { g: 3, t: 'Pour slab concrete and take test cubes', who: 'adom', st: 'todo', due: '22 Nov', ev: '', link: ['client-project', 'logs'] },
    { g: 3, t: 'QS slab check (IR-15)', who: 'mensah', st: qsDone ? 'done' : 'wait', due: 'Fri 21 Nov', ev: qsDone ? 'Passed' : 'Booked', link: ['client-case'] },
    { g: 3, t: 'Release stage 3 money', who: 'me', st: calc(3).released ? 'done' : qsDone ? 'todo' : 'wait', due: 'After the QS check', ev: '', amt: 160000, link: ['client-case'] },
    { g: 4, t: 'Roof trusses and covering', who: 'adom', st: 'todo', due: '19 Dec', ev: '', amt: 140000, link: ['client-project', 'contract'] },
    { g: 4, t: 'Architect roof drawing sign-off', who: 'asare', st: 'todo', due: '28 Nov', ev: '', link: ['client-project', 'chat'] },
    { g: 5, t: 'Plaster, tiling, electrical and plumbing finishes', who: 'adom', st: 'todo', due: '27 Feb', ev: '', amt: 210000, link: ['client-project', 'contract'] },
    { g: 1, t: 'Footings', who: 'adom', st: 'done', due: '18 Sep', ev: 'QS passed 20 Sep', amt: 120000, link: ['client-project', 'inspect'] },
    { g: 2, t: 'Walls to lintel', who: 'adom', st: 'done', due: '13 Oct', ev: 'QS passed 14 Oct (IR-14)', amt: 210000, link: ['client-project', 'inspect'] },
  ];
}
function ownerNeeds(S) {
  const out = []; const held = S.ledger.filter(l => l.to === 'Escrow' && l.st === 'held' && /Stage/.test(l.what));
  (S.contract.changes || []).filter(x => x.st !== 'approved' && !(x.ok && x.ok.client)).forEach(x => out.push(['building', '#E3EEFB', `Change ${x.id} needs your answer`, 'Review', 'client-project', 'contract']));
  Object.values(S.contracts || {}).filter(c => !c.signed.client).forEach(c => out.push(['doc', '#E3EEFB', `Sign contract ${c.id} with ${pro(c.pro).name}`, 'Sign', 'client-project', 'contract']));
  S.quotes.filter(q => q.status === 'sent').forEach(q => out.push(['money', '#E3EEFB', `${pro(q.pro).name} sent a quote: ${ghs(q.amount)}`, 'Look', 'client-requests']));
  updateFlags().filter(f => f.late).forEach(f => out.push(['flag', '#FDE4E3', `${pro(f.id).name} agreed ${f.f} updates, none for ${f.d} days`, 'Message', 'client-project', 'chat']));
  const dup = S.spend.find(x => x.flag); dup && out.push(['flag', '#FDE4E3', `Receipt ${dup.id} may be a duplicate`, 'Check', 'client-project', 'spend']);
  held.forEach(l => { const c = calc(S.project.stage);
    if (/frozen/i.test(l.what)) out.push(['flag', '#FDE4E3', `${ghs(l.amt)} of stage ${c.k} is frozen in a dispute. A second verifier checks it next`, 'Open case', 'client-case']);
    else out.push(['clock', '#FFF1D1', c.state === 'eligible' || c.state === 'partial' ? `Stage ${c.k} passed. Release ${ghs(c.eligible)} to Adom Builders` : `${l.what}: ${ghs(l.amt)} held. ${nextActor(c)[0]} must ${nextActor(c)[1].toLowerCase()}`, c.state === 'eligible' || c.state === 'partial' ? 'Release' : 'Open case', 'client-case']); });
  { const c = calc(S.project.stage); if (c.released && c.k < 5 && !calc(c.k + 1).funded) out.push(['money', '#E3EEFB', `Fund stage ${c.k + 1} (${ghs(calc(c.k + 1).gross)}) so the roof can start on time`, 'Fund', 'client-case', '', c.k + 1]); }
  S.land.filter(x => x.who === 'Ama Asante' && x.status === 'requisition').forEach(x => out.push(['flag', '#FDE4E3', `Lands desk asked for a correction on ${x.id}`, 'Fix', 'client-docs']));
  return out;
}
export function ownerDash(m, ctx) {
  const S = st(), P = S.project; const v = views('client', [['ov', 'Overview', 'grid'], ['list', 'List', 'layers'], ['board', 'Board', 'inbox'], ['time', 'Timeline', 'clock']], 'Kasoa house, plot 14');
  const hr = new Date().getHours(); const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  m.innerHTML = `<div class="dhead"><div class="grow"><h1>${greet}, Ama</h1><p>${esc(P.name)}: ${esc(P.size)} on ${esc(P.plot)}. Builder: Adom Builders Ltd.</p></div><button class="btn sm" data-l="client-requests">${ic('plus')} Post a request</button><button class="btn sm pri" data-l="client-project">${ic('chat')} Open project</button></div>${v.html}<div id="dv"></div>`;
  bindViews(m, 'client', () => ownerDash(m, ctx)); $$('.dhead [data-l]', m).forEach(b => b.onclick = () => ctx.go(b.dataset.l));
  const dv = $('#dv', m); ({ ov: ownerOverview, list: ownerList, board: ownerBoard, time: ownerTimeline }[v.cur] || ownerOverview)(dv, ctx);
}
function ownerOverview(dv, ctx) {
  const S = st(), P = S.project; const sum = S.contract.sum;
  const rel = S.ledger.filter(l => l.from === 'Escrow' && l.to === 'Adom Builders Ltd' && l.st === 'paid').reduce((a, l) => a + l.amt, 0);
  const ret = S.ledger.filter(l => l.to === 'Retention' && l.st === 'held').reduce((a, l) => a + l.amt, 0);
  const held = S.ledger.filter(l => l.to === 'Escrow' && l.st === 'held' && /Stage/.test(l.what)).reduce((a, l) => a + l.amt, 0);
  const unfunded = Math.max(0, sum - rel - ret - held);
  const checked = STAGES.slice(0, P.stage - 1).reduce((a, s) => a + s[1], 0) + (S.qsPassed ? STAGES[P.stage - 1][1] : 0);
  const built = Math.round(((checked + (S.qsPassed ? 0 : .7 * STAGES[P.stage - 1][1])) / sum) * 100), planBuilt = 60;
  const flags = updateFlags(); const adom = flags.find(f => f.id === 'adom');
  const needs = ownerNeeds(S);
  const kp = [
    kpi({ l: 'Contract sum', v: cediK(sum), d: `Stage ${P.stage} of 5, signed 2 Sep`, link: 'client-project' }),
    kpi({ l: 'Released to builder', v: cediK(rel), d: `${pct(rel, sum)}% of the contract`, meter: pct(rel, sum), link: 'client-money' }),
    kpi({ l: 'Held in escrow', v: cediK(held), d: held ? (calc(3).released ? 'Frozen in a dispute on stage 3' : `Stage 3: ${stageState(3).s[1].toLowerCase()}`) : 'Nothing waiting', link: 'client-case' }),
    kpi({ l: 'Built so far', v: built + '%', d: `<span class="dn">Plan ${planBuilt}%</span>, about 1 week behind`, meter: built }),
    kpi({ l: 'Builder updates', v: adom && adom.d === 0 ? 'Today' : (adom ? adom.d + ' days ago' : 'Today'), d: 'Agreed daily. Every working day this fortnight', link: 'client-project' }),
  ].join('');
  const x = MONTHS.slice(0, 6);
  const plan = [204000, 414000, 574000, 714000, 714000, 840000], paid = [198000, 376500, rel, null, null, null], chk = [120000, 330000, checked, null, null, null];
  const moneyChart = line({ x, series: [{ name: 'Planned payments', color: C.grayDark, vals: plan, dash: true }, { name: 'Released to builder', color: C.s1, vals: paid }, { name: 'Work checked by the QS', color: C.s3, vals: chk }], h: 230, label: 'Money released against work checked, by month' });
  const moneyTable = dtable(['Month end', 'Planned', 'Released', 'Checked by QS'], x.map((mo, i) => [mo, cedi(plan[i]), paid[i] == null ? '' : cedi(paid[i]), chk[i] == null ? '' : cedi(chk[i])]));
  const segs = [['Released to builder', rel, C.s1], ['Held in escrow', held, C.s3], ['Retention kept back', ret, C.s2], ['Not yet paid in', unfunded, C.gray]];
  const cement = { x: ['Footings', 'Walls', 'Slab (so far)'], boq: [120, 320, 260], used: [118, 312, 186] };
  const team = P.team.map(id => { const p = pro(id), f = flags.find(z => z.id === id); return `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--ws-line2);cursor:pointer" data-l="client-pro-${id}"><span class="avs">${av(p.mono, p.color)}</span><div class="grow" style="min-width:0"><b style="font-weight:600;font-size:13.5px">${esc(p.name)}</b><div class="tiny muted">${p.trades.map(t => ({ builder: 'Builder', electrician: 'Electrician', plumber: 'Plumber', architect: 'Architect', qs: 'Quantity surveyor' }[t] || t)).slice(0, 2).join(', ')}, updates ${f ? f.f : ''}</div></div>${f ? (f.late ? pill('flag', f.d + ' days quiet') : pill('done', f.d === 0 ? 'Today' : f.d + 'd ago')) : ''}</div>`; }).join('');
  const feed = [['adom', 'Posted a site update: slab formwork, 86 bags of cement used this week', '18:42'], ['mensah', 'Booked the slab check for Friday 21 November', '16:05'], ['skyline', 'Drone flight DF-3 uploaded: whole plot and boundary', '15 Nov'], ['adom', 'Logged 2 receipts for cement and Y12 rods', '15 Nov'], ['asare', 'Shared revised roof drawing for comment', '11 Nov']];
  dv.innerHTML = `<div class="kpis" style="--n:5">${kp}</div>
  <div class="dgrid">
    <section class="card c6"><div class="ch"><h3 class="grow">Ask about this project</h3><span class="sub">Answers from your records, with each record linked</span></div><div class="cb">${askBox()}</div></section>
    <section class="card c6"><div class="ch"><h3 class="grow">What SiteTrust noticed</h3><span class="sub">Worked out from today's records</span></div><div class="cb needs">${noticed(S).map(([i, bg, t, l, tab]) => `<div style="cursor:pointer" data-l="${l}" ${tab ? `data-tab="${tab}"` : ''}><span class="ic" style="background:${bg}">${ic(i)}</span><span class="grow small">${t}</span>${ic('arrowR')}</div>`).join('')}</div></section>
    ${card({ cls: 'c8', title: 'Money against checked work', sub: 'Cumulative, by month. Money only leaves escrow after the quantity surveyor checks a stage.', legend: leg([[C.grayDark, 'Planned payments', 'dash'], [C.s1, 'Released to builder', 'ln'], [C.s3, 'Work checked by the QS', 'ln']]), chart: moneyChart, table: moneyTable,
      extra: rel > checked ? `<p class="small muted" style="margin:8px 0 0">Released is ${cedi(rel - checked)} more than checked work: that is the advance still to be recovered (${cedi(84000 - 21000)}) less the retention kept back (${cedi(ret)}).</p>` : '' })}
    ${card({ cls: 'c4', title: 'Where the contract money is', sub: cedi(sum) + ' contract', chart: `<div class="segbar" role="img" aria-label="Contract split">${segs.filter(s => s[1] > 0).map(([t, v, c]) => `<i style="flex:${v};background:${c}" data-tip="${esc(`<b>${esc(t)}</b><div><span><i style='background:${c}'></i>${pct(v, sum)}% of contract</span>${cedi(v)}</div>`)}"></i>`).join('')}</div><div class="seglist">${segs.map(([t, v, c]) => `<div><i style="background:${c}"></i><span>${t}</span><b style="font-weight:620">${cediK(v)}</b><em>${pct(v, sum)}%</em></div>`).join('')}</div>
      <div class="seglist" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--ws-line2)">${[['Next to pay in', 'Stage 4, roof: ' + cedi(140000)], ['Advance still to recover', cedi(84000 - 21000 * [2, 3, 4, 5].filter(k => calc(k).released).length) + ', ' + cedi(21000) + ' a stage'], ['Retention paid back', '6 months after handover']].map(([a, b]) => `<div style="grid-template-columns:1fr auto"><span class="muted">${a}</span><b style="font-weight:600">${b}</b></div>`).join('')}</div>`,
      table: dtable(['Part', 'Amount', 'Share'], segs.map(([t, v]) => [t, cedi(v), pct(v, sum) + '%'])) })}
    <section class="card c4"><div class="ch"><h3 class="grow">Needs you</h3><span class="sub">${needs.length} item${needs.length === 1 ? '' : 's'}</span></div><div class="cb needs">${needs.length ? needs.map(([i, bg, t, b, l, tab, stg]) => `<div><span class="ic" style="background:${bg}">${ic(i)}</span><span class="grow">${esc(t)}</span><button class="btn xs" data-l="${l}" ${tab ? `data-tab="${tab}"` : ''} ${stg ? `data-stage="${stg}"` : ''}>${b}</button></div>`).join('') : '<div class="small muted">Nothing waiting on you.</div>'}</div></section>
    ${card({ cls: 'c4', title: 'Cement against the bill of quantities', sub: 'Bags of cement per stage. Big gaps mean material is going missing.', legend: leg([[C.gray, 'Bill of quantities'], [C.s1, 'Used on site']]), chart: cols({ x: cement.x, series: [{ name: 'Bill of quantities', color: C.gray, vals: cement.boq }, { name: 'Used on site', color: C.s1, vals: cement.used }], h: 190, fmt: (v) => String(v), tipFmt: (v) => v + ' bags', W: 360, label: 'Cement used against the bill of quantities' }), table: dtable(['Stage', 'BOQ bags', 'Used'], cement.x.map((s, i) => [s, cement.boq[i], cement.used[i]])) })}
    <section class="card c4"><div class="ch"><h3 class="grow">Your team</h3></div><div class="cb">${team}</div></section>
    ${card({ cls: 'c7', title: 'Update rhythm, last 14 days', sub: 'Green: posted an update. Red: missed an agreed update. Outlined: no update was due (Sundays are rest days).', chart: rhythm([['Adom Builders', 'daily', [1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1], []], ['Asare Studio', 'weekly', [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], []], ['Mensah Cost Consult', 'weekly', [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0], []]]) })}
    <section class="card c5"><div class="ch"><h3 class="grow">Latest on site</h3><button class="tgl" data-l="client-project">Open chat</button></div><div class="cb feed">${feed.map(([id, t, tm]) => { const p = pro(id); return `<div><span class="av" style="background:${p.color}">${esc(p.mono)}</span><span><b style="font-weight:600">${esc(p.name)}</b> ${esc(t)}</span><span class="t">${tm}</span></div>`; }).join('')}</div></section>
  </div>`;
  bindCharts(dv); bindLinks(dv, ctx); bindAsk(dv, ctx); countKpis(dv);
}
function rhythm(rows) { const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(TODAY); d.setDate(d.getDate() - 13 + i); return d; });
  return `<div class="rhythm" role="img" aria-label="Updates posted each day"><span></span>${days.map((d, i) => `<span class="tiny muted" style="text-align:center">${i % 2 ? '' : d.getDate()}</span>`).join('')}
  ${rows.map(([n, f, vals, miss]) => `<span class="nm">${esc(n)}</span>${vals.map((v, i) => { const k = v ? 'on' : (f === 'daily' && days[i].getDay() !== 0) || miss.includes(i) ? 'miss' : 'off'; const d = days[i].toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); return `<span class="cell ${k}" data-tip="${esc(`<b>${esc(n)}, ${d}</b><div><span>${k === 'on' ? 'Update posted' : k === 'miss' ? 'Missed an agreed update' : (f === 'daily' ? 'Rest day, no update due' : 'No update due (' + f + ')')}</span></div>`)}"></span>`; }).join('')}`).join('')}</div>`; }
function bindLinks(root, ctx) { $$('[data-l]', root).forEach(b => b.onclick = (e) => { e.stopPropagation(); const S = st(); if (b.dataset.tab) { S._ptab = b.dataset.tab; save(); } if (b.dataset.stage) { S._case = +b.dataset.stage; save(); } hideTip(); ctx.go(b.dataset.l); }); }
function taskRow(t, sub) { return `<tr class="lr ${sub ? 'sub' : ''}" data-l="${t.link[0]}" ${t.link[1] ? `data-tab="${t.link[1]}"` : ''}><td><span class="tname"><span class="chk ${t.st === 'done' ? 'ok' : ''}"></span>${esc(t.t)}</span></td><td><span class="avs">${who(t.who)}</span></td><td>${pill(t.st)}</td><td>${esc(t.due)}</td><td class="num">${t.amt ? cedi(t.amt) : '<span class="muted">-</span>'}</td><td>${t.st === 'flag' ? `<span class="flagtxt">${ic('flag')}${esc(t.ev)}</span>` : `<span class="muted">${esc(t.ev || '-')}</span>`}</td></tr>`; }
function ownerList(dv, ctx) { const T = ownerTasks(), P = st().project;
  const groups = STAGES.map(([n, amt], i) => ({ i: i + 1, n, amt, rows: T.filter(t => t.g === i + 1) }));
  const status = (g) => g.i < P.stage ? 'done' : g.i === P.stage ? (st().qsPassed ? 'done' : 'prog') : 'todo';
  dv.innerHTML = `<div class="lv"><table><thead><tr><th style="width:38%">Task</th><th>Who</th><th>Status</th><th>Due</th><th class="num" style="text-align:right">Money</th><th>Evidence and checks</th></tr></thead><tbody>
  ${groups.map(g => `<tr class="grp"><td colspan="6">${pill(status(g), 'Stage ' + g.i)} <b style="margin-left:6px">${esc(g.n)}</b><span class="n">${cedi(g.amt)}, ${g.rows.length} item${g.rows.length === 1 ? '' : 's'}</span></td></tr>${g.rows.map(t => taskRow(t, true)).join('')}`).join('')}</tbody></table></div>
  <p class="small muted" style="margin-top:10px">Click any row to open the record behind it: logs, receipts, inspections, the contract or payments.</p>`;
  bindLinks(dv, ctx); }
function boardHTML(cols4, T, card) { return `<div class="board" style="--cols:${cols4.length}">${cols4.map(([k, t]) => { const L = T.filter(x => x.st === k || (k === 'prog' && x.st === 'flag')); return `<div class="bcol"><div class="bh">${pill(k === 'prog' ? 'prog' : k, t)}<span class="n">${L.length}</span></div>${L.map(card).join('') || '<div class="tiny muted" style="padding:6px">Nothing here</div>'}</div>`; }).join('')}</div>`; }
function ownerBoard(dv, ctx) { const T = ownerTasks();
  dv.innerHTML = boardHTML([['todo', 'To do'], ['prog', 'In progress'], ['wait', 'Waiting check'], ['done', 'Done']], T, (t) => `<div class="bcard" data-l="${t.link[0]}" ${t.link[1] ? `data-tab="${t.link[1]}"` : ''}><span class="tiny muted">Stage ${t.g}, ${esc(STAGES[t.g - 1][0])}</span><b>${esc(t.t)}</b>${t.st === 'flag' ? `<span class="flagtxt">${ic('flag')}Flagged: ${esc(t.ev)}</span>` : ''}<div class="m"><span class="avs">${who(t.who)}</span><span>${ic('clock')} ${esc(t.due)}</span>${t.amt ? `<span style="margin-left:auto;color:var(--ws-text);font-weight:600">${cediK(t.amt)}</span>` : ''}</div></div>`);
  bindLinks(dv, ctx); }
function ganttHead() { return `<div class="gh"><div>Stage</div><div class="months" style="grid-template-columns:repeat(${MONTHS.length},1fr)">${MONTHS.map((mo, i) => `<span>${mo} ${i < 4 ? '2026' : '2027'}</span>`).join('')}</div></div>`; }
function ownerTimeline(dv, ctx) { const P = st().project;
  dv.innerHTML = `<div class="legend" style="margin-bottom:10px">${leg([[C.gray, 'Planned'], [C.s3, 'Done and checked'], [C.s1, 'Under way'], [C.s2, 'Running late']])}</div><div class="gantt">${ganttHead()}
  ${STAGES.map(([n, amt], i) => { const [ps, pe] = PLAN[i], [as, ae, chk] = ACT[i]; const late = i + 1 === P.stage && TODAY > new Date(pe);
    const actEnd = ae || (as ? TODAY.toISOString().slice(0, 10) : null);
    return `<div class="gr"><div>${i + 1}. ${esc(n)}<small>${cedi(amt)}${chk ? ', QS passed ' + dshort(chk) : i + 1 === P.stage ? ', QS check Fri 21 Nov' : ''}</small></div><div class="track"><div class="months" style="grid-template-columns:repeat(${MONTHS.length},1fr)">${MONTHS.map(() => '<span></span>').join('')}</div>
      <span class="bar plan" style="left:${pos(ps)}%;width:${pos(pe) - pos(ps)}%" data-tip="${esc(`<b>${esc(n)}, planned</b><div><span>${dshort(ps)} to ${dshort(pe)}</span></div>`)}"></span>
      ${as ? `<span class="bar act ${ae ? 'ms' : late ? 'late' : ''}" style="left:${pos(as)}%;width:${Math.max(.8, pos(actEnd) - pos(as))}%" data-tip="${esc(`<b>${esc(n)}, actual</b><div><span>${dshort(as)} to ${ae ? dshort(ae) : 'now'}${late ? ', 6 days past plan' : ''}</span></div>`)}"></span>` : ''}
      <span class="today ${i ? 'nl' : ''}" style="left:${pos(TODAY)}%"></span></div></div>`; }).join('')}</div>
  <p class="small muted" style="margin-top:10px">Stage 3 was planned to finish on 14 November. The slab pour is now set for 22 November after the QS check, about one week late. Stage 4 dates will move unless the builder adds a crew.</p>`;
  bindCharts(dv); }

// ============================================================================
// PROFESSIONAL / CONTRACTOR dashboard
// ============================================================================
const VS = {
  adom: { kind: 'Contractor', jobs: [
      { id: 'kasoa', t: 'Kasoa house', client: 'Ama Asante, London', stage: 3, contract: 840000, released: 376500, escrow: 160000, ret: 16500, next: 'QS slab check, Fri 21 Nov', st: 'wait', upd: 'Today', c: C.s1, real: true, plan: ['2026-09-02', '2027-02-27'], due: '27 Feb 2027' },
      { id: 'weija', t: 'Weija bungalow', client: 'Kojo M., Toronto', stage: 4, contract: 520000, released: 330000, escrow: 80000, ret: 13000, next: 'Roof trusses delivered Monday', st: 'prog', upd: 'Yesterday', c: C.s2, plan: ['2026-07-06', '2027-01-15'], due: '15 Jan 2027' },
      { id: 'winneba', t: 'Winneba duplex', client: 'Efua and Kwame D., Houston', stage: 1, contract: 1100000, released: 110000, escrow: 150000, ret: 0, next: 'Footing excavation, day 6', st: 'flag', upd: '3 days ago', flag: 'Agreed daily updates, none for 3 days', c: C.s3, plan: ['2026-11-02', '2027-08-30'], due: '30 Aug 2027' }],
    months: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'], paid: [140000, 95000, 210000, 260000, 238000, 62000], funnel: [['Leads matched', 31], ['Quotes sent', 14], ['Shortlisted', 9], ['Hired', 5]],
    pay: [['Kasoa house, stage 3', 160000, 'After the QS check, Fri 21 Nov', 'wait'], ['Weija bungalow, stage 4', 80000, 'After the roof check, about 5 Dec', 'todo'], ['Winneba duplex, stage 1', 150000, 'After the footing check, about 12 Dec', 'todo']],
    rhythm: [['Kasoa house', 'daily', [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1], [6]], ['Weija bungalow', 'daily', [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0], [6]], ['Winneba duplex', 'daily', [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0], [6, 10, 11, 12, 13]]] },
  owusu: { kind: 'Electrician', jobs: [
      { id: 'aburi', t: 'Aburi house wiring', client: 'Kwame B., Houston', stage: 2, of: 3, contract: 64000, released: 19200, escrow: 22400, ret: 960, next: 'First fix check, Tue 25 Nov', st: 'wait', upd: 'Today', c: C.s1, plan: ['2026-10-20', '2026-12-20'], due: '20 Dec 2026' },
      { id: 'kasoasolar', t: 'Kasoa solar backup', client: 'Yaw O., Toronto', stage: 1, of: 2, contract: 38000, released: 0, escrow: 19000, ret: 0, next: 'Panels arrive Thursday', st: 'prog', upd: 'Yesterday', c: C.s2, plan: ['2026-11-12', '2026-12-12'], due: '12 Dec 2026' }],
    months: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'], paid: [22000, 31000, 18500, 40000, 26800, 19200], funnel: [['Leads matched', 46], ['Quotes sent', 21], ['Shortlisted', 11], ['Hired', 6]],
    pay: [['Aburi house, first fix', 22400, 'After the check, Tue 25 Nov', 'wait'], ['Kasoa solar, stage 1', 19000, 'After commissioning, about 12 Dec', 'todo']],
    rhythm: [['Aburi house wiring', 'daily', [1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1], []], ['Kasoa solar backup', 'weekly', [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1], []]] },
};
const vdata = (id) => VS[id] || VS.owusu;
export function vendorDash(m, ctx, p) {
  const v = views('vendor', [['today', 'Today', 'check'], ['ov', 'Overview', 'grid'], ['list', 'Jobs', 'layers'], ['board', 'Board', 'inbox'], ['time', 'Timeline', 'clock']], vdata(p.id).kind + ' workspace');
  m.innerHTML = `<div class="dhead"><div class="grow"><h1>${esc(p.name)}</h1><p>${esc(vdata(p.id).kind)} in ${esc(p.city)}. Rated ${p.rating} from ${p.reviews} reviews. Verified, licence re-check on 1 Feb 2027.</p></div><button class="btn sm" data-l="vendor-profile">${ic('eye')} See my profile as clients do</button><button class="btn sm pri" data-l="vendor-leads">${ic('inbox')} Leads</button></div>${v.html}<div id="dv"></div>`;
  bindViews(m, 'vendor', () => vendorDash(m, ctx, p)); bindLinks($('.dhead', m), ctx);
  ({ today: vToday, ov: vOverview, list: vList, board: vBoard, time: vTimeline }[v.cur] || vToday)($('#dv', m), ctx, p);
}
function vOverview(dv, ctx, p) {
  const S = st(), D = vdata(p.id); const J = D.jobs;
  const quotesOpen = S.quotes.filter(q => q.pro === p.id && q.status === 'sent').length;
  const tot6 = D.paid.reduce((a, b) => a + b, 0), esc6 = J.reduce((a, j) => a + j.escrow, 0), ret = J.reduce((a, j) => a + j.ret, 0);
  const hired = D.funnel[3][1], sent = D.funnel[1][1];
  const kp = [
    kpi({ l: 'Paid to you, 6 months', v: cediK(tot6), d: (() => { const ch = Math.round(((D.paid[4] - D.paid[3]) / D.paid[3]) * 100); return `<span class="${ch >= 0 ? 'up' : 'dn'}">${ch >= 0 ? '+' : ''}${ch}%</span> October against September`; })(), spark: kspark(D.paid.slice(0, 5)), link: 'vendor-money' }),
    kpi({ l: 'Waiting for you in escrow', v: cediK(esc6), d: `${J.length} job${J.length > 1 ? 's' : ''}, paid after each check`, link: 'vendor-money' }),
    kpi({ l: 'Retention held for you', v: cediK(ret), d: 'Paid out 6 months after handover' }),
    kpi({ l: 'Active jobs', v: String(J.length), d: J.filter(j => j.st === 'flag').length ? `<span class="dn">${J.filter(j => j.st === 'flag').length} needs attention</span>` : 'All on track', link: 'vendor-jobs' }),
    kpi({ l: 'Win rate', v: pct(hired, sent) + '%', d: `${hired} hired from ${sent} quotes. ${quotesOpen} open now`, link: 'vendor-quotes' }),
  ].join('');
  const nov = D.months.length - 1;
  dv.innerHTML = `<div class="kpis" style="--n:5">${kp}</div><div class="dgrid">
    ${card({ cls: 'c7', title: 'Money paid to you', sub: 'Released from escrow after each stage check. November is month to date.', chart: cols({ x: D.months, series: [{ name: 'Paid to you', color: C.s1, vals: D.paid, light: D.paid.map((_, i) => i === nov), label: [D.paid.indexOf(Math.max(...D.paid))] }], h: 220, label: 'Money paid by month', note: D.months.map((_, i) => i === nov ? 'month to date' : '') }), table: dtable(['Month', 'Paid to you'], D.months.map((mo, i) => [mo + (i === nov ? ' (to date)' : ''), cedi(D.paid[i])])) })}
    <section class="card c5"><div class="ch"><h3 class="grow">Next payments to you</h3><span class="sub">${cediK(esc6)} in escrow</span></div><div class="cb needs">${D.pay.map(([t, a, w, k]) => `<div><span class="ic" style="background:${k === 'wait' ? '#FFF1D1' : '#EDEFF3'}">${ic(k === 'wait' ? 'eye' : 'clock')}</span><span class="grow"><b style="font-weight:600">${esc(t)}</b><div class="tiny muted">${esc(w)}</div></span><b>${cediK(a)}</b></div>`).join('')}</div></section>
    <section class="card c7"><div class="ch"><h3 class="grow">Your jobs</h3><button class="tgl" data-view-go="list">See all</button></div><div class="cb" style="padding-top:6px">${J.map(j => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--ws-line2);cursor:pointer" ${j.real ? 'data-l="vendor-jobs"' : 'data-sample'}><i style="width:9px;height:32px;border-radius:3px;background:${j.c}"></i><div class="grow" style="min-width:0"><b style="font-weight:600">${esc(j.t)}</b> <span class="tiny muted">${esc(j.client)}</span><div class="pbar" style="margin-top:5px"><u><i style="width:${pct(j.stage - (j.st === 'done' ? 0 : 1) + .6, j.of || 5)}%;background:${j.c}"></i></u>Stage ${j.stage} of ${j.of || 5}</div></div><div style="text-align:right;min-width:150px">${pill(j.st)}<div class="tiny muted" style="margin-top:4px">${esc(j.flag || j.next)}</div></div></div>`).join('')}</div></section>
    ${card({ cls: 'c5', title: 'From lead to hired', sub: 'Last 6 months. Each step as a count of jobs.', chart: hbars({ rows: D.funnel.map(([l, v], i) => ({ l, v, c: ['#86b6ef', '#5598e7', '#2a78d6', '#1c5cab'][i], sub: 'Jobs' })), labelW: 110, label: 'Lead to hired funnel' }), table: dtable(['Step', 'Jobs'], D.funnel) })}
    ${card({ cls: 'c7', title: 'Update rhythm, last 14 days', sub: 'Clients see this too. Red marks a missed agreed update.', chart: rhythm(D.rhythm) })}
    <section class="card c5"><div class="ch"><h3 class="grow">How clients see you</h3></div><div class="cb"><div class="seglist">${[['Profile views this month', '48'], ['Added to a comparison', '9 times'], ['Average reply time', '2 h 10 min'], ['Rating', `${p.rating} from ${p.reviews} reviews`]].map(([a, b]) => `<div style="grid-template-columns:1fr auto"><span class="muted">${a}</span><b style="font-weight:620">${b}</b></div>`).join('')}</div><p class="tiny muted" style="margin:10px 0 0">Sample figures for the prototype.</p></div></section>
  </div>`;
  bindCharts(dv); bindLinks(dv, ctx); $$('[data-sample]', dv).forEach(b => b.onclick = () => toast('Sample job. Only the Kasoa house is fully set up in this demo.'));
  $$('[data-view-go]', dv).forEach(b => b.onclick = () => { const S = st(); S._dview.vendor = b.dataset.viewGo; save(); vendorDash(dv.parentElement, ctx, p); });
}
// what must I send today: a work-order list, capture first
function vToday(dv, ctx, p) { const S = st(); const redraw = () => vToday(dv, ctx, p); const W = [], wait = [];
  if (p.id === 'adom') { const c = calc(S.project.stage), r = c.r;
    if (r && r.status !== 'passed') r.items.forEach((it, i) => { if (!it[1] && reqFor(it[0])[2] === 'vendor') W.push({ i: 'upload', bg: '#FFF1D1', t: `Send proof for ${r.id}: ${it[0]}`, d: `Asked for: ${reqFor(it[0])[1]}. It is the only thing holding ${cedi(c.gross)} on stage ${c.k}.`, p: pill('flag', 'To send'), b: ['Send proof', () => sendProof(r, i, redraw)] }); });
    S.dailyLogs.filter(l => l.draft).forEach(l => W.push({ i: 'mail', bg: '#EDEFF3', t: `Finalise site log ${l.id}`, d: 'Saved as a draft on this device. Ama cannot see it yet.', p: pill('todo', 'Draft'), b: ['Finalise and send', () => { l.draft = false; S.lastUpdate = { ...(S.lastUpdate || {}), adom: 0 }; notify('client', `Adom Builders sent site log ${l.id}`, 'client-project'); log('Adom Builders Ltd', 'vendor', `Finalised site log ${l.id}`); save(); toast('Sent.'); redraw(); }] }));
    if (!S.dailyLogs.some(l => l.d === 'Today' && !l.draft)) W.push({ i: 'phone', bg: '#E3EEFB', t: "Post today's site log for the Kasoa house", d: 'Agreed daily in the contract. Talk or type, and it becomes a table.', p: pill('prog', 'Due today'), b: ['Record the log', () => { S._ptab = 'logs'; save(); ctx.go('vendor-jobs'); }] });
    S.spend.filter(x => x.flag).forEach(x => W.push({ i: 'flag', bg: '#FDE4E3', t: `Correct receipt ${x.id}`, d: x.flag, p: pill('flag', 'Flagged'), b: ['Correct it', () => correctRecord(x, 'receipt', redraw)] }));
    (S.contract.changes || []).filter(x => x.st !== 'approved' && !(x.ok && x.ok.vendor)).forEach(x => W.push({ i: 'doc', bg: '#E3EEFB', t: `Answer change request ${x.id}`, d: `${x.text}: ${cedi(x.cost)}, ${x.days} days`, p: pill('wait', 'Your answer'), b: ['Open', () => { S._ptab = 'contract'; save(); ctx.go('vendor-jobs'); }] }));
    Object.values(S.contracts || {}).filter(k => k.pro === p.id && !k.signed.pro).forEach(k => W.push({ i: 'doc', bg: '#E3EEFB', t: `Sign contract ${k.id}`, d: 'The client accepted your quote.', p: pill('wait', 'To sign'), b: ['Open', () => { S._ptab = 'contract'; save(); ctx.go('vendor-jobs'); }] }));
    if (c.state === 'sign') wait.push(`Esi Mensah to sign ${r.id}`); if (c.state === 'eligible' || c.state === 'partial') wait.push(`Ama Asante to release ${cedi(c.eligible)} for stage ${c.k}`); if (c.state === 'open' && !W.some(w => /Send proof/.test(w.t))) wait.push(`Esi Mensah to finish the checks on ${r.id}`); if (c.released) wait.push(`Ama Asante to fund stage ${c.k + 1} before the roof starts`);
  } else { W.push({ i: 'camera', bg: '#FFF1D1', t: 'Send first-fix photos for Aburi house wiring', d: 'Asked for by the inspector before the check on Tuesday 25 November.', p: pill('flag', 'To send'), b: ['Add photos', () => toast('Sample job. Only the Kasoa house is fully set up in this demo.')] }, { i: 'mail', bg: '#E3EEFB', t: 'Post the weekly update for Kasoa solar backup', d: 'Agreed weekly. Due Friday.', p: pill('prog', 'Due Friday'), b: ['Record it', () => toast('Sample job. Only the Kasoa house is fully set up in this demo.')] }); wait.push('Kwame B. to release GH¢ 22,400 after the first-fix check'); }
  const done = S.audit.filter(a => a.actor === p.name).slice(0, 4);
  dv.innerHTML = `<div class="dgrid" style="margin-top:0"><section class="c8"><h3 style="font-size:15px;margin-bottom:10px">To send today <span class="muted" style="font-weight:500">${W.length}</span></h3><div class="wo">${W.length ? W.map((w, k) => `<div><span class="ic" style="background:${w.bg}">${ic(w.i)}</span><div style="min-width:0"><b>${esc(w.t)}</b><div class="small muted">${esc(w.d)}</div></div><div class="acts">${w.p}<button class="btn sm pri" data-w="${k}">${w.b[0]}</button></div></div>`).join('') : `<div><span class="ic" style="background:#DDF2E3">${ic('check')}</span><div><b>Nothing to send right now.</b><div class="small muted">New requests from clients and inspectors appear here.</div></div></div>`}</div></section>
    <section class="c4" style="display:grid;gap:14px;align-content:start"><div class="card"><div class="ch"><h3 class="grow">Waiting on others</h3></div><div class="cb needs">${wait.length ? wait.map(w => `<div><span class="ic" style="background:#FFF1D1">${ic('clock')}</span><span class="grow">${esc(w)}</span></div>`).join('') : '<div class="small muted">Nobody is holding you up.</div>'}</div></div>
    <div class="card"><div class="ch"><h3 class="grow">Sent recently</h3></div><div class="cb feed">${done.length ? done.map(a => `<div><span class="av" style="background:${p.color}">${esc(p.mono)}</span><span>${esc(a.what)}</span><span class="t">${esc(a.t)}</span></div>`).join('') : '<div class="small muted">Nothing yet in this session.</div>'}</div></div>${p.id === 'adom' ? `<button class="btn" data-case>${ic('layers')} Open the stage 3 case file</button>` : ''}</section></div>`;
  $$('[data-w]', dv).forEach(b => b.onclick = () => W[+b.dataset.w].b[1]()); const cs = $('[data-case]', dv); cs && (cs.onclick = () => ctx.go('vendor-case')); }
function vTasks(p) { const D = vdata(p.id); const T = [];
  D.jobs.forEach(j => { T.push({ job: j, t: j.next, st: j.st === 'flag' ? 'prog' : j.st, due: j.st === 'wait' ? 'This week' : 'Next week' }); if (j.flag) T.push({ job: j, t: 'Post the missed daily updates', st: 'flag', due: 'Today', ev: j.flag }); if (j.stage > 1) T.push({ job: j, t: `Stage ${j.stage - 1} handed over and checked`, st: 'done', due: 'Done' }); else T.push({ job: j, t: 'Contract signed and advance paid', st: 'done', due: 'Done' }); T.push({ job: j, t: `Stage ${j.stage + 1 > (j.of || 5) ? j.of || 5 : j.stage + 1} start`, st: 'todo', due: 'Planned' }); });
  return T; }
function vList(dv, ctx, p) { const D = vdata(p.id);
  dv.innerHTML = `<div class="lv"><table><thead><tr><th style="width:26%">Job</th><th>Client</th><th>Status</th><th>Progress</th><th class="num" style="text-align:right">Contract</th><th class="num" style="text-align:right">Paid to you</th><th class="num" style="text-align:right">In escrow</th><th>Last update</th><th>Next</th></tr></thead><tbody>
  ${D.jobs.map(j => `<tr class="lr" ${j.real ? 'data-l="vendor-jobs"' : 'data-sample'}><td><span class="tname"><i style="width:9px;height:9px;border-radius:3px;background:${j.c}"></i>${esc(j.t)}</span></td><td class="muted">${esc(j.client)}</td><td>${pill(j.st)}</td><td style="min-width:150px"><div class="pbar"><u><i style="width:${pct(j.stage - .4, j.of || 5)}%;background:${j.c}"></i></u>${j.stage}/${j.of || 5}</div></td><td class="num">${cedi(j.contract)}</td><td class="num">${cedi(j.released)}</td><td class="num">${cedi(j.escrow)}</td><td>${j.st === 'flag' ? `<span class="flagtxt">${ic('flag')}${esc(j.upd)}</span>` : esc(j.upd)}</td><td class="muted">${esc(j.flag || j.next)}</td></tr>`).join('')}
  <tr><td colspan="4"><b>Total</b></td><td class="num"><b>${cedi(D.jobs.reduce((a, j) => a + j.contract, 0))}</b></td><td class="num"><b>${cedi(D.jobs.reduce((a, j) => a + j.released, 0))}</b></td><td class="num"><b>${cedi(D.jobs.reduce((a, j) => a + j.escrow, 0))}</b></td><td colspan="2"></td></tr></tbody></table></div>`;
  bindLinks(dv, ctx); $$('[data-sample]', dv).forEach(b => b.onclick = () => toast('Sample job. Only the Kasoa house is fully set up in this demo.')); }
function vBoard(dv, ctx, p) { const T = vTasks(p);
  dv.innerHTML = boardHTML([['todo', 'To do'], ['prog', 'In progress'], ['wait', 'Waiting check'], ['done', 'Done']], T, (t) => `<div class="bcard" ${t.job.real ? 'data-l="vendor-jobs"' : 'data-sample'}><span class="tiny muted" style="display:flex;gap:6px;align-items:center"><i style="width:8px;height:8px;border-radius:2px;background:${t.job.c}"></i>${esc(t.job.t)}</span><b>${esc(t.t)}</b>${t.st === 'flag' ? `<span class="flagtxt">${ic('flag')}${esc(t.ev)}</span>` : ''}<div class="m"><span>${ic('clock')} ${esc(t.due)}</span></div></div>`);
  bindLinks(dv, ctx); $$('[data-sample]', dv).forEach(b => b.onclick = () => toast('Sample job. Only the Kasoa house is fully set up in this demo.')); }
function vTimeline(dv, ctx, p) { const D = vdata(p.id); const M2 = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
  const s0 = new Date('2026-07-01'), s1 = new Date('2027-09-01'); const ps = (d) => Math.max(0, Math.min(100, ((new Date(d) - s0) / (s1 - s0)) * 100));
  dv.innerHTML = `<div class="legend" style="margin-bottom:10px">${leg([[C.gray, 'Contract period'], [C.s1, 'Done so far']])}</div><div class="gantt"><div class="gh"><div>Job</div><div class="months" style="grid-template-columns:repeat(${M2.length},1fr)">${M2.map(x => `<span>${x}</span>`).join('')}</div></div>
  ${D.jobs.map(j => { const done = ps(j.plan[0]) + (ps(j.plan[1]) - ps(j.plan[0])) * ((j.stage - .4) / (j.of || 5)); return `<div class="gr"><div>${esc(j.t)}<small>${esc(j.client)}. Due ${esc(j.due)}</small></div><div class="track"><div class="months" style="grid-template-columns:repeat(${M2.length},1fr)">${M2.map(() => '<span></span>').join('')}</div><span class="bar plan" style="left:${ps(j.plan[0])}%;width:${ps(j.plan[1]) - ps(j.plan[0])}%" data-tip="${esc(`<b>${esc(j.t)}</b><div><span>${dshort(j.plan[0])} to ${dshort(j.plan[1])}</span></div>`)}"></span><span class="bar act ${j.st === 'flag' ? 'late' : ''}" style="left:${ps(j.plan[0])}%;width:${Math.max(.8, done - ps(j.plan[0]))}%" data-tip="${esc(`<b>${esc(j.t)}</b><div><span>Stage ${j.stage} of ${j.of || 5}</span></div>`)}"></span><span class="today ${D.jobs.indexOf(j) ? 'nl' : ''}" style="left:${ps(TODAY)}%"></span></div></div>`; }).join('')}</div>`;
  bindCharts(dv); }

// ============================================================================
// OPERATIONS (admin) dashboard
// ============================================================================
const PORT = [
  { t: 'Kasoa house', c: 'Ama Asante, London', pro: 'adom', stage: 3, sum: 840000, held: 160000, st: 'wait', note: 'QS slab check Fri 21 Nov', upd: 0, real: true },
  { t: 'Weija bungalow', c: 'Kojo M., Toronto', pro: 'adom', stage: 4, sum: 520000, held: 80000, st: 'prog', note: 'Roofing', upd: 1 },
  { t: 'Winneba duplex', c: 'Efua and Kwame D., Houston', pro: 'adom', stage: 1, sum: 1100000, held: 150000, st: 'flag', note: 'No daily update for 3 days', upd: 3 },
  { t: 'Aburi family house', c: 'Kwame B., Houston', pro: 'volta', stage: 2, sum: 760000, held: 95000, st: 'prog', note: 'Walls at window level', upd: 0 },
  { t: 'Tema two-storey', c: 'Esi M., Amsterdam', pro: 'kasa', stage: 1, sum: 980000, held: 120000, st: 'prog', note: 'Footings poured', upd: 2 },
  { t: 'Aburi house wiring', c: 'Kwame B., Houston', pro: 'owusu', stage: 2, of: 3, sum: 64000, held: 22400, st: 'wait', note: 'First fix check Tue 25 Nov', upd: 0 },
  { t: 'Somanya kitchen', c: 'Client in Accra', pro: 'efua', stage: 1, of: 2, sum: 48000, held: 24000, st: 'prog', note: 'Cabinets in the workshop', upd: 4 },
  { t: 'Ada Foah survey', c: 'Kofi A., Berlin', pro: 'antwi', stage: 1, of: 1, sum: 7000, held: 0, st: 'done', note: 'Pillars checked, drone map sent', upd: 6 },
];
export function adminDash(m, ctx, extra) {
  const v = views('admin', [['ov', 'Overview', 'grid'], ['exc', 'Exceptions', 'flag'], ['list', 'Projects', 'layers'], ['board', 'Queues', 'inbox'], ['svc', 'Services', 'cloud']], 'All projects. Sample portfolio for the prototype');
  m.innerHTML = `<div class="dhead"><div class="grow"><h1>Operations</h1><p>Every screen in SiteTrust writes to the same record. This is the view from the back office.</p></div><button class="btn sm" data-l="admin-audit">${ic('clock')} Audit log</button><button class="btn sm pri" data-l="admin-verify">${ic('shield')} Verification queue</button></div>${v.html}<div id="dv"></div>`;
  bindViews(m, 'admin', () => adminDash(m, ctx, extra)); bindLinks($('.dhead', m), ctx);
  const dv = $('#dv', m); if (v.cur === 'svc') return extra.services(dv); ({ ov: aOverview, exc: aExceptions, list: aList, board: aBoard }[v.cur] || aOverview)(dv, ctx, extra);
}
function aOverview(dv, ctx, extra) {
  const S = st(); const landHeld = S.ledger.filter(l => l.to === 'Escrow' && l.st === 'held' && !/Stage/.test(l.what)).reduce((a, l) => a + l.amt, 0);
  const held = PORT.reduce((a, p) => a + p.held, 0) + landHeld; const q = extra.queue().length; const pre = S.land.filter(x => x.status === 'precheck').length;
  const flagged = PORT.filter(p => p.st === 'flag').length + S.spend.filter(x => x.flag).length + (S.disputes || []).length;
  const wk = ['6 Oct', '13 Oct', '20 Oct', '27 Oct', '3 Nov', '10 Nov', '17 Nov'], inn = [210000, 95000, 160000, 40000, 180000, 280000, 60000], out = [150000, 178500, 90000, 30000, 110000, 120000, 40000];
  const kp = [
    kpi({ l: 'Held in escrow', v: cediK(held), d: `Incl. ${cediK(landHeld)} land deposits`, spark: kspark([520, 560, 610, 590, 660, 720, held / 1000]), link: 'admin-money' }),
    kpi({ l: 'Released, last 7 weeks', v: cediK(out.reduce((a, b) => a + b, 0)), d: 'Every release after a QS check', link: 'admin-money' }),
    kpi({ l: 'Active projects', v: String(PORT.filter(p => p.st !== 'done').length), d: `<span class="dn">${PORT.filter(p => p.st === 'flag').length} flagged</span>, ${PORT.filter(p => p.st === 'wait').length} waiting checks` }),
    kpi({ l: 'Verification queue', v: String(q), d: 'Median 2.4 days to verify', link: 'admin-verify' }),
    kpi({ l: 'Land pre-checks', v: String(pre), d: `${S.land.filter(x => x.status === 'with_lc').length} with the Lands desk`, link: 'admin-land' }),
    kpi({ l: 'Open flags', v: String(flagged), d: 'Late updates, receipts, disputes' }),
  ].join('');
  const stages = [['Footings', 3], ['Walls', 1], ['Slab', 1], ['Roof', 1], ['Finishes', 0], ['Single-trade jobs', 2]];
  const flags = [['Late updates', PORT.filter(p => p.st === 'flag').length], ['Duplicate receipts', S.spend.filter(x => x.flag).length], ['Cement over the BOQ', 0], ['Disputes', (S.disputes || []).length], ['Licence renewals due', 1]];
  dv.innerHTML = `<div class="kpis" style="--n:6">${kp}</div><div class="dgrid">
    ${card({ cls: 'c8', title: 'Money into and out of escrow', sub: 'By week. Out means released to professionals after a check.', legend: leg([[C.s1, 'Paid in by clients'], [C.s2, 'Released after checks']]), chart: cols({ x: wk, series: [{ name: 'Paid in by clients', color: C.s1, vals: inn }, { name: 'Released after checks', color: C.s2, vals: out }], h: 230, label: 'Escrow money in and out by week' }), table: dtable(['Week of', 'Paid in', 'Released'], wk.map((w, i) => [w, cedi(inn[i]), cedi(out[i])])) })}
    ${card({ cls: 'c4', title: 'Projects by stage', sub: 'Building projects by the stage they are in now', chart: hbars({ rows: stages.map(([l, v]) => ({ l, v, sub: 'Projects' })), labelW: 120, label: 'Projects by stage' }), table: dtable(['Stage', 'Projects'], stages) })}
    <section class="card c8"><div class="ch"><h3 class="grow">Projects that need a look</h3><button class="tgl" data-go-list>All projects</button></div><div class="cb" style="padding-top:4px"><div class="lv compact" style="border:0"><table><tbody>${PORT.filter(p => p.st === 'flag' || p.st === 'wait').map(p => aRow(p, true)).join('')}</tbody></table></div></div></section>
    ${card({ cls: 'c4', title: 'Open flags by type', chart: hbars({ rows: flags.map(([l, v]) => ({ l, v, c: C.s2, sub: 'Open' })), labelW: 150, label: 'Open flags by type' }), table: dtable(['Flag', 'Open'], flags) })}
    <section class="card c7"><div class="ch"><h3 class="grow">Live activity</h3><span class="sub">From every screen</span></div><div class="cb feed" id="afeed"></div></section>
    <section class="card c5"><div class="ch"><h3 class="grow">Queues</h3></div><div class="cb needs">${[['shield', '#E3EEFB', 'Professionals waiting for checks', q, 'admin-verify'], ['map', '#E3EEFB', 'Land cases to pre-check', pre, 'admin-land'], ['clock', '#FFF1D1', 'Cases with the Lands Commission desk', S.land.filter(x => x.status === 'with_lc').length, 'admin-land'], ['flag', '#FDE4E3', 'Requisitions waiting on clients', S.land.filter(x => x.status === 'requisition').length, 'admin-land'], ['money', '#FFF1D1', 'Stage releases waiting for a QS check', S.ledger.filter(l => l.st === 'held' && /Stage/.test(l.what)).length, 'admin-money']].map(([i, bg, t, n, l]) => `<div style="cursor:pointer" data-l="${l}"><span class="ic" style="background:${bg}">${ic(i)}</span><span class="grow">${t}</span><b style="font-size:16px">${n}</b></div>`).join('')}</div></section>
  </div>`;
  const draw = () => { const el = $('#afeed', dv); if (!el) return; const RC = { client: '#2a78d6', vendor: '#eb6834', admin: '#13294B', lc: '#1E7A57', system: '#838C9B' };
    el.innerHTML = st().audit.slice(0, 7).map(a => `<div><span class="av" style="background:${RC[a.role] || '#838C9B'}">${esc((a.actor || '?').split(' ').map(w => w[0]).join('').slice(0, 2))}</span><span><b style="font-weight:600">${esc(a.actor)}</b> ${esc(a.what)}</span><span class="t">${a.t}</span></div>`).join(''); };
  draw(); const fake = [['system', 'Payments', 'Bank statement matched to the escrow ledger, 0 differences'], ['system', 'ID checks', 'Selfie match run for a new client in Toronto'], ['system', 'AI service', 'Matched a public request to 4 professionals']];
  let i = 0; const t = setInterval(() => { const f = fake[i++ % fake.length]; st().audit.unshift({ t: new Date().toTimeString().slice(0, 5), role: f[0], actor: f[1], what: f[2] }); st().audit.length = Math.min(st().audit.length, 200); draw(); }, 8000); ctx.addCleanup(() => clearInterval(t));
  bindCharts(dv); bindLinks(dv, ctx); $('[data-go-list]', dv).onclick = () => { st()._dview.admin = 'list'; save(); adminDash(dv.parentElement, ctx, extra); };
  $$('[data-sample]', dv).forEach(b => b.onclick = () => toast('Sample project. Only the Kasoa house is fully set up in this demo.'));
}
function aRow(p, compact) { const P = pro(p.pro); return `<tr class="lr" ${p.real ? 'data-l="admin-money"' : 'data-sample'}><td style="white-space:nowrap"><span class="tname">${esc(p.t)}</span><div class="tiny muted">${esc(p.c)}</div></td><td style="white-space:nowrap"><span class="avs" title="${esc(P.name)}">${av(P.mono, P.color)}</span>${compact ? '' : ` <span class="small">${esc(P.name)}</span>`}</td><td>${pill(p.st)}</td><td style="min-width:130px"><div class="pbar"><u><i style="width:${pct(p.stage - (p.st === 'done' ? 0 : .4), p.of || 5)}%"></i></u>${p.stage}/${p.of || 5}</div></td><td class="num">${cedi(p.held)}</td><td>${p.st === 'flag' ? `<span class="flagtxt">${ic('flag')}${esc(p.note)}</span>` : `<span class="muted small">${esc(p.note)}</span>`}</td></tr>`; }
function aList(dv, ctx) {
  const g = [['flag', 'Flagged'], ['wait', 'Waiting check'], ['prog', 'In progress'], ['done', 'Done']];
  dv.innerHTML = `<div class="lv"><table><thead><tr><th style="width:24%">Project and client</th><th>Professional</th><th>Status</th><th>Stage</th><th class="num" style="text-align:right">In escrow</th><th>Note</th></tr></thead><tbody>${g.map(([k, t]) => { const L = PORT.filter(p => p.st === k); return L.length ? `<tr class="grp"><td colspan="6">${pill(k, t)}<span class="n">${L.length} project${L.length > 1 ? 's' : ''}, ${cedi(L.reduce((a, p) => a + p.held, 0))} held</span></td></tr>${L.map(aRow).join('')}` : ''; }).join('')}
  <tr><td colspan="4"><b>Total</b></td><td class="num"><b>${cedi(PORT.reduce((a, p) => a + p.held, 0))}</b></td><td class="muted small">plus land deposits in escrow</td></tr></tbody></table></div>`;
  bindLinks(dv, ctx); $$('[data-sample]', dv).forEach(b => b.onclick = () => toast('Sample project. Only the Kasoa house is fully set up in this demo.'));
}
function aBoard(dv, ctx, extra) { const S = st();
  const colsA = [['Verify professionals', 'prog', extra.queue().map(a => ({ t: a.name, s: `${a.trade || ''}, ${a.city || ''}`.replace(/^, |, $/g, ''), m: a.at || '', l: 'admin-verify' }))],
    ['Land pre-checks', 'todo', S.land.filter(x => x.status === 'precheck' || x.status === 'requisition').map(x => ({ t: x.id + ', ' + x.parcel, s: x.kind, m: x.status === 'requisition' ? 'Requisition' : 'New', l: 'admin-land' }))],
    ['Stage releases', 'wait', S.ledger.filter(l => l.st === 'held' && /Stage/.test(l.what)).map(l => ({ t: l.what, s: 'Kasoa house, ' + ghs(l.amt), m: 'QS check Fri 21 Nov', l: 'admin-money' })).concat(PORT.filter(p => p.st === 'wait' && !p.real).map(p => ({ t: p.t, s: cedi(p.held), m: p.note, l: '' })))],
    ['Flags and disputes', 'flag', S.spend.filter(x => x.flag).map(x => ({ t: 'Receipt ' + x.id, s: x.flag, m: 'Kasoa house', l: 'admin-money' })).concat(PORT.filter(p => p.st === 'flag').map(p => ({ t: p.t, s: p.note, m: pro(p.pro).name, l: '' }))).concat((S.disputes || []).map(d => ({ t: 'Dispute ' + (d.id || ''), s: d.what || d.text || '', m: 'Open', l: 'admin-money' })))]];
  dv.innerHTML = `<div class="board" style="--cols:4">${colsA.map(([t, k, L]) => `<div class="bcol"><div class="bh">${pill(k, t)}<span class="n">${L.length}</span></div>${L.map(c => `<div class="bcard" ${c.l ? `data-l="${c.l}"` : 'data-sample'}><b>${esc(c.t)}</b><span class="small muted">${esc(c.s)}</span><div class="m">${ic('clock')} ${esc(c.m)}</div></div>`).join('') || '<div class="tiny muted" style="padding:6px">Queue is clear</div>'}</div>`).join('')}</div>`;
  bindLinks(dv, ctx); $$('[data-sample]', dv).forEach(b => b.onclick = () => toast('Sample project. Only the Kasoa house is fully set up in this demo.')); }

// ---------------- exceptions triage: which exception needs action? ----------------
function exceptions(extra) { const S = st(); const c = calc(S.project.stage), r = c.r; const X = [];
  if (!c.released && r) X.push({ id: r.id, proj: 'Kasoa house', blocker: c.state === 'open' ? `${r.items.filter(it => it[2] !== true).length} checks open; ${nextActor(c)[1].toLowerCase()}` : c.state === 'sign' ? 'Complete, waiting for the signature' : c.state === 'hold' ? 'Whole stage in dispute' : 'Passed, owner has not released', who: nextActor(c)[0], age: c.state === 'eligible' ? 'Today' : '2 days', days: 2, amt: c.gross, kind: 'money', st: c.state === 'eligible' || c.state === 'partial' ? 'wait' : c.state === 'hold' ? 'flag' : 'prog', real: 'case' });
  S.spend.filter(x => x.flag).forEach(x => X.push({ id: x.id, proj: 'Kasoa house', blocker: 'Possible duplicate receipt, not counted', who: 'Adom Builders', age: '3 days', days: 3, amt: x.qty * x.rate, kind: 'evidence', st: 'flag', rec: x, real: 'receipt' }));
  (S.disputes || []).filter(x => !x.closed).forEach(x => X.push({ id: x.id, proj: 'Kasoa house', blocker: `Dispute on stage ${x.stage}: ${x.text}`, who: 'SiteTrust operations', age: 'Today', days: 0, amt: x.amt, kind: 'money', st: 'flag', real: 'case' }));
  S.land.filter(x => x.status === 'requisition').forEach(x => X.push({ id: x.id, proj: x.parcel, blocker: 'Lands desk asked the owner for a correction', who: x.who, age: '4 days', days: 4, amt: 0, kind: 'evidence', st: 'wait', real: 'land' }));
  extra.queue().forEach(a => X.push({ id: a.id || 'App', proj: a.name, blocker: 'Professional waiting for checks', who: 'SiteTrust operations', age: a.at || 'Today', days: 1, amt: 0, kind: 'evidence', st: 'prog', real: 'verify' }));
  X.push({ id: 'IR-09', proj: 'Weija bungalow', blocker: 'Passed 7 working days ago, owner has not released', who: 'Kojo M. (owner)', age: '7 working days', days: 7, amt: 80000, kind: 'money', st: 'flag', overdue: true, sample: true });
  X.push({ id: 'DL-due', proj: 'Winneba duplex', blocker: 'No daily update for 3 days', who: 'Adom Builders', age: '3 days', days: 3, amt: 0, kind: 'evidence', st: 'flag', overdue: true, sample: true });
  return X.sort((a, b) => (b.overdue ? 1 : 0) - (a.overdue ? 1 : 0) || b.days - a.days); }
function aExceptions(dv, ctx, extra) { const S = st(); S._exf = S._exf || 'all'; const all = exceptions(extra);
  const F = { all: () => true, overdue: x => x.overdue, money: x => x.kind === 'money', evidence: x => x.kind === 'evidence' }; const X = all.filter(F[S._exf]); let sel = S._exsel && X.find(x => x.id === S._exsel) ? S._exsel : (X[0] || {}).id;
  const draw = () => { const x = X.find(y => y.id === sel);
    dv.innerHTML = `<div class="row" style="gap:6px;margin-bottom:12px">${[['all', 'All'], ['overdue', 'Overdue'], ['money', 'Money held'], ['evidence', 'Evidence and papers']].map(([k, l]) => `<button class="chip ${S._exf === k ? 'on' : ''}" data-f="${k}">${l} <span style="opacity:.7">${all.filter(F[k]).length}</span></button>`).join('')}</div>
    <div class="tri"><div class="lv"><table style="min-width:720px"><thead><tr><th>Record</th><th>Project</th><th>What is blocking it</th><th>Who must act</th><th>Age</th><th class="num" style="text-align:right">Amount</th></tr></thead><tbody>${X.map(y => `<tr class="lr ${y.id === sel ? 'sel' : ''}" data-sel="${esc(y.id)}"><td style="white-space:nowrap">${pill(y.st, y.id)}</td><td>${esc(y.proj)}</td><td>${esc(y.blocker)}</td><td>${esc(y.who)}</td><td style="white-space:nowrap">${y.overdue ? `<span class="flagtxt">${ic('clock')}${esc(y.age)}</span>` : esc(y.age)}</td><td class="num">${y.amt ? cedi(y.amt) : '<span class="muted">-</span>'}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Nothing in this filter.</td></tr>'}</tbody></table></div>
    <aside class="pane">${x ? pane(x) : ''}</aside></div>`;
    $$('[data-f]', dv).forEach(b => b.onclick = () => { S._exf = b.dataset.f; save(); aExceptions(dv, ctx, extra); });
    $$('[data-sel]', dv).forEach(t => t.onclick = () => { sel = t.dataset.sel; S._exsel = sel; draw(); });
    const act = (k) => { const b = $(`[data-act="${k}"]`, dv); return b; };
    const rm = act('remind'); rm && (rm.onclick = () => { if (x.sample) { toast(`Reminder sent to ${x.who}. (Sample project)`); return; } const c = calc(3); notify('client', `Reminder: stage 3 passed and ${cedi(c.eligible)} is waiting for your release`, 'client-case'); log('SiteTrust operations', 'admin', 'Reminded the owner to release stage 3'); save(); toast('Reminder sent to Ama Asante. She opens the exact case from the notice.'); });
    const rc = act('correct'); rc && (rc.onclick = () => { notify('vendor:adom', `Please correct ${x.id}: ${x.rec.flag}`, 'vendor'); log('SiteTrust operations', 'admin', `Asked Adom Builders to correct ${x.id}`); save(); toast('Sent to Adom Builders. It appears in their Today list.'); });
    const oc = act('case'); oc && (oc.onclick = () => ctx.go('admin-case'));
    const ol = act('land'); ol && (ol.onclick = () => ctx.go('admin-land'));
    const ov = act('verify'); ov && (ov.onclick = () => ctx.go('admin-verify'));
    const rcn = act('nudge'); rcn && (rcn.onclick = () => toast(`Reminder sent to ${x.who}. (Sample project)`)); };
  function pane(x) { let body = '', acts = '';
    if (x.real === 'case') { const c = calc(3), r = c.r; body = `<div class="seglist">${(r ? r.items : []).map(it => `<div style="grid-template-columns:1fr auto"><span>${esc(it[0])}</span>${it[2] === true ? pill('done', 'Passed') : it[1] ? pill('wait', 'To check') : pill('todo', 'Missing')}</div>`).join('')}</div><div class="crow" style="display:flex;justify-content:space-between;margin-top:12px;font-size:13.5px"><span class="muted">Can be released when passed</span><b>${cedi(c.eligible)}</b></div>`;
      acts = `<button class="btn pri" data-act="case">${ic('layers')} Open in the inspection desk</button>${c.state === 'eligible' || c.state === 'partial' ? `<button class="btn" data-act="remind">${ic('bell')} Remind the owner</button>` : ''}`; }
    else if (x.real === 'receipt') { body = `<div class="seglist">${[['Item', x.rec.item], ['Quantity and rate', `${x.rec.qty} ${x.rec.unit} at GH¢ ${x.rec.rate}`], ['Supplier', x.rec.supplier], ['Why flagged', x.rec.flag]].map(([a, b]) => `<div style="grid-template-columns:120px 1fr"><span class="muted">${a}</span><span>${esc(b)}</span></div>`).join('')}</div>`; acts = `<button class="btn pri" data-act="correct">${ic('mail')} Ask the builder to correct it</button>`; }
    else if (x.real === 'land') { body = '<p class="small">The owner must answer the requisition before the Lands desk can decide.</p>'; acts = `<button class="btn pri" data-act="land">Open the land case</button>`; }
    else if (x.real === 'verify') { body = '<p class="small">ID, licence and company checks are waiting.</p>'; acts = `<button class="btn pri" data-act="verify">Open verification</button>`; }
    else { body = `<p class="small">${esc(x.blocker)}. ${x.overdue ? 'This is past the agreed time, so SiteTrust follows up.' : ''}</p><p class="tiny muted">Sample project for the prototype.</p>`; acts = x.kind === 'money' ? `<button class="btn pri" data-act="remind">${ic('bell')} Remind the owner</button>` : `<button class="btn pri" data-act="nudge">${ic('bell')} Remind ${esc(x.who)}</button>`; }
    return `<section class="card"><div class="ch"><div class="grow"><h3>${esc(x.id)}, ${esc(x.proj)}</h3><div class="sub">${esc(x.blocker)}</div></div></div><div class="cb"><div class="row small" style="gap:14px;margin-bottom:12px"><span><span class="muted">Who must act:</span> <b>${esc(x.who)}</b></span><span><span class="muted">Age:</span> <b>${esc(x.age)}</b></span></div>${body}<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">${acts}</div></div></section>`; }
  draw(); }

// smart notes: plain sentences worked out from the records, each linked to its source
function noticed(S) { const out = []; const c = calc(S.project.stage), r = c.r;
  if (!c.released) { const late = 6; out.push(['clock', '#FFF1D1', `Stage 3 is ${late} days past its planned finish of 14 November. With the pour on 22 November, the roof starts about a week late unless a second crew joins.`, 'client', '']); }
  else out.push(['money', '#E3EEFB', `Stage 3 is paid. Stage 4 needs ${ghs(calc(4).gross)} in escrow before the roof starts, so the crew does not stand down.`, 'client-case', '']);
  const used = 186, boq = 260; out.push(['layers', '#DDF2E3', `Cement is on track: ${used} of ${boq} bags used with about 70% of the slab done. A gap would show here first.`, 'client-project', 'logs']);
  const f = S.spend.find(x => x.flag); if (f) out.push(['flag', '#FDE4E3', `Without the duplicate check, receipt ${f.id} would have added ${ghs(f.qty * f.rate)} to your spend. It is held out until corrected.`, 'client-project', 'spend']);
  else if (S.spend.some(x => x.withdrawn)) out.push(['check', '#DDF2E3', `The duplicate receipt was withdrawn by the builder, with a reason. The earlier version is still on the record.`, 'client-project', 'spend']);
  const fl = updateFlags().find(x => x.id === 'asare'); if (fl && fl.d >= 7) out.push(['users', '#EDEFF3', `Asare Studio has not posted for ${fl.d} days. Weekly updates are agreed, and the roof drawing sign-off is due on 28 November.`, 'client-project', 'chat']);
  if (r && r.status !== 'passed') { const open = r.items.filter(it => it[2] !== true).length; out.push(['eye', '#E3EEFB', `${r.id} has ${open} check${open === 1 ? '' : 's'} left. Releasing then pays the builder ${ghs(c.eligible)}, after retention and the advance recovery.`, 'client-case', '']); }
  return out.slice(0, 4); }
let kpiSeen = false;
function countKpis(root) { if (kpiSeen || matchMedia('(prefers-reduced-motion: reduce)').matches) return; kpiSeen = true;
  $$('.kpi .v', root).forEach(el => { const m = el.textContent.match(/^(.*?)(\d[\d,.]*)(.*)$/); if (!m) return; const to = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length; const t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = m[1] + (to * e).toFixed(dec) + m[3]; if (p < 1) requestAnimationFrame(f); else el.textContent = m[1] + m[2] + m[3]; }; requestAnimationFrame(f); }); }
