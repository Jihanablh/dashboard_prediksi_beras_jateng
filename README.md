# Pusat Inteligensi Harga Beras Jawa Tengah

Pusat Inteligensi Harga Beras Jawa Tengah berbasis React + TypeScript untuk membaca harga aktual beras medium, HET, UMK, dan peta 35 kabupaten/kota. Harga aktual tidak diperlakukan sebagai prediksi. Semua data aplikasi dibangkitkan secara deterministik dari workbook lokal read-only; geometri dibundle lokal tanpa API peta runtime.

## Sumber data dan provenance

Folder `data/` diabaikan Git. Workbook pengguna tidak boleh diubah, diganti nama, dipindahkan, dihapus, atau dimasukkan ke commit. Generator mengenali jenis workbook dari isi sheet dan header, bukan dari nama file saja.

### Harga aktual

Sumber: `data/Beras Medium Konsumen Jateng.xlsx`.

| Sheet | Used range | Pemakaian |
| --- | --- | --- |
| `Rekap Harga` | `A1:F66467` | 66.461 observasi valid; header baris 4; periode 3 Januari 2021–11 Oktober 2026 |
| `HET Beras` | `A1:A1000` | Kosong; tidak dipakai sebagai sumber HET |
| `Metadata` | `A1:BD1000` | Definisi, penyelenggara, satuan, referensi waktu, dan metodologi |
| `Daftar Pasar Pantauan` | `A1:B1000` | Pemetaan wilayah ke pasar pantauan |
| `Cek Kab-Kota` | `A1:A1000` | Sheet tersembunyi; satu sel formula/error, tidak dipakai |

Header `Rekap Harga`: Provinsi NID, Provinsi, Kota NID, Kota, Tanggal, dan Harga Beras Medium (Rp/kg). Sumber berisi 35 kode wilayah (29 kabupaten dan 6 kota), 2.083 tanggal unik, harga Rp8.300–Rp25.000/kg, tanpa harga kosong dan tanpa duplikat kunci wilayah–tanggal pada 66.461 baris valid. Tanggal terbaru dapat berbeda antarwilayah dan selalu ditampilkan bersama nilai wilayah.

### UMK BPS

Sumber: enam workbook di `data/UMK/` untuk 2021–2026. Masing-masing memiliki `Sheet1`, rentang `A1:B38`, metadata tahun pada `B3`, satuan rupiah per bulan, dan tepat 35 baris wilayah pada baris 4–38. Setiap tahun memiliki 0 nilai kosong, 0 kode duplikat, dan 0 baris malformed.

Pemetaan menggunakan kode BPS empat digit. Kode harga seperti `33.04` dinormalisasi menjadi `3304`, lalu dicocokkan dengan kode UMK. Hasil terbaru memetakan 35/35 wilayah tanpa mismatch. Pasangan nama serupa dibedakan secara eksplisit oleh kode:

| Kabupaten | Kota |
| --- | --- |
| Magelang `3308` | Magelang `3371` |
| Semarang `3322` | Semarang `3374` |
| Pekalongan `3326` | Pekalongan `3375` |
| Tegal `3328` | Tegal `3376` |

Tahun UMK dibaca dari metadata workbook dan UI menampilkan `Sumber UMK: BPS, [tahun]`. Median hanya memakai nilai UMK valid pada periode terpilih.

### HET dan file lain

HET Zona I Rp13.500/kg tidak berasal dari workbook harga karena sheet `HET Beras` kosong. Nilai ini merupakan konfigurasi kebijakan terpisah berdasarkan Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025 dan baru diterapkan mulai 22 Agustus 2025. Periode sebelum tanggal efektif menampilkan `Data tidak tersedia` untuk HET dan turunannya.

`data/prediksi_12_oktober_2026_sebelum_harga_aktual (1).xlsx` diaudit sebagai file lain: `Sheet1`, header `kab_kota`, `prediksi_harga`, `status`, 35 baris wilayah, 25 prediksi numerik dan 10 nilai prediksi/status kosong. File ini tidak digunakan untuk mengganti harga aktual dan tidak dicampur ke grafik aktual–HET–UMK.

## Transformasi yang dapat diaudit

`scripts/generate-dashboard-data.mjs` memakai modul bawaan Node.js untuk membaca ZIP/XML `.xlsx`; tidak ada dependency spreadsheet tambahan. Generator:

1. mencari seluruh `.xlsx`, `.xls`, `.csv`, dan `.tsv` di `data/`;
2. mengenali workbook harga dan UMK berdasarkan header/metadata;
3. memvalidasi kode, 35 cakupan wilayah, blank, duplikat, malformed, dan mismatch;
4. mempertahankan angka, tanggal, nama, kode, satuan, dan presisi sumber;
5. membangkitkan data typed di `src/data/generated/workbookData.ts`;
6. membangkitkan riwayat harga statis di `public/data/prices/*.json` untuk lazy loading halaman detail;
7. mengambil snapshot geoBoundaries yang terkunci, melakukan subset exact-name, memvalidasi 35 Polygon/MultiPolygon dan 35 kode BPS unik, lalu membangkitkan `public/data/maps/jateng-35.geojson`.

Provenance lengkap, checksum, bounds, lisensi CC BY 3.0 IGO, serta tabel mapping 35 baris tersedia di [`docs/data-audit.md`](docs/data-audit.md).

Regenerasi:

```bash
npm run data:generate
npm run lint
npm run typecheck
npm test
npm run build
```

Generator gagal cepat ketika header, kode, atau struktur sumber tidak valid. Data generated boleh di-commit; workbook sumber tetap diabaikan.

## Aturan perhitungan

- Status: aktual > HET = `Di atas HET`; aktual === HET = `Sesuai HET`; aktual < HET = `Di bawah HET`; aktual/HET kosong, tidak valid, atau HET <= 0 = `Data tidak tersedia`.
- Selisih nominal: `aktual - HET`.
- Selisih persentase: `((aktual - HET) / HET) * 100`, hanya ketika HET valid dan > 0.
- Rata-rata dan min/maks hanya memakai harga aktual valid pada periode/filter aktif.
- Median UMK hanya memakai nilai UMK valid yang terpetakan. Untuk jumlah genap, median adalah rata-rata dua nilai tengah.
- Missing value tidak pernah diubah menjadi 0; UI menampilkan `Data tidak tersedia`.

Format angka mengikuti `id-ID`, misalnya `Rp15.250`, `Rp2.500.000`, `+5,25%`, `−3,10%`, dan `0,00%`.

## Route dan state

- `/` — dashboard utama, 6 KPI, analisis aktual terhadap HET, scatter UMK–harga aktual, dan analisis kabupaten/kota.
- `/wilayah/:kode-bps` — detail canonical berbasis kode BPS empat digit, riwayat aktual, peta lokasi, sumber, peringkat, serta perbandingan deskriptif.
- `/kabupaten-kota/:id` dan `/prediksi/:id` — redirect kompatibilitas dari slug lama ke route canonical dengan query string dipertahankan.
- `/prediksi` dan `/analisis` — redirect kompatibilitas ke dashboard.
- `/evaluasi` — ketersediaan evaluasi model secara jujur.
- `/tentang` — provenance, mapping, dan batasan.

Query params menyimpan periode, pencarian, jenis wilayah, status HET, sort, tab, ukuran halaman, dan nomor halaman. Navigasi detail menyimpan return URL serta posisi scroll di location/session state. Direct load dan refresh route detail didukung rewrite SPA pada `vercel.json`; ID invalid menampilkan not-found informatif.

## Menjalankan dan memverifikasi

Persyaratan: Node.js 20+ dan npm.

```bash
npm install
npm run dev
```

Jangan membuka `index.html` melalui `file://` atau Live Server; entry module, MIME, public assets, dan fallback SPA memerlukan Vite.

Pemeriksaan produksi:

```bash
npm run data:generate
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
npm run verify:ui
npm audit
```

`verify:ui` memeriksa SPA direct load, 35 route canonical, redirect legacy, 35 fitur peta dan interaksi keyboard, viewport 390/768/1280/1440 light/dark, console/page error, overflow halaman, menu mobile, tema, anchor sticky, filter/search/sort, pagination 10/20/Semua, detail/invalid, serta regresi teks lama dan raw `svg`. Screenshot QA home dan detail pada seluruh kombinasi disimpan di `artifacts/qa/` (ignored).

## Teknologi dan batasan

React 18, TypeScript, Vite, React Router, Recharts, d3-geo (hanya proyeksi/fitExtent peta), Lucide, Plus Jakarta Sans lokal, Vitest, Testing Library, dan Playwright. Tidak ada backend, database, autentikasi, basemap, API key, atau API data runtime. Harga terbaru antardaerah tidak selalu pada tanggal yang sama. Analisis UMK dan harga bersifat deskriptif dan tidak menyatakan korelasi atau sebab-akibat. Metrik evaluasi model tidak tersedia dalam sumber sehingga tidak dihitung atau direka.
