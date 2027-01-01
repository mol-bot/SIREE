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

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}

function formatIsoDate(value) {
  if (!value) return value;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const str = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
}

function aggregateByKey(entries, keyField, valueField) {
  const map = new Map();
  for (const entry of entries || []) {
    const key = entry[keyField];
    const amount = Number(entry[valueField] || 0);
    if (!key || !Number.isFinite(amount) || amount <= 0) continue;
    map.set(key, round2((map.get(key) || 0) + amount));
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => String(a).localeCompare(String(b)))
    .map(([key, total]) => ({ [keyField]: key, [valueField]: total }));
}

function normalizeMitraRow(row) {
  if (!row) return null;
  return {
    ...row,
    top_days: Number(row.top_days || 0),
    credit_limit_rp: Number(row.credit_limit_rp || 0),
    credit_used_rp: Number(row.credit_used_rp || 0),
    lat: row.lat !== null && row.lat !== undefined ? Number(row.lat) : null,
    lng: row.lng !== null && row.lng !== undefined ? Number(row.lng) : null
  };
}

function normalizeProductRow(row) {
  if (!row) return null;
  return {
    ...row,
    pack_weight_kg: Number(row.pack_weight_kg || 0),
    catalog_price_rp: Number(row.catalog_price_rp || 0),
    price_lock_rp: Number(row.price_lock_rp || 0),
    cold_storage_stock_kg: Number(row.cold_storage_stock_kg || 0),
    sni_score: Number(row.sni_score || 0),
    net_yield_ratio: Number(row.net_yield_ratio || 0)
  };
}

function normalizeContractRow(row) {
  if (!row) return null;
  return {
    ...row,
    locked_price_rp: Number(row.locked_price_rp || 0),
    spot_price_rp: Number(row.spot_price_rp || 0),
    quota_kg: Number(row.quota_kg || 0),
    used_kg: Number(row.used_kg || 0),
    duration_months: Number(row.duration_months || 0),
    valid_until: formatIsoDate(row.valid_until),
    approved_by: row.approved_by_name || row.approved_by || null
  };
}

function normalizeOrderRow(row) {
  if (!row) return null;
  const items = Array.isArray(row.items_json)
    ? row.items_json
    : Array.isArray(row.items)
      ? row.items
      : [];
  return {
    ...row,
    total_net_yield_kg: Number(row.total_net_yield_kg || 0),
    actual_received_kg:
      row.actual_received_kg !== null && row.actual_received_kg !== undefined
        ? Number(row.actual_received_kg)
        : null,
    total_price_rp: Number(row.total_price_rp || 0),
    approved_by: row.approved_by_name || row.approved_by || null,
    items
  };
}

function normalizeInvoiceRow(row) {
  if (!row) return null;
  return {
    ...row,
    subtotal_rp: Number(row.subtotal_rp || 0),
    tax_rp: Number(row.tax_rp || 0),
    total_rp: Number(row.total_rp || 0),
    due_date: formatIsoDate(row.due_date),
    verified_by_cfo: row.verified_by_cfo_name || row.verified_by_cfo || null
  };
}

function normalizeColdChainRow(row) {
  if (!row) return null;
  return {
    ...row,
    temperature_c: Number(row.temperature_c),
    threshold_min_c: Number(row.threshold_min_c),
    threshold_max_c: Number(row.threshold_max_c),
    verified_by: row.verified_by_name || row.verified_by || null
  };
}

function normalizeInboundRow(row) {
  if (!row) return null;
  return {
    ...row,
    raw_weight_kg: Number(row.raw_weight_kg || 0),
    net_fillet_kg: Number(row.net_fillet_kg || 0),
    actual_yield_pct: Number(row.actual_yield_pct || 0),
    sni_organoleptic_score: Number(row.sni_organoleptic_score || 0)
  };
}

function normalizeWasteRow(row) {
  if (!row) return null;
  return {
    ...row,
    waste_weight_kg: Number(row.waste_weight_kg || 0),
    revenue_rp: Number(row.revenue_rp || 0)
  };
}

/**
 * ============================================================================
 * SIREE - Dual-Mode Database Repository
 * ============================================================================
 * - Mode PostgreSQL/Supabase: aktif otomatis jika DATABASE_URL valid dan terhubung.
 *   Seluruh baca/tulis mengakses PostgreSQL langsung tanpa ketergantungan memoryStore.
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

function isPg() {
  return mode === 'postgres' && Boolean(pool);
}

async function withPgTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      console.error('[Siree DB] Gagal melakukan ROLLBACK transaksi:', rollbackErr.message);
    }
    throw err;
  } finally {
    client.release();
  }
}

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
        try {
          await pool.end();
        } catch (closeErr) {
          console.warn(`[Siree DB] Gagal menutup pool koneksi: ${closeErr.message}`);
        }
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
    if (!normalized) return null;

    if (isPg()) {
      const res = await pool.query(
        `SELECT id, email, password_hash, full_name, role, mitra_id, mitra_name, phone, created_at
         FROM public.app_users
         WHERE LOWER(email) = LOWER($1)
         LIMIT 1`,
        [normalized]
      );
      return res.rows[0] || null;
    }

    const found = memoryStore.users.find((u) => u.email.toLowerCase() === normalized);
    return found ? clone(found) : null;
  },

  async createUserAndMitra({ user, mitra }) {
    if (isPg()) {
      return withPgTransaction(async (client) => {
        const mitraRes = await client.query(
          `INSERT INTO public.mitra (
             id, name, type, address, district, pic_name, whatsapp, npwp,
             credit_verified, top_days, credit_limit_rp, credit_used_rp, status, lat, lng
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
           RETURNING *`,
          [
            mitra.id,
            mitra.name,
            mitra.type,
            mitra.address,
            mitra.district,
            mitra.pic_name,
            mitra.whatsapp,
            mitra.npwp || null,
            Boolean(mitra.credit_verified),
            Number(mitra.top_days || 0),
            Number(mitra.credit_limit_rp || 30000000),
            Number(mitra.credit_used_rp || 0),
            mitra.status || 'AKTIF',
            mitra.lat ?? null,
            mitra.lng ?? null
          ]
        );

        const userRes = await client.query(
          `INSERT INTO public.app_users (
             id, email, password_hash, full_name, role, mitra_id, mitra_name, phone
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           RETURNING id, email, password_hash, full_name, role, mitra_id, mitra_name, phone, created_at`,
          [
            user.id,
            String(user.email || '').trim().toLowerCase(),
            user.password_hash,
            user.full_name,
            user.role,
            user.mitra_id || null,
            user.mitra_name || null,
            user.phone || null
          ]
        );

        return {
          user: userRes.rows[0],
          mitra: normalizeMitraRow(mitraRes.rows[0])
        };
      });
    }

    memoryStore.mitra.push(clone(mitra));
    memoryStore.users.push(clone(user));
    return { user: clone(user), mitra: clone(mitra) };
  },

  // --- MITRA ---
  async listMitra() {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.mitra ORDER BY id ASC');
      return res.rows.map(normalizeMitraRow);
    }
    return clone(memoryStore.mitra);
  },

  async getMitraById(mitraId) {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.mitra WHERE id = $1 LIMIT 1', [mitraId]);
      return res.rows[0] ? normalizeMitraRow(res.rows[0]) : null;
    }
    const found = memoryStore.mitra.find((m) => m.id === mitraId);
    return found ? clone(found) : null;
  },

  async adjustMitraCredit(mitraId, deltaRp) {
    const delta = Math.round(Number(deltaRp) || 0);
    if (!mitraId || delta === 0) return this.getMitraById(mitraId);

    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.mitra
         SET credit_used_rp = GREATEST(0, credit_used_rp + $1)
         WHERE id = $2
         RETURNING *`,
        [delta, mitraId]
      );
      return res.rows[0] ? normalizeMitraRow(res.rows[0]) : null;
    }

    const idx = memoryStore.mitra.findIndex((m) => m.id === mitraId);
    if (idx === -1) return null;
    memoryStore.mitra[idx].credit_used_rp = Math.max(
      0,
      Math.round(Number(memoryStore.mitra[idx].credit_used_rp || 0) + delta)
    );
    return clone(memoryStore.mitra[idx]);
  },

  // --- PRODUCTS ---
  async listProducts() {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.products ORDER BY id ASC');
      return res.rows.map(normalizeProductRow);
    }
    return clone(memoryStore.products);
  },

  async getProductById(productId) {
    if (isPg()) {
      const res = await pool.query(
        'SELECT * FROM public.products WHERE id = $1 OR sku = $1 LIMIT 1',
        [productId]
      );
      return res.rows[0] ? normalizeProductRow(res.rows[0]) : null;
    }
    const found = memoryStore.products.find((p) => p.id === productId || p.sku === productId);
    return found ? clone(found) : null;
  },

  async adjustProductStock(productId, deltaKg) {
    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.products
         SET cold_storage_stock_kg = GREATEST(0, ROUND((cold_storage_stock_kg + $1)::numeric, 2)),
             updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [Number(deltaKg), productId]
      );
      return res.rows[0] ? normalizeProductRow(res.rows[0]) : null;
    }

    const idx = memoryStore.products.findIndex((p) => p.id === productId);
    if (idx === -1) return null;
    const next = Math.max(0, round2(Number(memoryStore.products[idx].cold_storage_stock_kg) + Number(deltaKg)));
    memoryStore.products[idx].cold_storage_stock_kg = next;
    return clone(memoryStore.products[idx]);
  },

  // --- CONTRACTS ---
  async listContracts({ mitraId = null } = {}) {
    if (isPg()) {
      const params = [];
      let whereClause = '';
      if (mitraId) {
        params.push(mitraId);
        whereClause = 'WHERE c.mitra_id = $1';
      }
      const res = await pool.query(
        `SELECT c.*, m.name AS mitra_name, p.sku, p.name AS product_name
         FROM public.contracts c
         LEFT JOIN public.mitra m ON m.id = c.mitra_id
         LEFT JOIN public.products p ON p.id = c.product_id
         ${whereClause}
         ORDER BY c.created_at DESC`,
        params
      );
      return res.rows.map(normalizeContractRow);
    }

    let items = clone(memoryStore.contracts);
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
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.contracts (
           id, mitra_id, product_id, locked_price_rp, spot_price_rp,
           quota_kg, used_kg, duration_months, valid_until, status, topup_requested, approved_by_name
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING *`,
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
          Boolean(contract.topup_requested),
          contract.approved_by || null
        ]
      );
      return {
        ...normalizeContractRow(res.rows[0]),
        mitra_name: contract.mitra_name,
        sku: contract.sku,
        product_name: contract.product_name
      };
    }

    memoryStore.contracts.unshift(clone(contract));
    return clone(contract);
  },

  async updateContractUsage(contractId, addedKg) {
    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.contracts
         SET used_kg = LEAST(quota_kg, ROUND((used_kg + $1)::numeric, 2)),
             topup_requested = CASE
               WHEN quota_kg > 0 AND (LEAST(quota_kg, ROUND((used_kg + $1)::numeric, 2)) / quota_kg) >= 0.8 THEN TRUE
               ELSE topup_requested
             END
         WHERE id = $2
         RETURNING *`,
        [Number(addedKg), contractId]
      );
      return res.rows[0] ? normalizeContractRow(res.rows[0]) : null;
    }

    const idx = memoryStore.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return null;
    const c = memoryStore.contracts[idx];
    c.used_kg = Math.min(c.quota_kg, round2(Number(c.used_kg) + Number(addedKg)));
    if (c.quota_kg > 0 && c.used_kg / c.quota_kg >= 0.8) {
      c.topup_requested = true;
    }
    return clone(c);
  },

  async requestContractTopup(contractId) {
    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.contracts
         SET topup_requested = TRUE, status = 'TOPUP_REQUESTED'
         WHERE id = $1
         RETURNING *`,
        [contractId]
      );
      return res.rows[0] ? normalizeContractRow(res.rows[0]) : null;
    }

    const idx = memoryStore.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return null;
    memoryStore.contracts[idx].topup_requested = true;
    memoryStore.contracts[idx].status = 'TOPUP_REQUESTED';
    return clone(memoryStore.contracts[idx]);
  },

  async approveContractTopup(contractId, topupKg) {
    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.contracts
         SET quota_kg = ROUND((quota_kg + $1)::numeric, 2),
             topup_requested = FALSE,
             status = 'ACTIVE'
         WHERE id = $2
         RETURNING *`,
        [Number(topupKg), contractId]
      );
      return res.rows[0] ? normalizeContractRow(res.rows[0]) : null;
    }

    const idx = memoryStore.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return null;
    memoryStore.contracts[idx].quota_kg = round2(Number(memoryStore.contracts[idx].quota_kg) + Number(topupKg));
    memoryStore.contracts[idx].topup_requested = false;
    memoryStore.contracts[idx].status = 'ACTIVE';
    return clone(memoryStore.contracts[idx]);
  },

  // --- ORDERS ---
  async listOrders({ mitraId = null } = {}) {
    if (isPg()) {
      const params = [];
      let whereClause = '';
      if (mitraId) {
        params.push(mitraId);
        whereClause = 'WHERE o.mitra_id = $1';
      }
      const res = await pool.query(
        `SELECT o.*, m.name AS mitra_name
         FROM public.orders o
         LEFT JOIN public.mitra m ON m.id = o.mitra_id
         ${whereClause}
         ORDER BY o.created_at DESC`,
        params
      );
      return res.rows.map(normalizeOrderRow);
    }

    let items = clone(memoryStore.orders);
    if (mitraId) {
      items = items.filter((o) => o.mitra_id === mitraId);
    }
    return items;
  },

  async getOrderById(orderId) {
    if (isPg()) {
      const res = await pool.query(
        `SELECT o.*, m.name AS mitra_name
         FROM public.orders o
         LEFT JOIN public.mitra m ON m.id = o.mitra_id
         WHERE o.id = $1 OR o.order_code = $1
         LIMIT 1`,
        [orderId]
      );
      return res.rows[0] ? normalizeOrderRow(res.rows[0]) : null;
    }

    const found = memoryStore.orders.find((o) => o.id === orderId || o.order_code === orderId);
    return found ? clone(found) : null;
  },

  async createOrder(order) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.orders (
           id, order_code, mitra_id, source, fulfillment_type, status,
           delivery_slot, total_net_yield_kg, actual_received_kg, total_price_rp,
           items_json, batch_code, approved_by_name, approved_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         RETURNING *`,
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
          order.approved_by || null,
          order.approved_at || new Date().toISOString()
        ]
      );
      return {
        ...normalizeOrderRow(res.rows[0]),
        mitra_name: order.mitra_name
      };
    }

    if (order.mitra_id && Number(order.total_price_rp || 0) > 0) {
      const mIdx = memoryStore.mitra.findIndex((m) => m.id === order.mitra_id);
      if (mIdx !== -1) {
        memoryStore.mitra[mIdx].credit_used_rp = Math.round(
          Number(memoryStore.mitra[mIdx].credit_used_rp || 0) + Number(order.total_price_rp)
        );
      }
    }

    memoryStore.orders.unshift(clone(order));
    return clone(order);
  },

  async createOrderAtomic({ order, stockDeductions = [], contractUsages = [] }) {
    const groupedStock = aggregateByKey(stockDeductions, 'product_id', 'qty_kg');
    const groupedContracts = aggregateByKey(contractUsages, 'contract_id', 'added_kg');

    if (isPg()) {
      return withPgTransaction(async (client) => {
        for (const item of groupedStock) {
          const stockRes = await client.query(
            `SELECT id, name, cold_storage_stock_kg
             FROM public.products
             WHERE id = $1
             FOR UPDATE`,
            [item.product_id]
          );
          if (stockRes.rows.length === 0) {
            throw createHttpError(404, `Produk ${item.product_id} tidak ditemukan`);
          }
          const availableKg = Number(stockRes.rows[0].cold_storage_stock_kg || 0);
          if (availableKg < item.qty_kg) {
            throw createHttpError(
              409,
              `Stok Cold Storage Lampulo untuk ${stockRes.rows[0].name} tidak mencukupi (tersedia ${availableKg} kg).`
            );
          }
        }

        for (const item of groupedStock) {
          await client.query(
            `UPDATE public.products
             SET cold_storage_stock_kg = ROUND((cold_storage_stock_kg - $1)::numeric, 2),
                 updated_at = NOW()
             WHERE id = $2`,
            [item.qty_kg, item.product_id]
          );
        }

        for (const usage of groupedContracts) {
          await client.query(
            `UPDATE public.contracts
             SET used_kg = LEAST(quota_kg, ROUND((used_kg + $1)::numeric, 2)),
                 topup_requested = CASE
                   WHEN quota_kg > 0 AND (LEAST(quota_kg, ROUND((used_kg + $1)::numeric, 2)) / quota_kg) >= 0.8 THEN TRUE
                   ELSE topup_requested
                 END
             WHERE id = $2`,
            [usage.added_kg, usage.contract_id]
          );
        }

        if (order.mitra_id && Number(order.total_price_rp || 0) > 0) {
          await client.query(
            `UPDATE public.mitra
             SET credit_used_rp = credit_used_rp + $1
             WHERE id = $2`,
            [Math.round(Number(order.total_price_rp)), order.mitra_id]
          );
        }

        const orderRes = await client.query(
          `INSERT INTO public.orders (
             id, order_code, mitra_id, source, fulfillment_type, status,
             delivery_slot, total_net_yield_kg, actual_received_kg, total_price_rp,
             items_json, batch_code, approved_by_name, approved_at
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
           RETURNING *`,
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
            order.approved_by || null,
            order.approved_at || new Date().toISOString()
          ]
        );

        return {
          ...normalizeOrderRow(orderRes.rows[0]),
          mitra_name: order.mitra_name
        };
      });
    }

    // Mode memory: validasi seluruh item dan kecukupan stok dulu sebelum mutasi apa pun
    const productIndexes = [];
    for (const item of groupedStock) {
      const idx = memoryStore.products.findIndex((p) => p.id === item.product_id);
      if (idx === -1) {
        throw createHttpError(404, `Produk ${item.product_id} tidak ditemukan`);
      }
      const product = memoryStore.products[idx];
      if (Number(product.cold_storage_stock_kg) < item.qty_kg) {
        throw createHttpError(
          409,
          `Stok Cold Storage Lampulo untuk ${product.name} tidak mencukupi (tersedia ${product.cold_storage_stock_kg} kg).`
        );
      }
      productIndexes.push({ idx, qty_kg: item.qty_kg });
    }

    const contractIndexes = [];
    for (const usage of groupedContracts) {
      const idx = memoryStore.contracts.findIndex((c) => c.id === usage.contract_id);
      if (idx !== -1) {
        contractIndexes.push({ idx, added_kg: usage.added_kg });
      }
    }

    // Semua validasi lulus: terapkan seluruh mutasi secara sinkron
    for (const entry of productIndexes) {
      const current = Number(memoryStore.products[entry.idx].cold_storage_stock_kg);
      memoryStore.products[entry.idx].cold_storage_stock_kg = Math.max(0, round2(current - entry.qty_kg));
    }

    for (const entry of contractIndexes) {
      const c = memoryStore.contracts[entry.idx];
      c.used_kg = Math.min(c.quota_kg, round2(Number(c.used_kg) + entry.added_kg));
      if (c.quota_kg > 0 && c.used_kg / c.quota_kg >= 0.8) {
        c.topup_requested = true;
      }
    }

    if (order.mitra_id && Number(order.total_price_rp || 0) > 0) {
      const mIdx = memoryStore.mitra.findIndex((m) => m.id === order.mitra_id);
      if (mIdx !== -1) {
        memoryStore.mitra[mIdx].credit_used_rp = Math.round(
          Number(memoryStore.mitra[mIdx].credit_used_rp || 0) + Number(order.total_price_rp)
        );
      }
    }

    memoryStore.orders.unshift(clone(order));
    return clone(order);
  },

  async updateOrderStatus(orderId, { status, actual_received_kg, complaint_category, complaint_notes }) {
    const normalizedReceived =
      actual_received_kg !== undefined && actual_received_kg !== null ? Number(actual_received_kg) : null;
    const normalizedCategory =
      typeof complaint_category === 'string' && complaint_category.trim() ? complaint_category.trim() : null;
    const normalizedNotes =
      typeof complaint_notes === 'string' && complaint_notes.trim() ? complaint_notes.trim() : null;

    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.orders
         SET status = $1,
             actual_received_kg = COALESCE($2::numeric, actual_received_kg),
             complaint_category = COALESCE($3, complaint_category),
             complaint_notes = COALESCE($4, complaint_notes),
             items_json = CASE
               WHEN $2::numeric IS NOT NULL AND jsonb_array_length(items_json) = 1
                 THEN jsonb_set(items_json, '{0,actual_received_kg}', to_jsonb($2::numeric), true)
               ELSE items_json
             END
         WHERE id = $5 OR order_code = $5
         RETURNING *`,
        [status, normalizedReceived, normalizedCategory, normalizedNotes, orderId]
      );
      return res.rows[0] ? normalizeOrderRow(res.rows[0]) : null;
    }

    const idx = memoryStore.orders.findIndex((o) => o.id === orderId || o.order_code === orderId);
    if (idx === -1) return null;
    memoryStore.orders[idx].status = status;
    if (normalizedReceived !== null) {
      memoryStore.orders[idx].actual_received_kg = normalizedReceived;
      if (Array.isArray(memoryStore.orders[idx].items) && memoryStore.orders[idx].items.length === 1) {
        memoryStore.orders[idx].items[0].actual_received_kg = normalizedReceived;
      }
    }
    if (normalizedCategory !== null) {
      memoryStore.orders[idx].complaint_category = normalizedCategory;
    }
    if (normalizedNotes !== null) {
      memoryStore.orders[idx].complaint_notes = normalizedNotes;
    }
    return clone(memoryStore.orders[idx]);
  },

  async cancelOrderAtomic(orderId) {
    if (isPg()) {
      return withPgTransaction(async (client) => {
        if (order.mitra_id && Number(order.total_price_rp || 0) > 0) {
          await client.query(
            `UPDATE public.mitra
             SET credit_used_rp = credit_used_rp + $1
             WHERE id = $2`,
            [Math.round(Number(order.total_price_rp)), order.mitra_id]
          );
        }

        const orderRes = await client.query(
          `SELECT * FROM public.orders WHERE id = $1 OR order_code = $1 FOR UPDATE`,
          [orderId]
        );
        if (orderRes.rows.length === 0) return null;
        const order = normalizeOrderRow(orderRes.rows[0]);

        for (const item of order.items || []) {
          const productId = item.product_id;
          const qtyKg = Number(item.qty_kg || 0);
          if (productId && qtyKg > 0) {
            await client.query(
              `UPDATE public.products
               SET cold_storage_stock_kg = ROUND((cold_storage_stock_kg + $1)::numeric, 2),
                   updated_at = NOW()
               WHERE id = $2`,
              [qtyKg, productId]
            );
          }

          const lockedQty = Number(item.locked_qty_kg ?? (item.used_price_lock ? item.qty_kg : 0));
          if (productId && lockedQty > 0) {
            await client.query(
              `UPDATE public.contracts
               SET used_kg = GREATEST(0, ROUND((used_kg - $1)::numeric, 2))
               WHERE id = (
                 SELECT id FROM public.contracts
                 WHERE mitra_id = $2 AND product_id = $3 AND status IN ('ACTIVE', 'TOPUP_REQUESTED')
                 ORDER BY created_at DESC
                 LIMIT 1
               )`,
              [lockedQty, order.mitra_id, productId]
            );
          }
        }

        if (order.mitra_id && Number(order.total_price_rp || 0) > 0) {
          await client.query(
            `UPDATE public.mitra
             SET credit_used_rp = GREATEST(0, credit_used_rp - $1)
             WHERE id = $2`,
            [Math.round(Number(order.total_price_rp)), order.mitra_id]
          );
        }

        const updatedRes = await client.query(
          `UPDATE public.orders SET status = 'CANCELLED' WHERE id = $1 RETURNING *`,
          [order.id]
        );
        return normalizeOrderRow(updatedRes.rows[0]);
      });
    }

    const idx = memoryStore.orders.findIndex((o) => o.id === orderId || o.order_code === orderId);
    if (idx === -1) return null;
    const order = memoryStore.orders[idx];

    for (const item of order.items || []) {
      const productId = item.product_id;
      const qtyKg = Number(item.qty_kg || 0);
      if (productId && qtyKg > 0) {
        const pIdx = memoryStore.products.findIndex((p) => p.id === productId);
        if (pIdx !== -1) {
          memoryStore.products[pIdx].cold_storage_stock_kg = round2(
            Number(memoryStore.products[pIdx].cold_storage_stock_kg) + qtyKg
          );
        }
      }

      const lockedQty = Number(item.locked_qty_kg ?? (item.used_price_lock ? item.qty_kg : 0));
      if (productId && lockedQty > 0) {
        const cIdx = memoryStore.contracts.findIndex(
          (c) =>
            c.mitra_id === order.mitra_id &&
            c.product_id === productId &&
            (c.status === 'ACTIVE' || c.status === 'TOPUP_REQUESTED')
        );
        if (cIdx !== -1) {
          memoryStore.contracts[cIdx].used_kg = Math.max(
            0,
            round2(Number(memoryStore.contracts[cIdx].used_kg) - lockedQty)
          );
        }
      }
    }

    if (order.mitra_id && Number(order.total_price_rp || 0) > 0) {
      const mIdx = memoryStore.mitra.findIndex((m) => m.id === order.mitra_id);
      if (mIdx !== -1) {
        memoryStore.mitra[mIdx].credit_used_rp = Math.max(
          0,
          Math.round(Number(memoryStore.mitra[mIdx].credit_used_rp || 0) - Number(order.total_price_rp))
        );
      }
    }

    order.status = 'CANCELLED';
    return clone(order);
  },

  // --- INVOICES ---
  async listInvoices({ mitraId = null } = {}) {
    if (isPg()) {
      const params = [];
      let whereClause = '';
      if (mitraId) {
        params.push(mitraId);
        whereClause = 'WHERE i.mitra_id = $1';
      }
      const res = await pool.query(
        `SELECT i.*, m.name AS mitra_name, o.order_code
         FROM public.invoices i
         LEFT JOIN public.mitra m ON m.id = i.mitra_id
         LEFT JOIN public.orders o ON o.id = i.order_id
         ${whereClause}
         ORDER BY i.created_at DESC`,
        params
      );
      return res.rows.map(normalizeInvoiceRow);
    }

    let items = clone(memoryStore.invoices);
    if (mitraId) {
      items = items.filter((i) => i.mitra_id === mitraId);
    }
    return items;
  },

  async getInvoiceById(invoiceId) {
    if (isPg()) {
      const res = await pool.query(
        `SELECT i.*, m.name AS mitra_name, o.order_code
         FROM public.invoices i
         LEFT JOIN public.mitra m ON m.id = i.mitra_id
         LEFT JOIN public.orders o ON o.id = i.order_id
         WHERE i.id = $1 OR i.invoice_code = $1
         LIMIT 1`,
        [invoiceId]
      );
      return res.rows[0] ? normalizeInvoiceRow(res.rows[0]) : null;
    }

    const found = memoryStore.invoices.find((i) => i.id === invoiceId || i.invoice_code === invoiceId);
    return found ? clone(found) : null;
  },

  async getInvoiceByOrderId(orderId) {
    if (isPg()) {
      const res = await pool.query(
        `SELECT i.*, m.name AS mitra_name, o.order_code
         FROM public.invoices i
         LEFT JOIN public.mitra m ON m.id = i.mitra_id
         LEFT JOIN public.orders o ON o.id = i.order_id
         WHERE i.order_id = $1 OR o.order_code = $1
         LIMIT 1`,
        [orderId]
      );
      return res.rows[0] ? normalizeInvoiceRow(res.rows[0]) : null;
    }

    const found = memoryStore.invoices.find((i) => i.order_id === orderId || i.order_code === orderId);
    return found ? clone(found) : null;
  },

  async upsertInvoice(invoice) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.invoices (
           id, invoice_code, order_id, mitra_id, tax_regime,
           subtotal_rp, tax_rp, total_rp, payment_status, payment_method,
           due_date, audit_checklist_json, eskalasi_cfo, verified_by_cfo_name, verified_at, paid_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
         ON CONFLICT (id) DO UPDATE SET
           subtotal_rp = EXCLUDED.subtotal_rp,
           tax_rp = EXCLUDED.tax_rp,
           total_rp = EXCLUDED.total_rp,
           payment_status = EXCLUDED.payment_status,
           payment_method = EXCLUDED.payment_method,
           audit_checklist_json = EXCLUDED.audit_checklist_json,
           eskalasi_cfo = EXCLUDED.eskalasi_cfo,
           verified_by_cfo_name = COALESCE(EXCLUDED.verified_by_cfo_name, public.invoices.verified_by_cfo_name),
           verified_at = EXCLUDED.verified_at,
           paid_at = EXCLUDED.paid_at
         RETURNING *`,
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
          Boolean(invoice.eskalasi_cfo),
          invoice.verified_by_cfo || null,
          invoice.verified_at || null,
          invoice.paid_at || null
        ]
      );
      return {
        ...normalizeInvoiceRow(res.rows[0]),
        mitra_name: invoice.mitra_name,
        order_code: invoice.order_code
      };
    }

    const idx = memoryStore.invoices.findIndex((i) => i.id === invoice.id || i.invoice_code === invoice.invoice_code);
    if (idx >= 0) {
      memoryStore.invoices[idx] = clone(invoice);
    } else {
      memoryStore.invoices.unshift(clone(invoice));
    }
    return clone(invoice);
  },

  // --- COLD CHAIN LOGS ---
  async listColdChainLogs() {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.cold_chain_logs ORDER BY logged_at DESC');
      return res.rows.map(normalizeColdChainRow);
    }
    return clone(memoryStore.cold_chain_logs);
  },

  async createColdChainLog(log) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.cold_chain_logs (
           id, unit_name, mode, temperature_c, threshold_min_c, threshold_max_c,
           is_anomaly, ice_gel_verified, handover_verified, order_id, batch_code, notes, verified_by_name, logged_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         RETURNING *`,
        [
          log.id,
          log.unit_name,
          log.mode,
          log.temperature_c,
          log.threshold_min_c,
          log.threshold_max_c,
          Boolean(log.is_anomaly),
          Boolean(log.ice_gel_verified),
          Boolean(log.handover_verified),
          log.order_id || null,
          log.batch_code || null,
          log.notes || '',
          log.verified_by || null,
          log.logged_at
        ]
      );
      return normalizeColdChainRow(res.rows[0]);
    }

    memoryStore.cold_chain_logs.unshift(clone(log));
    return clone(log);
  },

  // --- INBOUND & WASTE LOGS ---
  async listInboundBatches() {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.inbound_batches ORDER BY received_at DESC');
      return res.rows.map(normalizeInboundRow);
    }
    return clone(memoryStore.inbound_batches);
  },

  async createInboundBatch(batch) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.inbound_batches (
           id, batch_code, source_tpi, fish_type, raw_weight_kg, net_fillet_kg,
           actual_yield_pct, sni_organoleptic_score, storage_mode, qc_status, received_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING *`,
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
      );
      return normalizeInboundRow(res.rows[0]);
    }

    memoryStore.inbound_batches.unshift(clone(batch));
    return clone(batch);
  },

  async createInboundBatchWithRestock({ batch, fishType, storageMode, addedKg }) {
    const qtyToAdd = round2(Number(addedKg || 0));

    if (isPg()) {
      return withPgTransaction(async (client) => {
        const batchRes = await client.query(
          `INSERT INTO public.inbound_batches (
             id, batch_code, source_tpi, fish_type, raw_weight_kg, net_fillet_kg,
             actual_yield_pct, sni_organoleptic_score, storage_mode, qc_status, received_at
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           RETURNING *`,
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
        );

        let updatedProduct = null;
        if (qtyToAdd > 0) {
          const prodRes = await client.query(
            `UPDATE public.products
             SET cold_storage_stock_kg = ROUND((cold_storage_stock_kg + $1)::numeric, 2),
                 updated_at = NOW()
             WHERE id = (
               SELECT id FROM public.products
               WHERE fish_type = $2 AND category = $3
               ORDER BY id ASC
               LIMIT 1
             )
             RETURNING *`,
            [qtyToAdd, fishType, storageMode]
          );
          if (prodRes.rows[0]) {
            updatedProduct = normalizeProductRow(prodRes.rows[0]);
          }
        }

        return {
          batch: normalizeInboundRow(batchRes.rows[0]),
          updatedProduct
        };
      });
    }

    memoryStore.inbound_batches.unshift(clone(batch));
    let updatedProduct = null;
    if (qtyToAdd > 0) {
      const pIdx = memoryStore.products.findIndex(
        (p) => p.fish_type === fishType && p.category === storageMode
      );
      if (pIdx !== -1) {
        memoryStore.products[pIdx].cold_storage_stock_kg = round2(
          Number(memoryStore.products[pIdx].cold_storage_stock_kg) + qtyToAdd
        );
        updatedProduct = clone(memoryStore.products[pIdx]);
      }
    }

    return {
      batch: clone(batch),
      updatedProduct
    };
  },

  async listWasteLogs() {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.waste_monetization_logs ORDER BY logged_at DESC');
      return res.rows.map(normalizeWasteRow);
    }
    return clone(memoryStore.waste_monetization_logs);
  },

  async createWasteLog(waste) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.waste_monetization_logs (
           id, batch_code, waste_weight_kg, buyer_partner, revenue_rp, logged_at
         )
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING *`,
        [
          waste.id,
          waste.batch_code,
          waste.waste_weight_kg,
          waste.buyer_partner,
          waste.revenue_rp,
          waste.logged_at
        ]
      );
      return normalizeWasteRow(res.rows[0]);
    }

    memoryStore.waste_monetization_logs.unshift(clone(waste));
    return clone(waste);
  },

  // --- AGENT RUNS (APPEND-ONLY AUDIT TRAIL) ---
  async listAgentRuns({ agentName = null, hitlStatus = null, mitraId = null } = {}) {
    if (isPg()) {
      const clauses = [];
      const params = [];
      if (agentName) {
        params.push(agentName);
        clauses.push(`agent_name = $${params.length}`);
      }
      if (hitlStatus) {
        params.push(hitlStatus);
        clauses.push(`hitl_status = $${params.length}`);
      }
      if (mitraId) {
        params.push(mitraId);
        clauses.push(`mitra_id = $${params.length}`);
      }
      const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const res = await pool.query(
        `SELECT * FROM public.agent_runs ${whereClause} ORDER BY created_at DESC`,
        params
      );
      return res.rows;
    }

    let runs = clone(memoryStore.agent_runs);
    if (agentName) runs = runs.filter((r) => r.agent_name === agentName);
    if (hitlStatus) runs = runs.filter((r) => r.hitl_status === hitlStatus);
    if (mitraId) runs = runs.filter((r) => r.mitra_id === mitraId);
    return runs;
  },

  async getAgentRunById(runId) {
    if (isPg()) {
      const res = await pool.query('SELECT * FROM public.agent_runs WHERE id = $1 LIMIT 1', [runId]);
      return res.rows[0] || null;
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

  async createAgentRun(run) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.agent_runs (
           id, correlation_id, agent_name, trigger_event, mitra_id, order_id,
           execution_mode, input_snapshot_json, payload_json, execution_steps_json,
           guardrail_verified, hitl_status, created_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         RETURNING *`,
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
          Boolean(run.guardrail_verified),
          run.hitl_status,
          run.created_at
        ]
      );
      return res.rows[0];
    }

    memoryStore.agent_runs.unshift(clone(run));
    return clone(run);
  },

  async updateAgentRunHitl(runId, { hitl_status, reviewed_by_name, reviewed_at, review_notes, payload_json }) {
    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.agent_runs
         SET hitl_status = $1,
             reviewed_by_name = $2,
             reviewed_at = $3,
             review_notes = $4,
             payload_json = COALESCE($5::jsonb, payload_json)
         WHERE id = $6
         RETURNING *`,
        [
          hitl_status,
          reviewed_by_name,
          reviewed_at,
          review_notes,
          payload_json ? JSON.stringify(payload_json) : null,
          runId
        ]
      );
      return res.rows[0] || null;
    }

    const idx = memoryStore.agent_runs.findIndex((r) => r.id === runId);
    if (idx === -1) return null;
    memoryStore.agent_runs[idx].hitl_status = hitl_status;
    memoryStore.agent_runs[idx].reviewed_by_name = reviewed_by_name;
    memoryStore.agent_runs[idx].reviewed_at = reviewed_at;
    memoryStore.agent_runs[idx].review_notes = review_notes;
    if (payload_json) {
      memoryStore.agent_runs[idx].payload_json = clone(payload_json);
    }
    return clone(memoryStore.agent_runs[idx]);
  },

  // --- ESCALATION TICKETS (AGEN 4 -> ADMIN MANUSIA) ---
  async listEscalationTickets({ mitraId = null } = {}) {
    if (isPg()) {
      const params = [];
      let whereClause = '';
      if (mitraId) {
        params.push(mitraId);
        whereClause = 'WHERE mitra_id = $1';
      }
      const res = await pool.query(
        `SELECT * FROM public.escalation_tickets ${whereClause} ORDER BY created_at DESC`,
        params
      );
      return res.rows;
    }

    let items = clone(memoryStore.escalation_tickets);
    if (mitraId) {
      items = items.filter((t) => t.mitra_id === mitraId);
    }
    return items;
  },

  async createEscalationTicket(ticket) {
    if (isPg()) {
      const res = await pool.query(
        `INSERT INTO public.escalation_tickets (
           id, user_id, user_name, user_role, mitra_id, current_page,
           question, reason, summary, whatsapp_url, status, created_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING *`,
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
      );
      return res.rows[0];
    }

    memoryStore.escalation_tickets.unshift(clone(ticket));
    return clone(ticket);
  },

  async resolveEscalationTicket(ticketId, resolvedBy) {
    if (isPg()) {
      const res = await pool.query(
        `UPDATE public.escalation_tickets
         SET status = 'RESOLVED',
             resolved_by = $1,
             resolved_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [resolvedBy, ticketId]
      );
      return res.rows[0] || null;
    }

    const idx = memoryStore.escalation_tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) return null;
    memoryStore.escalation_tickets[idx].status = 'RESOLVED';
    memoryStore.escalation_tickets[idx].resolved_by = resolvedBy;
    memoryStore.escalation_tickets[idx].resolved_at = new Date().toISOString();
    return clone(memoryStore.escalation_tickets[idx]);
  }
};

module.exports = {
  initDB,
  getMode,
  getPool,
  repo,
  resetMemoryStore
};
