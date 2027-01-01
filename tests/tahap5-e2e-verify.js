const assert = require('assert');
const fs = require('fs');
const path = require('path');
const app = require('../server');
const { resetMemoryStore, repo } = require('../src/db/database');

async function login(base, email, password) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200, `Login gagal: ${email}`);
  return data.token;
}

async function runE2E() {
  resetMemoryStore();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    console.log('=== SIREE TAHAP 5 END-TO-END FULL FLOW VERIFICATION ===\n');

    // 1. Frontend & Static Assets Served Cleanly
    const html = await (await fetch(`${base}/`)).text();
    const css = await (await fetch(`${base}/index.css`)).text();
    const js = await (await fetch(`${base}/app.js`)).text();
    const logo = await fetch(`${base}/assets/siree-logo.png`);
    assert.ok(html.includes('Portal Operasional Siree'));
    assert.ok(!html.includes('NaviWave'));
    assert.ok(css.includes('#123b4a') && css.includes('#0f766e'));
    assert.ok(js.includes('/api/orchestrator/run'));
    assert.strictEqual(logo.status, 200);
    assert.strictEqual(fs.existsSync(path.join(__dirname, '..', 'public', 'assets', 'siree-logo.jpg')), false, 'Logo lama siree-logo.jpg wajib dihapus');
    console.log('1) [PASS] Frontend Siree (HTML, CSS, JS, Logo Resmi siree-logo.png) tersaji bersih dari public/.');

    // 2. Login 4 Peran Nyata Banda Aceh
    const chefToken = await login(base, 'chef@sppg-bandaaceh.id', 'SireeChef#2026!');
    const logToken = await login(base, 'logistik@siree.id', 'SireeLogistik#2026!');
    const cfoToken = await login(base, 'cfo@siree.id', 'SireeCFO#2026!');
    const adminToken = await login(base, 'admin@siree.id', 'SireeAdmin#2026!');
    console.log('2) [PASS] Autentikasi JWT 4 peran (Chef SPPG, Logistik, CFO, Admin Hub) berhasil.');

    // 3. Agen 1 (STOCK_CHECK) -> HITL Edit & Approve Chef SPPG
    const a1RunRes = await fetch(`${base}/api/orchestrator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ event_type: 'STOCK_CHECK' })
    });
    const a1Data = await a1RunRes.json();
    assert.strictEqual(a1RunRes.status, 201);
    assert.strictEqual(a1Data.run.hitl_status, 'MENUNGGU_PERSETUJUAN_CHEF');
    const firstSku = a1Data.run.payload_json.rekomendasi_item[0].sku;

    const a1HitlRes = await fetch(`${base}/api/orchestrator/hitl/${a1Data.run.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        action: 'EDIT',
        edited_items: [{ sku: firstSku, qty_kg_net_yield: 25 }],
        fulfillment_type: 'COLD_CHAIN_DELIVERY',
        notes: 'Sesuaikan kebutuhan menu esok pagi 25 kg'
      })
    });
    const a1Hitl = await a1HitlRes.json();
    assert.strictEqual(a1HitlRes.status, 200);
    assert.strictEqual(a1Hitl.run.hitl_status, 'EDITED_APPROVED');
    const createdOrder = a1Hitl.resulting_record;
    assert.strictEqual(createdOrder.items[0].qty_kg, 25);
    console.log(`3) [PASS] Agen 1 -> HITL Edit & Approve Chef membuat pesanan ${createdOrder.order_code} (item utama diedit ke 25 kg, total ${createdOrder.total_net_yield_kg} kg).`);

    // 4. Agen 3 (COLD_CHAIN_CHECK) -> HITL Verifikasi Fisik Ice Gel & Suhu Logistik
    const a3RunRes = await fetch(`${base}/api/orchestrator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${logToken}` },
      body: JSON.stringify({ event_type: 'COLD_CHAIN_CHECK', date: '2026-12-27' })
    });
    const a3Data = await a3RunRes.json();
    assert.strictEqual(a3RunRes.status, 201);
    assert.strictEqual(a3Data.run.payload_json.status_rantai_dingin, 'PERINGATAN_ANOMALI');

    const a3HitlRes = await fetch(`${base}/api/orchestrator/hitl/${a3Data.run.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${logToken}` },
      body: JSON.stringify({
        action: 'APPROVE',
        ice_gel_checked: true,
        handover_temp_c: -1.3,
        handover_mode: 'CHILLED',
        notes: 'Ice gel ditambah, suhu cooler box stabil -1.3°C.'
      })
    });
    const a3Hitl = await a3HitlRes.json();
    assert.strictEqual(a3HitlRes.status, 200);
    assert.strictEqual(a3Hitl.run.hitl_status, 'APPROVED');
    console.log('4) [PASS] Agen 3 -> HITL Verifikasi Fisik Ice Gel & Suhu Logistik lulus.');

    // 5. Chef konfirmasi POD -> Agen 2 (ORDER_DELIVERED) -> HITL Verifikasi e-Faktur CFO -> SPPG Audit Pack -> Bayar Lunas
    const podRes = await fetch(`${base}/api/orders/${createdOrder.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ status: 'DITERIMA_DAPUR', actual_received_kg: createdOrder.total_net_yield_kg })
    });
    assert.strictEqual(podRes.status, 200);

    const a2RunRes = await fetch(`${base}/api/orchestrator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfoToken}` },
      body: JSON.stringify({ event_type: 'ORDER_DELIVERED', order_id: createdOrder.id, tax_regime: 'PPH_FINAL_05' })
    });
    const a2Data = await a2RunRes.json();
    assert.strictEqual(a2RunRes.status, 201);
    assert.strictEqual(a2Data.run.hitl_status, 'MENUNGGU_VERIFIKASI_CFO');
    assert.strictEqual(a2Data.run.payload_json.eskalasi_cfo, false);

    const a2HitlRes = await fetch(`${base}/api/orchestrator/hitl/${a2Data.run.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfoToken}` },
      body: JSON.stringify({ action: 'APPROVE', notes: 'e-Faktur & dokumen audit SPPG valid.' })
    });
    const a2Hitl = await a2HitlRes.json();
    assert.strictEqual(a2HitlRes.status, 200);
    const issuedInv = a2Hitl.resulting_record;

    // Unduh SPPG Audit Pack sebagai Chef SPPG
    const apRes = await fetch(`${base}/api/invoices/${issuedInv.id}/audit-pack`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    });
    const apData = await apRes.json();
    assert.strictEqual(apRes.status, 200);
    assert.strictEqual(apData.audit_pack.invoice.invoice_code, issuedInv.invoice_code);

    // Bayar e-Faktur via VA BSI
    const payRes = await fetch(`${base}/api/invoices/${issuedInv.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ payment_method: 'VA Bank Syariah Indonesia (BSI)' })
    });
    const payData = await payRes.json();
    assert.strictEqual(payRes.status, 200);
    assert.strictEqual(payData.invoice.payment_status, 'LUNAS');
    console.log(`5) [PASS] POD -> Agen 2 -> HITL CFO -> SPPG Audit Pack -> Bayar LUNAS (${issuedInv.invoice_code}).`);

    // 6. Guardrail Keras Inbound QC SNI < 7 harus ditolak HTTP 422
    const badSniRes = await fetch(`${base}/api/hub/inbound`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fish_type: 'TONGKOL',
        storage_mode: 'Chilled',
        raw_weight_kg: 50,
        net_fillet_kg: 25,
        sni_organoleptic_score: 6.2
      })
    });
    assert.strictEqual(badSniRes.status, 422, 'Skor SNI < 7 wajib ditolak HTTP 422');
    console.log('6) [PASS] Guardrail SNI 2729:2021 menolak batch dengan skor organoleptik 6.2 (HTTP 422).');

    // 7. Regresi P0 #1: vercel.json valid JSON & route statis mencocokkan /motion.js
    const vercelCfg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
    const staticRoute = (vercelCfg.routes || []).find((r) => r.dest === '/public/$1');
    assert.ok(staticRoute, 'Route statis /public/$1 harus ada di vercel.json');
    assert.ok(new RegExp(`^${staticRoute.src}$`).test('/motion.js'), 'Route statis vercel.json wajib mencocokkan /motion.js');
    console.log('7) [PASS] P0 #1 vercel.json valid dan melayani /motion.js.');

    // 8. Regresi P0 #5: POST /api/auth/register menyimpan dan mengembalikan npwp mitra
    const regNpwp = '09.881.220.4-101.000';
    const regRes = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mitraName: 'Katering Pesisir Banda Aceh',
        mitraType: 'CATERING',
        picName: 'Bpk. Rizki Maulana',
        email: 'rizki.pesisir@katering-bna.id',
        whatsapp: '081269009988',
        npwp: regNpwp,
        address: 'Jl. Iskandar Muda No. 21, Banda Aceh',
        district: 'Banda Aceh',
        password: 'KateringBna#2026!'
      })
    });
    const regData = await regRes.json();
    assert.strictEqual(regRes.status, 201, 'Registrasi mitra baru dengan NPWP harus berhasil HTTP 201');
    assert.strictEqual(regData.mitra.npwp, regNpwp, 'Respons registrasi harus mengembalikan npwp');
    const mitraSelfRes = await fetch(`${base}/api/mitra`, {
      headers: { Authorization: `Bearer ${regData.token}` }
    });
    const mitraSelfData = await mitraSelfRes.json();
    assert.strictEqual(mitraSelfRes.status, 200);
    assert.strictEqual(mitraSelfData.mitra[0].npwp, regNpwp, 'GET /api/mitra harus menyimpan npwp mitra');
    console.log('8) [PASS] P0 #5 Registrasi mitra menyimpan & mengembalikan NPWP.');

    // 9. Regresi P0 #4: POST /api/invoices/:id/pay wajib 409 untuk LUNAS, ESKALASI_CFO, dan order DISPUTED
    const repayLunasRes = await fetch(`${base}/api/invoices/${issuedInv.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ payment_method: 'VA Bank Syariah Indonesia (BSI)' })
    });
    assert.strictEqual(repayLunasRes.status, 409, 'Faktur LUNAS tidak boleh dibayar ulang (HTTP 409)');

    const escalatedInv = await repo.upsertInvoice({
      ...issuedInv,
      id: 'INV-TEST-ESKALASI-01',
      invoice_code: 'INV-SR-2026-ESC01',
      payment_status: 'ESKALASI_CFO',
      eskalasi_cfo: true,
      paid_at: null
    });
    const payEscRes = await fetch(`${base}/api/invoices/${escalatedInv.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ payment_method: 'VA Bank Syariah Indonesia (BSI)' })
    });
    assert.strictEqual(payEscRes.status, 409, 'Faktur ESKALASI_CFO wajib ditolak HTTP 409');

    await repo.updateOrderStatus(createdOrder.id, { status: 'DISPUTED' });
    const disputedOrderInv = await repo.upsertInvoice({
      ...issuedInv,
      id: 'INV-TEST-DISPUTED-01',
      invoice_code: 'INV-SR-2026-DSP01',
      order_id: createdOrder.id,
      payment_status: 'MENUNGGU_PEMBAYARAN',
      eskalasi_cfo: false,
      paid_at: null
    });
    const payDisputedRes = await fetch(`${base}/api/invoices/${disputedOrderInv.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ payment_method: 'VA Bank Syariah Indonesia (BSI)' })
    });
    assert.strictEqual(payDisputedRes.status, 409, 'Faktur untuk order DISPUTED wajib ditolak HTTP 409');
    console.log('9) [PASS] P0 #4 Guard backend menolak bayar faktur LUNAS, ESKALASI_CFO, dan DISPUTED (HTTP 409).');

    // 10. Regresi P0 #6: GET /api/overview dan GET /api/esg menghitung volume riil tanpa offset + 420
    const ordersResp = await (await fetch(`${base}/api/orders`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    })).json();
    const expectedRealVolume = ordersResp.orders.reduce((s, o) => s + Number(o.total_net_yield_kg || 0), 0);
    const overviewResp = await (await fetch(`${base}/api/overview`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    })).json();
    const esgResp = await (await fetch(`${base}/api/esg`, {
      headers: { Authorization: `Bearer ${chefToken}` }
    })).json();
    assert.strictEqual(overviewResp.kpis.total_volume_fillet_kg, expectedRealVolume, 'KPI volume overview harus murni dari order riil tanpa +420');
    assert.strictEqual(esgResp.esg.volume_fillet_kg, expectedRealVolume, 'Volume ESG harus murni dari order riil tanpa +420');
    console.log(`10) [PASS] P0 #6 Overview & ESG memakai volume riil (${expectedRealVolume} kg) tanpa offset +420.`);

    // 11. Regresi P0 #3: POST /api/orders multi-item atomik (item ke-2 melebihi stok -> item ke-1 tidak berkurang)
    const prodBefore1 = await repo.getProductById('tongkol-iqf');
    const prodBefore2 = await repo.getProductById('tongkol-chilled');
    const atomicFailRes = await fetch(`${base}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        fulfillment_type: 'COLD_CHAIN_DELIVERY',
        delivery_slot: 'Besok Pagi (05:00 - 06:00 WIB)',
        items: [
          { product_id: 'tongkol-iqf', qty_kg: 10 },
          { product_id: 'tongkol-chilled', qty_kg: Number(prodBefore2.cold_storage_stock_kg) + 50 }
        ]
      })
    });
    assert.strictEqual(atomicFailRes.status, 409, 'Order dengan item ke-2 melebihi stok wajib ditolak HTTP 409');
    const prodAfter1 = await repo.getProductById('tongkol-iqf');
    assert.strictEqual(
      prodAfter1.cold_storage_stock_kg,
      prodBefore1.cold_storage_stock_kg,
      'Stok item ke-1 tidak boleh berkurang ketika item ke-2 gagal validasi stok'
    );
    console.log('11) [PASS] P0 #3 Order multi-item atomik mencegah mutasi parsial saat item ke-2 kurang stok.');

    // 12. Regresi P0 #2 & #3: database.js bebas silent .catch(() => {}) dan migrasi 002 tersedia
    const dbSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'db', 'database.js'), 'utf8');
    assert.ok(!dbSource.includes('.catch(() => {})'), 'src/db/database.js tidak boleh mengandung .catch(() => {})');
    const migration002 = fs.readFileSync(
      path.join(__dirname, '..', 'supabase', 'migrations', '002_siree_auth_persistence.sql'),
      'utf8'
    );
    assert.ok(migration002.includes('CREATE TABLE IF NOT EXISTS public.app_users'), 'Migrasi 002 wajib mendefinisikan public.app_users');
    console.log('12) [PASS] P0 #2 & #3 src/db/database.js bebas silent catch dan migrasi 002_siree_auth_persistence.sql valid.');

    // 13. Regresi Logo Resmi Siree di seluruh 5 slot HTML + favicon
    const logoMatches = html.match(/src="\.\/assets\/siree-logo\.png"/g) || [];
    assert.strictEqual(logoMatches.length, 5, 'Seluruh 5 slot logo di public/index.html wajib memakai ./assets/siree-logo.png');
    assert.ok(html.includes('rel="icon" type="image/png" href="./assets/siree-logo.png"'), 'Favicon wajib memakai siree-logo.png');
    console.log('13) [PASS] Logo resmi siree-logo.png terpasang pada 5/5 slot HTML & favicon.');

    // 14. Regresi P1 #2: Order State Machine, Rollback CANCELLED, dan Auto-Freeze DISPUTED
    const stockBeforeOrder = (await repo.getProductById('tongkol-iqf')).cold_storage_stock_kg;
    const contractBeforeOrder = await repo.getActiveContract('MITRA-BNA-001', 'tongkol-iqf');
    const creditBeforeOrder = (await repo.getMitraById('MITRA-BNA-001')).credit_used_rp;

    const cancelOrderCreateRes = await fetch(`${base}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        fulfillment_type: 'COLD_CHAIN_DELIVERY',
        delivery_slot: 'Besok Pagi (05:00 - 06:00 WIB)',
        items: [{ product_id: 'tongkol-iqf', qty_kg: 10 }]
      })
    });
    const cancelOrderCreateData = await cancelOrderCreateRes.json();
    assert.strictEqual(cancelOrderCreateRes.status, 201);
    const creditAfterOrder = (await repo.getMitraById('MITRA-BNA-001')).credit_used_rp;
    assert.strictEqual(
      creditAfterOrder,
      creditBeforeOrder + cancelOrderCreateData.order.total_price_rp,
      'credit_used_rp wajib bertambah saat order baru dibuat'
    );

    // Logistics tidak boleh membatalkan pesanan (HTTP 403)
    const logCancelRes = await fetch(`${base}/api/orders/${cancelOrderCreateData.order.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${logToken}` },
      body: JSON.stringify({ status: 'CANCELLED' })
    });
    assert.strictEqual(logCancelRes.status, 403, 'Peran logistics wajib ditolak menyetel CANCELLED (HTTP 403)');

    // Admin membatalkan pesanan -> stok, kuota kontrak, dan credit_used_rp harus kembali
    const adminCancelRes = await fetch(`${base}/api/orders/${cancelOrderCreateData.order.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'CANCELLED' })
    });
    assert.strictEqual(adminCancelRes.status, 200);
    assert.strictEqual((await repo.getProductById('tongkol-iqf')).cold_storage_stock_kg, stockBeforeOrder, 'Stok wajib kembali saat order CANCELLED');
    assert.strictEqual((await repo.getActiveContract('MITRA-BNA-001', 'tongkol-iqf')).used_kg, contractBeforeOrder.used_kg, 'Kuota kontrak wajib kembali saat order CANCELLED');
    assert.strictEqual((await repo.getMitraById('MITRA-BNA-001')).credit_used_rp, creditBeforeOrder, 'credit_used_rp wajib kembali saat order CANCELLED');

    // Status terminal CANCELLED tidak boleh diubah lagi (HTTP 409)
    const reopenCancelRes = await fetch(`${base}/api/orders/${cancelOrderCreateData.order.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'CONFIRMED' })
    });
    assert.strictEqual(reopenCancelRes.status, 409, 'Order terminal CANCELLED tidak boleh dibuka kembali (HTTP 409)');

    // Order PAID_CLOSED juga tidak boleh diubah lagi (HTTP 409)
    const paidOrder = (await repo.listOrders()).find((o) => o.status === 'PAID_CLOSED');
    if (paidOrder) {
      const reopenPaidRes = await fetch(`${base}/api/orders/${paidOrder.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ status: 'CONFIRMED' })
      });
      assert.strictEqual(reopenPaidRes.status, 409, 'Order terminal PAID_CLOSED tidak boleh diubah ke CONFIRMED (HTTP 409)');
    }

    // Order berubah ke DISPUTED harus otomatis membekukan faktur belum lunas ke ESKALASI_CFO
    const dispOrderCreate = await (
      await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
        body: JSON.stringify({
          fulfillment_type: 'COLD_CHAIN_DELIVERY',
          delivery_slot: 'Besok Pagi (05:00 - 06:00 WIB)',
          items: [{ product_id: 'tongkol-chilled', qty_kg: 5 }]
        })
      })
    ).json();
    const pendingInvForDisp = await repo.upsertInvoice({
      ...issuedInv,
      id: 'INV-TEST-AUTOFREEZE-01',
      invoice_code: 'INV-SR-2026-AF01',
      order_id: dispOrderCreate.order.id,
      order_code: dispOrderCreate.order.order_code,
      payment_status: 'MENUNGGU_PEMBAYARAN',
      eskalasi_cfo: false,
      paid_at: null
    });
    const dispRes = await fetch(`${base}/api/orders/${dispOrderCreate.order.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        status: 'DISPUTED',
        complaint_category: 'SELISIH_TIMBANGAN',
        complaint_notes: 'Berat terima aktual kurang 1,5 kg di dapur.'
      })
    });
    assert.strictEqual(dispRes.status, 200);
    const dispData = await dispRes.json();
    assert.strictEqual(dispData.order.complaint_category, 'SELISIH_TIMBANGAN', 'Kategori komplain wajib tersimpan di order');
    assert.strictEqual(
      dispData.order.complaint_notes,
      'Berat terima aktual kurang 1,5 kg di dapur.',
      'Catatan komplain wajib tersimpan di order'
    );
    const savedDispOrder = await repo.getOrderById(dispOrderCreate.order.id);
    assert.strictEqual(savedDispOrder.complaint_category, 'SELISIH_TIMBANGAN', 'Kategori komplain wajib persisten di repository');
    const frozenInvAfter = await repo.getInvoiceById(pendingInvForDisp.id);
    assert.strictEqual(frozenInvAfter.payment_status, 'ESKALASI_CFO', 'Status DISPUTED wajib membekukan faktur terkait ke ESKALASI_CFO');
    console.log('14) [PASS] P1 #2 State machine order, rollback CANCELLED, auto-freeze DISPUTED, dan persistensi komplain lulus.');

    // 15. Regresi P2 #5: Inbound QC menolak net_fillet_kg > raw_weight_kg (400) & menambah stok Cold Storage saat lolos
    const badYieldRes = await fetch(`${base}/api/hub/inbound`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fish_type: 'TONGKOL',
        storage_mode: 'Chilled',
        raw_weight_kg: 40,
        net_fillet_kg: 45,
        sni_organoleptic_score: 8.5
      })
    });
    assert.strictEqual(badYieldRes.status, 400, 'net_fillet_kg > raw_weight_kg wajib ditolak HTTP 400');

    const stockBeforeInbound = (await repo.getProductById('tongkol-chilled')).cold_storage_stock_kg;
    const goodInboundRes = await fetch(`${base}/api/hub/inbound`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fish_type: 'TONGKOL',
        storage_mode: 'Chilled',
        raw_weight_kg: 60,
        net_fillet_kg: 30,
        sni_organoleptic_score: 8.6
      })
    });
    const goodInboundData = await goodInboundRes.json();
    assert.strictEqual(goodInboundRes.status, 201);
    assert.strictEqual(
      goodInboundData.updated_product_stock_kg,
      stockBeforeInbound + 30,
      'Inbound QC lulus SNI wajib menambah cold_storage_stock_kg produk terkait'
    );
    console.log('15) [PASS] P2 #5 Inbound QC menolak yield > 100% dan menyinkronkan stok Cold Storage (+30 kg).');

    // 16. Regresi P2 #6 & #7: Anti-duplikasi kontrak aktif (409), pelunasan mengurangi credit_used_rp, dan 0 Math.random di api.js
    const dupContractRes = await fetch(`${base}/api/contracts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        product_id: 'tongkol-iqf',
        duration_months: 3,
        quota_kg: 200
      })
    });
    assert.strictEqual(dupContractRes.status, 409, 'Kontrak aktif ganda untuk SKU yang sama wajib ditolak HTTP 409');

    const creditBeforePay = (await repo.getMitraById('MITRA-BNA-001')).credit_used_rp;
    const payableInv = await repo.upsertInvoice({
      ...issuedInv,
      id: 'INV-TEST-CREDITPAY-01',
      invoice_code: 'INV-SR-2026-CP01',
      order_id: cancelOrderCreateData.order.id,
      total_rp: 500000,
      payment_status: 'MENUNGGU_PEMBAYARAN',
      eskalasi_cfo: false,
      paid_at: null
    });
    const payCreditRes = await fetch(`${base}/api/invoices/${payableInv.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({ payment_method: 'VA Bank Syariah Indonesia (BSI)' })
    });
    assert.strictEqual(payCreditRes.status, 200);
    const creditAfterPay = (await repo.getMitraById('MITRA-BNA-001')).credit_used_rp;
    assert.strictEqual(
      creditAfterPay,
      Math.max(0, creditBeforePay - 500000),
      'Pelunasan faktur wajib mengurangi credit_used_rp mitra'
    );

    const apiSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'routes', 'api.js'), 'utf8');
    assert.strictEqual(apiSource.includes('Math.random'), false, 'src/routes/api.js tidak boleh memakai Math.random()');
    console.log('16) [PASS] P2 #6 & #7 Anti-duplikasi kontrak (409), akuntansi credit_used_rp, dan 0 Math.random lulus.');

    console.log('\n=== SEMUA PENGUJIAN END-TO-END TAHAP 5 LULUS 100% ===');
  } finally {
    server.close();
  }
}

runE2E().catch((err) => {
  console.error('[E2E FAIL]', err);
  process.exit(1);
});
