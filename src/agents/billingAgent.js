const { calculateInvoiceDeterministic } = require('../lib/deterministic');
const { generateStructuredReasoning } = require('../lib/llmClient');
const { billingAgentOutputSchema } = require('../schemas/validators');

/**
 * ============================================================================
 * AGEN 2 — Billing, e-Faktur & Audit-Ready Agent (Divisi Keuangan & Audit)
 * ============================================================================
 * Tools:
 *  - read_order_detail(order_id)
 *  - calculate_invoice_deterministic(items, taxRegime)  <-- DETERMINISTIC ONLY
 *  - read_payment_status(invoice_id)
 *
 * Guardrails:
 *  - DILARANG menghitung harga/pajak lewat LLM.
 *  - DILARANG menerbitkan e-Faktur final tanpa verifikasi HITL CFO.
 *  - Selisih berat kirim vs terima (selisih_kg != 0) wajib menandai eskalasi_cfo: true.
 */

async function runBillingAgent({ repo, orderId, actualReceivedKg = null, taxRegime = 'PPH_FINAL_05' }) {
  const allOrders = await repo.listOrders();
  const order = orderId
    ? await repo.getOrderById(orderId)
    : allOrders.find((o) => o.status === 'DITERIMA_DAPUR') || allOrders[0];

  if (!order) {
    throw new Error('Tidak ada pesanan yang tersedia untuk disusun tagihannya');
  }

  const mitra = await repo.getMitraById(order.mitra_id);
  const existingInvoice = await repo.getInvoiceByOrderId(order.id);
  const coldChainLogs = await repo.listColdChainLogs();

  const orderItems = Array.isArray(order.items) && order.items.length > 0
    ? order.items
    : [
        {
          sku: 'SKU-TGL-IQF-01',
          product_name: 'Ikan Tongkol / Suree Fillet (IQF)',
          qty_kg: order.total_net_yield_kg,
          actual_received_kg: actualReceivedKg ?? order.actual_received_kg ?? order.total_net_yield_kg,
          unit_price_rp: Math.round(order.total_price_rp / Math.max(1, order.total_net_yield_kg))
        }
      ];

  // Terapkan actualReceivedKg jika diberikan dari input POD
  const calcItems = orderItems.map((item, idx) => {
    const received =
      idx === 0 && actualReceivedKg !== null && actualReceivedKg !== undefined
        ? Number(actualReceivedKg)
        : Number(item.actual_received_kg ?? item.qty_kg);

    return {
      sku: item.sku,
      nama_produk: item.product_name || item.nama_produk || item.sku,
      qty_ordered_kg: Number(item.qty_kg),
      berat_diterima_kg: received,
      harga_satuan_rp: Number(item.unit_price_rp)
    };
  });

  // 100% Deterministik (Anti-Halusinasi Aritmetika)
  const calc = calculateInvoiceDeterministic({
    items: calcItems,
    taxRegime
  });

  const invoiceId =
    existingInvoice?.invoice_code ||
    `INV-${String(order.order_code || order.id).replace(/^#?ORD-?/i, '')}`;

  const hasTempProof = coldChainLogs.some(
    (log) => (log.order_id === order.id || log.batch_code === order.batch_code) && !log.is_anomaly
  );

  const checklistAuditSppg = {
    surat_pesanan: true,
    berita_acara_terima_berat: calc.total_received_kg > 0,
    draf_efaktur: true,
    bukti_suhu_serah_terima: hasTempProof || order.fulfillment_type === 'DIRECT_PICKUP'
  };

  const paymentStatus = calc.eskalasi_cfo
    ? 'ESKALASI_CFO'
    : existingInvoice?.payment_status === 'LUNAS'
      ? 'LUNAS'
      : 'MENUNGGU_VERIFIKASI_CFO';

  const formattedTotal = `Rp${calc.total_tagihan_rp.toLocaleString('id-ID')}`;

  const llmResult = await generateStructuredReasoning({
    systemPrompt:
      'Anda adalah Agen 2 (Billing, e-Faktur & Audit-Ready) Siree Banda Aceh. Jawab HANYA JSON valid dengan satu field: pesan_pengingat_tempo (string). Bahasa Indonesia sopan, formal B2B/SPPG, dan wajib menggunakan nominal exact yang diberikan.',
    userPrompt: JSON.stringify({
      invoice_id: invoiceId,
      mitra: mitra?.name || order.mitra_name,
      total_tagihan_formatted: formattedTotal,
      eskalasi_cfo: calc.eskalasi_cfo,
      selisih_kg: calc.selisih_kg
    }),
    fallbackBuilder: () => ({
      pesan_pengingat_tempo: calc.eskalasi_cfo
        ? `Perhatian CFO: Draf tagihan ${invoiceId} (${formattedTotal}) memiliki selisih timbangan ${calc.selisih_kg} kg antara PO dan serah terima dapur. Menunggu verifikasi dan penyesuaian manual CFO sebelum diterbitkan.`
        : `Pengingat B2B Siree: Draf tagihan ${invoiceId} untuk ${mitra?.name || order.mitra_name} sebesar ${formattedTotal} telah disiapkan bersama Audit Pack SPPG dan siap diverifikasi CFO.`
    })
  });

  const rawOutput = {
    agent: 'billing_efaktur_audit',
    order_id: order.order_code || order.id,
    invoice_id: invoiceId,
    mitra_id: order.mitra_id,
    nama_mitra: mitra?.name || order.mitra_name || order.mitra_id,
    tax_regime: calc.tax_regime,
    rincian_tagihan: calc.rincian_tagihan,
    subtotal_rp: calc.subtotal_rp,
    pajak_rp: calc.pajak_rp,
    total_tagihan_rp: calc.total_tagihan_rp,
    checklist_audit_sppg: checklistAuditSppg,
    status_pembayaran: paymentStatus,
    eskalasi_cfo: calc.eskalasi_cfo,
    pesan_pengingat_tempo: String(llmResult.data?.pesan_pengingat_tempo || '').trim(),
    hitl_status: 'MENUNGGU_VERIFIKASI_CFO'
  };

  const validated = billingAgentOutputSchema.parse(rawOutput);

  return {
    output: validated,
    order,
    execution_mode: llmResult.mode,
    provider: llmResult.provider,
    warning: llmResult.warning,
    input_snapshot: {
      order_id: order.id,
      order_code: order.order_code,
      actual_received_kg: calc.total_received_kg,
      tax_regime: taxRegime,
      eskalasi_cfo: calc.eskalasi_cfo
    }
  };
}

module.exports = {
  runBillingAgent
};
