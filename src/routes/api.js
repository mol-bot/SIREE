const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();
const env = require('../config/env');
const { repo, getMode } = require('../db/database');
const {
  calculatePriceLockLineItem,
  calculateInvoiceDeterministic,
  validateTempThreshold,
  validateSniOrganoleptic,
  evaluateActualYield,
  calculateEsgImpact
} = require('../lib/deterministic');
const {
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
  conciergeChatSchema
} = require('../schemas/validators');
const { runOrchestrator } = require('../agents/orchestrator');
const { getSupabaseServerStatus } = require('../lib/supabaseServer');
const {
  authenticateJwt,
  requireRoles,
  resolveScopedMitraId
} = require('../middleware/auth');
const { authRateLimiter, orchestratorRateLimiter } = require('../middleware/security');

function generateUniqueCode(prefix) {
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      mitra_id: user.mitra_id || null
    },
    env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

// ============================================================================
// 0. PUBLIC HEALTH & AUTH ENDPOINTS
// ============================================================================

router.get('/health', (req, res) => {
  res.json({
    success: true,
    brand: 'Siree',
    concept: 'The Flow of Trust — Connecting the Ocean to Every Kitchen',
    db_mode: getMode(),
    supabase_server: getSupabaseServerStatus(),
    hub: repo.getHubInfo(),
    timestamp: new Date().toISOString()
  });
});

// Konfigurasi publik aman (HANYA nomor WA admin & info hub — nol secret API key)
router.get('/config/public', (req, res) => {
  res.json({
    success: true,
    admin_wa_number: env.NEXT_PUBLIC_ADMIN_WA_NUMBER,
    contact_email: env.NEXT_PUBLIC_CONTACT_EMAIL,
    hub_name: repo.getHubInfo().hubName,
    morning_window: repo.getHubInfo().morningWindow
  });
});

router.post('/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Format email atau kata sandi tidak valid.',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const user = await repo.findUserByEmail(parsed.data.email);
    if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
      return res.status(401).json({
        success: false,
        message: 'Email atau kata sandi tidak cocok.'
      });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        mitra_id: user.mitra_id,
        mitra_name: user.mitra_name,
        phone: user.phone
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data pendaftaran mitra tidak valid.',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const existing = await repo.findUserByEmail(parsed.data.email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar di platform Siree.'
      });
    }

    const uniqueSuffix = generateUniqueCode('M').slice(2);
    const mitraId = `MITRA-BNA-${uniqueSuffix}`;
    const userId = `USR-MITRA-${uniqueSuffix}`;

    const newMitra = {
      id: mitraId,
      name: parsed.data.mitraName,
      type: parsed.data.mitraType,
      address: parsed.data.address,
      district: parsed.data.district,
      pic_name: parsed.data.picName,
      whatsapp: parsed.data.whatsapp,
      npwp: parsed.data.npwp ? parsed.data.npwp.trim() : null,
      credit_verified: false,
      top_days: 0,
      credit_limit_rp: 30000000,
      credit_used_rp: 0,
      status: 'AKTIF',
      lat: 5.5577,
      lng: 95.3222,
      daily_usage_kg: { 'tongkol-iqf': 10, 'kakap-chilled': 6 },
      estimated_kitchen_stock_kg: { 'tongkol-iqf': 12, 'kakap-chilled': 8 }
    };

    const newUser = {
      id: userId,
      email: parsed.data.email.toLowerCase(),
      password_hash: bcrypt.hashSync(parsed.data.password, 10),
      full_name: parsed.data.picName,
      role: 'chef_sppg',
      mitra_id: mitraId,
      mitra_name: parsed.data.mitraName,
      phone: parsed.data.whatsapp
    };

    await repo.createUserAndMitra({ user: newUser, mitra: newMitra });
    const token = signToken(newUser);

    return res.status(201).json({
      success: true,
      message: `Mitra "${parsed.data.mitraName}" berhasil terdaftar di jaringan Siree Banda Aceh.`,
      token,
      user: {
        id: newUser.id,
        full_name: newUser.full_name,
        email: newUser.email,
        role: newUser.role,
        mitra_id: newUser.mitra_id,
        mitra_name: newUser.mitra_name,
        phone: newUser.phone,
        npwp: newMitra.npwp
      },
      mitra: {
        id: newMitra.id,
        name: newMitra.name,
        type: newMitra.type,
        npwp: newMitra.npwp
      }
    });
  } catch (err) {
    next(err);
  }
});

// Katalog produk boleh dibaca publik untuk tampilan etalase awal (read-only)
router.get('/products', async (req, res, next) => {
  try {
    const products = await repo.listProducts();
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// SEMUA ENDPOINT DI BAWAH INI WAJIB AUTENTIKASI JWT + RBAC + ANTI-IDOR
// ============================================================================

router.use(authenticateJwt);

router.get('/auth/me', (req, res) => {
  res.json({ success: true, user: req.user });
});

// ============================================================================
// 2. DASHBOARD OVERVIEW & MITRA
// ============================================================================

router.get('/overview', async (req, res, next) => {
  try {
    const scope = resolveScopedMitraId(req, req.query.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }
    const mitraId = scope.mitraId;

    const [mitraList, products, contracts, orders, invoices, coldChainLogs, agentRuns] = await Promise.all([
      repo.listMitra(),
      repo.listProducts(),
      repo.listContracts({ mitraId }),
      repo.listOrders({ mitraId }),
      repo.listInvoices({ mitraId }),
      repo.listColdChainLogs(),
      repo.listAgentRuns({ mitraId })
    ]);

    const totalVolumeKg = orders.reduce((sum, o) => sum + Number(o.total_net_yield_kg || 0), 0);
    const totalColdStorageKg = products.reduce((sum, p) => sum + Number(p.cold_storage_stock_kg || 0), 0);
    const totalSavingsRp = contracts.reduce(
      (sum, c) => sum + Math.max(0, (Number(c.spot_price_rp) - Number(c.locked_price_rp)) * Number(c.used_kg || 0)),
      0
    );
    const anomaliesCount = coldChainLogs.filter((l) => l.is_anomaly).length;
    const pendingHitlCount = agentRuns.filter((r) => String(r.hitl_status).startsWith('MENUNGGU_')).length;
    const esg = calculateEsgImpact(totalVolumeKg);

    return res.json({
      success: true,
      hub: repo.getHubInfo(),
      kpis: {
        total_volume_fillet_kg: totalVolumeKg,
        cold_storage_stock_kg: totalColdStorageKg,
        active_contracts_count: contracts.filter((c) => c.status === 'ACTIVE' || c.status === 'TOPUP_REQUESTED').length,
        total_savings_rp: totalSavingsRp,
        cold_chain_anomalies: anomaliesCount,
        pending_hitl_count: pendingHitlCount,
        active_mitra_count: req.user.role === 'chef_sppg' ? 1 : mitraList.length
      },
      esg,
      recent_orders: orders.slice(0, 6),
      recent_cold_chain: coldChainLogs.slice(0, 5),
      pending_agent_runs: agentRuns.filter((r) => String(r.hitl_status).startsWith('MENUNGGU_')).slice(0, 6)
    });
  } catch (err) {
    next(err);
  }
});

router.get('/mitra', async (req, res, next) => {
  try {
    const allMitra = await repo.listMitra();
    if (req.user.role === 'chef_sppg') {
      return res.json({
        success: true,
        mitra: allMitra.filter((m) => m.id === req.user.mitra_id)
      });
    }
    return res.json({ success: true, mitra: allMitra });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 3. PRICE LOCK CONTRACTS (1–3 BULAN)
// ============================================================================

router.get('/contracts', async (req, res, next) => {
  try {
    const scope = resolveScopedMitraId(req, req.query.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }
    const contracts = await repo.listContracts({ mitraId: scope.mitraId });
    res.json({ success: true, contracts });
  } catch (err) {
    next(err);
  }
});

router.post('/contracts', requireRoles('chef_sppg', 'cfo', 'admin'), async (req, res, next) => {
  try {
    const parsed = createContractSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Validasi pengajuan kontrak gagal',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const scope = resolveScopedMitraId(req, parsed.data.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }

    const mitraId = scope.mitraId || 'MITRA-BNA-001';
    const mitra = await repo.getMitraById(mitraId);
    const product = await repo.getProductById(parsed.data.product_id);
    if (!mitra || !product) {
      return res.status(404).json({ success: false, error: 'Mitra atau produk tidak ditemukan' });
    }

    const existingActiveContract = await repo.getActiveContract(mitra.id, product.id);
    if (existingActiveContract) {
      return res.status(409).json({
        success: false,
        error: `Mitra sudah memiliki kontrak aktif (${existingActiveContract.id}) untuk ${product.name}. Gunakan fitur Top-Up Kuota untuk menambah plafon.`
      });
    }

    const validUntilDate = new Date();
    validUntilDate.setMonth(validUntilDate.getMonth() + parsed.data.duration_months);

    const newContract = await repo.createContract({
      id: generateUniqueCode('KONTRAK-PL-2026'),
      mitra_id: mitra.id,
      mitra_name: mitra.name,
      product_id: product.id,
      sku: product.sku,
      product_name: product.name,
      locked_price_rp: product.price_lock_rp,
      spot_price_rp: product.catalog_price_rp,
      quota_kg: parsed.data.quota_kg,
      used_kg: 0,
      duration_months: parsed.data.duration_months,
      valid_until: validUntilDate.toISOString().slice(0, 10),
      status: 'ACTIVE',
      topup_requested: false,
      approved_by: req.user.full_name
    });

    const estimatedSavingsRp = (product.catalog_price_rp - product.price_lock_rp) * parsed.data.quota_kg;

    return res.status(201).json({
      success: true,
      message: `Kontrak Price Lock ${newContract.id} untuk ${product.name} (${parsed.data.duration_months} bulan) aktif.`,
      contract: newContract,
      estimated_savings_rp: estimatedSavingsRp
    });
  } catch (err) {
    next(err);
  }
});

router.post('/contracts/:id/topup', requireRoles('chef_sppg', 'cfo', 'admin'), async (req, res, next) => {
  try {
    const allContracts = await repo.listContracts();
    const target = allContracts.find((c) => c.id === req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Kontrak tidak ditemukan' });
    }
    if (req.user.role === 'chef_sppg' && target.mitra_id !== req.user.mitra_id) {
      return res.status(403).json({ success: false, error: 'Tidak dapat mengajukan top-up untuk kontrak mitra lain.' });
    }

    const updated = await repo.requestContractTopup(req.params.id);
    res.json({
      success: true,
      message: `Pengajuan top-up kuota untuk ${req.params.id} dikirim ke antrean verifikasi CFO.`,
      contract: updated
    });
  } catch (err) {
    next(err);
  }
});

router.put('/contracts/:id/approve-topup', requireRoles('cfo', 'admin'), async (req, res, next) => {
  try {
    const parsed = approveTopupSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Validasi jumlah top-up gagal',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const updated = await repo.approveContractTopup(req.params.id, parsed.data.topup_kg);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Kontrak tidak ditemukan' });
    }
    res.json({
      success: true,
      message: `Top-up kuota +${parsed.data.topup_kg} kg untuk kontrak ${req.params.id} disetujui oleh ${req.user.full_name}.`,
      contract: updated
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 4. ORDERS (ZERO CLIENT-SIDE TRUST — 100% SERVER-SIDE PRICE RECALCULATION)
// ============================================================================

router.get('/orders', async (req, res, next) => {
  try {
    const scope = resolveScopedMitraId(req, req.query.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }
    const orders = await repo.listOrders({ mitraId: scope.mitraId });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
});

router.post('/orders', requireRoles('chef_sppg', 'admin'), async (req, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Validasi pesanan gagal',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const scope = resolveScopedMitraId(req, parsed.data.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }

    const mitraId = scope.mitraId || 'MITRA-BNA-001';
    const mitra = await repo.getMitraById(mitraId);
    if (!mitra) {
      return res.status(404).json({ success: false, error: 'Mitra tidak ditemukan' });
    }

    const computedItems = [];
    const stockDeductions = [];
    const contractUsages = [];
    const plannedStockByProduct = new Map();
    const plannedContractUsed = new Map();
    let totalWeightKg = 0;
    let totalPriceRp = 0;
    let totalSavingsRp = 0;

    for (const item of parsed.data.items) {
      const product = await repo.getProductById(item.product_id);
      if (!product) {
        return res.status(404).json({ success: false, error: `Produk ${item.product_id} tidak ditemukan` });
      }
      const cumulativeQty = (plannedStockByProduct.get(product.id) || 0) + item.qty_kg;
      if (Number(product.cold_storage_stock_kg) < cumulativeQty) {
        return res.status(409).json({
          success: false,
          error: `Stok Cold Storage Lampulo untuk ${product.name} tidak mencukupi (tersedia ${product.cold_storage_stock_kg} kg).`
        });
      }
      plannedStockByProduct.set(product.id, cumulativeQty);

      const activeContract = await repo.getActiveContract(mitra.id, product.id);
      const effectiveContract = activeContract
        ? {
            ...activeContract,
            used_kg: Number(activeContract.used_kg || 0) + (plannedContractUsed.get(activeContract.id) || 0)
          }
        : null;

      const calc = calculatePriceLockLineItem({
        qtyKg: item.qty_kg,
        spotPriceRp: product.catalog_price_rp,
        contract: effectiveContract
      });

      stockDeductions.push({ product_id: product.id, qty_kg: calc.qty_kg });
      if (activeContract && calc.locked_qty_kg > 0) {
        plannedContractUsed.set(
          activeContract.id,
          (plannedContractUsed.get(activeContract.id) || 0) + calc.locked_qty_kg
        );
        contractUsages.push({ contract_id: activeContract.id, added_kg: calc.locked_qty_kg });
      }

      totalWeightKg += calc.qty_kg;
      totalPriceRp += calc.subtotal_rp;
      totalSavingsRp += calc.savings_rp;

      computedItems.push({
        product_id: product.id,
        sku: product.sku,
        product_name: product.name,
        qty_kg: calc.qty_kg,
        locked_qty_kg: calc.locked_qty_kg,
        actual_received_kg: null,
        unit_price_rp: calc.unit_price_rp,
        spot_price_rp: product.catalog_price_rp,
        used_price_lock: calc.pakai_price_lock,
        subtotal_rp: calc.subtotal_rp,
        savings_rp: calc.savings_rp
      });
    }

    const orderCode = generateUniqueCode('SR-2026');
    const batchCode = generateUniqueCode('BATCH-LMP');
    const now = new Date().toISOString();

    const order = await repo.createOrderAtomic({
      order: {
        id: `ORD-${orderCode}`,
        order_code: orderCode,
        mitra_id: mitra.id,
        mitra_name: mitra.name,
        source: 'MANUAL',
        fulfillment_type: parsed.data.fulfillment_type,
        status: parsed.data.fulfillment_type === 'DIRECT_PICKUP' ? 'READY_FOR_PICKUP' : 'CONFIRMED',
        delivery_slot:
          parsed.data.fulfillment_type === 'DIRECT_PICKUP'
            ? `${parsed.data.delivery_slot} (Direct On-Site Pickup PPS Lampulo)`
            : parsed.data.delivery_slot,
        total_net_yield_kg: totalWeightKg,
        actual_received_kg: null,
        total_price_rp: totalPriceRp,
        batch_code: batchCode,
        items: computedItems,
        approved_by: req.user.full_name,
        approved_at: now,
        created_at: now
      },
      stockDeductions,
      contractUsages
    });

    const invoicePreview = calculateInvoiceDeterministic({
      items: computedItems.map((i) => ({
        sku: i.sku,
        nama_produk: i.product_name,
        qty_ordered_kg: i.qty_kg,
        berat_diterima_kg: i.qty_kg,
        harga_satuan_rp: i.unit_price_rp
      })),
      taxRegime: 'PPH_FINAL_05'
    });

    return res.status(201).json({
      success: true,
      message: `Pesanan ${orderCode} berhasil dibuat dengan tarif kontrak dan harga spot terverifikasi.`,
      order,
      pricing_summary: {
        subtotal_rp: invoicePreview.subtotal_rp,
        tax_rp: invoicePreview.pajak_rp,
        total_with_tax_rp: invoicePreview.total_tagihan_rp,
        savings_rp: totalSavingsRp,
        shipping_fee_rp: 0
      }
    });
  } catch (err) {
    next(err);
  }
});

const ORDER_TRANSITIONS = Object.freeze({
  DRAFT_AI: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'PACKED_QC', 'IN_TRANSIT', 'READY_FOR_PICKUP', 'DITERIMA_DAPUR', 'DISPUTED', 'CANCELLED'],
  PROCESSING: ['PACKED_QC', 'IN_TRANSIT', 'DITERIMA_DAPUR', 'DISPUTED', 'CANCELLED'],
  PACKED_QC: ['IN_TRANSIT', 'READY_FOR_PICKUP', 'DITERIMA_DAPUR', 'DISPUTED', 'CANCELLED'],
  IN_TRANSIT: ['DITERIMA_DAPUR', 'DISPUTED'],
  READY_FOR_PICKUP: ['DITERIMA_DAPUR', 'DISPUTED'],
  DITERIMA_DAPUR: ['PAID_CLOSED', 'DISPUTED'],
  DISPUTED: ['DITERIMA_DAPUR', 'PAID_CLOSED', 'CANCELLED'],
  PAID_CLOSED: [],
  CANCELLED: []
});

const LOGISTICS_ALLOWED_TARGET_STATUSES = ['PROCESSING', 'PACKED_QC', 'IN_TRANSIT', 'READY_FOR_PICKUP', 'DITERIMA_DAPUR'];

router.put('/orders/:id/status', requireRoles('chef_sppg', 'logistics', 'admin'), async (req, res, next) => {
  try {
    const parsed = updateOrderStatusSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Validasi perubahan status pesanan gagal',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const existing = await repo.getOrderById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan' });
    }

    const nextStatus = parsed.data.status;
    if (req.user.role === 'chef_sppg') {
      if (existing.mitra_id !== req.user.mitra_id) {
        return res.status(403).json({ success: false, error: 'Tidak dapat mengubah pesanan mitra lain.' });
      }
      if (!['DITERIMA_DAPUR', 'DISPUTED'].includes(nextStatus)) {
        return res.status(403).json({
          success: false,
          error: 'Peran chef_sppg hanya dapat mengonfirmasi penerimaan (DITERIMA_DAPUR) atau komplain (DISPUTED).'
        });
      }
    }

    if (req.user.role === 'logistics' && !LOGISTICS_ALLOWED_TARGET_STATUSES.includes(nextStatus)) {
      return res.status(403).json({
        success: false,
        error: `Peran logistics tidak diizinkan mengubah status pesanan menjadi ${nextStatus}.`
      });
    }

    if (existing.status === 'DISPUTED' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Resolusi pesanan berstatus DISPUTED hanya dapat dilakukan oleh peran admin.'
      });
    }

    const allowedNext = ORDER_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      return res.status(409).json({
        success: false,
        error:
          allowedNext.length === 0
            ? `Pesanan ${existing.order_code} sudah berada pada status final ${existing.status} dan tidak dapat diubah lagi.`
            : `Transisi status dari ${existing.status} ke ${nextStatus} tidak diizinkan.`
      });
    }

    let updated;
    if (nextStatus === 'CANCELLED') {
      updated = await repo.cancelOrderAtomic(existing.id);
    } else {
      updated = await repo.updateOrderStatus(existing.id, parsed.data);
    }

    let frozenInvoice = null;
    if (nextStatus === 'DISPUTED') {
      const linkedInvoice = await repo.getInvoiceByOrderId(updated.id);
      if (linkedInvoice && linkedInvoice.payment_status !== 'LUNAS') {
        frozenInvoice = await repo.upsertInvoice({
          ...linkedInvoice,
          payment_status: 'ESKALASI_CFO',
          eskalasi_cfo: true
        });
      }
    }

    res.json({
      success: true,
      order: updated,
      ...(frozenInvoice ? { frozen_invoice: frozenInvoice } : {})
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 5. INVOICES, E-FAKTUR & SPPG AUDIT PACK
// ============================================================================

router.get('/invoices', async (req, res, next) => {
  try {
    const scope = resolveScopedMitraId(req, req.query.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }
    const invoices = await repo.listInvoices({ mitraId: scope.mitraId });
    res.json({ success: true, invoices });
  } catch (err) {
    next(err);
  }
});

router.post('/invoices/:id/pay', requireRoles('chef_sppg', 'cfo', 'admin'), async (req, res, next) => {
  try {
    const parsed = payInvoiceSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Metode pembayaran tidak valid',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const invoice = await repo.getInvoiceById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ success: false, error: 'Faktur tidak ditemukan' });
    }
    if (req.user.role === 'chef_sppg' && invoice.mitra_id !== req.user.mitra_id) {
      return res.status(403).json({ success: false, error: 'Akses pembayaran faktur mitra lain ditolak.' });
    }

    const linkedOrder = invoice.order_id ? await repo.getOrderById(invoice.order_id) : null;
    if (invoice.payment_status === 'LUNAS') {
      return res.status(409).json({
        success: false,
        error: `Faktur ${invoice.invoice_code} sudah berstatus LUNAS dan tidak dapat dibayar ulang.`
      });
    }
    if (invoice.payment_status === 'ESKALASI_CFO') {
      return res.status(409).json({
        success: false,
        error: `Pembayaran faktur ${invoice.invoice_code} dibekukan karena sedang menunggu resolusi eskalasi CFO.`
      });
    }
    if (linkedOrder && linkedOrder.status === 'DISPUTED') {
      return res.status(409).json({
        success: false,
        error: `Pembayaran faktur ${invoice.invoice_code} ditahan karena pesanan terkait (${linkedOrder.order_code}) sedang berstatus DISPUTED.`
      });
    }

    const updated = await repo.upsertInvoice({
      ...invoice,
      payment_status: 'LUNAS',
      payment_method: parsed.data.payment_method,
      paid_at: new Date().toISOString()
    });

    if (updated.mitra_id && Number(updated.total_rp || 0) > 0) {
      await repo.adjustMitraCredit(updated.mitra_id, -Number(updated.total_rp));
    }

    res.json({
      success: true,
      message: `Pembayaran faktur ${updated.invoice_code} berhasil diverifikasi LUNAS.`,
      invoice: updated
    });
  } catch (err) {
    next(err);
  }
});

router.get('/invoices/:id/audit-pack', requireRoles('chef_sppg', 'cfo', 'admin'), async (req, res, next) => {
  try {
    const invoice = await repo.getInvoiceById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ success: false, error: 'Faktur tidak ditemukan' });
    }
    if (req.user.role === 'chef_sppg' && invoice.mitra_id !== req.user.mitra_id) {
      return res.status(403).json({ success: false, error: 'Akses SPPG Audit Pack mitra lain ditolak.' });
    }

    const order = await repo.getOrderById(invoice.order_id);
    const mitra = await repo.getMitraById(invoice.mitra_id);
    const coldChainLogs = (await repo.listColdChainLogs()).filter(
      (l) => l.order_id === invoice.order_id || (order && l.batch_code === order.batch_code)
    );
    const inboundBatches = (await repo.listInboundBatches()).filter(
      (b) => order && b.batch_code === order.batch_code
    );

    res.json({
      success: true,
      audit_pack: {
        generated_at: new Date().toISOString(),
        hub: repo.getHubInfo(),
        mitra,
        invoice,
        order,
        qc_sni_records: inboundBatches,
        cold_chain_proof: coldChainLogs,
        checklist_audit_sppg: invoice.audit_checklist_json
      }
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 6. COLD CHAIN LOGS, PROCESSING HUB QC SNI & ZERO WASTE ESG
// ============================================================================

router.get('/cold-chain/logs', async (req, res, next) => {
  try {
    const logs = await repo.listColdChainLogs();
    if (req.user.role === 'chef_sppg') {
      const mitraOrders = await repo.listOrders({ mitraId: req.user.mitra_id });
      const ownOrderIds = new Set(mitraOrders.map((o) => o.id));
      const scopedLogs = logs.filter((l) => !l.order_id || ownOrderIds.has(l.order_id));
      return res.json({ success: true, logs: scopedLogs });
    }
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
});

router.post('/cold-chain/logs', requireRoles('logistics', 'admin'), async (req, res, next) => {
  try {
    const parsed = coldChainLogSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Data log suhu tidak valid',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const check = validateTempThreshold(parsed.data.temperature_c, parsed.data.mode);
    const created = await repo.createColdChainLog({
      id: `CCL-${Date.now().toString(36).toUpperCase()}`,
      unit_name: parsed.data.unit_name,
      mode: check.mode,
      temperature_c: check.suhu_tercatat_c,
      threshold_min_c: check.batas_min_c,
      threshold_max_c: check.batas_maks_c,
      is_anomaly: check.is_anomaly,
      ice_gel_verified: parsed.data.ice_gel_verified,
      handover_verified: parsed.data.handover_verified,
      order_id: parsed.data.order_id || null,
      batch_code: parsed.data.batch_code || generateUniqueCode('BATCH-LMP'),
      commodity_label: parsed.data.mode === 'CHILLED' ? 'Zona Chilled (-2°C s.d. 0°C)' : 'Zona IQF (-18°C s.d. -20°C)',
      net_yield_kg: 0,
      total_rp: 0,
      status_label: check.is_anomaly ? 'Anomali Suhu' : 'Aman',
      notes: parsed.data.notes,
      verified_by: req.user.full_name,
      logged_at: new Date().toISOString()
    });

    return res.status(201).json({
      success: true,
      threshold_check: check,
      log: created
    });
  } catch (err) {
    next(err);
  }
});

router.get('/hub/inbound', async (req, res, next) => {
  try {
    const batches = await repo.listInboundBatches();
    res.json({ success: true, batches });
  } catch (err) {
    next(err);
  }
});

router.post('/hub/inbound', requireRoles('admin'), async (req, res, next) => {
  try {
    const parsed = inboundBatchSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Data inbound QC tidak valid',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const sniCheck = validateSniOrganoleptic(parsed.data.sni_organoleptic_score);
    if (!sniCheck.passed) {
      return res.status(422).json({
        success: false,
        error: `Batch ditolak seleksi mutu SNI 2729:2021: skor organoleptik ${String(sniCheck.score).replace('.', ',')} di bawah batas minimum ${String(sniCheck.min_required).replace('.', ',')}.`,
        sni_check: sniCheck
      });
    }

    const yieldEval = evaluateActualYield(parsed.data.raw_weight_kg, parsed.data.net_fillet_kg);
    const batchCode = generateUniqueCode('BATCH-LMP');

    const { batch, updatedProduct } = await repo.createInboundBatchWithRestock({
      batch: {
        id: generateUniqueCode('INB'),
        batch_code: batchCode,
        source_tpi: parsed.data.source_tpi,
        fish_type: parsed.data.fish_type,
        raw_weight_kg: parsed.data.raw_weight_kg,
        net_fillet_kg: parsed.data.net_fillet_kg,
        actual_yield_pct: yieldEval.actual_yield_pct,
        sni_organoleptic_score: sniCheck.score,
        storage_mode: parsed.data.storage_mode,
        qc_status: 'QC_PASSED',
        received_at: new Date().toISOString()
      },
      fishType: parsed.data.fish_type,
      storageMode: parsed.data.storage_mode,
      addedKg: parsed.data.net_fillet_kg
    });

    return res.status(201).json({
      success: true,
      batch,
      sni_check: sniCheck,
      yield_evaluation: yieldEval,
      updated_product_id: updatedProduct ? updatedProduct.id : null,
      updated_product_stock_kg: updatedProduct ? updatedProduct.cold_storage_stock_kg : null
    });
  } catch (err) {
    next(err);
  }
});

router.get('/hub/waste', async (req, res, next) => {
  try {
    const logs = await repo.listWasteLogs();
    const totalWasteKg = logs.reduce((s, l) => s + Number(l.waste_weight_kg || 0), 0);
    if (req.user.role === 'chef_sppg') {
      const publicLogs = logs.map(({ revenue_rp, ...rest }) => rest);
      return res.json({ success: true, total_waste_kg: totalWasteKg, logs: publicLogs });
    }
    const totalRevenueRp = logs.reduce((s, l) => s + Number(l.revenue_rp || 0), 0);
    res.json({ success: true, total_waste_kg: totalWasteKg, total_revenue_rp: totalRevenueRp, logs });
  } catch (err) {
    next(err);
  }
});

router.post('/hub/waste', requireRoles('admin'), async (req, res, next) => {
  try {
    const parsed = wasteLogSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Data Zero Waste tidak valid',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const log = await repo.createWasteLog({
      id: `WST-${Date.now().toString(36).toUpperCase()}`,
      ...parsed.data,
      logged_at: new Date().toISOString()
    });

    res.status(201).json({ success: true, log });
  } catch (err) {
    next(err);
  }
});

router.get('/esg', async (req, res, next) => {
  try {
    const scope = resolveScopedMitraId(req, req.query.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }
    const orders = await repo.listOrders({ mitraId: scope.mitraId });
    const parsedQueryVolume =
      req.query.volume_kg !== undefined && req.query.volume_kg !== '' ? Number(req.query.volume_kg) : NaN;
    const volumeKg = Number.isFinite(parsedQueryVolume) && parsedQueryVolume >= 0
      ? parsedQueryVolume
      : orders.reduce((s, o) => s + Number(o.total_net_yield_kg || 0), 0);
    const impact = calculateEsgImpact(volumeKg);
    const wasteLogs = await repo.listWasteLogs();
    res.json({
      success: true,
      esg: impact,
      zero_waste_monetization_logs: wasteLogs
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 7. AGEN 4 — SIREE AI CONCIERGE CHAT & TIKET ESKALASI ADMIN MANUSIA
// ============================================================================

router.post('/concierge/chat', orchestratorRateLimiter, async (req, res, next) => {
  try {
    const parsed = conciergeChatSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Pertanyaan tidak valid.',
        details: parsed.error.flatten().fieldErrors
      });
    }

    const run = await runOrchestrator({
      event_type: 'USER_CHAT_QUERY',
      chat_message: parsed.data.message,
      current_page: parsed.data.current_page,
      user: req.user
    });

    return res.status(200).json({
      success: true,
      run_id: run.id,
      execution_mode: run.execution_mode,
      reply: run.payload_json
    });
  } catch (err) {
    next(err);
  }
});

router.get('/escalations', async (req, res, next) => {
  try {
    const scope = resolveScopedMitraId(req, req.query.mitra_id || null);
    if (scope.error) {
      return res.status(scope.errorStatus).json({ success: false, error: scope.error });
    }
    const tickets = await repo.listEscalationTickets({ mitraId: scope.mitraId });
    res.json({ success: true, tickets });
  } catch (err) {
    next(err);
  }
});

router.put('/escalations/:id/resolve', requireRoles('admin', 'cfo'), async (req, res, next) => {
  try {
    const updated = await repo.resolveEscalationTicket(req.params.id, req.user.full_name);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Tiket eskalasi tidak ditemukan.' });
    }
    res.json({
      success: true,
      message: `Tiket eskalasi ${updated.id} ditandai selesai oleh ${req.user.full_name}.`,
      ticket: updated
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
