# Laporan implementasi Pusat Inteligensi Harga Beras Jawa Tengah

## Ringkasan dan sebelum/sesudah

- Basis awal: branch `main`, commit `4f8697e81675ca96ef9739c0ef26f689f02a984f`. Aplikasi sudah memiliki data aktual/UMK tervalidasi, chart, tabel, dan detail berbasis slug, tetapi belum memiliki peta, canonical route kode BPS, navbar anchor dashboard, hero/ritme editorial, atau verifikasi 35 geometri/route.
- Hasil: dashboard editorial premium bertema Jawa Tengah dengan hero 420–560 px, enam KPI provinsi tetap, peta choropleth 35 wilayah, analisis HET dan scatter UMK, filter analisis lokal, insight deterministik, sumber/periode, dark mode WCAG, serta detail lengkap di `/wilayah/:kode-bps`.
- Canonical route berhasil: 35; gagal: 0. Unknown code menampilkan 404. `/kabupaten-kota/:id` dan `/prediksi/:id` mengalihkan slug/kode lama dan mempertahankan query.
- Data aktual, HET, dan prediksi tetap terpisah. HET sebelum tanggal efektif atau invalid menghasilkan `Data tidak tersedia`; missing tidak pernah menjadi nol.

## File yang diubah

| File | Fungsi perubahan |
| --- | --- |
| `src/pages/HomePage.tsx` | Struktur dashboard lengkap, hero/insight/KPI, HET, UMK, filter lokal, tabs, tabel, pagination, sumber |
| `src/components/RegionMap.tsx` | Peta SVG responsif, proyeksi, tooltip, legend, pattern, focus/keyboard/click, error/loading, highlight detail |
| `src/pages/PredictionDetailPage.tsx` | Dossier wilayah, KPI, rank harga/UMK, mean/median/min–maks, tren, peta lokasi, sumber, back state |
| `src/App.tsx` | Canonical `/wilayah/:code` dan dua redirect legacy |
| `src/components/Layout.tsx` | Navbar sticky anchors, section observer, menu mobile keyboard, scroll handling |
| `src/styles/index.css` | Token wajib light/dark, editorial typography/spacing, responsive 1440/1280/768/390, focus/reduced motion |
| `scripts/generate-jateng-geometry.mjs` | Download snapshot terkunci, exact subset, validasi, provenance/checksum, output bundle |
| `public/data/maps/jateng-35.geojson` | 35 geometri lokal terverifikasi |
| `scripts/verify-ui.mjs` | Loop 8 viewport/tema, 35 route, peta/interaksi, SPA, filter, overflow, console, screenshot |
| `src/components/RegionMap.test.tsx` | Tes fitur/kode/geometri/join/render/focus/keyboard/canonical URL |
| `src/pages/PredictionPage.test.tsx` | Tes hero insight, KPI, judul/deskripsi, tabs/filter/pagination/tabel |
| `src/pages/PredictionDetailPage.test.tsx` | Tes canonical, 404, back state, dan loop 35 kode/nama |
| `src/types/geo.ts` | Type GeoJSON minimum |
| `package.json`, `package-lock.json` | `d3-geo` minimum untuk projection/fitExtent dan script generator gabungan |
| `src/components/BrandLogo.tsx` | Identitas “Inteligensi Beras” |
| `README.md`, `docs/data-audit.md`, `tsconfig.app.json` | Dokumentasi, audit 35 baris/provenance, types test Node |

## Data, mapping, dan formula

Audit penuh ada di [`data-audit.md`](data-audit.md). Harga memuat 66.461 observasi aktual, 35 wilayah, 2.083 tanggal unik, periode 3 Januari 2021–11 Oktober 2026, missing 0, duplicate key 0. Enam workbook UMK BPS 2021–2026 masing-masing memiliki 35 kode, blank/duplicate/malformed/unmatched 0. File prediksi (25 numerik, 10 kosong) dicatat tetapi tidak dicampur ke aktual.

- Status exact: aktual > HET = di atas; aktual = HET = sesuai; aktual < HET = di bawah; actual/HET missing/non-finite atau HET <= 0 = tidak tersedia.
- Selisih nominal = aktual − HET; persen = ((aktual − HET) / HET) × 100 hanya jika HET valid positif.
- Mean, median, min, maks, count, percentage, difference, dan rank hanya menggunakan nilai valid; urutan tie stabil berdasarkan kode BPS.
- Join harga–UMK dan UI final memakai kode BPS empat digit. Geometri disubset dengan tabel nama exact lalu diberi kode BPS; fuzzy matching tidak dipakai.

Hash delapan workbook sebelum dan sesudah identik. Nilai lengkap tercatat pada `data-audit.md`; contoh workbook harga tetap `6B36BFFBE62FF71975F7AA880716F654DD39791AD0BCA219F6F03F7BD20603D7`, prediksi tetap `931C00C27FDA1096B59B8433CB1CEEFD6CDC8A4F86640EAA2ECF196AA326F33F`, dan UMK 2021–2026 tetap sesuai enam checksum yang dicatat. Folder `data/` tetap ignored dan tidak masuk commit.

## Geometri

geoBoundaries gbOpen IDN ADM2 `IDN-ADM2-22746128`, sumber asli BPS/WFP/OCHA ROAP, tahun representasi 2020, CC BY 3.0 IGO, EPSG:4326. Snapshot diakses 13 Desember 2026 dan dibundle lokal tanpa API key/basemap. Validasi: 35 fitur, 35 kode unik, Polygon/MultiPolygon valid, bounds Jawa Tengah, duplicate/unmatched 0. SHA-256 sumber `92607bbb231d3632fc55ab677d33fdd7f4e49fde1a11042f4ee625a848762717`; output `1cc8d12879db85db6e6623330c81e8519c1e290ca04d5830290e6e0ca0ed0ce6`.

## Rationale desain dan benchmark

- Kenangan Global benar-benar dapat diamati via screenshot: hierarki serif besar, intro ringkas, whitespace matang, section bernomor, dan storytelling progresif memengaruhi ritme editorial—tanpa menyalin layout, copy, logo, atau aset.
- Maysan GEOAI benar-benar dapat diamati pada hero: peta/spatial framing dominan dan identitas data memengaruhi komposisi hero—tanpa menyalin visual.
- Jogja Siaga hanya menampilkan intro/splash gelap saat audit; detail dashboard tidak dikarang. Prinsip eksplorasi wilayah dan keterhubungan peta–statistik–grafik–tabel–detail mengikuti permintaan pemilik.
- Token light memakai warna wajib; dark memakai pasangan khusus berkontras, bukan inversi. Heading memakai Georgia/system serif, UI/data memakai Plus Jakarta Sans lokal, tanpa network font.

## Verifikasi

Baseline pada commit awal: `data:generate`, lint, typecheck, 14 test, dan build lulus. Sesudah implementasi:

- `npm run data:generate`: lulus; 35 summary, 66.461 observasi, UMK 35/35, geometry 35/35.
- `npm run lint`: lulus, 0 warning/error.
- `npm run typecheck`: lulus.
- `npm test`: 5 file / 17 test lulus.
- `npm run build`: lulus; Vite membangun 2.189 modul.
- `npm audit --audit-level=low`: lulus, 0 vulnerability.
- `git diff --check`: lulus.
- Dev smoke Vite: hero, 70 path (dua instance peta × 35), detail direct load, console error 0, page overflow 0.
- Preview browser QA: lulus 8 kombinasi 1440/1280/768/390 × light/dark; screenshot home/detail di `artifacts/qa/` diperiksa; 35 route canonical benar; route failed 0; 404/redirect/direct refresh, peta mouse/focus/Enter, tooltip, sticky anchors, mobile menu, theme, reduced motion, tabs, 10/20/all, pagination, search/filter/sort, back state, no raw `svg`, no note lama, no `Bandingkan`, no watermark, no page overflow, console/page error 0.
- Lighthouse tidak tersedia secara lokal dan tidak diinstal agar tidak mengganggu dependency; tidak ada skor yang diklaim.

## Keterbatasan

- Batas administratif merepresentasikan 2020 sedangkan data harga/UMK aktif dapat sampai 2026; provenance ditampilkan jujur.
- Tanggal aktual terbaru dapat berbeda antarwilayah dan selalu ditampilkan per wilayah.
- Sheet HET workbook kosong; nilai HET berasal dari konfigurasi kebijakan terpisah, bukan data workbook.
- Tidak ada klaim korelasi/kausalitas UMK, rekomendasi intervensi, risk score, atau data imajiner.
- Tidak ada remote Git pada repository; tidak dilakukan push/PR.
