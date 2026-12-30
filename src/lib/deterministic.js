/**
 * ============================================================================
 * SIREE — Deterministic Guardrails Engine (Anti-Halusinasi Angka)
 * ============================================================================
 * Aturan mutlak: LLM dilarang keras menghitung harga, diskon kontrak, rendemen,
 * pajak, ambang suhu cold chain, atau dampak ESG. Seluruh kalkulasi wajib lewat
 * fungsi kode murni teruji di modul ini.
 */

const CONSTANTS = Object.freeze({
  NET_YIELD_RATIO: 0.50,
  YIELD_MIN_WARN_PCT: 45,
  YIELD_MAX_WARN_PCT: 58,
  SNI_MIN_ORGANOLEPTIC: 7.0,
  PPH_FINAL_UMKM_RATE: 0.005, // 0,5%
  PPN_PKP_RATE: 0.11, // 11% (omzet > Rp4,8 Miliar/tahun)
  CONTRACT_QUOTA_ALERT_RATIO: 0.80,
  TEMP_THRESHOLDS: {
    CHILLED: { min: -2.0, max: 0.0, label: '-2°C s.d. 0°C' },
    FROZEN_IQF: { min: -20.0, max: -18.0, label: '-18°C s.d. -20°C' },
    FROZEN: { min: -20.0, max: -18.0, label: '-18°C s.d. -20°C' },
    IQF: { min: -20.0, max: -18.0, label: '-18°C s.d. -20°C' }
  },
  // Faktor konversi ESG terverifikasi (berbasis 50% net yield fillet Ready-to-Cook)
  ESG_FACTORS: {
    WASTE_ELIMINATED_PER_KG_FILLET: 1.0, // 1 kg fillet = 1 kg limbah organik (kepala/tulang/jeroan) dikelola di hub
    WATER_SAVED_LITERS_PER_KG_FILLET: 12.5,
    CO2_REDUCED_KG_PER_KG_FILLET: 1.42,
    PREP_MINUTES_SAVED_PER_KG_FILLET: 10
  }
});

function roundRupiah(value) {
  return Math.round(Number(value) || 0);
}

function roundTwo(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/**
 * 1. Konversi Rendemen (Net Yield 50%) & Evaluasi HPP Fillet
 */
function calculateNetYieldFromRaw(rawWeightKg, ratio = CONSTANTS.NET_YIELD_RATIO) {
  const raw = Number(rawWeightKg);
  if (!Number.isFinite(raw) || raw <= 0) {
    throw new Error('rawWeightKg harus berupa angka positif');
  }
  const netFilletKg = roundTwo(raw * ratio);
  const organicWasteKg = roundTwo(raw - netFilletKg);
  return {
    raw_weight_kg: roundTwo(raw),
    net_fillet_kg: netFilletKg,
    organic_waste_kg: organicWasteKg,
    net_yield_ratio: ratio
  };
}

function evaluateActualYield(rawInputKg, actualFilletKg) {
  const raw = Number(rawInputKg);
  const fillet = Number(actualFilletKg);
  if (!Number.isFinite(raw) || raw <= 0 || !Number.isFinite(fillet) || fillet <= 0) {
    throw new Error('rawInputKg dan actualFilletKg harus berupa angka positif');
  }
  const actualYieldPct = roundTwo((fillet / raw) * 100);
  const isAnomalous =
    actualYieldPct < CONSTANTS.YIELD_MIN_WARN_PCT ||
    actualYieldPct > CONSTANTS.YIELD_MAX_WARN_PCT;

  return {
    raw_input_kg: roundTwo(raw),
    actual_fillet_kg: roundTwo(fillet),
    actual_yield_pct: actualYieldPct,
    baseline_pct: CONSTANTS.NET_YIELD_RATIO * 100,
    is_anomalous: isAnomalous,
    warning: isAnomalous
      ? `Rendemen aktual ${actualYieldPct}% menyimpang dari rentang wajar ${CONSTANTS.YIELD_MIN_WARN_PCT}%-${CONSTANTS.YIELD_MAX_WARN_PCT}%.`
      : null
  };
}

function calculateFilletHpp(rawBuyPricePerKg, ratio = CONSTANTS.NET_YIELD_RATIO) {
  const rawPrice = Number(rawBuyPricePerKg);
  if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
    throw new Error('rawBuyPricePerKg harus berupa angka positif');
  }
  return roundRupiah(rawPrice / ratio);
}

/**
 * 2. Kalkulasi Harga Price Lock vs Harga Spot (dengan pemecahan overflow kuota transparan)
 */
function calculatePriceLockLineItem({ qtyKg, spotPriceRp, contract = null }) {
  const qty = Number(qtyKg);
  const spot = Number(spotPriceRp);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('qtyKg harus lebih besar dari 0');
  }
  if (!Number.isFinite(spot) || spot <= 0) {
    throw new Error('spotPriceRp harus lebih besar dari 0');
  }

  const isActiveContract =
    contract &&
    (contract.status === 'ACTIVE' || contract.status === 'TOPUP_REQUESTED') &&
    Number(contract.locked_price_rp) > 0;

  if (!isActiveContract) {
    const subtotal = roundRupiah(qty * spot);
    return {
      qty_kg: roundTwo(qty),
      locked_qty_kg: 0,
      spot_qty_kg: roundTwo(qty),
      unit_price_rp: roundRupiah(spot),
      spot_price_rp: roundRupiah(spot),
      subtotal_rp: subtotal,
      savings_rp: 0,
      pakai_price_lock: false,
      perlu_topup_kontrak: false,
      remaining_quota_after_kg: 0,
      quota_usage_pct: 0
    };
  }

  const quotaKg = Number(contract.quota_kg) || 0;
  const usedKg = Number(contract.used_kg) || 0;
  const remainingQuota = Math.max(0, roundTwo(quotaKg - usedKg));
  const lockedPrice = roundRupiah(contract.locked_price_rp);

  const lockedQty = roundTwo(Math.min(qty, remainingQuota));
  const spotQty = roundTwo(Math.max(0, qty - lockedQty));

  const lockedSubtotal = roundRupiah(lockedQty * lockedPrice);
  const spotSubtotal = roundRupiah(spotQty * spot);
  const subtotal = lockedSubtotal + spotSubtotal;
  const fullSpotTotal = roundRupiah(qty * spot);
  const savings = Math.max(0, fullSpotTotal - subtotal);

  const usedAfter = roundTwo(usedKg + lockedQty);
  const remainingAfter = Math.max(0, roundTwo(quotaKg - usedAfter));
  const usagePctAfter = quotaKg > 0 ? roundTwo((usedAfter / quotaKg) * 100) : 100;
  const perluTopup = spotQty > 0 || usagePctAfter >= CONSTANTS.CONTRACT_QUOTA_ALERT_RATIO * 100;

  return {
    qty_kg: roundTwo(qty),
    locked_qty_kg: lockedQty,
    spot_qty_kg: spotQty,
    unit_price_rp: spotQty === 0 ? lockedPrice : roundRupiah(subtotal / qty),
    locked_price_rp: lockedPrice,
    spot_price_rp: roundRupiah(spot),
    subtotal_rp: subtotal,
    savings_rp: savings,
    pakai_price_lock: lockedQty > 0,
    perlu_topup_kontrak: perluTopup,
    remaining_quota_before_kg: remainingQuota,
    remaining_quota_after_kg: remainingAfter,
    quota_usage_pct: usagePctAfter
  };
}

/**
 * 3. Kalkulasi Invoice, Pajak e-Faktur & Deteksi Selisih Timbangan (Agen 2)
 */
function calculateInvoiceDeterministic({ items, taxRegime = 'PPH_FINAL_05' }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Daftar item tagihan tidak boleh kosong');
  }

  let subtotalRp = 0;
  let totalOrderedKg = 0;
  let totalReceivedKg = 0;
  let totalSelisihKg = 0;

  const rincianTagihan = items.map((item) => {
    const orderedKg = Number(item.qty_ordered_kg ?? item.berat_diterima_kg);
    const receivedKg = Number(item.berat_diterima_kg);
    const unitPrice = roundRupiah(item.harga_satuan_rp);

    if (!Number.isFinite(receivedKg) || receivedKg < 0 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error(`Data item tidak valid untuk SKU ${item.sku || 'UNKNOWN'}`);
    }

    const lineSubtotal = roundRupiah(receivedKg * unitPrice);
    const selisih = roundTwo(receivedKg - orderedKg);

    subtotalRp += lineSubtotal;
    totalOrderedKg += orderedKg;
    totalReceivedKg += receivedKg;
    totalSelisihKg = roundTwo(totalSelisihKg + Math.abs(selisih));

    return {
      sku: item.sku,
      nama_produk: item.nama_produk || item.sku,
      berat_dipesan_kg: roundTwo(orderedKg),
      berat_diterima_kg: roundTwo(receivedKg),
      selisih_kg: selisih,
      harga_satuan_rp: unitPrice,
      subtotal_rp: lineSubtotal
    };
  });

  const taxRate = taxRegime === 'PPH_BADAN_PKP' ? CONSTANTS.PPN_PKP_RATE : CONSTANTS.PPH_FINAL_UMKM_RATE;
  const pajakRp = roundRupiah(subtotalRp * taxRate);
  const totalTagihanRp = subtotalRp + pajakRp;
  const eskalasiCfo = totalSelisihKg !== 0;

  return {
    tax_regime: taxRegime,
    tax_rate: taxRate,
    rincian_tagihan: rincianTagihan,
    subtotal_rp: subtotalRp,
    pajak_rp: pajakRp,
    total_tagihan_rp: totalTagihanRp,
    total_ordered_kg: roundTwo(totalOrderedKg),
    total_received_kg: roundTwo(totalReceivedKg),
    selisih_kg: roundTwo(totalReceivedKg - totalOrderedKg),
    eskalasi_cfo: eskalasiCfo
  };
}

/**
 * 4. Validasi Ambang Suhu Baku Cold Chain (Agen 3)
 * CHILLED: -2.0°C s.d. 0.0°C
 * FROZEN / IQF: -20.0°C s.d. -18.0°C
 */
function validateTempThreshold(tempC, mode = 'CHILLED') {
  const temp = Number(tempC);
  if (!Number.isFinite(temp)) {
    throw new Error('tempC harus berupa angka valid');
  }
  const normalizedMode = String(mode || 'CHILLED').toUpperCase();
  const rule = CONSTANTS.TEMP_THRESHOLDS[normalizedMode];
  if (!rule) {
    throw new Error(`Mode suhu tidak dikenal: ${mode}`);
  }

  const isSafe = temp >= rule.min && temp <= rule.max;
  const isTooWarm = temp > rule.max;
  const isTooCold = temp < rule.min;

  return {
    mode: normalizedMode === 'CHILLED' ? 'CHILLED' : 'FROZEN_IQF',
    suhu_tercatat_c: roundTwo(temp),
    batas_min_c: rule.min,
    batas_maks_c: rule.max,
    rentang_baku: rule.label,
    is_safe: isSafe,
    is_anomaly: !isSafe,
    breach_direction: isTooWarm ? 'ABOVE_MAX' : isTooCold ? 'BELOW_MIN' : 'NONE',
    status: isSafe ? 'AMAN' : 'PERINGATAN_ANOMALI'
  };
}

/**
 * 5. Validasi Skor Organoleptik SNI 2729:2021 (Wajib >= 7)
 */
function validateSniOrganoleptic(score) {
  const num = Number(score);
  if (!Number.isFinite(num) || num < 1 || num > 9) {
    throw new Error('Skor organoleptik SNI harus berada pada skala 1 sampai 9');
  }
  const passed = num >= CONSTANTS.SNI_MIN_ORGANOLEPTIC;
  return {
    score: roundTwo(num),
    min_required: CONSTANTS.SNI_MIN_ORGANOLEPTIC,
    passed,
    status: passed ? 'QC_PASSED' : 'QC_REJECTED'
  };
}

/**
 * 6. Kalkulator Dampak ESG Green Kitchen (Deterministik)
 */
function calculateEsgImpact(totalFilletKg) {
  const kg = Math.max(0, Number(totalFilletKg) || 0);
  return {
    volume_fillet_kg: roundTwo(kg),
    limbah_organik_dieliminasi_kg: roundTwo(kg * CONSTANTS.ESG_FACTORS.WASTE_ELIMINATED_PER_KG_FILLET),
    air_bersih_dihemat_liter: Math.round(kg * CONSTANTS.ESG_FACTORS.WATER_SAVED_LITERS_PER_KG_FILLET),
    reduksi_emisi_co2_kg: roundTwo(kg * CONSTANTS.ESG_FACTORS.CO2_REDUCED_KG_PER_KG_FILLET),
    reduksi_emisi_co2_ton: roundTwo((kg * CONSTANTS.ESG_FACTORS.CO2_REDUCED_KG_PER_KG_FILLET) / 1000),
    jam_kerja_prep_dihemat: roundTwo((kg * CONSTANTS.ESG_FACTORS.PREP_MINUTES_SAVED_PER_KG_FILLET) / 60)
  };
}

module.exports = {
  CONSTANTS,
  calculateNetYieldFromRaw,
  evaluateActualYield,
  calculateFilletHpp,
  calculatePriceLockLineItem,
  calculateInvoiceDeterministic,
  validateTempThreshold,
  validateSniOrganoleptic,
  calculateEsgImpact
};
