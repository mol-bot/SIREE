# Full-Project Audit (Non-Agent Scope) - Siree B2B Platform

- **Audit ID:** `audit-non-agent-2026-12-31`
- **Commit Dasar:** `bc32d43` (branch `feat/ui-redesign-varian-b`, pasca penutupan 6 temuan P0)
- **Lingkup:** Seluruh stack non-agent (`public/`, `server.js`, `src/config/env.js`, `src/middleware/`, `src/routes/api.js`, `src/schemas/validators.js`, `src/lib/deterministic.js`, `src/db/`, `supabase/migrations/`, `vercel.json`, `package.json`, `tests/`, dan Git hygiene)
- **Dikecualikan sesuai permintaan:** Seluruh lapisan Multi-Agent AI (`src/agents/*`, `src/lib/llmClient.js`, `src/routes/orchestrator.js`, konfigurasi LLM/Gemini)

---

## Ringkasan Kesiapan Pasca P0 (Non-Agent)

| Lapisan | Status | Bukti Terukur |
|---|---|---|
| **Deployment (`vercel.json`)** | **SIAP (PASS)** | Route `/api/(.*)`, `/assets/(.*)`, dan `/(index.css\|app.js\|motion.js\|index.html)` lengkap dan teruji di `tests/tahap5-e2e-verify.js` (#7). |
| **Frontend UI/UX & XSS (`public/`)** | **SIAP + PERLU COMMIT** | 118/118 tombol & 9/9 form terhubung, 0 broken asset refs (16/16 ada), 0 unescaped `innerHTML` dari 32 template block, WCAG AA lulus. Ada perubahan media baru yang belum di-commit serta 1 raw hex `#dce7e6` di `.spotlight-media`. |
| **P0 Core Data Integrity** | **SELESAI (PASS)** | Guard bayar `LUNAS`/`ESKALASI_CFO`/`DISPUTED`, simpan `npwp`, volume riil tanpa `+ 420 kg`, `createOrderAtomic()`, 0 `.catch(() => {})`, dan tabel `public.app_users` semua lulus uji. |
| **Security & Middleware (`server.js`, `src/middleware/`)** | **PERLU HARDENING (P1)** | Belum ada header CSP, belum ada `trust proxy`, rate limiter `Map` tanpa pruning, dan endpoint `cold-chain`/`hub` belum di-scope per peran/mitra. |
| **Backend Domain & Order Lifecycle (`src/routes/api.js`)** | **PERLU PERBAIKAN (P1-P2)** | Belum ada state machine status order, rollback `CANCELLED` hilang, `POST /api/hub/inbound` tidak menambah stok Cold Storage & tidak menolak `net_fillet_kg > raw_weight_kg`, `credit_used_rp` tidak diperbarui, duplikasi kontrak aktif dibiarkan, dan ID masih `Math.random()` 3-4 digit. |
| **PostgreSQL Schema & Seed (`supabase/`, `src/db/`)** | **PERLU PENYELARASAN (P1)** | `002_siree_auth_persistence.sql` belum menyediakan seed/skrip akun operasional awal, kolom reviewer SQL bertipe `UUID` sedangkan aplikasi memakai nama string, dan tipe `DATE` PostgreSQL belum dinormalisasi ke `YYYY-MM-DD`. |
| **Build, Dependencies & Git Hygiene** | **PERLU PERAPIAN (P3)** | `npm run build` melewatkan 7 file backend non-agent, `@supabase/supabase-js` tidak pernah dipakai, file inti masih untracked, dan `qa/` (26 MB) + `refrensi web.mp4` (38 MB) belum di `.gitignore`. |

---

## Daftar 9 Temuan Aktif (Non-Agent)

### P1 - Security, Integrity & PostgreSQL Operational Readiness

| No | Area | Lokasi | Temuan & Bukti Terukur | Usulan Perbaikan |
|---:|---|---|---|---|
| **1** | **Security Headers, Proxy & Rate Limiter** | `server.js` (L19-L25), `src/middleware/security.js` (L9-L69) | Belum ada `Content-Security-Policy`; belum ada `app.set('trust proxy', 1)` (semua klien di balik Vercel berbagi 1 IP bucket rate-limit); `hits` `Map` di `createRateLimiter` tidak pernah membersihkan entri kadaluarsa. | Tambahkan CSP ketat (self + Google Fonts), aktifkan `app.set('trust proxy', 1)`, dan bersihkan entri `Map` kadaluarsa secara berkala atau saat ukuran melewati ambang. |
| **2** | **Order State Machine & Rollback** | `src/routes/api.js` (L550-L580), `src/db/database.js` | `PUT /api/orders/:id/status` tidak memvalidasi transisi sah (bisa melompat dari `PAID_CLOSED` atau `CANCELLED` ke status lain, dan peran `logistics` bisa menyetel `PAID_CLOSED`/`CANCELLED`); pembatalan `CANCELLED` tidak mengembalikan stok Cold Storage maupun kuota kontrak; perubahan ke `DISPUTED` tidak menandai faktur belum lunas sebagai `ESKALASI_CFO`. | Terapkan tabel transisi status eksplisit per peran, rollback atomik stok + kuota saat `CANCELLED`, dan sinkronkan pembekuan faktur saat order berubah ke `DISPUTED`. |
| **3** | **PostgreSQL Seed & Schema Alignment** | `supabase/migrations/002_siree_auth_persistence.sql`, `001_siree_schema_rls.sql`, `src/db/database.js` | Tabel `public.app_users` di migrasi 002 kosong (tanpa seed akun operasional awal / skrip seed DB); kolom `approved_by`/`verified_by_cfo`/`verified_by` di migrasi 001 bertipe `UUID REFERENCES profiles(id)` sehingga nama reviewer tidak tersimpan di PG; kolom `DATE` (`valid_until`, `due_date`) dari `pg` berupa objek `Date` JS bukan string `YYYY-MM-DD`. | Sediakan skrip seed idempoten `scripts/seed-postgres.js` (atau `npm run db:seed`), tambahkan kolom `*_by_name TEXT` di migrasi `003_siree_non_agent_alignment.sql`, dan normalisasi kolom `DATE` ke `YYYY-MM-DD` di `database.js`. |
| **4** | **Data Scoping Endpoint Hub & Cold-Chain** | `src/routes/api.js` (L692-L810) | `GET /api/cold-chain/logs`, `GET /api/hub/inbound`, dan `GET /api/hub/waste` dapat dibaca penuh oleh `chef_sppg` termasuk `order_id` milik mitra lain dan `revenue_rp` monetisasi limbah internal hub. | Scope `GET /api/cold-chain/logs` untuk `chef_sppg` hanya pada log milik order mitra sendiri atau log unit hub umum tanpa `order_id` mitra lain; batasi detail finansial `revenue_rp` di `/api/hub/waste` untuk `admin`/`cfo` (atau tampilkan agregat non-finansial bagi mitra). |

### P2 - Business Logic, Validation & ID Collision Safety

| No | Area | Lokasi | Temuan & Bukti Terukur | Usulan Perbaikan |
|---:|---|---|---|---|
| **5** | **Inbound QC Stock Sync & Yield Guard** | `src/routes/api.js` (L760-L808), `src/schemas/validators.js` (L80-L87) | `inboundBatchSchema` tidak memvalidasi `net_fillet_kg <= raw_weight_kg` (rendemen > 100% bisa lolos); `POST /api/hub/inbound` yang lolos QC SNI tidak menambahkan `net_fillet_kg` ke `cold_storage_stock_kg` produk yang sesuai (`fish_type` + `storage_mode`). | Tambahkan `.refine((d) => d.net_fillet_kg <= d.raw_weight_kg)` di `inboundBatchSchema` dan sinkronkan penambahan stok produk di Cold Storage secara atomik saat batch QC lolos. |
| **6** | **Credit Accounting & Duplicate Active Contract** | `src/routes/api.js` (L305-L645), `src/db/database.js` | Pembuatan order dan pelunasan faktur tidak memperbarui `mitra.credit_used_rp` (plafon kredit tidak bergerak); `POST /api/contracts` mengizinkan duplikasi kontrak `ACTIVE` untuk pasangan `(mitra_id, product_id)` yang sama. | Tolak `HTTP 409` jika mitra sudah memiliki kontrak `ACTIVE`/`TOPUP_REQUESTED` pada produk yang sama (arahkan ke alur top-up), dan perbarui `credit_used_rp` saat order dibuat / faktur dilunasi / order dibatalkan. |
| **7** | **ID Collision Risk (`Math.random`)** | `src/routes/api.js` (L132, L329, L508, L743, L793) | ID `MITRA-BNA-xxx`, `KONTRAK-PL-2026-xxx`, `ORD-SR-2026-xxxx`, dan `BATCH-LMP-xxx` memakai `Math.random()` 3-4 digit; pada mode PostgreSQL tanpa `ON CONFLICT DO NOTHING`, kolisi ID memicu HTTP 500. | Ganti seluruh generator ID dengan helper deterministik-unik berbasis `crypto.randomBytes` + timestamp base36 (misal `generateCode('SR-2026')`). |

### P3 - Frontend Unstaged Media Polish, Build & Repo Hygiene

| No | Area | Lokasi | Temuan & Bukti Terukur | Usulan Perbaikan |
|---:|---|---|---|---|
| **8** | **Unstaged Media Update, 1 Raw Hex & Static Cache** | `public/index.css` (L1146), `public/index.html`, `public/motion.js`, `public/assets/`, `server.js` (L26-L31) | 21 file modified unstaged + 8 aset baru untracked (`spotlight-*`, `flow-*`); `.spotlight-media` memakai hex mentah `#dce7e6` di luar `:root`; `server.js` melayani `public/` tanpa `Cache-Control` / `maxAge` untuk `/assets/*`. | Ganti `#dce7e6` ke token CSS `:root` (misal `var(--bg-subtle)` atau token baru `--media-placeholder`), tambahkan header `Cache-Control` ramah produksi untuk `/assets/*`, dan commit perubahan media frontend secara terpisah. |
| **9** | **Build Coverage, Unused Dependency & Git Hygiene** | `package.json` (L9, L27-L36), `.gitignore`, `git status` | `npm run build` melewatkan 7 file JS backend non-agent; `@supabase/supabase-js` tidak pernah di-import di seluruh repo; file inti (`001_siree_schema_rls.sql`, `.gitignore`, `.env.example`, `package-lock.json`, `README.md`, `LICENSE`) masih untracked; `qa/` (26 MB), `refrensi web.mp4` (38 MB), `assets/` (8,4 MB) belum diabaikan di `.gitignore`; folder kosong `data/` tersisa. | Perluas `npm run build` ke seluruh file JS proyek, hapus `@supabase/supabase-js` jika tidak dipakai, tambahkan `qa/` dan `*.mp4` ke `.gitignore`, hapus folder kosong `data/`, dan track file inti proyek di Git. |
