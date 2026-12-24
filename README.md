# Inteligensi Beras Jateng

Platform Prediksi dan Analisis Harga Beras Medium Jawa Tengah berbasis React, TypeScript, Vite, React Router, Recharts, dan d3-geo. Aplikasi ini adalah platform penelitian dengan cutoff data tetap, bukan sistem pemantauan real-time.

## Halaman dan route

- `/` — ringkasan penelitian dan pintu masuk fitur utama.
- `/eksplorasi/harga-het` — harga aktual, HET, grafik diverging, filter, dan tabel.
- `/eksplorasi/peta` — peta 35 wilayah, pencarian, filter, tooltip, dan panel pilihan.
- `/eksplorasi/statistika` — distribusi, histogram, tren bulanan, boxplot, dan kelengkapan data.
- `/wilayah` — direktori 35 kabupaten/kota.
- `/wilayah/:kode-bps` — profil wilayah dengan lima tab.
- `/prediksi` — hasil prediksi H+1 dari notebook penelitian.
- `/evaluasi-model` — hasil pengujian akhir, skenario A–D, tuning, fold, dan prediksi 12 Oktober 2026.
- `/metodologi` — sumber, integrasi, formula, dan batasan penelitian.
- `/tentang` — latar belakang, tujuan, ruang lingkup, dan disclaimer.

Route lama `/kabupaten-kota/:id`, `/prediksi/:id`, `/analisis`, dan `/evaluasi` tetap dialihkan. Route yang tidak dikenal menampilkan halaman 404. Rewrite SPA pada `vercel.json` mendukung direct load dan refresh.

## Sumber data

Folder `data/` diabaikan Git agar workbook pengguna tidak tercommit. Generator membaca workbook secara read-only dan mengenali sumber berdasarkan isi sheet/header.

### Harga aktual

`data/Beras Medium Konsumen Jateng.xlsx`, sheet `Rekap Harga` (`A1:F66467`):

- 66.461 observasi harga valid;
- 35 kabupaten/kota dan 35 kode BPS unik;
- 2.108 hari kalender, 3 Januari 2021–11 Oktober 2026, kelengkapan 90,08% (7.319 pasangan wilayah–tanggal tidak tercatat);
- satuan rupiah per kilogram;
- 0 harga kosong dan 0 duplikat kunci wilayah–tanggal.

Sheet `HET Beras` kosong. Karena itu HET tidak diambil dari workbook.

### UMK BPS

Enam workbook dalam `data/UMK/`, masing-masing untuk 2021–2026. Setiap file memiliki 35 kode, 35 nilai rupiah per bulan, 0 blank, 0 duplikat, dan 0 baris malformed. Join harga–UMK memakai kode BPS empat digit, bukan kemiripan nama. Kabupaten/Kota Magelang, Semarang, Pekalongan, dan Tegal tetap dibedakan.

### Hasil penelitian

`src/data/researchResults.ts` memuat hasil BAB IV: 25 prediksi 12 Oktober 2026, harga aktual pembandingnya, pengujian akhir, evaluasi 35 wilayah, skenario A–D, tuning, dan fold. Berkas ini disalin dari keluaran notebook dan harus diperbarui jika BAB IV berubah. `src/data/researchResults.test.ts` memeriksa konsistensinya dengan tabel skripsi.

### Harga harian tidak dipublikasikan

Generator hanya menulis ringkasan: rata-rata bulanan per wilayah (`regionMonthly.ts`), statistik sebaran, dan harga terakhir tiap tahun yang dipakai untuk status HET. Jangan menambahkan harga harian ke `public/` atau `src/`.

### HET dan geometri

HET Zona I mengikuti Tabel 3.1 skripsi dan disimpan di `src/data/hetPeriods.ts`: Rp9.450 (sampai 30 Maret 2023), Rp10.900 (31 Maret 2023), Rp12.500 (5 Juni 2024), dan Rp13.500 (22 Agustus 2025). Status dihitung dari HET yang berlaku pada tanggal harga dicatat.

Geometri lokal `public/data/maps/jateng-35.geojson` memuat 35 Polygon/MultiPolygon berkode BPS. Sumber geoBoundaries gbOpen IDN ADM2, data asal BPS/WFP/OCHA ROAP, representasi 2020, lisensi CC BY 3.0 IGO. Tidak ada API peta runtime. Audit dan checksum lengkap ada di [`docs/data-audit.md`](docs/data-audit.md).

## Transformasi dan perhitungan

`scripts/generate-dashboard-data.mjs` membaca ZIP/XML XLSX tanpa dependency spreadsheet tambahan, memvalidasi sumber, lalu menghasilkan `src/data/generated/workbookData.ts` dan `src/data/generated/regionMonthly.ts`.

- Status HET: aktual > HET = `Di atas HET`; aktual = HET = `Sesuai HET`; aktual < HET = `Di bawah HET`.
- Jika aktual/HET tidak valid atau HET ≤ 0: `Data tidak tersedia`.
- Selisih nominal: `aktual − HET`.
- Selisih persentase: `((aktual − HET) / HET) × 100` hanya untuk HET valid.
- Median memakai nilai valid yang diurutkan; jumlah genap memakai rata-rata dua nilai tengah.
- Nilai ekstrem mengikuti notebook 5.6, yaitu harga terendah dan tertinggi setiap wilayah (`regionExtremes`), tanpa aturan IQR.
- Missing value tidak diimputasi menjadi nol.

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

`verify:ui` memeriksa sembilan halaman utama pada 390/768/1280/1440 dalam tema terang/gelap, 35 route wilayah, 404, direct SPA load, MIME module/favicon, console error, body overflow, menu mobile, peta/tooltip (zoom, geser, putar tahun), animasi Beranda, tabel 10/20/Semua, prediksi kosong, dan persistensi tema. Screenshot QA disimpan pada `artifacts/qa/`.

## Deployment Vercel

1. Push repository ke GitHub tanpa folder `data/`.
2. Import repository di Vercel.
3. Gunakan build command `npm run build` dan output directory `dist`.
4. Deploy. `vercel.json` sudah menangani rewrite SPA dan header keamanan.

Data generated yang diperlukan aplikasi harus sudah diregenerasi dan di-commit sebelum push.

## Batasan

- Tidak ada backend, database, autentikasi, API data runtime, atau pembaruan otomatis.
- Metrik per tanggal (Subbab 4.7) belum ditampilkan karena tabel lengkapnya belum diekspor dari notebook.
- Analisis UMK–harga bersifat deskriptif, bukan bukti korelasi atau sebab-akibat.
- Prediksi adalah hasil penelitian untuk tanggal target tetap, bukan kepastian harga atau rekomendasi kebijakan.
