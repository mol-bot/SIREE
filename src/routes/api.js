const express = require('express');
const router = express.Router();
const { getDB } = require('../db/database');

// ============================================================================
// 0. AUTHENTICATION & REGISTRATION ENDPOINTS (PASSWORD & ROLE RBAC)
// ============================================================================

// POST /api/auth/login
router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const pool = getDB();

  try {
    const userRes = await pool.query(`SELECT * FROM users WHERE email = $1 AND password = $2`, [email, password]);
    const users = userRes.rows;

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: '⚠️ Email atau password salah! Silakan periksa kembali kredensial Anda.' });
    }

    const user = users[0];
    res.json({
      success: true,
      message: `🎉 Berhasil masuk sebagai ${user.name} (${user.role === 'admin' ? 'Customer Service & Admin' : 'Executive Chef'})!`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        restaurant_name: user.restaurant_name,
        phone: user.phone,
        security_level: user.security_level
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/auth/register
router.post('/auth/register', async (req, res) => {
  const { restaurantName, chefName, email, phone, address, password } = req.body;
  const pool = getDB();

  try {
    const checkRes = await pool.query(`SELECT * FROM users WHERE email = $1`, [email]);
    if (checkRes.rows.length > 0) {
      return res.status(400).json({ success: false, message: '⚠️ Email sudah terdaftar di sistem NaviWave!' });
    }

    const userId = 'USR-CHEF-' + Math.floor(100 + Math.random() * 900);
    const restId = 'REST-' + Math.floor(10 + Math.random() * 90);

    await pool.query(
      `INSERT INTO users (id, email, password, name, role, restaurant_name, phone, security_level) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [userId, email, password, chefName, 'chef', restaurantName, phone, 'Executive Chef & Procurement Officer']
    );

    await pool.query(
      `INSERT INTO restaurants (id, name, chef_name, address, contact, credit_limit, credit_used, status, last_order_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [restId, restaurantName, chefName, address, `${phone} (WhatsApp Chef)`, 50000000, 0, 'Mitra VIP Aktif', 'Hari Ini']
    );

    res.json({
      success: true,
      message: `🎉 Pendaftaran akun restoran "${restaurantName}" berhasil! Selamat datang di NaviWave.`,
      user: {
        id: userId,
        name: chefName,
        email: email,
        role: 'chef',
        restaurant_name: restaurantName,
        phone: phone,
        security_level: 'Executive Chef & Procurement Officer'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// 1. CHEF / CLIENT ENDPOINTS (ROLE PELANGGAN)
// ============================================================================

// GET /api/overview
router.get('/overview', async (req, res) => {
  const pool = getDB();

  try {
    const volRes = await pool.query("SELECT SUM(total_weight) as totalVol, SUM(total_amount) as totalAmt FROM orders");
    const volData = volRes.rows[0] || { totalVol: 350, totalAmt: 34900000 };

    const contrRes = await pool.query("SELECT COUNT(*) as count FROM contracts WHERE status LIKE '%Aktif%'");
    const activeContractsCount = parseInt(contrRes.rows[0]?.count || 0) || 3;

    const savRes = await pool.query("SELECT SUM((spot_price - locked_price) * used_quota) as totalSavings FROM contracts");
    const totalSavingsRp = parseInt(savRes.rows[0]?.totalsavings || 0) || 38500000;

    const ordRes = await pool.query("SELECT * FROM orders ORDER BY id DESC LIMIT 3");
    const recentOrders = ordRes.rows;

    const prodRes = await pool.query("SELECT * FROM products");
    const products = prodRes.rows;
    
    const inventory = products.map(p => {
      const threshold = p.category === 'fillet' ? 60 : 30;
      const currentStock = parseInt(p.stock_kg) || 500;
      const predictedUsage = Math.round(threshold * 1.4);
      let statusType = 'safe';
      let statusText = '✅ Stok Dapur Aman';

      if (currentStock < threshold) {
        statusType = 'critical';
        statusText = '🚨 Kritis - Segera Restock!';
      } else if (currentStock < threshold * 2.5) {
        statusType = 'warning';
        statusText = '⚠️ Mendekati Batas Reorder';
      }

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        stock_kg: currentStock,
        reorder_threshold: threshold,
        predicted_7d_usage: predictedUsage,
        status_type: statusType,
        status_text: statusText
      };
    });

    const criticalItem = inventory.find(i => i.status_type === 'critical') || inventory.find(i => i.status_type === 'warning');
    let lowStockAlert = null;
    if (criticalItem) {
      lowStockAlert = {
        productId: criticalItem.id,
        productName: criticalItem.name,
        currentStock: criticalItem.stock_kg,
        message: `Stok dapur untuk ${criticalItem.name} diprediksi habis dalam 3 hari akibat lonjakan reservasi akhir pekan! Hindari instinct buying atau menu 86 dengan restock sekarang.`
      };
    }

    res.json({
      welcome: {
        chefName: "Chef Juna Rorimpandey",
        restaurant: "Grand Hyatt Hotel & Restaurants",
        monthlyVolumeKg: parseInt(volData.totalvol) || 350,
        activeContractsCount,
        totalSavingsRp,
        nextDelivery: "Besok Pagi (05:00 WIB - Cold Chain)"
      },
      lowStockAlert,
      inventory,
      recentOrders
    });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products
router.get('/products', async (req, res) => {
  const pool = getDB();
  try {
    const prodRes = await pool.query("SELECT * FROM products");
    const products = prodRes.rows.map(p => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      weight: p.weight,
      standardPrice: p.standard_price,
      lockedPrice: p.locked_price,
      hasLock: parseInt(p.has_lock) === 1,
      category: p.category,
      img: p.img,
      imgWhole: p.img_whole || p.img,
      imgFillet: p.img_fillet || p.img,
      badge: p.badge,
      description: p.description,
      stockKg: p.stock_kg
    }));
    res.json(products);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/contracts
router.get('/contracts', async (req, res) => {
  const pool = getDB();
  try {
    const contrRes = await pool.query("SELECT * FROM contracts");
    const contracts = contrRes.rows.map(c => ({
      id: c.id,
      restaurantName: c.restaurant_name,
      fishName: c.fish_name,
      sku: c.sku,
      lockedPrice: c.locked_price,
      spotPrice: c.spot_price,
      totalQuota: c.total_quota,
      usedQuota: c.used_quota,
      validUntil: c.valid_until,
      durationMonths: c.duration_months || 3,
      status: c.status,
      topupRequested: parseInt(c.topup_requested) === 1
    }));
    res.json(contracts);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/contracts/create
router.post('/contracts/create', async (req, res) => {
  const { fishId, durationMonths, quotaKg } = req.body;
  const pool = getDB();

  try {
    const prodRes = await pool.query(`SELECT * FROM products WHERE id = $1`, [fishId]);
    if (prodRes.rows.length === 0) return res.status(404).json({ success: false, message: 'Ikan tidak ditemukan.' });

    const prod = prodRes.rows[0];
    const contractId = 'CTR-2026-' + Math.floor(100 + Math.random() * 900);
    const validDate = durationMonths === 1 ? '31 Agustus 2026 (1 Bulan)' : durationMonths === 2 ? '30 September 2026 (2 Bulan)' : '31 Oktober 2026 (3 Bulan)';

    await pool.query(
      `INSERT INTO contracts (id, restaurant_name, fish_name, sku, locked_price, spot_price, total_quota, used_quota, valid_until, duration_months, status, topup_requested) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [contractId, 'Grand Hyatt Hotel & Restaurants', prod.name, prod.sku, prod.locked_price, prod.standard_price, quotaKg || 3000, 0, validDate, durationMonths, 'Aktif Terproteksi', 0]
    );

    res.json({ success: true, message: `🎉 Kontrak Kunci Harga baru untuk ${prod.name} selama ${durationMonths} Bulan berhasil diaktifkan!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/contracts/:id/topup
router.post('/contracts/:id/topup', async (req, res) => {
  const contractId = req.params.id;
  const pool = getDB();
  
  try {
    await pool.query(`UPDATE contracts SET topup_requested = 1, status = '⏳ Top-up Diproses CS' WHERE id = $1`, [contractId]);
    res.json({ success: true, message: `Pengajuan Top-up kuota untuk kontrak ${contractId} berhasil dikirim ke Tim CS!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/invoices
router.get('/invoices', async (req, res) => {
  const pool = getDB();
  try {
    const invRes = await pool.query(`
      SELECT i.*, o.items_summary, o.total_weight, o.restaurant_name
      FROM invoices i 
      LEFT JOIN orders o ON i.order_ref = o.id 
      ORDER BY i.id DESC
    `);
    const invoices = invRes.rows.map(i => ({
      id: i.id,
      orderRef: i.order_ref,
      kitchenDestination: i.kitchen_destination,
      totalAmount: i.total_amount,
      dateIssued: i.date_issued,
      dueDate: i.due_date,
      status: i.status,
      statusClass: i.status_class,
      paymentMethod: i.payment_method,
      itemsSummary: i.items_summary || '80kg Ikan Tongkol (Mackerel Tuna), 40kg Ikan Kakap Merah (Red Snapper)',
      totalWeight: i.total_weight || 120,
      restaurantName: i.restaurant_name || 'Grand Hyatt Hotel & Restaurants'
    }));
    res.json(invoices);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/invoices/:id/pay
router.post('/invoices/:id/pay', async (req, res) => {
  const invoiceId = req.params.id;
  const { paymentMethod } = req.body;
  const pool = getDB();

  try {
    await pool.query(`UPDATE invoices SET status = '● Lunas Terverifikasi', status_class = 'paid', payment_method = $1 WHERE id = $2`, [paymentMethod || 'QRIS GoPay / Dana', invoiceId]);
    res.json({ success: true, message: `🎉 Pembayaran faktur ${invoiceId} berhasil diverifikasi!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/esg
router.get('/esg', async (req, res) => {
  const pool = getDB();
  try {
    const esgRes = await pool.query("SELECT * FROM esg_reports LIMIT 1");
    const esg = esgRes.rows[0] || {
      fish_waste_saved_kg: 4850,
      co2_reduced_tons: 14.2,
      water_saved_liters: 125000,
      vacuum_packs_recycled_pct: 94
    };
    res.json(esg);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/orders
router.post('/orders', async (req, res) => {
  const { cartItems, deliverySchedule, totalWeight, totalAmount } = req.body;
  const pool = getDB();

  try {
    const orderId = '#NW-' + Math.floor(1000 + Math.random() * 9000);
    const invoiceId = 'INV-2026-' + Math.floor(1000 + Math.random() * 9000);
    const dateToday = '5 Juli 2026';

    const prodRes = await pool.query("SELECT id, name FROM products");
    const prodMap = {};
    prodRes.rows.forEach(p => { prodMap[p.id] = p.name; });

    const itemsSummary = Object.entries(cartItems).map(([id, qty]) => `${qty}kg ${prodMap[id] || id.toUpperCase()}`).join(', ');

    // Deduct warehouse stock
    for (const [id, qty] of Object.entries(cartItems)) {
      await pool.query(`UPDATE products SET stock_kg = stock_kg - $1 WHERE id = $2`, [qty, id]);
    }

    await pool.query(
      `INSERT INTO orders (id, restaurant_name, date, items_summary, total_weight, total_amount, delivery_schedule, status, status_class, logistics_status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, 'Grand Hyatt Hotel & Restaurants', dateToday, itemsSummary, totalWeight, totalAmount, deliverySchedule, '● Sedang Dikirim Cold-Chain', 'pending', '🚚 Sedang Dikirim (Cold Chain)']
    );

    await pool.query(
      `INSERT INTO invoices (id, order_ref, kitchen_destination, total_amount, date_issued, due_date, status, status_class, payment_method) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [invoiceId, orderId, 'Grand Hyatt — Main Kitchen Loading Dock B', totalAmount, dateToday, '19 Juli 2026 (Term 14 Hari)', '● Menunggu Pembayaran', 'pending', 'Belum Dibayar']
    );

    res.json({ success: true, message: `🚀 Pesanan suplai ${orderId} berhasil dikirim ke armada logistik! Jadwal kirim: ${deliverySchedule}.`, orderId, invoiceId });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/orders/:id/status
router.put('/orders/:id/status', async (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;
  const pool = getDB();

  try {
    let statusClass = 'pending';
    let clientStatus = '● Sedang Dikirim Cold-Chain';
    if (status.includes('Diterima')) {
      statusClass = 'paid';
      clientStatus = '● Diterima & Lunas';
      await pool.query(`UPDATE invoices SET status = '● Lunas Terverifikasi', status_class = 'paid', payment_method = 'Auto-Debit Corporate / QRIS' WHERE order_ref = $1`, [orderId]);
    } else if (status.includes('Diproses')) {
      statusClass = 'pending';
      clientStatus = '● Diproses Logistik';
    } else if (status.includes('Batal')) {
      statusClass = 'due';
      clientStatus = '● Dibatalkan';
      await pool.query(`UPDATE invoices SET status = '● Dibatalkan', status_class = 'due' WHERE order_ref = $1`, [orderId]);
    }

    await pool.query(`UPDATE orders SET logistics_status = $1, status = $2, status_class = $3 WHERE id = $4`, [status, clientStatus, statusClass, orderId]);
    res.json({ success: true, message: `⚡ Status pesanan ${orderId} berhasil diperbarui!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// 2. ADMIN CS / LOGISTICS ENDPOINTS (ROLE CUSTOMER SERVICE)
// ============================================================================

// GET /api/admin/overview
router.get('/admin/overview', async (req, res) => {
  const pool = getDB();

  try {
    const ordRes = await pool.query("SELECT * FROM orders ORDER BY id DESC");
    const productsRes = await pool.query("SELECT * FROM products");
    const contrRes = await pool.query("SELECT * FROM contracts ORDER BY topup_requested DESC");
    const restRes = await pool.query("SELECT * FROM restaurants");

    const orders = ordRes.rows;
    const products = productsRes.rows;
    const contracts = contrRes.rows;
    const restaurants = restRes.rows;

    const totalOrders = orders.length;
    const totalRevenueRp = orders.reduce((sum, o) => sum + (parseInt(o.total_amount) || 0), 0);
    const totalWarehouseStockKg = products.reduce((sum, p) => sum + (parseInt(p.stock_kg) || 0), 0);
    const activeRestaurants = restaurants.length;

    res.json({
      stats: { totalOrders, totalRevenueRp, totalWarehouseStockKg, activeRestaurants },
      orders, products, contracts, restaurants
    });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/orders/:id/status
router.put('/admin/orders/:id/status', async (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;
  const pool = getDB();

  try {
    let statusClass = 'pending';
    let clientStatus = '● Sedang Dikirim Cold-Chain';
    if (status.includes('Diterima')) {
      statusClass = 'paid';
      clientStatus = '● Diterima & Lunas';
      await pool.query(`UPDATE invoices SET status = '● Lunas Terverifikasi', status_class = 'paid', payment_method = 'Auto-Debit Corporate / QRIS' WHERE order_ref = $1`, [orderId]);
    } else if (status.includes('Diproses')) {
      statusClass = 'pending';
      clientStatus = '● Diproses Logistik';
    } else if (status.includes('Batal')) {
      statusClass = 'due';
      clientStatus = '● Dibatalkan';
      await pool.query(`UPDATE invoices SET status = '● Dibatalkan', status_class = 'due' WHERE order_ref = $1`, [orderId]);
    }

    await pool.query(`UPDATE orders SET logistics_status = $1, status = $2, status_class = $3 WHERE id = $4`, [status, clientStatus, statusClass, orderId]);
    res.json({ success: true, message: `⚡ Status pengiriman untuk pesanan ${orderId} berhasil diubah menjadi "${status}"!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/inventory/add
router.post('/admin/inventory/add', async (req, res) => {
  const { productId, amountKg, absoluteStock } = req.body;
  const pool = getDB();

  try {
    if (absoluteStock !== undefined && absoluteStock !== null) {
      await pool.query(`UPDATE products SET stock_kg = $1 WHERE id = $2`, [parseInt(absoluteStock), productId]);
      return res.json({ success: true, message: `📦 Berhasil mengatur stok gudang menjadi ${absoluteStock} kg!` });
    }
    const delta = parseInt(amountKg) || 0;
    await pool.query(`UPDATE products SET stock_kg = stock_kg + $1 WHERE id = $2`, [delta, productId]);
    res.json({ success: true, message: `📦 Berhasil memperbarui stok di gudang cold storage pusat!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/admin/contracts/:id/approve
router.put('/admin/contracts/:id/approve', async (req, res) => {
  const contractId = req.params.id;
  const { topupAmountKg } = req.body;
  const pool = getDB();

  try {
    await pool.query(`UPDATE contracts SET total_quota = total_quota + $1, topup_requested = 0, status = 'Aktif Terproteksi' WHERE id = $2`, [topupAmountKg || 1000, contractId]);
    res.json({ success: true, message: `🎉 Pengajuan top-up kuota untuk kontrak ${contractId} disetujui!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/restaurants
router.get('/admin/restaurants', async (req, res) => {
  const pool = getDB();
  try {
    const restRes = await pool.query("SELECT * FROM restaurants");
    res.json(restRes.rows);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
