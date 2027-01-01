# Siree | Platform Rantai Pasok Fillet Ikan B2B Banda Aceh

**The Flow of Trust, Connecting the Ocean to Every Kitchen.**

Siree adalah platform pengadaan B2B fillet ikan **Ready-to-Cook (100% Net Yield, 0% Glazing, SNI 2729:2021 >= 7,0)** dari **Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh** menuju dapur hotel, katering, restoran, dan program **SPPG / MBG** sebelum pukul **05.00 WIB**.

---

## Fitur Utama

- **Katalog Fillet Ready-to-Cook (6 SKU Inti):** Tongkol / Suree (IQF & Chilled), Kakap Merah (IQF & Chilled), Tenggiri (IQF), dan Kerapu (IQF) dengan foto fillet/utuh, filter zona suhu (`IQF -18,5°C` vs `Chilled -1,2°C`), mode Grid & Tabel B2B, serta Smart Reorder.
- **Kontrak Price Lock (1-3 Bulan) & Kuota:** Perlindungan harga terhadap fluktuasi musiman Aceh, kalkulator penghematan spot vs kontrak, pengajuan & persetujuan Top-Up kuota oleh CFO, serta akuntansi kredit/TOP mitra.
- **4 Agen AI dengan Gerbang Persetujuan Manusia (HITL):**
  - **Agen 1 (Prediksi Restock):** Membaca histori pemakaian, sisa kuota kontrak, dan stok Cold Storage untuk menyusun draf PO yang disetujui 1-klik oleh Chef / SPPG.
  - **Agen 2 (Billing & SPPG Audit Pack):** Merekonsiliasi berat aktual POD vs PO, menghitung PPh Final 0,5% atau PPN PKP 11%, membekukan faktur sengketa ke CFO, dan menerbitkan bundel 4 dokumen SPPG Audit Pack.
  - **Agen 3 (Cold-Chain & Rute Pagi):** Memantau ambang suhu Chilled (`-2°C s.d. 0°C`) & Frozen / IQF (`-18°C s.d. -20°C`), memisahkan Cold-Chain Delivery dan Direct Pickup Hub Lampulo (`Rp 0`), serta mewajibkan verifikasi fisik reusable ice gel.
  - **Agen 4 (Asisten Siree):** Panduan portal interaktif dengan deep-link navigasi dan eskalasi otomatis ke Tim Admin Siree via WhatsApp untuk negosiasi khusus atau komplain.
- **Processing Hub Lampulo & Dampak ESG:** Seleksi mutu organoleptik SNI (penolakan otomatis di bawah `7,0`), sinkronisasi stok Cold Storage, pencatatan hasil samping ikan menuju mitra Maggot BSF Aceh Besar, serta cetak Sertifikat Dapur Hijau dan ekspor CSV.
- **Keamanan & Integritas Data:** Autentikasi JWT, RBAC 4 peran, anti-IDOR lintas mitra, Zero Client-Side Price Trust, transaksi order atomik, state machine pesanan dengan rollback stok/kuota, dan header keamanan termasuk CSP.

---

## Arsitektur Singkat

```text
server.js                  Entry point Express (static public/, CSP, CORS, error handler)
public/                    Frontend pure light-mode Varian B (index.html, index.css, app.js, motion.js, assets/)
src/
  config/env.js            Konfigurasi environment & validasi JWT produksi
  db/database.js           Repository dual-mode (memory untuk lokal/tes & PostgreSQL transaksional)
  db/seedBandaAceh.js      Data awal realistis PPS Kutaraja Lampulo & 4 peran operasional
  lib/deterministic.js     Kalkulasi pasti Price Lock, rendemen 50%, pajak, suhu, SNI, dan ESG
  lib/llmClient.js         Klien LLM server-side (@google/genai / OpenAI) dengan fallback aman
  agents/                  Central Orchestrator & 4 agen domain (demand, billing, coldChain, concierge)
  middleware/              Autentikasi JWT, RBAC, security headers, CORS allowlist, rate limiter
  routes/                  REST API (/api/*) & Orchestrator (/api/orchestrator/*)
  schemas/validators.js    Validasi payload Zod
supabase/migrations/       4 migrasi SQL idempoten (001-004) untuk PostgreSQL / Supabase
scripts/seed-postgres.js   Skrip seed idempoten ke PostgreSQL (npm run db:seed)
tests/                     5 suite verifikasi otomatis (backend, keamanan, Agen 4, E2E, UI audit)
```

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js >= 20**.

```bash
npm install
cp .env.example .env.local
npm start
```

Buka `http://localhost:3000`. Tanpa `DATABASE_URL`, server otomatis berjalan pada `DB mode: memory` dengan data awal Banda Aceh yang langsung siap dipakai.

### Akun Demo Operasional (4 Peran)

| Peran | Email | Kata Sandi | Akses Utama |
|---|---|---|---|
| Chef / Pengelola SPPG | `chef@sppg-bandaaceh.id` | `SireeChef#2026!` | Katalog, Keranjang, Kontrak, HITL Agen 1, Komplain |
| Chef Hotel Mitra | `chef@hermespalace.id` | `SireeChef#2026!` | Katalog, Kontrak Price Lock, Pesanan Mitra |
| CFO / Keuangan Siree | `cfo@siree.id` | `SireeCFO#2026!` | Verifikasi e-Faktur HITL Agen 2, Approval Top-Up |
| Staf Logistik Cold-Chain | `logistik@siree.id` | `SireeLogistik#2026!` | Monitor Suhu, Rute Pagi, HITL Agen 3, Progres Kirim |
| Admin Hub Lampulo | `admin@siree.id` | `SireeAdmin#2026!` | Kontrol Penuh 4 Agen, Inbound QC SNI, Zero Waste |

---

## Pengujian & Build

```bash
# Cek sintaks seluruh 19 berkas JS (backend, frontend, skrip seed)
npm run build

# Jalankan seluruh 5 suite verifikasi otomatis
npm test
```

Suite individual:
- `npm run test:backend` (Deterministic engine + Agen 1, 2, 3 + HITL)
- `npm run test:security` (Isolasi static root, CSP, CORS, JWT, anti-IDOR, RBAC, Zero Client-Side Price Trust)
- `npm run test:agent4` (Public config, Asisten Siree, tiket eskalasi, cache orchestrator)
- `npm run test:e2e` (Alur penuh E2E, transaksi atomik, state machine, persistensi komplain, guard bayar 409)
- `npm run test:ui` (Audit 120 tombol & 9 form terhubung, 0 dead button, 0 duplicate ID, kontras WCAG AA)

---

## Migrasi Database (Supabase / PostgreSQL) & Deploy Vercel

1. Jalankan 4 berkas migrasi secara berurutan di Supabase SQL Editor:
   - `supabase/migrations/001_siree_schema_rls.sql`
   - `supabase/migrations/002_siree_auth_persistence.sql`
   - `supabase/migrations/003_siree_non_agent_alignment.sql`
   - `supabase/migrations/004_siree_order_complaints.sql`
2. Set `DATABASE_URL` di `.env.local`, lalu isi data awal secara idempoten:
   ```bash
   npm run db:seed
   ```
3. Pada Vercel Environment Variables, wajib isi variabel berikut (lihat `.env.example`):
   - `NODE_ENV=production`
   - `DATABASE_URL` (connection string PostgreSQL / Supabase)
   - `JWT_SECRET` (wajib minimal 32 karakter acak di mode produksi)
   - `ALLOWED_ORIGINS` (sertakan URL produksi Vercel Anda, misal `https://siree.vercel.app`)
   - `GEMINI_API_KEY` dan `GEMINI_MODEL` (opsional; tanpa API key, agen otomatis memakai mode kalkulasi lokal)
   - `NEXT_PUBLIC_ADMIN_WA_NUMBER` dan `NEXT_PUBLIC_CONTACT_EMAIL`

---

## Lisensi & Kontak

- **Lisensi:** MIT (`LICENSE`)
- **Tim:** PT Siree Maritim Aceh / Tim Siree
- **Kontak:** `rezaaryandi.id@gmail.com` | WhatsApp `+62 822 6036 2389`
