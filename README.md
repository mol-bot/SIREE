<div align="center">

<img src="./public/assets/siree-logo.png" alt="Logo Siree" width="76" height="76" />

# Siree

**Platform Rantai Pasok Fillet Ikan B2B Banda Aceh**

*The Flow of Trust, Connecting the Ocean to Every Kitchen.*

[![CI](https://github.com/mol-bot/SIREE/actions/workflows/ci.yml/badge.svg)](https://github.com/mol-bot/SIREE/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-155B78?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.21-123B4A?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-19787E?logo=postgresql&logoColor=white)
![AI Orchestration](https://img.shields.io/badge/4_Agen_AI-HITL_Guardrails-155B78)
![License](https://img.shields.io/badge/License-MIT-4B5D63)

[Pratinjau Antarmuka](#pratinjau-antarmuka) · [Alur Sistem](#alur-operasional--arsitektur) · [Fitur Utama](#fitur-utama) · [Menjalankan Lokal](#menjalankan-secara-lokal) · [Pengujian](#pengujian--build) · [Deploy](#migrasi-database-supabase--postgresql--deploy-vercel)

<br />

<img src="./docs/screenshots/home-desktop.webp" alt="Tampilan Beranda Portal Siree Desktop" width="100%" />

</div>

---

Siree adalah platform pengadaan B2B fillet ikan **Ready-to-Cook (100% Net Yield, 0% Glazing, SNI 2729:2021 >= 7,0)** dari **Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh** menuju dapur hotel, katering, restoran, dan program **SPPG / MBG** sebelum pukul **05.00 WIB**.

| Standar Mutu | Proteksi Harga | Rantai Dingin | Tata Kelola AI |
| :--- | :--- | :--- | :--- |
| **100% Net Yield**, 0% glazing, seleksi organoleptik **SNI >= 7,0** | Kontrak **Price Lock 1-3 Bulan** terhadap volatilitas musiman Aceh | **IQF (-18°C s.d. -20°C)** & **Chilled (-2°C s.d. 0°C)** tiba **<= 05.00 WIB** | **4 Agen AI** dengan kalkulasi deterministik & **persetujuan HITL** |

---

## Pratinjau Antarmuka

Antarmuka menggunakan sistem desain **Natural Maritime** mode terang murni (spesifikasi lengkap tersedia di [DESIGN.md](./DESIGN.md)).

### Layar Operasional Desktop

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/overview-desktop.webp" alt="Ringkasan Operasional dan Antrean Persetujuan HITL" width="100%" />
      <br />
      <strong>Ringkasan Operasional & Antrean HITL</strong><br />
      <sub>Pantauan stok Cold Storage Lampulo, rute pagi 05.00 WIB, kepatuhan SNI, dan antrean persetujuan agen.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/catalog-desktop.webp" alt="Katalog Fillet Ready-to-Cook IQF dan Chilled" width="100%" />
      <br />
      <strong>Katalog Fillet Ready-to-Cook (6 SKU Inti)</strong><br />
      <sub>Filter zona suhu IQF/Chilled, foto fillet dan fisik utuh, Smart Reorder, serta mode Grid dan Tabel B2B.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/contracts-desktop.webp" alt="Kontrak Price Lock dan Grafik Harga Spot vs Kontrak" width="100%" />
      <br />
      <strong>Kontrak Price Lock (1-3 Bulan) & Kuota</strong><br />
      <sub>Pemantauan kuota kontrak, pengajuan Top-Up ke CFO, plafon kredit mitra, dan kurva simulasi harga spot vs kontrak.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/coldchain-desktop.webp" alt="Pemantauan Suhu Cold-Chain dan Rute Pagi" width="100%" />
      <br />
      <strong>Cold-Chain & Rute Pagi (05.00 WIB)</strong><br />
      <sub>Deteksi anomali suhu kabin, kurva telemetri IQF/Chilled, Direct Pickup Rp 0, dan verifikasi reusable ice gel.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/billing-desktop.webp" alt="e-Faktur B2B dan SPPG Audit Pack" width="100%" />
      <br />
      <strong>e-Faktur & SPPG Audit Pack</strong><br />
      <sub>Rekonsiliasi POD vs PO oleh CFO, pilihan PPh Final 0,5% atau PPN PKP 11%, proteksi faktur sengketa, dan cetak 4 dokumen audit.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/hub-desktop.webp" alt="Hub Lampulo Seleksi Mutu SNI dan Limbah Maggot BSF" width="100%" />
      <br />
      <strong>Hub Lampulo & Dampak ESG</strong><br />
      <sub>Validasi skor organoleptik SNI (penolakan otomatis di bawah 7,0), kontrol rendemen 45%-58%, dan limbah ke Maggot BSF.</sub>
    </td>
  </tr>
</table>

### Pengalaman Mobile (390px)

<div align="center">
<table>
  <tr>
    <td align="center" valign="top">
      <img src="./docs/screenshots/home-mobile.webp" alt="Tampilan Beranda Mobile Siree" width="270" />
      <br />
      <strong>Beranda Mobile</strong><br />
      <sub>Header 1 baris 56px, pencarian lipat, dan navigasi bawah 5 tab.</sub>
    </td>
    <td align="center" valign="top">
      <img src="./docs/screenshots/cart-mobile.webp" alt="Keranjang Pengadaan B2B Mobile Siree" width="270" />
      <br />
      <strong>Keranjang B2B & Price Lock</strong><br />
      <sub>Stepper kuantitas langsung, kalkulasi kuota kontrak, dan pilihan jadwal kirim pagi.</sub>
    </td>
  </tr>
</table>
</div>

---

## Alur Operasional & Arsitektur

### Rantai Pasok PPS Kutaraja Lampulo ke Dapur Mitra

```mermaid
flowchart LR
    TPI["TPI Kutaraja Lampulo"] --> QC["Seleksi Mutu SNI (>= 7,0)"]
    QC -->|"Skor < 7,0"| REJ["Tolak Batch di Hulu"]
    QC -->|"Lolos QC"| FIL["Fillet Ready-to-Cook (100% Net Yield)"]
    FIL --> COLD["Cold Storage IQF / Chilled"]
    FIL --> BSF["Hasil Samping ke Maggot BSF (Zero Waste)"]
    COLD --> RUTE["Armada 05.00 WIB / Direct Pickup Rp 0"]
    RUTE --> DAPUR["Dapur Hotel, Katering & SPPG"]
```

### Arsitektur Aplikasi & Orkestrasi 4 Agen AI (HITL)

```mermaid
flowchart LR
    USER["Chef / CFO / Logistik / Admin"] --> API["Express API (JWT + RBAC + Zod)"]
    API --> DET["Kalkulasi Deterministik Server"]
    API --> ORCH["Central Orchestrator"]
    ORCH --> A1["Agen 1: Prediksi Restock"]
    ORCH --> A2["Agen 2: e-Faktur & Audit"]
    ORCH --> A3["Agen 3: Cold-Chain & Rute"]
    ORCH --> A4["Agen 4: Asisten & Eskalasi WA"]
    A1 & A2 & A3 --> HITL["Gerbang Persetujuan Manusia (HITL)"]
    DET & HITL & A4 --> DB[("PostgreSQL / Supabase atau Memory Mode")]
```

---

## Fitur Utama

- **Katalog Fillet Ready-to-Cook (6 SKU Inti):** Tongkol / Suree (IQF & Chilled), Kakap Merah (IQF & Chilled), Tenggiri (IQF), dan Kerapu (IQF) dengan foto fillet dan fisik utuh, filter zona suhu (`IQF -18,5°C` vs `Chilled -1,2°C`), mode Grid dan Tabel B2B, serta Smart Reorder.
- **Kontrak Price Lock (1-3 Bulan) & Kuota:** Perlindungan harga terhadap fluktuasi musiman Aceh, kalkulator penghematan spot vs kontrak, pengajuan dan persetujuan Top-Up kuota oleh CFO, serta akuntansi kredit/TOP mitra.
- **4 Agen AI dengan Gerbang Persetujuan Manusia (HITL):**
  - **Agen 1 (Prediksi Restock):** Membaca histori pemakaian, sisa kuota kontrak, dan stok Cold Storage untuk menyusun draf PO yang disetujui 1-klik oleh Chef / SPPG.
  - **Agen 2 (Billing & SPPG Audit Pack):** Merekonsiliasi berat aktual POD vs PO, menghitung PPh Final 0,5% atau PPN PKP 11%, membekukan faktur sengketa ke CFO, dan menerbitkan bundel 4 dokumen SPPG Audit Pack.
  - **Agen 3 (Cold-Chain & Rute Pagi):** Memantau ambang suhu Chilled (`-2°C s.d. 0°C`) dan Frozen / IQF (`-18°C s.d. -20°C`), memisahkan Cold-Chain Delivery dan Direct Pickup Hub Lampulo (`Rp 0`), serta mewajibkan verifikasi fisik reusable ice gel.
  - **Agen 4 (Asisten Siree):** Panduan portal interaktif dengan deep-link navigasi dan eskalasi otomatis ke Tim Admin Siree via WhatsApp untuk negosiasi khusus atau komplain.
- **Processing Hub Lampulo & Dampak ESG:** Seleksi mutu organoleptik SNI (penolakan otomatis di bawah `7,0`), sinkronisasi stok Cold Storage, pencatatan hasil samping ikan menuju mitra Maggot BSF Aceh Besar, serta cetak Sertifikat Dapur Hijau dan ekspor CSV.
- **Keamanan & Integritas Data:** Autentikasi JWT, RBAC 4 peran, anti-IDOR lintas mitra, Zero Client-Side Price Trust, transaksi order atomik, state machine pesanan dengan rollback stok/kuota, dan header keamanan termasuk CSP.

---

## Struktur Proyek

```text
server.js                  Entry point Express (static public/, CSP, CORS, error handler)
public/                    Frontend pure light-mode Varian B (index.html, index.css, app.js, motion.js, assets/)
docs/screenshots/          Tangkapan layar antarmuka desktop dan mobile untuk dokumentasi
DESIGN.md                  Spesifikasi sistem desain Natural Maritime (Varian B)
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
.github/workflows/ci.yml   Pipeline CI GitHub Actions (Node 20.x & 22.x)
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
| :--- | :--- | :--- | :--- |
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

| Perintah | Cakupan Pengujian |
| :--- | :--- |
| `npm run test:backend` | Deterministic engine, Agen 1, 2, 3, dan gerbang HITL |
| `npm run test:security` | Isolasi static root, CSP, CORS, JWT, anti-IDOR, RBAC, Zero Client-Side Price Trust |
| `npm run test:agent4` | Konfigurasi publik, Asisten Siree, tiket eskalasi, cache orchestrator |
| `npm run test:e2e` | Alur penuh E2E, transaksi atomik, state machine, persistensi komplain, guard bayar 409 |
| `npm run test:ui` | Audit 120 tombol & 9 form terhubung, 0 dead button, 0 duplicate ID, kontras WCAG AA |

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
3. Pada Vercel Environment Variables, wajib isi variabel berikut (lihat [.env.example](./.env.example)):
   - `NODE_ENV=production`
   - `DATABASE_URL` (connection string PostgreSQL / Supabase)
   - `JWT_SECRET` (wajib minimal 32 karakter acak di mode produksi)
   - `ALLOWED_ORIGINS` (sertakan URL produksi Vercel Anda, misal `https://siree.vercel.app`)
   - `GEMINI_API_KEY` dan `GEMINI_MODEL` (opsional; tanpa API key, agen otomatis memakai mode kalkulasi lokal)
   - `NEXT_PUBLIC_ADMIN_WA_NUMBER` dan `NEXT_PUBLIC_CONTACT_EMAIL`

---

## Lisensi & Kontak

- **Lisensi:** MIT ([LICENSE](./LICENSE))
- **Tim:** PT Siree Maritim Aceh / Tim Siree
- **Kontak:** `rezaaryandi.id@gmail.com` | WhatsApp `+62 822 6036 2389`
