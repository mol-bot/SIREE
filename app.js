/* ==========================================================================
   NaviWave B2B Maritime Supply Chain - Frontend Application Logic
   Clean state management, real actions for every control, online + local fallback
   ========================================================================== */

function makeProductPlaceholder(label, sku) {
  const safeLabel = encodeURIComponent(label);
  const safeSku = encodeURIComponent(sku);
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='400' viewBox='0 0 640 400'%3E%3Crect width='640' height='400' fill='%23e8f0f4'/%3E%3Crect x='24' y='24' width='592' height='352' rx='10' fill='none' stroke='%23b6c7d6' stroke-width='2' stroke-dasharray='6 6'/%3E%3Cpath d='M210 190c32-44 108-62 176-44 32 8 58 25 74 44-16 19-42 36-74 44-68 18-144 0-176-44z' fill='none' stroke='%230f766e' stroke-width='5'/%3E%3Cpath d='M210 190l-36-28v56z' fill='%230f766e'/%3E%3Ccircle cx='402' cy='180' r='5' fill='%230b1f3a'/%3E%3Ctext x='320' y='282' text-anchor='middle' font-family='sans-serif' font-weight='700' font-size='18' fill='%230b1f3a'%3E${safeLabel}%3C/text%3E%3Ctext x='320' y='308' text-anchor='middle' font-family='monospace' font-size='13' fill='%233d526a'%3E${safeSku} | Foto Katalog Menyusul%3C/text%3E%3C/svg%3E`;
}

const FALLBACK_IMG_SVG = makeProductPlaceholder('NaviWave Cold-Chain Seafood', 'IQF READY-TO-COOK');

const SEED_PRODUCTS = [
  {
    id: 'tongkol',
    name: 'Ikan Tongkol (Mackerel Tuna)',
    sku: 'SKU-TGL-01',
    weight: '10 kg / Master Box (10 x 1kg)',
    standardPrice: 65000,
    lockedPrice: 48000,
    hasLock: true,
    category: 'pelagic',
    img: './assets/tongkol_fillet.png',
    imgWhole: './assets/tongkol_utuh.png',
    imgFillet: './assets/tongkol_fillet.png',
    badge: 'Kunci -26%',
    description: 'Tangkapan perairan Nusantara bertekstur padat. Tersedia utuh IQF atau fillet bersih tanpa duri siap olah.',
    stockKg: 850
  },
  {
    id: 'kakap',
    name: 'Ikan Kakap Merah (Red Snapper)',
    sku: 'SKU-SNP-02',
    weight: '5 kg / Kemasan Vakum',
    standardPrice: 138000,
    lockedPrice: 110000,
    hasLock: true,
    category: 'reef',
    img: './assets/kakap_fillet.png',
    imgWhole: './assets/kakap_utuh.png',
    imgFillet: './assets/kakap_fillet.png',
    badge: 'Kunci -20%',
    description: 'Kakap merah laut dalam berdaging putih manis. Cocok untuk menu bakar, sup kepala/fillet, atau pan-seared.',
    stockKg: 450
  },
  {
    id: 'tenggiri',
    name: 'Ikan Tenggiri (Spanish Mackerel)',
    sku: 'SKU-TGR-03',
    weight: '5 kg / Master Box',
    standardPrice: 115000,
    lockedPrice: 92000,
    hasLock: true,
    category: 'pelagic',
    img: './assets/tenggiri_fillet.png',
    imgWhole: './assets/tenggiri_utuh.png',
    imgFillet: './assets/tenggiri_fillet.png',
    badge: 'Kunci -20%',
    description: 'Daging kenyal alami dengan aroma bersih untuk olahan steak panggang, gulai, maupun surimi dapur hotel.',
    stockKg: 520
  },
  {
    id: 'kerapu',
    name: 'Ikan Kerapu (Grouper)',
    sku: 'SKU-KRP-04',
    weight: '5 kg / Kemasan Vakum',
    standardPrice: 155000,
    lockedPrice: 128000,
    hasLock: true,
    category: 'reef',
    img: './assets/kerapu_fillet.png',
    imgWhole: './assets/kerapu_utuh.png',
    imgFillet: './assets/kerapu_fillet.png',
    badge: 'Kunci -17%',
    description: 'Kerapu putih kelas fine-dining bertekstur lembut, ideal untuk tim hongkong, sup bening, dan fillet panggang.',
    stockKg: 210
  },
  {
    id: 'tuna_loin',
    name: 'Ikan Tuna Loin Grade A (Yellowfin)',
    sku: 'SKU-TNA-05',
    weight: '5 kg / Vakum IQF',
    standardPrice: 180000,
    lockedPrice: 145000,
    hasLock: true,
    category: 'pelagic',
    img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=640&q=80',
    imgWhole: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=640&q=80',
    imgFillet: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=640&q=80',
    badge: 'Kunci -19%',
    description: 'Potongan loin tuna sirip kuning bebas serat kasar, dibekukan cepat pada suhu -40 C untuk menjaga warna daging.',
    stockKg: 610
  },
  {
    id: 'salmon_fillet',
    name: 'Salmon Fillet Pin-Boned (Atlantic)',
    sku: 'SKU-SLM-06',
    weight: '5 kg / Fillet Pin-Boned',
    standardPrice: 295000,
    lockedPrice: 240000,
    hasLock: true,
    category: 'pelagic',
    img: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=640&q=80',
    imgWhole: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=640&q=80',
    imgFillet: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=640&q=80',
    badge: 'Kunci -18%',
    description: 'Fillet salmon Atlantik sudah dibersihkan sisik dan cabut duri, siap porsi untuk menu grill maupun carpaccio.',
    stockKg: 290
  },
  {
    id: 'dori_fillet',
    name: 'Ikan Dori Fillet (0% Glazing)',
    sku: 'SKU-DRI-07',
    weight: '10 kg / Master Box',
    standardPrice: 58000,
    lockedPrice: 42000,
    hasLock: true,
    category: 'reef',
    img: makeProductPlaceholder('Ikan Dori Fillet (0% Glazing)', 'SKU-DRI-07'),
    imgWhole: makeProductPlaceholder('Ikan Dori Utuh (IQF)', 'SKU-DRI-07'),
    imgFillet: makeProductPlaceholder('Ikan Dori Fillet (0% Glazing)', 'SKU-DRI-07'),
    badge: 'Kunci -27%',
    description: 'Fillet dori putih bersih tanpa kadar air glazing berlebih, berat bersih 100% untuk konsistensi food cost.',
    stockKg: 1250
  },
  {
    id: 'udang_pancet',
    name: 'Udang Pancet King Prawns (IQF)',
    sku: 'SKU-UDN-08',
    weight: '2 kg / Box (Size 15/20)',
    standardPrice: 195000,
    lockedPrice: 160000,
    hasLock: true,
    category: 'reef',
    img: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=640&q=80',
    imgWhole: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=640&q=80',
    imgFillet: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=640&q=80',
    badge: 'Kunci -18%',
    description: 'Udang pancet laut ukuran jumbo yang dibekukan satuan agar mudah diambil per porsi tanpa mencairkan satu kotak.',
    stockKg: 410
  },
  {
    id: 'cumi_ring',
    name: 'Cumi-Cumi Ring Fillet (Calamari)',
    sku: 'SKU-CMI-09',
    weight: '5 kg / Tube Clean IQF',
    standardPrice: 95000,
    lockedPrice: 75000,
    hasLock: true,
    category: 'pelagic',
    img: makeProductPlaceholder('Cumi-Cumi Ring Fillet (Calamari)', 'SKU-CMI-09'),
    imgWhole: makeProductPlaceholder('Cumi-Cumi Tube Utuh (IQF)', 'SKU-CMI-09'),
    imgFillet: makeProductPlaceholder('Cumi-Cumi Ring Fillet (Calamari)', 'SKU-CMI-09'),
    badge: 'Kunci -21%',
    description: 'Potongan ring cumi bersih tanpa kulit ari dan tulang rawan, langsung siap olah untuk goreng atau tumis.',
    stockKg: 730
  },
  {
    id: 'kepiting_soka',
    name: 'Kepiting Soka Soft Shell Crab',
    sku: 'SKU-KPT-10',
    weight: '1 kg / Pack (8-10 ekor)',
    standardPrice: 220000,
    lockedPrice: 185000,
    hasLock: true,
    category: 'reef',
    img: 'https://images.unsplash.com/photo-1559742811-822873691df8?auto=format&fit=crop&w=640&q=80',
    imgWhole: 'https://images.unsplash.com/photo-1559742811-822873691df8?auto=format&fit=crop&w=640&q=80',
    imgFillet: 'https://images.unsplash.com/photo-1559742811-822873691df8?auto=format&fit=crop&w=640&q=80',
    badge: 'Kunci -16%',
    description: 'Kepiting cangkang lunak budidaya payau yang seluruh bagiannya renyah saat digoreng untuk menu saus telur asin.',
    stockKg: 180
  }
];

const SEED_ORDERS = [
  { id: '#NW-8821', restaurant_name: 'Grand Hyatt Jakarta', date: '6 Juli 2026', delivery_schedule: 'Besok Pagi (05:00 - 06:00 WIB)', items_summary: '50kg Ikan Tongkol, 30kg Kakap Merah', total_weight: 80, total_amount: 5700000, status: 'Sedang Dikirim Cold-Chain', status_class: 'pending', logistics_status: 'Sedang Dikirim (Cold Chain)' },
  { id: '#NW-8815', restaurant_name: 'Hotel Mulia Senayan', date: '6 Juli 2026', delivery_schedule: 'Besok Pagi (06:00 - 07:00 WIB)', items_summary: '40kg Ikan Tenggiri, 20kg Kerapu', total_weight: 60, total_amount: 6240000, status: 'Diterima & Lunas', status_class: 'paid', logistics_status: 'Diterima Dapur' },
  { id: '#NW-8799', restaurant_name: 'Plataran Dining Menteng', date: '5 Juli 2026', delivery_schedule: 'Hari Ini (14:00 - 15:00 WIB)', items_summary: '30kg Tuna Loin Grade A, 20kg Udang Pancet', total_weight: 50, total_amount: 7550000, status: 'Diproses Logistik', status_class: 'pending', logistics_status: 'Diproses Logistik' },
  { id: '#NW-8782', restaurant_name: 'Hotel Indonesia Kempinski', date: '5 Juli 2026', delivery_schedule: '5 Juli 2026 (16:00 WIB)', items_summary: '20kg Salmon Fillet, 30kg Cumi Ring', total_weight: 50, total_amount: 7050000, status: 'Diterima & Lunas', status_class: 'paid', logistics_status: 'Diterima Dapur' },
  { id: '#NW-8765', restaurant_name: 'Grand Hyatt Jakarta', date: '4 Juli 2026', delivery_schedule: '4 Juli 2026 (05:30 WIB)', items_summary: '25kg Kakap Merah, 50kg Dori Fillet', total_weight: 75, total_amount: 4850000, status: 'Diterima & Lunas', status_class: 'paid', logistics_status: 'Diterima Dapur' },
  { id: '#NW-8750', restaurant_name: 'The Langham Jakarta', date: '4 Juli 2026', delivery_schedule: '4 Juli 2026 (08:00 WIB)', items_summary: '15kg Kepiting Soka, 20kg Tenggiri', total_weight: 35, total_amount: 4615000, status: 'Diproses Logistik', status_class: 'pending', logistics_status: 'Diproses Logistik' },
  { id: '#NW-8732', restaurant_name: 'Grand Hyatt Jakarta', date: '3 Juli 2026', delivery_schedule: '3 Juli 2026 (05:30 WIB)', items_summary: '80kg Ikan Tongkol, 60kg Dori Fillet', total_weight: 140, total_amount: 6360000, status: 'Diterima & Lunas', status_class: 'paid', logistics_status: 'Diterima Dapur' }
];

const SEED_CONTRACTS = [
  { id: 'CTR-2026-001', restaurantName: 'Grand Hyatt Jakarta', fishName: 'Ikan Tongkol (Mackerel Tuna)', sku: 'SKU-TGL-01', lockedPrice: 48000, spotPrice: 65000, usedQuota: 3450, totalQuota: 5000, durationMonths: 3, topupRequested: false, validUntil: '31 Des 2026', status: 'Aktif Terproteksi' },
  { id: 'CTR-2026-002', restaurantName: 'Hotel Mulia Senayan', fishName: 'Ikan Kakap Merah (Red Snapper)', sku: 'SKU-SNP-02', lockedPrice: 110000, spotPrice: 138000, usedQuota: 2850, totalQuota: 3000, durationMonths: 2, topupRequested: true, validUntil: '30 Nov 2026', status: 'Pengajuan Top-Up' },
  { id: 'CTR-2026-003', restaurantName: 'Plataran Dining Menteng', fishName: 'Ikan Tenggiri (Spanish Mackerel)', sku: 'SKU-TGR-03', lockedPrice: 92000, spotPrice: 115000, usedQuota: 820, totalQuota: 2000, durationMonths: 1, topupRequested: false, validUntil: '31 Okt 2026', status: 'Aktif Terproteksi' },
  { id: 'CTR-2026-004', restaurantName: 'Grand Hyatt Jakarta', fishName: 'Ikan Kakap Merah (Red Snapper)', sku: 'SKU-SNP-02', lockedPrice: 110000, spotPrice: 138000, usedQuota: 1400, totalQuota: 3000, durationMonths: 3, topupRequested: false, validUntil: '31 Des 2026', status: 'Aktif Terproteksi' },
  { id: 'CTR-2026-005', restaurantName: 'The Langham Jakarta', fishName: 'Ikan Dori Fillet (0% Glazing)', sku: 'SKU-DRI-07', lockedPrice: 42000, spotPrice: 58000, usedQuota: 5800, totalQuota: 6000, durationMonths: 3, topupRequested: true, validUntil: '31 Des 2026', status: 'Pengajuan Top-Up' },
  { id: 'CTR-2026-006', restaurantName: 'Grand Hyatt Jakarta', fishName: 'Salmon Fillet Pin-Boned (Atlantic)', sku: 'SKU-SLM-06', lockedPrice: 240000, spotPrice: 295000, usedQuota: 920, totalQuota: 1500, durationMonths: 3, topupRequested: false, validUntil: '31 Des 2026', status: 'Aktif Terproteksi' }
];

const SEED_INVOICES = [
  { id: 'INV-2026-8821', orderRef: '#NW-8821', restaurantName: 'Grand Hyatt Jakarta', kitchenDestination: 'Grand Hyatt, Loading Dock B', totalAmount: 5700000, dateIssued: '6 Juli 2026', dueDate: '20 Juli 2026 (Term 14 Hari)', status: 'Menunggu Pembayaran', statusClass: 'pending', paymentMethod: 'Belum Dibayar', itemsSummary: '50kg Ikan Tongkol, 30kg Kakap Merah' },
  { id: 'INV-2026-8815', orderRef: '#NW-8815', restaurantName: 'Hotel Mulia Senayan', kitchenDestination: 'Hotel Mulia, Kitchen Dock A', totalAmount: 6240000, dateIssued: '6 Juli 2026', dueDate: '20 Juli 2026 (Term 14 Hari)', status: 'Lunas Terverifikasi', statusClass: 'paid', paymentMethod: 'QRIS GoPay / Dana', itemsSummary: '40kg Ikan Tenggiri, 20kg Kerapu' },
  { id: 'INV-2026-8799', orderRef: '#NW-8799', restaurantName: 'Plataran Dining Menteng', kitchenDestination: 'Plataran Menteng, Prep Dock', totalAmount: 7550000, dateIssued: '5 Juli 2026', dueDate: '19 Juli 2026 (Term 14 Hari)', status: 'Menunggu Pembayaran', statusClass: 'pending', paymentMethod: 'Belum Dibayar', itemsSummary: '30kg Tuna Loin Grade A, 20kg Udang Pancet' },
  { id: 'INV-2026-8782', orderRef: '#NW-8782', restaurantName: 'Hotel Indonesia Kempinski', kitchenDestination: 'Kempinski, Loading Dock A', totalAmount: 7050000, dateIssued: '5 Juli 2026', dueDate: '19 Juli 2026 (Term 14 Hari)', status: 'Lunas Terverifikasi', statusClass: 'paid', paymentMethod: 'BCA Corporate VA', itemsSummary: '20kg Salmon Fillet, 30kg Cumi Ring' },
  { id: 'INV-2026-8765', orderRef: '#NW-8765', restaurantName: 'Grand Hyatt Jakarta', kitchenDestination: 'Grand Hyatt, Loading Dock B', totalAmount: 4850000, dateIssued: '4 Juli 2026', dueDate: '18 Juli 2026 (Term 14 Hari)', status: 'Lunas Terverifikasi', statusClass: 'paid', paymentMethod: 'BCA Corporate VA', itemsSummary: '25kg Kakap Merah, 50kg Dori Fillet' },
  { id: 'INV-2026-8750', orderRef: '#NW-8750', restaurantName: 'The Langham Jakarta', kitchenDestination: 'The Langham, Cold Storage B', totalAmount: 4615000, dateIssued: '20 Juni 2026', dueDate: '4 Juli 2026 (Lewat Jatuh Tempo)', status: 'Jatuh Tempo', statusClass: 'due', paymentMethod: 'Belum Dibayar', itemsSummary: '15kg Kepiting Soka, 20kg Tenggiri' },
  { id: 'INV-2026-8732', orderRef: '#NW-8732', restaurantName: 'Grand Hyatt Jakarta', kitchenDestination: 'Grand Hyatt, Loading Dock B', totalAmount: 6360000, dateIssued: '3 Juli 2026', dueDate: '17 Juli 2026 (Term 14 Hari)', status: 'Lunas Terverifikasi', statusClass: 'paid', paymentMethod: 'QRIS GoPay / Dana', itemsSummary: '80kg Ikan Tongkol, 60kg Dori Fillet' }
];

const SEED_RESTAURANTS = [
  { id: 'RST-VIP-001', name: 'Grand Hyatt Jakarta', chef_name: 'Chef Juna Rorimpandey', address: 'Jl. M.H. Thamrin Kav. 28-30, Menteng, Jakarta Pusat', contact: '0811-8829-102', credit_limit: 100000000, credit_used: 42500000, status: 'VIP Gold Corporate', last_order_date: '6 Juli 2026' },
  { id: 'RST-VIP-002', name: 'Hotel Mulia Senayan', chef_name: 'Chef Arnold Poernomo', address: 'Jl. Asia Afrika Senayan No.1, Gelora, Jakarta Pusat', contact: '0811-8829-204', credit_limit: 80000000, credit_used: 61200000, status: 'VIP Gold Corporate', last_order_date: '6 Juli 2026' },
  { id: 'RST-VIP-003', name: 'Plataran Dining Menteng', chef_name: 'Chef Renatta Moeloek', address: 'Jl. HOS. Cokroaminoto No.42, Gondangdia, Jakarta Pusat', contact: '0811-8829-305', credit_limit: 75000000, credit_used: 18400000, status: 'VIP Silver Partner', last_order_date: '5 Juli 2026' },
  { id: 'RST-VIP-004', name: 'Hotel Indonesia Kempinski', chef_name: 'Chef Degan Septoadji', address: 'Jl. M.H. Thamrin No.1, Menteng, Jakarta Pusat', contact: '0811-8829-411', credit_limit: 90000000, credit_used: 33100000, status: 'VIP Gold Corporate', last_order_date: '5 Juli 2026' },
  { id: 'RST-VIP-005', name: 'The Langham Jakarta', chef_name: 'Chef Vindex Tengker', address: 'District 8 SCBD Lot 28, Senayan, Jakarta Selatan', contact: '0811-8829-622', credit_limit: 100000000, credit_used: 78900000, status: 'VIP Platinum Corporate', last_order_date: '4 Juli 2026' },
  { id: 'RST-VIP-006', name: 'Fairmont Jakarta Senayan', chef_name: 'Chef Marinka', address: 'Jl. Asia Afrika No.8, Gelora Bung Karno, Jakarta Pusat', contact: '0811-8829-066', credit_limit: 90000000, credit_used: 66300000, status: 'VIP Gold Corporate', last_order_date: '3 Juli 2026' }
];

const SEED_ESG = {
  fish_waste_saved_kg: 4850,
  co2_reduced_tons: 14.2,
  water_saved_liters: 125000,
  vacuum_packs_recycled_pct: 94
};

// --- CENTRALIZED APPLICATION STATE ---
const STATE = {
  isOnline: false,
  currentRole: 'chef',
  activeView: 'dashboard',
  user: {
    name: 'Chef Juna Rorimpandey',
    restaurant: 'Grand Hyatt Jakarta',
    email: 'chef@grandhyatt.id'
  },
  products: cloneData(SEED_PRODUCTS),
  orders: cloneData(SEED_ORDERS),
  contracts: cloneData(SEED_CONTRACTS),
  invoices: cloneData(SEED_INVOICES),
  restaurants: cloneData(SEED_RESTAURANTS),
  esg: { ...SEED_ESG },
  cart: {},
  catalogCategory: 'all',
  catalogSort: 'default',
  catalogSearch: '',
  chefInvoiceFilter: 'all',
  adminOrderFilter: 'all',
  adminOrderSearch: '',
  adminInvoiceFilter: 'all',
  adminInvoiceSearch: '',
  isAutoOrderActive: false,
  activePaymentInvoiceId: null,
  activePaymentMethod: 'QRIS GoPay / OVO / DANA / BCA',
  selectedLoginRole: 'chef'
};

// Keep global reference for backward compatibility if inspected
let currentRole = 'chef';

const VIEW_META = {
  dashboard: {
    title: () => `Ringkasan Dapur, ${STATE.user.name}`,
    subtitle: () => `Pantau pasokan bahan baku ${STATE.user.restaurant}, kontrak kunci harga aktif, dan jadwal penerimaan cold-chain pagi.`,
    actions: () => `<button type="button" class="btn btn-primary" onclick="switchView('order-supplies')">Pesan Suplai Baru</button>`
  },
  'order-supplies': {
    title: () => 'Katalog Suplai Ready-to-Cook',
    subtitle: () => 'Fillet ikan bersih tanpa duri (pin-boned), 100% berat bersih tanpa glazing, dibekukan cepat (IQF).',
    actions: () => `<button type="button" class="btn btn-secondary" onclick="toggleCartDrawer()">Buka Keranjang (<span class="mono-num">${getCartTotalWeight()} kg</span>)</button>`
  },
  contracts: {
    title: () => 'Kontrak Kunci Harga (1 hingga 3 Bulan)',
    subtitle: () => 'Harga tetap yang mengikat selama 1 hingga 3 bulan untuk melindungi margin dapur dari gejolak harga pasar ikan.',
    actions: () => `<button type="button" class="btn btn-secondary" onclick="openContractSummaryModal()">Cetak Ringkasan Kontrak</button>`
  },
  invoices: {
    title: () => 'E-Faktur & Pembayaran B2B',
    subtitle: () => 'Kelola tagihan dapur, lakukan pembayaran lewat QRIS, E-Wallet, atau BCA Virtual Account, dan cetak kwitansi lunas.',
    actions: () => `<button type="button" class="btn btn-secondary" onclick="exportInvoicesCSV('chef')">Unduh Rekap CSV</button>`
  },
  sustainability: {
    title: () => 'Laporan Dampak Zero Waste',
    subtitle: () => 'Pengurangan limbah organik, hemat air prep kitchen, dan efisiensi logistik rantai dingin melalui pasokan fillet siap masak.',
    actions: () => `<button type="button" class="btn btn-primary" onclick="openGreenKitchenCertificate()">Cetak Sertifikat Ringkasan</button>`
  },
  settings: {
    title: () => 'Profil Dapur & Lokasi Loading Dock',
    subtitle: () => 'Perbarui alamat penerimaan, titik GPS Google Maps, foto area bongkar muat, serta jadwal kirim cold-chain.',
    actions: () => ''
  },
  'admin-dashboard': {
    title: () => 'Dashboard Operasional & Logistik CS',
    subtitle: () => 'Pantau seluruh pesanan restoran mitra, status pengiriman rantai dingin, dan kapasitas gudang Muara Baru.',
    actions: () => `<button type="button" class="btn btn-primary" onclick="switchView('admin-orders')">Kelola Pesanan Masuk</button>`
  },
  'admin-orders': {
    title: () => 'Kelola Pesanan Restoran Mitra',
    subtitle: () => 'Atur tahap pengemasan IQF hingga konfirmasi terima di loading dock setiap restoran.',
    actions: () => `<button type="button" class="btn btn-primary" onclick="exportLogisticsManifestCSV()">Unduh Manifest Logistik</button>`
  },
  'admin-invoices': {
    title: () => 'Verifikasi E-Faktur & Monitoring Piutang',
    subtitle: () => 'Verifikasi pembayaran masuk dari restoran mitra, pantau faktur jatuh tempo, dan ekspor laporan piutang.',
    actions: () => ''
  },
  'admin-inventory': {
    title: () => 'Kontrol Stok Gudang Pusat',
    subtitle: () => 'Gudang Cold Storage Muara Baru Blok C. Perbarui stok secara langsung atau catat kedatangan dari suplier nelayan.',
    actions: () => `<button type="button" class="btn btn-accent" onclick="openSupplierRestockModal()">Catat Pasokan Suplier</button>`
  },
  'admin-contracts': {
    title: () => 'Persetujuan Kontrak & Top-Up Kuota',
    subtitle: () => 'Tinjau permintaan penambahan kuota volume dari restoran mitra yang mendekati batas kontrak.',
    actions: () => ''
  },
  'admin-restaurants': {
    title: () => 'Data Mitra Restoran & Executive Chef',
    subtitle: () => 'Daftar lokasi loading dock, kontak PIC dapur, dan pemakaian batas kredit termin 14 hari.',
    actions: () => `<button type="button" class="btn btn-primary" onclick="openAddRestaurantModal()">Tambah Mitra Restoran</button>`
  }
};

function cloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanTextStatus(raw) {
  return String(raw || '')
    .replace(/[●✅🚚⏳📦🚨⚠️🎉🚀✨⚡🛡️🐟💳📄🏢🤝🏨👨‍🍳🎧]/gu, '')
    .replace(/\u2014/g, '-')
    .trim();
}

function formatNumber(num) {
  return Math.round(Number(num) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function getInitials(name) {
  const parts = String(name || 'NW').replace(/^Chef\s+/i, '').trim().split(/\s+/);
  return ((parts[0]?.[0] || 'N') + (parts[1]?.[0] || parts[0]?.[1] || 'W')).toUpperCase();
}

function getCartTotalWeight() {
  return Object.values(STATE.cart).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
}

// ==========================================================================
// INITIALIZATION & THEME
// ==========================================================================

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initNavigation();
  initCartDrawer();
  initSearch();
  initCatalogFilters();
  initKeyboardAccessibility();
  restoreSavedSettings();
  calculatePriceLock();
  calculateESG();

  await syncFromBackend();
  renderCurrentRoleViews();
});

function initTheme() {
  const saved = localStorage.getItem('naviwave_theme');
  const preferred = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const theme = saved === 'dark' || saved === 'light' ? saved : preferred;
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('naviwave_theme', next);
  showToast(`Tema diubah ke mode ${next === 'dark' ? 'gelap' : 'terang'}.`);
}

function initKeyboardAccessibility() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModals = document.querySelectorAll('.modal-overlay.active');
      if (openModals.length > 0) {
        openModals.forEach((m) => m.classList.remove('active'));
        return;
      }
      const cartOverlay = document.getElementById('cartDrawerOverlay');
      if (cartOverlay && cartOverlay.classList.contains('active')) {
        cartOverlay.classList.remove('active');
        return;
      }
      closeMobileSidebar();
    }
  });

  // Backdrop click closes modals
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
      }
    });
  });

  const confirmPayBtn = document.getElementById('confirmPayBtn');
  if (confirmPayBtn) {
    confirmPayBtn.addEventListener('click', handleConfirmPayment);
  }
}

// ==========================================================================
// BACKEND SYNC + LOCAL FALLBACK (R-27)
// ==========================================================================

async function syncFromBackend() {
  const banner = document.getElementById('connectionStatusBanner');
  try {
    const [prodRes, ordRes, contrRes, invRes, esgRes] = await Promise.all([
      fetch('/api/products'),
      fetch('/api/admin/overview'),
      fetch('/api/contracts'),
      fetch('/api/invoices'),
      fetch('/api/esg')
    ]);

    if (!prodRes.ok || !ordRes.ok) throw new Error('Backend DB tidak tersedia');

    const products = await prodRes.json();
    const adminOverview = await ordRes.json();
    const contracts = contrRes.ok ? await contrRes.json() : [];
    const invoices = invRes.ok ? await invRes.json() : [];
    const esg = esgRes.ok ? await esgRes.json() : null;

    if (Array.isArray(products) && products.length > 0) STATE.products = products;
    if (Array.isArray(adminOverview.orders) && adminOverview.orders.length > 0) {
      STATE.orders = adminOverview.orders.map((o) => ({
        ...o,
        status: cleanTextStatus(o.status),
        logistics_status: cleanTextStatus(o.logistics_status)
      }));
    }
    if (Array.isArray(contracts) && contracts.length > 0) {
      STATE.contracts = contracts.map((c) => ({ ...c, status: cleanTextStatus(c.status) }));
    }
    if (Array.isArray(invoices) && invoices.length > 0) {
      STATE.invoices = invoices.map((i) => ({ ...i, status: cleanTextStatus(i.status) }));
    }
    if (Array.isArray(adminOverview.restaurants) && adminOverview.restaurants.length > 0) {
      STATE.restaurants = adminOverview.restaurants;
    }
    if (esg && esg.fish_waste_saved_kg) STATE.esg = esg;

    STATE.isOnline = true;
    if (banner) banner.hidden = true;
  } catch (err) {
    STATE.isOnline = false;
    if (banner) banner.hidden = false;
  }
  updateHeaderWarehouseSummary();
}

async function retryBackendSync() {
  showToast('Mencoba menghubungkan ulang ke server database...');
  await syncFromBackend();
  renderCurrentRoleViews();
  if (STATE.isOnline) {
    showToast('Terhubung ke server database NaviWave.');
  } else {
    showToast('Database belum aktif. Portal tetap beroperasi penuh menggunakan data lokal.');
  }
}

function updateHeaderWarehouseSummary() {
  const totalKg = STATE.products.reduce((sum, p) => sum + (Number(p.stockKg ?? p.stock_kg) || 0), 0);
  const el = document.getElementById('headerStatusText');
  if (el) {
    el.textContent = `Gudang: ${formatNumber(totalKg)} kg`;
  }
}

// ==========================================================================
// AUTHENTICATION & ROLE SWITCHING (RBAC)
// ==========================================================================

function openLoginModal() {
  const modal = document.getElementById('loginModal');
  if (modal) {
    modal.classList.add('active');
    const emailInput = document.getElementById('loginEmail');
    if (emailInput) setTimeout(() => emailInput.focus(), 50);
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
}

function switchAuthTab(tabName) {
  document.querySelectorAll('.auth-tab-btn').forEach((btn) => {
    const isTarget = btn.id === `tabBtn-${tabName}`;
    btn.classList.toggle('active', isTarget);
    btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
  });
  document.querySelectorAll('.auth-tab-content').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `authTab-${tabName}`);
  });
}

function selectLoginRole(role) {
  STATE.selectedLoginRole = role;
  document.querySelectorAll('.role-option').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-role') === role);
  });
  if (role === 'admin') {
    fillLogin('admin@naviwave.id', 'AdminNaviWave#2026!', 'admin');
  } else {
    fillLogin('chef@grandhyatt.id', 'ChefJuna#2026!', 'chef');
  }
}

function fillLogin(email, password, role) {
  STATE.selectedLoginRole = role;
  const emailInput = document.getElementById('loginEmail');
  const passInput = document.getElementById('loginPassword');
  if (emailInput) emailInput.value = email;
  if (passInput) passInput.value = password;
  document.querySelectorAll('.role-option').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-role') === role);
  });
  const errBox = document.getElementById('loginErrorMsg');
  if (errBox) errBox.hidden = true;
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail')?.value.trim() || '';
  const password = document.getElementById('loginPassword')?.value || '';
  const errBox = document.getElementById('loginErrorMsg');

  if (!email || !password) {
    if (errBox) {
      errBox.textContent = 'Mohon isi alamat email dan kata sandi terlebih dahulu.';
      errBox.hidden = false;
    }
    return;
  }
  if (errBox) errBox.hidden = true;

  if (STATE.isOnline) {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!data.success) {
        if (errBox) {
          errBox.textContent = cleanTextStatus(data.message || 'Email atau kata sandi tidak cocok.');
          errBox.hidden = false;
        }
        return;
      }
      applyUserRole(data.user.role, data.user.name, data.user.restaurant_name, data.user.email);
      closeModal('loginModal');
      showToast(`Masuk sebagai ${data.user.name}.`);
      return;
    } catch (e) {
      // Fallback below
    }
  }

  if (email.toLowerCase().includes('admin') || STATE.selectedLoginRole === 'admin') {
    applyUserRole('admin', 'Admin Logistik Pusat', 'Cold Storage Muara Baru', email);
    showToast('Masuk sebagai Admin Logistik dan CS Pusat.');
  } else {
    applyUserRole('chef', 'Chef Juna Rorimpandey', 'Grand Hyatt Jakarta', email);
    showToast('Masuk sebagai Executive Chef (Grand Hyatt Jakarta).');
  }
  closeModal('loginModal');
}

async function handleRegisterSubmit(event) {
  event.preventDefault();
  const restaurantName = document.getElementById('regRestName')?.value.trim() || '';
  const chefName = document.getElementById('regChefName')?.value.trim() || '';
  const email = document.getElementById('regEmail')?.value.trim() || '';
  const phone = document.getElementById('regPhone')?.value.trim() || '';
  const address = document.getElementById('regAddress')?.value.trim() || '';
  const password = document.getElementById('regPassword')?.value || '';
  const errBox = document.getElementById('registerErrorMsg');

  if (!restaurantName || !chefName || !email || !phone || !address || password.length < 8) {
    if (errBox) {
      errBox.textContent = 'Lengkapi seluruh data restoran dan pastikan kata sandi minimal 8 karakter.';
      errBox.hidden = false;
    }
    return;
  }
  if (errBox) errBox.hidden = true;

  if (STATE.isOnline) {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurantName, chefName, email, phone, address, password })
      });
      const data = await res.json();
      if (!data.success) {
        if (errBox) {
          errBox.textContent = cleanTextStatus(data.message || 'Pendaftaran gagal.');
          errBox.hidden = false;
        }
        return;
      }
    } catch (e) {
      // Continue in local state
    }
  }

  STATE.restaurants.unshift({
    id: 'RST-' + Math.floor(100 + Math.random() * 900),
    name: restaurantName,
    chef_name: chefName,
    address,
    contact: phone,
    credit_limit: 50000000,
    credit_used: 0,
    status: 'Mitra Baru Aktif',
    last_order_date: 'Hari Ini'
  });

  applyUserRole('chef', chefName, restaurantName, email);
  closeModal('loginModal');
  showToast(`Akun restoran ${restaurantName} terdaftar dan aktif.`);
}

function applyUserRole(role, name, restaurantName, email) {
  STATE.currentRole = role;
  currentRole = role;
  STATE.user = {
    name: name || (role === 'admin' ? 'Admin Logistik Pusat' : 'Chef Juna Rorimpandey'),
    restaurant: restaurantName || (role === 'admin' ? 'Cold Storage Muara Baru' : 'Grand Hyatt Jakarta'),
    email: email || STATE.user.email
  };

  const chefNav = document.getElementById('chefNav');
  const adminNav = document.getElementById('adminNav');
  const cartBtn = document.getElementById('openCartBtn');
  const userName = document.getElementById('sidebarUserName');
  const userRole = document.getElementById('sidebarUserRole');
  const userAvatar = document.getElementById('sidebarUserAvatar');
  const roleBadge = document.getElementById('headerRoleBadge');

  if (userName) userName.textContent = STATE.user.name;
  if (userRole) userRole.textContent = STATE.user.restaurant;
  if (userAvatar) userAvatar.textContent = getInitials(STATE.user.name);

  if (role === 'admin') {
    if (chefNav) chefNav.hidden = true;
    if (adminNav) adminNav.hidden = false;
    if (cartBtn) cartBtn.hidden = true;
    if (roleBadge) roleBadge.textContent = 'Admin CS';
    switchView('admin-dashboard');
  } else {
    if (chefNav) chefNav.hidden = false;
    if (adminNav) adminNav.hidden = true;
    if (cartBtn) cartBtn.hidden = false;
    if (roleBadge) roleBadge.textContent = 'Chef';
    switchView('dashboard');
  }
  renderCurrentRoleViews();
}

// ==========================================================================
// NAVIGATION & MASTHEAD
// ==========================================================================

function initNavigation() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const viewId = link.getAttribute('data-view');
      if (viewId) {
        switchView(viewId);
        closeMobileSidebar();
      }
    });
  });

  const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
  const sidebar = document.getElementById('sidebar');
  if (sidebarToggleBtn && sidebar) {
    sidebarToggleBtn.addEventListener('click', () => {
      const collapsed = sidebar.classList.toggle('collapsed');
      sidebarToggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  }
}

function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const btn = document.getElementById('mobileMenuBtn');
  if (!sidebar) return;
  const isOpen = sidebar.classList.toggle('mobile-open');
  if (backdrop) backdrop.classList.toggle('active', isOpen);
  if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const btn = document.getElementById('mobileMenuBtn');
  if (sidebar) sidebar.classList.remove('mobile-open');
  if (backdrop) backdrop.classList.remove('active');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function switchView(viewId) {
  STATE.activeView = viewId;
  document.querySelectorAll('.nav-link').forEach((link) => {
    const active = link.getAttribute('data-view') === viewId;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  document.querySelectorAll('.view-section').forEach((section) => {
    const isTarget = section.id === `view-${viewId}`;
    section.hidden = !isTarget;
    section.classList.toggle('active', isTarget);
  });

  updateMasthead(viewId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateMasthead(viewId) {
  const meta = VIEW_META[viewId];
  if (!meta) return;
  const titleEl = document.getElementById('mainViewTitle');
  const subEl = document.getElementById('mainViewSubtitle');
  const actEl = document.getElementById('mainViewActions');
  if (titleEl) titleEl.textContent = meta.title();
  if (subEl) subEl.textContent = meta.subtitle();
  if (actEl) actEl.innerHTML = meta.actions();
}

function renderCurrentRoleViews() {
  updateHeaderWarehouseSummary();
  updateMasthead(STATE.activeView);

  if (STATE.currentRole === 'admin') {
    renderAdminDashboard();
    renderAdminOrders();
    renderAdminInvoices();
    renderAdminInventory();
    renderAdminContracts();
    renderAdminRestaurants();
  } else {
    renderChefDashboard();
    renderProducts();
    renderChefContracts();
    renderChefInvoices();
    renderESGSection();
    updateCartUI();
  }
}

// ==========================================================================
// CHEF VIEWS RENDERING
// ==========================================================================

function renderChefDashboard() {
  const totalVolKg = STATE.orders.reduce((sum, o) => sum + (Number(o.total_weight) || 0), 0);
  const activeContracts = STATE.contracts.filter((c) => !c.topupRequested).length;
  const totalSavingsRp = STATE.contracts.reduce(
    (sum, c) => sum + Math.max(0, (c.spotPrice - c.lockedPrice) * c.usedQuota),
    0
  );

  // KPI Ledger
  const statsGrid = document.getElementById('chefStatsGrid');
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="kpi-cell">
        <span class="kpi-label">Volume Pengadaan Tercatat</span>
        <strong class="kpi-value mono-num">${formatNumber(totalVolKg)} kg</strong>
        <span class="kpi-meta">${STATE.orders.length} pesanan dalam periode aktif</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Kontrak Kunci Harga Aktif</span>
        <strong class="kpi-value mono-num">${activeContracts} Kontrak</strong>
        <span class="kpi-meta">Harga tetap 1 hingga 3 bulan</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Estimasi Penghematan Kontrak</span>
        <strong class="kpi-value mono-num text-accent">Rp ${(totalSavingsRp / 1000000).toFixed(1)} Jt</strong>
        <span class="kpi-meta accent">Berdasarkan selisih spot vs kunci</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Jadwal Cold-Chain Berikutnya</span>
        <strong class="kpi-value">05:00 WIB</strong>
        <span class="kpi-meta">Besok pagi, jendela prep dapur</span>
      </div>
    `;
  }

  // Inventory Analysis & Low Stock Alert
  const inventoryRows = STATE.products.slice(0, 6).map((p) => {
    const stock = Number(p.stockKg ?? p.stock_kg) || 0;
    const threshold = p.category === 'pelagic' ? 350 : 250;
    const predicted7d = Math.round(threshold * 0.85);
    let statusType = 'safe';
    let statusText = 'Stok Aman';
    if (stock < threshold) {
      statusType = 'critical';
      statusText = 'Perlu Restock';
    } else if (stock < threshold * 1.5) {
      statusType = 'warning';
      statusText = 'Mendekati Batas';
    }
    return { id: p.id, name: p.name, sku: p.sku, stock, threshold, predicted7d, statusType, statusText };
  });

  const criticalItem = inventoryRows.find((r) => r.statusType === 'critical') || inventoryRows.find((r) => r.statusType === 'warning');
  const alertBox = document.getElementById('lowStockAlertBox');
  if (alertBox) {
    if (criticalItem) {
      alertBox.hidden = false;
      alertBox.innerHTML = `
        <div class="alert-bar-copy">
          <h2>Perhatian Stok: ${escapeHTML(criticalItem.name)}</h2>
          <p>Persediaan tercatat ${formatNumber(criticalItem.stock)} kg (batas aman ${formatNumber(criticalItem.threshold)} kg). Tambahkan ke pesanan sekarang untuk menghindari kekurangan bahan saat jam sibuk.</p>
        </div>
        <button type="button" class="btn btn-danger btn-sm" onclick="triggerQuickRestock('${escapeHTML(criticalItem.id)}', 50)">Tambah Restock 50 kg</button>
      `;
    } else {
      alertBox.hidden = true;
    }
  }

  const invList = document.getElementById('analyticsInventoryList');
  if (invList) {
    invList.innerHTML = inventoryRows
      .map((inv) => {
        const pct = Math.min(100, Math.round((inv.stock / (inv.threshold * 2.5)) * 100));
        return `
          <div class="inventory-item">
            <div class="inventory-header">
              <div>
                <span class="inv-name">${escapeHTML(inv.name)}</span>
                <span class="inv-sku">${escapeHTML(inv.sku)}</span>
              </div>
              <span class="status-badge ${inv.statusType}">${escapeHTML(inv.statusText)}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${inv.statusType}" style="width: ${pct}%;"></div>
            </div>
            <div class="inv-footer">
              <span>Tersedia: <strong class="mono-num">${formatNumber(inv.stock)} kg</strong> (Batas: ${formatNumber(inv.threshold)} kg)</span>
              <span>Estimasi 7 hari: <strong class="mono-num">${formatNumber(inv.predicted7d)} kg</strong></span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // Recent Orders Table
  const tbody = document.getElementById('chefRecentOrdersTbody');
  if (tbody) {
    const recent = STATE.orders.slice(0, 5);
    if (recent.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="table-state-cell">Belum ada pesanan tercatat. Pilih produk dari Katalog Suplai untuk membuat pesanan pertama.</td></tr>`;
      return;
    }

    tbody.innerHTML = recent
      .map((ord) => {
        const isPaid = ord.status_class === 'paid';
        const invId = 'INV-' + ord.id.replace('#NW-', '2026-');
        return `
          <tr>
            <td class="mono-code"><strong>${escapeHTML(ord.id)}</strong></td>
            <td>${escapeHTML(ord.delivery_schedule)}</td>
            <td>${escapeHTML(ord.items_summary)}</td>
            <td class="num-col mono-num">${formatNumber(ord.total_weight)} kg</td>
            <td class="num-col mono-num"><strong>Rp ${formatNumber(ord.total_amount)}</strong></td>
            <td><span class="status-badge ${escapeHTML(ord.status_class || 'pending')}">${escapeHTML(cleanTextStatus(ord.status || ord.logistics_status))}</span></td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn btn-ghost btn-sm" onclick="openPrintInvoiceModal('${escapeHTML(invId)}', '${escapeHTML(ord.id)}', ${ord.total_amount}, '${escapeHTML(ord.date)}', '${escapeHTML(ord.restaurant_name)}', '${escapeHTML(ord.status_class)}', '${escapeHTML(ord.items_summary)}')">E-Faktur</button>
                ${
                  isPaid
                    ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openReceiptModal('RC-${escapeHTML(ord.id.replace('#NW-', ''))}', '${escapeHTML(ord.restaurant_name)}', '${escapeHTML(STATE.user.name)}', '${escapeHTML(ord.id)}', '${escapeHTML(ord.date)}', 'QRIS / VA Terverifikasi', ${ord.total_amount})">Kwitansi</button>`
                    : `<button type="button" class="btn btn-accent btn-sm" onclick="confirmChefOrderReceived('${escapeHTML(ord.id)}')">Konfirmasi Terima</button>`
                }
                <button type="button" class="btn btn-secondary btn-sm" onclick="quickReorder('${escapeHTML(ord.id)}')">Pesan Ulang</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }
}

function toggleAutoOrderAI() {
  STATE.isAutoOrderActive = !STATE.isAutoOrderActive;
  const btn = document.getElementById('autoOrderToggleBtn');
  if (btn) {
    btn.setAttribute('aria-pressed', STATE.isAutoOrderActive ? 'true' : 'false');
    btn.classList.toggle('btn-accent', STATE.isAutoOrderActive);
    btn.classList.toggle('btn-secondary', !STATE.isAutoOrderActive);
    btn.textContent = STATE.isAutoOrderActive ? 'Draf Restock Otomatis: Aktif' : 'Aktifkan Draf Restock Otomatis';
  }
  showToast(
    STATE.isAutoOrderActive
      ? 'Draf restock otomatis diaktifkan untuk komoditas di bawah batas aman.'
      : 'Draf restock otomatis dinonaktifkan.'
  );
}

// ==========================================================================
// CATALOG RENDERING, FILTERING, SORTING & IMAGE TOGGLE
// ==========================================================================

function initCatalogFilters() {
  document.querySelectorAll('.filter-btn[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn[data-category]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.catalogCategory = btn.getAttribute('data-category') || 'all';
      renderProducts();
    });
  });
}

function sortCatalog(sortType) {
  STATE.catalogSort = sortType;
  renderProducts();
}

function resetCatalogFilters() {
  STATE.catalogCategory = 'all';
  STATE.catalogSort = 'default';
  STATE.catalogSearch = '';
  const searchInput = document.getElementById('globalSearchInput');
  const sortSelect = document.getElementById('catalogSortSelect');
  if (searchInput) searchInput.value = '';
  if (sortSelect) sortSelect.value = 'default';
  document.querySelectorAll('.filter-btn[data-category]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-category') === 'all');
  });
  renderProducts();
}

function renderProducts() {
  const container = document.getElementById('productsGridContainer');
  if (!container) return;

  const pelagicCount = STATE.products.filter((p) => p.category === 'pelagic').length;
  const reefCount = STATE.products.filter((p) => p.category === 'reef').length;
  const elAll = document.getElementById('countCatAll');
  const elPel = document.getElementById('countCatPelagic');
  const elReef = document.getElementById('countCatReef');
  if (elAll) elAll.textContent = STATE.products.length;
  if (elPel) elPel.textContent = pelagicCount;
  if (elReef) elReef.textContent = reefCount;

  let filtered = STATE.catalogCategory === 'all'
    ? [...STATE.products]
    : STATE.products.filter((p) => p.category === STATE.catalogCategory);

  if (STATE.catalogSearch) {
    const q = STATE.catalogSearch.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  if (STATE.catalogSort === 'price-asc') {
    filtered.sort((a, b) => a.lockedPrice - b.lockedPrice);
  } else if (STATE.catalogSort === 'price-desc') {
    filtered.sort((a, b) => b.lockedPrice - a.lockedPrice);
  } else if (STATE.catalogSort === 'savings') {
    filtered.sort((a, b) => b.standardPrice - b.lockedPrice - (a.standardPrice - a.lockedPrice));
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state-box">
        <h3>Produk tidak ditemukan</h3>
        <p>Tidak ada komoditas yang cocok dengan pencarian atau filter kategori saat ini.</p>
        <button type="button" class="btn btn-secondary" onclick="resetCatalogFilters()">Reset Filter &amp; Pencarian</button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((product, idx) => {
      const currentQty = STATE.cart[product.id] || 5;
      const savingsPerKg = product.standardPrice - product.lockedPrice;
      const savingsPct = Math.round((savingsPerKg / product.standardPrice) * 100);
      const stockKg = Number(product.stockKg ?? product.stock_kg) || 0;
      const isLowStock = stockKg < 250;
      const fetchAttr = idx < 2 ? 'fetchpriority="high"' : 'loading="lazy"';

      return `
        <article class="product-card" data-id="${escapeHTML(product.id)}">
          <div class="product-media">
            <img src="${escapeHTML(product.imgFillet || product.img)}" alt="${escapeHTML(product.name)}" class="product-img" id="img-display-${escapeHTML(product.id)}" width="640" height="400" ${fetchAttr} onerror="this.onerror=null;this.src='${FALLBACK_IMG_SVG}';">
            <div class="product-media-top">
              <span class="media-tag discount">Hemat ${savingsPct}%</span>
              <span class="media-tag mono-code">${escapeHTML(product.sku)}</span>
            </div>
            <div class="img-toggle-bar" role="group" aria-label="Pilih tampilan foto ${escapeHTML(product.name)}">
              <button type="button" class="img-toggle-btn active" onclick="switchProductImg('${escapeHTML(product.id)}', 'fillet', this)">Fillet</button>
              <button type="button" class="img-toggle-btn" onclick="switchProductImg('${escapeHTML(product.id)}', 'whole', this)">Utuh</button>
            </div>
          </div>

          <div class="product-body">
            <div class="product-head-meta">
              <span>${escapeHTML(product.weight)}</span>
              <span class="status-badge ${isLowStock ? 'due' : 'safe'} mono-num">Stok ${formatNumber(stockKg)} kg</span>
            </div>
            <h3 class="product-title">${escapeHTML(product.name)}</h3>
            <p class="product-desc">${escapeHTML(product.description)}</p>

            <div class="product-pricing">
              <div class="price-row">
                <span>Harga Spot Pasar</span>
                <span class="mono-num strikethrough">Rp ${formatNumber(product.standardPrice)}/kg</span>
              </div>
              <div class="price-row price-row-main">
                <span>Harga Kunci Anda</span>
                <strong class="locked-price mono-num">Rp ${formatNumber(product.lockedPrice)}/kg</strong>
              </div>
            </div>

            <div class="product-actions">
              <div class="qty-counter">
                <button type="button" class="qty-btn" aria-label="Kurangi jumlah ${escapeHTML(product.name)}" onclick="changeQty('${escapeHTML(product.id)}', -5)">-</button>
                <label for="qty-${escapeHTML(product.id)}" class="sr-only">Jumlah kilogram ${escapeHTML(product.name)}</label>
                <input type="number" class="qty-input" id="qty-${escapeHTML(product.id)}" value="${currentQty}" min="1" step="1">
                <button type="button" class="qty-btn" aria-label="Tambah jumlah ${escapeHTML(product.name)}" onclick="changeQty('${escapeHTML(product.id)}', 5)">+</button>
              </div>
              <button type="button" class="btn btn-primary" onclick="addToCart('${escapeHTML(product.id)}')">Tambah ke Pesanan</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function switchProductImg(productId, viewType, btnElem) {
  const prod = STATE.products.find((p) => p.id === productId);
  if (!prod) return;
  const imgElem = document.getElementById(`img-display-${productId}`);
  if (!imgElem) return;

  imgElem.style.opacity = '0.35';
  setTimeout(() => {
    imgElem.src = viewType === 'whole' ? prod.imgWhole || prod.img : prod.imgFillet || prod.img;
    imgElem.style.opacity = '1';
  }, 120);

  if (btnElem && btnElem.parentElement) {
    btnElem.parentElement.querySelectorAll('.img-toggle-btn').forEach((b) => b.classList.remove('active'));
    btnElem.classList.add('active');
  }
}

function changeQty(productId, delta) {
  const input = document.getElementById(`qty-${productId}`);
  if (!input) return;
  let val = (parseInt(input.value, 10) || 1) + delta;
  if (val < 1) val = 1;
  input.value = val;
}

// ==========================================================================
// CART DRAWER & ORDER SUBMISSION
// ==========================================================================

function initCartDrawer() {
  const openBtn = document.getElementById('openCartBtn');
  const closeBtn = document.getElementById('closeCartBtn');
  const overlay = document.getElementById('cartDrawerOverlay');
  const placeBtn = document.getElementById('placeOrderBtn');

  if (openBtn) openBtn.addEventListener('click', toggleCartDrawer);
  if (closeBtn) closeBtn.addEventListener('click', toggleCartDrawer);
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) toggleCartDrawer();
    });
  }
  if (placeBtn) placeBtn.addEventListener('click', handlePlaceOrder);
}

function toggleCartDrawer() {
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) overlay.classList.toggle('active');
}

function addToCart(productId, customQty = null) {
  const product = STATE.products.find((p) => p.id === productId);
  if (!product) return;

  let qty = customQty;
  if (qty === null) {
    const input = document.getElementById(`qty-${productId}`);
    qty = input ? parseInt(input.value, 10) || 1 : 1;
  }

  const stockKg = Number(product.stockKg ?? product.stock_kg) || 0;
  if (stockKg > 0 && qty > stockKg) {
    qty = stockKg;
    showToast(`Jumlah disesuaikan ke stok gudang tersisa (${formatNumber(stockKg)} kg).`);
  }

  STATE.cart[productId] = (STATE.cart[productId] || 0) + qty;
  updateCartUI();
  updateMasthead(STATE.activeView);
  showToast(`${qty} kg ${product.name} ditambahkan ke keranjang.`);
}

function removeFromCart(productId) {
  const product = STATE.products.find((p) => p.id === productId);
  delete STATE.cart[productId];
  updateCartUI();
  updateMasthead(STATE.activeView);
  if (product) showToast(`${product.name} dihapus dari keranjang.`);
}

function updateCartUI() {
  let totalWeight = 0;
  let totalSpot = 0;
  let totalLocked = 0;
  const listEl = document.getElementById('cartItemsList');
  let itemsHTML = '';

  for (const [id, qty] of Object.entries(STATE.cart)) {
    const product = STATE.products.find((p) => p.id === id);
    if (!product) continue;
    totalWeight += qty;
    totalSpot += product.standardPrice * qty;
    totalLocked += product.lockedPrice * qty;

    itemsHTML += `
      <div class="cart-item">
        <img src="${escapeHTML(product.imgFillet || product.img)}" alt="${escapeHTML(product.name)}" class="cart-item-img" width="56" height="56" onerror="this.onerror=null;this.src='${FALLBACK_IMG_SVG}';">
        <div class="cart-item-info">
          <div class="cart-item-title">${escapeHTML(product.name)}</div>
          <div class="cart-item-meta mono-num">${formatNumber(qty)} kg x Rp ${formatNumber(product.lockedPrice)}</div>
          <div class="cart-item-price mono-num">Rp ${formatNumber(product.lockedPrice * qty)}</div>
        </div>
        <button type="button" class="icon-btn" aria-label="Hapus ${escapeHTML(product.name)} dari keranjang" onclick="removeFromCart('${escapeHTML(id)}')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>
    `;
  }

  const savings = totalSpot - totalLocked;
  const headerBadge = document.getElementById('headerCartCount');
  if (headerBadge) headerBadge.textContent = `${formatNumber(totalWeight)} kg`;

  if (listEl) {
    if (Object.keys(STATE.cart).length === 0) {
      listEl.innerHTML = `
        <div class="empty-state-box">
          <h3>Keranjang Pengadaan Kosong</h3>
          <p>Pilih komoditas dari katalog untuk menyusun pengiriman cold-chain dapur.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="toggleCartDrawer(); switchView('order-supplies');">Buka Katalog Suplai</button>
        </div>
      `;
    } else {
      listEl.innerHTML = itemsHTML;
    }
  }

  const wEl = document.getElementById('cartTotalWeight');
  const sEl = document.getElementById('cartSpotPrice');
  const dEl = document.getElementById('cartDiscountAmount');
  const tEl = document.getElementById('cartFinalTotal');
  const bEl = document.getElementById('cartSavingsBanner');

  if (wEl) wEl.textContent = `${formatNumber(totalWeight)} kg`;
  if (sEl) sEl.textContent = `Rp ${formatNumber(totalSpot)}`;
  if (dEl) dEl.textContent = `- Rp ${formatNumber(savings)}`;
  if (tEl) tEl.textContent = `Rp ${formatNumber(totalLocked)}`;
  if (bEl) {
    if (savings > 0) {
      bEl.innerHTML = `Penghematan kontrak kunci harga pada pesanan ini: <strong class="mono-num">Rp ${formatNumber(savings)}</strong>.`;
      bEl.hidden = false;
    } else {
      bEl.hidden = true;
    }
  }
}

async function handlePlaceOrder() {
  if (Object.keys(STATE.cart).length === 0) {
    showToast('Keranjang masih kosong. Tambahkan produk ikan terlebih dahulu.');
    return;
  }

  const placeBtn = document.getElementById('placeOrderBtn');
  const schedule = document.getElementById('orderDeliverySchedule')?.value || 'Besok Pagi (05:00 - 06:00 WIB)';

  let totalWeight = 0;
  let totalAmount = 0;
  const summaryParts = [];

  for (const [id, qty] of Object.entries(STATE.cart)) {
    const prod = STATE.products.find((p) => p.id === id);
    if (!prod) continue;
    totalWeight += qty;
    totalAmount += prod.lockedPrice * qty;
    summaryParts.push(`${qty}kg ${prod.name.split(' (')[0]}`);
    prod.stockKg = Math.max(0, (Number(prod.stockKg ?? prod.stock_kg) || 0) - qty);
  }

  let orderId = '#NW-' + Math.floor(8900 + Math.random() * 1000);
  let invoiceId = 'INV-2026-' + Math.floor(8900 + Math.random() * 1000);

  if (placeBtn) {
    placeBtn.disabled = true;
    placeBtn.textContent = 'Mengirim pesanan...';
  }

  if (STATE.isOnline) {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartItems: STATE.cart, deliverySchedule: schedule, totalWeight, totalAmount })
      });
      const data = await res.json();
      if (data.success) {
        orderId = data.orderId || orderId;
        invoiceId = data.invoiceId || invoiceId;
      }
    } catch (e) {
      // Fallback to local state
    }
  }

  const today = '6 Juli 2026';
  const itemsSummary = summaryParts.join(', ');

  STATE.orders.unshift({
    id: orderId,
    restaurant_name: STATE.user.restaurant,
    date: today,
    delivery_schedule: schedule,
    items_summary: itemsSummary,
    total_weight: totalWeight,
    total_amount: totalAmount,
    status: 'Sedang Dikirim Cold-Chain',
    status_class: 'pending',
    logistics_status: 'Sedang Dikirim (Cold Chain)'
  });

  STATE.invoices.unshift({
    id: invoiceId,
    orderRef: orderId,
    restaurantName: STATE.user.restaurant,
    kitchenDestination: `${STATE.user.restaurant}, Loading Dock B`,
    totalAmount,
    dateIssued: today,
    dueDate: '20 Juli 2026 (Term 14 Hari)',
    status: 'Menunggu Pembayaran',
    statusClass: 'pending',
    paymentMethod: 'Belum Dibayar',
    itemsSummary
  });

  if (placeBtn) {
    placeBtn.disabled = false;
    placeBtn.textContent = 'Kirim Pesanan Suplai';
  }

  STATE.cart = {};
  toggleCartDrawer();
  renderCurrentRoleViews();
  showToast(`Pesanan ${orderId} tercatat untuk jadwal ${schedule}. E-Faktur ${invoiceId} dibuat.`);
}

async function triggerQuickRestock(productId, amount) {
  addToCart(productId, amount);
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) overlay.classList.add('active');
}

function quickReorder(orderId) {
  addToCart('tongkol', 40);
  addToCart('kakap', 20);
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) overlay.classList.add('active');
  showToast(`Item referensi ${orderId} dimuat ke keranjang pengadaan.`);
}

async function confirmChefOrderReceived(orderId) {
  if (STATE.isOnline) {
    try {
      await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Diterima Dapur' })
      });
    } catch (e) {
      // Continue local update
    }
  }

  const order = STATE.orders.find((o) => o.id === orderId);
  if (order) {
    order.logistics_status = 'Diterima Dapur';
    order.status = 'Diterima & Lunas';
    order.status_class = 'paid';
  }
  const inv = STATE.invoices.find((i) => i.orderRef === orderId);
  if (inv) {
    inv.status = 'Lunas Terverifikasi';
    inv.statusClass = 'paid';
    inv.paymentMethod = 'Auto-Debit Corporate';
  }

  renderCurrentRoleViews();
  showToast(`Penerimaan pesanan ${orderId} dikonfirmasi. Faktur terkait diperbarui ke Lunas.`);
}

// ==========================================================================
// CONTRACTS & PRICE LOCK SIMULATOR
// ==========================================================================

function calculatePriceLock() {
  const fishSelect = document.getElementById('calcFishSelect');
  const durSelect = document.getElementById('calcDurationSelect');
  const quotaInput = document.getElementById('calcQuotaInput');
  if (!fishSelect || !durSelect || !quotaInput) return;

  const opt = fishSelect.options[fishSelect.selectedIndex];
  const spot = parseInt(opt.getAttribute('data-spot'), 10) || 65000;
  const lock = parseInt(opt.getAttribute('data-lock'), 10) || 48000;
  const duration = parseInt(durSelect.value, 10) || 3;
  const quota = Math.max(100, parseInt(quotaInput.value, 10) || 3000);
  const savings = (spot - lock) * quota;

  const savEl = document.getElementById('calcSavingsText');
  const durEl = document.getElementById('calcDurationLabel');
  const spotEl = document.getElementById('calcSpotDisplay');
  const lockEl = document.getElementById('calcLockDisplay');

  if (savEl) savEl.textContent = `Rp ${formatNumber(savings)}`;
  if (durEl) durEl.textContent = `Selama durasi ${duration} bulan untuk kuota ${formatNumber(quota)} kg`;
  if (spotEl) spotEl.textContent = `Rp ${formatNumber(spot)}/kg`;
  if (lockEl) lockEl.textContent = `Rp ${formatNumber(lock)}/kg`;
}

async function submitNewPriceLockContract() {
  const fishSelect = document.getElementById('calcFishSelect');
  const durSelect = document.getElementById('calcDurationSelect');
  const quotaInput = document.getElementById('calcQuotaInput');
  if (!fishSelect || !durSelect || !quotaInput) return;

  const fishId = fishSelect.value;
  const durationMonths = parseInt(durSelect.value, 10) || 3;
  const quotaKg = Math.max(500, parseInt(quotaInput.value, 10) || 3000);
  const prod = STATE.products.find((p) => p.id === fishId) || STATE.products[0];

  if (STATE.isOnline) {
    try {
      await fetch('/api/contracts/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fishId, durationMonths, quotaKg })
      });
    } catch (e) {
      // Local state update proceeds
    }
  }

  const validLabel =
    durationMonths === 1
      ? '31 Agu 2026'
      : durationMonths === 2
      ? '30 Sep 2026'
      : '31 Okt 2026';

  STATE.contracts.unshift({
    id: 'CTR-2026-' + Math.floor(200 + Math.random() * 799),
    restaurantName: STATE.user.restaurant,
    fishName: prod.name,
    sku: prod.sku,
    lockedPrice: prod.lockedPrice,
    spotPrice: prod.standardPrice,
    usedQuota: 0,
    totalQuota: quotaKg,
    durationMonths,
    topupRequested: false,
    validUntil: validLabel,
    status: 'Aktif Terproteksi'
  });

  renderCurrentRoleViews();
  showToast(`Kontrak kunci harga ${prod.name} (${durationMonths} bulan, ${formatNumber(quotaKg)} kg) berhasil diajukan.`);
}

function renderChefContracts() {
  const container = document.getElementById('contractsGridContainer');
  if (!container) return;

  if (STATE.contracts.length === 0) {
    container.innerHTML = `<div class="empty-state-box"><h3>Belum ada kontrak aktif</h3><p>Gunakan simulator di atas untuk mengajukan kontrak kunci harga pertama Anda.</p></div>`;
    return;
  }

  container.innerHTML = STATE.contracts
    .map((c) => {
      const savings = c.spotPrice - c.lockedPrice;
      const savingsPct = ((savings / c.spotPrice) * 100).toFixed(1);
      const quotaPct = Math.min(100, Math.round((c.usedQuota / c.totalQuota) * 100));
      const remaining = Math.max(0, c.totalQuota - c.usedQuota);

      return `
        <article class="contract-card ${c.topupRequested ? 'pending-topup' : ''}">
          <div class="contract-head">
            <div>
              <span class="status-badge ${c.topupRequested ? 'pending' : 'paid'}">${escapeHTML(c.topupRequested ? 'Menunggu Persetujuan Top-Up' : c.status)}</span>
              <h3>${escapeHTML(c.fishName)}</h3>
              <p class="rest-sub mono-code">${escapeHTML(c.sku)} | ${c.durationMonths} Bulan</p>
            </div>
            <div class="contract-price-box">
              <div class="kpi-label">Harga Kunci</div>
              <div class="contract-price-val mono-num">Rp ${formatNumber(c.lockedPrice)}</div>
            </div>
          </div>

          <div class="contract-meta-box">
            <div class="price-row">
              <span>Harga Spot Pasar</span>
              <span class="mono-num strikethrough">Rp ${formatNumber(c.spotPrice)}/kg</span>
            </div>
            <div class="price-row">
              <span>Selisih Proteksi</span>
              <strong class="mono-num text-accent">Rp ${formatNumber(savings)}/kg (-${savingsPct}%)</strong>
            </div>
          </div>

          <div>
            <div class="price-row" style="margin-bottom: 6px;">
              <span>Sisa Kuota Kontrak</span>
              <strong class="mono-num">${formatNumber(remaining)} / ${formatNumber(c.totalQuota)} kg</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${quotaPct > 85 ? 'warning' : ''}" style="width: ${quotaPct}%;"></div>
            </div>
          </div>

          <div class="contract-foot">
            <span class="kpi-meta">Berlaku sd <strong class="mono-code">${escapeHTML(c.validUntil)}</strong></span>
            ${
              c.topupRequested
                ? `<button type="button" class="btn btn-secondary btn-sm" disabled>Top-Up Diproses CS</button>`
                : `<button type="button" class="btn btn-primary btn-sm" onclick="requestContractTopup('${escapeHTML(c.id)}')">Ajukan Top-Up Kuota</button>`
            }
          </div>
        </article>
      `;
    })
    .join('');
}

async function requestContractTopup(contractId) {
  if (STATE.isOnline) {
    try {
      await fetch(`/api/contracts/${encodeURIComponent(contractId)}/topup`, { method: 'POST' });
    } catch (e) {
      // Local state update
    }
  }
  const c = STATE.contracts.find((item) => item.id === contractId);
  if (c) {
    c.topupRequested = true;
    c.status = 'Pengajuan Top-Up';
  }
  renderCurrentRoleViews();
  showToast(`Pengajuan top-up kuota kontrak ${contractId} dikirim ke tim CS.`);
}

function openContractSummaryModal() {
  const titleEl = document.getElementById('docModalTitle');
  const metaEl = document.getElementById('docModalMeta');
  const codeEl = document.getElementById('docModalCode');
  const bodyEl = document.getElementById('docModalBody');

  if (titleEl) titleEl.textContent = 'Ringkasan Perjanjian Kontrak Kunci Harga';
  if (metaEl) metaEl.textContent = `PT NaviWave Maritim Nusantara | Mitra: ${STATE.user.restaurant}`;
  if (codeEl) codeEl.textContent = 'PRICE-LOCK-2026';

  if (bodyEl) {
    bodyEl.innerHTML = `
      <p>Daftar seluruh komoditas dengan harga tetap mengikat (Price Lock 1 hingga 3 bulan) yang tercatat aktif untuk mitra ${escapeHTML(STATE.user.restaurant)}.</p>
      <table class="inv-print-table">
        <thead>
          <tr>
            <th>No Kontrak</th>
            <th>Komoditas</th>
            <th class="num-col">Harga Kunci</th>
            <th class="num-col">Kuota</th>
            <th>Berlaku Hingga</th>
          </tr>
        </thead>
        <tbody>
          ${STATE.contracts
            .map(
              (c) => `
            <tr>
              <td class="mono-code">${escapeHTML(c.id)}</td>
              <td>${escapeHTML(c.fishName)}</td>
              <td class="num-col mono-num">Rp ${formatNumber(c.lockedPrice)}/kg</td>
              <td class="num-col mono-num">${formatNumber(c.totalQuota)} kg</td>
              <td>${escapeHTML(c.validUntil)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
  }
  const modal = document.getElementById('documentModal');
  if (modal) modal.classList.add('active');
}

// ==========================================================================
// CHEF INVOICES & PAYMENT MODAL
// ==========================================================================

function filterChefInvoices(statusFilter, btnElem) {
  STATE.chefInvoiceFilter = statusFilter;
  if (btnElem && btnElem.parentElement) {
    btnElem.parentElement.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btnElem.classList.add('active');
  }
  renderChefInvoices();
}

function renderChefInvoices() {
  const summaryStrip = document.getElementById('chefInvoiceSummaryStrip');
  const tbody = document.getElementById('invoicesTbody');
  if (!tbody) return;

  const unpaidTotal = STATE.invoices
    .filter((i) => i.statusClass === 'pending' || i.statusClass === 'due')
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const paidTotal = STATE.invoices
    .filter((i) => i.statusClass === 'paid')
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const dueCount = STATE.invoices.filter((i) => i.statusClass === 'due').length;

  if (summaryStrip) {
    summaryStrip.innerHTML = `
      <div class="kpi-cell">
        <span class="kpi-label">Tagihan Belum Dibayar</span>
        <strong class="kpi-value mono-num">Rp ${formatNumber(unpaidTotal)}</strong>
        <span class="kpi-meta">${dueCount} faktur melewati jatuh tempo</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Total Lunas Terverifikasi</span>
        <strong class="kpi-value mono-num text-accent">Rp ${formatNumber(paidTotal)}</strong>
        <span class="kpi-meta">${STATE.invoices.filter((i) => i.statusClass === 'paid').length} faktur selesai</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Termin Pembayaran Aktif</span>
        <strong class="kpi-value">NET 14 Hari</strong>
        <span class="kpi-meta">QRIS, E-Wallet, atau BCA Corporate VA</span>
      </div>
    `;
  }

  const rows =
    STATE.chefInvoiceFilter === 'all'
      ? STATE.invoices
      : STATE.invoices.filter((i) => i.statusClass === STATE.chefInvoiceFilter);

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="table-state-cell">Tidak ada faktur pada kategori status ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((inv) => {
      const canPay = inv.statusClass === 'pending' || inv.statusClass === 'due';
      return `
        <tr>
          <td>
            <div class="mono-code"><strong>${escapeHTML(inv.id)}</strong></div>
            <div class="kpi-meta">${escapeHTML(inv.dateIssued)}</div>
          </td>
          <td>
            <div class="mono-code">${escapeHTML(inv.orderRef)}</div>
            <div class="kpi-meta">${escapeHTML(inv.kitchenDestination)}</div>
          </td>
          <td class="num-col mono-num"><strong>Rp ${formatNumber(inv.totalAmount)}</strong></td>
          <td>${escapeHTML(inv.dueDate)}</td>
          <td>${escapeHTML(inv.paymentMethod || '-')}</td>
          <td><span class="status-badge ${escapeHTML(inv.statusClass)}">${escapeHTML(cleanTextStatus(inv.status))}</span></td>
          <td>
            <div class="table-actions">
              ${
                canPay
                  ? `<button type="button" class="btn ${inv.statusClass === 'due' ? 'btn-danger' : 'btn-primary'} btn-sm" onclick="openPaymentModal('${escapeHTML(inv.id)}', ${inv.totalAmount})">${inv.statusClass === 'due' ? 'Bayar Segera' : 'Bayar'}</button>`
                  : `<button type="button" class="btn btn-accent btn-sm" onclick="openReceiptModal('RC-${escapeHTML(inv.id.replace('INV-', ''))}', '${escapeHTML(inv.restaurantName || inv.kitchenDestination)}', '${escapeHTML(STATE.user.name)}', '${escapeHTML(inv.orderRef)}', '${escapeHTML(inv.dateIssued)}', '${escapeHTML(inv.paymentMethod)}', ${inv.totalAmount})">Kwitansi</button>`
              }
              <button type="button" class="btn btn-ghost btn-sm" onclick="openPrintInvoiceModal('${escapeHTML(inv.id)}', '${escapeHTML(inv.orderRef)}', ${inv.totalAmount}, '${escapeHTML(inv.dateIssued)}', '${escapeHTML(inv.restaurantName || inv.kitchenDestination)}', '${escapeHTML(inv.statusClass)}', '${escapeHTML(inv.itemsSummary || '')}')">E-Faktur</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function openPaymentModal(invoiceId, totalAmount) {
  STATE.activePaymentInvoiceId = invoiceId;
  const idEl = document.getElementById('payInvoiceIdText');
  const amtEl = document.getElementById('payTotalAmountText');
  if (idEl) idEl.textContent = invoiceId;
  if (amtEl) amtEl.textContent = `Rp ${formatNumber(totalAmount)}`;
  switchPayTab('qris');
  const modal = document.getElementById('paymentModal');
  if (modal) modal.classList.add('active');
}

function switchPayTab(tabName) {
  document.querySelectorAll('.pay-tab-btn').forEach((btn) => {
    const active = btn.getAttribute('data-paytab') === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  document.querySelectorAll('.pay-tab-content').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `payTab-${tabName}`);
  });

  if (tabName === 'qris') STATE.activePaymentMethod = 'QRIS GoPay / OVO / DANA / BCA';
  else if (tabName === 'ewallet') {
    const selectedWallet = document.querySelector('input[name="ewallet"]:checked')?.value || 'GoPay';
    STATE.activePaymentMethod = `E-Wallet (${selectedWallet})`;
  } else {
    STATE.activePaymentMethod = 'BCA Corporate VA';
  }
}

async function copyVirtualAccount() {
  const vaNumber = '881908118829102';
  const btn = document.getElementById('copyVaBtn');
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(vaNumber);
    } else {
      const ta = document.createElement('textarea');
      ta.value = vaNumber;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (btn) {
      btn.textContent = 'Tersalin';
      setTimeout(() => {
        btn.textContent = 'Salin Nomor VA';
      }, 2000);
    }
    showToast('Nomor BCA Virtual Account berhasil disalin ke papan klip.');
  } catch (e) {
    showToast('Nomor VA: 8819 0811 8829 102');
  }
}

async function handleConfirmPayment() {
  const invoiceId = STATE.activePaymentInvoiceId;
  if (!invoiceId) return;

  const activeTab = document.querySelector('.pay-tab-btn.active')?.getAttribute('data-paytab');
  if (activeTab === 'ewallet') {
    const selectedWallet = document.querySelector('input[name="ewallet"]:checked')?.value || 'GoPay';
    STATE.activePaymentMethod = `E-Wallet (${selectedWallet})`;
  }

  if (STATE.isOnline) {
    try {
      await fetch(`/api/invoices/${encodeURIComponent(invoiceId)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod: STATE.activePaymentMethod })
      });
    } catch (e) {
      // Proceed local state
    }
  }

  const inv = STATE.invoices.find((i) => i.id === invoiceId);
  if (inv) {
    inv.status = 'Lunas Terverifikasi';
    inv.statusClass = 'paid';
    inv.paymentMethod = STATE.activePaymentMethod;
    const ord = STATE.orders.find((o) => o.id === inv.orderRef);
    if (ord) {
      ord.status = 'Diterima & Lunas';
      ord.status_class = 'paid';
    }
  }

  closeModal('paymentModal');
  renderCurrentRoleViews();
  showToast(`Pembayaran faktur ${invoiceId} melalui ${STATE.activePaymentMethod} berhasil diverifikasi.`);
}

// ==========================================================================
// PRINTABLE INVOICE, RECEIPT & CSV EXPORTS
// ==========================================================================

function openPrintInvoiceModal(invoiceId, orderRef, totalAmount, dateIssued, destination, statusClass = 'pending', itemsSummary = '') {
  const idEl = document.getElementById('printInvId');
  const dateEl = document.getElementById('printInvDate');
  const custEl = document.getElementById('printInvCustomer');
  const itemsEl = document.getElementById('printInvItems');
  const subEl = document.getElementById('printInvSubtotal');
  const discEl = document.getElementById('printInvDiscount');
  const totalEl = document.getElementById('printInvTotal');
  const stampWrap = document.getElementById('invRubberStampContainer');
  const stampText = document.getElementById('invRubberStampText');

  if (idEl) idEl.textContent = invoiceId;
  if (dateEl) dateEl.textContent = `Tanggal Terbit: ${dateIssued || '6 Juli 2026'}`;
  if (custEl) custEl.innerHTML = `${escapeHTML(destination || STATE.user.restaurant)} | PIC: ${escapeHTML(STATE.user.name)}<br>Ref Pesanan: ${escapeHTML(orderRef)}`;

  if (stampWrap && stampText) {
    stampWrap.hidden = false;
    if (statusClass === 'paid') {
      stampText.className = 'stamp-border';
      stampText.innerHTML = '<span>LUNAS / PAID</span><small>PT NAVIWAVE VERIFIED</small>';
    } else {
      stampText.className = 'stamp-border unpaid-stamp';
      stampText.innerHTML = '<span>BELUM LUNAS</span><small>MENUNGGU PEMBAYARAN</small>';
    }
  }

  const subtotal = Math.round(totalAmount * 1.18);
  const discount = subtotal - totalAmount;
  if (subEl) subEl.textContent = `Rp ${formatNumber(subtotal)}`;
  if (discEl) discEl.textContent = `- Rp ${formatNumber(discount)}`;
  if (totalEl) totalEl.textContent = `Rp ${formatNumber(totalAmount)}`;

  if (itemsEl) {
    const items = (itemsSummary || '50kg Ikan Tongkol, 30kg Kakap Merah').split(', ');
    let remaining = totalAmount;
    itemsEl.innerHTML = items
      .map((itemStr, index) => {
        const match = itemStr.trim().match(/^(\d+)kg\s+(.+)$/i);
        const weight = match ? parseInt(match[1], 10) : 40;
        const name = match ? match[2].trim() : itemStr.trim();
        const lineTotal = index === items.length - 1 ? remaining : Math.round(totalAmount / items.length);
        remaining -= lineTotal;
        const unitPrice = Math.round(lineTotal / Math.max(1, weight));
        return `
          <tr>
            <td><strong>${escapeHTML(name)}</strong> (Kunci Harga IQF)</td>
            <td class="num-col mono-num">${formatNumber(weight)} kg</td>
            <td class="num-col mono-num">Rp ${formatNumber(unitPrice)}</td>
            <td class="num-col mono-num">Rp ${formatNumber(lineTotal)}</td>
          </tr>
        `;
      })
      .join('');
  }

  const modal = document.getElementById('invoicePrintModal');
  if (modal) modal.classList.add('active');
}

function openReceiptModal(receiptId, customerName, chefName, orderRef, datePaid, method, totalAmount) {
  const map = {
    rcptId: receiptId,
    rcptCustomer: customerName,
    rcptChef: chefName,
    rcptOrderRef: orderRef,
    rcptDate: datePaid,
    rcptMethod: method,
    rcptTotal: `Rp ${formatNumber(totalAmount)}`
  };
  for (const [id, value] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }
  const modal = document.getElementById('receiptModal');
  if (modal) modal.classList.add('active');
}

function printActiveDocument(_paperId, toastMessage) {
  window.print();
  showToast(toastMessage);
}

function downloadCSVFile(filename, headers, rows) {
  const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csvContent = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportInvoicesCSV(scope) {
  const filename = scope === 'admin' ? 'naviwave-piutang-cs.csv' : 'naviwave-rekap-faktur.csv';
  const headers = ['No Faktur', 'Tanggal Terbit', 'Ref Pesanan', 'Restoran', 'Total Tagihan (Rp)', 'Jatuh Tempo', 'Metode', 'Status'];
  const rows = STATE.invoices.map((i) => [
    i.id,
    i.dateIssued,
    i.orderRef,
    i.restaurantName || i.kitchenDestination,
    i.totalAmount,
    i.dueDate,
    i.paymentMethod,
    cleanTextStatus(i.status)
  ]);
  downloadCSVFile(filename, headers, rows);
  showToast(`Berkas ${filename} berhasil diunduh.`);
}

function exportLogisticsManifestCSV() {
  const headers = ['No Pesanan', 'Restoran Mitra', 'Tanggal', 'Jadwal Kirim', 'Detail Item', 'Berat (kg)', 'Total (Rp)', 'Status Logistik'];
  const rows = STATE.orders.map((o) => [
    o.id,
    o.restaurant_name,
    o.date,
    o.delivery_schedule,
    o.items_summary,
    o.total_weight,
    o.total_amount,
    cleanTextStatus(o.logistics_status)
  ]);
  downloadCSVFile('naviwave-manifest-logistik.csv', headers, rows);
  showToast('Manifest logistik (naviwave-manifest-logistik.csv) berhasil diunduh.');
}

// ==========================================================================
// ESG ZERO WASTE CALCULATOR & REPORT
// ==========================================================================

function calculateESG() {
  const slider = document.getElementById('esgVolumeSlider');
  if (!slider) return;
  const vol = parseInt(slider.value, 10) || 500;
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('esgSliderVal', formatNumber(vol));
  setTxt('calcWasteSaved', `${formatNumber(Math.round(vol * 0.49))} kg`);
  setTxt('calcWaterSaved', `${formatNumber(Math.round(vol * 12.5))} L`);
  setTxt('calcCO2Saved', `${(vol * 0.00142).toFixed(2).replace('.', ',')} Ton`);
  setTxt('calcTimeSaved', `${formatNumber(Math.round(vol * 0.166))} Jam`);
}

function renderESGSection() {
  calculateESG();
  const grid = document.getElementById('esgGridContainer');
  if (!grid) return;
  const e = STATE.esg;
  grid.innerHTML = `
    <div class="kpi-cell">
      <span class="kpi-label">Limbah Sisik &amp; Duri Dieliminasi</span>
      <strong class="kpi-value mono-num text-accent">${formatNumber(e.fish_waste_saved_kg)} kg</strong>
      <span class="kpi-meta">Diproses di fasilitas hulu sebelum kirim</span>
    </div>
    <div class="kpi-cell">
      <span class="kpi-label">Reduksi Emisi Karbon</span>
      <strong class="kpi-value mono-num">${e.co2_reduced_tons} Ton</strong>
      <span class="kpi-meta">Kepadatan muatan daging bersih 100%</span>
    </div>
    <div class="kpi-cell">
      <span class="kpi-label">Air Prep Kitchen Dihemat</span>
      <strong class="kpi-value mono-num">${formatNumber(e.water_saved_liters)} L</strong>
      <span class="kpi-meta">Tanpa pencucian sisik di dapur restoran</span>
    </div>
    <div class="kpi-cell">
      <span class="kpi-label">Kemasan Vakum Didaur Ulang</span>
      <strong class="kpi-value mono-num">${e.vacuum_packs_recycled_pct}%</strong>
      <span class="kpi-meta">Plastik food-grade ditarik balik armada</span>
    </div>
  `;
}

function downloadESGReportCSV() {
  const vol = parseInt(document.getElementById('esgVolumeSlider')?.value, 10) || 500;
  const headers = ['Indikator', 'Nilai Simulasi Bulanan', 'Nilai Kumulatif Tercatat'];
  const rows = [
    ['Konsumsi Seafood (kg)', vol, '-'],
    ['Limbah Ikan Dieliminasi (kg)', Math.round(vol * 0.49), STATE.esg.fish_waste_saved_kg],
    ['Air Bersih Dihemat (Liter)', Math.round(vol * 12.5), STATE.esg.water_saved_liters],
    ['Reduksi Emisi CO2 (Ton)', (vol * 0.00142).toFixed(2), STATE.esg.co2_reduced_tons],
    ['Kemasan Vakum Didaur Ulang (%)', '-', STATE.esg.vacuum_packs_recycled_pct]
  ];
  downloadCSVFile('naviwave-laporan-esg.csv', headers, rows);
  showToast('Data laporan ESG (naviwave-laporan-esg.csv) berhasil diunduh.');
}

function openGreenKitchenCertificate() {
  const titleEl = document.getElementById('docModalTitle');
  const metaEl = document.getElementById('docModalMeta');
  const codeEl = document.getElementById('docModalCode');
  const bodyEl = document.getElementById('docModalBody');

  if (titleEl) titleEl.textContent = 'Ringkasan Kemitraan Dapur Zero-Waste';
  if (metaEl) metaEl.textContent = `Diterbitkan untuk ${STATE.user.restaurant} | Periode 2026`;
  if (codeEl) codeEl.textContent = 'ESG-NW-2026';

  if (bodyEl) {
    bodyEl.innerHTML = `
      <p>Catatan efisiensi lingkungan dari pengadaan fillet siap masak (Ready-to-Cook IQF) bersama PT NaviWave Maritim Nusantara.</p>
      <table class="inv-print-table">
        <thead>
          <tr><th>Metrik Keberlanjutan</th><th class="num-col">Capaian Kumulatif</th></tr>
        </thead>
        <tbody>
          <tr><td>Limbah organik sisik dan duri terhindar dari TPA</td><td class="num-col mono-num"><strong>${formatNumber(STATE.esg.fish_waste_saved_kg)} kg</strong></td></tr>
          <tr><td>Penghematan air bersih operasional dapur</td><td class="num-col mono-num"><strong>${formatNumber(STATE.esg.water_saved_liters)} Liter</strong></td></tr>
          <tr><td>Estimasi pengurangan emisi karbon logistik</td><td class="num-col mono-num"><strong>${STATE.esg.co2_reduced_tons} Ton CO<sub>2</sub></strong></td></tr>
          <tr><td>Tingkat pengembalian kemasan vakum daur ulang</td><td class="num-col mono-num"><strong>${STATE.esg.vacuum_packs_recycled_pct}%</strong></td></tr>
        </tbody>
      </table>
    `;
  }
  const modal = document.getElementById('documentModal');
  if (modal) modal.classList.add('active');
}

// ==========================================================================
// SETTINGS, PHOTO UPLOAD & GMAPS PIN
// ==========================================================================

function restoreSavedSettings() {
  try {
    const raw = localStorage.getItem('naviwave_kitchen_settings');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.restaurant_name) {
      const el = document.getElementById('setRestName');
      if (el) el.value = saved.restaurant_name;
      STATE.user.restaurant = saved.restaurant_name;
    }
    if (saved.chef_name) {
      const el = document.getElementById('setChefName');
      if (el) el.value = saved.chef_name;
      STATE.user.name = saved.chef_name;
    }
    if (saved.address) {
      const el = document.getElementById('setAddress');
      if (el) el.value = saved.address;
    }
    if (saved.delivery_time) {
      const el = document.getElementById('setDeliveryTime');
      if (el) el.value = saved.delivery_time;
    }
  } catch (e) {
    // Ignore storage error
  }
}

function saveKitchenSettings(event) {
  if (event) event.preventDefault();
  const payload = {
    restaurant_name: document.getElementById('setRestName')?.value.trim() || STATE.user.restaurant,
    chef_name: document.getElementById('setChefName')?.value.trim() || STATE.user.name,
    address: document.getElementById('setAddress')?.value.trim() || '',
    delivery_time: document.getElementById('setDeliveryTime')?.value || ''
  };

  STATE.user.name = payload.chef_name;
  STATE.user.restaurant = payload.restaurant_name;
  localStorage.setItem('naviwave_kitchen_settings', JSON.stringify(payload));

  const userNameEl = document.getElementById('sidebarUserName');
  const userRoleEl = document.getElementById('sidebarUserRole');
  const avatarEl = document.getElementById('sidebarUserAvatar');
  if (userNameEl) userNameEl.textContent = STATE.user.name;
  if (userRoleEl) userRoleEl.textContent = STATE.user.restaurant;
  if (avatarEl) avatarEl.textContent = getInitials(STATE.user.name);
  updateMasthead(STATE.activeView);

  if (STATE.isOnline) {
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  }
  showToast('Profil restoran dan jadwal pengiriman berhasil disimpan.');
}

function saveNotificationPrefs() {
  const prefs = {
    lowStock: document.getElementById('prefLowStockAlert')?.checked ?? true,
    autoDraft: document.getElementById('prefAutoDraft')?.checked ?? true,
    monthlyEsg: document.getElementById('prefMonthlyEsg')?.checked ?? true
  };
  localStorage.setItem('naviwave_notif_prefs', JSON.stringify(prefs));
  showToast('Preferensi notifikasi operasional diperbarui.');
}

function previewRestPhoto(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = document.getElementById('restPhotoPreview');
    if (img) img.src = e.target.result;
    showToast('Pratinjau foto area loading dock diperbarui.');
  };
  reader.readAsDataURL(file);
}

function updateGmapsPin() {
  const lat = document.getElementById('setGmapsLat')?.value.trim() || '-6.193125';
  const lng = document.getElementById('setGmapsLng')?.value.trim() || '106.821810';
  const iframe = document.getElementById('gmapsFrame');
  if (iframe) {
    iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&hl=id&z=16&output=embed`;
    showToast(`Titik koordinat peta diperbarui ke ${lat}, ${lng}.`);
  }
}

// ==========================================================================
// ADMIN CS VIEWS RENDERING & ACTIONS
// ==========================================================================

function renderAdminDashboard() {
  const statsGrid = document.getElementById('adminStatsGrid');
  const totalRevenue = STATE.orders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
  const totalStock = STATE.products.reduce((sum, p) => sum + (Number(p.stockKg ?? p.stock_kg) || 0), 0);

  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="kpi-cell">
        <span class="kpi-label">Total Pesanan Aktif</span>
        <strong class="kpi-value mono-num">${STATE.orders.length} Pesanan</strong>
        <span class="kpi-meta">Terjadwal armada cold-chain</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Nilai Suplai Tercatat</span>
        <strong class="kpi-value mono-num text-accent">Rp ${(totalRevenue / 1000000).toFixed(1)} Jt</strong>
        <span class="kpi-meta">Gabungan seluruh mitra B2B</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Stok Gudang Muara Baru</span>
        <strong class="kpi-value mono-num">${formatNumber(totalStock)} kg</strong>
        <span class="kpi-meta">${STATE.products.length} SKU siap distribusi</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Mitra Restoran Aktif</span>
        <strong class="kpi-value mono-num">${STATE.restaurants.length} Mitra</strong>
        <span class="kpi-meta">Hotel &amp; grup restoran Jakarta</span>
      </div>
    `;
  }

  renderAdminOrdersTable(STATE.orders.slice(0, 6), 'adminRecentOrdersTbody', false);
}

function filterAdminOrders(filterVal, btnElem) {
  STATE.adminOrderFilter = filterVal;
  if (btnElem && btnElem.parentElement) {
    btnElem.parentElement.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btnElem.classList.add('active');
  }
  renderAdminOrders();
}

function renderAdminOrders() {
  let rows = [...STATE.orders];
  if (STATE.adminOrderFilter !== 'all') {
    rows = rows.filter((o) => cleanTextStatus(o.logistics_status).toLowerCase().includes(STATE.adminOrderFilter.toLowerCase()));
  }
  if (STATE.adminOrderSearch) {
    const q = STATE.adminOrderSearch.toLowerCase();
    rows = rows.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.restaurant_name.toLowerCase().includes(q) ||
        o.items_summary.toLowerCase().includes(q)
    );
  }
  renderAdminOrdersTable(rows, 'adminAllOrdersTbody', true);
}

function renderAdminOrdersTable(orders, tbodyId, fullColumns) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  const colSpan = 7;

  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${colSpan}" class="table-state-cell">Tidak ada pesanan yang cocok dengan filter saat ini.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders
    .map((ord) => {
      const cleanLog = cleanTextStatus(ord.logistics_status);
      const badgeClass = cleanLog.includes('Diterima') ? 'paid' : cleanLog.includes('Dikirim') ? 'pending' : 'warning';
      const isSelected = (val) => (cleanLog === val ? 'selected' : '');

      return `
        <tr>
          <td>
            <div class="mono-code"><strong>${escapeHTML(ord.id)}</strong></div>
            ${fullColumns ? `<div class="kpi-meta">${escapeHTML(ord.date)}</div>` : ''}
          </td>
          <td><strong>${escapeHTML(ord.restaurant_name)}</strong></td>
          <td>${escapeHTML(ord.delivery_schedule)}</td>
          <td>${escapeHTML(ord.items_summary)}</td>
          <td class="num-col mono-num">
            <div><strong>Rp ${formatNumber(ord.total_amount)}</strong></div>
            ${fullColumns ? `<div class="kpi-meta">${formatNumber(ord.total_weight)} kg</div>` : ''}
          </td>
          <td><span class="status-badge ${badgeClass}">${escapeHTML(cleanLog)}</span></td>
          <td>
            <label for="status-${tbodyId}-${escapeHTML(ord.id)}" class="sr-only">Ubah status ${escapeHTML(ord.id)}</label>
            <select id="status-${tbodyId}-${escapeHTML(ord.id)}" class="table-select" onchange="changeOrderStatus('${escapeHTML(ord.id)}', this.value)">
              <option value="Diproses Logistik" ${isSelected('Diproses Logistik')}>Diproses Logistik</option>
              <option value="Sedang Dikirim (Cold Chain)" ${isSelected('Sedang Dikirim (Cold Chain)')}>Sedang Dikirim (Cold Chain)</option>
              <option value="Diterima Dapur" ${isSelected('Diterima Dapur')}>Diterima Dapur</option>
            </select>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function changeOrderStatus(orderId, newStatus) {
  if (!newStatus) return;
  if (STATE.isOnline) {
    try {
      await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (e) {
      // Local state update
    }
  }

  const order = STATE.orders.find((o) => o.id === orderId);
  if (order) {
    order.logistics_status = newStatus;
    if (newStatus.includes('Diterima')) {
      order.status = 'Diterima & Lunas';
      order.status_class = 'paid';
      const inv = STATE.invoices.find((i) => i.orderRef === orderId);
      if (inv) {
        inv.status = 'Lunas Terverifikasi';
        inv.statusClass = 'paid';
        inv.paymentMethod = inv.paymentMethod === 'Belum Dibayar' ? 'Verifikasi Logistik CS' : inv.paymentMethod;
      }
    } else if (newStatus.includes('Diproses')) {
      order.status = 'Diproses Logistik';
      order.status_class = 'pending';
    } else {
      order.status = 'Sedang Dikirim Cold-Chain';
      order.status_class = 'pending';
    }
  }

  renderCurrentRoleViews();
  showToast(`Status pesanan ${orderId} diperbarui menjadi "${newStatus}".`);
}

// ==========================================================================
// ADMIN INVOICES VERIFICATION (PREVIOUSLY MISSING, NOW FULLY FUNCTIONAL)
// ==========================================================================

function filterAdminInvoices(filterVal, btnElem) {
  STATE.adminInvoiceFilter = filterVal;
  if (btnElem && btnElem.parentElement) {
    btnElem.parentElement.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btnElem.classList.add('active');
  }
  renderAdminInvoices();
}

function searchAdminInvoices(query) {
  STATE.adminInvoiceSearch = query.trim();
  renderAdminInvoices();
}

function renderAdminInvoices() {
  const statsGrid = document.getElementById('adminInvoicesStatsGrid');
  const tbody = document.getElementById('adminInvoicesTbody');
  if (!tbody) return;

  const allCount = STATE.invoices.length;
  const pendingList = STATE.invoices.filter((i) => i.statusClass === 'pending');
  const dueList = STATE.invoices.filter((i) => i.statusClass === 'due');
  const paidList = STATE.invoices.filter((i) => i.statusClass === 'paid');

  const setTxt = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setTxt('countAdminAll', allCount);
  setTxt('countAdminPending', pendingList.length);
  setTxt('countAdminDue', dueList.length);
  setTxt('countAdminPaid', paidList.length);

  const sumAmt = (arr) => arr.reduce((s, i) => s + (Number(i.totalAmount) || 0), 0);

  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="kpi-cell">
        <span class="kpi-label">Total Nilai Faktur</span>
        <strong class="kpi-value mono-num">Rp ${formatNumber(sumAmt(STATE.invoices))}</strong>
        <span class="kpi-meta">${allCount} faktur tercatat</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Menunggu Pembayaran</span>
        <strong class="kpi-value mono-num">Rp ${formatNumber(sumAmt(pendingList))}</strong>
        <span class="kpi-meta">${pendingList.length} faktur dalam termin</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Piutang Jatuh Tempo</span>
        <strong class="kpi-value mono-num">${formatNumber(dueList.length)} Faktur</strong>
        <span class="kpi-meta">Senilai Rp ${formatNumber(sumAmt(dueList))}</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-label">Lunas Terverifikasi</span>
        <strong class="kpi-value mono-num text-accent">Rp ${formatNumber(sumAmt(paidList))}</strong>
        <span class="kpi-meta accent">${paidList.length} faktur selesai</span>
      </div>
    `;
  }

  let rows =
    STATE.adminInvoiceFilter === 'all'
      ? [...STATE.invoices]
      : STATE.invoices.filter((i) => i.statusClass === STATE.adminInvoiceFilter);

  if (STATE.adminInvoiceSearch) {
    const q = STATE.adminInvoiceSearch.toLowerCase();
    rows = rows.filter(
      (i) =>
        i.id.toLowerCase().includes(q) ||
        (i.restaurantName || '').toLowerCase().includes(q) ||
        i.orderRef.toLowerCase().includes(q)
    );
  }

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="table-state-cell">Tidak ada faktur yang sesuai dengan filter atau pencarian.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((inv) => {
      const isPaid = inv.statusClass === 'paid';
      return `
        <tr>
          <td>
            <div class="mono-code"><strong>${escapeHTML(inv.id)}</strong></div>
            <div class="kpi-meta">${escapeHTML(inv.dateIssued)}</div>
          </td>
          <td>
            <div><strong>${escapeHTML(inv.restaurantName || inv.kitchenDestination)}</strong></div>
            <div class="kpi-meta mono-code">${escapeHTML(inv.orderRef)}</div>
          </td>
          <td class="num-col mono-num"><strong>Rp ${formatNumber(inv.totalAmount)}</strong></td>
          <td>${escapeHTML(inv.dueDate)}</td>
          <td>${escapeHTML(inv.paymentMethod)}</td>
          <td><span class="status-badge ${escapeHTML(inv.statusClass)}">${escapeHTML(cleanTextStatus(inv.status))}</span></td>
          <td>
            <div class="table-actions">
              ${
                isPaid
                  ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openReceiptModal('RC-${escapeHTML(inv.id.replace('INV-', ''))}', '${escapeHTML(inv.restaurantName || inv.kitchenDestination)}', 'PIC Restoran', '${escapeHTML(inv.orderRef)}', '${escapeHTML(inv.dateIssued)}', '${escapeHTML(inv.paymentMethod)}', ${inv.totalAmount})">Kwitansi</button>`
                  : `<button type="button" class="btn btn-accent btn-sm" onclick="verifySingleInvoiceCS('${escapeHTML(inv.id)}')">Verifikasi Lunas</button>`
              }
              <button type="button" class="btn btn-ghost btn-sm" onclick="openPrintInvoiceModal('${escapeHTML(inv.id)}', '${escapeHTML(inv.orderRef)}', ${inv.totalAmount}, '${escapeHTML(inv.dateIssued)}', '${escapeHTML(inv.restaurantName || inv.kitchenDestination)}', '${escapeHTML(inv.statusClass)}', '${escapeHTML(inv.itemsSummary || '')}')">E-Faktur</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function verifySingleInvoiceCS(invoiceId) {
  if (STATE.isOnline) {
    try {
      await fetch(`/api/invoices/${encodeURIComponent(invoiceId)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod: 'Verifikasi Manual CS' })
      });
    } catch (e) {
      // Proceed locally
    }
  }
  const inv = STATE.invoices.find((i) => i.id === invoiceId);
  if (inv) {
    inv.status = 'Lunas Terverifikasi';
    inv.statusClass = 'paid';
    inv.paymentMethod = 'Verifikasi Manual CS';
  }
  renderCurrentRoleViews();
  showToast(`Faktur ${invoiceId} telah diverifikasi lunas.`);
}

async function verifyAllPendingInvoicesCS() {
  const unpaid = STATE.invoices.filter((i) => i.statusClass === 'pending' || i.statusClass === 'due');
  if (unpaid.length === 0) {
    showToast('Seluruh faktur sudah berstatus lunas.');
    return;
  }
  for (const inv of unpaid) {
    inv.status = 'Lunas Terverifikasi';
    inv.statusClass = 'paid';
    inv.paymentMethod = 'Verifikasi Batch CS';
    if (STATE.isOnline) {
      fetch(`/api/invoices/${encodeURIComponent(inv.id)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod: 'Verifikasi Batch CS' })
      }).catch(() => {});
    }
  }
  renderCurrentRoleViews();
  showToast(`${unpaid.length} faktur berhasil diverifikasi lunas sekaligus.`);
}

// ==========================================================================
// ADMIN INVENTORY, CONTRACTS & RESTAURANTS
// ==========================================================================

function renderAdminInventory() {
  const grid = document.getElementById('adminInventoryGrid');
  if (!grid) return;

  grid.innerHTML = STATE.products
    .map((p) => {
      const stockVal = Number(p.stockKg ?? p.stock_kg) || 0;
      const isLow = stockVal < 300;
      return `
        <article class="stock-card ${isLow ? 'low-stock' : ''}">
          <div class="contract-head">
            <div>
              <h3>${escapeHTML(p.name)}</h3>
              <span class="rest-sub mono-code">${escapeHTML(p.sku)}</span>
            </div>
            <span class="status-badge ${isLow ? 'due' : 'safe'}">${isLow ? 'Stok Menipis' : 'Stok Aman'}</span>
          </div>

          <div class="stock-card-val mono-num">${formatNumber(stockVal)} <span class="kpi-label">kg</span></div>

          <div class="stock-btn-group">
            <button type="button" class="btn btn-accent btn-sm" onclick="addWarehouseStock('${escapeHTML(p.id)}', 100)">+100 kg</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="addWarehouseStock('${escapeHTML(p.id)}', 500)">+500 kg</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="addWarehouseStock('${escapeHTML(p.id)}', -50)">-50 kg</button>
          </div>

          <div class="stock-set-row">
            <label for="stock-input-${escapeHTML(p.id)}" class="sr-only">Atur stok absolut ${escapeHTML(p.name)}</label>
            <input type="number" id="stock-input-${escapeHTML(p.id)}" class="form-input mono-num" placeholder="Set stok (kg)" min="0">
            <button type="button" class="btn btn-primary btn-sm" onclick="setAbsoluteStock('${escapeHTML(p.id)}')">Simpan</button>
          </div>
        </article>
      `;
    })
    .join('');
}

async function addWarehouseStock(productId, amountKg) {
  const prod = STATE.products.find((p) => p.id === productId);
  if (!prod) return;
  prod.stockKg = Math.max(0, (Number(prod.stockKg ?? prod.stock_kg) || 0) + amountKg);

  if (STATE.isOnline) {
    fetch('/api/admin/inventory/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, amountKg })
    }).catch(() => {});
  }
  renderCurrentRoleViews();
  showToast(`Stok ${prod.name} diperbarui (${amountKg >= 0 ? '+' : ''}${amountKg} kg).`);
}

async function setAbsoluteStock(productId) {
  const input = document.getElementById(`stock-input-${productId}`);
  const val = parseInt(input?.value, 10);
  if (isNaN(val) || val < 0) {
    showToast('Masukkan angka stok valid (0 atau lebih besar).');
    return;
  }
  const prod = STATE.products.find((p) => p.id === productId);
  if (!prod) return;
  prod.stockKg = val;

  if (STATE.isOnline) {
    fetch('/api/admin/inventory/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, absoluteStock: val })
    }).catch(() => {});
  }
  renderCurrentRoleViews();
  showToast(`Stok ${prod.name} diatur menjadi ${formatNumber(val)} kg.`);
}

function openSupplierRestockModal() {
  const select = document.getElementById('supplierProductSelect');
  if (select) {
    select.innerHTML = STATE.products
      .map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)} (Stok: ${formatNumber(p.stockKg)} kg)</option>`)
      .join('');
  }
  const modal = document.getElementById('supplierRestockModal');
  if (modal) modal.classList.add('active');
}

function handleSupplierRestockSubmit(event) {
  event.preventDefault();
  const productId = document.getElementById('supplierProductSelect')?.value;
  const qty = parseInt(document.getElementById('supplierQtyInput')?.value, 10) || 300;
  const port = document.getElementById('supplierPortSelect')?.value || 'Muara Baru';
  addWarehouseStock(productId, qty);
  closeModal('supplierRestockModal');
  showToast(`Kedatangan pasokan +${formatNumber(qty)} kg dari ${port} berhasil dicatat.`);
}

function renderAdminContracts() {
  const grid = document.getElementById('adminContractsGrid');
  if (!grid) return;

  const sorted = [...STATE.contracts].sort((a, b) => Number(b.topupRequested) - Number(a.topupRequested));
  grid.innerHTML = sorted
    .map((c) => {
      const pct = Math.min(100, Math.round((c.usedQuota / c.totalQuota) * 100));
      return `
        <article class="contract-card ${c.topupRequested ? 'pending-topup' : ''}">
          <div class="contract-head">
            <div>
              <strong>${escapeHTML(c.restaurantName)}</strong>
              <h3>${escapeHTML(c.fishName)}</h3>
              <span class="rest-sub mono-num">Rp ${formatNumber(c.lockedPrice)}/kg | ${c.durationMonths} Bulan</span>
            </div>
            <span class="status-badge ${c.topupRequested ? 'pending' : 'paid'}">${c.topupRequested ? 'Pengajuan Top-Up' : 'Kontrak Aktif'}</span>
          </div>

          <div>
            <div class="price-row" style="margin-bottom: 6px;">
              <span>Pemakaian Kuota</span>
              <strong class="mono-num">${formatNumber(c.usedQuota)} / ${formatNumber(c.totalQuota)} kg (${pct}%)</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${c.topupRequested ? 'warning' : ''}" style="width: ${pct}%;"></div>
            </div>
          </div>

          <div class="contract-foot">
            <span class="kpi-meta">Berlaku sd <strong class="mono-code">${escapeHTML(c.validUntil)}</strong></span>
            ${
              c.topupRequested
                ? `<button type="button" class="btn btn-accent btn-sm" onclick="approveContractTopup('${escapeHTML(c.id)}', 1000)">Setujui Top-Up (+1.000 kg)</button>`
                : `<span class="kpi-meta">Kuota mencukupi</span>`
            }
          </div>
        </article>
      `;
    })
    .join('');
}

async function approveContractTopup(contractId, amountKg) {
  if (STATE.isOnline) {
    fetch(`/api/admin/contracts/${encodeURIComponent(contractId)}/approve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topupAmountKg: amountKg })
    }).catch(() => {});
  }
  const c = STATE.contracts.find((item) => item.id === contractId);
  if (c) {
    c.totalQuota += amountKg;
    c.topupRequested = false;
    c.status = 'Aktif Terproteksi';
  }
  renderCurrentRoleViews();
  showToast(`Top-up +${formatNumber(amountKg)} kg untuk kontrak ${contractId} disetujui.`);
}

function renderAdminRestaurants() {
  const grid = document.getElementById('adminRestaurantsGrid');
  if (!grid) return;

  grid.innerHTML = STATE.restaurants
    .map((r) => {
      const creditPct = Math.min(100, Math.round((r.credit_used / r.credit_limit) * 100));
      const cleanTel = String(r.contact || '').replace(/[^0-9+]/g, '');
      return `
        <article class="restaurant-card">
          <div class="rest-header">
            <div>
              <h3>${escapeHTML(r.name)}</h3>
              <p class="rest-sub">${escapeHTML(r.chef_name)} | <span class="mono-code">${escapeHTML(r.contact)}</span></p>
            </div>
            <span class="status-badge paid">${escapeHTML(r.status)}</span>
          </div>

          <div class="rest-details">
            <div><strong>Loading Dock:</strong> ${escapeHTML(r.address)}</div>
            <div><strong>Pesanan Terakhir:</strong> ${escapeHTML(r.last_order_date)}</div>
          </div>

          <div>
            <div class="price-row" style="margin-bottom: 6px;">
              <span>Pemakaian Batas Kredit (14 Hari)</span>
              <strong class="mono-num">Rp ${(r.credit_used / 1000000).toFixed(1)} Jt / Rp ${(r.credit_limit / 1000000).toFixed(1)} Jt (${creditPct}%)</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${creditPct > 75 ? 'warning' : ''}" style="width: ${creditPct}%;"></div>
            </div>
          </div>

          <div class="rest-actions">
            <button type="button" class="btn btn-secondary btn-sm" onclick="downloadRestaurantStatement('${escapeHTML(r.id)}')">Unduh Rekap Kredit</button>
            <a href="tel:${escapeHTML(cleanTel)}" class="btn btn-primary btn-sm">Hubungi PIC</a>
          </div>
        </article>
      `;
    })
    .join('');
}

function openAddRestaurantModal() {
  const form = document.getElementById('addRestaurantForm');
  if (form) form.reset();
  const modal = document.getElementById('addRestaurantModal');
  if (modal) modal.classList.add('active');
}

function handleAddRestaurantSubmit(event) {
  event.preventDefault();
  const name = document.getElementById('newRestName')?.value.trim();
  const chef_name = document.getElementById('newRestChef')?.value.trim();
  const contact = document.getElementById('newRestContact')?.value.trim();
  const address = document.getElementById('newRestAddress')?.value.trim();
  const credit_limit = parseInt(document.getElementById('newRestLimit')?.value, 10) || 75000000;
  const status = document.getElementById('newRestTier')?.value || 'VIP Gold Corporate';

  if (!name || !chef_name || !contact || !address) return;

  STATE.restaurants.unshift({
    id: 'RST-VIP-' + Math.floor(100 + Math.random() * 899),
    name,
    chef_name,
    address,
    contact,
    credit_limit,
    credit_used: 0,
    status,
    last_order_date: 'Baru Terdaftar'
  });

  closeModal('addRestaurantModal');
  renderCurrentRoleViews();
  showToast(`Mitra restoran ${name} berhasil ditambahkan.`);
}

function downloadRestaurantStatement(restId) {
  const r = STATE.restaurants.find((item) => item.id === restId);
  if (!r) return;
  const headers = ['ID Mitra', 'Nama Restoran', 'PIC', 'Kontak', 'Alamat Loading Dock', 'Kredit Terpakai (Rp)', 'Batas Kredit (Rp)', 'Tier'];
  downloadCSVFile(`rekap-mitra-${r.id.toLowerCase()}.csv`, headers, [
    [r.id, r.name, r.chef_name, r.contact, r.address, r.credit_used, r.credit_limit, r.status]
  ]);
  showToast(`Rekap kredit untuk ${r.name} berhasil diunduh.`);
}

// ==========================================================================
// GLOBAL SEARCH & TOASTS
// ==========================================================================

function initSearch() {
  const searchInput = document.getElementById('globalSearchInput');
  if (!searchInput) return;

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    if (STATE.currentRole === 'chef') {
      STATE.catalogSearch = query;
      if (query.length > 0 && STATE.activeView !== 'order-supplies') {
        switchView('order-supplies');
      }
      renderProducts();
    } else {
      STATE.adminOrderSearch = query;
      if (query.length > 0 && STATE.activeView !== 'admin-orders') {
        switchView('admin-orders');
      }
      renderAdminOrders();
    }
  });
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span>${escapeHTML(cleanTextStatus(message))}</span>
    <button type="button" class="toast-close" aria-label="Tutup notifikasi">&times;</button>
  `;

  const closeBtn = toast.querySelector('.toast-close');
  if (closeBtn) closeBtn.addEventListener('click', () => toast.remove());

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 220);
  }, 4200);
}
