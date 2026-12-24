# Laporan implementasi Inteligensi Beras Jateng

Tanggal verifikasi: 13 Desember 2026.

> Laporan ini mencatat versi 13 Desember 2026. Sejak 24 Desember 2026 data, HET, evaluasi model, dan tampilan sudah diperbarui mengikuti BAB IV; keterangan terbaru ada di `README.md`.

## 1. Ringkasan hasil

Website diubah menjadi platform penelitian multihalaman dengan identitas `Inteligensi Beras Jateng`. Beranda kini ringkas dan editorial; analisis HET, peta, statistika dataset, prediksi, evaluasi, metodologi, tentang, direktori, dan profil wilayah dipisahkan ke route khusus. Data harga, UMK, prediksi, kebijakan HET, dan geometri tetap dibedakan secara semantik.

## 2. Route

Route utama: `/`, `/eksplorasi/harga-het`, `/eksplorasi/peta`, `/eksplorasi/statistika`, `/wilayah`, `/prediksi`, `/evaluasi-model`, `/metodologi`, `/tentang`, dan `/wilayah/:kode-bps`. Seluruh 35 kode BPS mempunyai halaman detail unik. Kode wilayah salah dan route umum salah memiliki state 404.

## 3. Data yang ditemukan dan digunakan

| Data | Temuan | Integrasi |
| --- | --- | --- |
| Harga | 66.461 observasi, 35 wilayah, 2.083 tanggal, 2021-01-03–2026-10-11 | kode BPS empat digit |
| UMK | enam workbook BPS 2021–2026, masing-masing 35 nilai Rp/bulan | exact join kode BPS, 35/35 |
| Prediksi | target 2026-10-12, 35 baris, 25 numerik, 10 kosong | mapping eksplisit nama→kode BPS, status sumber divalidasi |
| HET | sheet workbook kosong | konfigurasi Rp13.500/kg, efektif 2025-08-22 |
| Geometri | 35 Polygon/MultiPolygon | exact join kode BPS, inset Karimunjawa |
| Evaluasi model | artefak metrik/model tidak ditemukan | ditampilkan sebagai belum tersedia |

Tidak ada nilai kosong yang diganti dengan angka buatan. Harga prediksi tidak dipakai sebagai harga aktual.

## 4. Perubahan utama

- Navbar sticky dengan dropdown Eksplorasi, active state, keyboard, menu mobile, dan tema persisten.
- Beranda tidak lagi memuat tabel/grafik 35 wilayah yang panjang.
- Harga–HET memakai status aktual, grafik diverging berpusat nol, tabel hanya beraksi `Detail`, dan pilihan 10/20/Semua.
- Peta memakai panel 70/30 di desktop, panel bawah di mobile, pencarian/filter, highlight, inset Karimunjawa, serta tooltip portal dengan flip/shift dan viewport padding.
- Statistika Data terpisah dari Evaluasi Model dan memuat statistik distribusi, histogram, tren bulanan, boxplot, kelengkapan, missing, dan outlier IQR.
- Prediksi memakai file asli, menampilkan 25 nilai dan 10 status belum tersedia, tanpa interval rekaan.
- Direktori menyediakan akses non-peta ke seluruh profil.
- Detail wilayah memiliki tab Ringkasan, Tren Harga, Prediksi, Evaluasi Model, dan Sumber Data; posisi scroll dibuka dari atas dan konteks daftar dipulihkan saat kembali.
- Seluruh copy brand, metadata, breadcrumb, footer, dan title browser dikonsistenkan.
- Raw text `svg`, catatan lama, aksi Bandingkan, drawer/modal detail, dan klaim real-time dihapus.

## 5. Formula

- Status: `aktual > HET`, `aktual = HET`, atau `aktual < HET`; input invalid menghasilkan `Data tidak tersedia`.
- Selisih nominal: `harga aktual − HET`.
- Selisih persentase: `((harga aktual − HET) / HET) × 100%` untuk HET valid positif.
- Median UMK/harga: nilai valid diurutkan; nilai tengah atau rata-rata dua nilai tengah.
- Kelengkapan: observasi valid dibagi seluruh kombinasi wilayah–tanggal yang mungkin pada rentang sumber.
- Outlier: batas `Q1 − 1,5 × IQR` dan `Q3 + 1,5 × IQR`.

## 6. Aksesibilitas dan responsif

Semua kontrol mempunyai label/nama aksesibel, focus-visible, keyboard navigation, target sentuh, status ikon+teks, ringkasan grafik, dan reduced motion. Body tidak overflow pada 390/768/1280/1440; hanya container tabel yang boleh bergulir horizontal. Palet light/dark memakai token berkontras dan warna bukan satu-satunya penanda status.

## 7. Pengujian

- `npm run data:generate`: lulus; harga 35 wilayah, UMK 35/35, prediksi 25 tersedia/10 kosong, geometri 35.
- `npm run lint`: lulus, 0 warning/error.
- `npm run typecheck`: lulus.
- `npm test -- --run`: 5 file, 19 test lulus.
- `npm run build`: lulus, 2.197 modul ditransformasi.
- `npm run verify:ui`: lulus 72 kombinasi route/viewport/tema, 35 route wilayah, tooltip, tabel, prediksi, MIME, console, dan overflow.
- Direct refresh, invalid code, generic 404, mobile menu, dark mode, keyboard, filter, search, pagination, dan state kembali terverifikasi.

Screenshot final: `artifacts/qa/home-1440-light.png`, `home-390-light.png`, `home-1440-dark.png`, `home-390-dark.png`, `map-390-light.png`, dan `statistics-1440-light.png`.

## 8. Keterbatasan

- Geometri administratif merepresentasikan 2020, sedangkan dataset penelitian sampai 2026.
- HET berasal dari konfigurasi kebijakan karena sheet `HET Beras` kosong.
- Evaluasi model, nama model, skenario, fold, hyperparameter, dan fitur pemodelan tidak dapat diverifikasi dari folder project, sehingga tidak diklaim.
- Prediksi tersedia untuk 25 dari 35 wilayah; 10 wilayah tetap diberi status belum tersedia.
- Remote GitHub tersedia; push dan deployment produksi tidak dilakukan karena tugas ini tidak memberi otorisasi untuk mengubah layanan eksternal.
