# Audit UI/UX Siree, 1 Januari 2027

- **Lingkup:** 7 layar utama, modal masuk, keranjang, chat, dan drawer mobile. Diuji di lebar 1440px dan 390px.
- **Metode:** 19 tangkapan layar Firefox headless dengan data seed asli dan 3 peran (Admin, Chef SPPG, CFO). Ditambah pemeriksaan otomatis atas DOM dan CSS, lalu setiap temuan dicocokkan ke kode.
- **Bukti:** `qa/uiux-audit-2027-01-01/` (01 sampai 19). Untuk mengulang, jalankan `HOME=/tmp/ff-home MOZ_DISABLE_CONTENT_SANDBOX=1 node qa/shoot.js qa/<folder>`.

## Yang sudah baik
- Palet, tipografi, dan gaya Varian B konsisten di semua layar. Tidak ada overflow horizontal di 390px.
- Hero, kartu komoditas, dan tabel e-Faktur terbaca bersih dan punya hierarki yang jelas.
- Keranjang menampilkan estimasi penghematan Price Lock. Ini sinyal nilai yang kuat untuk pembeli B2B.

## Temuan

### Tinggi (alur rusak atau data menyesatkan)

| # | Temuan | Bukti | Usulan |
|---|---|---|---|
| 1 | CFO melihat tombol merah `Laporkan Komplain`, padahal API menolak CFO. `PUT /orders/:id/status` hanya menerima `chef_sppg`, `logistics`, dan `admin`, jadi CFO yang mengklik akan mendapat galat 403. Isi komplain juga tidak pernah tersimpan (temuan sebelumnya). | `13-billing-desktop.png`, `14-billing-mobile.png`, `public/app.js` L501, `src/routes/api.js` L599 | Tampilkan tombol hanya jika `can('complain')`. Simpan kategori dan catatan komplain di backend. |
| 2 | Ringkasan e-Faktur menulis `Menunggu / Eskalasi: 0 Aktif`, padahal tabel tepat di bawahnya berisi 1 faktur `Menunggu Verifikasi CFO`. Status itu tidak ikut dihitung, tidak punya pill filter, dan barisnya tidak menawarkan aksi verifikasi untuk CFO. Akibatnya CFO menemui jalan buntu. | `13-billing-desktop.png`, `public/app.js` L2053-L2054, `public/index.html` L1150-L1153 | Masukkan `MENUNGGU_VERIFIKASI_CFO` ke hitungan dan filter. Beri baris itu tombol `Verifikasi` untuk CFO. |
| 3 | Konsol hasil QC di Hub sudah menampilkan `LOLOS QC · Batch memenuhi standar...` saat halaman dibuka, sebelum ada batch yang dikirim. Ini status sukses palsu. | `15-hub-desktop.png`, `public/index.html` L1269-L1271 | Ganti isi awal dengan petunjuk netral, misalnya `Hasil validasi akan muncul di sini.` |
| 4 | Navigasi punya tiga permukaan dengan tiga set nama untuk tujuan yang sama (lihat tabel di bawah). | `03`, `04`, `19` | Pakai satu nama per tujuan di semua permukaan. |
| 5 | Di mobile, bagian chrome memakan 26% layar. Header sticky 3 baris setinggi 160px ditambah bottom nav 56px, total 216 dari 844px. Akibatnya konten pertama di Cold-Chain baru muncul di y=690. Tab Kontrak dan Hub juga tidak ada di bottom nav. | `04`, `10`, `12`, `14`, `public/index.css` L399 | Di bawah 820px, sembunyikan kolom cari saat scroll atau pindahkan ke ikon. Hapus utility bar di mobile. |
| 6 | Ada dua tombol untuk aksi yang sama di satu layar. Di Cold-Chain, `Audit Suhu Agen 3` (banner) dan `Jalankan Agen 3` (kartu) sama-sama memicu `COLD_CHAIN_CHECK`. Di Ringkasan, tombol masthead dan state kosong Agen 1 sama-sama memicu `STOCK_CHECK`. | `11`, `05` | Sisakan satu tombol per aksi per layar. |

Nama tujuan navigasi saat ini:

| Tujuan | Nav desktop | Bottom nav mobile | Drawer mobile | Utility bar |
|---|---|---|---|---|
| Ringkasan | Ringkasan | Ringkasan | Ringkasan & Multi-Agent | |
| Cold-Chain | Rute Pagi | Cold-Chain | Cold-Chain & Rute Pagi | |
| e-Faktur | e-Faktur | Audit | e-Faktur & Audit SPPG | Audit SPPG |
| Hub | Hub | (tidak ada) | Hub Lampulo & ESG | Hub & ESG |
| Kontrak | Kontrak | (tidak ada) | Kontrak Price Lock | |

### Menengah

| # | Temuan | Bukti | Usulan |
|---|---|---|---|
| 7 | Ringkasan mengulang dirinya sendiri. Subjudul masthead dan subjudul band foto hampir sama kalimatnya. Ini sebagian akibat pemangkasan teks saya sebelumnya. Chip band (`1.230 kg`, `0 Aksi`) juga mengulang baris KPI tepat di bawahnya, sementara `2 Kirim` di chip dan `3 Dapur` di KPI membingkai data yang sama dengan dua cara. | `05-overview-desktop.png` | Hapus chip dari band atau hapus KPI yang terduplikasi. Beri band kalimat yang berbeda. |
| 8 | Stepper 5 tahap tampil statis dengan langkah 5 berwarna kuning menunggu, padahal belum ada run aktif. Ini menyiratkan proses yang sebenarnya tidak berjalan. Judulnya masih memuat `(Central Orchestrator)`. | `05-overview-desktop.png` | Tampilkan stepper hanya saat ada run. Hapus jargon di judul. |
| 9 | Foto katalog tidak membedakan SKU. Tongkol IQF dan Tongkol Chilled memakai foto yang identik, dan Kakap, Tenggiri, serta Kerapu tampak hampir sama (fillet merah muda di atas es). Selain itu Beranda menampilkan 5 kartu di bawah judul "Komoditas inti", sementara mega menu menulis "4 Komoditas Inti". | `03`, `07` | Pakai foto per SKU, atau beri label zona suhu di atas foto. Samakan jumlah komoditas inti. |
| 10 | Bar progres di kartu katalog punya dua arti. Bisa berarti `Kuota Terpakai 82%` (oranye) atau stok `Siap Kirim` (teal), dengan bentuk visual yang sama di posisi yang sama. | `07-catalog-desktop.png` | Pisahkan keduanya. Kuota kontrak cukup ditampilkan sebagai teks. |
| 11 | Ada tiga masalah grafik. Label ambang `Batas Maks. Chilled (0°C)` menimpa garis data. Eyebrow `3 LOG DB (BASELINE SIMULASI)` membocorkan istilah demo ke pengguna. Sumbu Y grafik kontrak memakai `86k` (gaya Inggris). | `11`, `09` | Pindahkan label ambang ke tepi kanan. Ganti eyebrow menjadi `Data contoh`. Pakai `86 rb`. |
| 12 | Di keranjang mobile, `Rp` terpisah dari angkanya ke baris baru (`Rp` / `2.480.000`). Jumlah hanya bisa diubah per 5 kg tanpa input langsung. `Estimasi Tagihan` juga tidak menjelaskan apakah pajak sudah termasuk. | `18-cart-mobile.png` | Pakai spasi tak terputus di `fmtRp`. Tambahkan input jumlah. Tulis `Estimasi Tagihan (sebelum pajak)`. |
| 13 | Header punya beberapa masalah. Ada tautan `Reset` di sebelah tombol Cari. Utility bar mengulang tujuan nav utama (`Audit SPPG`, `Hub & ESG`). Teks peran terpotong di semua lebar layar (`Muhammad H...`). | `03`, `05` | Hapus `Reset` dan tautan duplikat. Ringkas teks peran menjadi nama peran saja. |

### Rendah

| # | Temuan | Bukti | Usulan |
|---|---|---|---|
| 14 | Skala tipografi punya 20 ukuran berbeda (10px sampai 42px). 22 deklarasi berukuran 10-11px, termasuk `.status-badge` dan `.hitl-guardrail-foot` yang berisi teks untuk dibaca. | `public/index.css` | Kunci skala di 6-7 ukuran. Teks yang dibaca minimal 12px. |
| 15 | Ada dua warna primer, `btn-deep` (#123B4A) dan `btn-primary` (#155B78), untuk tingkat aksi yang sama. | `15`, `public/app.js` renderBilling | Pakai satu warna primer. |
| 16 | Nama di data seed memuat peran (`Muhammad Hafidhul Sultan (CEO / Operasional Hub)`), padahal label perannya `Admin Hub Lampulo`. | `19-drawer-mobile.png`, `src/db/seedBandaAceh.js` | Pisahkan nama dan peran di seed. |

## Urutan perbaikan yang disarankan
1. Butir 1, 2, dan 3. Ketiganya menyesatkan pengguna atau berujung galat, dan perbaikannya kecil.
2. Butir 4 dan 6. Penyeragaman nama dan penghapusan duplikat, murni di frontend.
3. Butir 5. Perlu keputusan desain soal header mobile.
4. Butir 7 sampai 13, lalu 14 sampai 16.
