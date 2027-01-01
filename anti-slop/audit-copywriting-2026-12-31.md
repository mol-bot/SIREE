# Copywriting & B2B Professionalism Audit - Siree Platform

- **Audit ID:** `audit-copywriting-2026-12-31`
- **Lingkup:** Seluruh teks antarmuka yang tampil ke pengguna pada `public/index.html`, `public/app.js`, dan `public/motion.js`
- **Acuan:** `antislop-copywriting` (R-02, R-15, R-16, R-36), `DESIGN.md` v4, serta standar bahasa bisnis B2B Indonesia untuk Executive Chef, CFO, Pengelola SPPG/MBG, dan Admin Hub.

---

## Ringkasan Penilaian Umum

Teks antarmuka Siree sudah bersih dari em-dash (`0` temuan) dan sudah memuat detail domain Banda Aceh yang kuat (`PPS Kutaraja Lampulo`, `SNI 2729:2021`, `BSI`, `Bank Aceh`, `Maggot BSF Aceh Besar`). Namun, kesan profesional B2B saat ini masih terganggu oleh **8 kelompok masalah teks** yang terukur di kode aktif, terutama kebocoran jargon developer/QA (`PRD v2.0`, `JWT`, `Context Fetch DB`, `HARD-BLOCK`, `deterministik di server`), enum database mentah (`KAKAP_MERAH`, `QC_PASSED`, `ESKALASI_CFO`, `PPH_FINAL_05`), dan campuran istilah Inggris-Indonesia yang tidak seragam.

---

## 8 Temuan Utama & Saran Perbaikan (Before -> After)

### 1. Jargon Developer, Arsitektur Internal, dan Label QA Bocor ke UI (HIGH)

| Lokasi | Teks Saat Ini (Before) | Saran Profesional B2B (After) |
|---|---|---|
| `public/index.html` L6 | `Siree \| Platform Rantai Pasok Perikanan B2B & Multi-Agent HITL` | `Siree \| Platform Pasokan Fillet Ikan B2B Banda Aceh` |
| `public/index.html` L41 | `Pilih akun demo cepat sesuai peran untuk masuk melalui autentikasi JWT:` | `Pilih peran operasional untuk mencoba portal Siree:` |
| `public/index.html` L801-810, `public/app.js` L1099-1116 | `Central Orchestrator · 5-Step Execution Stepper`, `Tervalidasi Guardrail · Cache 5 Menit`, `Orchestrator Routing`, `Context Fetch DB`, `Guardrail Deterministik`, `Validasi Skema Data`, `Gerbang HITL Aktif` | `Alur Otomasi & Persetujuan 5 Tahap`, `Tervalidasi Sistem · Sinkronisasi 5 Menit`, `Penerimaan Perintah`, `Penarikan Data Stok`, `Kalkulasi Tarif & Mutu`, `Pemeriksaan Kelengkapan`, `Persetujuan Penanggung Jawab` |
| `public/index.html` L852 | `Uji Eskalasi di Tanya Siree AI` | `Hubungi Bantuan Tanya Siree AI` |
| `public/index.html` L1228, L1232-1233 | `INBOUND TPI & HARD-BLOCK QC SNI`, `Simulasi SNI 8.6`, `Simulasi Tolak SNI 6.4` | `PENERIMAAN TPI & SELEKSI MUTU SNI`, `Contoh Lolos (8,6)`, `Contoh Ditolak (6,4)` |
| `public/index.html` L1426 | `Harga dihitung ulang 100% deterministik di server` | `Tarif kontrak dan harga spot dihitung otomatis sesuai kuota aktif` |
| `public/app.js` L1084 | `0 Guardrail Breach` | `0 Penyimpangan Standar` |
| `public/app.js` L1685 | `Melewati ambang baku PRD v2.0: Chilled (-2°C s.d. 0°C).` | `Melewati ambang baku rantai dingin Siree: Chilled (-2°C s.d. 0°C).` |
| `public/app.js` L1898-1899 | `Jalankan Agen 2 (POD Normal)`, `Uji Selisih Timbangan` | `Buat Draf e-Faktur`, `Simulasi Selisih Timbangan` |
| `public/app.js` L2405 | `Dihitung oleh Deterministic Guardrails Engine Siree.` | `Dihitung berdasarkan standar rendemen 50% Ready-to-Cook PT Siree Maritim Aceh.` |

### 2. Enum Database Mentah (`UPPER_SNAKE_CASE`) Tampil Langsung di Layar & Dokumen Cetak (HIGH)

| Lokasi | Teks Saat Ini (Before) | Saran Profesional B2B (After) |
|---|---|---|
| `public/app.js` L1103, L1727 | `HITL: MENUNGGU_PERSETUJUAN_CHEF`, `Status: MENUNGGU_VERIFIKASI_LOGISTIK` | `Persetujuan: Menunggu Chef`, `Status: Menunggu Verifikasi Logistik` |
| `public/app.js` L1863, L1880 | `AGEN 2 HITL · ESKALASI_CFO` | `VERIFIKASI AGEN 2 · ESKALASI CFO` |
| `public/app.js` L2025-2029 | `KAKAP_MERAH (Chilled)`, `QC_PASSED` | `Kakap Merah (Chilled)`, `Lolos QC` |
| `public/app.js` L2351, L2366 (Audit Pack Cetak) | `Status: MENUNGGU_PEMBAYARAN`, `Pajak (PPH_FINAL_05)` | `Status: Menunggu Pembayaran`, `Pajak (PPh Final 0,5%)` |

### 3. Register Bahasa Terlalu Kasual / Promosional di Beberapa Titik (MEDIUM-HIGH)

| Lokasi | Teks Saat Ini (Before) | Saran Profesional B2B (After) |
|---|---|---|
| `public/index.html` L327, `public/app.js` L330 | `Halo! Masuk atau Ganti Peran (Chef · SPPG · CFO)`, `Halo! Peran Aktif: ...` | `Masuk atau Ganti Peran (Chef · SPPG · CFO)`, `Peran Aktif: ...` |
| `public/index.html` L935 | `KALKULASI KONTRAK TERKUNCI · 100% AKURAT` | `SIMULASI PENGHEMATAN KONTRAK PRICE LOCK` |
| `public/index.html` L1493 | `...atau cara pakai web.` | `...atau panduan penggunaan portal.` |
| `public/index.html` L850, L1493 | `Admin Manusia via WhatsApp` | `Tim Admin Siree via WhatsApp` |

### 4. Campur Aduk Istilah Inggris-Indonesia Tidak Konsisten (MEDIUM-HIGH)

| Lokasi | Teks Saat Ini (Before) | Saran Profesional B2B (After) |
|---|---|---|
| `public/index.html` L590 | `Prediksi Restock & Approval 1-Klik` | `Prediksi Restock & Persetujuan 1-Klik` |
| `public/index.html` L1046 | `ON SCHEDULE` | `SESUAI JADWAL` |
| `public/index.html` L1063 | `Generate Kode Gate Baru` | `Buat Kode Gate Baru` |
| `public/index.html` L1492 | `AGENT 4 · SIREE AI CONCIERGE` (beda dengan `AGEN 1-3`) | `AGEN 4 · ASISTEN SIREE` |
| `public/app.js` L1684, L1830 | `Temperature Breach Terdeteksi`, `Temperature Breach` | `Anomali Suhu Terdeteksi`, `Anomali Suhu` |
| `public/app.js` L1753 | `05.40 WIB · En Route` | `05.40 WIB · Dalam Perjalanan` |
| `public/index.html` L1220, L1308, L1344 | `by-product` | `hasil samping ikan` |

### 5. Format Desimal, Rentang Waktu/Suhu, dan Singkatan Belum Seragam (MEDIUM)

- **Desimal titik vs koma:** UI saat ini mencampur `7.0`, `8.6`, `-18.5°C`, `52.0%`, `1.0 kg/kg`, `12.5 L/kg`, `1.42 kg/kg` dengan `0,5%`, `1,5 kg`, dan `83,3 jam`. Seragamkan seluruh teks tampilan memakai koma desimal Indonesia (`7,0`, `8,6`, `-18,5°C`, `52,0%`, `12,5 L/kg`, `1,42 kg/kg`) kecuali atribut `value` input numerik HTML.
- **Rentang suhu & waktu:** Seragamkan rentang suhu memakai `s.d.` (`-18°C s.d. -20°C`, `-2°C s.d. 0°C`) dan ganti penulisan `(-18..-20°C)` / `(-2..0°C)` di grafik serta kartu HITL. Seragamkan jam pengiriman ke `05.00-06.00 WIB` tanpa spasi yang berubah-ubah.
- **Singkatan tanggung:** Ganti `10 mnt/kg` (`public/app.js` L2002) menjadi `10 menit/kg`, dan pastikan nominal Rupiah konsisten memakai spasi `Rp 62.000` (bukan `Rp62.000` di sebagian pesan toast/API).

### 6. Pengulangan Copy pada Beranda & Ringkasan (MEDIUM)

- **Hero Slide 2 vs Spotlight Kiri (`public/index.html` L543 vs L685):** Keduanya memakai kalimat hampir kembar (`Lindungi ... dengan plafon kuota fleksibel dan persetujuan CFO ...`). Ubah Spotlight Kiri agar lebih spesifik ke kalkulator: `"Bandingkan tarif kontrak 1-3 bulan terhadap harga spot musiman Aceh dan hitung estimasi penghematan dapur Anda."`
- **Pita Overview vs 4 KPI di bawahnya (`public/index.html` L774-783 vs `public/app.js` L1068-1085):** Label chip pita bisa membedakan fungsi secara halus (`Kesiapan Stok`, `Jadwal Kirim Pagi`, `Perlu Persetujuan`) agar tidak menjiplak persis judul kartu KPI tepat di bawahnya.

### 7. Subjudul Masthead Terlalu Padat di Beberapa Halaman (LOW-MEDIUM)

- `public/app.js` L30 (`#view-overview`): `Sinkronisasi real-time Processing Hub PPS Kutaraja Lampulo · Central Orchestrator & Guardrail Deterministik` -> `Pemantauan stok PPS Kutaraja Lampulo, persetujuan pengadaan, dan status rantai dingin.`
- `public/app.js` L55 (`#view-hub`): `Penerimaan ikan TPI Lampulo, tolak otomatis QC SNI < 7.0, kontrol rendemen fillet 45%-58%, serta log Zero Waste Maggot BSF Aceh Besar.` -> `Pemeriksaan mutu SNI pendaratan TPI, kontrol rendemen fillet 50%, dan pencatatan Zero Waste.`

### 8. Konsistensi Istilah Produk & Nama Peran (LOW)

- **Nama peran di `#authModal` vs `ROLE_LABELS`:** Pastikan konsisten apakah `chef_sppg` disebut `Chef / Pengelola SPPG` di semua tempat, dan `admin` disebut `Admin Hub Lampulo` (saat ini di kartu demo disebut `CEO / Operasional Hub PPS Kutaraja Lampulo` padahal di utility bar disebut `Admin Hub PPS Lampulo`).
- **Konsistensi nama fitur bantuan:** Di tombol mengambang tertulis `Tanya Siree AI`, di utility bar `Bantuan`, di modal chat `Agen 4 Concierge`. Menyeragamkan subtitle chat menjadi `Asisten Portal Siree · Panduan & Eskalasi Tim Admin` terasa jauh lebih matang.

---

## Catatan Penting Saat Eksekusi Nanti
- Pastikan seluruh perubahan teks tetap mempertahankan **0 em-dash (`—`)**, **0 en-dash (`–`)**, dan tidak mengubah teks yang diuji oleh `tests/tahap5-ui-audit.js` (misal `"Portal Operasional Siree"` di `tests/tahap5-e2e-verify.js` L31).
