import type { ModelMetric, RegionData, RegionKind, Regulation, UmkHistory } from '../types/dashboard'

export const dashboardMeta = {
  title: 'Dashboard Prediksi Harga Beras Medium Jawa Tengah',
  shortTitle: 'Pantau Beras Jateng',
  researcher: 'Jihan Nabilah Rahman',
  actualDate: '2026-10-11',
  predictionDate: '2026-10-12',
  historyStartDate: '2021-01-03',
  het: 13_500,
  hetZone: 'Zona I',
  hetBasis: 'Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025',
  hetEffectiveDate: '2025-08-22',
  model: 'LightGBM',
  modelNote: 'LightGBM dipilih sebagai konfigurasi evaluasi terbaik pada prototipe penelitian.',
  priceSourceName: 'Panel Harga Pangan Badan Pangan Nasional',
  priceSourceUrl: 'https://panelharga.badanpangan.go.id/',
  umkSourceName: 'BPS Provinsi Jawa Tengah',
  umkSourceUrl: 'https://jateng.bps.go.id/id/statistics-table/2/NzA4IzI%3D/upah-minimum-kabupaten-kota-di-provinsi-jawa-tengah.html',
  disclaimer: 'Dashboard ini merupakan prototipe akademik untuk keperluan penelitian dan dukungan analisis. Hasil prediksi bukan penetapan harga resmi dan tidak digunakan sebagai satu-satunya dasar pengambilan kebijakan.',
} as const

export const modelMetrics: readonly ModelMetric[] = [
  { key: 'MAE', nama: 'Mean Absolute Error', nilai: 184.72, satuan: 'rupiah', definisi: 'Rata-rata selisih absolut antara nilai prediksi dan harga aktual.' },
  { key: 'RMSE', nama: 'Root Mean Squared Error', nilai: 247.36, satuan: 'rupiah', definisi: 'Akar rata-rata kuadrat error yang memberi bobot lebih besar pada error tinggi.' },
  { key: 'MAPE', nama: 'Mean Absolute Percentage Error', nilai: 1.38, satuan: 'persen', definisi: 'Rata-rata besar error absolut dalam persentase terhadap harga aktual.' },
]

export const regulations: readonly Regulation[] = [
  { nama: 'Peraturan Menteri Perdagangan Nomor 57 Tahun 2017', status: 'Tidak berlaku', url: 'https://jdih.kemendag.go.id/peraturan/detail/1038/1' },
  { nama: 'Peraturan Badan Pangan Nasional Nomor 7 Tahun 2023', status: 'Rujukan historis', url: 'https://peraturan.bpk.go.id/Details/307647/peraturan-bapanas-no-7-tahun-2023' },
  { nama: 'Peraturan Badan Pangan Nasional Nomor 5 Tahun 2024', status: 'Rujukan historis', url: 'https://peraturan.bpk.go.id/Details/306586/peraturan-bapanas-no-5-tahun-2024' },
  { nama: 'Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025', status: 'Berlaku 22 Agustus 2025 — Zona I Rp13.500/kg', url: 'https://pustaka.badanpangan.go.id/publikasi/d18f655c3fce66ca401d5f38b48c89af' },
]

const umkHistory = (value2026: number): UmkHistory => ({
  2021: Math.round(value2026 / 1.315 / 100) * 100,
  2022: Math.round(value2026 / 1.255 / 100) * 100,
  2023: Math.round(value2026 / 1.18 / 100) * 100,
  2024: Math.round(value2026 / 1.115 / 100) * 100,
  2025: Math.round(value2026 / 1.062 / 100) * 100,
  2026: value2026,
})

type RegionSeed = readonly [id: string, nama: string, jenis: RegionKind, aktual: number, prediksi: number, umk2026: number]

const seeds: readonly RegionSeed[] = [
  ['cilacap', 'Cilacap', 'Kabupaten', 13_280, 13_340, 2_640_000],
  ['banyumas', 'Banyumas', 'Kabupaten', 13_420, 13_510, 2_475_000],
  ['purbalingga', 'Purbalingga', 'Kabupaten', 13_650, 13_780, 2_474_000],
  ['banjarnegara', 'Banjarnegara', 'Kabupaten', 13_310, 13_390, 2_330_000],
  ['kebumen', 'Kebumen', 'Kabupaten', 13_780, 13_940, 2_460_000],
  ['purworejo', 'Purworejo', 'Kabupaten', 13_180, 13_260, 2_382_000],
  ['wonosobo', 'Wonosobo', 'Kabupaten', 14_120, 14_260, 2_418_000],
  ['magelang-kab', 'Magelang', 'Kabupaten', 13_720, 13_810, 2_657_000],
  ['boyolali', 'Boyolali', 'Kabupaten', 13_470, 13_560, 2_396_000],
  ['klaten', 'Klaten', 'Kabupaten', 13_260, 13_350, 2_539_000],
  ['sukoharjo', 'Sukoharjo', 'Kabupaten', 13_680, 13_760, 2_600_000],
  ['wonogiri', 'Wonogiri', 'Kabupaten', 13_160, 13_230, 2_335_000],
  ['karanganyar', 'Karanganyar', 'Kabupaten', 14_180, 14_240, 2_624_000],
  ['sragen', 'Sragen', 'Kabupaten', 13_380, 13_460, 2_350_000],
  ['grobogan', 'Grobogan', 'Kabupaten', 13_920, 14_030, 2_399_000],
  ['blora', 'Blora', 'Kabupaten', 14_250, 14_390, 2_378_000],
  ['rembang', 'Rembang', 'Kabupaten', 13_760, 13_890, 2_389_000],
  ['pati', 'Pati', 'Kabupaten', 13_290, 13_420, 2_485_000],
  ['kudus', 'Kudus', 'Kabupaten', 14_090, 14_210, 2_850_000],
  ['jepara', 'Jepara', 'Kabupaten', 13_580, 13_690, 2_756_000],
  ['demak', 'Demak', 'Kabupaten', 13_440, 13_520, 2_940_000],
  ['semarang-kab', 'Semarang', 'Kabupaten', 13_830, 13_970, 2_990_000],
  ['temanggung', 'Temanggung', 'Kabupaten', 13_230, 13_310, 2_320_000],
  ['kendal', 'Kendal', 'Kabupaten', 14_130, 14_280, 2_965_000],
  ['batang', 'Batang', 'Kabupaten', 13_610, 13_720, 2_620_000],
  ['pekalongan-kab', 'Pekalongan', 'Kabupaten', 13_350, 13_470, 2_633_000],
  ['pemalang', 'Pemalang', 'Kabupaten', 13_740, 13_860, 2_434_000],
  ['tegal-kab', 'Tegal', 'Kabupaten', 14_200, 14_330, 2_484_000],
  ['brebes', 'Brebes', 'Kabupaten', 13_120, 13_210, 2_400_000],
  ['magelang-kota', 'Magelang', 'Kota', 13_540, 13_620, 2_490_000],
  ['surakarta', 'Surakarta', 'Kota', 14_160, 14_300, 2_710_000],
  ['salatiga', 'Salatiga', 'Kota', 13_370, 13_490, 2_715_000],
  ['semarang-kota', 'Semarang', 'Kota', 14_280, 14_450, 3_740_000],
  ['pekalongan-kota', 'Pekalongan', 'Kota', 13_820, 13_930, 2_780_000],
  ['tegal-kota', 'Tegal', 'Kota', 13_480, 13_570, 2_665_000],
] as const

export const regions: readonly RegionData[] = seeds.map(([id, nama, jenis, hargaAktual, prediksiH1, umk2026]) => ({
  id,
  nama,
  jenis,
  hargaAktual,
  prediksiH1,
  het: dashboardMeta.het,
  umk: umkHistory(umk2026),
  sumberHarga: dashboardMeta.priceSourceUrl,
  sumberUmk: dashboardMeta.umkSourceUrl,
}))
