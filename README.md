# Dashboard Harga Beras Medium Jawa Tengah

Dashboard React + TypeScript untuk menelusuri harga aktual beras medium di 35 kabupaten/kota Jawa Tengah. Aplikasi memakai data nyata dari workbook Panel Harga Pangan, menyatakan field yang tidak tersedia secara eksplisit, dan tetap menyediakan area prediksi untuk integrasi hasil model tervalidasi di masa depan.

## Sumber data dan provenance

Workbook sumber lokal bernama `Beras Medium Konsumen Jateng.xlsx`. Folder `data/` diabaikan Git sehingga workbook pengguna tidak pernah masuk commit. Script hanya membaca workbook; tidak mengubah, mengganti nama, memindahkan, atau menghapusnya.

Struktur workbook yang diaudit:

| Sheet | Used range | Pemakaian |
| --- | --- | --- |
| `Rekap Harga` | `A1:F66467` | 66.461 baris observasi valid; header pada baris 4; periode 3 Januari 2021–11 Oktober 2026 |
| `HET Beras` | `A1:A1000` | Tidak memiliki nilai; tidak dipakai sebagai sumber HET |
| `Metadata` | `A1:BD1000` | Definisi variabel, penyelenggara, satuan, referensi waktu, dan metode penghitungan |
| `Daftar Pasar Pantauan` | `A1:B1000` | Pemetaan kabupaten/kota ke pasar pantauan |
| `Cek Kab-Kota` | `A1:A1000` | Sheet tersembunyi tanpa nilai yang dapat dipakai |

Kolom `Rekap Harga`: Provinsi NID, Provinsi, Kota NID, Kota, Tanggal, dan Harga Beras Medium (Rp/kg). Terdapat 29 kabupaten, 6 kota, 2.083 tanggal unik, rentang harga Rp8.300–Rp25.000/kg, serta tidak ada harga kosong pada 66.461 baris data. Tanggal terbaru berbeda antarwilayah; UI selalu menampilkan tanggal per wilayah.

Field yang tersedia: kode dan nama wilayah, jenis wilayah, tanggal, harga aktual Rp/kg, jumlah observasi, riwayat harga, metadata, dan pasar pantauan. Field yang tidak tersedia: prediksi H+1, UMK, MAE, RMSE, MAPE, nama/parameter model, dan hasil evaluasi. Nilai tersebut tidak diestimasi atau diisi dengan contoh.

HET Zona I Rp13.500/kg bukan berasal dari sheet workbook yang kosong. Nilai ini dipertahankan sebagai konfigurasi kebijakan terpisah berdasarkan Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025, efektif 22 Agustus 2025.

## Transformasi yang dapat diaudit

`scripts/generate-dashboard-data.mjs` memakai modul bawaan Node.js untuk membaca struktur ZIP/XML `.xlsx`; tidak ada dependency spreadsheet tambahan dan tidak ada backend/runtime API. Generator:

1. memvalidasi header `Rekap Harga`;
2. mempertahankan nilai numerik dan tanggal sumber;
3. mengelompokkan seluruh observasi per wilayah;
4. menghasilkan ringkasan typed di `src/data/generated/workbookData.ts`;
5. menghasilkan riwayat statis per wilayah di `public/data/prices/*.json` untuk lazy loading route detail.

Regenerasi setelah workbook lokal diperbarui:

```bash
npm run data:generate
npm run lint
npm run typecheck
npm test
npm run build
```

Generator gagal cepat bila header sumber berubah. File generated boleh di-commit; workbook sumber tetap diabaikan.

## Menjalankan lokal

Persyaratan: Node.js 20+ dan npm.

```bash
npm install
npm run dev
```

Gunakan Vite pada URL yang dicetak terminal. Jangan membuka `index.html` melalui `file://` atau VS Code Live Server karena entry TypeScript, MIME module, public assets, dan SPA fallback memerlukan Vite.

Pemeriksaan produksi:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
npm run verify:ui
npm audit
```

`verify:ui` menguji MIME module/favicon, route, viewport responsif, light/dark, overflow, console error, menu mobile, filter, sort, batas lima perbandingan, persistensi tema, detail direct load, invalid detail ID, dan konteks kembali.

## Route dan interaksi

- `/` — ringkasan workbook dan harga aktual.
- `/prediksi` — tabel/card harga wilayah, filter dan sort berbasis search params, serta perbandingan maksimal lima wilayah.
- `/prediksi/:id` — route detail lazy-loaded dengan harga terbaru, riwayat, pasar pantauan, provenance, dan empty state prediksi/UMK/model.
- `/analisis` — perbandingan harga aktual terbaru terhadap HET.
- `/evaluasi` — empty state metrik model karena sumber tidak menyediakannya.
- `/tentang` — provenance, mapping, ketersediaan field, regulasi, dan batasan.

Filter (`q`, `status`, `jenis`, `sort`) dan pilihan perbandingan (`compare`) disimpan di URL agar dapat dibagikan. Navigasi detail membawa return URL dan posisi scroll; direct load dan refresh tetap bekerja melalui rewrite SPA di `vercel.json`. ID detail invalid menampilkan 404 informatif dengan aksi kembali.

## Teknologi dan struktur

- React 18, TypeScript, Vite, React Router, Recharts, Lucide, dan Plus Jakarta Sans.
- Vitest + Testing Library untuk transformasi, exact source assertions, filter/sort, limit perbandingan, detail, invalid ID, context restoration, theme, dan empty state.
- `src/data/dashboardData.ts` memusatkan konfigurasi dan menggabungkan data generated.
- `src/types/dashboard.ts` serta `src/utils/dashboard.ts` menjaga domain dan fungsi murni typed.
- `src/styles/index.css` berisi token light/dark, state kontrol, responsivitas, fokus, skeleton, dan reduced motion.

## Deploy Vercel

Gunakan preset Vite, build command `npm run build`, dan output `dist`. `vercel.json` mempertahankan rewrite SPA, CSP, `nosniff`, dan header keamanan sehingga refresh langsung pada `/prediksi/:id` berfungsi.

## Batasan

Tidak ada backend, database, autentikasi, atau API eksternal. Harga terbaru antardaerah tidak selalu berada pada tanggal yang sama. HET adalah konteks kebijakan terpisah dari workbook. Dashboard tidak mengklaim prediksi, performa model, atau hubungan kausal apa pun sampai data tervalidasi tersedia.
