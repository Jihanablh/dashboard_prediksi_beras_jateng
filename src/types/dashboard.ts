export type RegionKind = 'Kabupaten' | 'Kota'
export type PriceStatus = 'Aman' | 'Waspada' | 'Perlu Intervensi' | 'Data Tidak Tersedia'
export type UmkHistory = Record<2021 | 2022 | 2023 | 2024 | 2025 | 2026, number>

export interface RegionData {
  id: string
  nama: string
  jenis: RegionKind
  hargaAktual: number | null
  prediksiH1: number | null
  het: number
  umk: UmkHistory
  sumberHarga: string
  sumberUmk: string
}

export interface ModelMetric {
  key: 'MAE' | 'RMSE' | 'MAPE'
  nama: string
  nilai: number
  satuan: 'rupiah' | 'persen'
  definisi: string
}

export interface Regulation {
  nama: string
  status: string
  url: string
}

export type SortOption = 'prediksi-tertinggi' | 'prediksi-terendah' | 'nama-az' | 'umk-tertinggi'

export interface FilterState {
  search: string
  status: PriceStatus | 'Semua'
  jenis: RegionKind | 'Semua'
  sort: SortOption
}
