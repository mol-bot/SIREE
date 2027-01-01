const { calculatePriceLockLineItem } = require('../lib/deterministic');
const { generateStructuredReasoning } = require('../lib/llmClient');
const { demandAgentOutputSchema } = require('../schemas/validators');

/**
 * ============================================================================
 * AGEN 1 — Demand & Auto-Replenishment Agent (Divisi Hilir: Horeka & SPPG)
 * ============================================================================
 * Tools (Read-Only):
 *  - read_order_history(mitra_id)
 *  - read_active_contract(mitra_id)
 *  - read_hub_stock()
 *
 * Guardrails:
 *  - DILARANG langsung mengonfirmasi order tanpa persetujuan Chef/SPPG.
 *  - DILARANG mengubah harga/kuota kontrak secara sepihak.
 *  - Seluruh harga & kuota dihitung ulang oleh deterministic.js lalu divalidasi Zod.
 */

async function runDemandAgent({ repo, mitraId = 'MITRA-BNA-001' }) {
  const mitra = (await repo.getMitraById(mitraId)) || (await repo.listMitra())[0];
  if (!mitra) {
    throw new Error(`Mitra ${mitraId} tidak ditemukan`);
  }

  // Read-only tools
  const orderHistory = await repo.listOrders({ mitraId: mitra.id });
  const activeContracts = await repo.listContracts({ mitraId: mitra.id });
  const hubProducts = await repo.listProducts();

  const dailyUsage = mitra.daily_usage_kg || { 'tongkol-iqf': 15 };
  const kitchenStock = mitra.estimated_kitchen_stock_kg || { 'tongkol-iqf': 12 };

  let overallStatus = 'AMAN';
  let perluTopupKontrak = false;
  const recommendations = [];

  for (const [productId, dailyKg] of Object.entries(dailyUsage)) {
    const product = hubProducts.find((p) => p.id === productId);
    if (!product) continue;

    const currentKitchenKg = Number(kitchenStock[productId] ?? dailyKg);
    const daysLeft = dailyKg > 0 ? currentKitchenKg / dailyKg : 99;

    if (daysLeft <= 1.2) {
      overallStatus = 'KRITIS';
    } else if (daysLeft <= 2.2 && overallStatus !== 'KRITIS') {
      overallStatus = 'MENIPIS';
    }

    // Rekomendasi pasokan untuk siklus 2 hari (dibulatkan ke kelipatan 5 kg, min 10 kg)
    const suggestedQty = Math.max(10, Math.ceil((dailyKg * 2) / 5) * 5);
    const boundedQty = Math.min(suggestedQty, Math.max(5, Math.floor(product.cold_storage_stock_kg)));

    const contract = activeContracts.find(
      (c) => c.product_id === product.id && (c.status === 'ACTIVE' || c.status === 'TOPUP_REQUESTED')
    );

    const calc = calculatePriceLockLineItem({
      qtyKg: boundedQty,
      spotPriceRp: product.catalog_price_rp,
      contract
    });

    if (calc.perlu_topup_kontrak) {
      perluTopupKontrak = true;
    }

    // Prioritaskan item dengan sisa hari paling tipis
    if (daysLeft <= 2.5 || recommendations.length === 0) {
      recommendations.push({
        product_id: product.id,
        sku: product.sku,
        nama_produk: product.name,
        qty_kg_net_yield: calc.qty_kg,
        pakai_price_lock: calc.pakai_price_lock,
        harga_satuan_rp: calc.unit_price_rp,
        estimasi_subtotal_rp: calc.subtotal_rp,
        _meta: { dailyKg, currentKitchenKg, daysLeft: Math.round(daysLeft * 10) / 10 }
      });
    }
  }

  // Fallback jika tidak ada mapping daily usage
  if (recommendations.length === 0 && hubProducts.length > 0) {
    const p = hubProducts[0];
    const calc = calculatePriceLockLineItem({ qtyKg: 25, spotPriceRp: p.catalog_price_rp, contract: null });
    recommendations.push({
      product_id: p.id,
      sku: p.sku,
      nama_produk: p.name,
      qty_kg_net_yield: calc.qty_kg,
      pakai_price_lock: calc.pakai_price_lock,
      harga_satuan_rp: calc.unit_price_rp,
      estimasi_subtotal_rp: calc.subtotal_rp,
      _meta: { dailyKg: 12, currentKitchenKg: 10, daysLeft: 0.8 }
    });
    overallStatus = 'KRITIS';
  }

  const estimasiTotalRp = recommendations.reduce((sum, item) => sum + item.estimasi_subtotal_rp, 0);
  const topItem = recommendations[0];

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().slice(0, 10);
  const jadwalKirimSaran = `${dateStr} 05.30 WIB`;

  const llmResult = await generateStructuredReasoning({
    systemPrompt:
      'Anda adalah Agen 1 (Demand & Auto-Replenishment) Siree di PPS Kutaraja Lampulo, Banda Aceh. Jawab HANYA JSON valid dengan field: alasan_prediksi (string) dan pesan_notifikasi_wa (string). Bahasa Indonesia profesional, ringkas, tanpa mengubah angka kuantitas/harga yang diberikan.',
    userPrompt: JSON.stringify({
      mitra: mitra.name,
      tipe: mitra.type,
      status_stok: overallStatus,
      riwayat_order_terakhir: orderHistory.slice(0, 3).map((o) => ({ code: o.order_code, kg: o.total_net_yield_kg })),
      item_utama: {
        nama: topItem.nama_produk,
        pemakaian_harian_kg: topItem._meta.dailyKg,
        estimasi_stok_dapur_kg: topItem._meta.currentKitchenKg,
        rekomendasi_kg: topItem.qty_kg_net_yield
      },
      jadwal_kirim_saran: jadwalKirimSaran,
      perlu_topup_kontrak: perluTopupKontrak
    }),
    fallbackBuilder: () => ({
      alasan_prediksi: `Rata-rata pemakaian ${topItem.nama_produk} di ${mitra.name} mencapai ${topItem._meta.dailyKg} kg/hari dengan sisa stok dapur sekitar ${topItem._meta.currentKitchenKg} kg (${topItem._meta.daysLeft} hari). Draf ${topItem.qty_kg_net_yield} kg disiapkan untuk menjaga kelancaran siklus menu pagi tanpa risiko kehabisan stok.`,
      pesan_notifikasi_wa: `Halo Tim Dapur ${mitra.name}, stok ${topItem.nama_produk} diprediksi menipis besok. Draf pesanan ${topItem.qty_kg_net_yield} kg (jadwal tiba ${jadwalKirimSaran}) sudah tersedia di Dashboard Siree untuk Anda tinjau dan setujui.`
    })
  });

  // Strip internal _meta before strict Zod validation
  const cleanItems = recommendations.map(({ _meta, ...rest }) => rest);

  const rawOutput = {
    agent: 'demand_auto_replenishment',
    mitra_id: mitra.id,
    nama_mitra: mitra.name,
    status_stok: overallStatus,
    alasan_prediksi: String(llmResult.data?.alasan_prediksi || '').trim(),
    rekomendasi_item: cleanItems,
    estimasi_total_rp: estimasiTotalRp,
    perlu_topup_kontrak: perluTopupKontrak,
    jadwal_kirim_saran: jadwalKirimSaran,
    pesan_notifikasi_wa: String(llmResult.data?.pesan_notifikasi_wa || '').trim(),
    hitl_status: 'MENUNGGU_PERSETUJUAN_CHEF'
  };

  const validated = demandAgentOutputSchema.parse(rawOutput);

  return {
    output: validated,
    execution_mode: llmResult.mode,
    provider: llmResult.provider,
    warning: llmResult.warning,
    input_snapshot: {
      mitra_id: mitra.id,
      order_history_count: orderHistory.length,
      active_contracts_count: activeContracts.length,
      hub_skus_checked: hubProducts.length
    }
  };
}

module.exports = {
  runDemandAgent
};
