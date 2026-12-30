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
    const logo = await fetch(`${base}/assets/siree-logo.jpg`);
    assert.ok(html.includes('Portal Operasional Siree'));
    assert.ok(!html.includes('NaviWave'));
    assert.ok(css.includes('#123b4a') && css.includes('#0f766e'));
    assert.ok(js.includes('/api/orchestrator/run'));
    assert.strictEqual(logo.status, 200);
    console.log('1) [PASS] Frontend Siree (HTML, CSS, JS, Logo) tersaji bersih dari public/.');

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

    console.log('\n=== SEMUA PENGUJIAN END-TO-END TAHAP 5 LULUS 100% ===');
  } finally {
    server.close();
  }
}

runE2E().catch((err) => {
  console.error('[E2E FAIL]', err);
  process.exit(1);
});
