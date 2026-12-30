const assert = require('assert');
const app = require('../server');
const { resetMemoryStore } = require('../src/db/database');

async function runAgent4Suite() {
  resetMemoryStore();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    console.log('=== SIREE TAHAP 4 AGENT 4 CONCIERGE & ORCHESTRATOR CACHE VERIFICATION ===\n');

    // 1. Public Config exposes ONLY safe WA number (zero API key leak)
    const cfg = await (await fetch(`${base}/api/config/public`)).json();
    assert.strictEqual(cfg.success, true);
    assert.ok(/^\d{10,}$/.test(cfg.admin_wa_number), 'admin_wa_number harus format angka WA valid');
    assert.strictEqual(cfg.GEMINI_API_KEY, undefined);
    assert.strictEqual(cfg.SUPABASE_SERVICE_ROLE_KEY, undefined);
    console.log(`1) [PASS] /api/config/public aman (WA Admin: ${cfg.admin_wa_number}, nol secret).`);

    // Login Chef SPPG & Admin
    const loginChef = await (
      await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'chef@sppg-bandaaceh.id', password: 'SireeChef#2026!' })
      })
    ).json();
    const chefToken = loginChef.token;

    const loginAdmin = await (
      await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@siree.id', password: 'SireeAdmin#2026!' })
      })
    ).json();
    const adminToken = loginAdmin.token;

    // 2. Agen 4 Normal Info & Deep-Link Navigation
    const c1Res = await fetch(`${base}/api/concierge/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        message: 'Apa standar SNI dan daftar ikan Ready-to-Cook di Siree?',
        current_page: 'catalog'
      })
    });
    const c1 = await c1Res.json();
    assert.strictEqual(c1Res.status, 200);
    assert.strictEqual(c1.reply.agent, 'siree_ai_concierge');
    assert.strictEqual(c1.reply.kategori_pertanyaan, 'INFO_AND_GUIDE');
    assert.strictEqual(c1.reply.perlu_admin_manusia, false);
    assert.ok(c1.reply.tombol_navigasi.length >= 1, 'Harus menyertakan tombol pintasan navigasi');
    console.log(`2) [PASS] Agen 4 Info & Navigasi lulus (${c1.reply.tombol_navigasi.length} deep-link).`);

    // 3. Agen 4 Advance Escalation -> Ticket + WhatsApp Admin URL
    const c2Res = await fetch(`${base}/api/concierge/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
      body: JSON.stringify({
        message: 'Saya ingin negosiasi harga kontrak khusus dan pengajuan termin TOP 30 hari',
        current_page: 'contracts'
      })
    });
    const c2 = await c2Res.json();
    assert.strictEqual(c2Res.status, 200);
    assert.strictEqual(c2.reply.kategori_pertanyaan, 'ADVANCE_ESCALATION');
    assert.strictEqual(c2.reply.perlu_admin_manusia, true);
    assert.ok(c2.reply.eskalasi_admin.ticket_id.startsWith('TKT-ESC-'));
    assert.ok(c2.reply.eskalasi_admin.whatsapp_url.startsWith(`https://wa.me/${cfg.admin_wa_number}?text=`));
    console.log(`3) [PASS] Agen 4 Eskalasi Advance mencatat tiket ${c2.reply.eskalasi_admin.ticket_id} + link WhatsApp Admin.`);

    // 4. Admin melihat & menyelesaikan tiket eskalasi
    const listEsc = await (
      await fetch(`${base}/api/escalations`, { headers: { Authorization: `Bearer ${adminToken}` } })
    ).json();
    assert.ok(listEsc.tickets.some((t) => t.id === c2.reply.eskalasi_admin.ticket_id));

    const resEsc = await (
      await fetch(`${base}/api/escalations/${c2.reply.eskalasi_admin.ticket_id}/resolve`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` }
      })
    ).json();
    assert.strictEqual(resEsc.ticket.status, 'RESOLVED');
    console.log('4) [PASS] Tiket eskalasi tampil di Dashboard Admin dan berhasil diselesaikan.');

    // 5. Orchestrator Caching (Reload protection agar tidak boros kuota Gemini API)
    const runFirst = await (
      await fetch(`${base}/api/orchestrator/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
        body: JSON.stringify({ event_type: 'STOCK_CHECK' })
      })
    ).json();
    const runSecond = await (
      await fetch(`${base}/api/orchestrator/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chefToken}` },
        body: JSON.stringify({ event_type: 'STOCK_CHECK' })
      })
    ).json();
    assert.strictEqual(runFirst.run.from_cache, false);
    assert.strictEqual(runSecond.run.from_cache, true);
    assert.strictEqual(runSecond.run.id, runFirst.run.id);
    console.log('5) [PASS] Central Orchestrator caching aktif (run ulang memakai hasil pending DB tanpa duplikasi API call).');

    console.log('\n=== SEMUA PENGUJIAN TAHAP 4 LULUS 100% ===');
  } finally {
    server.close();
  }
}

runAgent4Suite().catch((err) => {
  console.error('[AGENT4 FAIL]', err);
  process.exit(1);
});
