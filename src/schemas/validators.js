const { z } = require('zod');

// ============================================================================
// 1. REQUEST VALIDATORS (API & ORCHESTRATOR)
// ============================================================================

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter')
});

const registerSchema = z.object({
  mitraName: z.string().trim().min(3, 'Nama mitra minimal 3 karakter'),
  mitraType: z.enum(['SPPG', 'HOTEL', 'RESTAURANT', 'CATERING']).default('RESTAURANT'),
  picName: z.string().trim().min(2, 'Nama PIC wajib diisi'),
  email: z.string().trim().email('Format email tidak valid'),
  whatsapp: z.string().trim().min(8, 'Nomor WhatsApp tidak valid'),
  npwp: z.string().trim().max(32, 'Format NPWP maksimal 32 karakter').optional().nullable(),
  address: z.string().trim().min(8, 'Alamat dapur/loading dock minimal 8 karakter'),
  district: z.string().trim().default('Banda Aceh'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter')
});

const createOrderSchema = z.object({
  mitra_id: z.string().trim().min(3).optional(),
  fulfillment_type: z.enum(['COLD_CHAIN_DELIVERY', 'DIRECT_PICKUP']).default('COLD_CHAIN_DELIVERY'),
  delivery_slot: z.string().trim().min(3).default('Besok Pagi (05:00 - 06:00 WIB)'),
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(2),
        qty_kg: z.number().positive('Kuantitas harus lebih dari 0 kg').max(5000)
      })
    )
    .min(1, 'Minimal 1 item produk untuk membuat pesanan')
});

const createContractSchema = z.object({
  mitra_id: z.string().trim().min(3).optional(),
  product_id: z.string().trim().min(2),
  duration_months: z.number().int().min(1).max(3),
  quota_kg: z.number().min(50, 'Minimal kuota kontrak B2B adalah 50 kg').max(50000)
});

const approveTopupSchema = z.object({
  topup_kg: z.number().min(50, 'Tambahan kuota minimal 50 kg').max(20000)
});

const updateOrderStatusSchema = z.object({
  status: z.enum([
    'CONFIRMED',
    'PROCESSING',
    'PACKED_QC',
    'IN_TRANSIT',
    'READY_FOR_PICKUP',
    'DITERIMA_DAPUR',
    'PAID_CLOSED',
    'DISPUTED',
    'CANCELLED'
  ]),
  actual_received_kg: z.number().positive('Berat terima aktual harus positif').max(10000).optional(),
  complaint_category: z.string().trim().max(64).optional(),
  complaint_notes: z.string().trim().max(500).optional()
});

const payInvoiceSchema = z.object({
  payment_method: z.string().trim().min(2).max(120)
});

const coldChainLogSchema = z.object({
  unit_name: z.string().trim().min(3),
  mode: z.enum(['CHILLED', 'FROZEN_IQF']),
  temperature_c: z.number().min(-40).max(40),
  ice_gel_verified: z.boolean().default(false),
  handover_verified: z.boolean().default(false),
  order_id: z.string().trim().optional().nullable(),
  batch_code: z.string().trim().optional().nullable(),
  notes: z.string().trim().max(500).optional().default('')
});

const inboundBatchSchema = z
  .object({
    source_tpi: z.string().trim().min(3).default('TPI PPS Kutaraja Lampulo, Banda Aceh'),
    fish_type: z.enum(['TONGKOL', 'KAKAP_MERAH', 'TENGGIRI', 'KERAPU']),
    raw_weight_kg: z.number().positive().max(10000),
    net_fillet_kg: z.number().positive().max(10000),
    sni_organoleptic_score: z.number().min(1).max(9),
    storage_mode: z.enum(['Chilled', 'IQF'])
  })
  .refine((d) => d.net_fillet_kg <= d.raw_weight_kg, {
    message: 'Berat fillet bersih tidak boleh melebihi berat ikan utuh',
    path: ['net_fillet_kg']
  });

const wasteLogSchema = z.object({
  batch_code: z.string().trim().min(3),
  waste_weight_kg: z.number().positive().max(10000),
  buyer_partner: z.string().trim().min(3),
  revenue_rp: z.number().nonnegative()
});

const orchestratorRunSchema = z.object({
  event_type: z.enum(['STOCK_CHECK', 'ORDER_DELIVERED', 'COLD_CHAIN_CHECK', 'USER_CHAT_QUERY']),
  mitra_id: z.string().trim().optional(),
  order_id: z.string().trim().optional(),
  actual_received_kg: z.number().positive().optional(),
  tax_regime: z.enum(['PPH_FINAL_05', 'PPH_BADAN_PKP']).optional(),
  date: z.string().trim().optional(),
  chat_message: z.string().trim().min(2).max(1000).optional(),
  current_page: z.string().trim().max(80).optional(),
  force_refresh: z.boolean().optional().default(false)
});

const conciergeChatSchema = z.object({
  message: z.string().trim().min(2, 'Pertanyaan minimal 2 karakter').max(1000, 'Pertanyaan maksimal 1000 karakter'),
  current_page: z.string().trim().max(80).optional().default('overview')
});

const hitlDecisionSchema = z.object({
  action: z.enum(['APPROVE', 'EDIT', 'REJECT', 'ESCALATE']),
  reviewer_name: z.string().trim().min(2).optional(),
  reviewer_role: z.enum(['chef_sppg', 'cfo', 'logistics', 'admin']).optional(),
  notes: z.string().trim().max(600).optional().default(''),
  // Payload opsional per agen:
  edited_items: z
    .array(
      z.object({
        sku: z.string().trim().min(2),
        qty_kg_net_yield: z.number().positive().max(5000)
      })
    )
    .optional(),
  fulfillment_type: z.enum(['COLD_CHAIN_DELIVERY', 'DIRECT_PICKUP']).optional(),
  ice_gel_checked: z.boolean().optional(),
  handover_temp_c: z.number().min(-40).max(40).optional(),
  handover_mode: z.enum(['CHILLED', 'FROZEN_IQF']).optional()
});

// ============================================================================
// 2. STRICT STRUCTURED JSON OUTPUT SCHEMAS FOR THE 3 AI AGENTS
// ============================================================================

const demandAgentOutputSchema = z.object({
  agent: z.literal('demand_auto_replenishment'),
  mitra_id: z.string().min(3),
  nama_mitra: z.string().min(2),
  status_stok: z.enum(['AMAN', 'MENIPIS', 'KRITIS']),
  alasan_prediksi: z.string().min(10),
  rekomendasi_item: z
    .array(
      z.object({
        product_id: z.string().min(2),
        sku: z.string().min(2),
        nama_produk: z.string().min(2),
        qty_kg_net_yield: z.number().positive(),
        pakai_price_lock: z.boolean(),
        harga_satuan_rp: z.number().positive(),
        estimasi_subtotal_rp: z.number().positive()
      })
    )
    .min(1),
  estimasi_total_rp: z.number().nonnegative(),
  perlu_topup_kontrak: z.boolean(),
  jadwal_kirim_saran: z.string().min(5),
  pesan_notifikasi_wa: z.string().min(10),
  hitl_status: z.literal('MENUNGGU_PERSETUJUAN_CHEF')
});

const billingAgentOutputSchema = z.object({
  agent: z.literal('billing_efaktur_audit'),
  order_id: z.string().min(3),
  invoice_id: z.string().min(3),
  mitra_id: z.string().min(3),
  nama_mitra: z.string().min(2),
  tax_regime: z.enum(['PPH_FINAL_05', 'PPH_BADAN_PKP']),
  rincian_tagihan: z
    .array(
      z.object({
        sku: z.string().min(2),
        nama_produk: z.string().min(2),
        berat_dipesan_kg: z.number().nonnegative(),
        berat_diterima_kg: z.number().nonnegative(),
        selisih_kg: z.number(),
        harga_satuan_rp: z.number().positive(),
        subtotal_rp: z.number().nonnegative()
      })
    )
    .min(1),
  subtotal_rp: z.number().nonnegative(),
  pajak_rp: z.number().nonnegative(),
  total_tagihan_rp: z.number().nonnegative(),
  checklist_audit_sppg: z.object({
    surat_pesanan: z.boolean(),
    berita_acara_terima_berat: z.boolean(),
    draf_efaktur: z.boolean(),
    bukti_suhu_serah_terima: z.boolean()
  }),
  status_pembayaran: z.enum(['MENUNGGU_VERIFIKASI_CFO', 'MENUNGGU_PEMBAYARAN', 'LUNAS', 'ESKALASI_CFO']),
  eskalasi_cfo: z.boolean(),
  pesan_pengingat_tempo: z.string().min(10),
  hitl_status: z.literal('MENUNGGU_VERIFIKASI_CFO')
});

const coldChainAgentOutputSchema = z.object({
  agent: z.literal('cold_chain_morning_route'),
  tanggal: z.string().min(8),
  status_rantai_dingin: z.enum(['AMAN', 'PERINGATAN_ANOMALI']),
  detail_anomali: z.array(
    z.object({
      unit: z.string().min(2),
      mode: z.enum(['CHILLED', 'FROZEN_IQF']),
      suhu_tercatat_c: z.number(),
      batas_min_c: z.number(),
      batas_maks_c: z.number(),
      rekomendasi: z.string().min(8)
    })
  ),
  urutan_rute_pagi: z.array(
    z.object({
      urutan: z.number().int().positive(),
      order_id: z.string().optional(),
      mitra: z.string().min(2),
      estimasi_tiba: z.string().min(4),
      metode: z.enum(['Cold-Chain Delivery', 'Direct On-Site Pickup'])
    })
  ),
  checklist_serah_terima: z.array(z.string().min(5)).min(1),
  hitl_status: z.literal('MENUNGGU_VERIFIKASI_LOGISTIK')
});

const conciergeAgentOutputSchema = z.object({
  agent: z.literal('siree_ai_concierge'),
  kategori_pertanyaan: z.enum(['INFO_AND_GUIDE', 'ADVANCE_ESCALATION']),
  jawaban_teks: z.string().min(10),
  tombol_navigasi: z.array(
    z.object({
      label: z.string().min(2),
      route: z.string().min(2),
      view: z.string().min(2),
      filter: z.string().optional()
    })
  ),
  perlu_admin_manusia: z.boolean(),
  eskalasi_admin: z
    .object({
      ticket_id: z.string().min(3),
      alasan: z.string().min(5),
      ringkasan_konteks: z.string().min(5),
      whatsapp_url: z.string().url(),
      aksi_tersedia: z.array(z.string().min(2)).min(1)
    })
    .nullable()
});

module.exports = {
  loginSchema,
  registerSchema,
  createOrderSchema,
  createContractSchema,
  approveTopupSchema,
  updateOrderStatusSchema,
  payInvoiceSchema,
  coldChainLogSchema,
  inboundBatchSchema,
  wasteLogSchema,
  orchestratorRunSchema,
  conciergeChatSchema,
  hitlDecisionSchema,
  demandAgentOutputSchema,
  billingAgentOutputSchema,
  coldChainAgentOutputSchema,
  conciergeAgentOutputSchema
};
