const { validateTempThreshold } = require('../lib/deterministic');
const { generateStructuredReasoning } = require('../lib/llmClient');
const { coldChainAgentOutputSchema } = require('../schemas/validators');

/**
 * ============================================================================
 * AGEN 3 — Cold-Chain & Morning-Route Agent (Divisi Logistik & Rantai Dingin)
 * ============================================================================
 * Tools:
 *  - read_temperature_logs()
 *  - validate_temp_threshold(temp_c, mode)  <-- DETERMINISTIC ONLY
 *  - read_morning_delivery_queue(date)
 *
 * Guardrails:
 *  - DILARANG menandai pengiriman SELESAI_AMAN tanpa verifikasi fisik petugas.
 *  - DILARANG membatalkan pengiriman secara sepihak; hanya terbitkan PERINGATAN_ANOMALI.
 */

function distanceApproxFromLampulo(lat, lng) {
  const hubLat = 5.5742;
  const hubLng = 95.3204;
  const dLat = (Number(lat || hubLat) - hubLat) * 111;
  const dLng = (Number(lng || hubLng) - hubLng) * 111;
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

async function runColdChainAgent({ repo, date = null }) {
  const targetDate = date || new Date().toISOString().slice(0, 10);
  const logs = await repo.listColdChainLogs();
  const orders = await repo.listOrders();
  const mitraList = await repo.listMitra();

  // 1. Validasi deterministik seluruh log suhu terhadap ambang baku
  const anomalies = [];
  for (const log of logs) {
    const check = validateTempThreshold(log.temperature_c, log.mode);
    if (check.is_anomaly) {
      anomalies.push({
        unit: log.unit_name,
        mode: check.mode,
        suhu_tercatat_c: check.suhu_tercatat_c,
        batas_min_c: check.batas_min_c,
        batas_maks_c: check.batas_maks_c,
        rekomendasi:
          check.mode === 'CHILLED'
            ? `Tambahkan 2 pack reusable ice gel pada ${log.unit_name} dan periksa segel tutup cooler box sebelum keberangkatan pukul 04.45 WIB.`
            : `Periksa kompresor & pasokan listrik/genset pada ${log.unit_name}; pindahkan sementara stok IQF ke Blast Freezer cadangan bila suhu bertahan di atas ${check.batas_maks_c}°C.`
      });
    }
  }

  const statusRantaiDingin = anomalies.length > 0 ? 'PERINGATAN_ANOMALI' : 'AMAN';

  // 2. Susun antrean rute pagi 05.00-06.00 WIB dari PPS Kutaraja Lampulo
  //    Prioritaskan SPPG/MBG terlebih dahulu, urutkan jarak dari Lampulo, dan pisahkan Direct On-Site Pickup.
  const activeOrders = orders.filter((o) =>
    ['CONFIRMED', 'PROCESSING', 'PACKED_QC', 'IN_TRANSIT', 'READY_FOR_PICKUP', 'DITERIMA_DAPUR'].includes(o.status)
  );

  const enrichedQueue = activeOrders.map((order) => {
    const mitra = mitraList.find((m) => m.id === order.mitra_id);
    const isPickup = order.fulfillment_type === 'DIRECT_PICKUP';
    const priorityScore = isPickup ? 99 : mitra?.type === 'SPPG' ? 1 : 2;
    const dist = mitra ? distanceApproxFromLampulo(mitra.lat, mitra.lng) : 5;
    return {
      order_id: order.order_code || order.id,
      mitra: mitra?.name || order.mitra_name,
      metode: isPickup ? 'Direct On-Site Pickup' : 'Cold-Chain Delivery',
      priorityScore,
      dist
    };
  });

  enrichedQueue.sort((a, b) => a.priorityScore - b.priorityScore || a.dist - b.dist);

  let deliveryMinuteOffset = 15; // Mulai tiba 05.15 WIB
  const urutanRutePagi = enrichedQueue.map((item, idx) => {
    const eta =
      item.metode === 'Direct On-Site Pickup'
        ? '05.30 WIB (Direct Pickup Hub Lampulo)'
        : `05.${String(Math.min(58, deliveryMinuteOffset)).padStart(2, '0')} WIB`;
    if (item.metode !== 'Direct On-Site Pickup') {
      deliveryMinuteOffset += 18;
    }
    return {
      urutan: idx + 1,
      order_id: item.order_id,
      mitra: item.mitra,
      estimasi_tiba: eta,
      metode: item.metode
    };
  });

  const checklistSerahTerima = [
    'Periksa kondisi fisik reusable ice gel (beku padat) pada seluruh cooler box sebelum muat pukul 04.45 WIB.',
    'Catat suhu keberangkatan: Chilled (-2°C s.d. 0°C) dan Frozen / IQF (-18°C s.d. -20°C).',
    'Verifikasi suhu aktual saat serah terima bersama Chef / Pengelola SPPG dan unggah bukti serah terima.'
  ];

  // 3. Perkaya rekomendasi anomali dengan LLM jika tersedia (tanpa mengubah angka suhu/ambang)
  const llmResult = await generateStructuredReasoning({
    systemPrompt:
      'Anda adalah Agen 3 (Cold-Chain & Morning-Route) Siree di PPS Kutaraja Lampulo, Banda Aceh. Jawab HANYA JSON valid dengan field: rekomendasi_per_unit (array of string sesuai urutan anomali yang diberikan). Jangan mengubah nilai suhu atau membatalkan pengiriman.',
    userPrompt: JSON.stringify({
      tanggal: targetDate,
      status_rantai_dingin: statusRantaiDingin,
      anomali: anomalies.map((a) => ({
        unit: a.unit,
        mode: a.mode,
        suhu: a.suhu_tercatat_c,
        batas: `${a.batas_min_c} s.d. ${a.batas_maks_c}`
      }))
    }),
    fallbackBuilder: () => ({
      rekomendasi_per_unit: anomalies.map((a) => a.rekomendasi)
    })
  });

  const refinedAnomalies = anomalies.map((item, index) => {
    const llmRec = llmResult.data?.rekomendasi_per_unit?.[index];
    return {
      ...item,
      rekomendasi: typeof llmRec === 'string' && llmRec.trim().length >= 8 ? llmRec.trim() : item.rekomendasi
    };
  });

  const rawOutput = {
    agent: 'cold_chain_morning_route',
    tanggal: targetDate,
    status_rantai_dingin: statusRantaiDingin,
    detail_anomali: refinedAnomalies,
    urutan_rute_pagi: urutanRutePagi,
    checklist_serah_terima: checklistSerahTerima,
    hitl_status: 'MENUNGGU_VERIFIKASI_LOGISTIK'
  };

  const validated = coldChainAgentOutputSchema.parse(rawOutput);

  return {
    output: validated,
    execution_mode: llmResult.mode,
    provider: llmResult.provider,
    warning: llmResult.warning,
    input_snapshot: {
      tanggal: targetDate,
      total_logs_checked: logs.length,
      anomalies_detected: refinedAnomalies.length,
      morning_queue_count: urutanRutePagi.length
    }
  };
}

module.exports = {
  runColdChainAgent
};
