#!/usr/bin/env node
/**
 * SIREE - Idempotent PostgreSQL / Supabase Seed Script
 * Mengisi data awal mitra, produk, kontrak, dan 4 akun operasional (public.app_users)
 * dari src/db/seedBandaAceh.js dengan ON CONFLICT DO NOTHING.
 */

const { initDB, getPool } = require('../src/db/database');
const {
  SEED_MITRA,
  SEED_PRODUCTS,
  SEED_CONTRACTS,
  buildSeedUsers
} = require('../src/db/seedBandaAceh');

async function runSeed() {
  const { mode } = await initDB();
  const pool = getPool();

  if (mode !== 'postgres' || !pool) {
    console.error('[Siree Seed] DATABASE_URL tidak aktif atau PostgreSQL tidak terjangkau. Seed dibatalkan.');
    process.exitCode = 1;
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const m of SEED_MITRA) {
      await client.query(
        `INSERT INTO public.mitra (
           id, name, type, address, district, pic_name, whatsapp, npwp,
           credit_verified, top_days, credit_limit_rp, credit_used_rp, status, lat, lng
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (id) DO NOTHING`,
        [
          m.id,
          m.name,
          m.type,
          m.address,
          m.district,
          m.pic_name,
          m.whatsapp,
          m.npwp || null,
          Boolean(m.credit_verified),
          Number(m.top_days || 0),
          Number(m.credit_limit_rp || 50000000),
          Number(m.credit_used_rp || 0),
          m.status || 'AKTIF',
          m.lat ?? null,
          m.lng ?? null
        ]
      );
    }

    for (const p of SEED_PRODUCTS) {
      await client.query(
        `INSERT INTO public.products (
           id, sku, name, fish_type, category, cut_spec, pack_weight_kg,
           catalog_price_rp, price_lock_rp, cold_storage_stock_kg, sni_score,
           net_yield_ratio, img_whole, img_fillet, description
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (id) DO NOTHING`,
        [
          p.id,
          p.sku,
          p.name,
          p.fish_type,
          p.category,
          p.cut_spec,
          p.pack_weight_kg,
          p.catalog_price_rp,
          p.price_lock_rp,
          p.cold_storage_stock_kg,
          p.sni_score,
          p.net_yield_ratio,
          p.img_whole,
          p.img_fillet,
          p.description || ''
        ]
      );
    }

    for (const c of SEED_CONTRACTS) {
      await client.query(
        `INSERT INTO public.contracts (
           id, mitra_id, product_id, locked_price_rp, spot_price_rp,
           quota_kg, used_kg, duration_months, valid_until, status, topup_requested
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (id) DO NOTHING`,
        [
          c.id,
          c.mitra_id,
          c.product_id,
          c.locked_price_rp,
          c.spot_price_rp,
          c.quota_kg,
          c.used_kg,
          c.duration_months,
          c.valid_until,
          c.status,
          Boolean(c.topup_requested)
        ]
      );
    }

    const users = buildSeedUsers();
    for (const u of users) {
      await client.query(
        `INSERT INTO public.app_users (
           id, email, password_hash, full_name, role, mitra_id, mitra_name, phone
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (email) DO NOTHING`,
        [
          u.id,
          u.email.toLowerCase(),
          u.password_hash,
          u.full_name,
          u.role,
          u.mitra_id || null,
          u.mitra_name || null,
          u.phone || null
        ]
      );
    }

    await client.query('COMMIT');
    console.log(
      `[Siree Seed] Berhasil menyinkronkan ${SEED_MITRA.length} mitra, ${SEED_PRODUCTS.length} produk, ${SEED_CONTRACTS.length} kontrak, dan ${users.length} akun operasional ke PostgreSQL.`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Siree Seed] Gagal menjalankan seed PostgreSQL:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed();
