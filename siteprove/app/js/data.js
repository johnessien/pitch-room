/* SiteProve prototype: sample data.
   Every person, company, brand, registration number, plot and amount here is an example.
   Brand names are invented so no real company is described. */
(function () {
  'use strict';

  // Scoring categories and their share of the certification score (draft rules, to agree with engineers).
  const CATEGORIES = {
    insp: { name: 'Stage inspections signed by a registered engineer', weight: 35 },
    struct: { name: 'Structural materials and tests', weight: 30 },
    elec: { name: 'Electrical work and materials', weight: 10 },
    other: { name: 'Roofing, plumbing and fire safety', weight: 5 },
    plan: { name: 'Plans, permit and revisions', weight: 10 },
    integrity: { name: 'Evidence integrity (live photos, invoices match)', weight: 10 }
  };

  // Stage template for a reinforced concrete building. Upper slab stages repeat per floor.
  function stageTemplate(floors) {
    const s = [];
    s.push({ id: 'site', name: 'Site and setting out', level: 'Site', items: [
      { id: 'permit', kind: 'document', cat: 'plan', name: 'Building permit on file', critical: true },
      { id: 'drawings', kind: 'document', cat: 'plan', name: 'Approved architectural and structural drawings uploaded', critical: true },
      { id: 'soil', kind: 'document', cat: 'struct', name: floors > 1 ? 'Soil investigation report (required for 2 or more storeys)' : 'Soil check by engineer', critical: floors > 1 },
      { id: 'setout', kind: 'inspection', cat: 'insp', name: 'Setting out checked against the site plan' }
    ]});
    s.push({ id: 'found', name: 'Foundation', level: 'Foundation', items: [
      { id: 'excav', kind: 'inspection', cat: 'insp', name: 'Excavation depth and base checked' },
      { id: 'f-rebar', kind: 'inspection', cat: 'insp', name: 'Foundation rebar: size, spacing, cover and laps, before pour', critical: true },
      { id: 'f-rods', kind: 'material', cat: 'struct', name: 'Iron rods: invoice, delivery photos, weigh check', critical: true },
      { id: 'f-cement', kind: 'material', cat: 'struct', name: 'Cement: brand, batch, expiry date, invoice' },
      { id: 'f-cubes', kind: 'test', cat: 'struct', name: 'Concrete cubes: 7 and 28 day strength', critical: true },
      { id: 'dpc', kind: 'inspection', cat: 'insp', name: 'Damp-proof course' }
    ]});
    s.push({ id: 'gf', name: 'Ground floor columns and walls', level: 'Ground floor', items: [
      { id: 'gf-rebar', kind: 'inspection', cat: 'insp', name: 'Column rebar before pour', critical: true },
      { id: 'gf-blocks', kind: 'material', cat: 'struct', name: 'Sandcrete blocks: supplier and strength test' },
      { id: 'gf-cubes', kind: 'test', cat: 'struct', name: 'Concrete cubes: columns' }
    ]});
    for (let k = 1; k < floors; k++) {
      const n = ordinal(k);
      s.push({ id: 'slab' + k, name: n + ' floor slab and frame', level: n + ' floor', items: [
        { id: 'slab' + k + '-props', kind: 'inspection', cat: 'insp', name: 'Formwork and props checked before pour', critical: true },
        { id: 'slab' + k + '-rebar', kind: 'inspection', cat: 'insp', name: 'Slab and beam rebar before pour', critical: true },
        { id: 'slab' + k + '-rods', kind: 'material', cat: 'struct', name: 'Iron rods for this floor: invoice, photos, weigh check' },
        { id: 'slab' + k + '-cubes', kind: 'test', cat: 'struct', name: 'Concrete cubes: slab and beams', critical: true },
        { id: 'slab' + k + '-strike', kind: 'inspection', cat: 'insp', name: 'Formwork removal date approved by engineer' }
      ]});
    }
    s.push({ id: 'roof', name: 'Roof', level: 'Roof', items: [
      { id: 'roof-struct', kind: 'inspection', cat: 'insp', name: 'Roof structure and anchorage against wind' },
      { id: 'roof-mat', kind: 'material', cat: 'other', name: 'Roofing sheets and trusses: supplier and invoice' }
    ]});
    s.push({ id: 'elec', name: 'Electrical first fix', level: 'Services', items: [
      { id: 'el-pro', kind: 'document', cat: 'elec', name: 'Licensed electrical wiring professional assigned', critical: true },
      { id: 'el-cable', kind: 'material', cat: 'elec', name: 'Cable: brand, size, standards mark, invoice, bundle photos' },
      { id: 'el-video', kind: 'inspection', cat: 'elec', name: 'Wiring video before plastering' },
      { id: 'el-test', kind: 'test', cat: 'elec', name: 'Earthing and insulation resistance test' }
    ]});
    s.push({ id: 'plumb', name: 'Plumbing first fix', level: 'Services', items: [
      { id: 'pl-mat', kind: 'material', cat: 'other', name: 'Pipes and fittings: supplier and invoice' },
      { id: 'pl-test', kind: 'test', cat: 'other', name: 'Pressure test of water lines' }
    ]});
    s.push({ id: 'done', name: 'Finishes and completion', level: 'Completion', items: [
      { id: 'final', kind: 'inspection', cat: 'insp', name: 'Final structural inspection', critical: true },
      { id: 'asbuilt', kind: 'document', cat: 'plan', name: 'As-built matches the approved plan and revisions', critical: true },
      { id: 'fire', kind: 'document', cat: 'other', name: 'Fire safety certificate' },
      { id: 'habit', kind: 'document', cat: 'plan', name: 'Certificate of Completion for Habitation from the assembly' }
    ]});
    return s;
  }

  function ordinal(k) { return ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'][k - 1] || (k + 'th'); }

  const PROS = [
    { id: 'pr-arc-1', role: 'Architect', name: 'Ama Owusu-Ansah', firm: 'Ridgeline Studio', reg: 'ARC-A-0417', body: 'Architects Registration Council', area: 'Accra', phone: '+233 20 000 0417' },
    { id: 'pr-arc-2', role: 'Architect', name: 'Kwabena Darko', firm: 'Darko Design Office', reg: 'ARC-A-0688', body: 'Architects Registration Council', area: 'Tema', phone: '+233 24 000 0688' },
    { id: 'pr-eng-1', role: 'Structural engineer', name: 'Ing. Efua Mensah', firm: 'Mensah Structures', reg: 'GHIE-M-2231', body: 'Ghana Institution of Engineering', area: 'Accra', phone: '+233 20 000 2231' },
    { id: 'pr-eng-2', role: 'Structural engineer', name: 'Ing. Yaw Boateng', firm: 'Boateng Consult', reg: 'GHIE-M-1874', body: 'Ghana Institution of Engineering', area: 'Kumasi', phone: '+233 24 000 1874' },
    { id: 'pr-eng-3', role: 'Structural engineer', name: 'Ing. Selorm Agbeko', firm: 'Agbeko and Partners', reg: 'GHIE-M-2560', body: 'Ghana Institution of Engineering', area: 'Accra', phone: '+233 27 000 2560' },
    { id: 'pr-ele-1', role: 'Electrician', name: 'Kofi Asante', firm: 'Brightline Electrical', reg: 'EWP-D-10582', body: 'Energy Commission (wiring professionals)', area: 'Accra', phone: '+233 20 001 0582' },
    { id: 'pr-ele-2', role: 'Electrician', name: 'Abena Tetteh', firm: 'Self-employed', reg: 'EWP-C-07741', body: 'Energy Commission (wiring professionals)', area: 'Madina', phone: '+233 24 000 7741' },
    { id: 'pr-con-1', role: 'Contractor', name: 'Solid Rock Builders Ltd', firm: 'Solid Rock Builders Ltd', reg: 'CON-D1-3302', body: 'Contractor register (sample)', area: 'Accra', phone: '+233 30 000 3302' },
    { id: 'pr-con-2', role: 'Contractor', name: 'Harbour Line Construction', firm: 'Harbour Line Construction', reg: 'CON-D2-4418', body: 'Contractor register (sample)', area: 'Tema', phone: '+233 30 000 4418' },
    { id: 'pr-con-3', role: 'Contractor', name: 'Nyame Bekyere Works', firm: 'Nyame Bekyere Works', reg: 'CON-D3-5120', body: 'Contractor register (sample)', area: 'Madina', phone: '+233 24 000 5120' },
    { id: 'pr-sur-1', role: 'Quantity surveyor', name: 'Nana Adjei', firm: 'Adjei Cost Consult', reg: 'GHIS-QS-0912', body: 'Ghana Institution of Surveyors', area: 'Accra', phone: '+233 20 000 0912' }
  ];

  // Projects. Locations are approximate area points around Accra, for the sample only.
  const PROJECTS = [
    { id: 'SP-ACC-0151', name: 'Two-storey house', type: 'Residential', area: 'East Legon Hills, Accra', lat: 5.6912, lng: -0.1021, floors: 2, start: '2026-02-09', stageNow: 'roof', permit: 'LEKMA-BP-2026-0193', owner: 'Private owner (abroad)',
      team: { contractor: 'pr-con-1', architect: 'pr-arc-1', engineer: 'pr-eng-1', electrician: 'pr-ele-1', surveyor: 'pr-sur-1' }, workers: 14, profile: 'hand' },
    { id: 'SP-ACC-0142', name: 'Four-storey apartments', type: 'Apartments', area: 'East Legon, Accra', lat: 5.6362, lng: -0.1588, floors: 4, start: '2025-08-18', stageNow: 'done', permit: 'AMA-BP-2025-0871', owner: 'Estate developer',
      team: { contractor: 'pr-con-3', architect: 'pr-arc-2', engineer: 'pr-eng-3', electrician: null, surveyor: null }, workers: 31, q: 0.34, nearDone: true },
    { id: 'SP-ACC-0137', name: 'Church auditorium', type: 'Church', area: 'Adenta, Accra', lat: 5.7078, lng: -0.1641, floors: 2, start: '2025-03-03', stageNow: 'complete', permit: 'ADMA-BP-2025-0112', owner: 'Church trustees',
      team: { contractor: 'pr-con-2', architect: 'pr-arc-1', engineer: 'pr-eng-2', electrician: 'pr-ele-2', surveyor: 'pr-sur-1' }, workers: 0, q: 1, certificate: 'SPC-2026-00031', completed: '2026-09-28' },
    { id: 'SP-ACC-0160', name: 'Student hostel', type: 'Hostel', area: 'Madina, Accra', lat: 5.6829, lng: -0.1658, floors: 3, start: '2026-03-30', stageNow: 'slab2', permit: 'LANMMA-BP-2026-0074', owner: 'Private investor',
      team: { contractor: 'pr-con-3', architect: 'pr-arc-2', engineer: null, electrician: null, surveyor: null }, workers: 22, q: 0.18, flag: 'Rebar weigh check failed: 16 mm rods weighed as 14.6 mm' },
    { id: 'SP-TEM-0181', name: 'Prayer centre auditorium', type: 'Church', area: 'Ashaiman, Tema', lat: 5.6941, lng: -0.0318, floors: 2, start: '2025-06-16', stageNow: 'complete', permit: 'ASHMA-BP-2025-0207', owner: 'Ministry trustees',
      team: { contractor: 'pr-con-3', architect: null, engineer: null, electrician: null, surveyor: null }, workers: 0, q: 0.16, completed: '2025-12-14', flag: 'In use before its checks: roof truss and columns never inspected' },
    { id: 'SP-ACC-0166', name: 'Shops and offices', type: 'Commercial', area: 'Spintex Road, Accra', lat: 5.6317, lng: -0.1102, floors: 3, start: '2026-01-12', stageNow: 'elec', permit: 'LEKMA-BP-2025-1140', owner: 'Family business',
      team: { contractor: 'pr-con-2', architect: 'pr-arc-2', engineer: 'pr-eng-2', electrician: 'pr-ele-2', surveyor: null }, workers: 18, q: 0.62 },
    { id: 'SP-ACC-0170', name: 'Three-bedroom house', type: 'Residential', area: 'Adjiringanor, Accra', lat: 5.6468, lng: -0.1329, floors: 1, start: '2026-10-05', stageNow: 'found', permit: 'ADMA-BP-2026-0410', owner: 'Private owner',
      team: { contractor: 'pr-con-1', architect: 'pr-arc-1', engineer: 'pr-eng-3', electrician: null, surveyor: null }, workers: 9, q: 1 },
    { id: 'SP-ACC-0158', name: 'Primary school block', type: 'School', area: 'Ashaley Botwe, Accra', lat: 5.6851, lng: -0.1391, floors: 2, start: '2026-04-20', stageNow: 'slab1', permit: 'ADMA-BP-2026-0188', owner: 'School board',
      team: { contractor: 'pr-con-2', architect: 'pr-arc-1', engineer: 'pr-eng-1', electrician: null, surveyor: null }, workers: 16, q: 0.8 },
    { id: 'SP-TEM-0049', name: 'Warehouse', type: 'Industrial', area: 'Klagon, Tema', lat: 5.6627, lng: -0.0549, floors: 1, start: '2026-05-11', stageNow: 'roof', permit: 'TMA-BP-2026-0233', owner: 'Logistics company',
      team: { contractor: 'pr-con-2', architect: 'pr-arc-2', engineer: 'pr-eng-2', electrician: null, surveyor: null }, workers: 12, q: 0.55 }
  ];

  // Hand-built record for the main project (the one the site team works on).
  const HAND = {
    'SP-ACC-0151': {
      permit: { s: 'verified', by: 'Assembly permit register (simulated)', date: '2026-01-20' },
      drawings: { s: 'verified', by: 'Ama Owusu-Ansah, ARC-A-0417', date: '2026-01-22' },
      soil: { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-02-02', note: 'Lateritic soil, allowable bearing 150 kN/m2 reported by lab' },
      setout: { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-02-11' },
      excav: { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-02-19' },
      'f-rebar': { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-02-26', note: '50 mm cover blocks in place, laps 40 x bar size' },
      'f-rods': { s: 'verified', by: 'Weigh check passed, invoice matched', date: '2026-02-23', mat: 'm1' },
      'f-cement': { s: 'verified', by: 'Batch and expiry photographed, invoice matched', date: '2026-02-23', mat: 'm2' },
      'f-cubes': { s: 'verified', by: 'Ghana Standards Authority civil lab (sample)', date: '2026-03-30', note: '28 day: 27.4 MPa against C25 target', lab: 'c1' },
      dpc: { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-03-06' },
      'gf-rebar': { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-04-02' },
      'gf-blocks': { s: 'pending', by: 'Block test sent to lab', date: '2026-11-10', note: 'Waiting for lab result', lab: 'c4' },
      'gf-cubes': { s: 'verified', by: 'CSIR-BRRI (sample)', date: '2026-05-06', note: '28 day: 26.1 MPa against C25 target', lab: 'c2' },
      'slab1-props': { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-06-15', note: 'Props at 900 mm centres, bracing added on request' },
      'slab1-rebar': { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-06-16' },
      'slab1-rods': { s: 'verified', by: 'Weigh check passed, invoice matched', date: '2026-06-08', mat: 'm3' },
      'slab1-cubes': { s: 'pending', by: 'Sent to lab 13 Nov', date: '2026-11-13', note: 'Retest after first set was damaged in transport', lab: 'c3' },
      'slab1-strike': { s: 'verified', by: 'Ing. Efua Mensah, GHIE-M-2231', date: '2026-07-14', note: 'Props kept 28 days' },
      'roof-struct': { s: 'missing' },
      'roof-mat': { s: 'pending', by: 'Invoice uploaded, photos awaiting review', date: '2026-11-18', mat: 'm5' },
      'el-pro': { s: 'verified', by: 'Kofi Asante, EWP-D-10582 (simulated check)', date: '2026-09-01' },
      'el-cable': { s: 'pending', by: 'AI flagged a quantity gap: invoice 10 coils, photo shows 8', date: '2026-11-17', mat: 'm4' },
      'el-video': { s: 'missing' },
      'el-test': { s: 'upcoming' }
    }
  };

  // Material deliveries for the main project.
  const MATERIALS = [
    { id: 'm1', project: 'SP-ACC-0151', stage: 'found', cat: 'Iron rods', brand: 'Volta Steel (sample brand)', spec: 'Y12 and Y16, high yield', qty: '1.8 t (Y12 1.1 t, Y16 0.7 t)', supplier: 'Kpone Building Supplies (sample)', invoice: 'INV-55120', invoiceQty: '1.8 t', photos: 4, checks: { live: 'pass', invoice: 'match', ai: 'Bundles tagged Y12 and Y16 visible; count matches invoice', weigh: 'Y12: 0.881 kg per m (11.95 mm), pass' }, status: 'verified', cert: 'Standards mark seen on tags; batch code checked (simulated)' },
    { id: 'm2', project: 'SP-ACC-0151', stage: 'found', cat: 'Cement', brand: 'Coastline Cement 42.5R (sample brand)', spec: '50 kg bags, batch CC-2602-118', qty: '160 bags', supplier: 'Kpone Building Supplies (sample)', invoice: 'INV-55121', invoiceQty: '160 bags', photos: 3, checks: { live: 'pass', invoice: 'match', ai: 'Bag print shows batch and date; within shelf life', weigh: null }, status: 'verified', cert: 'Bag batch and manufacture date within 3 months' },
    { id: 'm3', project: 'SP-ACC-0151', stage: 'slab1', cat: 'Iron rods', brand: 'Volta Steel (sample brand)', spec: 'Y12 and Y10', qty: '2.2 t', supplier: 'Tema Steel Depot (sample)', invoice: 'INV-88342', invoiceQty: '2.2 t', photos: 5, checks: { live: 'pass', invoice: 'match', ai: 'Size tags visible on all bundles', weigh: 'Y12: 0.874 kg per m (11.86 mm), pass' }, status: 'verified', cert: 'Standards mark seen; scratch code verified (simulated)' },
    { id: 'm4', project: 'SP-ACC-0151', stage: 'elec', cat: 'Electrical cable', brand: 'Akoma Cables (sample brand)', spec: '2.5 mm2 and 1.5 mm2 single core, 100 m coils', qty: '10 coils', supplier: 'Circle Electrical Mart (sample)', invoice: 'INV-30915', invoiceQty: '10 coils', photos: 2, checks: { live: 'pass', invoice: 'gap', ai: 'Photo shows 8 coils, invoice lists 10. Brand print readable on 6 coils', weigh: null }, status: 'pending', cert: 'Waiting: photo of the remaining 2 coils or a corrected invoice' },
    { id: 'm5', project: 'SP-ACC-0151', stage: 'roof', cat: 'Roofing sheets', brand: 'Harmattan Roofing (sample brand)', spec: '0.45 mm aluminium, long span', qty: '96 sheets', supplier: 'Achimota Roofing Centre (sample)', invoice: 'INV-12077', invoiceQty: '96 sheets', photos: 0, checks: { live: 'none', invoice: 'uploaded', ai: null, weigh: null }, status: 'pending', cert: 'Photos not yet uploaded' }
  ];

  // Concrete and block samples at labs. Turnaround from the GSA testing page: 21, 10 or 5 working days.
  const LAB = [
    { id: 'c1', project: 'SP-ACC-0151', label: 'CUBE-0151-F1', element: 'Foundation pour', cast: '2026-02-27', lab: 'Ghana Standards Authority civil lab', service: 'Normal', sent: '2026-02-27', target: 25, result: 27.4, age: 28 },
    { id: 'c2', project: 'SP-ACC-0151', label: 'CUBE-0151-C1', element: 'Ground floor columns', cast: '2026-04-06', lab: 'CSIR-BRRI', service: 'Urgent', sent: '2026-04-06', target: 25, result: 26.1, age: 28 },
    { id: 'c3', project: 'SP-ACC-0151', label: 'CUBE-0151-S1R', element: 'First floor slab (retest cores)', cast: '2026-11-13', lab: 'Ghana Standards Authority civil lab', service: 'Normal', sent: '2026-11-13', target: 25, result: null, age: null },
    { id: 'c4', project: 'SP-ACC-0151', label: 'BLOCK-0151-GF', element: 'Sandcrete blocks, ground floor', cast: '2026-11-10', lab: 'CSIR-BRRI', service: 'Express', sent: '2026-11-10', target: 2.8, result: null, age: null, unit: 'N/mm2' }
  ];

  const WEIGH = [
    { date: '2026-02-23', size: 12, length: 1.0, mass: 0.881, by: 'Site agent, checked by Ing. Efua Mensah' },
    { date: '2026-02-23', size: 16, length: 1.0, mass: 1.561, by: 'Site agent, checked by Ing. Efua Mensah' },
    { date: '2026-06-08', size: 12, length: 1.0, mass: 0.874, by: 'Site agent' }
  ];

  const PLANS = [
    { v: 1, date: '2026-01-12', title: 'Permit drawings', by: 'Ama Owusu-Ansah (architect)', status: 'Approved by assembly', reason: 'Original approved design', changes: [] },
    { v: 2, date: '2026-04-03', title: 'Kitchen moved, window widened', by: 'Ama Owusu-Ansah (architect)', status: 'Approved by architect and structural engineer', reason: 'Site meeting 1 April with owner (video call) and contractor', changes: ['kitchen', 'w3'] },
    { v: 3, date: '2026-11-12', title: 'Roof terrace above bedroom 1', by: 'Owner request', status: 'Waiting: structural check and permit amendment', reason: 'Owner asked for a terrace. Adds load to the first floor slab', changes: ['terrace'], pending: true }
  ];

  const WORKERS = [
    { trade: 'Masons', n: 5 }, { trade: 'Steel fixers', n: 3 }, { trade: 'Carpenters', n: 3 }, { trade: 'Labourers', n: 2 }, { trade: 'Electrician', n: 1 }
  ];
  const HEADCOUNT = [11, 12, 14, 13, 9, 0, 0, 14, 15, 14, 16, 13, 0, 14]; // last 14 days, 0 = no work (Sundays, rain)
  const ARTISANS = [
    { name: 'Kwame A.', trade: 'Mason (lead)', card: 'GHA-71xxxx-3', cert: 'Artisan record started' },
    { name: 'Yaw D.', trade: 'Steel fixer', card: 'GHA-72xxxx-8', cert: 'Artisan record started' },
    { name: 'Esi K.', trade: 'Carpenter (formwork)', card: 'GHA-71xxxx-1', cert: 'Artisan record started' },
    { name: 'Kofi Asante', trade: 'Electrician', card: 'GHA-70xxxx-5', cert: 'EWP-D-10582 (simulated check)' }
  ];

  const REMOTE = [
    { project: 'SP-ACC-0142', kind: 'Drone survey', status: 'Proposed', note: 'Near completion and under 50% certified' },
    { project: 'SP-ACC-0160', kind: 'Agent visit', status: 'Booked 24 Nov', note: 'Failed rebar weigh check on second floor' }
  ];



  // Neighbourhood points read from the street map and checked against TomTom geocoding.
  const AREAS = [
    { name: 'East Legon', lat: 5.6342, lng: -0.1650 }, { name: 'Adenta', lat: 5.7055, lng: -0.1683 },
    { name: 'Madina', lat: 5.6800, lng: -0.1670 }, { name: 'Ashaley Botwe', lat: 5.6865, lng: -0.1372 },
    { name: 'Oyarifa', lat: 5.7441, lng: -0.1768 }, { name: 'East Legon Hills', lat: 5.6931, lng: -0.1005 },
    { name: 'Spintex', lat: 5.6299, lng: -0.0919 }, { name: 'Sakumono', lat: 5.6143, lng: -0.0478 },
    { name: 'Nungua', lat: 5.6108, lng: -0.0739 }, { name: 'Klagon', lat: 5.6637, lng: -0.0534 },
    { name: 'Ashaiman', lat: 5.6968, lng: -0.0250 }, { name: 'Katamanso', lat: 5.7491, lng: -0.0830 },
    { name: 'Trasacco Valley', lat: 5.6578, lng: -0.1124 }, { name: 'Frafraha', lat: 5.7174, lng: -0.1590 },
    { name: 'Airport Residential', lat: 5.6055, lng: -0.1833 }, { name: 'Ogbojo', lat: 5.6785, lng: -0.1490 }
  ];
  // Extra generated sample projects so the map and analytics have enough to show.
  (function addSamples() {
    const types = [['Three-bedroom house', 'Residential', 1], ['Four-bedroom house', 'Residential', 2], ['Townhouses, 6 units', 'Residential', 2], ['Apartment block', 'Apartments', 4], ['Church hall', 'Church', 2], ['Shops with flats above', 'Commercial', 3], ['Warehouse', 'Industrial', 1], ['Clinic', 'Health', 2], ['Hostel', 'Hostel', 3], ['Office block', 'Commercial', 4]];
    const stages = ['found', 'gf', 'slab1', 'roof', 'elec', 'done', 'complete'];
    const cons = ['pr-con-1', 'pr-con-2', 'pr-con-3', 'pr-con-2', 'pr-con-1'];
    const arcs = ['pr-arc-1', 'pr-arc-2'];
    const engs = ['pr-eng-1', 'pr-eng-2', 'pr-eng-3', null];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 28; i++) {
      const a = AREAS[i % AREAS.length];
      const t = types[Math.floor(rnd() * types.length)];
      let st = stages[Math.floor(rnd() * stages.length)];
      if (t[2] < 2 && /slab/.test(st)) st = 'roof';
      const q = Math.round((0.15 + rnd() * 0.85) * 100) / 100;
      const m = 1 + Math.floor(rnd() * 16);
      const start = (m <= 6 ? '2025-' + String(m + 6).padStart(2, '0') : '2026-' + String(m - 6).padStart(2, '0')) + '-' + String(1 + Math.floor(rnd() * 27)).padStart(2, '0');
      const tema = a.lng > -0.06;
      const id = (tema ? 'SP-TEM-0' : 'SP-ACC-0') + (200 + i);
      const p = { id, name: t[0], type: t[1], area: a.name + (tema ? ', Tema' : ', Accra'), lat: +(a.lat + (rnd() - 0.5) * 0.012).toFixed(4), lng: +(a.lng + (rnd() - 0.5) * 0.012).toFixed(4), floors: t[2], start, stageNow: st, permit: (tema ? 'TMA' : 'AMA') + '-BP-' + start.slice(0, 4) + '-' + String(300 + i * 7), owner: 'Private owner', team: { contractor: cons[i % cons.length], architect: arcs[i % 2], engineer: q < 0.3 ? null : engs[i % engs.length], electrician: q > 0.6 ? 'pr-ele-' + (1 + i % 2) : null, surveyor: null }, workers: st === 'complete' ? 0 : 6 + Math.floor(rnd() * 24), q, generated: true };
      if (st === 'complete') { p.completed = '2026-' + String(8 + (i % 3)).padStart(2, '0') + '-15'; if (q >= 0.95) p.certificate = 'SPC-2026-' + String(100 + i).padStart(5, '0'); }
      if (st === 'done' && q < 0.5) p.nearDone = true;
      PROJECTS.push(p);
    }
  })();

  // Vendors: companies and teams. Each team has a leader who can carry the certification for the team.
  const VENDORS = [
    { id: 'v-solid', name: 'Solid Rock Builders Ltd', kind: 'Construction company', area: 'Accra', pro: 'pr-con-1', status: 'Verified', since: 2009,
      docs: [['Business registration', 'Verified'], ['Contractor class certificate', 'Verified'], ['Tax clearance', 'Verified'], ['Insurance (contractor all risks)', 'Expires 31 Jan 2027']],
      team: [{ name: 'Kwesi Boakye', role: 'Project manager', cert: 'GHIS-QS-1180 (sample)', lead: true }, { name: 'Kwame Adomako', role: 'Lead mason', cert: 'Trade certificate (sample)' }, { name: 'Yaw Darko', role: 'Steel fixer', cert: 'Trade certificate (sample)' }, { name: 'Esi Kumi', role: 'Carpenter, formwork', cert: '' }, { name: '9 labourers', role: 'General labour', cert: '' }],
      requests: [{ from: 'Owner in London (sample)', what: 'Quote for a four-bedroom house in Oyarifa', date: '2026-11-19' }, { from: 'Church trustees (sample)', what: 'Extension to a church hall in Adenta', date: '2026-11-17' }] },
    { id: 'v-volta', name: 'Volta Line Electricals', kind: 'Electrical team', area: 'Madina', status: 'Verified', since: 2015,
      docs: [['Leader licence: electrical wiring professional', 'Verified'], ['Business registration', 'Verified']],
      team: [{ name: 'Abena Tetteh', role: 'Team leader, electrician', cert: 'EWP-C-07741 (sample)', lead: true }, { name: 'Kojo Mensah', role: 'Electrician', cert: '' }, { name: 'Daniel Owusu', role: 'Apprentice', cert: '' }],
      requests: [{ from: 'Solid Rock Builders Ltd', what: 'First fix wiring, two-storey house, East Legon Hills', date: '2026-11-15' }] },
    { id: 'v-kasoa', name: 'Kasoa Concrete Works', kind: 'Block and concrete supplier', area: 'Kasoa', status: 'Pending', since: 2018,
      docs: [['Business registration', 'Uploaded'], ['Product certificate for sandcrete blocks', 'Uploaded']], team: [{ name: 'Mohammed Issah', role: 'Owner', cert: '', lead: true }], requests: [] },
    { id: 'v-sky', name: 'SkyMap Drone Services', kind: 'Drone survey operator', area: 'Tema', status: 'Verified', since: 2021,
      docs: [['Civil aviation drone permit (sample)', 'Verified'], ['Business registration', 'Verified']], team: [{ name: 'Nii Armah', role: 'Lead pilot', cert: 'Drone pilot permit (sample)', lead: true }, { name: 'Ruth Asare', role: 'Mapping analyst', cert: '' }], requests: [{ from: 'Assembly desk', what: 'Drone survey, four-storey apartments, East Legon', date: '2026-11-21' }] },
    { id: 'v-lab', name: 'Coastal Materials Testing Lab', kind: 'Testing laboratory', area: 'Spintex', status: 'Verified', since: 2012,
      docs: [['Lab accreditation (sample)', 'Verified']], team: [{ name: 'Dr. Yaa Ofori', role: 'Lab manager', cert: 'Accreditation holder (sample)', lead: true }], requests: [] }
  ];

  // Sign-ups waiting for the admin to verify.
  const SIGNUPS = [
    { id: 's1', kind: 'Vendor', name: 'Kasoa Concrete Works', what: 'Block and concrete supplier', docs: ['Business registration', 'Product certificate'], date: '2026-11-20', team: 1 },
    { id: 's2', kind: 'Vendor', name: 'Team Asafo Plumbing', what: 'Plumbing team of 4, leader certified', docs: ['Leader trade certificate', 'Ghana Cards (4)'], date: '2026-11-20', team: 4 },
    { id: 's3', kind: 'Professional', name: 'Arc. Efo Kwame', what: 'Architect, individual', docs: ['Architect licence', 'Ghana Card', 'Selfie'], date: '2026-11-21', team: 0 },
    { id: 's4', kind: 'Worker', name: 'Akua Mensah', what: 'Plumber', docs: ['Trade certificate', 'Ghana Card'], date: '2026-11-21', team: 0 }
  ];
  // Requests for private records (paid, owner consent needed).
  const DATA_REQUESTS = [
    { id: 'r1', who: 'Mortgage lender (sample)', project: 'SP-ACC-0151', what: 'Full inspection and materials record', why: 'Mortgage valuation', fee: 300, status: 'Waiting for owner consent', date: '2026-11-19' },
    { id: 'r2', who: 'Insurer (sample)', project: 'SP-ACC-0137', what: 'Certificate and structural record', why: 'Building insurance', fee: 200, status: 'Approved by owner', date: '2026-11-12' }
  ];

  // End-of-day photos for the main project (illustrations of the sample site).
  const DAILY = [
    { project: 'SP-ACC-0151', date: '2026-02-11', src: 'img/stage-1-site.jpg', label: 'Setting out and trenches' },
    { project: 'SP-ACC-0151', date: '2026-02-27', src: 'img/stage-2-foundation.jpg', label: 'Foundation to damp-proof course' },
    { project: 'SP-ACC-0151', date: '2026-04-10', src: 'img/stage-3-ground.jpg', label: 'Ground floor walls and columns' },
    { project: 'SP-ACC-0151', date: '2026-06-16', src: 'img/stage-4-slab.jpg', label: 'First floor slab ready for the pour' },
    { project: 'SP-ACC-0151', date: '2026-11-18', src: 'img/stage-5-roof.jpg', label: 'Roof trusses and sheets going on' }
  ];
  const STAGE_IMG = { site: 'stage-1-site', found: 'stage-2-foundation', gf: 'stage-3-ground', slab1: 'stage-4-slab', roof: 'stage-5-roof', elec: 'stage-5-roof', plumb: 'stage-5-roof', done: 'stage-6-complete' };

  // Site team: who uploads, who approves.
  const TEAM = {
    'SP-ACC-0151': {
      pm: { name: 'Kwesi Boakye', role: 'Site project manager, Solid Rock Builders', phone: '+233 24 000 3390' },
      uploaders: [
        { name: 'Yaw D.', trade: 'Steel fixer', can: true }, { name: 'Kwame A.', trade: 'Mason (lead)', can: true },
        { name: 'Esi K.', trade: 'Carpenter (formwork)', can: true }, { name: 'Kofi Asante', trade: 'Electrician', can: true }
      ],
      inbox: [
        { id: 'u1', by: 'Yaw D. (steel fixer)', what: 'Roof beam rebar, 4 photos with code SP-7KQ2', date: '2026-11-20', item: 'roof-struct' },
        { id: 'u2', by: 'Kofi Asante (electrician)', what: 'Conduit runs on the first floor, video 1 min 12 s', date: '2026-11-20', item: 'el-video' }
      ]
    }
  };

  // Remote checks, visits and fees for the main project.
  const BOOKINGS = [
    { project: 'SP-ACC-0151', kind: 'Remote surveyor video inspection', when: '2026-11-24 10:00', who: 'Ing. Efua Mensah (panel engineer)', status: 'Booked', fee: 250 }
  ];
  const VISITS = [
    { project: 'SP-ACC-0151', date: '2026-03-04', who: 'Assembly works officer (sample)', kind: 'Routine visit', result: 'Permit board displayed, foundation matches drawings' },
    { project: 'SP-ACC-0151', date: '2026-06-17', who: 'Ing. Efua Mensah', kind: 'Hold point before slab pour', result: 'Bracing added, then signed' }
  ];
  const FEES = [
    { project: 'SP-ACC-0151', date: '2026-02-05', what: 'SiteProve registration levy', amount: 150, ref: 'RCPT-0151-01' },
    { project: 'SP-ACC-0151', date: '2026-02-26', what: 'Panel inspections, foundation (3)', amount: 600, ref: 'RCPT-0151-02' },
    { project: 'SP-ACC-0151', date: '2026-06-16', what: 'Panel inspections, first floor (3)', amount: 600, ref: 'RCPT-0151-03' }
  ];

  // Certified workers register (sample people; certificates are examples).
  const WORKERS_REG = [
    { id: 'w1', name: 'Kwame Adomako', trade: 'Mason', area: 'Adenta', cert: 'Trade certificate, masonry (sample)', since: 2014, projects: 6, passed: 96, available: 'From 1 Dec' },
    { id: 'w2', name: 'Yaw Darko', trade: 'Steel fixer', area: 'Madina', cert: 'Trade certificate, steel fixing (sample)', since: 2017, projects: 5, passed: 100, available: 'Busy' },
    { id: 'w3', name: 'Esi Kumi', trade: 'Carpenter (formwork)', area: 'East Legon', cert: 'Trade certificate, carpentry (sample)', since: 2016, projects: 7, passed: 92, available: 'Now' },
    { id: 'w4', name: 'Kofi Asante', trade: 'Electrician', area: 'Accra', cert: 'EWP-D-10582 (simulated check)', since: 2012, projects: 9, passed: 94, available: 'From 15 Dec' },
    { id: 'w5', name: 'Akua Mensah', trade: 'Plumber', area: 'Tema', cert: 'Trade certificate, plumbing (sample)', since: 2018, projects: 4, passed: 88, available: 'Now' },
    { id: 'w6', name: 'Ibrahim Sulemana', trade: 'Tiler', area: 'Spintex', cert: 'Trade certificate, tiling (sample)', since: 2015, projects: 8, passed: 90, available: 'Now' }
  ];

  window.BC_DATA = { AREAS, VENDORS, SIGNUPS, DATA_REQUESTS, DAILY, STAGE_IMG, TEAM, BOOKINGS, VISITS, FEES, WORKERS_REG, CATEGORIES, stageTemplate, PROS, PROJECTS, HAND, MATERIALS, LAB, WEIGH, PLANS, WORKERS, HEADCOUNT, ARTISANS, REMOTE };
})();
