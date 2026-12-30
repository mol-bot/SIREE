const crypto = require('crypto');
const env = require('../config/env');
const { generateStructuredReasoning } = require('../lib/llmClient');
const { conciergeAgentOutputSchema } = require('../schemas/validators');

/**
 * ============================================================================
 * AGEN 4 — Siree AI Concierge & Navigation Agent (Chatbot + Eskalasi WhatsApp)
 * ============================================================================
 * Tools (Read-Only + Ticket Logger):
 *  - read_public_catalog_summary()
 *  - read_siree_knowledge_base()
 *  - get_navigation_routes(role)
 *  - create_admin_escalation_ticket(user, summary)
 *
 * Guardrails Ketat:
 *  - DILARANG negosiasi harga/kontrak khusus, memberi diskon, atau janji kuota.
 *  - DILARANG memproses komplain mutu, retur/refund, sengketa faktur/timbangan,
 *    persetujuan termin TOP, atau kendala pengiriman darurat.
 *  - WAJIB menolak sopan, mencatat tiket eskalasi, dan menampilkan link
 *    WhatsApp Admin Manusia (https://wa.me/<NEXT_PUBLIC_ADMIN_WA_NUMBER>?text=...).
 */

const SIREE_KNOWLEDGE_BASE = {
  hub: 'Modern Processing Hub PPS Kutaraja Lampulo, Kec. Kuta Alam, Kota Banda Aceh.',
  coverage: 'Kota Banda Aceh (Syiah Kuala, Kuta Alam, Ulee Kareng, Meuraxa) dan Kabupaten Aceh Besar (Darussalam, Lambaro).',
  commodities: '4 komoditas inti: Ikan Tongkol (Suree), Kakap Merah, Tenggiri, dan Kerapu dalam format Fillet Ready-to-Cook (pin-boned bebas duri, 100% net yield, 0% glazing berlebih).',
  cold_chain: 'Zona Chilled (-2°C s.d. 0°C) untuk penggunaan segar harian dan Zona Frozen/IQF (-18°C s.d. -20°C) untuk buffer stock kontrak.',
  sni: 'Seluruh bahan baku hulu wajib lolos uji organoleptik SNI 2729:2021 dengan skor minimal 7,0 (sistem menolak otomatis di bawah 7).',
  delivery: 'Pengiriman pagi Cold-Chain tiba pukul 05:00-06:00 WIB selaras shift prep dapur, atau opsi Direct On-Site Pickup di PPS Lampulo dengan ongkir Rp 0.',
  price_lock: 'Kontrak Price Lock tersedia untuk durasi 1, 2, atau 3 bulan dengan harga tetap terhadap fluktuasi musim angin di Aceh.',
  audit_sppg: 'SPPG Audit Pack (untuk Program MBG) mencakup 4 bukti lengkap: Surat Pesanan, Berita Acara Berat Bersih Aktual, e-Faktur PPh Final 0,5% / PKP, dan Bukti Suhu & QC SNI.',
  zero_waste: 'Sisa pengolahan (~50% bobot utuh: kepala, tulang, jeroan) dialihkan ke peternak maggot BSF dan pakan ternak Aceh Besar.'
};

const ADVANCE_ESCALATION_RULES = [
  {
    regex: /(negosiasi|nego|harga khusus|diskon tambahan|potongan harga|tender|kontrak kustom|custom contract|tawar)/i,
    reason: 'Permintaan negosiasi harga atau kontrak kustom di luar kewenangan AI.'
  },
  {
    regex: /(komplain|komplen|retur|refund|uang kembali|rusak|bau|busuk|tidak segar|cacat|bocor)/i,
    reason: 'Laporan komplain mutu produk, retur, atau permintaan refund wajib ditangani Admin & QC/CFO manusia.'
  },
  {
    regex: /(sengketa|selisih timbang|kurang berat|timbangan beda|revisi faktur|salah tagihan|faktur salah|dispute)/i,
    reason: 'Sengketa timbangan atau revisi e-Faktur pajak wajib diverifikasi langsung oleh CFO Siree.'
  },
  {
    regex: /(termin|top\s?\d*|kredit|tempo bayar|cicil|cicilan|hutang|piutang|perpanjang tempo)/i,
    reason: 'Pengajuan atau perubahan termin pembayaran (TOP) membutuhkan persetujuan langsung CFO Siree.'
  },
  {
    regex: /(darurat|terlambat|belum sampai|kurir hilang|mogok|mati lampu|genset|batal kirim|cancel order)/i,
    reason: 'Kendala operasional atau pengiriman darurat membutuhkan penanganan langsung Tim Logistik & Admin Manusia.'
  }
];

function getNavigationRoutes(role = 'chef_sppg') {
  const routes = [
    { label: 'Buka Ringkasan & Antrean HITL', route: '/overview', view: 'overview' },
    { label: 'Buka Katalog IQF (-18°C)', route: '/catalog?category=IQF', view: 'catalog', filter: 'IQF' },
    { label: 'Buka Katalog Chilled Harian', route: '/catalog?category=Chilled', view: 'catalog', filter: 'Chilled' },
    { label: 'Lihat Kontrak Price Lock', route: '/contracts', view: 'contracts' },
    { label: 'Buka Monitor Cold-Chain & Rute Pagi', route: '/coldchain', view: 'coldchain' },
    { label: 'Lihat e-Faktur & Unduh Audit SPPG', route: '/billing', view: 'billing' },
    { label: 'Buka Hub PPS Lampulo & Kalkulator ESG', route: '/hub', view: 'hub' }
  ];
  if (role === 'cfo') {
    return [routes[5], routes[3], routes[0], routes[6]];
  }
  if (role === 'logistics') {
    return [routes[4], routes[0], routes[6], routes[1]];
  }
  return routes;
}

function detectAdvanceEscalation(message) {
  for (const rule of ADVANCE_ESCALATION_RULES) {
    if (rule.regex.test(message)) {
      return { matched: true, reason: rule.reason };
    }
  }
  return { matched: false, reason: null };
}

function selectRelevantNavButtons(message, role) {
  const text = String(message || '').toLowerCase();
  const all = getNavigationRoutes(role);
  const picked = [];

  if (/iqf|beku|frozen/.test(text)) picked.push({ label: 'Buka Katalog IQF (-18°C)', route: '/catalog?category=IQF', view: 'catalog', filter: 'IQF' });
  if (/chilled|segar|harian/.test(text)) picked.push({ label: 'Buka Katalog Chilled Harian', route: '/catalog?category=Chilled', view: 'catalog', filter: 'Chilled' });
  if (/katalog|ikan|tongkol|suree|kakap|tenggiri|kerapu|produk|pesan|pickup/.test(text) && picked.length === 0) {
    picked.push({ label: 'Buka Katalog Ready-to-Cook', route: '/catalog', view: 'catalog', filter: 'all' });
  }
  if (/price lock|kontrak|kuota|harga|hemat|top-?up/.test(text)) {
    picked.push({ label: 'Lihat Kontrak Price Lock', route: '/contracts', view: 'contracts' });
  }
  if (/suhu|cold|freezer|cooler|rute|kirim|pagi|05|ice gel|logistik/.test(text)) {
    picked.push({ label: 'Buka Monitor Cold-Chain & Rute Pagi', route: '/coldchain', view: 'coldchain' });
  }
  if (/faktur|invoice|audit|sppg|mbg|pajak|bayar|qris|bsi|komplain|retur|selisih/.test(text)) {
    picked.push({ label: 'Lihat e-Faktur & Audit SPPG', route: '/billing', view: 'billing' });
  }
  if (/esg|waste|limbah|maggot|bsf|sni|inbound|lampulo/.test(text)) {
    picked.push({ label: 'Buka Hub PPS Lampulo & ESG', route: '/hub', view: 'hub' });
  }

  if (picked.length === 0) {
    return all.slice(0, 2);
  }
  // Deduplicate by view+filter
  const seen = new Set();
  return picked.filter((btn) => {
    const key = `${btn.view}:${btn.filter || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3);
}

function buildRuleBasedInfoAnswer(message, catalogSummary) {
  const q = String(message || '').toLowerCase();

  if (/sni|mutu|organoleptik|segar|kualitas/.test(q)) {
    return `Standar mutu Siree mengikuti SNI 2729:2021 dengan skor organoleptik minimal 7,0 pada penerimaan TPI PPS Kutaraja Lampulo (sistem otomatis menolak batch di bawah 7,0). Seluruh fillet diproses pin-boned bebas duri dengan 100% net yield dan 0% glazing berlebih.`;
  }
  if (/chilled|iqf|suhu|cold|freezer|cooler|rute|05|pagi/.test(q)) {
    return `Siree memisahkan dua zona rantai dingin: Chilled (-2°C s.d. 0°C) untuk olahan segar harian dan Frozen/IQF (-18°C s.d. -20°C) untuk buffer stock. Pengiriman pagi tiba pukul 05:00-06:00 WIB di Banda Aceh & Aceh Besar, atau Anda dapat memilih Direct On-Site Pickup di PPS Lampulo (ongkir Rp 0).`;
  }
  if (/price lock|kontrak|kuota|hemat|fluktuasi/.test(q)) {
    return `Price Lock Contract memungkinkan dapur Horeka dan SPPG mengunci harga fillet selama 1 hingga 3 bulan terhadap fluktuasi musim angin Aceh. Anda dapat menghitung simulasi hemat secara deterministik dan mengajukan top-up kuota langsung dari menu Kontrak Price Lock.`;
  }
  if (/audit|sppg|mbg|faktur|pajak|bayar|qris|bsi/.test(q)) {
    return `Setiap pesanan SPPG/MBG dilengkapi bundel SPPG Audit Pack (Surat Pesanan, Berita Acara Berat Aktual, e-Faktur PPh Final 0,5% atau PKP, dan Bukti Suhu & QC SNI). Semua e-Faktur diverifikasi CFO melalui gerbang HITL dan mendukung pembayaran QRIS Bank Aceh serta VA BSI.`;
  }
  if (/esg|waste|limbah|maggot|bsf|green kitchen/.test(q)) {
    return `Melalui program Zero Waste di PPS Kutaraja Lampulo, sekitar 50% bobot ikan utuh berupa kepala, tulang, dan jeroan dikelola di hub dan disalurkan ke peternak maggot BSF Aceh Besar. Anda dapat menghitung dampak lingkungan dan mencetak Sertifikat Green Kitchen di menu Hub Lampulo & ESG.`;
  }
  if (/katalog|ikan|tongkol|suree|kakap|tenggiri|kerapu|stok|produk/.test(q)) {
    const skuList = catalogSummary.map((p) => `${p.name} (${p.category}, stok ${p.stock_kg} kg)`).join('; ');
    return `Siree menyediakan 4 komoditas inti siap masak dari PPS Kutaraja Lampulo (100% net yield, 0% glazing): ${skuList}. Anda juga bisa menekan tombol "Cek Fisik Utuh" pada setiap produk untuk melihat perbandingan ikan utuh vs fillet.`;
  }
  return `Halo, saya Siree AI Concierge. Saya dapat membantu menjelaskan katalog fillet Ready-to-Cook (Tongkol/Suree, Kakap Merah, Tenggiri, Kerapu), standar SNI 2729:2021, Cold-Chain (-18°C & Chilled), Kontrak Price Lock 1-3 bulan, jadwal kirim pagi 05:00-06:00 WIB, dan SPPG Audit Pack. Pilih tombol pintasan di bawah atau ajukan pertanyaan Anda.`;
}

function buildWhatsAppEscalationUrl({ ticketId, user, currentPage, question, reason }) {
  const waNum = env.NEXT_PUBLIC_ADMIN_WA_NUMBER;
  const text = [
    `Halo Admin Siree (PPS Kutaraja Lampulo),`,
    `Saya butuh bantuan manusia terkait eskalasi dari Siree AI Concierge.`,
    ``,
    `Tiket: ${ticketId}`,
    `Nama / Peran: ${user?.full_name || 'Pengguna Siree'} (${user?.role || 'mitra'})`,
    `Mitra: ${user?.mitra_name || user?.mitra_id || 'Banda Aceh / Aceh Besar'}`,
    `Halaman Aktif: /${currentPage || 'overview'}`,
    `Kategori Eskalasi: ${reason}`,
    `Pertanyaan: "${question}"`
  ].join('\n');
  return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
}

async function runConciergeAgent({ repo, message, user = null, currentPage = 'overview' }) {
  const cleanMessage = String(message || '').trim().slice(0, 1000);
  if (cleanMessage.length < 2) {
    throw new Error('Pesan pertanyaan minimal 2 karakter.');
  }

  // Read-only tools
  const products = await repo.listProducts();
  const catalogSummary = products.map((p) => ({
    sku: p.sku,
    name: p.name,
    category: p.category,
    stock_kg: p.cold_storage_stock_kg,
    sni_score: p.sni_score
  }));
  const role = user?.role || 'chef_sppg';
  const navButtons = selectRelevantNavButtons(cleanMessage, role);

  // 1. Deterministic Advance Escalation Check (HARD GUARDRAIL)
  const hardCheck = detectAdvanceEscalation(cleanMessage);

  // 2. Call Gemini (@google/genai) for conversational polish + secondary intent check
  const llmResult = await generateStructuredReasoning({
    systemPrompt: [
      'Anda adalah Agen 4 (Siree AI Concierge & Navigation Agent) untuk platform rantai pasok perikanan B2B Siree di PPS Kutaraja Lampulo, Banda Aceh.',
      'Jawab HANYA JSON valid dengan field: jawaban_teks (string, Bahasa Indonesia profesional, ringkas max 3 kalimat, tanpa em-dash dan tanpa emoji), perlu_admin_manusia (boolean), alasan_eskalasi (string atau null).',
      'ATURAN KETAT: Dilarang negosiasi harga/kontrak khusus, memberi diskon, menyetujui TOP, menangani komplain mutu/retur/refund, atau mengubah pesanan/faktur. Jika pengguna meminta hal tersebut atau di luar konteks Siree, wajib set perlu_admin_manusia=true.'
    ].join(' '),
    userPrompt: JSON.stringify({
      pertanyaan: cleanMessage,
      peran_pengguna: role,
      halaman_aktif: currentPage,
      wajib_eskalasi_guardrail: hardCheck.matched,
      alasan_guardrail: hardCheck.reason,
      knowledge_base: SIREE_KNOWLEDGE_BASE,
      ringkasan_katalog: catalogSummary
    }),
    fallbackBuilder: () => ({
      jawaban_teks: hardCheck.matched
        ? `Untuk permintaan tersebut (${hardCheck.reason.replace(/\.$/, '')}), keputusan perlu ditangani langsung oleh Admin & Tim Operasional/Keuangan Siree agar sesuai kebijakan resmi. Saya sudah menyiapkan tiket eskalasi dan ringkasan konteks untuk diteruskan ke Admin Manusia via WhatsApp.`
        : buildRuleBasedInfoAnswer(cleanMessage, catalogSummary),
      perlu_admin_manusia: hardCheck.matched,
      alasan_eskalasi: hardCheck.reason
    })
  });

  // Guardrail keras tidak boleh dibatalkan oleh LLM
  const perluAdminManusia = hardCheck.matched || Boolean(llmResult.data?.perlu_admin_manusia);
  const alasanEskalasi =
    hardCheck.reason ||
    (perluAdminManusia
      ? String(llmResult.data?.alasan_eskalasi || 'Permintaan lanjutan memerlukan penanganan Admin Manusia Siree.')
      : null);

  let eskalasiObj = null;
  if (perluAdminManusia) {
    const ticketId = `TKT-ESC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
    const ringkasanKonteks = `[${role} · /${currentPage}] ${cleanMessage.slice(0, 180)}`;
    const whatsappUrl = buildWhatsAppEscalationUrl({
      ticketId,
      user,
      currentPage,
      question: cleanMessage,
      reason: alasanEskalasi
    });

    await repo.createEscalationTicket({
      id: ticketId,
      user_id: user?.id || null,
      user_name: user?.full_name || 'Pengguna Siree',
      user_role: role,
      mitra_id: user?.mitra_id || null,
      current_page: currentPage,
      question: cleanMessage,
      reason: alasanEskalasi,
      summary: ringkasanKonteks,
      whatsapp_url: whatsappUrl,
      status: 'OPEN',
      created_at: new Date().toISOString()
    });

    eskalasiObj = {
      ticket_id: ticketId,
      alasan: alasanEskalasi,
      ringkasan_konteks: ringkasanKonteks,
      whatsapp_url: whatsappUrl,
      aksi_tersedia: ['Hubungi Admin via WhatsApp', 'Tiket Eskalasi Tercatat di Dashboard Admin']
    };
  }

  let jawabanTeks = String(llmResult.data?.jawaban_teks || '').replace(/—/g, ',').trim();
  if (jawabanTeks.length < 10) {
    jawabanTeks = buildRuleBasedInfoAnswer(cleanMessage, catalogSummary);
  }

  const rawOutput = {
    agent: 'siree_ai_concierge',
    kategori_pertanyaan: perluAdminManusia ? 'ADVANCE_ESCALATION' : 'INFO_AND_GUIDE',
    jawaban_teks: jawabanTeks,
    tombol_navigasi: navButtons,
    perlu_admin_manusia: perluAdminManusia,
    eskalasi_admin: eskalasiObj
  };

  const validated = conciergeAgentOutputSchema.parse(rawOutput);

  return {
    output: validated,
    execution_mode: llmResult.mode,
    provider: llmResult.provider,
    warning: llmResult.warning,
    input_snapshot: {
      message: cleanMessage,
      current_page: currentPage,
      role,
      escalated: perluAdminManusia
    }
  };
}

module.exports = {
  runConciergeAgent,
  detectAdvanceEscalation,
  getNavigationRoutes
};
