const { Pool } = require('pg');
const env = require('../config/env');
const {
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
} = require('./seedBandaAceh');

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * ============================================================================
 * SIREE — Dual-Mode Database Repository
 * ============================================================================
 * - Mode PostgreSQL/Supabase: aktif otomatis jika DATABASE_URL valid dan terhubung.
 * - Mode Local Stateful Store: aktif otomatis untuk demo lokal/offline tanpa PG,
 *   dengan data realistis PPS Kutaraja Lampulo, Banda Aceh & Aceh Besar.
 */

let pool = null;
let mode = 'memory'; // 'postgres' | 'memory'
let initialized = false;

const memoryStore = {
  users: [],
  mitra: [],
  products: [],
  contracts: [],
  orders: [],
  invoices: [],
  cold_chain_logs: [],
  inbound_batches: [],
  waste_monetization_logs: [],
  agent_runs: [],
  escalation_tickets: []
};

function resetMemoryStore() {
  memoryStore.users = buildSeedUsers();
  memoryStore.mitra = clone(SEED_MITRA);
  memoryStore.products = clone(SEED_PRODUCTS);
  memoryStore.contracts = clone(SEED_CONTRACTS);
  memoryStore.orders = clone(SEED_ORDERS);
  memoryStore.invoices = clone(SEED_INVOICES);
  memoryStore.cold_chain_logs = clone(SEED_COLD_CHAIN_LOGS);
  memoryStore.inbound_batches = clone(SEED_INBOUND_BATCHES);
  memoryStore.waste_monetization_logs = clone(SEED_WASTE_LOGS);
  memoryStore.agent_runs = [];
  memoryStore.escalation_tickets = [];
}

resetMemoryStore();

async function initDB() {
  if (initialized) return { mode, pool };

  if (env.DATABASE_URL) {
    try {
      pool = new Pool({
        connectionString: env.DATABASE_URL,
        ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
        connectionTimeoutMillis: 4000
      });
      await pool.query('SELECT 1');
      mode = 'postgres';
      initialized = true;
      console.log('[Siree DB] Terhubung ke PostgreSQL / Supabase.');
      return { mode, pool };
    } catch (err) {
      console.warn(`[Siree DB] PostgreSQL tidak terjangkau (${err.message}). Menggunakan Local Stateful Store Banda Aceh.`);
      if (pool) {
        await pool.end().catch(() => {});
        pool = null;
      }
    }
  }

  mode = 'memory';
  initialized = true;
  return { mode, pool: null };
}

function getMode() {
  return mode;
}

function getPool() {
  return pool;
}

// ============================================================================
// REPOSITORY HELPERS (ABSTRAKSI DUAL-MODE UNTUK AGENT & ROUTES)
// ============================================================================

const repo = {
  getHubInfo() {
    return HUB_INFO;
  },

  // --- USERS ---
  async findUserByEmail(email) {
    const normalized = String(email || '').trim().toLowerCase();
    return memoryStore.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async createUserAndMitra({ user, mitra }) {
    memoryStore.mitra.push(clone(mitra));
    memoryStore.users.push(clone(user));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.mitra (id, name, type, address, district, pic_name, whatsapp, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
        [mitra.id, mitra.name, mitra.type, mitra.address, mitra.district, mitra.pic_name, mitra.whatsapp, mitra.status]
      );
    }
    return { user, mitra };
  },

  // --- MITRA ---
  async listMitra() {
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.mitra ORDER BY id ASC');
        if (res.rows.length > 0) return res.rows;
      } catch (_) {}
    }
    return clone(memoryStore.mitra);
  },

  async getMitraById(mitraId) {
    const all = await this.listMitra();
    return all.find((m) => m.id === mitraId) || null;
  },

  // --- PRODUCTS ---
  async listProducts() {
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.products ORDER BY id ASC');
        if (res.rows.length > 0) return res.rows;
      } catch (_) {}
    }
    return clone(memoryStore.products);
  },

  async getProductById(productId) {
    const all = await this.listProducts();
    return all.find((p) => p.id === productId || p.sku === productId) || null;
  },

  async adjustProductStock(productId, deltaKg) {
    const idx = memoryStore.products.findIndex((p) => p.id === productId);
    if (idx === -1) return null;
    const next = Math.max(0, Math.round((Number(memoryStore.products[idx].cold_storage_stock_kg) + Number(deltaKg)) * 100) / 100);
    memoryStore.products[idx].cold_storage_stock_kg = next;

    if (mode === 'postgres' && pool) {
      await pool.query(
        `UPDATE public.products SET cold_storage_stock_kg = GREATEST(0, cold_storage_stock_kg + $1), updated_at = NOW() WHERE id = $2`,
        [deltaKg, productId]
      ).catch(() => {});
    }
    return clone(memoryStore.products[idx]);
  },

  // --- CONTRACTS ---
  async listContracts({ mitraId = null } = {}) {
    let items = clone(memoryStore.contracts);
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query(
          `SELECT c.*, m.name AS mitra_name, p.sku, p.name AS product_name
           FROM public.contracts c
           LEFT JOIN public.mitra m ON m.id = c.mitra_id
           LEFT JOIN public.products p ON p.id = c.product_id
           ORDER BY c.created_at DESC`
        );
        if (res.rows.length > 0) items = res.rows;
      } catch (_) {}
    }
    if (mitraId) {
      items = items.filter((c) => c.mitra_id === mitraId);
    }
    return items;
  },

  async getActiveContract(mitraId, productId) {
    const contracts = await this.listContracts({ mitraId });
    return (
      contracts.find(
        (c) =>
          c.product_id === productId &&
          (c.status === 'ACTIVE' || c.status === 'TOPUP_REQUESTED')
      ) || null
    );
  },

  async createContract(contract) {
    memoryStore.contracts.unshift(clone(contract));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.contracts (id, mitra_id, product_id, locked_price_rp, spot_price_rp, quota_kg, used_kg, duration_months, valid_until, status, topup_requested)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [
          contract.id,
          contract.mitra_id,
          contract.product_id,
          contract.locked_price_rp,
          contract.spot_price_rp,
          contract.quota_kg,
          contract.used_kg,
          contract.duration_months,
          contract.valid_until,
          contract.status,
          contract.topup_requested
        ]
      ).catch(() => {});
    }
    return clone(contract);
  },

  async updateContractUsage(contractId, addedKg) {
    const idx = memoryStore.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return null;
    const c = memoryStore.contracts[idx];
    c.used_kg = Math.min(c.quota_kg, Math.round((Number(c.used_kg) + Number(addedKg)) * 100) / 100);
    if (c.used_kg / c.quota_kg >= 0.8) {
      c.topup_requested = true;
    }
    if (mode === 'postgres' && pool) {
      await pool.query(`UPDATE public.contracts SET used_kg = $1, topup_requested = $2 WHERE id = $3`, [
        c.used_kg,
        c.topup_requested,
        contractId
      ]).catch(() => {});
    }
    return clone(c);
  },

  async requestContractTopup(contractId) {
    const idx = memoryStore.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return null;
    memoryStore.contracts[idx].topup_requested = true;
    memoryStore.contracts[idx].status = 'TOPUP_REQUESTED';
    if (mode === 'postgres' && pool) {
      await pool.query(
        `UPDATE public.contracts SET topup_requested = TRUE, status = 'TOPUP_REQUESTED' WHERE id = $1`,
        [contractId]
      ).catch(() => {});
    }
    return clone(memoryStore.contracts[idx]);
  },

  async approveContractTopup(contractId, topupKg) {
    const idx = memoryStore.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return null;
    memoryStore.contracts[idx].quota_kg = Number(memoryStore.contracts[idx].quota_kg) + Number(topupKg);
    memoryStore.contracts[idx].topup_requested = false;
    memoryStore.contracts[idx].status = 'ACTIVE';
    if (mode === 'postgres' && pool) {
      await pool.query(
        `UPDATE public.contracts SET quota_kg = quota_kg + $1, topup_requested = FALSE, status = 'ACTIVE' WHERE id = $2`,
        [topupKg, contractId]
      ).catch(() => {});
    }
    return clone(memoryStore.contracts[idx]);
  },

  // --- ORDERS ---
  async listOrders({ mitraId = null } = {}) {
    let items = clone(memoryStore.orders);
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query(
          `SELECT o.*, m.name AS mitra_name
           FROM public.orders o
           LEFT JOIN public.mitra m ON m.id = o.mitra_id
           ORDER BY o.created_at DESC`
        );
        if (res.rows.length > 0) {
          items = res.rows.map((row) => ({
            ...row,
            items: Array.isArray(row.items_json) ? row.items_json : Array.isArray(row.items) ? row.items : []
          }));
        }
      } catch (_) {}
    }
    if (mitraId) {
      items = items.filter((o) => o.mitra_id === mitraId);
    }
    return items;
  },

  async getOrderById(orderId) {
    const orders = await this.listOrders();
    return orders.find((o) => o.id === orderId || o.order_code === orderId) || null;
  },

  async createOrder(order) {
    memoryStore.orders.unshift(clone(order));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.orders (id, order_code, mitra_id, source, fulfillment_type, status, delivery_slot, total_net_yield_kg, actual_received_kg, total_price_rp, items_json, batch_code, approved_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
        [
          order.id,
          order.order_code,
          order.mitra_id,
          order.source,
          order.fulfillment_type,
          order.status,
          order.delivery_slot,
          order.total_net_yield_kg,
          order.actual_received_kg,
          order.total_price_rp,
          JSON.stringify(order.items || []),
          order.batch_code || null,
          order.approved_at || new Date().toISOString()
        ]
      ).catch(() => {});
    }
    return clone(order);
  },

  async updateOrderStatus(orderId, { status, actual_received_kg }) {
    const idx = memoryStore.orders.findIndex((o) => o.id === orderId || o.order_code === orderId);
    if (idx === -1) return null;
    memoryStore.orders[idx].status = status;
    if (actual_received_kg !== undefined && actual_received_kg !== null) {
      memoryStore.orders[idx].actual_received_kg = Number(actual_received_kg);
      if (Array.isArray(memoryStore.orders[idx].items) && memoryStore.orders[idx].items.length === 1) {
        memoryStore.orders[idx].items[0].actual_received_kg = Number(actual_received_kg);
      }
    }
    if (mode === 'postgres' && pool) {
      await pool.query(
        `UPDATE public.orders SET status = $1, actual_received_kg = COALESCE($2, actual_received_kg) WHERE id = $3 OR order_code = $3`,
        [status, actual_received_kg ?? null, orderId]
      ).catch(() => {});
    }
    return clone(memoryStore.orders[idx]);
  },

  // --- INVOICES ---
  async listInvoices({ mitraId = null } = {}) {
    let items = clone(memoryStore.invoices);
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query(
          `SELECT i.*, m.name AS mitra_name, o.order_code
           FROM public.invoices i
           LEFT JOIN public.mitra m ON m.id = i.mitra_id
           LEFT JOIN public.orders o ON o.id = i.order_id
           ORDER BY i.created_at DESC`
        );
        if (res.rows.length > 0) items = res.rows;
      } catch (_) {}
    }
    if (mitraId) {
      items = items.filter((i) => i.mitra_id === mitraId);
    }
    return items;
  },

  async getInvoiceById(invoiceId) {
    const all = await this.listInvoices();
    return all.find((i) => i.id === invoiceId || i.invoice_code === invoiceId) || null;
  },

  async getInvoiceByOrderId(orderId) {
    const all = await this.listInvoices();
    return all.find((i) => i.order_id === orderId || i.order_code === orderId) || null;
  },

  async upsertInvoice(invoice) {
    const idx = memoryStore.invoices.findIndex((i) => i.id === invoice.id || i.invoice_code === invoice.invoice_code);
    if (idx >= 0) {
      memoryStore.invoices[idx] = clone(invoice);
    } else {
      memoryStore.invoices.unshift(clone(invoice));
    }
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.invoices (id, invoice_code, order_id, mitra_id, tax_regime, subtotal_rp, tax_rp, total_rp, payment_status, payment_method, due_date, audit_checklist_json, eskalasi_cfo, verified_at, paid_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (id) DO UPDATE SET
           subtotal_rp = EXCLUDED.subtotal_rp,
           tax_rp = EXCLUDED.tax_rp,
           total_rp = EXCLUDED.total_rp,
           payment_status = EXCLUDED.payment_status,
           payment_method = EXCLUDED.payment_method,
           audit_checklist_json = EXCLUDED.audit_checklist_json,
           eskalasi_cfo = EXCLUDED.eskalasi_cfo,
           verified_at = EXCLUDED.verified_at,
           paid_at = EXCLUDED.paid_at`,
        [
          invoice.id,
          invoice.invoice_code,
          invoice.order_id,
          invoice.mitra_id,
          invoice.tax_regime,
          invoice.subtotal_rp,
          invoice.tax_rp,
          invoice.total_rp,
          invoice.payment_status,
          invoice.payment_method,
          invoice.due_date,
          JSON.stringify(invoice.audit_checklist_json),
          invoice.eskalasi_cfo,
          invoice.verified_at || null,
          invoice.paid_at || null
        ]
      ).catch(() => {});
    }
    return clone(invoice);
  },

  // --- COLD CHAIN LOGS ---
  async listColdChainLogs() {
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.cold_chain_logs ORDER BY logged_at DESC');
        if (res.rows.length > 0) return res.rows;
      } catch (_) {}
    }
    return clone(memoryStore.cold_chain_logs);
  },

  async createColdChainLog(log) {
    memoryStore.cold_chain_logs.unshift(clone(log));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.cold_chain_logs (id, unit_name, mode, temperature_c, threshold_min_c, threshold_max_c, is_anomaly, ice_gel_verified, handover_verified, order_id, batch_code, notes, logged_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
        [
          log.id,
          log.unit_name,
          log.mode,
          log.temperature_c,
          log.threshold_min_c,
          log.threshold_max_c,
          log.is_anomaly,
          log.ice_gel_verified,
          log.handover_verified,
          log.order_id || null,
          log.batch_code || null,
          log.notes || '',
          log.logged_at
        ]
      ).catch(() => {});
    }
    return clone(log);
  },

  // --- INBOUND & WASTE LOGS ---
  async listInboundBatches() {
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.inbound_batches ORDER BY received_at DESC');
        if (res.rows.length > 0) return res.rows;
      } catch (_) {}
    }
    return clone(memoryStore.inbound_batches);
  },

  async createInboundBatch(batch) {
    memoryStore.inbound_batches.unshift(clone(batch));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.inbound_batches (id, batch_code, source_tpi, fish_type, raw_weight_kg, net_fillet_kg, actual_yield_pct, sni_organoleptic_score, storage_mode, qc_status, received_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [
          batch.id,
          batch.batch_code,
          batch.source_tpi,
          batch.fish_type,
          batch.raw_weight_kg,
          batch.net_fillet_kg,
          batch.actual_yield_pct,
          batch.sni_organoleptic_score,
          batch.storage_mode,
          batch.qc_status,
          batch.received_at
        ]
      ).catch(() => {});
    }
    return clone(batch);
  },

  async listWasteLogs() {
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.waste_monetization_logs ORDER BY logged_at DESC');
        if (res.rows.length > 0) return res.rows;
      } catch (_) {}
    }
    return clone(memoryStore.waste_monetization_logs);
  },

  async createWasteLog(waste) {
    memoryStore.waste_monetization_logs.unshift(clone(waste));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.waste_monetization_logs (id, batch_code, waste_weight_kg, buyer_partner, revenue_rp, logged_at)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
        [
          waste.id,
          waste.batch_code,
          waste.waste_weight_kg,
          waste.buyer_partner,
          waste.revenue_rp,
          waste.logged_at
        ]
      ).catch(() => {});
    }
    return clone(waste);
  },

  // --- AGENT RUNS (APPEND-ONLY AUDIT TRAIL) ---
  async listAgentRuns({ agentName = null, hitlStatus = null, mitraId = null } = {}) {
    let runs = clone(memoryStore.agent_runs);
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.agent_runs ORDER BY created_at DESC');
        if (res.rows.length > 0) runs = res.rows;
      } catch (_) {}
    }
    if (agentName) runs = runs.filter((r) => r.agent_name === agentName);
    if (hitlStatus) runs = runs.filter((r) => r.hitl_status === hitlStatus);
    if (mitraId) runs = runs.filter((r) => r.mitra_id === mitraId);
    return runs;
  },

  async getAgentRunById(runId) {
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.agent_runs WHERE id = $1 LIMIT 1', [runId]);
        if (res.rows.length > 0) return res.rows[0];
      } catch (_) {}
    }
    const found = memoryStore.agent_runs.find((r) => r.id === runId);
    return found ? clone(found) : null;
  },

  async findRecentPendingAgentRun({ agentName, mitraId = null, orderId = null, maxAgeMs = 300000 }) {
    const runs = await this.listAgentRuns({ agentName, mitraId });
    const now = Date.now();
    const match = runs.find((r) => {
      if (!String(r.hitl_status).startsWith('MENUNGGU_')) return false;
      if (orderId && r.order_id !== orderId) return false;
      const age = now - new Date(r.created_at).getTime();
      return age <= maxAgeMs;
    });
    return match ? clone(match) : null;
  },

  // --- ESCALATION TICKETS (AGEN 4 -> ADMIN MANUSIA) ---
  async listEscalationTickets({ mitraId = null } = {}) {
    let items = clone(memoryStore.escalation_tickets);
    if (mode === 'postgres' && pool) {
      try {
        const res = await pool.query('SELECT * FROM public.escalation_tickets ORDER BY created_at DESC');
        if (res.rows.length > 0) items = res.rows;
      } catch (_) {}
    }
    if (mitraId) {
      items = items.filter((t) => t.mitra_id === mitraId);
    }
    return items;
  },

  async createEscalationTicket(ticket) {
    memoryStore.escalation_tickets.unshift(clone(ticket));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.escalation_tickets (id, user_id, user_name, user_role, mitra_id, current_page, question, reason, summary, whatsapp_url, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
        [
          ticket.id,
          ticket.user_id || null,
          ticket.user_name,
          ticket.user_role,
          ticket.mitra_id || null,
          ticket.current_page || 'overview',
          ticket.question,
          ticket.reason,
          ticket.summary,
          ticket.whatsapp_url,
          ticket.status || 'OPEN',
          ticket.created_at
        ]
      ).catch(() => {});
    }
    return clone(ticket);
  },

  async resolveEscalationTicket(ticketId, resolvedBy) {
    const idx = memoryStore.escalation_tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) return null;
    memoryStore.escalation_tickets[idx].status = 'RESOLVED';
    memoryStore.escalation_tickets[idx].resolved_by = resolvedBy;
    memoryStore.escalation_tickets[idx].resolved_at = new Date().toISOString();
    if (mode === 'postgres' && pool) {
      await pool.query(
        `UPDATE public.escalation_tickets SET status = 'RESOLVED', resolved_by = $1, resolved_at = NOW() WHERE id = $2`,
        [resolvedBy, ticketId]
      ).catch(() => {});
    }
    return clone(memoryStore.escalation_tickets[idx]);
  },

  async createAgentRun(run) {
    memoryStore.agent_runs.unshift(clone(run));
    if (mode === 'postgres' && pool) {
      await pool.query(
        `INSERT INTO public.agent_runs (id, correlation_id, agent_name, trigger_event, mitra_id, order_id, execution_mode, input_snapshot_json, payload_json, execution_steps_json, guardrail_verified, hitl_status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
        [
          run.id,
          run.correlation_id,
          run.agent_name,
          run.trigger_event,
          run.mitra_id || null,
          run.order_id || null,
          run.execution_mode,
          JSON.stringify(run.input_snapshot_json || {}),
          JSON.stringify(run.payload_json || {}),
          JSON.stringify(run.execution_steps_json || []),
          run.guardrail_verified,
          run.hitl_status,
          run.created_at
        ]
      ).catch(() => {});
    }
    return clone(run);
  },

  async updateAgentRunHitl(runId, { hitl_status, reviewed_by_name, reviewed_at, review_notes, payload_json }) {
    const idx = memoryStore.agent_runs.findIndex((r) => r.id === runId);
    if (idx === -1) return null;
    memoryStore.agent_runs[idx].hitl_status = hitl_status;
    memoryStore.agent_runs[idx].reviewed_by_name = reviewed_by_name;
    memoryStore.agent_runs[idx].reviewed_at = reviewed_at;
    memoryStore.agent_runs[idx].review_notes = review_notes;
    if (payload_json) {
      memoryStore.agent_runs[idx].payload_json = clone(payload_json);
    }
    if (mode === 'postgres' && pool) {
      await pool.query(
        `UPDATE public.agent_runs SET hitl_status = $1, reviewed_by_name = $2, reviewed_at = $3, review_notes = $4, payload_json = $5 WHERE id = $6`,
        [hitl_status, reviewed_by_name, reviewed_at, review_notes, JSON.stringify(memoryStore.agent_runs[idx].payload_json), runId]
      ).catch(() => {});
    }
    return clone(memoryStore.agent_runs[idx]);
  }
};

module.exports = {
  initDB,
  getMode,
  getPool,
  repo,
  resetMemoryStore
};
