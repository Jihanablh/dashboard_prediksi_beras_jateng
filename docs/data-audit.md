# Audit data dan geospasial

Tanggal audit: 13 Desember 2026. Audit ini dilakukan read-only terhadap workbook sumber; folder `data/` tetap diabaikan Git. Join final tidak memakai fuzzy matching.

## Inventaris sumber

| Sumber | Isi | Periode/satuan | Baris/wilayah | Blank/duplikat/mismatch | SHA-256 awal |
| --- | --- | --- | ---: | --- | --- |
| `data/Beras Medium Konsumen Jateng.xlsx` | `Rekap Harga` A1:F66467; metadata; pasar | 2021-01-03–2026-10-11, Rp/kg | 66.461 / 35 | 0 / 0 / 0 | `6B36BFFBE62FF71975F7AA880716F654DD39791AD0BCA219F6F03F7BD20603D7` |
| `data/UMK/...2021.xlsx` | `Sheet1` A1:B38 | 2021, Rp/bulan | 35 | 0 / 0 / 0 | `EC602BB82F9A4CE4C28122726A27B68024D1C84D65C22C711817178E68EDD571` |
| `data/UMK/...2022.xlsx` | `Sheet1` A1:B38 | 2022, Rp/bulan | 35 | 0 / 0 / 0 | `7C3CAC8DFA8E527600DBA9537935F40907CDD5CAE2A919F9F7A2F68E8B665710` |
| `data/UMK/...2023.xlsx` | `Sheet1` A1:B38 | 2023, Rp/bulan | 35 | 0 / 0 / 0 | `35920E79D884C4A3854ECEC0484024A69DE4DF653306EA8D7224530C04506A64` |
| `data/UMK/...2024.xlsx` | `Sheet1` A1:B38 | 2024, Rp/bulan | 35 | 0 / 0 / 0 | `E57F79D090503E929BEADA07C8F95FF5079E40E72746F47824812BE5FC99E405` |
| `data/UMK/...2025.xlsx` | `Sheet1` A1:B38 | 2025, Rp/bulan | 35 | 0 / 0 / 0 | `46E04F2A33CB07FCC2E66C7B92743BD7BEE9E8EA443E725468632D764C687067` |
| `data/UMK/...2026.xlsx` | `Sheet1` A1:B38 | 2026, Rp/bulan | 35 | 0 / 0 / 0 | `B4AE797734F4C57CC42BE50F61E95D315490318CE6B05A59E5AAEA85484C036E` |
| `data/prediksi_12_oktober_2026_sebelum_harga_aktual (1).xlsx` | Prediksi terpisah | 12 Oktober 2026 | 35 (25 numerik, 10 kosong) | 0 duplikat / 0 status mismatch / 0 nama unmatched | `931C00C27FDA1096B59B8433CB1CEEFD6CDC8A4F86640EAA2ECF196AA326F33F` |

> Pembaruan 24 Desember 2026: website kini memakai empat periode HET (Tabel 3.1 skripsi), prediksi dari notebook final di `src/data/researchResults.ts`, dan tidak lagi memublikasikan harga harian. Keterangan HET tunggal dan file prediksi di bawah ini adalah kondisi audit lama.

Sheet `HET Beras` pada workbook harga kosong. HET Rp13.500/kg Zona I merupakan konfigurasi kebijakan terpisah berdasarkan Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025 dan hanya diterapkan untuk observasi pada/setelah 22 Agustus 2025. Harga prediksi tidak pernah dipakai sebagai aktual. Prediksi dipetakan melalui tabel eksplisit 35 nama sumber ke 35 kode BPS; nilai dan status sumber divalidasi sebelum join.

## Pemetaan 35 wilayah

Kode harga seperti `33.04` dinormalisasi deterministik menjadi empat digit `3304`, lalu digabung exact ke kode BPS UMK. Nama geometri dipetakan melalui tabel exact yang dapat diaudit; kode BPS hasil join menjadi identitas final.

| Nama asli harga | Nama normalisasi | Kode BPS | Nama exact geometri | Status join |
| --- | --- | --- | --- | --- |
| Kab. Banjarnegara | Kabupaten Banjarnegara | 3304 | Banjarnegara | Berhasil |
| Kab. Banyumas | Kabupaten Banyumas | 3302 | Banyumas | Berhasil |
| Kab. Batang | Kabupaten Batang | 3325 | Batang | Berhasil |
| Kab. Blora | Kabupaten Blora | 3316 | Blora | Berhasil |
| Kab. Boyolali | Kabupaten Boyolali | 3309 | Boyolali | Berhasil |
| Kab. Brebes | Kabupaten Brebes | 3329 | Brebes | Berhasil |
| Kab. Cilacap | Kabupaten Cilacap | 3301 | Cilacap | Berhasil |
| Kab. Demak | Kabupaten Demak | 3321 | Demak | Berhasil |
| Kab. Grobogan | Kabupaten Grobogan | 3315 | Grobogan | Berhasil |
| Kab. Jepara | Kabupaten Jepara | 3320 | Jepara | Berhasil |
| Kab. Karanganyar | Kabupaten Karanganyar | 3313 | Karanganyar | Berhasil |
| Kab. Kebumen | Kabupaten Kebumen | 3305 | Kebumen | Berhasil |
| Kab. Kendal | Kabupaten Kendal | 3324 | Kendal | Berhasil |
| Kab. Klaten | Kabupaten Klaten | 3310 | Klaten | Berhasil |
| Kab. Kudus | Kabupaten Kudus | 3319 | Kudus | Berhasil |
| Kab. Magelang | Kabupaten Magelang | 3308 | Magelang | Berhasil |
| Kab. Pati | Kabupaten Pati | 3318 | Pati | Berhasil |
| Kab. Pekalongan | Kabupaten Pekalongan | 3326 | Pekalongan | Berhasil |
| Kab. Pemalang | Kabupaten Pemalang | 3327 | Pemalang | Berhasil |
| Kab. Purbalingga | Kabupaten Purbalingga | 3303 | Purbalingga | Berhasil |
| Kab. Purworejo | Kabupaten Purworejo | 3306 | Purworejo | Berhasil |
| Kab. Rembang | Kabupaten Rembang | 3317 | Rembang | Berhasil |
| Kab. Semarang | Kabupaten Semarang | 3322 | Semarang | Berhasil |
| Kab. Sragen | Kabupaten Sragen | 3314 | Sragen | Berhasil |
| Kab. Sukoharjo | Kabupaten Sukoharjo | 3311 | Sukoharjo | Berhasil |
| Kab. Tegal | Kabupaten Tegal | 3328 | Tegal | Berhasil |
| Kab. Temanggung | Kabupaten Temanggung | 3323 | Temanggung | Berhasil |
| Kab. Wonogiri | Kabupaten Wonogiri | 3312 | Wonogiri | Berhasil |
| Kab. Wonosobo | Kabupaten Wonosobo | 3307 | Wonosobo | Berhasil |
| Kota Magelang | Kota Magelang | 3371 | Kota Magelang | Berhasil |
| Kota Pekalongan | Kota Pekalongan | 3375 | Kota Pekalongan | Berhasil |
| Kota Salatiga | Kota Salatiga | 3373 | Kota Salatiga | Berhasil |
| Kota Semarang | Kota Semarang | 3374 | Kota Semarang | Berhasil |
| Kota Surakarta | Kota Surakarta | 3372 | Kota Surakarta | Berhasil |
| Kota Tegal | Kota Tegal | 3376 | Kota Tegal | Berhasil |

Hasil: harga 35, UMK 35 untuk setiap tahun 2021–2026, geometri 35, join berhasil 35, kode unik 35, duplikat 0, tidak terpetakan 0.

## Provenance geospasial

- Dataset: geoBoundaries gbOpen Indonesia ADM2, boundary ID `IDN-ADM2-22746128`, tahun representasi 2020, build 2 November 2026.
- Sumber asli yang tercantum pada metadata: Badan Pusat Statistik (BPS), World Food Programme, dan OCHA ROAP.
- URL snapshot: `https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2_simplified.geojson`.
- Diakses: 13 Desember 2026. Lisensi: Creative Commons Attribution 3.0 IGO. CRS: EPSG:4326 / urutan longitude-latitude RFC 7946.
- Preprocessing: subset exact-name dari 519 ADM2 ke 35 kabupaten/kota Jawa Tengah; properti dikurangi dan kode BPS ditambahkan; tidak ada penggambaran ulang atau modifikasi bentuk di luar simplifikasi upstream. Pada render, winding RFC 7946 dibalik hanya dalam memori untuk konvensi spherical ring `d3-geo`; file sumber/bundle tidak diubah.
- Validasi: tepat 35 fitur; 35 kode BPS unik; semua `Polygon`/`MultiPolygon`; bounds `[108.55590060000009, -8.21173, 111.69140330000005, -5.725698]`; unmatched/duplicate 0.
- SHA-256 sumber: `92607bbb231d3632fc55ab677d33fdd7f4e49fde1a11042f4ee625a848762717`.
- SHA-256 hasil bundle `public/data/maps/jateng-35.geojson`: `1cc8d12879db85db6e6623330c81e8519c1e290ca04d5830290e6e0ca0ed0ce6`.

`d3-geo` ditambahkan sebagai dependency minimum untuk proyeksi geografis dan `fitExtent`; tidak ada basemap, API key, atau layanan peta runtime.

## Rumus

- Status: aktual > HET = Di atas; aktual = HET = Sesuai; aktual < HET = Di bawah. Aktual/HET missing, non-finite, atau HET <= 0 = Data tidak tersedia.
- Selisih nominal = aktual − HET.
- Selisih persen = ((aktual − HET) / HET) × 100, hanya untuk HET valid dan positif.
- Mean, median, min, maks, proporsi, dan rank hanya memakai nilai valid; tie diurutkan stabil dengan kode BPS. Missing tidak diubah menjadi nol.

## Audit benchmark

Screenshot Playwright read-only pada 1440 px disimpan sementara di `artifacts/` (ignored). Kenangan Global dapat diamati dan memengaruhi hierarki serif, whitespace, ritme section bernomor, serta fakta ringkas—tanpa menyalin layout/aset/copy. Maysan GEOAI dapat diamati pada hero; pengaruh yang dipakai hanya peta dominan, framing spasial, dan identitas data. Jogja Siaga berhenti pada intro/splash gelap pada audit aktual, sehingga detailnya tidak diasumsikan; prinsip eksplorasi wilayah dan keterhubungan statistik–grafik–tabel–detail berasal dari arahan pemilik.
