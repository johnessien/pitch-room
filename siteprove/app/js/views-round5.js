/* SiteProve prototype, round 5:
   - Private "My space" for a signed-in member of the public.
   - Team project management for company and team leaders (tasks, workers and attendance, spending, audit).
   - Administration level 2: agencies and partners with their own registered agents, and the report case flow
     (report > agency > agent accepts > site visit and assessment > SiteProve review > engineer > closed).
   - Admin: open each applicant in full before deciding, bargain on data request fees, approve or suspend vendors,
     and a payments dashboard where every chart drills down into the transactions. */
(function () {
  'use strict';
  const D = window.BC_DATA, SD = window.BC_SUPPLY_DATA, S = window.BC_SCORE, U = window.BC_UI, E = window.BC_EVIDENCE;
  const { esc, fmtDate, chip, levelChip, record, project, pro, STATE, ACT, TODAY } = U;
  const V = window.BC_VIEWS = window.BC_VIEWS || {};
  const CH = window.BC_CHANGE = window.BC_CHANGE || {};
  const H = () => V.supplyHelpers || {};
  const money = n => 'GH¢' + Math.round(n).toLocaleString('en-GB');
  const kmoney = n => n >= 1e6 ? 'GH¢' + (n / 1e6).toFixed(2) + 'm' : n >= 1e4 ? 'GH¢' + Math.round(n / 1e3) + 'k' : money(n);
  const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ');
  const me = () => STATE.user || {};
  function audit(what) { if (STATE.audit) STATE.audit.unshift({ t: stamp(), who: me().name || 'Visitor', what }); }
  function note(text, link) { (STATE.notes = STATE.notes || []).unshift({ t: stamp(), text, link, unread: true, belled: !!V.notify }); if (V.notify) V.notify('admin', 'Report case update', text, { hash: '#admin', tab: 'reports', act: 'caseview', id: link }); }
  function seeded(seed) { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function privateBar(text) { return `<div class="private" style="margin-left:auto"><span class="lock" aria-hidden="true"></span><div><b>Private space</b><div class="small muted">${esc(text)}</div></div></div>`; }

  // ================= Agencies (administration level 2) and their agents =================
  const AGENCIES = [
    { id: 'ag-insp', name: 'Assembly building inspectorate (sample)', kind: 'Government: site inspections and enforcement', services: ['Agent visit', 'Stop-work enforcement', 'Inspection'],
      agents: [{ id: 'a1', name: 'Kofi Asare', role: 'Field inspector', cert: 'Building inspector ID BI-0417 (sample)', area: 'Adenta, Madina, East Legon', active: true },
        { id: 'a2', name: 'Esi Boateng', role: 'Senior inspector', cert: 'Building inspector ID BI-0233 (sample)', area: 'Spintex, Tema, Klagon', active: true },
        { id: 'a3', name: 'Yaw Ofori', role: 'Field inspector', cert: 'Building inspector ID BI-0588 (sample)', area: 'Oyarifa, Ashaley Botwe', active: true }] },
    { id: 'ag-drone', name: 'SkyMap Drone Services (partner)', kind: 'Private partner: drone surveys and mapping', services: ['Drone survey'],
      agents: [{ id: 'd1', name: 'Nii Armah', role: 'Lead pilot', cert: 'Drone pilot permit (sample)', area: 'Greater Accra', active: true }, { id: 'd2', name: 'Ruth Asare', role: 'Mapping analyst', cert: '', area: 'Office', active: true }] },
    { id: 'ag-lab', name: 'Materials testing agency (sample)', kind: 'Testing: concrete cores, rods, blocks', services: ['Core test', 'Rebar test'],
      agents: [{ id: 'l1', name: 'Kwame Dapaah', role: 'Lab technician', cert: 'Lab technician certificate (sample)', area: 'Greater Accra', active: true }] }
  ];
  V.AGENCIES = AGENCIES;
  // Real government bodies SiteProve would bring in as administration level 2. None is onboarded yet: they are listed
  // so SiteProve can plan who does what. The three agencies above are samples that make the flow work in the demo.
  const DIRECTORY = [
    { group: 'Ministry of Works, Housing and Water Resources', items: [
      ['Public Works Department', 'Technical inspections of buildings and public works', ['Cracks or sagging', 'Missing or weak props under a slab']],
      ['Works inspectorate unit (announced by the ministry)', 'Monitoring construction and enforcing the building rules', ['Work going on after a stop order', 'Extra floor being added']],
      ['Engineering Council', 'Confirms engineers are registered; handles complaints about engineers', ['Engineer not registered or signing falsely']],
      ['Ghana Hydrological Authority (hydrological services)', 'Buildings in waterways, drains and flood areas', ['Building in a waterway or flood area']],
      ['Architectural and Engineering Services Ltd', 'Design and technical reviews for public projects', []],
      ['Rent Control Department', 'Tenancy matters once buildings are occupied', []] ] },
    { group: 'Ministry of Roads and Highways', items: [
      ['Ghana Highway Authority', 'Trunk roads: buildings on highway road reserves', ['Building on a road reserve or drain']],
      ['Department of Urban Roads', 'Urban roads: buildings on road reserves in towns and cities', ['Building on a road reserve or drain']],
      ['Department of Feeder Roads', 'Feeder roads in the districts', []] ] },
    { group: 'Ministry of Lands and Natural Resources', items: [
      ['Lands Commission: Survey and Mapping Division', 'Site plan coordinates and boundaries; checks the land-document coordinates on SiteProve', ['Land or boundary dispute']],
      ['Lands Commission: Land Registration Division', 'Confirms who owns the land before a project is registered', ['Land or boundary dispute']],
      ['Lands Commission: Land Valuation Division', 'Valuations for banks and insurers using the building record', []],
      ['Lands Commission: Public and Vested Land Management Division', 'Building on public or vested land', ['Land or boundary dispute']],
      ['Minerals Commission', 'Quarry and sand winning permits and waybills for vendors', ['Illegal quarry or sand winning']] ] },
    { group: 'District assemblies (local government)', items: [
      ['Assembly Works Department (building inspectorate)', 'Building permits, site inspections, stop-work notices, habitation certificates', ['Work going on after a stop order', 'Extra floor being added', 'People living in the building during construction', 'Missing or weak props under a slab', 'Cracks or sagging']],
      ['Assembly Physical Planning Department', 'Development permits and zoning', ['Extra floor being added']],
      ['Land Use and Spatial Planning Authority', 'National planning rules the assemblies apply', []] ] },
    { group: 'Other national bodies', items: [
      ['Ghana Standards Authority', 'Product certificates for rods, cement and other materials; fake products', ['Fake or uncertified materials on site']],
      ['Environmental Protection Agency', 'Environmental permits; dust, dumping and quarry complaints', ['Environmental problem (dust, dumping, noise)']],
      ['Ghana National Fire Service', 'Fire safety certificates and fire risks', ['Fire risk']],
      ['Architects Registration Council', 'Confirms architects are registered', []] ] }
  ];
  V.DIRECTORY = DIRECTORY;
  const suggestFor = kind => { const out = []; DIRECTORY.forEach(g => g.items.forEach(i => { if (i[2].includes(kind)) out.push(i[0]); })); return out; };
  const demoFor = kind => /Fake|uncertified/.test(kind) ? 'ag-lab' : 'ag-insp';
  V.adminAgencies = function () {
    return `<p class="small muted">Administration level 2 is the government bodies and partners who act in the field. Below is who SiteProve would bring in and what each would do. None is connected yet; the three sample agencies make the flow work in this demo. Reports are routed to the right body by what was reported.</p>
      <h3>Working in the demo</h3><div class="tablewrap"><table><thead><tr><th>Agency</th><th>Does</th><th class="n">Agents</th><th class="n">Open jobs</th><th>Status</th></tr></thead><tbody>${AGENCIES.map(a => `<tr><td><b>${esc(a.name)}</b></td><td class="small">${esc(a.kind)}</td><td class="n num">${a.agents.length}</td><td class="n num">${STATE.cases.filter(c => c.agency === a.id && c.status !== 'Closed').length}</td><td>${chip('verified', 'Active (sample)')}</td></tr>`).join('')}</tbody></table></div>
      ${DIRECTORY.map(g => `<h3 style="margin-top:18px">${esc(g.group)}</h3><div class="tablewrap"><table><thead><tr><th>Body</th><th>What it would do in SiteProve</th><th>Reports sent to it</th><th>Status</th></tr></thead><tbody>${g.items.map(i => `<tr><td><b>${esc(i[0])}</b></td><td class="small">${esc(i[1])}</td><td class="small">${i[2].length ? i[2].map(esc).join('; ') : '<span class="muted">Data and checks only</span>'}</td><td>${chip('upcoming', 'To invite')}</td></tr>`).join('')}</tbody></table></div>`).join('')}`;
  };
  const agency = id => AGENCIES.find(a => a.id === id);
  const agentOf = c => { const a = agency(c.agency); return a && a.agents.find(x => x.id === c.agent); };

  // Cases: one per public report.
  if (!STATE.cases) {
    STATE.cases = [
      { id: 'CASE-0412', project: 'SP-ACC-0160', kind: 'Work going on after a stop order', note: 'Pouring at night', date: '2026-11-16', by: 'Neighbour (sample)', files: ['night-pour.jpg'], agency: 'ag-insp', agent: 'a1', priority: 'Urgent', status: 'Report submitted',
        assessment: { visited: '2026-11-18', severity: 'High', rec: 'Stop work', findings: 'Fresh concrete on the second floor slab poured after the stop order of 2 Nov. No engineer on site. Props spaced about 1.5 m, wider than the drawings.', photos: 4, check: 'pass' },
        steps: [{ t: '2026-11-16 19:02', who: 'Public', what: 'Report received with 1 photo' }, { t: '2026-11-16 19:40', who: 'SiteProve operations', what: 'Sent to Assembly building inspectorate, urgent' }, { t: '2026-11-17 08:15', who: 'Assembly building inspectorate', what: 'Assigned to agent Kofi Asare' }, { t: '2026-11-17 08:31', who: 'Kofi Asare', what: 'Accepted the visit' }, { t: '2026-11-18 11:20', who: 'Kofi Asare', what: 'Visited the site and submitted the assessment (4 photos, live checks passed)' }] },
      { id: 'CASE-0424', project: 'SP-TEM-0181', kind: 'Drone survey of roof and columns', note: 'Building in use with no roof or column inspection on record', date: '2026-11-19', by: 'SiteProve operations', files: [], agency: 'ag-drone', agent: 'd1', priority: 'Urgent', status: 'Report submitted',
        assessment: { visited: '2026-11-21', severity: 'High', rec: 'Close the hall until an engineer checks it', findings: 'Drone flight of 14 minutes, 312 photos and a 3D map of the roof. The main roof truss sags about 40 mm at mid-span. Two front columns lean out of line. Video of the full roof sent to SiteProve.', photos: 312, check: 'pass' },
        steps: [{ t: '2026-11-19 10:05', who: 'SiteProve operations', what: 'Low score on a building in use: drone survey ordered, urgent' }, { t: '2026-11-19 10:40', who: 'SkyMap Drone Services', what: 'Assigned to lead pilot Nii Armah' }, { t: '2026-11-21 07:30', who: 'Nii Armah', what: 'Flew the site: 312 photos, 3D map and roof video, GPS stamped' }, { t: '2026-11-21 13:10', who: 'Nii Armah', what: 'Submitted the survey report' }] },
      { id: 'CASE-0426', project: 'SP-ACC-0142', kind: 'Drone survey of the top floor', note: 'Check the reported fifth floor from the air', date: '2026-11-22', by: 'SiteProve operations', files: [], agency: 'ag-drone', agent: '', priority: 'Normal', status: 'Sent to agency', steps: [{ t: '2026-11-22 09:00', who: 'SiteProve operations', what: 'Sent to SkyMap Drone Services' }] },
      { id: 'CASE-0418', project: 'SP-ACC-0142', kind: 'Extra floor being added', note: 'A fifth floor started this week', date: '2026-11-18', by: 'Akosua Owusu', files: [], agency: '', agent: '', priority: 'Normal', status: 'New', steps: [{ t: '2026-11-18 09:10', who: 'Akosua Owusu', what: 'Report received' }] },
      { id: 'CASE-0421', project: 'SP-ACC-0219', kind: 'Cracks in a wall or slab', note: 'Diagonal crack above the clinic door', date: '2026-11-20', by: 'Akosua Owusu', files: ['crack.jpg'], agency: 'ag-insp', agent: '', priority: 'Normal', status: 'Sent to agency', steps: [{ t: '2026-11-20 14:02', who: 'Akosua Owusu', what: 'Report received with 1 photo' }, { t: '2026-11-20 15:30', who: 'SiteProve operations', what: 'Sent to Assembly building inspectorate' }] }
    ];
    STATE.notes = [{ t: '2026-11-18 11:20', text: 'CASE-0412: agent Kofi Asare submitted the site assessment. Ready for your review.', link: 'CASE-0412', unread: true }];
  }
  // New public reports become cases.
  function syncCases() {
    (STATE.reports || []).forEach((r, i) => {
      if (r.caseId) return;
      r.caseId = 'CASE-' + String(430 + i).padStart(4, '0');
      STATE.cases.unshift({ id: r.caseId, project: r.project, kind: r.kind, note: r.note, date: r.date, by: r.by || 'Member of the public', files: r.files || [], agency: '', agent: '', priority: 'Normal', status: 'New', steps: [{ t: stamp(), who: r.by || 'Public', what: 'Report received' + (r.files && r.files.length ? ' with ' + r.files.length + ' file(s)' : '') }] });
      note(r.caseId + ': new public report on ' + r.project, r.caseId);
    });
  }
  const FLOW = ['New', 'Sent to agency', 'Agent assigned', 'Accepted by agent', 'Report submitted', 'Sent to engineer', 'Closed'];
  const caseChip = st => chip(st === 'Closed' ? 'verified' : st === 'New' ? 'missing' : st === 'Report submitted' ? 'failed' : 'pending', st === 'Report submitted' ? 'Assessment to review' : st);
  function step(c, what, status) { c.steps.push({ t: stamp(), who: me().name || 'System', what }); if (status) c.status = status; audit(c.id + ': ' + what); }

  function caseTimeline(c) {
    const idx = FLOW.indexOf(c.status === 'Revisit asked' ? 'Accepted by agent' : c.status);
    return `<div class="flow">${FLOW.map((f, i) => `<span class="${i < idx ? 'done' : i === idx ? 'on' : ''}">${esc(f === 'Report submitted' ? 'Assessment' : f)}</span>`).join('')}</div>
      <ol class="chain">${c.steps.map(s => `<li class="ok"><b>${esc(s.what)}</b><span class="small muted">${esc(s.who)} · ${esc(s.t)}</span></li>`).join('')}</ol>`;
  }
  function assessmentHtml(c) {
    const a = c.assessment; if (!a) return '';
    return `<h3>Agent's assessment</h3><div class="assess sev-${a.severity.toLowerCase()}"><div class="row spread"><b>Severity: ${esc(a.severity)}</b><span class="chip plain">Recommends: ${esc(a.rec)}</span></div>
      <p class="small">${esc(a.findings)}</p><p class="small muted">Visited ${fmtDate(a.visited)} by ${esc((agentOf(c) || {}).name || 'agent')} · ${a.photos} photo${a.photos === 1 ? '' : 's'} · ${a.check === 'pass' ? 'live photo checks passed' : 'photo checks need review'}</p></div>`;
  }
  // Admin level 1: case drawer with the actions for each stage.
  ACT.caseview = (el, ev) => {
    if (ev) ev.preventDefault();
    const c = STATE.cases.find(x => x.id === el.dataset.id); if (!c) return;
    (STATE.notes || []).forEach(n => { if (n.link === c.id) n.unread = false; });
    const p = project(c.project), ag = agency(c.agency), agt = agentOf(c);
    let actions = '';
    const sug = suggestFor(c.kind);
    if (c.status === 'New') actions = `<h3>Send to an agency</h3>${sug.length ? `<p class="small"><b>The right body for this:</b> ${sug.map(esc).join(', ')}. Not connected yet, so the demo sends it to a sample agency.</p>` : ''}<div class="form-grid"><label class="field" for="cv-a">Agency<select id="cv-a">${AGENCIES.map(a => `<option value="${a.id}" ${a.id === demoFor(c.kind) ? 'selected' : ''}>${esc(a.name)} (${esc(a.services.join(', '))})</option>`).join('')}</select></label>
      <label class="field" for="cv-p">Priority<select id="cv-p"><option>Normal</option><option>Urgent</option><option>Danger to life</option></select></label></div>
      <label class="field" for="cv-n">Instructions<input id="cv-n" type="text" value="Visit, photograph and assess: ${esc(c.kind.toLowerCase())}"></label>
      <div class="row"><button class="btn primary" data-act="casesend" data-id="${c.id}">Send to agency</button><button class="btn" data-act="caseclose" data-id="${c.id}">Close: no visit needed</button></div>`;
    else if (c.status === 'Report submitted') {
      const engs = D.PROS.filter(x => /engineer/i.test(x.role));
      actions = `<h3>Your review</h3><label class="field" for="cv-r">Review note<input id="cv-r" type="text" placeholder="For example: agree with the agent, engineer to check the props"></label>
      <div class="form-grid"><label class="field" for="cv-e">Send to engineer<select id="cv-e">${engs.map(x => `<option value="${x.id}" ${p.team.engineer === x.id ? 'selected' : ''}>${esc(x.name)}${p.team.engineer === x.id ? ' (on this project)' : ''}</option>`).join('')}</select></label></div>
      <div class="row"><button class="btn primary" data-act="caseeng" data-id="${c.id}">Accept assessment and send to engineer</button><button class="btn" data-act="caserevisit" data-id="${c.id}">Ask the agent to revisit</button>${c.assessment.rec === 'Stop work' ? `<button class="btn danger" data-act="casestop" data-id="${c.id}">Issue stop-work notice through the assembly</button>` : ''}<button class="btn" data-act="caseclose" data-id="${c.id}">Close the case</button></div>`;
    } else if (c.status === 'Sent to engineer') actions = `<p class="small muted">Waiting for ${esc((pro(c.engineer) || {}).name || 'the engineer')} to give a decision. It appears in their professional portal.</p>`;
    else if (c.status !== 'Closed') actions = `<p class="small muted">Waiting for ${c.status === 'Sent to agency' ? esc(ag.name) + ' to assign an agent' : esc((agt || {}).name || 'the agent') + (c.status === 'Agent assigned' ? ' to accept' : ' to visit and report')}. You are told at each step.</p>`;
    U.drawer(`<div class="small muted">Case <span class="code">${c.id}</span> · ${c.priority}</div><h2>${esc(c.kind)}</h2>${caseChip(c.status)}
      <p class="small"><a href="#p-${p.id}">${esc(p.name)}, ${esc(p.area)}</a> <span class="code">${p.id}</span> · reported ${fmtDate(c.date)} by ${esc(c.by)}${c.note ? ' · "' + esc(c.note) + '"' : ''}${c.files.length ? ' · ' + c.files.length + ' file(s)' : ''}</p>
      ${ag ? `<p class="small"><b>Agency:</b> ${esc(ag.name)}${agt ? ' · <b>Agent:</b> ' + esc(agt.name) + ', ' + esc(agt.cert || agt.role) : ''}</p>` : ''}
      ${assessmentHtml(c)}${c.engineerNote ? `<h3>Engineer's decision</h3><p class="small">${esc(c.engineerNote)}</p>` : ''}
      ${actions}<h3>History</h3>${caseTimeline(c)}`);
  };
  ACT.casesend = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); c.agency = document.getElementById('cv-a').value; c.priority = document.getElementById('cv-p').value; c.instructions = document.getElementById('cv-n').value; step(c, 'Sent to ' + agency(c.agency).name + ', ' + c.priority.toLowerCase(), 'Sent to agency'); U.closeModal(); U.toast('Sent. The agency assigns one of its registered agents; you are told when the agent accepts.'); window.BC_APP.render(); };
  ACT.caseeng = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); c.engineer = document.getElementById('cv-e').value; c.review = document.getElementById('cv-r').value; step(c, 'Assessment accepted' + (c.review ? ' ("' + c.review + '")' : '') + ', sent to ' + pro(c.engineer).name, 'Sent to engineer'); U.closeModal(); U.toast('Sent to ' + pro(c.engineer).name + '.'); window.BC_APP.render(); };
  ACT.caserevisit = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); step(c, 'Revisit asked: ' + (document.getElementById('cv-r').value || 'more evidence needed'), 'Accepted by agent'); c.assessment = null; U.closeModal(); window.BC_APP.render(); };
  ACT.casestop = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); step(c, 'Stop-work notice issued through the assembly; owner and contractor told'); U.toast('Stop-work notice issued (simulated). The case stays open for the engineer.'); ACT.caseview(el); };
  ACT.caseclose = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); step(c, 'Closed by SiteProve', 'Closed'); U.closeModal(); window.BC_APP.render(); };

  V.adminReports = function () {
    syncCases();
    const notes = (STATE.notes || []).slice(0, 6);
    return `${notes.length ? `<div class="updates"><b>Updates</b><ul>${notes.map(n => `<li class="${n.unread ? 'unread' : ''}">${n.link ? `<a href="#" data-act="caseview" data-id="${n.link}">${esc(n.text)}</a>` : esc(n.text)} <span class="small muted">${esc(n.t)}</span></li>`).join('')}</ul></div>` : ''}
      <p class="small muted">Each report becomes a case. You send it to an agency (administration level 2); the agency assigns one of its registered agents; the agent accepts, visits and submits an assessment; you review it and send it to an engineer or close it. You are told at every step.</p>
      <div class="tablewrap"><table><thead><tr><th>Case</th><th>Project</th><th>Agency and agent</th><th>Status</th><th>Last update</th></tr></thead><tbody>
      ${STATE.cases.map(c => { const p = project(c.project), a = agency(c.agency), g = agentOf(c), last = c.steps[c.steps.length - 1]; return `<tr class="click" data-act="caseview" data-id="${c.id}" tabindex="0"><td><b>${esc(c.kind)}</b><div class="small muted code">${c.id} · ${esc(c.priority)}</div></td><td>${esc(p.name)}<div class="small muted code">${p.id}</div></td><td class="small">${a ? esc(a.name) : '<span class="muted">Not sent yet</span>'}${g ? '<div>' + esc(g.name) + '</div>' : ''}</td><td>${caseChip(c.status)}</td><td class="small">${esc(last.what)}<div class="muted">${esc(last.t)}</div></td></tr>`; }).join('')}
      </tbody></table></div>`;
  };

  // Agency console (administration level 2)
  V.agency = function () {
    const u = me();
    if (u.role !== 'agency') return gate('agency', 'agency-insp');
    const a = agency(u.aid), tab = STATE.agTab || 'jobs';
    const mine = STATE.cases.filter(c => c.agency === a.id);
    const open = mine.filter(c => c.status !== 'Closed' && c.status !== 'Sent to engineer');
    let body = '';
    if (tab === 'jobs') {
      body = `<ul class="items">${mine.map(c => { const p = project(c.project), g = agentOf(c); return `<li><span><b>${esc(c.kind)}</b> · ${esc(p.name)}, ${esc(p.area)} <span class="small muted code">${c.id}</span><div class="small muted">${esc(c.priority)} · ${esc(c.instructions || 'Visit and assess')} · reported ${fmtDate(c.date)}</div>${g ? '<div class="small">Agent: ' + esc(g.name) + '</div>' : ''}</span>
        <span class="row">${c.status === 'Sent to agency' ? `<select id="as-${c.id}" aria-label="Agent">${a.agents.filter(x => x.active).map(x => `<option value="${x.id}">${esc(x.name)} · ${esc(x.area)}</option>`).join('')}</select><button class="btn sm primary" data-act="agassign" data-id="${c.id}">Assign</button>` : caseChip(c.status)}</span></li>`; }).join('') || '<li class="muted">No jobs sent to you yet.</li>'}</ul>`;
    } else if (tab === 'agents') {
      body = `<div class="panel-head"><h2>Registered agents</h2><button class="btn sm primary" data-act="agadd">Register an agent</button></div>
        <div class="tablewrap"><table><thead><tr><th>Agent</th><th>Role</th><th>ID or certificate</th><th>Area</th><th class="n">Open jobs</th><th>Active</th></tr></thead><tbody>
        ${a.agents.map((x, i) => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.role)}</td><td class="small">${esc(x.cert || 'None')}</td><td class="small">${esc(x.area)}</td><td class="n num">${mine.filter(c => c.agent === x.id && c.status !== 'Closed').length}</td><td><label class="row small" for="ac${i}"><input id="ac${i}" type="checkbox" data-change="agactive" data-i="${i}" ${x.active ? 'checked' : ''}> ${x.active ? 'Active' : 'Off duty'}</label></td></tr>`).join('')}
        </tbody></table></div><p class="small muted">Only agents registered here can receive jobs. Each agent signs in on their phone with their own account.</p>`;
    } else {
      body = `<div class="kpis"><div class="kpi"><b>${mine.length}</b><span>Jobs received</span></div><div class="kpi"><b>${mine.filter(c => c.assessment || c.status === 'Closed').length}</b><span>Assessments sent</span></div><div class="kpi"><b>1.4 days</b><span>Average time to visit (sample)</span></div><div class="kpi"><b>${a.agents.filter(x => x.active).length}</b><span>Agents active</span></div></div>`;
    }
    const html = `<div class="portal-head"><span class="avatar v">${esc(u.ini)}</span><div><div class="small muted">Administration level 2 · ${esc(a.kind)}</div><h1>${esc(a.name)}</h1><p class="small">Receives jobs from SiteProve and sends its own registered agents</p></div>${privateBar('Your staff and SiteProve administration only')}</div>
      <div class="admin-tabs" role="tablist">${[['jobs', 'Jobs from SiteProve'], ['agents', 'Our agents'], ['perf', 'Performance']].map(([k, n]) => `<button role="tab" data-act="agtab" data-k="${k}" aria-pressed="${k === tab}">${n}${k === 'jobs' && open.filter(c => c.status === 'Sent to agency').length ? '<span class="count">' + open.filter(c => c.status === 'Sent to agency').length + '</span>' : ''}</button>`).join('')}</div>
      <section class="panel">${body}</section>`;
    return { title: a.name, nav: 'portal', html };
  };
  ACT.agtab = el => { STATE.agTab = el.dataset.k; window.BC_APP.render(); };
  ACT.agassign = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); c.agent = document.getElementById('as-' + c.id).value; step(c, 'Assigned to agent ' + agentOf(c).name, 'Agent assigned'); note(c.id + ': ' + agency(c.agency).name + ' assigned agent ' + agentOf(c).name, c.id); U.toast('Assigned. ' + agentOf(c).name + ' gets the job on their phone.'); window.BC_APP.render(); };
  CH.agactive = el => { agency(me().aid).agents[+el.dataset.i].active = el.checked; window.BC_APP.render(); };
  ACT.agadd = () => { U.modal(`<h3>Register an agent</h3><div class="form-grid"><label class="field" for="na-n">Full name<input id="na-n" type="text"></label><label class="field" for="na-r">Role<input id="na-r" type="text" value="Field inspector"></label><label class="field" for="na-c">ID or certificate number<input id="na-c" type="text"></label><label class="field" for="na-a">Area covered<input id="na-a" type="text"></label></div>${U.uploader({ id: 'na-f', label: 'Staff ID or Ghana Card', kind: 'image', multiple: false })}<div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="agaddgo">Register</button></div>`); };
  ACT.agaddgo = () => { const n = document.getElementById('na-n').value.trim(); if (!n) { U.toast('Enter a name.'); return; } agency(me().aid).agents.push({ id: 'x' + Date.now(), name: n, role: document.getElementById('na-r').value, cert: document.getElementById('na-c').value, area: document.getElementById('na-a').value || 'Not set', active: true }); U.clearPicked('na-f'); audit('Agent registered: ' + n); U.closeModal(); window.BC_APP.render(); };

  // Field agent (phone view)
  V.agentView = function () {
    const u = me();
    if (u.role !== 'agent') return gate('field agent', 'agent-kofi');
    const jobs = STATE.cases.filter(c => c.agency === u.aid && c.agent === u.agid);
    const html = `<div class="portal-head"><span class="avatar v">${esc(u.ini)}</span><div><div class="small muted">Field agent · ${esc(agency(u.aid).name)}</div><h1>${esc(u.name)}</h1></div>${privateBar('You, your agency and SiteProve administration')}</div>
      <div class="stack" style="max-width:720px">${jobs.map(c => { const p = project(c.project); return `<section class="panel stack"><div class="row spread"><div><b>${esc(c.kind)}</b><div class="small muted">${esc(p.name)}, ${esc(p.area)} · <span class="code">${p.id}</span> · ${esc(c.priority)}</div></div>${caseChip(c.status)}</div>
        <p class="small">${esc(c.instructions || 'Visit and assess')}${c.note ? ' · Report says: "' + esc(c.note) + '"' : ''}</p>
        <div class="row"><a class="btn sm" href="#p-${p.id}">Site record</a><span class="small muted">GPS ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}</span></div>
        ${c.status === 'Agent assigned' ? `<div class="row"><button class="btn primary" data-act="agaccept" data-id="${c.id}">Accept this visit</button><button class="btn" data-act="agdecline" data-id="${c.id}">Cannot go</button></div>` : ''}
        ${c.status === 'Accepted by agent' ? `<h3>Visit report</h3><div class="form-grid"><label class="field" for="vr-s-${c.id}">Severity<select id="vr-s-${c.id}"><option>Low</option><option>Medium</option><option>High</option><option>Danger</option></select></label><label class="field" for="vr-r-${c.id}">Recommendation<select id="vr-r-${c.id}"><option>No action</option><option>Fix and recheck</option><option>Engineer review</option><option>Stop work</option></select></label></div>
          <label class="field" for="vr-f-${c.id}">What you found<textarea id="vr-f-${c.id}" rows="3" placeholder="What you saw, measured and were told"></textarea></label>
          ${U.uploader({ id: 'vr-ph-' + c.id, label: 'Photos at the site', hint: 'Location and time are checked against the site', kind: 'media' })}
          <button class="btn primary" data-act="agreport" data-id="${c.id}">Submit assessment</button>` : ''}
        ${c.assessment ? assessmentHtml(c) : ''}</section>`; }).join('') || '<section class="panel"><p class="muted">No jobs assigned to you.</p></section>'}</div>`;
    return { title: 'My visits', nav: 'portal', html };
  };
  ACT.agaccept = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); step(c, 'Accepted the visit', 'Accepted by agent'); note(c.id + ': agent ' + me().name + ' accepted the visit', c.id); U.toast('Accepted. SiteProve has been told.'); window.BC_APP.render(); };
  ACT.agdecline = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); step(c, 'Agent could not go; back to the agency', 'Sent to agency'); c.agent = ''; note(c.id + ': agent declined; agency to reassign', c.id); window.BC_APP.render(); };
  ACT.agreport = async el => {
    const c = STATE.cases.find(x => x.id === el.dataset.id), p = project(c.project);
    const f = document.getElementById('vr-f-' + c.id).value.trim();
    if (!f) { U.toast('Write what you found.'); return; }
    const files = U.picked('vr-ph-' + c.id);
    let check = 'none';
    if (files[0] && /^image\//.test(files[0].type)) { try { const r = await E.analyse(files[0], { lat: p.lat, lng: p.lng }, STATE.known || []); check = r.verdict; } catch (e) { check = 'review'; } }
    c.assessment = { visited: TODAY, severity: document.getElementById('vr-s-' + c.id).value, rec: document.getElementById('vr-r-' + c.id).value, findings: f, photos: files.length, check };
    U.clearPicked('vr-ph-' + c.id);
    step(c, 'Visited the site and submitted the assessment (' + files.length + ' file(s), photo check ' + check + ')', 'Report submitted');
    note(c.id + ': agent ' + me().name + ' submitted the assessment. Ready for your review.', c.id);
    U.toast('Assessment sent to SiteProve for review.'); window.BC_APP.render();
  };
  // Engineer's part (shown in the professional portal)
  V.engineerCases = function (pid) {
    const list = STATE.cases.filter(c => c.engineer === pid);
    if (!list.length) return '';
    return `<section class="panel"><div class="panel-head"><h2>Site cases sent to me</h2><span class="small muted">From SiteProve after an agent's visit</span></div><ul class="items">${list.map(c => `<li><span><b>${esc(c.kind)}</b> · ${esc(project(c.project).name)} <span class="code small">${c.project}</span><div class="small muted">${c.assessment ? 'Agent: ' + esc(c.assessment.severity) + ', recommends ' + esc(c.assessment.rec.toLowerCase()) : ''}</div></span>${c.status === 'Sent to engineer' ? `<button class="btn sm primary" data-act="engcase" data-id="${c.id}">Give my decision</button>` : caseChip(c.status)}</li>`).join('')}</ul></section>`;
  };
  ACT.engcase = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); U.modal(`<h3>Your decision: ${esc(c.kind)}</h3>${assessmentHtml(c)}<label class="field" for="ed-n">Decision<select id="ed-n"><option>Remove the new work and recast under supervision</option><option>Add props at 1.0 m and recheck before loading</option><option>Safe as built: no further action</option><option>Close the building until repaired</option></select></label><label class="field" for="ed-x">Note<input id="ed-x" type="text"></label><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="engcasego" data-id="${c.id}">Sign decision</button></div>`); };
  ACT.engcasego = el => { const c = STATE.cases.find(x => x.id === el.dataset.id); c.engineerNote = document.getElementById('ed-n').value + (document.getElementById('ed-x').value ? '. ' + document.getElementById('ed-x').value : ''); step(c, 'Engineer\'s decision signed: ' + c.engineerNote, 'Closed'); note(c.id + ': engineer signed a decision. Case closed.', c.id); U.closeModal(); U.toast('Decision signed and added to the site record.'); window.BC_APP.render(); };

  function gate(kind, acc) { return { title: 'Sign in', nav: 'signin', html: `<section class="panel stack" style="max-width:560px"><h1>Sign in needed</h1><p class="muted">This page is for the ${kind}.</p><div class="row"><button class="btn primary" data-act="signas" data-acc="${acc}">Continue as the demo ${kind}</button><a class="btn" href="#signin">Other ways in</a></div></section>` }; }

  // ================= Verification: open an applicant in full =================
  const SEED_DETAIL = {
    s1: { track: 'supplier', type: 'Block yard and concrete', size: 'Small business', name: 'Mohammed Issah', card: 'GHA-71******-3', phone: '+233 24 *** 4410', area: 'Kasoa, Central Region', reg: 'BN-2018-55102 (sample)', tin: 'P00****8812', vat: 'Not VAT registered', members: [{ name: 'Mohammed Issah', role: 'Owner', cert: '' }], products: [{ pid: 'blk-6', maker: 'other' }], docs: { 'Business registration': true, 'Ghana Card': false, 'Shop photo': false, 'GSA product certificate': true } },
    s2: { track: 'vendor', type: 'Specialist team (plumbing)', name: 'Kwabena Asafo', card: 'GHA-72******-1', phone: '+233 20 *** 0912', area: 'Tema and Ashaiman', reg: 'BN-2021-10933 (sample)', licence: 'Trade certificate PL-3310 (sample)', members: [{ name: 'Kwabena Asafo', role: 'Leader, plumber', cert: 'PL-3310 (sample)' }, { name: 'Ato Mensah', role: 'Plumber', cert: '' }, { name: 'Edem Kpodo', role: 'Plumber', cert: '' }, { name: 'Felix Narh', role: 'Apprentice', cert: '' }], docs: { 'Business registration': true, 'Ghana Card': true, 'Selfie': true } },
    s3: { track: 'pro', type: 'Architect', name: 'Arc. Efo Kwame', card: 'GHA-70******-6', phone: '+233 27 *** 3321', area: 'Accra', licence: 'ARC-1190 (sample)', body: 'Architects Registration Council', members: [], docs: { 'Licence certificate': true, 'Ghana Card': true, 'Selfie': true } },
    s4: { track: 'worker', type: 'Plumber', name: 'Akua Mensah', card: 'GHA-73******-2', phone: '+233 55 *** 7781', area: 'Madina', licence: 'Trade certificate (sample)', members: [], docs: { 'Trade certificate': true, 'Ghana Card': true } }
  };
  ACT.sview = (el, ev) => {
    if (ev) ev.preventDefault();
    const s = STATE.signups.find(x => x.id === el.dataset.id), d = s.detail || SEED_DETAIL[s.id] || {};
    const sup = d.track === 'supplier';
    const docs = d.docs || Object.fromEntries((s.docs || []).map(x => [x, true]));
    const needed = sup ? ['Business registration', 'Ghana Card', 'Shop photo'].concat(/Manufacturer|Quarry|Importer/.test(d.type || '') ? ['GSA product certificate'] : []) : d.track === 'pro' ? ['Licence certificate', 'Ghana Card', 'Selfie'] : ['Business registration', 'Ghana Card', 'Selfie'];
    const thumbs = s.thumbs || {};
    const checks = [
      [/^GHA-\d/.test(d.card || '') ? 'good' : 'bad', 'Ghana Card number ' + (d.card ? 'has the right form; checked with the identity service (simulated)' : 'missing')],
      [docs['Selfie'] || docs['Shop photo'] ? 'warn' : 'bad', docs['Selfie'] ? 'Selfie against the Ghana Card photo: a person must compare them' : sup ? (docs['Shop photo'] ? 'Shop photo: its GPS is compared with the address given' : 'No shop photo yet') : 'No selfie'],
      d.licence ? ['good', 'Licence ' + d.licence + ' found with ' + (d.body || 'the issuing body') + ' (simulated)'] : sup ? [d.reg ? 'good' : 'bad', 'Business registration ' + (d.reg || 'number missing') + (d.reg ? ' found with the Office of the Registrar of Companies (simulated)' : '')] : ['warn', 'No licence number given'],
      ...(sup ? [[d.tin ? 'good' : 'bad', 'Tax number ' + (d.tin ? 'given' : 'missing')], ...(d.products || []).map(x => { const m = SD.MAKERS.find(k => k.id === x.maker); return [m && m.cert.status === 'valid' ? 'good' : 'warn', (SD.PRODUCTS.find(p => p.id === x.pid) || {}).name + ': ' + (m ? m.name + (m.cert.status === 'valid' ? ', certified' : ', certificate expired') : 'maker not on SiteProve, certificate needed')]; })] : [])
    ];
    U.drawer(`<div class="small muted">${esc(s.kind)} application · sent ${fmtDate(s.date)}</div><h2>${esc(s.name)}</h2>${chip(s.status === 'Approved' ? 'verified' : s.status === 'Rejected' ? 'failed' : 'pending', s.status)}
      <dl class="small dl">
        <dt>Joining as</dt><dd>${esc(d.type || s.what)}${d.size ? ', ' + esc(d.size) : ''}</dd>
        <dt>Contact person</dt><dd>${esc(d.name || s.name)}</dd><dt>Ghana Card</dt><dd>${esc(d.card || 'Not given')}</dd><dt>Phone</dt><dd>${esc(d.phone || 'Not given')}</dd><dt>Area</dt><dd>${esc(d.area || 'Not given')}</dd>
        ${d.reg ? `<dt>Registration</dt><dd>${esc(d.reg)}</dd>` : ''}${d.tin ? `<dt>Tax number</dt><dd>${esc(d.tin)}</dd>` : ''}${d.vat ? `<dt>VAT</dt><dd>${esc(d.vat)}</dd>` : ''}${d.licence ? `<dt>Licence</dt><dd>${esc(d.licence)}${d.body ? ', ' + esc(d.body) : ''}</dd>` : ''}</dl>
      <h3>Documents</h3><div class="docgrid">${needed.map(k => `<div class="doc ${docs[k] ? 'ok' : 'miss'}">${thumbs[k] ? `<img src="${thumbs[k]}" alt="${esc(k)}">` : `<span class="docicon">${docs[k] ? 'File' : 'Missing'}</span>`}<b>${esc(k)}</b>${docs[k] ? chip('verified', 'Provided') : chip('missing', 'Missing')}</div>`).join('')}</div>
      <h3>Automatic checks</h3><ul class="findings">${checks.map(([sev, t]) => `<li class="${sev}"><i></i><span>${esc(t)}</span></li>`).join('')}</ul>
      ${(d.members || []).length > 1 ? `<h3>Team (${d.members.length})</h3><ul class="items">${d.members.map(m => `<li><span>${esc(m.name)}<div class="small muted">${esc(m.role)}</div></span>${m.cert ? chip('verified', 'Own certificate') : chip('upcoming', 'Under the leader')}</li>`).join('')}</ul>` : ''}
      ${(d.projects || []).length ? `<h3>Projects claimed</h3><p class="small">${d.projects.map(x => esc(x.code) + ' (' + esc(x.role) + ')').join(', ')}. Each owner is asked to confirm.</p>` : ''}
      <h3>Decision</h3><label class="field" for="sv-n">Note to the applicant<input id="sv-n" type="text" placeholder="For example: please upload the Ghana Card front"></label>
      <div class="row"><button class="btn good" data-act="sdecide" data-id="${s.id}" data-s="Approved">Approve</button><button class="btn" data-act="sdecide" data-id="${s.id}" data-s="More needed">Ask for more</button><button class="btn danger" data-act="sdecide" data-id="${s.id}" data-s="Rejected">Reject</button></div>`);
  };
  ACT.sdecide = el => { const s = STATE.signups.find(x => x.id === el.dataset.id), n = (document.getElementById('sv-n') || {}).value || ''; s.status = el.dataset.s; s.note = n; audit(el.dataset.s + ': ' + s.name + (n ? ' ("' + n + '")' : '')); U.closeModal(); U.toast(s.name + ': ' + el.dataset.s.toLowerCase() + '. Told on WhatsApp (simulated).'); window.BC_APP.render(); };

  // ================= Data requests: fee bargaining =================
  function reqs() { (STATE.dataRequests || []).forEach(r => { r.offers = r.offers || [{ by: 'Requester', fee: r.fee, t: r.date }]; }); return STATE.dataRequests || []; }
  if (STATE.dataRequests && !STATE.dataRequests.some(r => r.id === 'r3')) STATE.dataRequests.push({ id: 'r3', who: 'Akosua Owusu (Buyer)', project: 'SP-ACC-0170', what: 'Inspection record and materials invoices', why: 'Buying the house', fee: 150, status: 'Approved by owner', date: '2026-11-20', offers: [{ by: 'Requester', fee: 150, t: '2026-11-20' }, { by: 'SiteProve', fee: 250, t: '2026-11-21' }] });
  const lastOffer = r => r.offers[r.offers.length - 1];
  V.adminRequests = function () {
    return `<p class="small muted">The owner agrees first. Then SiteProve and the requester agree the fee: either side can make an offer until one accepts. Released only after payment.</p><div class="tablewrap"><table><thead><tr><th>From</th><th>Project</th><th>Records</th><th class="n">Latest offer</th><th>Status</th></tr></thead><tbody>
      ${reqs().map(r => { const o = lastOffer(r); return `<tr class="click" data-act="dreqview" data-id="${r.id}" tabindex="0"><td><b>${esc(r.who)}</b><div class="small muted">${esc(r.why)} · ${fmtDate(r.date)}</div></td><td class="code">${r.project}</td><td class="small">${esc(r.what)}</td><td class="n num">GH¢${o.fee}<div class="small muted">by ${esc(o.by)}</div></td><td>${chip(/Released/.test(r.status) ? 'verified' : /Refused/.test(r.status) ? 'failed' : 'pending', r.status)}</td></tr>`; }).join('')}</tbody></table></div>`;
  };
  function dreqDrawer(r, side) {
    const o = lastOffer(r), theirs = side === 'admin' ? o.by === 'Requester' : o.by === 'SiteProve';
    const canBargain = /Approved by owner|Offer/.test(r.status);
    U.drawer(`<div class="small muted">Data request · ${fmtDate(r.date)}</div><h2>${esc(r.what)}</h2>${chip(/Released/.test(r.status) ? 'verified' : /Refused/.test(r.status) ? 'failed' : 'pending', r.status)}
      <p class="small"><b>${esc(r.who)}</b> · ${esc(r.why)} · project <a href="#p-${r.project}" class="code">${r.project}</a></p>
      <h3>Fee offers</h3><ol class="chain">${r.offers.map(x => `<li class="ok"><b>GH¢${x.fee} offered by ${esc(x.by)}</b><span class="small muted">${esc(x.t)}</span></li>`).join('')}</ol>
      ${r.status === 'Waiting for owner consent' && side === 'admin' ? `<div class="row"><button class="btn" data-act="dreqset" data-id="${r.id}" data-s="Approved by owner">Owner agreed (simulated)</button><button class="btn danger" data-act="dreqset" data-id="${r.id}" data-s="Refused">Refuse</button></div>` : ''}
      ${canBargain ? `${theirs ? `<button class="btn good" data-act="dreqaccept" data-id="${r.id}" data-side="${side}">Accept GH¢${o.fee}</button>` : `<p class="small muted">Waiting for ${side === 'admin' ? 'the requester' : 'SiteProve'} to answer your offer.</p>`}
        <div class="row"><input id="dq-f" type="number" min="0" value="${o.fee}" aria-label="Your offer in cedis" style="width:120px"><button class="btn" data-act="dreqoffer" data-id="${r.id}" data-side="${side}">Make an offer</button></div>` : ''}
      ${r.status === 'Fee agreed' && side === 'public' ? `<button class="btn primary" data-act="dreqpay" data-id="${r.id}">Pay GH¢${o.fee} by Mobile Money (simulated)</button>` : ''}
      ${r.status === 'Paid' && side === 'admin' ? `<button class="btn good" data-act="dreqset" data-id="${r.id}" data-s="Released after payment">Release the records</button>` : ''}`);
  }
  ACT.dreqview = (el, ev) => { if (ev) ev.preventDefault(); dreqDrawer(reqs().find(x => x.id === el.dataset.id), el.dataset.side || 'admin'); };
  ACT.dreqset = el => { const r = reqs().find(x => x.id === el.dataset.id); r.status = el.dataset.s; audit('Data request ' + r.project + ': ' + r.status); dreqDrawer(r, 'admin'); window.BC_APP.render(); };
  ACT.dreqoffer = el => { const r = reqs().find(x => x.id === el.dataset.id), side = el.dataset.side, f = +document.getElementById('dq-f').value || 0; if (!f) return; r.offers.push({ by: side === 'admin' ? 'SiteProve' : 'Requester', fee: f, t: stamp() }); r.status = 'Offer: GH¢' + f + ' from ' + (side === 'admin' ? 'SiteProve' : 'requester'); audit('Data request ' + r.project + ': offer GH¢' + f); dreqDrawer(r, side); window.BC_APP.render(); };
  ACT.dreqaccept = el => { const r = reqs().find(x => x.id === el.dataset.id); r.fee = lastOffer(r).fee; r.status = 'Fee agreed'; audit('Data request ' + r.project + ': fee agreed at GH¢' + r.fee); dreqDrawer(r, el.dataset.side); window.BC_APP.render(); };
  ACT.dreqpay = el => { const r = reqs().find(x => x.id === el.dataset.id); r.status = 'Paid'; audit('Data request ' + r.project + ': paid GH¢' + r.fee + ' (simulated)'); U.closeModal(); U.toast('Paid. SiteProve releases the records to you.'); window.BC_APP.render(); };

  // ================= My space for a signed-in member of the public =================
  V.mySpace = function () {
    const u = me();
    if (u.role !== 'public') return gate('member of the public', 'public-owner');
    syncCases();
    const follows = Object.keys(STATE.follows || {}).filter(k => STATE.follows[k]);
    const followed = follows.length ? follows : ['SP-ACC-0170'];
    const myCases = STATE.cases.filter(c => c.by === u.name);
    const myReqs = reqs().filter(r => r.who.startsWith(u.name));
    const buys = (STATE.sales || []).filter(x => x.buyer.name === u.name);
    const html = `<div class="portal-head"><span class="avatar">${esc(u.ini)}</span><div><div class="small muted">My space · ${esc(u.sub)}</div><h1>${esc(u.name)}</h1></div>${privateBar('Only you; SiteProve administration can open it and every view is logged')}</div>
      <div class="kpis"><div class="kpi"><b>${followed.length}</b><span>Projects I follow</span></div><div class="kpi"><b>${myCases.length}</b><span>Reports I sent</span></div><div class="kpi"><b>${myReqs.length}</b><span>Record requests</span></div><div class="kpi"><b>${buys.length}</b><span>Materials invoices</span></div></div>
      <div class="grid g2">
        <section class="panel"><div class="panel-head"><h2>Projects I follow</h2><a class="btn sm" href="#follow">Follow another</a></div><ul class="items">${followed.map(id => { const r = record(project(id)); return `<li data-act="openproject" data-id="${id}" tabindex="0"><span><b>${esc(r.p.name)}</b><div class="small muted">${esc(r.p.area)} · ${esc((r.stages.find(s => s.state === 'current') || {}).name || 'Complete')}</div></span><span>${levelChip(r.sc.level)} <b class="num">${r.sc.pct}%</b></span></li>`; }).join('')}</ul></section>
        <section class="panel"><h2>Reports I sent</h2><p class="small muted">You see each step: sent to inspectors, agent visit, assessment, engineer's decision.</p><ul class="items">${myCases.map(c => `<li><span><b>${esc(c.kind)}</b><div class="small muted">${esc(project(c.project).name)} · ${fmtDate(c.date)} · ${esc(c.steps[c.steps.length - 1].what)}</div></span>${caseChip(c.status)}</li>`).join('') || '<li class="muted small">No reports yet.</li>'}</ul></section>
      </div>
      <section class="panel"><h2>My requests for private records</h2><ul class="items">${myReqs.map(r => { const o = lastOffer(r); return `<li data-act="dreqview" data-id="${r.id}" data-side="public" tabindex="0"><span><b>${esc(r.what)}</b><div class="small muted"><span class="code">${r.project}</span> · latest offer GH¢${o.fee} by ${o.by === 'Requester' ? 'you' : 'SiteProve'}</div></span>${chip(/Released/.test(r.status) ? 'verified' : 'pending', o.by === 'SiteProve' && /Offer|Approved/.test(r.status) ? 'SiteProve made an offer: reply' : r.status)}</li>`; }).join('') || '<li class="muted small">None.</li>'}</ul></section>
      ${V.buyPanel ? V.buyPanel(u.name, true) : ''}`;
    return { title: 'My space', nav: 'portal', html };
  };

  // ================= Team project management for company and team leaders =================
  const RATES = { 'Project manager': 0, 'Lead mason': 180, 'Steel fixer': 160, 'Carpenter, formwork': 160, 'General labour': 110, 'Electrician': 170, 'Apprentice': 90, 'Team leader, electrician': 0 };
  function teamData(v) {
    STATE.teams = STATE.teams || {};
    if (STATE.teams[v.id]) return STATE.teams[v.id];
    const r = seeded(v.id.length * 977);
    const recs = D.PROJECTS.map(record).filter(x => v.pro ? x.p.team.contractor === v.pro : x.p.team.electrician === 'pr-ele-2').slice(0, 4);
    const names = ['Kojo Antwi', 'Abena Sarpong', 'Yaw Mensah', 'Kwaku Owusu', 'Ama Darko', 'Isaac Tetteh', 'Kofi Boateng', 'Akwasi Frimpong', 'Sena Agbo'];
    const workers = v.team.filter(m => !/labourers/.test(m.name)).map(m => ({ name: m.name, role: m.role, cert: m.cert, lead: m.lead }))
      .concat(v.pro ? names.map(n => ({ name: n, role: 'General labour', cert: '' })) : []);
    workers.forEach((w, i) => { w.site = recs[i % Math.max(1, recs.length)] ? recs[i % recs.length].p.id : ''; });
    const days = []; for (let d = new Date(TODAY + 'T12:00:00Z'); days.length < 6; d = new Date(d.getTime() - 864e5)) { if (d.getUTCDay() !== 0) days.unshift(d.toISOString().slice(0, 10)); }
    const att = {}; days.forEach(d => { att[d] = workers.map(() => r() < 0.88 ? 'P' : r() < 0.5 ? 'L' : 'A'); });
    const P = recs[0] ? recs[0].p.id : 'SP-ACC-0151';
    const tasks = [
      { id: 't1', title: 'Book the engineer for the roof anchorage check', project: P, who: workers[0].name, due: '2026-11-22', status: 'todo', bc: true },
      { id: 't2', title: 'Upload roofing sheet delivery photos (INV-12077)', project: P, who: workers[0].name, due: '2026-11-21', status: 'todo', bc: true },
      { id: 't3', title: 'Fix the cable count gap with Circle Electrical (2 coils)', project: P, who: workers[0].name, due: '2026-11-20', status: 'doing', bc: true },
      { id: 't4', title: 'Cast lintels, ground floor', project: recs[1] ? recs[1].p.id : P, who: workers[1] ? workers[1].name : '', due: '2026-11-24', status: 'doing' },
      { id: 't5', title: 'Send cubes to the lab (slab 1)', project: recs[2] ? recs[2].p.id : P, who: workers[2] ? workers[2].name : '', due: '2026-11-18', status: 'done', bc: true },
      { id: 't6', title: 'Order chippings and sand for the next slab', project: recs[1] ? recs[1].p.id : P, who: workers[0].name, due: '2026-11-23', status: 'todo' }
    ];
    const budgets = {}; recs.forEach((x, i) => { budgets[x.p.id] = [420000, 310000, 650000, 280000][i % 4]; });
    return (STATE.teams[v.id] = { recs, workers, days, att, tasks, budgets, log: [] });
  }
  V.team = function () {
    const u = me();
    if (u.role !== 'vendor') return gate('company or team leader', 'ven-solid');
    const v = D.VENDORS.find(x => x.id === u.vid), T = teamData(v), tab = STATE.tmTab || 'overview';
    const today = TODAY, here = T.att[today].filter(x => x === 'P').length;
    const overdue = T.tasks.filter(t => t.status !== 'done' && t.due < today).length;
    const spendOf = pid => (STATE.sales || []).filter(x => x.buyer.name === v.name && x.project === pid).reduce((a, x) => a + H().saleTotal(x), 0);
    const labourOf = pid => T.days.reduce((a, d) => a + T.workers.reduce((b, w, i) => b + (w.site === pid && T.att[d][i] === 'P' ? (RATES[w.role] != null ? RATES[w.role] : 120) : 0), 0), 0);
    let body = '';
    if (tab === 'overview') {
      body = `<div class="kpis"><div class="kpi"><b>${T.recs.length}</b><span>Active projects</span></div><div class="kpi"><b>${here} of ${T.workers.length}</b><span>Workers on site today</span></div><div class="kpi"><b style="color:${overdue ? 'var(--bad)' : 'inherit'}">${overdue}</b><span>Tasks overdue</span></div><div class="kpi"><b>${T.tasks.filter(t => t.status !== 'done').length}</b><span>Tasks open</span></div></div>
        <div class="tablewrap" style="margin-top:14px"><table><thead><tr><th>Project</th><th>Stage</th><th class="n">Certified</th><th class="n">Workers today</th><th class="n">Open tasks</th><th class="n">Spent (materials and labour this week)</th><th>Budget used</th></tr></thead><tbody>
        ${T.recs.map(x => { const sp = spendOf(x.p.id) + labourOf(x.p.id), b = T.budgets[x.p.id] || 1; return `<tr class="click" data-act="openproject" data-id="${x.p.id}" tabindex="0"><td><b>${esc(x.p.name)}</b><div class="small muted">${esc(x.p.area)} · <span class="code">${x.p.id}</span></div></td><td>${esc((x.stages.find(s => s.state === 'current') || {}).name || 'Complete')}</td><td class="n num">${x.sc.pct}%</td><td class="n num">${T.workers.filter((w, i) => w.site === x.p.id && T.att[today][i] === 'P').length}</td><td class="n num">${T.tasks.filter(t => t.project === x.p.id && t.status !== 'done').length}</td><td class="n num">${money(sp)}</td><td><div class="bar" style="width:120px"><i class="${sp / b > 0.9 ? 'b' : 'g'}" style="width:${Math.min(100, 100 * sp / b)}%"></i></div><span class="small muted">${Math.round(100 * sp / b)}% of ${kmoney(b)}</span></td></tr>`; }).join('')}
        </tbody></table></div>`;
    } else if (tab === 'tasks') {
      const col = (k, n) => `<div class="kcol"><h3>${n} <span class="muted small">${T.tasks.filter(t => t.status === k).length}</span></h3>${T.tasks.filter(t => t.status === k).map(t => `<div class="kcard ${t.status !== 'done' && t.due < today ? 'late' : ''}"><b>${esc(t.title)}</b><div class="small muted">${esc(project(t.project).name)} · ${esc(t.who)} · due ${fmtDate(t.due)}</div>${t.bc ? '<span class="chip plain">SiteProve record</span>' : ''}<div class="row">${k !== 'todo' ? `<button class="btn sm" data-act="tmmove" data-id="${t.id}" data-d="-1" aria-label="Move back">Back</button>` : ''}${k !== 'done' ? `<button class="btn sm primary" data-act="tmmove" data-id="${t.id}" data-d="1">${k === 'todo' ? 'Start' : 'Done'}</button>` : ''}</div></div>`).join('')}</div>`;
      body = `<div class="panel-head"><h2>Tasks</h2><button class="btn sm primary" data-act="tmadd">Add a task</button></div><div class="kanban">${col('todo', 'To do')}${col('doing', 'In progress')}${col('done', 'Done')}</div>`;
    } else if (tab === 'workers') {
      body = `<div class="panel-head"><h2>Workers and attendance</h2><span class="small muted">Tap a day to change it: P present, L late, A absent</span></div>
        <div class="tablewrap"><table class="att"><thead><tr><th>Worker</th><th>Site</th>${T.days.map(d => `<th class="n">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d + 'T12:00:00Z').getUTCDay()]}<div class="small muted">${d.slice(8)}</div></th>`).join('')}<th class="n">Days</th></tr></thead><tbody>
        ${T.workers.map((w, i) => `<tr><td><b>${esc(w.name)}</b>${w.lead ? ' <span class="chip plain">Leader</span>' : ''}<div class="small muted">${esc(w.role)} · ${w.cert ? 'certified' : 'under the leader'}</div></td><td><select data-change="tmsite" data-i="${i}" aria-label="Site for ${esc(w.name)}">${T.recs.map(x => `<option value="${x.p.id}" ${w.site === x.p.id ? 'selected' : ''}>${esc(x.p.id)}</option>`).join('')}</select></td>${T.days.map(d => `<td class="n"><button class="att-${T.att[d][i]}" data-act="tmatt" data-d="${d}" data-i="${i}" aria-label="${esc(w.name)} ${d}: ${T.att[d][i]}">${T.att[d][i]}</button></td>`).join('')}<td class="n num">${T.days.filter(d => T.att[d][i] !== 'A').length}</td></tr>`).join('')}
        </tbody></table></div>
        <div style="margin-top:14px">${U.uploader({ id: 'tm-ci', label: 'Morning check-in photo of the crew on site', hint: 'Checked for a live picture taken at the site', kind: 'image', change: 'tmcheckin', multiple: false })}</div><div id="tm-out"></div>`;
    } else if (tab === 'spend') {
      const rows = T.recs.map(x => ({ x, mat: spendOf(x.p.id), lab: labourOf(x.p.id), b: T.budgets[x.p.id] || 0 }));
      body = `<h2>Spending</h2><p class="small muted">Materials from invoices made through SiteProve for your projects, and labour from this week's attendance at sample day rates.</p>
        <div class="tablewrap"><table><thead><tr><th>Project</th><th class="n">Materials</th><th class="n">Labour (this week)</th><th class="n">Budget</th><th class="n">Left</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.x.p.name)}</b><div class="small muted code">${r.x.p.id}</div></td><td class="n num">${money(r.mat)}</td><td class="n num">${money(r.lab)}</td><td class="n num">${money(r.b)}</td><td class="n num"><b style="color:${r.b - r.mat - r.lab < 0 ? 'var(--bad)' : 'inherit'}">${money(r.b - r.mat - r.lab)}</b></td></tr>`).join('')}</tbody></table></div>
        ${V.buyPanel ? V.buyPanel(v.name) : ''}`;
    } else {
      const log = T.log.concat((STATE.audit || []).filter(a => a.who === u.name).map(a => ({ t: a.t, who: a.who, what: a.what })));
      body = `<h2>Audit trail</h2><p class="small muted">Every change by anyone in your company, kept for clients, auditors and disputes.</p><ul class="items">${log.map(a => `<li><span>${esc(a.what)}<div class="small muted">${esc(a.who)}</div></span><span class="small muted num">${esc(a.t)}</span></li>`).join('') || '<li class="muted small">Nothing yet.</li>'}</ul>`;
    }
    const html = `<div class="portal-head"><span class="avatar v">${esc(u.ini)}</span><div><div class="small muted">Team and projects · ${esc(v.kind)}</div><h1>${esc(v.name)}</h1><p class="small"><a href="#portal-vendor">Back to the company portal</a></p></div>${privateBar('The leader sees everything; members see their own tasks; SiteProve administration (logged)')}</div>
      <div class="admin-tabs" role="tablist">${[['overview', 'Projects'], ['tasks', 'Tasks'], ['workers', 'Workers and attendance'], ['spend', 'Spending and buying'], ['log', 'Audit trail']].map(([k, n]) => `<button role="tab" data-act="tmtab" data-k="${k}" aria-pressed="${k === tab}">${n}${k === 'tasks' && overdue ? '<span class="count">' + overdue + '</span>' : ''}</button>`).join('')}</div>
      <section class="panel">${body}</section>`;
    return { title: 'Team and projects', nav: 'portal', html };
  };
  function tlog(what) { const v = D.VENDORS.find(x => x.id === me().vid); teamData(v).log.unshift({ t: stamp(), who: me().name, what }); }
  ACT.tmtab = el => { STATE.tmTab = el.dataset.k; window.BC_APP.render(); };
  ACT.tmmove = el => { const T = teamData(D.VENDORS.find(x => x.id === me().vid)), t = T.tasks.find(x => x.id === el.dataset.id), order = ['todo', 'doing', 'done']; t.status = order[Math.max(0, Math.min(2, order.indexOf(t.status) + +el.dataset.d))]; tlog('Task "' + t.title + '" moved to ' + t.status); window.BC_APP.render(); };
  ACT.tmadd = () => { const T = teamData(D.VENDORS.find(x => x.id === me().vid)); U.modal(`<h3>Add a task</h3><label class="field" for="tk-t">Task<input id="tk-t" type="text"></label><div class="form-grid"><label class="field" for="tk-p">Project<select id="tk-p">${T.recs.map(x => `<option value="${x.p.id}">${esc(x.p.name)} (${x.p.id})</option>`).join('')}</select></label><label class="field" for="tk-w">Who<select id="tk-w">${T.workers.map(w => `<option>${esc(w.name)}</option>`).join('')}</select></label><label class="field" for="tk-d">Due<input id="tk-d" type="date" value="2026-11-25"></label></div><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn primary" data-act="tmaddgo">Add</button></div>`); };
  ACT.tmaddgo = () => { const T = teamData(D.VENDORS.find(x => x.id === me().vid)), t = document.getElementById('tk-t').value.trim(); if (!t) { U.toast('Write the task.'); return; } T.tasks.push({ id: 't' + Date.now(), title: t, project: document.getElementById('tk-p').value, who: document.getElementById('tk-w').value, due: document.getElementById('tk-d').value, status: 'todo' }); tlog('Task added: ' + t); U.closeModal(); window.BC_APP.render(); };
  ACT.tmatt = el => { const T = teamData(D.VENDORS.find(x => x.id === me().vid)), i = +el.dataset.i, d = el.dataset.d, nx = { P: 'L', L: 'A', A: 'P' }; T.att[d][i] = nx[T.att[d][i]]; tlog(T.workers[i].name + ' on ' + d + ': ' + T.att[d][i]); window.BC_APP.render(); };
  CH.tmsite = el => { const T = teamData(D.VENDORS.find(x => x.id === me().vid)); T.workers[+el.dataset.i].site = el.value; tlog(T.workers[+el.dataset.i].name + ' moved to ' + el.value); window.BC_APP.render(); };
  CH.tmcheckin = async el => { const file = (el.files || [])[0]; if (!file) return; const T = teamData(D.VENDORS.find(x => x.id === me().vid)), p = T.recs[0].p; const r = await E.analyse(file, { lat: p.lat, lng: p.lng }, STATE.known || []); const out = document.getElementById('tm-out'); if (out) out.innerHTML = `<ul class="findings">${r.findings.map(x => `<li class="${x.sev}"><i></i><span>${esc(x.text)}</span></li>`).join('')}</ul>`; tlog('Crew check-in photo at ' + p.id + ' (' + r.verdict + ')'); el.value = ''; };

  // ================= Vendors in administration: approve or suspend =================
  ACT.vendset = el => { const s = H().sup(el.dataset.id); s.status = el.dataset.s; audit('Vendor ' + s.name + ': ' + s.status); U.toast(s.name + ': ' + s.status.toLowerCase() + '.'); window.BC_APP.render(); };

  // ================= Payments dashboard =================
  const TYPES = [['Materials purchase', 0.55], ['Inspection fee', 0.1], ['Search plan', 0.1], ['Registration levy', 0.08], ['Remote check', 0.05], ['Data request', 0.04], ['Lab test', 0.08]];
  const METHODS = [['MTN MoMo', 0.52], ['Telecel Cash', 0.16], ['AT Money', 0.07], ['Bank transfer', 0.12], ['Card', 0.06], ['Pay on delivery', 0.07]];
  const STATUSES = [['Successful', 0.91], ['Failed', 0.05], ['Pending', 0.02], ['Refunded', 0.02]];
  const MCOL = { 'MTN MoMo': '#eda100', 'Telecel Cash': '#e34948', 'AT Money': '#2a78d6', 'Bank transfer': '#1baf7a', 'Card': '#6250d6', 'Pay on delivery': '#7b8794' };
  const weighted = (r, list) => { let x = r(); for (const [k, w] of list) { if ((x -= w) <= 0) return k; } return list[0][0]; };
  function payments() {
    if (STATE.tx) { (STATE.sales || []).filter(x => x.paid && !STATE.tx.some(t => t.saleId === x.id)).forEach(x => STATE.tx.unshift({ saleId: x.id, mode: { held: 'Held until delivery', direct: 'Direct to vendor', delivery: 'On delivery', pickup: 'On pickup' }[x.paid.mode] || 'Direct to vendor', id: 'TX-' + x.paid.ref, day: x.paid.date || x.date, time: '12:00', type: 'Materials purchase', method: /MoMo|Telecel|AT/.test(x.paid.method) ? x.paid.method : 'Pay on delivery', status: x.paid.refunded ? 'Refunded' : 'Successful', amount: Math.round(H().saleTotal(x)), fee: 2, payer: x.buyer.role, payee: H().sup(x.sid).name, project: x.project, area: H().sup(x.sid).area, live: true })); return STATE.tx; }
    const r = seeded(4242), out = [], start = new Date(new Date(TODAY + 'T00:00:00Z').getTime() - 29 * 864e5);
    const vendors = SD.SUPPLIERS.filter(s => s.status === 'Verified'), projs = D.PROJECTS.map(p => p.id);
    for (let i = 0; i < 1800; i++) {
      const day = new Date(start.getTime() + Math.floor(Math.pow(r(), 0.85) * 30) * 864e5).toISOString().slice(0, 10);
      const type = weighted(r, TYPES), method = type === 'Materials purchase' ? weighted(r, METHODS) : weighted(r, METHODS.slice(0, 5)), status = weighted(r, STATUSES);
      const v = pick(r, vendors), area = pick(r, D.AREAS).name;
      const amount = type === 'Materials purchase' ? Math.round(300 + Math.pow(r(), 2.2) * 60000) : type === 'Search plan' ? (r() < 0.8 ? 45 : 180) : type === 'Registration levy' ? 150 : type === 'Inspection fee' ? 250 + Math.round(r() * 7) * 50 : type === 'Remote check' ? 600 : type === 'Data request' ? 150 + Math.round(r() * 5) * 50 : 180 + Math.round(r() * 4) * 40;
      const fee = type === 'Materials purchase' ? 2 + Math.round(amount * 0.005) : type === 'Inspection fee' || type === 'Lab test' ? Math.round(amount * 0.1) : amount;
      const mode = type === 'Materials purchase' ? (method === 'Pay on delivery' ? weighted(r, [['On delivery', 0.75], ['On pickup', 0.25]]) : weighted(r, [['Held until delivery', 0.62], ['Direct to vendor', 0.38]])) : 'Direct to SiteProve';
      out.push({ mode, id: 'TX-' + (26100000 + i * 7 + Math.floor(r() * 7)), day, time: String(7 + Math.floor(r() * 12)).padStart(2, '0') + ':' + String(Math.floor(r() * 60)).padStart(2, '0'), type, method, status, amount, fee,
        payer: type === 'Search plan' ? pick(r, ['Engineer', 'Contractor', 'Architect', 'Owner']) : type === 'Materials purchase' ? pick(r, ['Contractor', 'Electrician', 'Plumber', 'Owner']) : pick(r, ['Owner', 'Contractor', 'Developer']),
        payee: type === 'Materials purchase' ? v.name : type === 'Inspection fee' ? 'Panel engineer' : type === 'Lab test' ? 'Materials testing agency (sample)' : 'SiteProve', project: type === 'Search plan' ? '' : pick(r, projs), area,
        reason: status === 'Failed' ? pick(r, ['Payer did not approve the prompt in time', 'Not enough money in the wallet', 'Wrong PIN entered on the phone']) : '' });
    }
    (STATE.sales || []).filter(x => x.paid && x.date >= start.toISOString().slice(0, 10)).forEach(x => out.push({ saleId: x.id, mode: { held: 'Held until delivery', direct: 'Direct to vendor', delivery: 'On delivery', pickup: 'On pickup' }[x.paid.mode] || 'Direct to vendor', id: 'TX-' + x.paid.ref, day: x.date, time: '12:00', type: 'Materials purchase', method: /MoMo|Telecel|AT/.test(x.paid.method) ? x.paid.method : 'Pay on delivery', status: 'Successful', amount: Math.round(H().saleTotal(x)), fee: 2, payer: x.buyer.role, payee: H().sup(x.sid).name, project: x.project, area: H().sup(x.sid).area, live: true }));
    out.sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));
    return (STATE.tx = out);
  }
  STATE.pf = STATE.pf || {};
  function filtered() {
    const f = STATE.pf, q = (STATE.pq || '').toLowerCase(), all = payments(), from = STATE.pperiod === 7 ? new Date(new Date(TODAY + 'T00:00:00Z').getTime() - 6 * 864e5).toISOString().slice(0, 10) : '0';
    return all.filter(t => t.day >= from && (!f.day || t.day === f.day) && (!f.method || t.method === f.method) && (!f.type || t.type === f.type) && (!f.status || t.status === f.status) && (!f.area || t.area === f.area) && (!f.mode || t.mode === f.mode) && (!f.payee || t.payee === f.payee) && (!q || (t.id + ' ' + t.payer + ' ' + t.payee + ' ' + t.project).toLowerCase().includes(q)));
  }
  function group(list, key, val) { const m = {}; list.forEach(t => { m[t[key]] = (m[t[key]] || 0) + (val ? val(t) : 1); }); return Object.entries(m); }
  function colBars(rows, key) {
    const W = 640, Hh = 170, L = 40, B = 22, max = Math.max(...rows.map(r => r[1]), 1), bw = (W - L) / rows.length;
    return `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Volume by day">${[0, 0.5, 1].map(t => `<line x1="${L}" x2="${W}" y1="${Hh - B - (Hh - B - 10) * t}" y2="${Hh - B - (Hh - B - 10) * t}" stroke="rgba(21,33,44,.08)"/><text x="${L - 4}" y="${Hh - B - (Hh - B - 10) * t + 4}" font-size="10" text-anchor="end" fill="#4c5864">${kmoney(max * t).replace('GH¢', '')}</text>`).join('')}
      ${rows.map(([d, v], i) => { const h = (Hh - B - 10) * v / max, on = STATE.pf[key] === d; return `<rect x="${L + i * bw + 1}" y="${Hh - B - h}" width="${Math.max(2, bw - 2)}" height="${Math.max(1, h)}" rx="2" fill="${on ? '#15212c' : '#2a78d6'}" opacity="${STATE.pf[key] && !on ? 0.35 : 1}" data-tip="${esc(fmtDate(d) + ': ' + money(v))}" data-act="payf" data-k="${key}" data-v="${d}" style="cursor:pointer"/>${i % 5 === 0 ? `<text x="${L + i * bw + bw / 2}" y="${Hh - 6}" font-size="10" text-anchor="middle" fill="#4c5864">${d.slice(5)}</text>` : ''}`; }).join('')}</svg>`;
  }
  function clickBars(rows, key, fmt, colors) {
    const W = 520, rowH = 28, Hh = rows.length * rowH + 4, lx = 150, bw = W - lx - 90, max = Math.max(...rows.map(r => r[1]), 1);
    return `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Bar chart">${rows.map(([k, v], i) => { const y = i * rowH + 2, w = Math.max(2, bw * v / max), on = STATE.pf[key] === k; return `<g data-act="payf" data-k="${key}" data-v="${esc(k)}" style="cursor:pointer" opacity="${STATE.pf[key] && !on ? 0.4 : 1}"><text x="${lx - 8}" y="${y + 17}" font-size="12.5" text-anchor="end" fill="#15212c" font-weight="${on ? 700 : 400}">${esc(k)}</text><rect x="${lx}" y="${y + 5}" width="${w}" height="16" rx="4" fill="${colors ? colors[k] || '#2a78d6' : '#2a78d6'}" data-tip="${esc(k + ': ' + fmt(v))}"/><text x="${lx + w + 6}" y="${y + 17}" font-size="12" font-weight="600" fill="#15212c">${fmt(v)}</text></g>`; }).join('')}</svg>`;
  }
  V.paymentsData = () => payments();
  V.adminPayments = function () {
    const all = filtered(), ok = all.filter(t => t.status === 'Successful');
    const vol = ok.reduce((a, t) => a + t.amount, 0), rev = ok.reduce((a, t) => a + t.fee, 0);
    const toSettle = ok.filter(t => t.mode === 'Held until delivery' && t.day >= '2026-11-17').reduce((a, t) => a + t.amount, 0);
    const byMode = group(ok.filter(t => t.type === 'Materials purchase'), 'mode', t => t.amount).sort((a, b) => b[1] - a[1]);
    const refunds = all.filter(t => t.status === 'Refunded').reduce((a, t) => a + t.amount, 0);
    const days = []; for (let d = new Date(new Date(TODAY + 'T00:00:00Z').getTime() - (STATE.pperiod === 7 ? 6 : 29) * 864e5); d <= new Date(TODAY + 'T00:00:00Z'); d = new Date(d.getTime() + 864e5)) days.push(d.toISOString().slice(0, 10));
    const byDay = days.map(d => [d, ok.filter(t => t.day === d).reduce((a, t) => a + t.amount, 0)]);
    const byMethod = group(ok, 'method', t => t.amount).sort((a, b) => b[1] - a[1]);
    const byType = group(ok, 'type', t => t.amount).sort((a, b) => b[1] - a[1]);
    const byStatus = group(all, 'status').sort((a, b) => b[1] - a[1]);
    const byArea = group(ok, 'area', t => t.amount).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const page = STATE.ppage || 0, per = 20, pages = Math.max(1, Math.ceil(all.length / per));
    const f = STATE.pf, active = Object.entries(f).filter(([, v]) => v);
    const settle = group(ok.filter(t => t.type === 'Materials purchase'), 'payee', t => t.amount).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const donut = V.charts && V.charts.donut ? V.charts.donut(byMethod.map(([k, v]) => ({ label: k, value: Math.round(v), color: MCOL[k], act: `data-act="payf" data-k="method" data-v="${esc(k)}" style="cursor:pointer" opacity="${f.method && f.method !== k ? 0.35 : 1}"` })), { size: 200, thick: 30, center: [kmoney(vol).replace('GH¢', ''), 'GH¢ paid'], label: 'Payments by method' }) : '';
    return `<div class="payhead"><div class="tabs" role="group" aria-label="Period"><button data-act="pperiod" data-v="30" aria-pressed="${STATE.pperiod !== 7}">Last 30 days</button><button data-act="pperiod" data-v="7" aria-pressed="${STATE.pperiod === 7}">Last 7 days</button></div>
        <div class="chips">${active.map(([k, v]) => `<button data-act="payf" data-k="${k}" data-v="${esc(v)}" class="on">${esc(k === 'day' ? fmtDate(v) : v)} ✕</button>`).join('')}${active.length ? '<button data-act="payclear">Clear all filters</button>' : '<span class="small muted">Select any bar, slice or row to drill down.</span>'}</div></div>
      <div class="kpis"><div class="kpi" title="${money(vol)}"><b>${kmoney(vol)}</b><span>Paid through SiteProve</span></div><div class="kpi"><b>${all.length.toLocaleString('en-GB')}</b><span>Transactions</span></div><div class="kpi"><b>${all.length ? Math.round(100 * ok.length / all.length) : 0}%</b><span>Successful</span></div><div class="kpi" title="${money(rev)}"><b>${kmoney(rev)}</b><span>SiteProve income</span></div><div class="kpi" title="${money(toSettle)}"><b>${kmoney(toSettle)}</b><span>Held until delivery is confirmed</span></div><div class="kpi" title="${money(refunds)}"><b>${kmoney(refunds)}</b><span>Refunded</span></div></div>
      <div class="charts" style="margin-top:16px">
        <section class="panel w8"><h3>Money in by day</h3><div class="chart">${colBars(byDay, 'day')}</div></section>
        <section class="panel w4"><h3>By payment method</h3><div class="chart">${donut}</div><div class="legend small">${byMethod.map(([k, v]) => `<span><i class="dot" style="background:${MCOL[k]}"></i>${esc(k)} ${Math.round(100 * v / (vol || 1))}%</span>`).join('')}</div></section>
        <section class="panel w6"><h3>By what was paid for</h3><div class="chart">${clickBars(byType, 'type', kmoney)}</div></section>
        <section class="panel w6"><h3>Top areas</h3><div class="chart">${clickBars(byArea, 'area', kmoney)}</div></section>
        <section class="panel w6"><h3>How materials were paid</h3><div class="chart">${clickBars(byMode, 'mode', kmoney, { 'Held until delivery': '#1c5a8c', 'Direct to vendor': '#2a78d6', 'On delivery': '#eda100', 'On pickup': '#7b8794' })}</div><p class="small muted">Held: paid through SiteProve and released when the buyer confirms delivery. Direct: paid straight to an approved vendor. On delivery or pickup: paid in person and recorded by the vendor.</p></section>
        <section class="panel w6"><h3>By status</h3><div class="statlist">${byStatus.map(([k, v]) => `<button data-act="payf" data-k="status" data-v="${esc(k)}" class="${f.status === k ? 'on' : ''}"><span><i class="dot" style="background:${{ Successful: '#2c7a4b', Failed: '#b3261e', Pending: '#d99a06', Refunded: '#7b8794' }[k]}"></i>${esc(k)}</span><b>${v.toLocaleString('en-GB')}</b><em>${Math.round(100 * v / (all.length || 1))}%</em></button>`).join('')}</div><p class="small muted">Failed payments show the reason in each transaction: usually the prompt was not approved in time.</p></section>
        <section class="panel w12"><h3>Vendor payouts</h3><div class="tablewrap"><table><thead><tr><th>Vendor</th><th class="n">Paid in</th><th class="n">SiteProve fees</th><th class="n">To vendor</th><th>Payout</th></tr></thead><tbody>${settle.map(([k, v]) => { const fees = ok.filter(t => t.payee === k && t.type === 'Materials purchase').reduce((a, t) => a + t.fee, 0); return `<tr class="click" data-act="payf" data-k="payee" data-v="${esc(k)}" tabindex="0"><td>${esc(k)}</td><td class="n num">${money(v)}</td><td class="n num">${money(fees)}</td><td class="n num"><b>${money(v - fees)}</b></td><td>${chip('verified', 'Daily, next 06:00')}</td></tr>`; }).join('')}</tbody></table></div></section>
      </div>
      <section class="panel" style="margin-top:16px"><div class="panel-head"><h3>Transactions</h3><div class="row"><input id="pq" type="search" value="${esc(STATE.pq || '')}" placeholder="Search ID, payer, vendor or project" aria-label="Search transactions" data-change="pq" style="width:280px"><button class="btn sm" data-act="paycsv">Download CSV</button></div></div>
        <div class="tablewrap"><table><thead><tr><th>When</th><th>ID</th><th>For</th><th>From → to</th><th>Project</th><th>Method</th><th class="n">Amount</th><th>Status</th></tr></thead><tbody>
        ${all.slice(page * per, page * per + per).map(t => `<tr class="click" data-act="paytx" data-id="${t.id}" tabindex="0"><td class="small nw">${t.day.slice(8)} ${['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+t.day.slice(5, 7)]} · ${t.time}</td><td class="code small nw">${t.id}</td><td class="small">${esc(t.type)}</td><td class="small">${esc(t.payer)} → ${esc(t.payee)}</td><td class="code small nw">${t.project || '-'}</td><td class="small nw">${esc(t.method)}</td><td class="n num nw">${money(t.amount)}</td><td>${chip(t.status === 'Successful' ? 'verified' : t.status === 'Failed' ? 'failed' : 'pending', t.status)}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">No transactions match.</td></tr>'}
        </tbody></table></div>
        <div class="row spread" style="margin-top:8px"><span class="small muted">${all.length.toLocaleString('en-GB')} transactions · page ${page + 1} of ${pages}</span><div class="row"><button class="btn sm" data-act="ppage" data-d="-1" ${page === 0 ? 'disabled' : ''}>Previous</button><button class="btn sm" data-act="ppage" data-d="1" ${page >= pages - 1 ? 'disabled' : ''}>Next</button></div></div>
        <p class="small muted">Prototype: 1,800 sample transactions plus the payments made in this demo. In the live system the same views read totals from the payments database, so they stay fast with millions of users.</p></section>`;
  };
  ACT.payf = (el, ev) => { if (ev) ev.preventDefault(); const k = el.dataset.k, v = el.dataset.v; STATE.pf[k] = STATE.pf[k] === v ? '' : v; STATE.ppage = 0; window.BC_APP.render(); };
  ACT.payclear = () => { STATE.pf = {}; STATE.pq = ''; STATE.ppage = 0; window.BC_APP.render(); };
  ACT.pperiod = el => { STATE.pperiod = +el.dataset.v; STATE.pf.day = ''; STATE.ppage = 0; window.BC_APP.render(); };
  ACT.ppage = el => { STATE.ppage = Math.max(0, (STATE.ppage || 0) + +el.dataset.d); window.BC_APP.render(); };
  CH.pq = el => { STATE.pq = el.value; STATE.ppage = 0; window.BC_APP.render(); };
  ACT.paytx = el => {
    const t = payments().find(x => x.id === el.dataset.id);
    const steps = [[t.day + ' ' + t.time, 'Payment started by ' + t.payer], [t.day + ' ' + t.time, t.method === 'Pay on delivery' ? 'Driver sent the prompt on site' : t.method === 'Bank transfer' ? 'Bank transfer reference issued' : 'Prompt sent to the payer\'s phone']];
    if (t.status === 'Failed') steps.push([t.day, 'Failed: ' + t.reason]); else if (t.status === 'Pending') steps.push([t.day, 'Waiting for the payer to approve']); else { steps.push([t.day, 'Approved; money received']); if (t.mode === 'Held until delivery' && t.day >= '2026-11-17') steps.push([t.day, 'Held by SiteProve until the buyer confirms delivery']); else if (t.payee !== 'SiteProve') steps.push([t.day, (t.mode === 'Held until delivery' ? 'Delivery confirmed; paid out to ' : 'Paid to ') + t.payee + ': ' + money(t.amount - t.fee) + ' after a ' + money(t.fee) + ' fee']); if (t.status === 'Refunded') steps.push([t.day, 'Refunded to the payer']); }
    U.drawer(`<div class="small muted">Transaction</div><h2 class="code">${t.id}</h2>${chip(t.status === 'Successful' ? 'verified' : t.status === 'Failed' ? 'failed' : 'pending', t.status)}
      <dl class="small dl"><dt>Amount</dt><dd><b>${money(t.amount)}</b></dd><dt>For</dt><dd>${esc(t.type)}</dd><dt>From</dt><dd>${esc(t.payer)}</dd><dt>To</dt><dd>${esc(t.payee)}</dd><dt>Method</dt><dd>${esc(t.method)}</dd><dt>How</dt><dd>${esc(t.mode || '')}</dd><dt>SiteProve fee</dt><dd>${money(t.fee)}</dd><dt>Project</dt><dd>${t.project ? `<a href="#p-${t.project}">${t.project}</a>` : '-'}</dd><dt>Area</dt><dd>${esc(t.area)}</dd></dl>
      <h3>What happened</h3><ol class="chain">${steps.map(([w, s]) => `<li class="ok"><b>${esc(s)}</b><span class="small muted">${esc(w)}</span></li>`).join('')}</ol>
      ${t.status === 'Successful' ? `<div class="row"><button class="btn" data-act="payrefund" data-id="${t.id}">Refund (asks to confirm)</button><button class="btn" data-act="paydispute" data-id="${t.id}">Mark as disputed</button></div>` : ''}`);
  };
  ACT.payrefund = el => { const t = payments().find(x => x.id === el.dataset.id); U.modal(`<h3>Refund ${money(t.amount)}?</h3><p class="small">To ${esc(t.payer)} by ${esc(t.method)}. In the live system the payment provider sends the money back; it cannot be undone. Simulated here.</p><div class="row spread"><button class="btn" data-act="closemodal">Cancel</button><button class="btn danger" data-act="payrefundgo" data-id="${t.id}">Refund</button></div>`); };
  ACT.payrefundgo = el => { const t = payments().find(x => x.id === el.dataset.id); t.status = 'Refunded'; audit('Refund on ' + t.id + ' (' + money(t.amount) + ', simulated)'); U.closeModal(); window.BC_APP.render(); };
  ACT.paydispute = el => { const t = payments().find(x => x.id === el.dataset.id); t.status = 'Pending'; t.reason = 'Disputed'; audit('Transaction ' + t.id + ' marked as disputed'); U.closeModal(); U.toast('Marked as disputed. The payout is held.'); window.BC_APP.render(); };
  ACT.paycsv = () => {
    const rows = [['id', 'date', 'time', 'type', 'payer', 'payee', 'project', 'method', 'amount', 'fee', 'status']].concat(filtered().map(t => [t.id, t.day, t.time, t.type, t.payer, t.payee, t.project, t.method, t.amount, t.fee, t.status]));
    const csv = rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n');
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'siteprove-transactions.csv'; document.body.appendChild(a); a.click(); a.remove(); U.toast('CSV with ' + (rows.length - 1) + ' transactions downloaded.'); } catch (e) { U.toast('Download is not allowed in this view.'); }
  };

  // Admin tab overrides used by the admin console
  V.adminOverride = {
    reports: () => V.adminReports(),
    requests: () => V.adminRequests(),
    money: () => V.adminPayments(),
    agencies: () => V.adminAgencies()
  };
  V.syncCases = syncCases;
})();
