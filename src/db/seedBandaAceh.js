const bcrypt = require('bcryptjs');

/**
 * Data awal realistis Siree — Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh.
 * 100% bebas jejak NaviWave / Jakarta.
 */

const HUB_INFO = {
  companyName: 'PT Siree Maritim Aceh',
  hubName: 'Modern Processing Hub PPS Kutaraja Lampulo',
  address: 'Kawasan Pelabuhan Perikanan Samudera (PPS) Kutaraja Lampulo, Kec. Kuta Alam, Kota Banda Aceh 23127',
  npwp: '01.928.410.7-101.000',
  email: 'rezaaryandi.id@gmail.com',
  whatsapp: '+62 822 6036 2389',
  operatingHours: '04:30 - 21:00 WIB',
  morningWindow: '05:00 - 06:00 WIB',
  lat: 5.5742,
  lng: 95.3204
};

const SEED_MITRA = [
  {
    id: 'MITRA-BNA-001',
    name: 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)',
    type: 'SPPG',
    address: 'Jl. Teuku Nyak Arief No. 48, Kopelma Darussalam, Kec. Syiah Kuala, Banda Aceh',
    district: 'Syiah Kuala, Banda Aceh',
    pic_name: 'Ibu Cut Rahmawati',
    whatsapp: '0812-6901-1101',
    npwp: '01.441.202.1-101.000',
    credit_verified: true,
    top_days: 14,
    credit_limit_rp: 150000000,
    credit_used_rp: 48500000,
    status: 'AKTIF',
    lat: 5.5719,
    lng: 95.3694,
    daily_usage_kg: { 'tongkol-iqf': 15, 'tenggiri-iqf': 10, 'kakap-chilled': 8 },
    estimated_kitchen_stock_kg: { 'tongkol-iqf': 12, 'tenggiri-iqf': 22, 'kakap-chilled': 16 }
  },
  {
    id: 'MITRA-AB-002',
    name: 'Dapur SPPG Aceh Besar (Darussalam)',
    type: 'SPPG',
    address: 'Jl. Inong Balee No. 12, Limpok, Kec. Darussalam, Kab. Aceh Besar',
    district: 'Darussalam, Aceh Besar',
    pic_name: 'Bpk. Teuku Fauzan',
    whatsapp: '0812-6901-1102',
    npwp: '01.441.202.2-101.000',
    credit_verified: true,
    top_days: 14,
    credit_limit_rp: 120000000,
    credit_used_rp: 31200000,
    status: 'AKTIF',
    lat: 5.5653,
    lng: 95.3772,
    daily_usage_kg: { 'tongkol-iqf': 14, 'tongkol-chilled': 8 },
    estimated_kitchen_stock_kg: { 'tongkol-iqf': 16, 'tongkol-chilled': 10 }
  },
  {
    id: 'MITRA-BNA-003',
    name: 'Hermes Palace Hotel Banda Aceh',
    type: 'HOTEL',
    address: 'Jl. T. Panglima Nyak Makam, Lambhuk, Kec. Ulee Kareng, Banda Aceh',
    district: 'Ulee Kareng, Banda Aceh',
    pic_name: 'Chef Reza Aryandi',
    whatsapp: '0811-6802-203',
    npwp: '02.318.904.5-101.000',
    credit_verified: true,
    top_days: 14,
    credit_limit_rp: 100000000,
    credit_used_rp: 27600000,
    status: 'AKTIF',
    lat: 5.5535,
    lng: 95.3446,
    daily_usage_kg: { 'kakap-chilled': 18, 'kerapu-iqf': 10, 'tenggiri-iqf': 12 },
    estimated_kitchen_stock_kg: { 'kakap-chilled': 14, 'kerapu-iqf': 18, 'tenggiri-iqf': 25 }
  },
  {
    id: 'MITRA-BNA-004',
    name: 'Kyriad Muraya Hotel Aceh',
    type: 'HOTEL',
    address: 'Jl. Teuku Moh. Daud Beureueh No. 5, Simpang Lima, Banda Aceh',
    district: 'Kuta Alam, Banda Aceh',
    pic_name: 'Chef Hendra Saputra',
    whatsapp: '0811-6802-204',
    npwp: '02.774.118.3-101.000',
    credit_verified: true,
    top_days: 7,
    credit_limit_rp: 80000000,
    credit_used_rp: 19800000,
    status: 'AKTIF',
    lat: 5.5546,
    lng: 95.3237,
    daily_usage_kg: { 'kakap-iqf': 12, 'tenggiri-iqf': 10 },
    estimated_kitchen_stock_kg: { 'kakap-iqf': 20, 'tenggiri-iqf': 15 }
  },
  {
    id: 'MITRA-BNA-005',
    name: 'Restoran Seafood Lampulo & Ulee Lheue',
    type: 'RESTAURANT',
    address: 'Jl. Sultan Iskandar Muda No. 88, Ulee Lheue, Kec. Meuraxa, Banda Aceh',
    district: 'Meuraxa, Banda Aceh',
    pic_name: 'Bpk. Bang Yus',
    whatsapp: '0813-6012-5505',
    npwp: '03.112.660.9-101.000',
    credit_verified: false,
    top_days: 0,
    credit_limit_rp: 40000000,
    credit_used_rp: 8400000,
    status: 'AKTIF',
    lat: 5.5608,
    lng: 95.2869,
    daily_usage_kg: { 'tongkol-chilled': 16, 'kakap-chilled': 12 },
    estimated_kitchen_stock_kg: { 'tongkol-chilled': 14, 'kakap-chilled': 18 }
  }
];

const SEED_PRODUCTS = [
  {
    id: 'tongkol-iqf',
    sku: 'SKU-TGL-IQF-01',
    name: 'Ikan Tongkol / Suree Fillet (IQF)',
    fish_type: 'TONGKOL',
    category: 'IQF',
    cut_spec: 'Fillet Ready-to-Cook IQF, Pin-Boned Bebas Duri, 100% Net Yield, 0% Glazing',
    pack_weight_kg: 10,
    catalog_price_rp: 74000,
    price_lock_rp: 62000,
    cold_storage_stock_kg: 420,
    sni_score: 8.5,
    net_yield_ratio: 0.50,
    img_whole: './assets/tongkol_utuh.png',
    img_fillet: './assets/tongkol_fillet.png',
    description: 'Ikan tongkol (suree) segar tangkapan perairan Aceh dari PPS Kutaraja Lampulo, diproses fillet bebas duri dan dibekukan cepat IQF -18°C s.d. -20°C.'
  },
  {
    id: 'tongkol-chilled',
    sku: 'SKU-TGL-CHL-02',
    name: 'Ikan Tongkol / Suree Fillet (Chilled)',
    fish_type: 'TONGKOL',
    category: 'Chilled',
    cut_spec: 'Fillet Segar Chilled (-2°C s.d. 0°C), Vakum Harian, 100% Net Yield',
    pack_weight_kg: 5,
    catalog_price_rp: 78000,
    price_lock_rp: 66000,
    cold_storage_stock_kg: 85,
    sni_score: 8.6,
    net_yield_ratio: 0.50,
    img_whole: './assets/tongkol_utuh.png',
    img_fillet: './assets/tongkol_fillet.png',
    description: 'Fillet tongkol segar harian tanpa beku untuk kuah asam keueng, tumis, dan siklus menu harian SPPG Banda Aceh.'
  },
  {
    id: 'kakap-chilled',
    sku: 'SKU-KKP-CHL-03',
    name: 'Ikan Kakap Merah Fillet (Chilled)',
    fish_type: 'KAKAP_MERAH',
    category: 'Chilled',
    cut_spec: 'Fillet Pin-Boned Chilled (-2°C s.d. 0°C), 100% Net Yield, 0% Glazing',
    pack_weight_kg: 5,
    catalog_price_rp: 118000,
    price_lock_rp: 98000,
    cold_storage_stock_kg: 145,
    sni_score: 8.4,
    net_yield_ratio: 0.50,
    img_whole: './assets/kakap_utuh.png',
    img_fillet: './assets/kakap_fillet.png',
    description: 'Kakap merah tangkapan laut dalam Pulo Aceh dengan daging putih kenyal manis, lulus skor organoleptik SNI 2729:2021.'
  },
  {
    id: 'kakap-iqf',
    sku: 'SKU-KKP-IQF-04',
    name: 'Ikan Kakap Merah Fillet (IQF)',
    fish_type: 'KAKAP_MERAH',
    category: 'IQF',
    cut_spec: 'Fillet IQF Vakum 1 kg x 5 Pack, 100% Net Yield, 0% Glazing',
    pack_weight_kg: 5,
    catalog_price_rp: 114000,
    price_lock_rp: 95000,
    cold_storage_stock_kg: 260,
    sni_score: 8.4,
    net_yield_ratio: 0.50,
    img_whole: './assets/kakap_utuh.png',
    img_fillet: './assets/kakap_fillet.png',
    description: 'Buffer stock fillet kakap merah beku cepat untuk proteksi harga kontrak 1–3 bulan hotel dan restoran.'
  },
  {
    id: 'tenggiri-iqf',
    sku: 'SKU-TGR-IQF-05',
    name: 'Ikan Tenggiri Fillet / Steak (IQF)',
    fish_type: 'TENGGIRI',
    category: 'IQF',
    cut_spec: 'Steak & Fillet Bebas Duri IQF, 100% Net Yield, 0% Glazing',
    pack_weight_kg: 5,
    catalog_price_rp: 112000,
    price_lock_rp: 95000,
    cold_storage_stock_kg: 210,
    sni_score: 8.5,
    net_yield_ratio: 0.50,
    img_whole: './assets/tenggiri_utuh.png',
    img_fillet: './assets/tenggiri_fillet.png',
    description: 'Tenggiri segar Lampulo bertekstur padat untuk steak panggang, gulai Aceh, dan olahan protein tinggi SPPG.'
  },
  {
    id: 'kerapu-iqf',
    sku: 'SKU-KRP-IQF-06',
    name: 'Ikan Kerapu Fillet Premium (IQF)',
    fish_type: 'KERAPU',
    category: 'IQF',
    cut_spec: 'Fillet Fine-Dining Pin-Boned IQF, 100% Net Yield, 0% Glazing',
    pack_weight_kg: 5,
    catalog_price_rp: 152000,
    price_lock_rp: 128000,
    cold_storage_stock_kg: 110,
    sni_score: 8.7,
    net_yield_ratio: 0.50,
    img_whole: './assets/kerapu_utuh.png',
    img_fillet: './assets/kerapu_fillet.png',
    description: 'Kerapu kualitas hotel berbintang dari perairan Sabang & Aceh Besar, siap porsi untuk kukus, tim, dan pan-seared.'
  }
];

const SEED_CONTRACTS = [
  {
    id: 'KONTRAK-PL-2026-001',
    mitra_id: 'MITRA-BNA-001',
    mitra_name: 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)',
    product_id: 'tongkol-iqf',
    sku: 'SKU-TGL-IQF-01',
    product_name: 'Ikan Tongkol / Suree Fillet (IQF)',
    locked_price_rp: 62000,
    spot_price_rp: 74000,
    quota_kg: 1000,
    used_kg: 820,
    duration_months: 3,
    valid_until: '2027-03-31',
    status: 'ACTIVE',
    topup_requested: false
  },
  {
    id: 'KONTRAK-PL-2026-002',
    mitra_id: 'MITRA-BNA-001',
    mitra_name: 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)',
    product_id: 'tenggiri-iqf',
    sku: 'SKU-TGR-IQF-05',
    product_name: 'Ikan Tenggiri Fillet / Steak (IQF)',
    locked_price_rp: 95000,
    spot_price_rp: 112000,
    quota_kg: 500,
    used_kg: 210,
    duration_months: 2,
    valid_until: '2027-02-28',
    status: 'ACTIVE',
    topup_requested: false
  },
  {
    id: 'KONTRAK-PL-2026-003',
    mitra_id: 'MITRA-BNA-003',
    mitra_name: 'Hermes Palace Hotel Banda Aceh',
    product_id: 'kakap-chilled',
    sku: 'SKU-KKP-CHL-03',
    product_name: 'Ikan Kakap Merah Fillet (Chilled)',
    locked_price_rp: 98000,
    spot_price_rp: 118000,
    quota_kg: 600,
    used_kg: 495,
    duration_months: 3,
    valid_until: '2027-03-31',
    status: 'TOPUP_REQUESTED',
    topup_requested: true
  },
  {
    id: 'KONTRAK-PL-2026-004',
    mitra_id: 'MITRA-BNA-004',
    mitra_name: 'Kyriad Muraya Hotel Aceh',
    product_id: 'kakap-iqf',
    sku: 'SKU-KKP-IQF-04',
    product_name: 'Ikan Kakap Merah Fillet (IQF)',
    locked_price_rp: 95000,
    spot_price_rp: 114000,
    quota_kg: 400,
    used_kg: 180,
    duration_months: 2,
    valid_until: '2027-02-28',
    status: 'ACTIVE',
    topup_requested: false
  }
];

const SEED_ORDERS = [
  {
    id: 'ORD-SR-2026-0821',
    order_code: 'SR-2026-0821',
    mitra_id: 'MITRA-BNA-001',
    mitra_name: 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)',
    source: 'AI_DRAFT',
    fulfillment_type: 'COLD_CHAIN_DELIVERY',
    status: 'DITERIMA_DAPUR',
    delivery_slot: '2026-12-27 05:15 WIB',
    total_net_yield_kg: 30,
    actual_received_kg: 30,
    total_price_rp: 1860000,
    batch_code: 'BATCH-LMP-0418',
    items: [
      {
        product_id: 'tongkol-iqf',
        sku: 'SKU-TGL-IQF-01',
        product_name: 'Ikan Tongkol / Suree Fillet (IQF)',
        qty_kg: 30,
        actual_received_kg: 30,
        unit_price_rp: 62000,
        spot_price_rp: 74000,
        used_price_lock: true,
        subtotal_rp: 1860000
      }
    ],
    approved_by: 'Ibu Cut Rahmawati',
    approved_at: '2026-12-26T18:30:00+07:00',
    created_at: '2026-12-26T18:15:00+07:00'
  },
  {
    id: 'ORD-SR-2026-0822',
    order_code: 'SR-2026-0822',
    mitra_id: 'MITRA-BNA-003',
    mitra_name: 'Hermes Palace Hotel Banda Aceh',
    source: 'MANUAL',
    fulfillment_type: 'COLD_CHAIN_DELIVERY',
    status: 'IN_TRANSIT',
    delivery_slot: '2026-12-27 05:35 WIB',
    total_net_yield_kg: 35,
    actual_received_kg: null,
    total_price_rp: 3430000,
    batch_code: 'BATCH-LMP-0418',
    items: [
      {
        product_id: 'kakap-chilled',
        sku: 'SKU-KKP-CHL-03',
        product_name: 'Ikan Kakap Merah Fillet (Chilled)',
        qty_kg: 35,
        actual_received_kg: null,
        unit_price_rp: 98000,
        spot_price_rp: 118000,
        used_price_lock: true,
        subtotal_rp: 3430000
      }
    ],
    approved_by: 'Chef Reza Aryandi',
    approved_at: '2026-12-26T19:05:00+07:00',
    created_at: '2026-12-26T19:05:00+07:00'
  },
  {
    id: 'ORD-SR-2026-0823',
    order_code: 'SR-2026-0823',
    mitra_id: 'MITRA-BNA-005',
    mitra_name: 'Restoran Seafood Lampulo & Ulee Lheue',
    source: 'MANUAL',
    fulfillment_type: 'DIRECT_PICKUP',
    status: 'READY_FOR_PICKUP',
    delivery_slot: '2026-12-27 05:30 WIB (Direct On-Site Pickup PPS Lampulo)',
    total_net_yield_kg: 20,
    actual_received_kg: null,
    total_price_rp: 1560000,
    batch_code: 'BATCH-LMP-0420',
    items: [
      {
        product_id: 'tongkol-chilled',
        sku: 'SKU-TGL-CHL-02',
        product_name: 'Ikan Tongkol / Suree Fillet (Chilled)',
        qty_kg: 20,
        actual_received_kg: null,
        unit_price_rp: 78000,
        spot_price_rp: 78000,
        used_price_lock: false,
        subtotal_rp: 1560000
      }
    ],
    approved_by: 'Bpk. Bang Yus',
    approved_at: '2026-12-26T20:10:00+07:00',
    created_at: '2026-12-26T20:10:00+07:00'
  }
];

const SEED_INVOICES = [
  {
    id: 'INV-SR-2026-0821',
    invoice_code: 'INV-SR-2026-0821',
    order_id: 'ORD-SR-2026-0821',
    order_code: 'SR-2026-0821',
    mitra_id: 'MITRA-BNA-001',
    mitra_name: 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)',
    tax_regime: 'PPH_FINAL_05',
    subtotal_rp: 1860000,
    tax_rp: 9300,
    total_rp: 1869300,
    payment_status: 'MENUNGGU_VERIFIKASI_CFO',
    payment_method: 'VA Bank Syariah Indonesia (BSI)',
    due_date: '2027-01-10',
    audit_checklist_json: {
      surat_pesanan: true,
      berita_acara_terima_berat: true,
      draf_efaktur: true,
      bukti_suhu_serah_terima: true
    },
    eskalasi_cfo: false,
    verified_by_cfo: null,
    verified_at: null,
    paid_at: null,
    created_at: '2026-12-27T05:30:00+07:00'
  },
  {
    id: 'INV-SR-2026-0814',
    invoice_code: 'INV-SR-2026-0814',
    order_id: 'ORD-SR-2026-0822',
    order_code: 'SR-2026-0822',
    mitra_id: 'MITRA-BNA-003',
    mitra_name: 'Hermes Palace Hotel Banda Aceh',
    tax_regime: 'PPH_FINAL_05',
    subtotal_rp: 3430000,
    tax_rp: 17150,
    total_rp: 3447150,
    payment_status: 'LUNAS',
    payment_method: 'QRIS Bank Aceh Syariah',
    due_date: '2027-01-08',
    audit_checklist_json: {
      surat_pesanan: true,
      berita_acara_terima_berat: true,
      draf_efaktur: true,
      bukti_suhu_serah_terima: true
    },
    eskalasi_cfo: false,
    verified_by_cfo: 'Hanif Maulana (CFO Siree)',
    verified_at: '2026-12-26T10:15:00+07:00',
    paid_at: '2026-12-26T14:22:00+07:00',
    created_at: '2026-12-25T07:00:00+07:00'
  }
];

const SEED_COLD_CHAIN_LOGS = [
  {
    id: 'CCL-2026-0418',
    unit_name: 'Cold Room Chilled 01 (PPS Lampulo)',
    mode: 'CHILLED',
    temperature_c: -1.2,
    threshold_min_c: -2.0,
    threshold_max_c: 0.0,
    is_anomaly: false,
    ice_gel_verified: true,
    handover_verified: true,
    order_id: 'ORD-SR-2026-0822',
    batch_code: 'BATCH-LMP-0418',
    commodity_label: 'Kakap Merah Fillet (Chilled)',
    net_yield_kg: 35.0,
    total_rp: 3430000,
    status_label: 'QC Passed',
    notes: 'Suhu stabil sebelum muat pagi. Skor SNI 8,4.',
    verified_by: 'Staf Logistik Lampulo',
    logged_at: '2026-12-27T04:15:00+07:00'
  },
  {
    id: 'CCL-2026-0419',
    unit_name: 'Blast Freezer IQF 02 (PPS Lampulo)',
    mode: 'FROZEN_IQF',
    temperature_c: -18.8,
    threshold_min_c: -20.0,
    threshold_max_c: -18.0,
    is_anomaly: false,
    ice_gel_verified: true,
    handover_verified: false,
    order_id: 'ORD-SR-2026-0821',
    batch_code: 'BATCH-LMP-0419',
    commodity_label: 'Tenggiri Fillet (IQF)',
    net_yield_kg: 50.0,
    total_rp: 4750000,
    status_label: 'Dalam Pengiriman',
    notes: 'Armada 01 rute Syiah Kuala & Darussalam berangkat 04:45 WIB.',
    verified_by: 'Staf Logistik Lampulo',
    logged_at: '2026-12-27T04:30:00+07:00'
  },
  {
    id: 'CCL-2026-0420',
    unit_name: 'Cooler Box B (Armada 01)',
    mode: 'CHILLED',
    temperature_c: 2.4,
    threshold_min_c: -2.0,
    threshold_max_c: 0.0,
    is_anomaly: true,
    ice_gel_verified: false,
    handover_verified: false,
    order_id: 'ORD-SR-2026-0823',
    batch_code: 'BATCH-LMP-0420',
    commodity_label: 'Tongkol Fillet (Chilled)',
    net_yield_kg: 20.0,
    total_rp: 1240000,
    status_label: 'Temperature Breach',
    notes: 'Suhu cooler box melewati ambang Chilled (-2°C s.d. 0°C). Perlu tambahan reusable ice gel.',
    verified_by: null,
    logged_at: '2026-12-27T04:40:00+07:00'
  }
];

const SEED_INBOUND_BATCHES = [
  {
    id: 'INB-2026-0418',
    batch_code: 'BATCH-LMP-0418',
    source_tpi: 'TPI PPS Kutaraja Lampulo — KM Bintang Aceh',
    fish_type: 'KAKAP_MERAH',
    raw_weight_kg: 70,
    net_fillet_kg: 35,
    actual_yield_pct: 50.0,
    sni_organoleptic_score: 8.4,
    storage_mode: 'Chilled',
    qc_status: 'QC_PASSED',
    received_at: '2026-12-26T06:20:00+07:00'
  },
  {
    id: 'INB-2026-0419',
    batch_code: 'BATCH-LMP-0419',
    source_tpi: 'TPI PPS Kutaraja Lampulo — KM Samudera Jaya',
    fish_type: 'TENGGIRI',
    raw_weight_kg: 100,
    net_fillet_kg: 50,
    actual_yield_pct: 50.0,
    sni_organoleptic_score: 8.5,
    storage_mode: 'IQF',
    qc_status: 'QC_PASSED',
    received_at: '2026-12-26T07:05:00+07:00'
  },
  {
    id: 'INB-2026-0420',
    batch_code: 'BATCH-LMP-0420',
    source_tpi: 'TPI PPS Kutaraja Lampulo — Nelayan Pulo Aceh',
    fish_type: 'TONGKOL',
    raw_weight_kg: 40,
    net_fillet_kg: 20,
    actual_yield_pct: 50.0,
    sni_organoleptic_score: 8.6,
    storage_mode: 'Chilled',
    qc_status: 'QC_PASSED',
    received_at: '2026-12-26T07:45:00+07:00'
  }
];

const SEED_WASTE_LOGS = [
  {
    id: 'WST-2026-001',
    batch_code: 'BATCH-LMP-0418',
    waste_weight_kg: 35,
    buyer_partner: 'Peternakan Maggot BSF Krueng Barona Jaya (Aceh Besar)',
    revenue_rp: 105000,
    logged_at: '2026-12-26T13:30:00+07:00'
  },
  {
    id: 'WST-2026-002',
    batch_code: 'BATCH-LMP-0419',
    waste_weight_kg: 50,
    buyer_partner: 'Sentra Tepung Pakan Ternak Lambaro (Aceh Besar)',
    revenue_rp: 175000,
    logged_at: '2026-12-26T15:10:00+07:00'
  }
];

function buildSeedUsers() {
  const hash = (plain) => bcrypt.hashSync(plain, 10);
  return [
    {
      id: 'USR-SPPG-001',
      email: 'chef@sppg-bandaaceh.id',
      password_hash: hash('SireeChef#2026!'),
      full_name: 'Ibu Cut Rahmawati',
      role: 'chef_sppg',
      mitra_id: 'MITRA-BNA-001',
      mitra_name: 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)',
      phone: '0812-6901-1101'
    },
    {
      id: 'USR-HOTEL-003',
      email: 'chef@hermespalace.id',
      password_hash: hash('SireeChef#2026!'),
      full_name: 'Chef Reza Aryandi',
      role: 'chef_sppg',
      mitra_id: 'MITRA-BNA-003',
      mitra_name: 'Hermes Palace Hotel Banda Aceh',
      phone: '0811-6802-203'
    },
    {
      id: 'USR-CFO-001',
      email: 'cfo@siree.id',
      password_hash: hash('SireeCFO#2026!'),
      full_name: 'Hanif Maulana (CFO Siree)',
      role: 'cfo',
      mitra_id: null,
      mitra_name: 'Processing Hub PPS Kutaraja Lampulo',
      phone: '0822-6036-2389'
    },
    {
      id: 'USR-LOG-001',
      email: 'logistik@siree.id',
      password_hash: hash('SireeLogistik#2026!'),
      full_name: 'Muhammad Rizki (Staf Logistik Cold-Chain)',
      role: 'logistics',
      mitra_id: null,
      mitra_name: 'Armada Cold-Chain PPS Lampulo',
      phone: '0822-6036-2389'
    },
    {
      id: 'USR-ADM-001',
      email: 'admin@siree.id',
      password_hash: hash('SireeAdmin#2026!'),
      full_name: 'Muhammad Hafidhul Sultan (CEO / Operasional Hub)',
      role: 'admin',
      mitra_id: null,
      mitra_name: 'Modern Processing Hub PPS Kutaraja Lampulo',
      phone: '0822-6036-2389'
    }
  ];
}

module.exports = {
  HUB_INFO,
  SEED_MITRA,
  SEED_PRODUCTS,
  SEED_CONTRACTS,
  SEED_ORDERS,
  SEED_INVOICES,
  SEED_COLD_CHAIN_LOGS,
  SEED_INBOUND_BATCHES,
  SEED_WASTE_LOGS,
  buildSeedUsers
};
