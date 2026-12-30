const assert = require('assert');
const {
  calculateNetYieldFromRaw,
  evaluateActualYield,
  calculateFilletHpp,
  calculatePriceLockLineItem,
  calculateInvoiceDeterministic,
  validateTempThreshold,
  validateSniOrganoleptic,
  calculateEsgImpact
} = require('../src/lib/deterministic');
const { initDB, resetMemoryStore } = require('../src/db/database');
const { runOrchestrator, processHitlDecision } = require('../src/agents/orchestrator');

async function runTests() {
  console.log('=== SIREE TAHAP 2 VERIFICATION SUITE ===\n');

  // 1. Deterministic Guardrails Unit Tests
  console.log('1) Menguji Deterministic Guardrails Engine...');
  const yield50 = calculateNetYieldFromRaw(100);
  assert.strictEqual(yield50.net_fillet_kg, 50);
  assert.strictEqual(yield50.organic_waste_kg, 50);
  assert.strictEqual(calculateFilletHpp(31000), 62000);

  const yieldWarn = evaluateActualYield(100, 42);
  assert.strictEqual(yieldWarn.is_anomalous, true);

  const plExact = calculatePriceLockLineItem({
    qtyKg: 30,
    spotPriceRp: 74000,
    contract: { status: 'ACTIVE', locked_price_rp: 62000, quota_kg: 1000, used_kg: 820 }
  });
  assert.strictEqual(plExact.subtotal_rp, 1860000);
  assert.strictEqual(plExact.pakai_price_lock, true);
  assert.strictEqual(plExact.perlu_topup_kontrak, true); // 850/1000 = 85% >= 80%

  const plOverflow = calculatePriceLockLineItem({
    qtyKg: 50,
    spotPriceRp: 74000,
    contract: { status: 'ACTIVE', locked_price_rp: 62000, quota_kg: 1000, used_kg: 980 }
  });
  assert.strictEqual(plOverflow.locked_qty_kg, 20);
  assert.strictEqual(plOverflow.spot_qty_kg, 30);
  assert.strictEqual(plOverflow.subtotal_rp, 20 * 62000 + 30 * 74000);

  const invOk = calculateInvoiceDeterministic({
    items: [{ sku: 'SKU-TGL-IQF-01', qty_ordered_kg: 30, berat_diterima_kg: 30, harga_satuan_rp: 90000 }],
    taxRegime: 'PPH_FINAL_05'
  });
  assert.strictEqual(invOk.subtotal_rp, 2700000);
  assert.strictEqual(invOk.pajak_rp, 13500);
  assert.strictEqual(invOk.total_tagihan_rp, 2713500);
  assert.strictEqual(invOk.eskalasi_cfo, false);

  const invDiff = calculateInvoiceDeterministic({
    items: [{ sku: 'SKU-TGL-IQF-01', qty_ordered_kg: 30, berat_diterima_kg: 28.5, harga_satuan_rp: 90000 }],
    taxRegime: 'PPH_FINAL_05'
  });
  assert.strictEqual(invDiff.eskalasi_cfo, true);
  assert.strictEqual(invDiff.selisih_kg, -1.5);

  assert.strictEqual(validateTempThreshold(-1.2, 'CHILLED').is_safe, true);
  assert.strictEqual(validateTempThreshold(2.4, 'CHILLED').is_anomaly, true);
  assert.strictEqual(validateTempThreshold(-18.8, 'FROZEN_IQF').is_safe, true);
  assert.strictEqual(validateTempThreshold(-15.0, 'FROZEN_IQF').is_anomaly, true);

  assert.strictEqual(validateSniOrganoleptic(8.4).passed, true);
  assert.strictEqual(validateSniOrganoleptic(6.5).passed, false);

  const esg = calculateEsgImpact(420);
  assert.strictEqual(esg.limbah_organik_dieliminasi_kg, 420);
  console.log('   [PASS] Semua kalkulasi deterministik (Price Lock, rendemen 50%, pajak, suhu, SNI, ESG) valid.\n');

  // 2. End-to-End Multi-Agent Orchestration: Agen 1 -> Agen 3 -> Agen 2 + HITL
  resetMemoryStore();
  await initDB();

  console.log('2) Menguji Agen 1 (Demand & Auto-Replenishment) + HITL Chef/SPPG...');
  const run1 = await runOrchestrator({ event_type: 'STOCK_CHECK', mitra_id: 'MITRA-BNA-001' });
  assert.strictEqual(run1.agent_name, 'demand_auto_replenishment');
  assert.strictEqual(run1.hitl_status, 'MENUNGGU_PERSETUJUAN_CHEF');
  assert.strictEqual(run1.guardrail_verified, true);
  assert.ok(run1.execution_steps_json.length >= 4);

  const hitl1 = await processHitlDecision(run1.id, {
    action: 'APPROVE',
    reviewer_name: 'Ibu Cut Rahmawati (SPPG Banda Aceh 01)',
    notes: 'Setujui 1-klik untuk menu besok pagi'
  });
  assert.strictEqual(hitl1.run.hitl_status, 'APPROVED');
  assert.ok(hitl1.resulting_record && hitl1.resulting_record.order_code.startsWith('SR-2026-'));
  console.log(`   [PASS] Agen 1 lulus & HITL Chef membuat pesanan baru: ${hitl1.resulting_record.order_code}\n`);

  console.log('3) Menguji Agen 3 (Cold-Chain & Morning-Route) + HITL Logistik...');
  const run3 = await runOrchestrator({ event_type: 'COLD_CHAIN_CHECK', date: '2026-12-27' });
  assert.strictEqual(run3.agent_name, 'cold_chain_morning_route');
  assert.strictEqual(run3.payload_json.status_rantai_dingin, 'PERINGATAN_ANOMALI');
  assert.ok(run3.payload_json.detail_anomali.length >= 1);
  assert.ok(run3.payload_json.urutan_rute_pagi.length >= 1);
  assert.strictEqual(run3.hitl_status, 'MENUNGGU_VERIFIKASI_LOGISTIK');

  // Guardrail test: menolak approve logistik jika ice gel belum dicentang
  let blockedWithoutIceGel = false;
  try {
    await processHitlDecision(run3.id, { action: 'APPROVE', ice_gel_checked: false, handover_temp_c: -1.0 });
  } catch (err) {
    blockedWithoutIceGel = err.statusCode === 400;
  }
  assert.strictEqual(blockedWithoutIceGel, true);

  const hitl3 = await processHitlDecision(run3.id, {
    action: 'APPROVE',
    reviewer_name: 'Muhammad Rizki (Staf Logistik)',
    ice_gel_checked: true,
    handover_temp_c: -1.1,
    handover_mode: 'CHILLED',
    notes: 'Sudah ditambah 2 pack ice gel, suhu cooler box kembali stabil -1.1°C.'
  });
  assert.strictEqual(hitl3.run.hitl_status, 'APPROVED');
  assert.strictEqual(hitl3.resulting_record.ice_gel_verified, true);
  console.log(`   [PASS] Agen 3 lulus, blokir tanpa cek ice gel bekerja, & HITL Logistik mencatat log suhu ${hitl3.resulting_record.id}\n`);

  console.log('4) Menguji Agen 2 (Billing, e-Faktur & Audit-Ready) + HITL CFO...');
  const run2 = await runOrchestrator({
    event_type: 'ORDER_DELIVERED',
    order_id: hitl1.resulting_record.id,
    tax_regime: 'PPH_FINAL_05'
  });
  assert.strictEqual(run2.agent_name, 'billing_efaktur_audit');
  assert.strictEqual(run2.hitl_status, 'MENUNGGU_VERIFIKASI_CFO');
  assert.strictEqual(run2.payload_json.eskalasi_cfo, false);

  const hitl2 = await processHitlDecision(run2.id, {
    action: 'APPROVE',
    reviewer_name: 'Hanif Maulana (CFO Siree)',
    notes: 'e-Faktur & SPPG Audit Pack terverifikasi lengkap.'
  });
  assert.strictEqual(hitl2.run.hitl_status, 'APPROVED');
  assert.strictEqual(hitl2.resulting_record.payment_status, 'MENUNGGU_PEMBAYARAN');
  console.log(`   [PASS] Agen 2 lulus & HITL CFO menerbitkan e-Faktur: ${hitl2.resulting_record.invoice_code}\n`);

  console.log('=== SEMUA PENGUJIAN TAHAP 2 LULUS 100% ===');
}

runTests().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
