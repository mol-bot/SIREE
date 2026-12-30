const crypto = require('crypto');
const env = require('../config/env');
const { repo } = require('../db/database');
const { calculatePriceLockLineItem, validateTempThreshold } = require('../lib/deterministic');
const { runDemandAgent } = require('./demandAgent');
const { runBillingAgent } = require('./billingAgent');
const { runColdChainAgent } = require('./coldChainAgent');
const { runConciergeAgent } = require('./conciergeAgent');

/**
 * ============================================================================
 * SIREE — Central Multi-Agent Orchestrator & Human-in-the-Loop (HITL) Gate
 * ============================================================================
 * Mengendalikan 3 agen spesialis secara terpusat di atas shared database.
 * - Agen tidak pernah mengeksekusi transaksi final secara otonom.
 * - Setiap eksekusi mencatat step trace (untuk stepper progres di UI) dan
 *   berhenti pada status MENUNGGU_PERSETUJUAN_* hingga manusia menekan aksi HITL.
 */

const EVENT_TO_AGENT = {
  STOCK_CHECK: {
    agentName: 'demand_auto_replenishment',
    label: 'Agen 1 · Demand & Auto-Replenishment',
    hitlOwner: 'Executive Chef / Pengelola SPPG'
  },
  ORDER_DELIVERED: {
    agentName: 'billing_efaktur_audit',
    label: 'Agen 2 · Billing, e-Faktur & Audit-Ready',
    hitlOwner: 'CFO / Keuangan Siree'
  },
  COLD_CHAIN_CHECK: {
    agentName: 'cold_chain_morning_route',
    label: 'Agen 3 · Cold-Chain & Morning-Route',
    hitlOwner: 'Staf Logistik & Cold-Chain'
  },
  USER_CHAT_QUERY: {
    agentName: 'siree_ai_concierge',
    label: 'Agen 4 · Siree AI Concierge',
    hitlOwner: 'Admin Manusia Siree (Eskalasi WA)'
  }
};

function makeStep(stepKey, title, status, detail) {
  return {
    step: stepKey,
    title,
    status,
    detail,
    timestamp: new Date().toISOString()
  };
}

async function runOrchestrator({
  event_type,
  mitra_id,
  order_id,
  actual_received_kg,
  tax_regime,
  date,
  chat_message,
  current_page,
  user = null,
  force_refresh = false
}) {
  const routeMeta = EVENT_TO_AGENT[event_type];
  if (!routeMeta) {
    throw new Error(`Event type tidak dikenali oleh Central Orchestrator: ${event_type}`);
  }

  // Caching hasil agen 1-3 agar reload / panggilan berulang tidak memboroskan kuota Gemini API
  if (
    !force_refresh &&
    event_type !== 'USER_CHAT_QUERY' &&
    (actual_received_kg === undefined || actual_received_kg === null)
  ) {
    const cached = await repo.findRecentPendingAgentRun({
      agentName: routeMeta.agentName,
      mitraId: event_type === 'STOCK_CHECK' ? mitra_id || 'MITRA-BNA-001' : null,
      orderId: event_type === 'ORDER_DELIVERED' ? order_id || null : null,
      maxAgeMs: env.AGENT_CACHE_TTL_MS
    });
    if (cached) {
      return { ...cached, from_cache: true };
    }
  }

  const runId = `RUN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const correlationId = `CORR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const steps = [];

  steps.push(
    makeStep(
      'orchestrator_routing',
      'Central Orchestrator Routing',
      'completed',
      `Event ${event_type} diarahkan ke ${routeMeta.label}.`
    )
  );

  let agentResult;
  if (event_type === 'STOCK_CHECK') {
    steps.push(makeStep('context_fetch', 'Pengambilan Data Dapur & Kontrak', 'completed', 'Membaca histori order, kuota Price Lock, dan stok Cold Storage Lampulo.'));
    agentResult = await runDemandAgent({ repo, mitraId: mitra_id || 'MITRA-BNA-001' });
  } else if (event_type === 'ORDER_DELIVERED') {
    steps.push(makeStep('context_fetch', 'Pengambilan Data POD & Log Suhu', 'completed', 'Membaca berat bersih aktual diterima dapur dan kelengkapan dokumen audit SPPG.'));
    agentResult = await runBillingAgent({
      repo,
      orderId: order_id,
      actualReceivedKg: actual_received_kg ?? null,
      taxRegime: tax_regime || 'PPH_FINAL_05'
    });
  } else if (event_type === 'COLD_CHAIN_CHECK') {
    steps.push(makeStep('context_fetch', 'Pengambilan Log Suhu & Antrean Rute', 'completed', 'Membaca log sensor freezer/cooler box dan antrean pengiriman pagi 05:00-06:00 WIB.'));
    agentResult = await runColdChainAgent({ repo, date: date || null });
  } else if (event_type === 'USER_CHAT_QUERY') {
    steps.push(makeStep('context_fetch', 'Konteks Katalog & Knowledge Base', 'completed', 'Membaca katalog SNI, SOP cold-chain, dan rute navigasi sesuai peran pengguna.'));
    agentResult = await runConciergeAgent({
      repo,
      message: chat_message,
      user,
      currentPage: current_page || 'overview'
    });
  }

  const finalHitlStatus =
    event_type === 'USER_CHAT_QUERY'
      ? agentResult.output.perlu_admin_manusia
        ? 'ESKALASI_ADMIN'
        : 'INFO_TERJAWAB'
      : agentResult.output.hitl_status;

  steps.push(
    makeStep(
      'deterministic_guardrails',
      'Validasi Guardrail Deterministik',
      'completed',
      event_type === 'USER_CHAT_QUERY'
        ? 'Aturan batasan AI & deteksi eskalasi pertanyaan advance terverifikasi.'
        : 'Seluruh perhitungan harga, rendemen 50%, pajak, dan ambang suhu diverifikasi oleh deterministic.js.'
    )
  );
  steps.push(
    makeStep(
      'zod_schema_check',
      'Validasi Skema JSON Ketat (Zod)',
      'completed',
      `Output JSON ${routeMeta.agentName} lulus validasi skema ketat.`
    )
  );
  steps.push(
    makeStep(
      'hitl_gate',
      `Gerbang HITL (${routeMeta.hitlOwner})`,
      finalHitlStatus === 'INFO_TERJAWAB' ? 'completed' : 'waiting_hitl',
      `Status tercatat pada ${finalHitlStatus}.`
    )
  );

  const savedRun = await repo.createAgentRun({
    id: runId,
    correlation_id: correlationId,
    agent_name: routeMeta.agentName,
    agent_label: routeMeta.label,
    trigger_event: event_type,
    mitra_id: agentResult.output.mitra_id || user?.mitra_id || mitra_id || null,
    order_id: agentResult.order?.id || order_id || null,
    execution_mode: agentResult.execution_mode,
    provider: agentResult.provider,
    warning: agentResult.warning || null,
    input_snapshot_json: agentResult.input_snapshot,
    payload_json: agentResult.output,
    execution_steps_json: steps,
    guardrail_verified: true,
    hitl_status: finalHitlStatus,
    reviewed_by_name: null,
    reviewed_at: null,
    review_notes: null,
    created_at: new Date().toISOString()
  });

  return { ...savedRun, from_cache: false };
}

/**
 * Eksekusi keputusan nyata Human-in-the-Loop (Approve / Edit / Reject / Escalate)
 */
async function processHitlDecision(runId, decision) {
  const run = await repo.getAgentRunById(runId);
  if (!run) {
    const err = new Error(`Agent run ${runId} tidak ditemukan`);
    err.statusCode = 404;
    throw err;
  }

  if (['APPROVED', 'EDITED_APPROVED', 'REJECTED'].includes(run.hitl_status)) {
    const err = new Error(`Agent run ${runId} sudah diproses sebelumnya (${run.hitl_status})`);
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const reviewerName = decision.reviewer_name || 'Operator Terverifikasi Siree';
  const payload = JSON.parse(JSON.stringify(run.payload_json));
  let resultingRecord = null;
  let nextHitlStatus = decision.action === 'REJECT' ? 'REJECTED' : decision.action === 'ESCALATE' ? 'ESCALATED' : 'APPROVED';

  // --- AGEN 1: CHEF / SPPG APPROVE / EDIT / REJECT ---
  if (run.agent_name === 'demand_auto_replenishment') {
    if (decision.action === 'APPROVE' || decision.action === 'EDIT') {
      const mitra = await repo.getMitraById(payload.mitra_id);
      const products = await repo.listProducts();
      const contracts = await repo.listContracts({ mitraId: payload.mitra_id });

      let sourceItems = payload.rekomendasi_item;
      if (decision.action === 'EDIT' && Array.isArray(decision.edited_items) && decision.edited_items.length > 0) {
        nextHitlStatus = 'EDITED_APPROVED';
        sourceItems = sourceItems.map((item) => {
          const edited = decision.edited_items.find((e) => e.sku === item.sku);
          return edited ? { ...item, qty_kg_net_yield: edited.qty_kg_net_yield } : item;
        });
      }

      // Recalculate 100% deterministically at server upon HITL confirmation
      const finalOrderItems = [];
      let totalWeight = 0;
      let totalPrice = 0;

      for (const item of sourceItems) {
        const product = products.find((p) => p.id === item.product_id || p.sku === item.sku);
        if (!product) continue;

        const contract = contracts.find(
          (c) => c.product_id === product.id && (c.status === 'ACTIVE' || c.status === 'TOPUP_REQUESTED')
        );
        const calc = calculatePriceLockLineItem({
          qtyKg: item.qty_kg_net_yield,
          spotPriceRp: product.catalog_price_rp,
          contract
        });

        await repo.adjustProductStock(product.id, -calc.qty_kg);
        if (contract && calc.locked_qty_kg > 0) {
          await repo.updateContractUsage(contract.id, calc.locked_qty_kg);
        }

        totalWeight += calc.qty_kg;
        totalPrice += calc.subtotal_rp;

        finalOrderItems.push({
          product_id: product.id,
          sku: product.sku,
          product_name: product.name,
          qty_kg: calc.qty_kg,
          actual_received_kg: null,
          unit_price_rp: calc.unit_price_rp,
          spot_price_rp: product.catalog_price_rp,
          used_price_lock: calc.pakai_price_lock,
          subtotal_rp: calc.subtotal_rp
        });
      }

      const numSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderCode = `SR-2026-${numSuffix}`;
      const fulfillmentType = decision.fulfillment_type || 'COLD_CHAIN_DELIVERY';

      resultingRecord = await repo.createOrder({
        id: `ORD-${orderCode}`,
        order_code: orderCode,
        mitra_id: payload.mitra_id,
        mitra_name: mitra?.name || payload.nama_mitra,
        source: 'AI_DRAFT',
        fulfillment_type: fulfillmentType,
        status: fulfillmentType === 'DIRECT_PICKUP' ? 'READY_FOR_PICKUP' : 'CONFIRMED',
        delivery_slot:
          fulfillmentType === 'DIRECT_PICKUP'
            ? `${payload.jadwal_kirim_saran} (Direct On-Site Pickup PPS Lampulo)`
            : payload.jadwal_kirim_saran,
        total_net_yield_kg: totalWeight,
        actual_received_kg: null,
        total_price_rp: totalPrice,
        batch_code: `BATCH-LMP-${numSuffix}`,
        items: finalOrderItems,
        approved_by: reviewerName,
        approved_at: now,
        created_at: now
      });

      payload.rekomendasi_item = finalOrderItems.map((i) => ({
        product_id: i.product_id,
        sku: i.sku,
        nama_produk: i.product_name,
        qty_kg_net_yield: i.qty_kg,
        pakai_price_lock: i.used_price_lock,
        harga_satuan_rp: i.unit_price_rp,
        estimasi_subtotal_rp: i.subtotal_rp
      }));
      payload.estimasi_total_rp = totalPrice;
      payload.created_order_code = orderCode;
    }
  }

  // --- AGEN 2: CFO VERIFY & ISSUE E-FAKTUR / ESCALATE ---
  if (run.agent_name === 'billing_efaktur_audit') {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);
    const dueStr = dueDate.toISOString().slice(0, 10);

    if (decision.action === 'APPROVE') {
      resultingRecord = await repo.upsertInvoice({
        id: payload.invoice_id,
        invoice_code: payload.invoice_id,
        order_id: run.order_id || payload.order_id,
        order_code: payload.order_id,
        mitra_id: payload.mitra_id,
        mitra_name: payload.nama_mitra,
        tax_regime: payload.tax_regime,
        subtotal_rp: payload.subtotal_rp,
        tax_rp: payload.pajak_rp,
        total_rp: payload.total_tagihan_rp,
        payment_status: 'MENUNGGU_PEMBAYARAN',
        payment_method: 'QRIS / VA Bank Syariah Indonesia (BSI)',
        due_date: dueStr,
        audit_checklist_json: payload.checklist_audit_sppg,
        eskalasi_cfo: false,
        verified_by_cfo: reviewerName,
        verified_at: now,
        paid_at: null,
        created_at: now
      });
      payload.status_pembayaran = 'MENUNGGU_PEMBAYARAN';
    } else if (decision.action === 'ESCALATE' || decision.action === 'REJECT') {
      resultingRecord = await repo.upsertInvoice({
        id: payload.invoice_id,
        invoice_code: payload.invoice_id,
        order_id: run.order_id || payload.order_id,
        order_code: payload.order_id,
        mitra_id: payload.mitra_id,
        mitra_name: payload.nama_mitra,
        tax_regime: payload.tax_regime,
        subtotal_rp: payload.subtotal_rp,
        tax_rp: payload.pajak_rp,
        total_rp: payload.total_tagihan_rp,
        payment_status: 'ESKALASI_CFO',
        payment_method: 'Ditahan untuk Verifikasi CFO',
        due_date: dueStr,
        audit_checklist_json: payload.checklist_audit_sppg,
        eskalasi_cfo: true,
        verified_by_cfo: reviewerName,
        verified_at: now,
        paid_at: null,
        created_at: now
      });
      payload.status_pembayaran = 'ESKALASI_CFO';
      payload.eskalasi_cfo = true;
    }
  }

  // --- AGEN 3: LOGISTIK VERIFIKASI FISIK ICE GEL & SUHU SERAH TERIMA ---
  if (run.agent_name === 'cold_chain_morning_route') {
    if (decision.action === 'APPROVE') {
      const handoverTemp = decision.handover_temp_c ?? -1.0;
      const handoverMode = decision.handover_mode || 'CHILLED';
      const check = validateTempThreshold(handoverTemp, handoverMode);

      if (!decision.ice_gel_checked) {
        const err = new Error('Verifikasi fisik reusable ice gel wajib dicentang oleh Staf Logistik sebelum menyetujui keberangkatan.');
        err.statusCode = 400;
        throw err;
      }

      resultingRecord = await repo.createColdChainLog({
        id: `CCL-${Date.now().toString(36).toUpperCase()}`,
        unit_name: 'Verifikasi Serah Terima Armada 01 (HITL Logistik)',
        mode: check.mode,
        temperature_c: check.suhu_tercatat_c,
        threshold_min_c: check.batas_min_c,
        threshold_max_c: check.batas_maks_c,
        is_anomaly: check.is_anomaly,
        ice_gel_verified: Boolean(decision.ice_gel_checked),
        handover_verified: !check.is_anomaly,
        order_id: payload.urutan_rute_pagi?.[0]?.order_id || null,
        batch_code: 'BATCH-LMP-VERIFIED',
        commodity_label: 'Manifest Kirim Pagi Banda Aceh & Aceh Besar',
        net_yield_kg: 30,
        total_rp: 0,
        status_label: check.is_anomaly ? 'Temperature Breach' : 'QC Passed',
        notes: decision.notes || 'Verifikasi fisik ice gel & suhu serah terima selesai.',
        verified_by: reviewerName,
        logged_at: now
      });

      if (check.is_anomaly) {
        nextHitlStatus = 'ESCALATED';
      }
    }
  }

  const updatedRun = await repo.updateAgentRunHitl(runId, {
    hitl_status: nextHitlStatus,
    reviewed_by_name: reviewerName,
    reviewed_at: now,
    review_notes: decision.notes || '',
    payload_json: payload
  });

  return {
    run: updatedRun,
    resulting_record: resultingRecord
  };
}

module.exports = {
  runOrchestrator,
  processHitlDecision,
  EVENT_TO_AGENT
};
