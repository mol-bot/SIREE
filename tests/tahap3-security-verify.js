const assert = require('assert');
const app = require('../server');
const { resetMemoryStore } = require('../src/db/database');

async function login(base, email, password) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200, `Login gagal untuk ${email}: ${JSON.stringify(data)}`);
  return data.token;
}

async function runSecuritySuite() {
  resetMemoryStore();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    console.log('=== SIREE TAHAP 3 SECURITY HARDENING VERIFICATION ===\n');

    // 1. Static Root Isolation (Blokir akses ke server.js, package.json, src/, .env)
    const leakServer = await fetch(`${base}/server.js`);
    const leakPkg = await fetch(`${base}/package.json`);
    const leakSrc = await fetch(`${base}/src/db/database.js`);
    assert.strictEqual(leakServer.status, 404, 'server.js harus mengembalikan 404');
    assert.strictEqual(leakPkg.status, 404, 'package.json harus mengembalikan 404');
    assert.strictEqual(leakSrc.status, 404, 'src/db/database.js harus mengembalikan 404');
    console.log('1) [PASS] Isolasi static root public/ memblokir akses ke server.js, package.json, dan src/.');

    // 2. HTTP Security Headers & X-Powered-By disabled
    const healthRes = await fetch(`${base}/api/health`);
    assert.strictEqual(healthRes.headers.get('x-powered-by'), null, 'X-Powered-By harus dinonaktifkan');
    assert.strictEqual(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(healthRes.headers.get('x-frame-options'), 'SAMEORIGIN');
    const cspHeader = healthRes.headers.get('content-security-policy') || '';
    assert.ok(cspHeader.includes("default-src 'self'") && cspHeader.includes('fonts.googleapis.com'), 'Header Content-Security-Policy wajib aktif');
    console.log('2) [PASS] Security headers (termasuk CSP) aktif & X-Powered-By dimatikan.');

    // 3. Strict CORS Allowlist (Origin asing harus ditolak 403)
    const badCors = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://evil-attacker.example' }
    });
    assert.strictEqual(badCors.status, 403, 'Origin asing harus ditolak 403');
    console.log('3) [PASS] CORS allowlist menolak origin asing dengan HTTP 403.');

    // 4. Unauthenticated Request Rejection (401)
    const unauthOrders = await fetch(`${base}/api/orders`);
    const unauthOrch = await fetch(`${base}/api/orchestrator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_type: 'STOCK_CHECK' })
    });
    assert.strictEqual(unauthOrders.status, 401);
    assert.strictEqual(unauthOrch.status, 401);
    console.log('4) [PASS] Endpoint privat & orchestrator menolak permintaan tanpa JWT (HTTP 401).');

    // Login dengan 3 peran berbeda
    const chefToken = await login(base, 'chef@sppg-bandaaceh.id', 'SireeChef#2026!');
    const cfoToken = await login(base, 'cfo@siree.id', 'SireeCFO#2026!');
    const logToken = await login(base, 'logistik@siree.id', 'SireeLogistik#2026!');

    // 5. Anti-IDOR / Isolasi Mitra (Chef SPPG Banda Aceh 01 mencoba intip Hermes Palace)
    const idorOrders = await fetch(`${base}/api/orders?mitra_id=MITRA-BNA-003`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    });
    assert.strictEqual(idorOrders.status, 403, 'Chef tidak boleh mengintip order mitra lain');

    const idorAudit = await fetch(`${base}/api/invoices/INV-SR-2026-0814/audit-pack`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    });
    assert.strictEqual(idorAudit.status, 403, 'Chef tidak boleh mengunduh Audit Pack mitra lain');
    console.log('5) [PASS] Anti-IDOR memblokir akses lintas mitra (HTTP 403).');

    // 6. RBAC Lintas Peran (Chef tidak boleh jalankan Agen 3 atau approve topup CFO)
    const chefRunAgent3 = await fetch(`${base}/api/orchestrator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ event_type: 'COLD_CHAIN_CHECK' })
    });
    assert.strictEqual(chefRunAgent3.status, 403);

    const chefApproveTopup = await fetch(`${base}/api/contracts/KONTRAK-PL-2026-003/approve-topup`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ topup_kg: 500 })
    });
    assert.strictEqual(chefApproveTopup.status, 403);

    // Logistik jalankan Agen 3, lalu Chef coba memanipulasi HITL Agen 3 -> ditolak 403
    const run3Res = await fetch(`${base}/api/orchestrator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${logToken}` },
      body: JSON.stringify({ event_type: 'COLD_CHAIN_CHECK' })
    });
    const run3Data = await run3Res.json();
    assert.strictEqual(run3Res.status, 201);

    const chefHijackHitl = await fetch(`${base}/api/orchestrator/hitl/${run3Data.run.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ action: 'APPROVE', ice_gel_checked: true, handover_temp_c: -1.0 })
    });
    assert.strictEqual(chefHijackHitl.status, 403, 'Chef tidak boleh menyetujui HITL Logistik');

    // CFO boleh approve top-up kontrak
    const cfoApproveTopup = await fetch(`${base}/api/contracts/KONTRAK-PL-2026-003/approve-topup`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfoToken}` },
      body: JSON.stringify({ topup_kg: 300 })
    });
    assert.strictEqual(cfoApproveTopup.status, 200);
    console.log('6) [PASS] RBAC ketat per peran & per agen HITL bekerja 100%.');

    // 7. Zero Client-Side Price Trust (klien mengirim total_price_rp palsu = 1 rupiah -> diabaikan server)
    const spoofOrderRes = await fetch(`${base}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        fulfillment_type: 'DIRECT_PICKUP',
        delivery_slot: 'Besok Pagi 05:30 WIB',
        total_price_rp: 1,
        items: [{ product_id: 'tongkol-iqf', qty_kg: 10 }]
      })
    });
    const spoofOrderData = await spoofOrderRes.json();
    assert.strictEqual(spoofOrderRes.status, 201);
    assert.strictEqual(spoofOrderData.order.total_price_rp, 620000, 'Server wajib menghitung 10 kg x Rp62.000 = Rp620.000');
    console.log('7) [PASS] Zero Client-Side Price Trust: harga palsu klien diabaikan, server menghitung Rp620.000 secara deterministik.');

    // 8. Data Scoping Cold-Chain & Hub Waste untuk chef_sppg
    const chefLogsRes = await fetch(`${base}/api/cold-chain/logs`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    });
    const chefLogsData = await chefLogsRes.json();
    assert.strictEqual(chefLogsRes.status, 200);
    const chefOrdersData = await (
      await fetch(`${base}/api/orders`, { headers: { Authorization: `Bearer ${chefToken}` } })
    ).json();
    const chefOrderIds = new Set(chefOrdersData.orders.map((o) => o.id));
    for (const log of chefLogsData.logs) {
      assert.ok(!log.order_id || chefOrderIds.has(log.order_id), `Chef tidak boleh menerima log cold-chain milik order mitra lain (${log.order_id})`);
    }

    const chefWasteRes = await fetch(`${base}/api/hub/waste`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    });
    const chefWasteData = await chefWasteRes.json();
    assert.strictEqual(chefWasteRes.status, 200);
    assert.strictEqual(chefWasteData.total_revenue_rp, undefined, 'total_revenue_rp internal hub tidak boleh terekspos ke chef_sppg');
    for (const w of chefWasteData.logs) {
      assert.strictEqual(w.revenue_rp, undefined, 'revenue_rp per log limbah tidak boleh terekspos ke chef_sppg');
    }
    console.log('8) [PASS] Scoping Cold-Chain & Hub Waste memblokir kebocoran order lintas mitra dan revenue internal hub.');

    console.log('\n=== SEMUA PENGUJIAN KEAMANAN TAHAP 3 LULUS 100% ===');
  } finally {
    server.close();
  }
}

runSecuritySuite().catch((err) => {
  console.error('[SECURITY FAIL]', err);
  process.exit(1);
});
