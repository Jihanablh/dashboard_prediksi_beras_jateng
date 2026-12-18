# Laporan implementasi Inteligensi Beras Jateng

Tanggal verifikasi terbaru: 17 Desember 2026.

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
| Evaluasi model | artefak final belum tersedia | satu fixture UI LightGBM sementara, terisolasi, berlabel jelas |

Tidak ada nilai kosong yang diganti dengan angka buatan. Harga prediksi tidak dipakai sebagai harga aktual.

## 4. Perubahan utama

- Navbar sticky dengan dropdown Eksplorasi, active state, keyboard, menu mobile, dan tema persisten.
- Beranda tidak lagi memuat tabel/grafik 35 wilayah yang panjang.
- Harga–HET memakai status aktual, grafik diverging berpusat nol, tabel hanya beraksi `Detail`, dan pilihan 10/20/Semua.
- Peta memakai panel 70/30 di desktop, panel bawah di mobile, pencarian/filter, highlight, inset Karimunjawa, serta tooltip portal dengan flip/shift dan viewport padding.
- Statistika Data terpisah dari Evaluasi Model dan memuat statistik distribusi, histogram, tren bulanan, boxplot, kelengkapan, missing, dan outlier IQR.
- Prediksi memakai file asli, menampilkan 25 nilai dan 10 status belum tersedia, tanpa interval rekaan.
- Direktori menyediakan akses non-peta ke seluruh profil.
- Detail wilayah memiliki tab Ringkasan, Tren Harga, Prediksi, Evaluasi Model, dan Sumber Data; tren menerapkan HET mulai 22 Agustus 2025 dan prediksi memisahkan status forecast dari aktual.
- Evaluasi LightGBM memuat ringkasan model, MAE/RMSE/MAPE, pembanding, empat fold expanding-window, tren bulanan, ranking regional, residual, skenario A–D, serta tabel 35 wilayah dengan 10/20/Semua dan satu aksi Detail.
- Prediksi tetap persis 25 nilai tersedia dan 10 kosong, dengan visual cakupan 25/35 dan em dash hanya untuk kalkulasi yang mustahil.
- Beranda memuat Denyut Harga Beras Jawa Tengah berbasis data aktual dengan periode manual, peta, perubahan antarperiode, dan insight netral.
- Peta mempunyai ringkasan awal Jawa Tengah; klik hanya memilih, filter meredupkan wilayah lain, dan reset berada di toolbar agar tidak menimpa inset Karimunjawa.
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
- `npm test`: 6 file, 22 test lulus.
- `npm run build`: lulus, 2.200 modul ditransformasi.
- `npm run verify:ui`: lulus 72 kombinasi route/viewport/tema, 35 route wilayah, tooltip, tabel, prediksi, MIME, console, dan overflow.
- Direct refresh, invalid code, generic 404, mobile menu, dark mode, keyboard, filter, search, pagination, dan state kembali terverifikasi.

Screenshot final mencakup `artifacts/qa/home-{390,1440}-{light,dark}.png`, `evaluation-{390,768,1280,1440}-light.png`, dan `region-forecast-1440-light.png`.

### Fixture evaluasi dan cara mengganti

Satu-satunya placeholder berada di `src/data/evaluationData.ts`. File ini mengekspor interface non-literal `EvaluationDataset`; provenance berupa string, status sementara berupa boolean, status data berupa teks, array memakai tipe eksplisit, dan sampleCount/bias regional bersifat opsional. Ganti objek `evaluationDataset` dengan objek bertipe interface tersebut, pertahankan unit MAE/RMSE dalam Rp/kg dan MAPE dalam persen, set `isTemporary: false`, isi provenance/label/evaluationStatus berdasarkan artefak nyata, kemudian jalankan seluruh verifikasi. UI menyesuaikan copy otomatis tanpa perubahan komponen. Fixture tidak boleh digabungkan ke data prediksi asli atau workbook generated.

### Koreksi lanjutan 17 Desember 2026

- Tabel evaluasi regional kini memakai tepat delapan kolom: No, Kabupaten/kota, Kode BPS, MAE (Rp/kg), RMSE (Rp/kg), MAPE (%), Peringkat, dan Aksi. Satu-satunya aksi berlabel `Lihat evaluasi` dan menuju tab Evaluasi wilayah.
- Grafik prediksi wilayah memakai enam observasi aktual terbaru dari JSON harga asli, satu endpoint prediksi asli bila tersedia, serta garis HET putus-putus. Wilayah tanpa prediksi tetap menampilkan empty state tanpa grafik.
- Fakta prediksi kini menyebut HET target secara numerik, tanggal aktual terakhir, dan tanggal target. QA interaksi memeriksa ketiga fakta, tiga seri grafik, kontrak kolom, serta tautan aksi.
- Tidak ada kekurangan lain yang ditemukan dalam ruang lingkup koreksi ini. Keterbatasan yang tetap disengaja adalah angka evaluasi masih fixture sementara sampai artefak evaluasi final tervalidasi tersedia.
- Schema penggantian tidak lagi diturunkan dari literal fixture. Klaim fitur dan konfigurasi LightGBM yang tidak memiliki artefak pendukung telah dihapus; data hanya mempertahankan nama model dan target H+1 yang diminta pemilik.

### Berkas yang berubah pada revisi 17 Desember 2026

`src/data/evaluationData.ts`, halaman Home/Evaluation/Prediction/PredictionDetail/Map/Methodology, `RegionMap`, formatter Rupiah, stylesheet, pengujian Prediction/PredictionDetail/Evaluation, skrip QA, README, dan laporan ini. Workbook sumber, generator, data generated asli, serta hash pada `docs/data-audit.md` tidak diubah.

## 8. Keterbatasan

- Geometri administratif merepresentasikan 2020, sedangkan dataset penelitian sampai 2026.
- HET berasal dari konfigurasi kebijakan karena sheet `HET Beras` kosong.
- Angka evaluasi LightGBM masih fixture sementara untuk UI, bukan hasil final yang boleh dikutip; hyperparameter dan artefak training tervalidasi masih belum tersedia.
- Prediksi tersedia untuk 25 dari 35 wilayah; 10 wilayah tetap diberi status belum tersedia.
- Remote GitHub tersedia; push dan deployment produksi tidak dilakukan karena tugas ini tidak memberi otorisasi untuk mengubah layanan eksternal.
