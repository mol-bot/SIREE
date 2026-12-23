const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

let dbInitialized = false;

async function initDB() {
  if (dbInitialized) return pool;

  console.log('🔄 Connecting to PostgreSQL database...');
  try {
    // 1. Products Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT,
        sku TEXT,
        weight TEXT,
        standard_price INTEGER,
        locked_price INTEGER,
        has_lock INTEGER,
        category TEXT,
        img TEXT,
        img_whole TEXT,
        img_fillet TEXT,
        badge TEXT,
        description TEXT,
        stock_kg INTEGER DEFAULT 500
      )
    `);

    // 2. Contracts Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS contracts (
        id TEXT PRIMARY KEY,
        restaurant_name TEXT,
        fish_name TEXT,
        sku TEXT,
        locked_price INTEGER,
        spot_price INTEGER,
        total_quota INTEGER,
        used_quota INTEGER,
        valid_until TEXT,
        duration_months INTEGER DEFAULT 3,
        status TEXT,
        topup_requested INTEGER DEFAULT 0
      )
    `);

    // 3. Orders Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        restaurant_name TEXT,
        date TEXT,
        items_summary TEXT,
        total_weight INTEGER,
        total_amount INTEGER,
        delivery_schedule TEXT,
        status TEXT,
        status_class TEXT,
        logistics_status TEXT DEFAULT '⏳ Menunggu Konfirmasi'
      )
    `);

    // 4. Invoices Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        order_ref TEXT,
        kitchen_destination TEXT,
        total_amount INTEGER,
        date_issued TEXT,
        due_date TEXT,
        status TEXT,
        status_class TEXT,
        payment_method TEXT DEFAULT 'Belum Dibayar'
      )
    `);

    // 5. ESG Sustainability Reports Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS esg_reports (
        id SERIAL PRIMARY KEY,
        fish_waste_saved_kg INTEGER,
        co2_reduced_tons REAL,
        water_saved_liters INTEGER,
        vacuum_packs_recycled_pct INTEGER
      )
    `);

    // 6. Partner Restaurants Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS restaurants (
        id TEXT PRIMARY KEY,
        name TEXT,
        chef_name TEXT,
        address TEXT,
        contact TEXT,
        credit_limit INTEGER,
        credit_used INTEGER,
        status TEXT,
        last_order_date TEXT
      )
    `);

    // 7. Users Authentication Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE,
        password TEXT,
        name TEXT,
        role TEXT,
        restaurant_name TEXT,
        phone TEXT,
        security_level TEXT DEFAULT '256-Bit SSL Enkripsi & 2FA Aktif'
      )
    `);

    // Seed Data if empty
    const res = await pool.query("SELECT COUNT(*) as count FROM products");
    if (parseInt(res.rows[0].count) === 0) {
      await seedData();
    } else {
      const userRes = await pool.query("SELECT COUNT(*) as count FROM users");
      if (parseInt(userRes.rows[0].count) === 0) {
        await seedUsers();
      }
    }

    dbInitialized = true;
    console.log('✅ Connected and initialized PostgreSQL database.');
    return pool;
  } catch (err) {
    console.error('❌ Failed to initialize database:', err);
    throw err;
  }
}

async function seedUsers() {
  console.log('🔐 Seeding secure authentication users...');
  
  const users = [
    { id: 'USR-ADMIN-1', email: 'admin@naviwave.id', pass: 'AdminNaviWave#2026!', name: 'Tim Logistik & CS Pusat', role: 'admin', rest: 'Gudang Cold Storage Muara Baru', phone: '0811-8829-000', sec: 'VIP CS Admin (Full Control)' },
    { id: 'USR-CHEF-1', email: 'chef@grandhyatt.id', pass: 'ChefJuna#2026!', name: 'Chef Juna Rorimpandey', role: 'chef', rest: 'Grand Hyatt Hotel & Restaurants', phone: '0811-8829-102', sec: 'Executive Chef & Procurement Officer' }
  ];

  for (const u of users) {
    await pool.query(
      `INSERT INTO users (id, email, password, name, role, restaurant_name, phone, security_level) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (email) DO NOTHING`,
      [u.id, u.email, u.pass, u.name, u.role, u.rest, u.phone, u.sec]
    );
  }
}

async function seedData() {
  console.log('🌱 Seeding dummy records across all features (Products, Contracts, Orders, Invoices, Restaurants)...');
  
  await seedUsers();

  const products = [
    {
      id: 'tongkol',
      name: 'Ikan Tongkol (Mackerel Tuna)',
      sku: 'SKU-TGL-01',
      weight: '10 kg / Master Box (10 x 1kg)',
      standard_price: 65000,
      locked_price: 48000,
      has_lock: 1,
      category: 'pelagic',
      img: './assets/tongkol_fillet.png',
      img_whole: './assets/tongkol_utuh.png',
      img_fillet: './assets/tongkol_fillet.png',
      badge: 'HARGA KUNCI -26%',
      description: 'Ikan tongkol tangkapan segar perairan Nusantara. Tekstur daging padat dan kaya protein, tersedia utuh segar (IQF) atau fillet bersih tanpa duri.',
      stock_kg: 850
    },
    {
      id: 'kakap',
      name: 'Ikan Kakap Merah (Red Snapper)',
      sku: 'SKU-SNP-02',
      weight: '5 kg / Kemasan Vakum',
      standard_price: 138000,
      locked_price: 110000,
      has_lock: 1,
      category: 'reef',
      img: './assets/kakap_fillet.png',
      img_whole: './assets/kakap_utuh.png',
      img_fillet: './assets/kakap_fillet.png',
      badge: 'HARGA KUNCI -20%',
      description: 'Kakap merah tangkapan liar laut dalam. Kualitas premium dengan daging putih kenyal dan manis, sempurna untuk bakar, soup, atau pan-seared.',
      stock_kg: 450
    },
    {
      id: 'tenggiri',
      name: 'Ikan Tenggiri (Spanish Mackerel)',
      sku: 'SKU-TGR-03',
      weight: '5 kg / Master Box',
      standard_price: 115000,
      locked_price: 92000,
      has_lock: 1,
      category: 'pelagic',
      img: './assets/tenggiri_fillet.png',
      img_whole: './assets/tenggiri_utuh.png',
      img_fillet: './assets/tenggiri_fillet.png',
      badge: 'HARGA KUNCI -20%',
      description: 'Tenggiri pilihan dengan daging kenyal alami dan aroma khas. Pilihan utama restoran untuk hidangan pempek gourmet, otak-otak, dan steak panggang.',
      stock_kg: 520
    }
  ];

  for (const p of products) {
    await pool.query(
      `INSERT INTO products (id, name, sku, weight, standard_price, locked_price, has_lock, category, img, img_whole, img_fillet, badge, description, stock_kg) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) ON CONFLICT (id) DO NOTHING`,
      [p.id, p.name, p.sku, p.weight, p.standard_price, p.locked_price, p.has_lock, p.category, p.img, p.img_whole, p.img_fillet, p.badge, p.description, p.stock_kg]
    );
  }

  const contracts = [
    {
      id: 'CTR-2026-001',
      restaurant_name: 'Grand Hyatt Hotel & Restaurants',
      fish_name: 'Ikan Tongkol (Mackerel Tuna)',
      sku: 'SKU-TGL-01',
      locked_price: 48000,
      spot_price: 65000,
      total_quota: 5000,
      used_quota: 3450,
      valid_until: '31 Des 2026 (Durasi 3 Bulan)',
      duration_months: 3,
      status: 'Aktif Terproteksi',
      topup_requested: 0
    }
  ];

  for (const c of contracts) {
    await pool.query(
      `INSERT INTO contracts (id, restaurant_name, fish_name, sku, locked_price, spot_price, total_quota, used_quota, valid_until, duration_months, status, topup_requested) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT (id) DO NOTHING`,
      [c.id, c.restaurant_name, c.fish_name, c.sku, c.locked_price, c.spot_price, c.total_quota, c.used_quota, c.valid_until, c.duration_months, c.status, c.topup_requested]
    );
  }

  const orders = [
    {
      id: '#NW-8821',
      restaurant_name: 'Grand Hyatt Hotel & Restaurants',
      date: '5 Juli 2026',
      items_summary: '80kg Ikan Tongkol, 40kg Ikan Kakap Merah',
      total_weight: 120,
      total_amount: 8800000,
      delivery_schedule: 'Besok Pagi (05:00 - 06:00 WIB - Prep Pagi)',
      status: '● Sedang Dikirim Cold-Chain',
      status_class: 'pending',
      logistics_status: '🚚 Sedang Dikirim (Cold Chain)'
    }
  ];

  for (const o of orders) {
    await pool.query(
      `INSERT INTO orders (id, restaurant_name, date, items_summary, total_weight, total_amount, delivery_schedule, status, status_class, logistics_status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING`,
      [o.id, o.restaurant_name, o.date, o.items_summary, o.total_weight, o.total_amount, o.delivery_schedule, o.status, o.status_class, o.logistics_status]
    );
  }

  const invoices = [
    {
      id: 'INV-2026-0891',
      order_ref: '#NW-8821',
      kitchen_destination: 'Grand Hyatt — Main Kitchen Loading Dock B',
      total_amount: 8800000,
      date_issued: '5 Juli 2026',
      due_date: '19 Juli 2026 (Term 14 Hari)',
      status: '● Menunggu Pembayaran',
      status_class: 'pending',
      payment_method: 'Belum Dibayar'
    }
  ];

  for (const i of invoices) {
    await pool.query(
      `INSERT INTO invoices (id, order_ref, kitchen_destination, total_amount, date_issued, due_date, status, status_class, payment_method) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
      [i.id, i.order_ref, i.kitchen_destination, i.total_amount, i.date_issued, i.due_date, i.status, i.status_class, i.payment_method]
    );
  }

  const checkEsg = await pool.query("SELECT COUNT(*) FROM esg_reports");
  if (parseInt(checkEsg.rows[0].count) === 0) {
    await pool.query(
      `INSERT INTO esg_reports (fish_waste_saved_kg, co2_reduced_tons, water_saved_liters, vacuum_packs_recycled_pct) VALUES (4850, 14.2, 125000, 94)`
    );
  }

  const rests = [
    { id: 'RST-VIP-001', name: 'Grand Hyatt Hotel & Restaurants', chef: 'Chef Juna Rorimpandey', addr: 'Jalan M.H. Thamrin No.Kav. 28-30, Menteng', contact: '0811-8829-102', limit: 100000000, used: 42500000, status: 'VIP Gold Corporate', last: 'Hari Ini, 09:15 WIB' }
  ];
  for (const r of rests) {
    await pool.query(
      `INSERT INTO restaurants (id, name, chef_name, address, contact, credit_limit, credit_used, status, last_order_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
      [r.id, r.name, r.chef, r.addr, r.contact, r.limit, r.used, r.status, r.last]
    );
  }
}

module.exports = {
  getDB: () => pool,
  initDB
};
