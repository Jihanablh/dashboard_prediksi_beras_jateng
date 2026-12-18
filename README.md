# Inteligensi Beras Jateng

Platform Prediksi dan Analisis Harga Beras Medium Jawa Tengah berbasis React, TypeScript, Vite, React Router, Recharts, dan d3-geo. Aplikasi ini adalah platform penelitian dengan cutoff data tetap, bukan sistem pemantauan real-time.

## Halaman dan route

- `/` — ringkasan penelitian dan pintu masuk fitur utama.
- `/eksplorasi/harga-het` — harga aktual, HET, grafik diverging, filter, dan tabel.
- `/eksplorasi/peta` — peta 35 wilayah, pencarian, filter, tooltip, dan panel pilihan.
- `/eksplorasi/statistika` — distribusi, histogram, tren, kelengkapan, boxplot, dan outlier dataset.
- `/wilayah` — direktori 35 kabupaten/kota.
- `/wilayah/:kode-bps` — profil wilayah dengan lima tab.
- `/prediksi` — hasil prediksi H+1 dari workbook penelitian.
- `/evaluasi-model` — antarmuka evaluasi LightGBM dengan fixture sementara yang diberi label jelas.
- `/metodologi` — sumber, integrasi, formula, dan batasan penelitian.
- `/tentang` — latar belakang, tujuan, ruang lingkup, dan disclaimer.

Route lama `/kabupaten-kota/:id`, `/prediksi/:id`, `/analisis`, dan `/evaluasi` tetap dialihkan. Route yang tidak dikenal menampilkan halaman 404. Rewrite SPA pada `vercel.json` mendukung direct load dan refresh.

## Sumber data

Folder `data/` diabaikan Git agar workbook pengguna tidak tercommit. Generator membaca workbook secara read-only dan mengenali sumber berdasarkan isi sheet/header.

### Harga aktual

`data/Beras Medium Konsumen Jateng.xlsx`, sheet `Rekap Harga` (`A1:F66467`):

- 66.461 observasi harga valid;
- 35 kabupaten/kota dan 35 kode BPS unik;
- 2.083 tanggal unik, 3 Januari 2021–11 Oktober 2026;
- satuan rupiah per kilogram;
- 0 harga kosong dan 0 duplikat kunci wilayah–tanggal.

Sheet `HET Beras` kosong. Karena itu HET tidak diambil dari workbook.

### UMK BPS

Enam workbook dalam `data/UMK/`, masing-masing untuk 2021–2026. Setiap file memiliki 35 kode, 35 nilai rupiah per bulan, 0 blank, 0 duplikat, dan 0 baris malformed. Join harga–UMK memakai kode BPS empat digit, bukan kemiripan nama. Kabupaten/Kota Magelang, Semarang, Pekalongan, dan Tegal tetap dibedakan.

### Prediksi H+1

`data/prediksi_12_oktober_2026_sebelum_harga_aktual (1).xlsx` berisi 35 baris target 12 Oktober 2026: 25 prediksi numerik dan 10 nilai kosong. Generator memakai tabel nama→kode BPS eksplisit 35 baris, memvalidasi status sumber, dan menghubungkannya ke wilayah berdasarkan kode. Nilai kosong tetap ditampilkan sebagai `Prediksi belum tersedia`; prediksi tidak pernah diperlakukan sebagai harga aktual.

### HET dan geometri

HET Zona I Rp13.500/kg adalah konfigurasi kebijakan terpisah berdasarkan Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025, efektif 22 Agustus 2025. Periode lebih awal menampilkan `HET belum berlaku pada periode ini`.

Geometri lokal `public/data/maps/jateng-35.geojson` memuat 35 Polygon/MultiPolygon berkode BPS. Sumber geoBoundaries gbOpen IDN ADM2, data asal BPS/WFP/OCHA ROAP, representasi 2020, lisensi CC BY 3.0 IGO. Tidak ada API peta runtime. Audit dan checksum lengkap ada di [`docs/data-audit.md`](docs/data-audit.md).

## Transformasi dan perhitungan

`scripts/generate-dashboard-data.mjs` membaca ZIP/XML XLSX tanpa dependency spreadsheet tambahan, memvalidasi sumber, lalu menghasilkan `src/data/generated/workbookData.ts` dan riwayat `public/data/prices/*.json`.

- Status HET: aktual > HET = `Di atas HET`; aktual = HET = `Sesuai HET`; aktual < HET = `Di bawah HET`.
- Jika aktual/HET tidak valid atau HET ≤ 0: `Data tidak tersedia`.
- Selisih nominal: `aktual − HET`.
- Selisih persentase: `((aktual − HET) / HET) × 100` hanya untuk HET valid.
- Median memakai nilai valid yang diurutkan; jumlah genap memakai rata-rata dua nilai tengah.
- Outlier statistika memakai aturan IQR: di bawah `Q1 − 1,5 × IQR` atau di atas `Q3 + 1,5 × IQR`.
- Missing value tidak diimputasi menjadi nol.

## Skema dataset evaluasi yang dapat diganti

`src/data/evaluationData.ts` mengekspor interface eksplisit `EvaluationDataset` dan satu `evaluationDataset: EvaluationDataset`. Interface memakai `provenance: string`, `isTemporary: boolean`, `evaluationStatus: string`, array bertipe stabil, serta `sampleCount`/`bias` regional opsional. Karena itu ekspor sementara maupun artefak tervalidasi dapat memakai kontrak yang sama tanpa perubahan halaman. Fixture saat ini tetap memakai `schemaVersion: evaluation-ui-v1` dan `provenance: temporary-ui-fixture`; angkanya bukan klaim akurasi final.

Untuk menggantinya, type objek baru sebagai `EvaluationDataset`, isi provenance/label/evaluationStatus dari artefak nyata, set `isTemporary: false`, lalu ganti ekspor `evaluationDataset`. UI otomatis mengubah label sementara/tervalidasi; tidak ada komponen yang perlu diedit. Jangan menaruh angka evaluasi di `workbookData.ts`, jangan menambahkan fitur atau konfigurasi model yang tidak tercantum di artefak, dan jangan mengubah 25 nilai prediksi asli atau 10 status kosong. Setelah penggantian, jalankan lint, typecheck, test, build, dan `verify:ui`.

## Instalasi dan pengembangan

Persyaratan: Node.js 20+ dan npm.

```bash
npm install
npm run data:generate
npm run dev
```

Jangan membuka `index.html` melalui `file://` atau Live Server. Gunakan Vite agar module MIME, asset publik, CSP, dan fallback SPA benar.

## Verifikasi

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
npm run verify:ui
npm audit
```

`verify:ui` memeriksa sembilan halaman utama pada 390/768/1280/1440 dalam tema terang/gelap, 35 route wilayah, 404, direct SPA load, MIME module/favicon, console error, body overflow, menu mobile, peta/tooltip, tabel 10/20/Semua, prediksi kosong, dan persistensi tema. Screenshot QA disimpan pada `artifacts/qa/`.

## Deployment Vercel

1. Push repository ke GitHub tanpa folder `data/`.
2. Import repository di Vercel.
3. Gunakan build command `npm run build` dan output directory `dist`.
4. Deploy. `vercel.json` sudah menangani rewrite SPA dan header keamanan.

Data generated yang diperlukan aplikasi harus sudah diregenerasi dan di-commit sebelum push.

## Batasan

- Tidak ada backend, database, autentikasi, API data runtime, atau pembaruan otomatis.
- Artefak evaluasi final belum tersedia; UI menggunakan satu fixture sementara terisolasi dan tidak mengklaim akurasi tervalidasi.
- Analisis UMK–harga bersifat deskriptif, bukan bukti korelasi atau sebab-akibat.
- Prediksi adalah hasil penelitian untuk tanggal target tetap, bukan kepastian harga atau rekomendasi kebijakan.
