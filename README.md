# Dashboard Prediksi Harga Beras Medium Jawa Tengah

Prototipe akademik React + TypeScript untuk membaca prediksi H+1 harga beras medium di 35 kabupaten/kota Jawa Tengah. Dashboard membandingkan prediksi dengan HET Zona I dan menampilkan UMK sebagai konteks deskriptif non-kausal.

## Teknologi

- React, TypeScript, dan Vite
- Tailwind CSS dengan sistem warna kustom light/dark
- React Router, Recharts, dan Lucide Icons
- Vitest dan Testing Library
- Penyimpanan tema di `localStorage`

## Menjalankan lokal

Persyaratan: Node.js 20 atau lebih baru dan npm.

```bash
npm install
npm run dev:open
```

Perintah tersebut menjalankan **Vite** dan membuka `http://127.0.0.1:5173`. Alternatif tanpa membuka browser otomatis adalah `npm run dev`.

> **Penting: jangan gunakan VS Code Live Server, tombol “Go Live”, ekstensi static server, atau membuka `index.html`/`dist/index.html` melalui `file://`.** `index.html` memuat entry TypeScript `src/main.tsx` yang wajib ditransformasi Vite. Static server akan mengirim `.tsx` sebagai `application/octet-stream`, menyuntikkan “Live reload enabled”, dan tidak memetakan isi folder `public` ke root; akibatnya module ditolak browser dan `/favicon.svg` menjadi 404.

Di VS Code tersedia dua jalur aman:

- tekan `F5`, lalu pilih **Dashboard: Vite + Browser**; atau
- buka **Terminal → Run Task → Dashboard: Jalankan Vite**.

Untuk memeriksa hasil produksi lokal:

```bash
npm run build
npm run preview:open
```

`npm run preview` dan `npm run preview:open` selalu melayani folder `dist` melalui Vite Preview pada `http://127.0.0.1:4173`. Refresh langsung pada `/prediksi`, `/analisis`, `/evaluasi`, dan `/tentang` tetap diarahkan ke aplikasi SPA.

Pemeriksaan proyek:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

Saat Vite dev atau preview sedang berjalan, `npm run verify:ui` memeriksa MIME module JavaScript, MIME/favicon, kelima route, console browser, overflow responsif 375/768/1024/1440, drawer, bottom sheet, menu mobile, dan persistensi tema. Gunakan `npm run verify:ui -- http://127.0.0.1:5173` untuk dev server; default-nya adalah preview pada port 4173.

## Pemecahan masalah browser

### Module script menerima `application/octet-stream`

Ini menandakan proyek sedang dilayani sebagai berkas statis. Tutup Live Server, hentikan port 5500, lalu jalankan dari root proyek:

```bash
npm install
npm run dev:open
```

Alamat yang benar adalah URL `Local:` yang dicetak Vite, bukan `http://127.0.0.1:5500`, URL Live Server, atau path `file://`.

### Console menampilkan “Live reload enabled” dan favicon 404

Pesan tersebut berasal dari injeksi Live Server, bukan aplikasi ini. Vite melayani `public/favicon.svg` sebagai `/favicon.svg`; favicon sudah ikut ke `dist/favicon.svg` pada build produksi. Setelah berpindah ke Vite, lakukan hard reload (`Ctrl+Shift+R`) dan tutup tab lama dari Live Server.

### Error CSP `unsafe-eval`, `zotero/inject`, atau `chrome-extension://...`

Bundle aplikasi tidak menggunakan `unsafe-eval`; CSP produksi di `vercel.json` juga tidak mengizinkannya. Stack trace yang mengandung `chrome-extension://`, `moz-extension://`, `zotero/inject`, `inject.js`, atau nama ekstensi berasal dari ekstensi browser. Konfirmasi dengan jendela Incognito/Guest tanpa ekstensi atau profil browser bersih. Error ekstensi tersebut tidak boleh dianggap sebagai error dashboard selama console aplikasi dan `npm run verify:ui` bersih.

## Struktur penting

- `src/data/dashboardData.ts`: satu-satunya sumber data 35 wilayah, metadata dashboard, tanggal, HET, metrik model, peneliti, sumber, dan regulasi.
- `src/types/dashboard.ts`: tipe data domain tanpa `any`.
- `src/utils/dashboard.ts`: fungsi murni untuk status, selisih, ranking, ekstrem, hitungan, filter, dan batas perbandingan.
- `src/utils/format.ts`: format locale `id-ID`.
- `src/pages`: lima route utama.
- `src/components`: layout, navigasi, logo, status, tooltip, dan pembungkus grafik.
- `src/styles/index.css`: palet, komponen visual, responsivitas, fokus, dan reduced motion.

## Mengganti data untuk penggunaan resmi

> **Peringatan:** seluruh harga, prediksi, UMK, dan metrik pada repository ini adalah data contoh deterministik untuk prototipe. Ganti dan validasi semuanya sebelum penggunaan resmi atau pengambilan kebijakan.

Semua perubahan data dilakukan di `src/data/dashboardData.ts`:

1. Ubah `dashboardMeta.actualDate`, `predictionDate`, dan `historyStartDate` untuk tanggal aktual, H+1, dan awal historis.
2. Ubah `dashboardMeta.het`, `hetZone`, `hetBasis`, serta `hetEffectiveDate` bila kebijakan berubah.
3. Ubah `dashboardMeta.researcher`, `model`, dan `modelNote` untuk identitas serta keterangan model.
4. Ubah `priceSourceName`, `priceSourceUrl`, `umkSourceName`, dan `umkSourceUrl` untuk rujukan resmi terbaru.
5. Ganti `modelMetrics` dengan nilai MAE, RMSE, dan MAPE hasil evaluasi yang tervalidasi.
6. Ganti setiap baris pada `seeds` untuk harga aktual, prediksi H+1, dan UMK 2026. Bila memiliki angka UMK per tahun yang sebenarnya, ganti fungsi `umkHistory` dengan nilai resmi 2021–2026 per wilayah.
7. Pertahankan ID unik, tepat 29 kabupaten dan 6 kota, serta jalankan seluruh pengujian setelah perubahan.

Status dihitung otomatis: **Aman** jika prediksi tidak melebihi HET, **Waspada** jika lebih dari HET hingga 5%, dan **Perlu Intervensi** jika lebih dari 5%. Nilai hilang memperoleh fallback **Data Tidak Tersedia**.

## Route

- `/` — Beranda
- `/prediksi` — Prediksi Harga
- `/analisis` — Analisis HET dan UMK
- `/evaluasi` — Evaluasi Model
- `/tentang` — Tentang Dashboard

## Deploy ke Vercel

1. Push repository ke penyedia Git.
2. Impor repository di Vercel.
3. Gunakan preset **Vite**, build command `npm run build`, dan output directory `dist`.
4. Deploy. `vercel.json` sudah menyediakan rewrite SPA agar refresh pada seluruh route tetap berfungsi.

Konfigurasi Vercel juga menetapkan framework Vite, perintah build, folder output, `nosniff`, dan CSP tanpa `unsafe-eval`. Jangan mengubah Root Directory ke `dist`; Root Directory harus repository ini dan Output Directory adalah `dist`.

Alternatif melalui CLI:

```bash
npm install -g vercel
vercel
vercel --prod
```

## Batasan

Tidak ada backend, database, autentikasi, atau API eksternal. Dashboard tidak mengklaim bahwa UMK menyebabkan perubahan harga. Hasil prediksi bukan penetapan harga resmi dan tidak boleh menjadi satu-satunya dasar pengambilan kebijakan.
