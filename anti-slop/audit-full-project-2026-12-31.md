# Full-Project Engineering, Security & Architecture Audit - Siree B2B Platform

- **Audit ID:** `audit-full-project-2026-12-31`
- **Commit Diaudit:** `8886807` (branch `feat/ui-redesign-varian-b`)
- **Lingkup:** Seluruh stack proyek (`public/`, `server.js`, `src/routes/`, `src/middleware/`, `src/db/`, `src/agents/`, `src/lib/`, `src/schemas/`, `supabase/migrations/`, `vercel.json`, `package.json`, `tests/`, dan kebersihan Git)
- **Referensi Spesifikasi:** `PRD_Siree_Platform_B2B.md`, `spesifikasi_arsitektur_multi_agent_ai_orchestrator_siree.md`, dan `DESIGN.md` v4

---

## Ringkasan Skor Kesiapan per Lapisan

| Lapisan | Status | Penilaian Singkat |
|---|---|---|
| **Frontend UI/UX (`public/`)** | **SIAP (PASS)** | 7 layar Varian B + 6 modal/drawer lulus 100% `audit-003-followup` & `audit-ux-pro-max-followup`, 118/118 tombol & 9/9 form terhubung, WCAG AA/1.4.11 lulus, aset WebP teroptimasi, hero direct-drag 6 detik aktif. |
| **Deployment (`vercel.json`)** | **BLOCKER (P0)** | `motion.js` tidak terdaftar di route statis `vercel.json` sehingga di Vercel akan mengembalikan HTML (`SyntaxError`) dan melumpuhkan hero slider, 3 grafik SVG, dan logo wave. |
| **Database & SQL (`src/db/`, `supabase/`)** | **BLOCKER (P0)** | Auth user hanya di memori, 15+ query PostgreSQL menelan error dengan `.catch(() => {})`, mutasi PG gagal pada cold-start serverless karena `findIndex` di `memoryStore`, non-transaksional, dan skema SQL tidak memiliki kolom `daily_usage_kg` / `estimated_kitchen_stock_kg` serta tabel user auth. |
| **Backend API & Business Rules (`src/routes/api.js`)** | **KRITIS (P0)** | `POST /api/invoices/:id/pay` bisa melunasi faktur `DISPUTED`/`ESKALASI_CFO`/`LUNAS`, field `npwp` registrasi dibuang menjadi `null`, volume KPI & ESG diberi offset palsu `+ 420 kg`, kredit mitra tidak terupdate, dan transisi status order tanpa state machine. |
| **Security & Middleware (`server.js`, `src/middleware/`)** | **PERLU HARDENING (P1)** | JWT, RBAC, anti-IDOR, CORS allowlist, dan Zero Client-Side Price Trust sudah berjalan, tetapi belum ada CSP, belum ada `trust proxy`, rate limiter `Map` tanpa eviction, dan `cold-chain`/`hub` belum di-scope per mitra. |
| **Multi-Agent AI (`src/agents/`, `src/config/`)** | **PERLU SINKRONISASI (P1)** | Deterministic guardrails (`deterministic.js`) & Zod output validation solid, tetapi `GEMINI_MODEL` masih `gemini-2.0-flash` (PRD: `gemini-2.5-flash`), HITL Agen 1 memotong stok tanpa cek kecukupan, ID order/kontrak 3-4 digit acak rawan bentrok, dan Agen 2 hanya menerapkan `actualReceivedKg` ke item pertama. |
| **Build, Tests & Repo Hygiene** | **PERLU PERAPIAN (P2)** | 5/5 suite `npm test` lulus di mode `memory`, tetapi `npm run build` hanya memeriksa 7 dari 18 file JS, `@supabase/supabase-js` tidak pernah di-import, file inti (`supabase/`, `vercel.json`, `.gitignore`, `package-lock.json`) masih untracked, dan `qa/` (26 MB) + `refrensi web.mp4` (38 MB) belum masuk `.gitignore`. |

---

## Daftar 12 Temuan Menyeluruh (Terurut Berdasarkan Risiko)

### P0 - Production & Data Integrity Blockers

| No | Area | Lokasi | Temuan & Bukti Terukur | Usulan Perbaikan |
|---:|---|---|---|---|
| **1** | **Deployment** | `vercel.json` (L20-L23) | Route statis hanya cocok `/(index\.css\|app\.js\|index\.html)` sehingga `GET /motion.js` jatuh ke fallback `public/index.html` di Vercel. | Perbarui pola menjadi `/(index\.css\|app\.js\|motion\.js\|index\.html)`. |
| **2** | **Database Auth** | `src/db/database.js` (L103-L118), `supabase/migrations/001_siree_schema_rls.sql` | `findUserByEmail()` hanya membaca `memoryStore.users` dan `createUserAndMitra()` tidak menyimpan akun user ke PostgreSQL. Semua user baru hilang saat restart atau cold-start. | Tambahkan tabel `public.app_users` (atau integrasikan penuh `auth.users` + `profiles`) di migrasi SQL dan baca/tulis user ke PostgreSQL saat `mode === 'postgres'`. |
| **3** | **DB Persistence & Atomicity** | `src/db/database.js` (L156-L620) | 15+ query PostgreSQL memakai `.catch(() => {})` yang menelan kegagalan diam-diam; mutasi (`updateOrderStatus`, `updateContractUsage`, `approveContractTopup`, `resolveEscalationTicket`, `updateAgentRunHitl`) mencari `findIndex` di `memoryStore` dulu sehingga gagal (`null`/404) pada cold-start serverless; pemotongan stok + pemakaian kuota + pembuatan order tidak berada dalam transaksi `BEGIN`/`COMMIT`. | Pisahkan implementasi PostgreSQL dari `memoryStore` (query langsung ke PG saat `mode === 'postgres'`, lempar error nyata tanpa `.catch(() => {})`, dan bungkus pembuatan order + potong stok + update kuota dalam 1 transaksi SQL). |
| **4** | **Backend Payment Guard** | `src/routes/api.js` (L586-L617) | `POST /api/invoices/:id/pay` tidak memeriksa apakah faktur berstatus `ESKALASI_CFO`, sudah `LUNAS`, atau order terkait berstatus `DISPUTED`. Proteksi saat ini hanya di tombol UI. | Tolak HTTP 409 di backend jika `invoice.payment_status === 'ESKALASI_CFO'`, `invoice.payment_status === 'LUNAS'`, atau `linkedOrder.status === 'DISPUTED'`. |
| **5** | **Register NPWP Drift** | `src/schemas/validators.js` (L12-L21), `src/routes/api.js` (L144) | Frontend mengirim field `npwp` dari `#regNpwp`, tetapi `registerSchema` tidak mendefinisikan `npwp` dan `api.js` men-hardcode `npwp: null`. | Tambahkan `npwp: z.string().trim().max(32).optional().nullable()` ke `registerSchema` dan simpan `parsed.data.npwp || null` ke `newMitra` serta query SQL `INSERT INTO public.mitra`. |
| **6** | **Fake Metric Offset** | `src/routes/api.js` (L214, L219, L815) | `GET /api/overview` dan `GET /api/esg` menambahkan offset tetap `+ 420` kg ke total volume fillet sehingga metrik KPI dan ESG tidak sesuai data riil order mitra. | Hapus offset `+ 420` dan hitung murni dari data order riil di database. |

### P1 - Security, Multi-Agent Spec & Domain Logic

| No | Area | Lokasi | Temuan & Bukti Terukur | Usulan Perbaikan |
|---:|---|---|---|---|
| **7** | **SQL Schema vs Agent 1** | `src/agents/demandAgent.js` (L31-L32), `supabase/migrations/001_siree_schema_rls.sql` | `demandAgent.js` membaca `mitra.daily_usage_kg` dan `mitra.estimated_kitchen_stock_kg` yang tidak ada di tabel SQL `public.mitra`; kolom `approved_by`/`verified_by_cfo`/`verified_by` di SQL bertipe `UUID REFERENCES profiles(id)` sementara kode menulis string nama (`req.user.full_name`). | Tambahkan kolom JSONB `daily_usage_kg` & `estimated_kitchen_stock_kg` (atau hitung dari histori order 7 hari) dan selaraskan tipe kolom audit reviewer (`*_by_name TEXT`) di migrasi `002_siree_alignment.sql`. |
| **8** | **Security Hardening** | `server.js`, `src/middleware/security.js`, `src/routes/api.js` (L538-L561, L654) | Belum ada header `Content-Security-Policy`; belum ada `app.set('trust proxy', 1)` untuk IP akurat di balik proxy/Vercel; `hits` `Map` di `createRateLimiter` tidak pernah dibersihkan (memory leak); `PUT /api/orders/:id/status` tidak memvalidasi state machine transisi status dan tidak otomatis membekukan invoice terkait saat status menjadi `DISPUTED`. | Tambahkan CSP ketat (mengizinkan Google Fonts & self), `app.set('trust proxy', 1)`, pembersihan berkala entri rate-limiter, state machine transisi order yang sah, dan pembekuan invoice otomatis saat `status === 'DISPUTED'`. |
| **9** | **Multi-Agent Spec & Safety** | `src/config/env.js` (L46), `.env.example` (L23), `src/agents/orchestrator.js` (L214-L235), `src/agents/billingAgent.js` (L49) | Default `GEMINI_MODEL` masih `gemini-2.0-flash` (PRD menargetkan `gemini-2.5-flash`); HITL Agen 1 memotong stok tanpa memeriksa kecukupan `cold_storage_stock_kg`; ID order/kontrak memakai `Math.random()` 3-4 digit yang rawan tabrakan; Agen 2 hanya menerapkan `actualReceivedKg` pada item index `0`. | Perbarui default model ke `gemini-2.5-flash`, tambahkan cek kecukupan stok di HITL Agen 1, ganti generator ID dengan `crypto.randomBytes`/timestamp unik, dan dukung array `actual_received_items` per SKU di Agen 2. |
| **10** | **Credit & Stock Accounting** | `src/routes/api.js` (L445-L617) | Pembuatan order dan pelunasan invoice belum memperbarui `credit_used_rp` mitra (sehingga indikator kredit di UI kontrak statis), dan pembatalan order (`CANCELLED`) belum mengembalikan stok Cold Storage maupun kuota kontrak. | Sinkronkan `credit_used_rp` saat order/pembayaran TOP dan tambahkan rollback stok + kuota saat status order menjadi `CANCELLED`. |

### P2 - Build, Tests & Repository Hygiene

| No | Area | Lokasi | Temuan & Bukti Terukur | Usulan Perbaikan |
|---:|---|---|---|---|
| **11** | **Repo & Git Hygiene** | `.gitignore`, `git status` | File inti (`supabase/`, `vercel.json`, `.gitignore`, `.env.example`, `package-lock.json`, `README.md`, `LICENSE`) masih untracked; file besar `refrensi web.mp4` (38 MB), `qa/` (26 MB), dan `assets/` mentah (8,4 MB) belum diabaikan di `.gitignore`; 16 file gambar di `public/assets/` berstatus modified unstaged; folder kosong `data/` tersisa. | Tambahkan `qa/` dan `*.mp4` ke `.gitignore`, hapus folder kosong `data/`, pastikan status `public/assets/` bersih, dan track file konfigurasi/migrasi inti di Git. |
| **12** | **Build & Test Coverage** | `package.json` (L9, L27-L36), `tests/` | `npm run build` hanya memeriksa sintaks 7 dari 18 file JS; `@supabase/supabase-js` terpasang di `dependencies` tetapi tidak pernah di-import di seluruh proyek; belum ada tes otomatis untuk blokir bayar faktur `DISPUTED`/`ESKALASI_CFO`, simpan `npwp`, dan state machine order. | Perluas `npm run build` ke seluruh 18 file JS (`server.js`, `src/**/*.js`, `public/*.js`), hapus dependensi `@supabase/supabase-js` yang tidak terpakai (atau gunakan secara nyata), dan tambahkan tes regresi untuk seluruh temuan P0/P1. |
