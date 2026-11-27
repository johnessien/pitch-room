/* SiteProve prototype: supply chain sample data.
   Makers (certified producers) -> suppliers (wholesalers, shops, depots) -> sales to building projects.
   Every name, number, certificate and price here is a sample. Prices are in Ghana cedis. */
(function () {
  'use strict';

  // ---------- Products ----------
  const PRODUCTS = [
    { id: 'rod-y12', name: 'Iron rod Y12', cat: 'Iron rods', unit: 'length (12 m)', base: 138, kgPer: 10.66 },
    { id: 'rod-y16', name: 'Iron rod Y16', cat: 'Iron rods', unit: 'length (12 m)', base: 246, kgPer: 18.94 },
    { id: 'rod-y10', name: 'Iron rod Y10', cat: 'Iron rods', unit: 'length (12 m)', base: 98, kgPer: 7.4 },
    { id: 'cem-425', name: 'Cement 42.5R, 50 kg', cat: 'Cement', unit: 'bag', base: 112 },
    { id: 'cem-325', name: 'Cement 32.5R, 50 kg', cat: 'Cement', unit: 'bag', base: 104 },
    { id: 'cab-25', name: 'Cable 2.5 mm², 100 m', cat: 'Electrical cable', unit: 'coil', base: 780 },
    { id: 'cab-15', name: 'Cable 1.5 mm², 100 m', cat: 'Electrical cable', unit: 'coil', base: 525 },
    { id: 'roof-045', name: 'Aluminium roofing 0.45 mm', cat: 'Roofing', unit: 'sheet (3 m)', base: 212 },
    { id: 'blk-6', name: 'Sandcrete block, 6 inch', cat: 'Blocks', unit: 'block', base: 9.5 },
    { id: 'tile-60', name: 'Floor tiles 60 x 60 cm', cat: 'Tiles', unit: 'box', base: 168 },
    { id: 'pipe-110', name: 'PVC pipe 110 mm, 6 m', cat: 'Plumbing', unit: 'length', base: 145 },
    { id: 'chip-34', name: 'Chippings 3/4 inch', cat: 'Stones and chippings', unit: 'tonne', base: 235, bulk: true },
    { id: 'chip-12', name: 'Chippings 1/2 inch', cat: 'Stones and chippings', unit: 'tonne', base: 245, bulk: true },
    { id: 'dust', name: 'Quarry dust', cat: 'Stones and chippings', unit: 'tonne', base: 120, bulk: true },
    { id: 'sand-sharp', name: 'Sharp sand', cat: 'Sand', unit: 'tonne', base: 98, bulk: true },
    { id: 'sand-plaster', name: 'Plastering sand', cat: 'Sand', unit: 'tonne', base: 104, bulk: true }
  ];
  // The order buyers see categories in.
  const CATS = ['Cement', 'Iron rods', 'Stones and chippings', 'Sand', 'Blocks', 'Roofing', 'Electrical cable', 'Plumbing', 'Tiles'];

  // ---------- Makers: certified producers and importers ----------
  const MAKERS = [
    { id: 'mk-volta', name: 'Volta Steel (sample brand)', kind: 'Steel mill', area: 'Tema heavy industrial area', products: ['rod-y10', 'rod-y12', 'rod-y16'],
      cert: { no: 'GSA-PC-ST-0418 (sample)', standard: 'GS 788 (steel bars for concrete)', expires: '2027-06-30', status: 'valid' } },
    { id: 'mk-coast', name: 'Coastline Cement (sample brand)', kind: 'Cement plant', area: 'Tema', products: ['cem-425', 'cem-325'],
      cert: { no: 'GSA-PC-CM-0112 (sample)', standard: 'GS 1118:2016 (cement)', expires: '2027-03-31', status: 'valid' } },
    { id: 'mk-akoma', name: 'Akoma Cables (sample brand)', kind: 'Cable maker', area: 'Spintex', products: ['cab-25', 'cab-15'],
      cert: { no: 'GSA-PC-EL-0907 (sample)', standard: 'Ghana Standard for PVC insulated cables', expires: '2027-01-31', status: 'valid' } },
    { id: 'mk-harm', name: 'Harmattan Roofing (sample brand)', kind: 'Roofing sheet maker', area: 'Tema', products: ['roof-045'],
      cert: { no: 'GSA-PC-RF-0330 (sample)', standard: 'Ghana Standard for aluminium roofing sheets', expires: '2027-09-30', status: 'valid' } },
    { id: 'mk-dome', name: 'Dome Blocks (sample brand)', kind: 'Block factory', area: 'Oyarifa', products: ['blk-6'],
      cert: { no: 'GSA-PC-BL-1204 (sample)', standard: 'Ghana Standard for sandcrete blocks', expires: '2027-02-28', status: 'valid' } },
    { id: 'mk-sahel', name: 'Sahel Tiles Import (sample)', kind: 'Tile importer', area: 'Tema port', products: ['tile-60'],
      cert: { no: 'Import inspection GSA-IMP-26-5512 (sample)', standard: 'Import inspection at the port', expires: '2027-05-31', status: 'valid' } },
    { id: 'mk-polyp', name: 'Polypipe Ghana (sample brand)', kind: 'Pipe maker', area: 'Kumasi', products: ['pipe-110'],
      cert: { no: 'GSA-PC-PL-0671 (sample)', standard: 'Ghana Standard for PVC pressure pipes', expires: '2026-12-31', status: 'valid' } },
    { id: 'mk-shai', name: 'Shai Plains Quarry (sample)', kind: 'Stone quarry', area: 'Katamanso', products: ['chip-34', 'chip-12', 'dust'],
      cert: { no: 'Restricted mining lease QL-1/2214 (sample)', standard: 'Minerals Commission lease, EPA environmental permit, aggregate grading test', expires: '2028-04-30', status: 'valid' } },
    { id: 'mk-sand', name: 'Okanta River Sand (sample)', kind: 'Sand winning', area: 'Okanta', products: ['sand-sharp', 'sand-plaster'],
      cert: { no: 'Sand winning permit SW-7/118 (sample)', standard: 'Minerals Commission permit and waybills, EPA environmental permit', expires: '2027-01-31', status: 'valid' } },
    { id: 'mk-bright', name: 'Brightline Rods (sample brand)', kind: 'Steel mill', area: 'Kumasi', products: ['rod-y12'],
      cert: { no: 'GSA-PC-ST-0233 (sample)', standard: 'GS 788 (steel bars for concrete)', expires: '2026-08-31', status: 'expired' } }
  ];

  // Batches the maker has produced (for the maker's own view and for batch reconciliation).
  const BATCHES = [
    { id: 'VS-H2611-04', maker: 'mk-volta', product: 'rod-y12', made: '2026-10-21', qty: 4200, test: 'Mill test passed: yield, tensile and bend (sample)', sold: [['s-kpone', 600], ['s-temadepot', 1800], ['s-elh', 300]] },
    { id: 'VS-H2611-07', maker: 'mk-volta', product: 'rod-y16', made: '2026-10-24', qty: 2600, test: 'Mill test passed (sample)', sold: [['s-kpone', 300], ['s-temadepot', 900]] },
    { id: 'VS-H2602-11', maker: 'mk-volta', product: 'rod-y12', made: '2026-02-09', qty: 5100, test: 'Mill test passed (sample)', sold: [['s-kpone', 1400], ['s-temadepot', 2200], ['s-ashaiman', 900]] },
    { id: 'VS-H2610-02', maker: 'mk-volta', product: 'rod-y10', made: '2026-10-02', qty: 3000, test: 'Mill test passed (sample)', sold: [['s-temadepot', 1200]] },
    { id: 'CC-2602-118', maker: 'mk-coast', product: 'cem-425', made: '2026-02-12', qty: 40000, test: 'Batch test passed (sample)', sold: [['s-kpone', 2400]] },
    { id: 'CC-2611-031', maker: 'mk-coast', product: 'cem-425', made: '2026-11-04', qty: 52000, test: 'Batch test passed (sample)', sold: [['s-kpone', 3000], ['s-oyarifa', 1500]] }
  ];
  // Where a maker's batch number was seen that the maker never sold to a registered supplier: possible fake labels.
  const BATCH_ALERTS = [
    { batch: 'VS-H2611-04', maker: 'mk-volta', seen: 'Rods with this batch tag photographed at a site in Ashaiman, bought from a shop not on SiteProve', qty: 'about 260 lengths', date: '2026-11-19' }
  ];

  // ---------- Suppliers ----------
  // chain: share of stock with a full certificate chain is worked out from lots where lots exist.
  const SUPPLIERS = [
    { id: 's-kpone', name: 'Kpone Building Supplies (sample)', kind: 'Wholesaler and retail yard', size: 'Medium business', area: 'Spintex Road', lat: 5.6376, lng: -0.1120, status: 'Verified', since: 2012, delivery: true,
      docs: [['Certificate of incorporation (Office of the Registrar of Companies)', 'Verified'], ['Tax number and VAT registration (GRA)', 'Verified'], ['E-VAT certified invoicing (GRA)', 'Connected (simulated)'], ['Assembly business operating permit', 'Verified'], ['Fire safety certificate for the warehouse', 'Expires 14 Feb 2027']],
      staff: [
        { name: 'Comfort Asante', role: 'Owner and manager', cert: '', lead: true, here: true },
        { name: 'Yaw Badu', role: 'Storekeeper', cert: 'Stores management certificate (sample)', here: true },
        { name: 'Kofi Nyarko', role: 'Forklift operator', cert: 'Forklift operator certificate (sample)', here: true },
        { name: 'Isaac Ofori', role: 'Truck driver', cert: 'Driving licence, class C (sample)', here: true },
        { name: 'Akosua Mensah', role: 'Sales and invoices', cert: '', here: true },
        { name: 'Musah Ibrahim', role: 'Loader', cert: '', here: true },
        { name: 'Elikem Agbo', role: 'Loader', cert: '', here: false }],
      prices: { 'rod-y12': 138, 'rod-y16': 245, 'rod-y10': 99, 'cem-425': 110, 'cem-325': 102, 'blk-6': 9.8, 'chip-34': 240, 'sand-sharp': 99 },
      lots: [
        { id: 'L-2611-01', product: 'rod-y12', maker: 'mk-volta', batch: 'VS-H2611-04', qtyIn: 600, left: 212, makerInv: 'VS-26-118842', received: '2026-10-28', photos: 5, by: 'Yaw Badu' },
        { id: 'L-2611-02', product: 'rod-y16', maker: 'mk-volta', batch: 'VS-H2611-07', qtyIn: 300, left: 141, makerInv: 'VS-26-118903', received: '2026-10-29', photos: 4, by: 'Yaw Badu' },
        { id: 'L-2611-03', product: 'cem-425', maker: 'mk-coast', batch: 'CC-2611-031', qtyIn: 3000, left: 1880, makerInv: 'CC-26-77410', received: '2026-11-06', photos: 6, by: 'Yaw Badu' },
        { id: 'L-2611-04', product: 'rod-y10', maker: 'mk-volta', batch: 'VS-H2610-02', qtyIn: 200, left: 200, makerInv: '', received: '2026-11-12', photos: 2, by: 'Kofi Nyarko' },
        { id: 'L-2611-05', product: 'blk-6', maker: 'mk-dome', batch: 'DB-2611-14', qtyIn: 8000, left: 6500, makerInv: 'DB-26-3391', received: '2026-11-15', photos: 3, by: 'Yaw Badu' },
        { id: 'L-2602-02', product: 'cem-425', maker: 'mk-coast', batch: 'CC-2602-118', qtyIn: 2400, left: 0, makerInv: 'CC-26-11208', received: '2026-02-14', photos: 4, by: 'Yaw Badu' },
        { id: 'L-2602-01', product: 'rod-y12', maker: 'mk-volta', batch: 'VS-H2602-11', qtyIn: 1400, left: 0, makerInv: 'VS-26-100417', received: '2026-02-11', photos: 5, by: 'Yaw Badu' }],
      fleet: [
        { truck: 'GT 4471-22 (sample)', driver: 'Isaac Ofori', to: 'SP-ACC-0170', load: 'Cement 42.5R, 200 bags', status: 'On the road', left: '09:40', sale: 'INV-56201' },
        { truck: 'GN 1180-24 (sample)', driver: 'Hired driver (sample)', to: 'SP-ACC-0166', load: 'Sandcrete blocks, 1,500', status: 'Loading', left: '', sale: 'INV-56188' }] },
    { id: 's-elh', name: 'East Legon Hardware (sample)', kind: 'Hardware shop', size: 'Small business', area: 'East Legon', lat: 5.6398, lng: -0.1571, status: 'Verified', since: 2019, delivery: false,
      docs: [['Business name registration (Office of the Registrar of Companies)', 'Verified'], ['Tax number (Ghana Card PIN)', 'Verified'], ['VAT registration', 'Not VAT registered: flat invoices']],
      staff: [{ name: 'Nana Yeboah', role: 'Owner', cert: '', lead: true, here: true }, { name: 'Selasi Dzidzor', role: 'Shop assistant', cert: '', here: true }],
      prices: { 'rod-y12': 146, 'cem-425': 118, 'cab-25': 805, 'pipe-110': 150 },
      lots: [
        { id: 'L-2611-21', product: 'rod-y12', maker: 'mk-volta', batch: 'VS-H2611-04', qtyIn: 300, left: 188, makerInv: 'VS-26-118870', received: '2026-10-30', photos: 3, by: 'Nana Yeboah' },
        { id: 'L-2611-22', product: 'rod-y12', maker: 'mk-bright', batch: 'BR-2607-55', qtyIn: 150, left: 150, makerInv: 'BR-7718', received: '2026-11-10', photos: 2, by: 'Nana Yeboah' },
        { id: 'L-2611-23', product: 'cem-425', maker: 'mk-coast', batch: 'CC-2611-031', qtyIn: 400, left: 260, makerInv: 'INV-56122', via: 's-kpone', received: '2026-11-08', photos: 2, by: 'Nana Yeboah' },
        { id: 'L-2611-24', product: 'pipe-110', maker: 'mk-polyp', batch: 'PP-2609-08', qtyIn: 120, left: 102, makerInv: 'PP-26-5520', received: '2026-10-02', photos: 1, by: 'Selasi Dzidzor' }],
      fleet: [] },
    { id: 's-temadepot', name: 'Tema Steel Depot (sample)', kind: 'Rod depot', size: 'Large business', area: 'Klagon', lat: 5.6668, lng: -0.0588, status: 'Verified', since: 2008, delivery: true,
      docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']],
      staff: Array.from({ length: 18 }, (_, i) => ({ name: 'Staff member ' + (i + 1), role: i < 2 ? 'Manager' : i < 6 ? 'Crane and forklift operator' : i < 9 ? 'Driver' : 'Loader', cert: i < 9 ? 'On file (sample)' : '', here: i !== 4 && i !== 12 })),
      prices: { 'rod-y12': 131, 'rod-y16': 236, 'rod-y10': 94 }, lots: [], fleet: [] },
    { id: 's-circle', name: 'Circle Electrical Mart (sample)', kind: 'Electrical shop', size: 'Medium business', area: 'Madina', lat: 5.6745, lng: -0.1655, status: 'Verified', since: 2014, delivery: true,
      docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']], staff: [{ name: 'Owner (sample)', role: 'Owner', lead: true, here: true }, { name: 'Sales (sample)', role: 'Sales', here: true }, { name: 'Sales (sample)', role: 'Sales', here: false }],
      prices: { 'cab-25': 772, 'cab-15': 518 }, lots: [], fleet: [], flag: 'Quantity gap reported on invoice INV-30915' },
    { id: 's-roof', name: 'Achimota Roofing Centre, Adenta branch (sample)', kind: 'Roofing shop', size: 'Medium business', area: 'Adenta', lat: 5.7102, lng: -0.1712, status: 'Verified', since: 2016, delivery: true,
      docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']], staff: [{ name: 'Manager (sample)', role: 'Manager', lead: true, here: true }],
      prices: { 'roof-045': 208 }, lots: [], fleet: [] },
    { id: 's-oyarifa', name: 'Oyarifa Blocks and Cement (sample)', kind: 'Block yard and cement', size: 'Small business', area: 'Oyarifa', lat: 5.7418, lng: -0.1731, status: 'Pending', since: 2021, delivery: true,
      docs: [['Business name registration', 'Uploaded'], ['Tax number', 'Uploaded']], staff: [{ name: 'Owner (sample)', role: 'Owner', lead: true, here: true }],
      prices: { 'cem-425': 108, 'blk-6': 9.0, 'sand-sharp': 95, 'sand-plaster': 101, 'chip-34': 244 }, lots: [], fleet: [] },
    { id: 's-ashaiman', name: 'Ashaiman Builders Mart (sample)', kind: 'Hardware shop', size: 'Small business', area: 'Ashaiman', lat: 5.6941, lng: -0.0318, status: 'Verified', since: 2017, delivery: false,
      docs: [['Business name registration', 'Verified']], staff: [{ name: 'Owner (sample)', role: 'Owner', lead: true, here: true }],
      prices: { 'rod-y12': 141, 'rod-y10': 96, 'cem-425': 113, 'cem-325': 105, 'pipe-110': 139, 'chip-34': 252, 'dust': 125, 'sand-sharp': 102 }, lots: [], fleet: [] },
    { id: 's-ogbojo', name: 'Ogbojo Tiles and Fittings (sample)', kind: 'Tiles and plumbing shop', size: 'Small business', area: 'Ogbojo', lat: 5.6772, lng: -0.1468, status: 'Verified', since: 2020, delivery: true,
      docs: [['Business name registration', 'Verified']], staff: [{ name: 'Owner (sample)', role: 'Owner', lead: true, here: true }],
      prices: { 'tile-60': 165, 'pipe-110': 152 }, lots: [], fleet: [] },
    { id: 's-sakumono', name: 'Sakumono Cement Point (sample)', kind: 'Cement shop', size: 'Small business', area: 'Sakumono', lat: 5.6181, lng: -0.0512, status: 'Verified', since: 2022, delivery: false,
      docs: [['Business name registration', 'Verified']], staff: [{ name: 'Owner (sample)', role: 'Owner', lead: true, here: true }],
      prices: { 'cem-425': 134, 'cem-325': 121 }, lots: [], fleet: [] },
    { id: 's-shai', name: 'Shai Plains Quarry, sales yard (sample)', kind: 'Quarry, sells direct', size: 'Large business', area: 'Katamanso', lat: 5.7466, lng: -0.0712, status: 'Verified', since: 2010, delivery: true, minOrder: 'One tipper trip (about 20 tonnes)',
      docs: [['Certificate of incorporation', 'Verified'], ['Minerals Commission restricted mining lease', 'Verified'], ['EPA environmental permit', 'Verified'], ['VAT registration and E-VAT', 'Verified']],
      staff: [{ name: 'Quarry manager (sample)', role: 'Manager', lead: true, here: true, cert: 'Blasting supervisor certificate (sample)' }, { name: 'Weighbridge clerk (sample)', role: 'Weighbridge', here: true, cert: '' }],
      prices: { 'chip-34': 226, 'chip-12': 238, 'dust': 112 }, lots: [], fleet: [] },
    { id: 's-voltafactory', name: 'Volta Steel factory sales (sample)', kind: 'Producer, factory sales', size: 'Large business', area: 'Klagon industrial area', lat: 5.6702, lng: -0.0421, status: 'Verified', since: 2005, delivery: true, minOrder: 'From 5 tonnes',
      docs: [['Certificate of incorporation', 'Verified'], ['GSA product certificate for steel bars', 'Verified'], ['VAT registration and E-VAT', 'Verified']],
      staff: [{ name: 'Sales office (sample)', role: 'Sales', lead: true, here: true, cert: '' }],
      prices: { 'rod-y12': 124, 'rod-y16': 222, 'rod-y10': 88 }, lots: [], fleet: [] },
    // Further away: shown only with a wider search plan.
    { id: 's-dodowa', name: 'Dodowa Hardware Centre (sample)', kind: 'Hardware shop', size: 'Small business', area: 'Dodowa', lat: 5.8817, lng: -0.0981, status: 'Verified', since: 2018, delivery: true, docs: [['Business name registration', 'Verified']], staff: [], prices: { 'rod-y12': 136, 'cem-425': 107, 'blk-6': 8.6, 'chip-34': 218, 'sand-sharp': 90 }, lots: [], fleet: [] },
    { id: 's-kasoa', name: 'Kasoa Rod and Cement Depot (sample)', kind: 'Depot', size: 'Medium business', area: 'Kasoa', lat: 5.5340, lng: -0.4170, status: 'Verified', since: 2015, delivery: true, docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']], staff: [], prices: { 'rod-y12': 129, 'rod-y16': 231, 'cem-425': 105 }, lots: [], fleet: [] },
    { id: 's-somanya', name: 'Somanya Building Supplies (sample)', kind: 'Hardware shop', size: 'Small business', area: 'Somanya', lat: 6.1050, lng: -0.0150, status: 'Verified', since: 2019, delivery: false, docs: [['Business name registration', 'Verified']], staff: [], prices: { 'cem-425': 104, 'roof-045': 199 }, lots: [], fleet: [] },
    { id: 's-koforidua', name: 'Koforidua Builders Mart (sample)', kind: 'Wholesaler', size: 'Medium business', area: 'Koforidua', lat: 6.0940, lng: -0.2590, status: 'Verified', since: 2011, delivery: true, docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']], staff: [], prices: { 'rod-y12': 127, 'rod-y16': 229, 'cem-425': 103, 'tile-60': 151 }, lots: [], fleet: [] },
    { id: 's-ho', name: 'Ho Builders Depot (sample)', kind: 'Wholesaler', size: 'Medium business', area: 'Ho', lat: 6.6000, lng: 0.4700, status: 'Verified', since: 2013, delivery: true, docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']], staff: [], prices: { 'rod-y12': 133, 'cem-425': 101, 'roof-045': 196 }, lots: [], fleet: [] },
    { id: 's-kumasi', name: 'Kumasi Central Iron Market trader (sample)', kind: 'Wholesaler', size: 'Large business', area: 'Kumasi', lat: 6.6930, lng: -1.6240, status: 'Verified', since: 2006, delivery: true, docs: [['Certificate of incorporation', 'Verified'], ['VAT registration and E-VAT', 'Verified']], staff: [], prices: { 'rod-y12': 121, 'rod-y16': 219, 'rod-y10': 86, 'cem-425': 99 }, lots: [], fleet: [] }
  ];

  // ---------- Sales: every invoice is tied to a building project when it is for one ----------
  // The first five match the deliveries on the sample house SP-ACC-0151 (MATERIALS m1 to m5).
  const SALES = [
    { id: 'INV-55120', sid: 's-kpone', date: '2026-02-21', buyer: { name: 'Solid Rock Builders Ltd', role: 'Main contractor' }, project: 'SP-ACC-0151', items: [{ pid: 'rod-y12', qty: 103, price: 132, lot: 'L-2602-01' }, { pid: 'rod-y16', qty: 37, price: 238 }], evat: 'SDC-26-0221-88412 (simulated)', delivered: '2026-02-23' },
    { id: 'INV-55121', sid: 's-kpone', date: '2026-02-21', buyer: { name: 'Solid Rock Builders Ltd', role: 'Main contractor' }, project: 'SP-ACC-0151', items: [{ pid: 'cem-425', qty: 160, price: 104, lot: 'L-2602-02' }], evat: 'SDC-26-0221-88413 (simulated)', delivered: '2026-02-23' },
    { id: 'INV-88342', sid: 's-temadepot', date: '2026-06-02', buyer: { name: 'Solid Rock Builders Ltd', role: 'Main contractor' }, project: 'SP-ACC-0151', items: [{ pid: 'rod-y12', qty: 140, price: 128 }, { pid: 'rod-y10', qty: 95, price: 90 }], evat: 'SDC-26-0602-10233 (simulated)', delivered: '2026-06-03' },
    { id: 'INV-30915', sid: 's-circle', date: '2026-10-20', buyer: { name: 'Volta Line Electricals', role: 'Electrician' }, project: 'SP-ACC-0151', items: [{ pid: 'cab-25', qty: 6, price: 760 }, { pid: 'cab-15', qty: 4, price: 510 }], evat: 'SDC-26-1020-55190 (simulated)', delivered: '2026-10-21', flag: 'Site photo shows 8 coils; invoice lists 10' },
    { id: 'INV-12077', sid: 's-roof', date: '2026-11-14', buyer: { name: 'Project owner', role: 'Owner' }, project: 'SP-ACC-0151', items: [{ pid: 'roof-045', qty: 96, price: 205 }], evat: 'SDC-26-1114-31207 (simulated)', delivered: '' },
    { id: 'INV-30988', sid: 's-elh', date: '2026-11-02', buyer: { name: 'Plumber (sample)', role: 'Plumber' }, project: 'SP-ACC-0151', items: [{ pid: 'pipe-110', qty: 18, price: 150, lot: 'L-2611-24' }], evat: 'Flat invoice, not VAT registered', delivered: '2026-11-02' },
    { id: 'INV-41102', sid: 's-ogbojo', date: '2026-11-18', buyer: { name: 'Project owner', role: 'Owner' }, project: 'SP-ACC-0151', items: [{ pid: 'tile-60', qty: 40, price: 165 }], evat: 'Flat invoice, not VAT registered', delivered: '' },
    // Other projects
    { id: 'INV-56201', sid: 's-kpone', date: '2026-11-19', buyer: { name: 'Nyame Bekyere Works', role: 'Main contractor' }, project: 'SP-ACC-0170', items: [{ pid: 'cem-425', qty: 200, price: 110, lot: 'L-2611-03' }], evat: 'SDC-26-1119-90512 (simulated)', delivered: '' },
    { id: 'INV-56188', sid: 's-kpone', date: '2026-11-17', buyer: { name: 'Harbour Line Construction', role: 'Main contractor' }, project: 'SP-ACC-0166', items: [{ pid: 'blk-6', qty: 1500, price: 9.8, lot: 'L-2611-05' }, { pid: 'rod-y12', qty: 120, price: 138, lot: 'L-2611-01' }], evat: 'SDC-26-1117-90377 (simulated)', delivered: '' },
    { id: 'INV-56150', sid: 's-kpone', date: '2026-11-12', buyer: { name: 'Solid Rock Builders Ltd', role: 'Main contractor' }, project: 'SP-ACC-0158', items: [{ pid: 'rod-y12', qty: 268, price: 136, lot: 'L-2611-01' }, { pid: 'rod-y16', qty: 159, price: 243, lot: 'L-2611-02' }], evat: 'SDC-26-1112-90101 (simulated)', delivered: '2026-11-13' },
    { id: 'INV-56122', sid: 's-kpone', date: '2026-11-08', buyer: { name: 'East Legon Hardware', role: 'Shop (resale)' }, project: '', items: [{ pid: 'cem-425', qty: 400, price: 101, lot: 'L-2611-03' }], evat: 'SDC-26-1108-89920 (simulated)', delivered: '2026-11-08' },
    { id: 'INV-56090', sid: 's-kpone', date: '2026-11-05', buyer: { name: 'Walk-in customer', role: 'Unknown' }, project: '', items: [{ pid: 'cem-425', qty: 520, price: 112, lot: 'L-2611-03' }], evat: 'SDC-26-1105-89711 (simulated)', delivered: '2026-11-05', flag: 'Large sale with no project code' },
    { id: 'INV-31004', sid: 's-elh', date: '2026-11-11', buyer: { name: 'Owner (sample)', role: 'Owner' }, project: 'SP-ACC-0142', items: [{ pid: 'rod-y12', qty: 112, price: 146, lot: 'L-2611-21' }], evat: 'Flat invoice, not VAT registered', delivered: '2026-11-11' },
    { id: 'INV-31010', sid: 's-elh', date: '2026-11-16', buyer: { name: 'Owner (sample)', role: 'Owner' }, project: 'SP-ACC-0142', items: [{ pid: 'cem-425', qty: 140, price: 118, lot: 'L-2611-23' }], evat: 'Flat invoice, not VAT registered', delivered: '2026-11-16' },
    { id: 'INV-77310', sid: 's-sakumono', date: '2026-11-15', buyer: { name: 'Contractor (sample)', role: 'Main contractor' }, project: 'SP-TEM-0049', items: [{ pid: 'cem-425', qty: 300, price: 134 }], evat: 'Flat invoice, not VAT registered', delivered: '2026-11-15', flag: 'Charged well above the usual price' }
  ];

  // Requests from buyers waiting for the supplier (phase 2 ordering).
  const ORDERS = [
    { id: 'ORD-1041', sid: 's-kpone', date: '2026-11-21', buyer: { name: 'Solid Rock Builders Ltd', role: 'Main contractor' }, project: 'SP-ACC-0151', items: [{ pid: 'rod-y12', qty: 60 }, { pid: 'cem-425', qty: 80 }], how: 'Delivery to site', status: 'New' }
  ];

  // Monthly price index (sample): median certified price across the district, June to November 2026.
  const MONTHS = ['Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov'];
  const TREND = {
    'rod-y12': [126, 128, 131, 133, 135, 138], 'rod-y16': [228, 231, 234, 238, 241, 245], 'rod-y10': [90, 91, 93, 95, 96, 98],
    'cem-425': [104, 105, 108, 109, 110, 111], 'cem-325': [97, 98, 100, 101, 102, 103], 'cab-25': [748, 752, 760, 768, 775, 780],
    'cab-15': [500, 505, 510, 515, 520, 522], 'roof-045': [198, 200, 203, 206, 208, 208], 'blk-6': [8.4, 8.6, 8.9, 9.1, 9.3, 9.5],
    'tile-60': [158, 160, 161, 163, 165, 166], 'pipe-110': [136, 138, 140, 142, 145, 147],
    'chip-34': [212, 218, 222, 228, 232, 236], 'chip-12': [222, 226, 231, 236, 240, 244], 'dust': [108, 110, 113, 116, 118, 119],
    'sand-sharp': [86, 88, 91, 94, 96, 98], 'sand-plaster': [92, 94, 97, 100, 102, 103]
  };

  // What a vendor needs to be approved. who: all, or a kind of vendor.
  const REQUIREMENTS = [
    { who: 'Every vendor', items: [
      ['Business registration', 'Business name certificate (sole owner) or certificate of incorporation, from the Office of the Registrar of Companies'],
      ['Owner\'s Ghana Card', 'Checked against the photo of the owner or manager'],
      ['Tax number', 'TIN or Ghana Card PIN; VAT registration and E-VAT invoicing if the business is VAT registered'],
      ['Shop, yard or warehouse location', 'GhanaPost GPS address and a photo taken there; its GPS sets the pin on the map'],
      ['Assembly business operating permit', 'From the district assembly where the shop is'],
      ['Mobile Money merchant number or bank account', 'Where buyers\' payments go'],
      ['Price list', 'Public prices for each item, kept up to date'],
      ['Staff list', 'Names and roles; certificates for drivers, forklift and crane operators'],
      ['Proof of where stock comes from', 'For each item: the maker, the batch number and the maker\'s invoice'] ] },
    { who: 'Producers and manufacturers', items: [['Ghana Standards Authority product certificate', 'For each product sold, such as iron rods, cement, cables, roofing and blocks'], ['Batch test records', 'Mill test or batch test for each batch']] },
    { who: 'Quarries and sand winners', items: [['Minerals Commission lease or permit', 'Quarrying and sand winning are mining under the law'], ['EPA environmental permit', 'From the Environmental Protection Agency'], ['Waybill on every trip', 'Minerals Commission waybill number recorded with each delivery']] },
    { who: 'Importers', items: [['Import inspection', 'Ghana Standards Authority inspection of the shipment'], ['Customs declaration', 'Declaration number for each shipment']] },
    { who: 'Larger yards and warehouses', items: [['Fire safety certificate', 'Ghana National Fire Service certificate for the warehouse'], ['Insurance for stock', 'Recommended']] }
  ];

  // Paid search plans (sample fees, to agree).
  const PLANS = [
    { id: 'free', name: 'Free', fee: 0, range: 20, what: ['Suppliers within 20 km', 'Prices and certificate checks', 'Request items and get a standard invoice'] },
    { id: 'pro', name: 'Professional', fee: 45, range: 100, what: ['Search up to 100 km', 'Price alerts on WhatsApp', 'Order history for each project', 'Export invoices for your client'] },
    { id: 'business', name: 'Business', fee: 180, range: 1000, what: ['Whole country', 'Bulk quotes from several suppliers at once', 'Team accounts for buyers', 'Monthly price report by area'] }
  ];

  window.BC_SUPPLY_DATA = { CATS, REQUIREMENTS, PRODUCTS, MAKERS, BATCHES, BATCH_ALERTS, SUPPLIERS, SALES, ORDERS, MONTHS, TREND, PLANS };
})();
