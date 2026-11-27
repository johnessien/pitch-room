/* BuildCheck sample data. Every record here is an example project, used until real projects are added. */
window.BC_STAGES = {
  building: [
    { n: 'Setting out', d: 'Pegs, profiles and levels checked against the approved drawing' },
    { n: 'Foundation', hold: true, d: 'Trench depth, rebar cage, cover blocks and concrete pour' },
    { n: 'Ground slab and DPC', d: 'Hardcore, damp-proof membrane, slab rebar and pour' },
    { n: 'Columns and blockwork', d: 'Column rebar, formwork, block bonding and lintels' },
    { n: 'Upper slabs', hold: true, d: 'Slab rebar size and spacing, cover, props and concrete cubes' },
    { n: 'Roof', hold: true, d: 'Ring beam, trusses, fixings and roof covering' },
    { n: 'Finishes and handover', d: 'Services, finishes, snag list and final inspection' }
  ],
  road: [
    { n: 'Clearing and setting out', d: 'Corridor cleared, centre line and levels pegged' },
    { n: 'Subgrade', hold: true, d: 'Compaction and level checked every 100 m' },
    { n: 'Sub-base', hold: true, d: 'Gravel layer thickness and compaction' },
    { n: 'Base course', hold: true, d: 'Crushed stone thickness, compaction and camber' },
    { n: 'Surfacing', hold: true, d: 'Prime coat, asphalt or seal, core thickness' },
    { n: 'Drainage and markings', d: 'Side drains, culverts, kerbs and road lines' },
    { n: 'Handover', d: 'Final walk, defects list and as-built record' }
  ]
};

window.BC_CHECKLISTS = {
  'Foundation': ['Trench depth and width match drawing', 'Rebar size, spacing and laps checked', 'Cover blocks in place (50 mm minimum)', 'Concrete cube samples taken and QR tagged', 'Photos of every trench section uploaded'],
  'Upper slabs': ['Bar size and spacing match drawing', 'Cover blocks in place (25 mm minimum)', 'Formwork propped, level and tight', 'Conduits and sleeves placed before pour', 'Concrete cube samples taken and QR tagged'],
  'Roof': ['Ring beam cast and cured', 'Truss spacing and fixings match drawing', 'Wall plates strapped to ring beam', 'Roof sheets fixed with the specified screws'],
  'Subgrade': ['Field density at least 95% of lab maximum', 'Level within 20 mm of design', 'Soft spots dug out and replaced', 'Test locations logged by chainage'],
  'Sub-base': ['Layer thickness within 15 mm of design', 'Field density at least 95% of lab maximum', 'Gravel CBR certificate attached', 'Test locations logged by chainage'],
  'Base course': ['Layer thickness within 10 mm of design', 'Field density at least 98% of lab maximum', 'Camber and crossfall checked', 'Test locations logged by chainage'],
  'Surfacing': ['Prime coat cured before laying', 'Core thickness at least design', 'Joints and edges sealed', 'Cores logged by chainage']
};

window.BC_SEED = {
  projects: [
    { id: 'ACC-114', name: 'Three-storey residence, East Legon', kind: 'building', town: 'East Legon, Accra', region: 'Greater Accra', lon: -0.155, lat: 5.64,
      client: 'Private client', value: 1850000, start: '2026-06-02', due: '2027-04-30', stage: 4, floors: 3, slabsDone: 1, quietDays: 0, crew: 22,
      cams: [{ id: 'P1', name: 'Pole cam 1 · 9 m · north-east corner' }, { id: 'G1', name: 'Gate cam · deliveries' }] },
    { id: 'ASH-RD-07', name: 'Ejisu to Besease feeder road', kind: 'road', town: 'Ejisu, Ashanti', region: 'Ashanti', lon: -1.37, lat: 6.72,
      client: 'Municipal assembly', value: 6400000, start: '2026-05-11', due: '2027-02-26', stage: 3, lengthKm: 4.2, seg: [4, 4, 3, 3, 2, 2, 2, 2, 1, 1], failSeg: [4, 5], quietDays: 0, crew: 31,
      cams: [{ id: 'R1', name: 'Mast cam · km 1+800 · paving front' }] },
    { id: 'WR-209', name: 'Four-unit apartment block, Takoradi', kind: 'building', town: 'Anaji, Takoradi', region: 'Western', lon: -1.76, lat: 4.93,
      client: 'Private developer', value: 2700000, start: '2026-08-17', due: '2027-07-30', stage: 2, floors: 2, slabsDone: 0, quietDays: 2, crew: 14,
      cams: [{ id: 'P1', name: 'Pole cam 1 · 8 m · south-west corner' }] },
    { id: 'NR-RD-02', name: 'Tamale township roads resealing', kind: 'road', town: 'Tamale', region: 'Northern', lon: -0.84, lat: 9.40,
      client: 'Municipal assembly', value: 3100000, start: '2026-07-06', due: '2026-12-18', stage: 4, lengthKm: 2.6, seg: [4, 4, 4, 4, 4, 4, 3, 3, 3, 3], failSeg: [], quietDays: 1, crew: 18,
      cams: [{ id: 'R1', name: 'Mast cam · km 1+300 · surfacing train' }] },
    { id: 'CR-031', name: 'Two-storey classroom block, Cape Coast', kind: 'building', town: 'Abura, Cape Coast', region: 'Central', lon: -1.25, lat: 5.12,
      client: 'District education office', value: 980000, start: '2026-03-09', due: '2026-12-11', stage: 3, floors: 2, slabsDone: 0, quietDays: 33, crew: 0,
      cams: [] }
  ],
  inspections: [
    { id: 'HP-1031', proj: 'ACC-114', stage: 'Upper slabs', part: 'Second-floor slab', status: 'due', date: '2026-11-21', inspector: '', licence: '', note: 'Pour planned for Saturday 22 Nov. Rebar fixing 90% done.' },
    { id: 'HP-1022', proj: 'ACC-114', stage: 'Upper slabs', part: 'First-floor slab', status: 'passed', date: '2026-10-09', inspector: 'Eng. K. Boateng', licence: 'GhIE M.2231', note: 'Passed. Two cover blocks added at grid C3 before pour.' },
    { id: 'HP-1004', proj: 'ACC-114', stage: 'Foundation', part: 'Strip foundation', status: 'passed', date: '2026-07-14', inspector: 'Eng. K. Boateng', licence: 'GhIE M.2231', note: 'Passed first visit.' },
    { id: 'HP-1036', proj: 'ASH-RD-07', stage: 'Base course', part: 'km 1+600 to 2+400', status: 'failed', date: '2026-11-17', inspector: 'Eng. A. Ofori', licence: 'GhIE M.1876', note: 'Field density 95.1% against 98% required. Re-roll and retest.' },
    { id: 'HP-1037', proj: 'ASH-RD-07', stage: 'Base course', part: 'km 1+600 to 2+400 (retest)', status: 'due', date: '2026-11-22', inspector: '', licence: '', note: 'Retest after re-rolling.' },
    { id: 'HP-1027', proj: 'ASH-RD-07', stage: 'Base course', part: 'km 0+000 to 1+600', status: 'passed', date: '2026-11-03', inspector: 'Eng. A. Ofori', licence: 'GhIE M.1876', note: '12 density tests, lowest 98.4%.' },
    { id: 'HP-1019', proj: 'ASH-RD-07', stage: 'Sub-base', part: 'km 0+000 to 3+200', status: 'passed', date: '2026-10-02', inspector: 'Eng. A. Ofori', licence: 'GhIE M.1876', note: 'Passed.' },
    { id: 'HP-1034', proj: 'NR-RD-02', stage: 'Surfacing', part: 'km 0+000 to 1+560', status: 'due', date: '2026-11-24', inspector: '', licence: '', note: 'Cores to be cut Monday.' },
    { id: 'HP-1029', proj: 'WR-209', stage: 'Foundation', part: 'Pad and strip foundation', status: 'passed', date: '2026-10-20', inspector: 'Eng. E. Asante', licence: 'GhIE M.2410', note: 'Passed with condition: extra cube set for pad F4.' },
    { id: 'HP-0988', proj: 'CR-031', stage: 'Foundation', part: 'Strip foundation', status: 'passed', date: '2026-05-06', inspector: 'Eng. E. Asante', licence: 'GhIE M.2410', note: 'Passed.' }
  ],
  batches: [
    { id: 'BC-R-24117', proj: 'ACC-114', mat: 'Rebar Y16', qty: 164, unit: 'bars', counted: 158, supplier: 'Tema steel supplier', ref: 'Heat 7741-B', test: 'Bend and tensile', result: 'pass', stage: 'Upper slabs', date: '2026-11-12' },
    { id: 'BC-R-24118', proj: 'ACC-114', mat: 'Rebar Y12', qty: 220, unit: 'bars', counted: 220, supplier: 'Tema steel supplier', ref: 'Heat 7741-C', test: 'Bend and tensile', result: 'pass', stage: 'Upper slabs', date: '2026-11-12' },
    { id: 'BC-C-24121', proj: 'ACC-114', mat: 'Cement 42.5R', qty: 300, unit: 'bags', counted: 296, supplier: 'Accra depot', ref: 'Lot 11-26-0412', test: 'Mill certificate', result: 'pass', stage: 'Upper slabs', date: '2026-11-15' },
    { id: 'BC-K-24093', proj: 'ACC-114', mat: 'Concrete cubes, C25', qty: 6, unit: 'cubes', counted: 6, supplier: 'Site mixed', ref: 'First-floor slab', test: '28-day strength', result: 'pass', value: '29.4 N/mm²', stage: 'Upper slabs', date: '2026-11-06' },
    { id: 'BC-B-24101', proj: 'WR-209', mat: 'Sandcrete block, 6 inch', qty: 2400, unit: 'blocks', counted: 2380, supplier: 'Takoradi block yard', ref: 'Yard batch 44', test: 'Crushing strength', result: 'pass', value: '3.1 N/mm²', stage: 'Columns and blockwork', date: '2026-11-10' },
    { id: 'BC-S-24088', proj: 'ASH-RD-07', mat: 'Crushed stone base', qty: 1260, unit: 'm³', counted: null, supplier: 'Ejisu quarry', ref: 'Tickets 3301 to 3388', test: 'Grading and density', result: 'fail', value: '95.1% density', stage: 'Base course', date: '2026-11-17' },
    { id: 'BC-L-24060', proj: 'ASH-RD-07', mat: 'Laterite sub-base', qty: 2900, unit: 'm³', counted: null, supplier: 'Besease borrow pit', ref: 'Pit B2', test: 'CBR', result: 'pass', value: 'CBR 34%', stage: 'Sub-base', date: '2026-09-26' },
    { id: 'BC-A-24125', proj: 'NR-RD-02', mat: 'Asphalt, AC 14', qty: 610, unit: 't', counted: null, supplier: 'Tamale plant', ref: 'Plant tickets day 1 to 4', test: 'Core thickness', result: 'pending', stage: 'Surfacing', date: '2026-11-19' },
    { id: 'BC-R-23990', proj: 'CR-031', mat: 'Rebar Y12', qty: 140, unit: 'bars', counted: 131, supplier: 'Cape Coast dealer', ref: 'No heat number', test: 'Bend test', result: 'fail', value: 'Cracked at bend', stage: 'Columns and blockwork', date: '2026-09-22' },
    { id: 'BC-C-24130', proj: 'WR-209', mat: 'Cement 42.5R', qty: 180, unit: 'bags', counted: null, supplier: 'Takoradi depot', ref: 'Lot 11-26-0577', test: 'Mill certificate', result: 'pending', stage: 'Ground slab and DPC', date: '2026-11-19' }
  ],
  reports: [
    { id: 'CR-0412', proj: 'ASH-RD-07', date: '2026-11-19', status: 'new', text: 'Tipper trucks offloading at night near Besease junction with no lights or flagman.' },
    { id: 'CR-0409', proj: 'CR-031', date: '2026-11-14', status: 'checked', text: 'Nobody on the school site for weeks. Column rods are rusting and the store door is open.' },
    { id: 'CR-0398', proj: 'ACC-114', date: '2026-11-03', status: 'closed', text: 'Scaffold on the road side looks like it is leaning. Fixed and braced the next morning.' }
  ],
  events: [
    { t: '07:42', proj: 'ACC-114', kind: 'cam', text: '22 workers on site by 07:40. Rebar yard and slab zone busy.' },
    { t: '07:31', proj: 'ASH-RD-07', kind: 'cam', text: 'Roller and grader active at km 1+800.' },
    { t: '07:05', proj: 'WR-209', kind: 'mat', text: '180 bags cement delivered. Gate camera count matches delivery note.' },
    { t: 'Yest.', proj: 'ASH-RD-07', kind: 'hold', text: 'Base course km 1+600 to 2+400 failed density. Retest booked for Sat 22 Nov.' },
    { t: 'Yest.', proj: 'ACC-114', kind: 'mat', text: 'Rebar Y16: 158 bars counted by photo against 164 on the delivery note.' },
    { t: 'Yest.', proj: 'CR-031', kind: 'stall', text: 'No activity for 33 days. Flag raised to client.' }
  ]
};

/* Proposal mechanisms: rebar weigh checks (BS 4449 mass per metre, GS 788 to confirm), cube samples, structural checks,
   and the SiteTrust stage payments that wait for a BuildCheck certificate. */
window.BC_REBAR = { 8: 0.395, 10: 0.617, 12: 0.888, 16: 1.579, 20: 2.466, 25: 3.854, 32: 6.313 };
Object.assign(window.BC_SEED, {
  weighs: [
    { id: 'WG-0311', proj: 'ACC-114', batch: 'BC-R-24117', bar: 16, kg: 1.552, by: 'K. Mensah, site agent', date: '2026-11-12', marks: 'TSL 16 B500B' },
    { id: 'WG-0312', proj: 'ACC-114', batch: 'BC-R-24118', bar: 12, kg: 0.871, by: 'K. Mensah, site agent', date: '2026-11-12', marks: 'TSL 12 B500B' },
    { id: 'WG-0298', proj: 'CR-031', batch: 'BC-R-23990', bar: 12, kg: 0.803, by: 'A. Quaye, site agent', date: '2026-09-22', marks: 'No mill marks' },
    { id: 'WG-0320', proj: 'WR-209', batch: '', bar: 12, kg: 0.884, by: 'E. Nyarko, site agent', date: '2026-11-18', marks: 'XMS 12' }
  ],
  cubes: [
    { id: 'CS-4471', proj: 'ACC-114', element: 'First-floor slab', set: 6, lab: 'GSA civil laboratory', sent: '2026-10-09', due: '2026-11-06', mpa: 29.4, req: 25, status: 'pass' },
    { id: 'CS-4502', proj: 'ACC-114', element: 'Level 1 columns', set: 3, lab: 'CSIR-BRRI', sent: '2026-11-02', due: '2026-11-30', mpa: null, req: 25, status: 'curing' },
    { id: 'CS-4410', proj: 'WR-209', element: 'Pad footing F4', set: 6, lab: 'GSA civil laboratory', sent: '2026-10-21', due: '2026-11-18', mpa: 26.8, req: 25, status: 'pass' },
    { id: 'CS-4377', proj: 'CR-031', element: 'Ground floor columns', set: 3, lab: 'Not sent', sent: '', due: '', mpa: null, req: 25, status: 'missing' }
  ],
  checks: [
    { id: 'SC-0107', addr: 'Unfinished 4-storey hostel, Ayeduase, Kumasi', kind: 'Unfinished building', storeys: 4, for: 'Bank pre-disbursement', engineer: 'Eng. A. Ofori', licence: 'GhIE M.1876', date: '2026-11-18', rating: 'amber', price: 4500, findings: 'Columns at third floor below drawing size. Exposed rebar corroding at roof level. Safe to complete after column jacketing on grid lines B and C.' },
    { id: 'SC-0106', addr: 'Church auditorium, Kasoa', kind: 'Existing building', storeys: 2, for: 'Church building committee', engineer: 'Eng. E. Asante', licence: 'GhIE M.2410', date: '2026-11-14', rating: 'green', price: 3800, findings: 'No structural distress found. Minor shrinkage cracks in blockwork, non-structural.' },
    { id: 'SC-0105', addr: '3-storey residence, Adenta Housing Down', kind: 'Existing building', storeys: 3, for: 'Buyer before purchase', engineer: 'Eng. K. Boateng', licence: 'GhIE M.2231', date: '2026-11-10', rating: 'red', price: 4200, findings: 'Extra floor added without design. Cracked transfer beam over the garage. Do not occupy the third floor until propped and reviewed.' },
    { id: 'SC-0108', addr: '2-storey school block, Madina', kind: 'Existing building', storeys: 2, for: 'School board', engineer: '', licence: '', date: '2026-11-23', rating: 'booked', price: 3600, findings: 'Booked for Monday 23 Nov.' }
  ],
  engineers: [
    { name: 'Eng. K. Boateng', licence: 'GhIE M.2231', area: 'Greater Accra', jobs: 31, days: 1.6, ok: true },
    { name: 'Eng. A. Ofori', licence: 'GhIE M.1876', area: 'Ashanti', jobs: 24, days: 2.1, ok: true },
    { name: 'Eng. E. Asante', licence: 'GhIE M.2410', area: 'Western and Central', jobs: 18, days: 2.8, ok: true }
  ]
});
