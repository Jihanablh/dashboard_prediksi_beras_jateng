import type { HetPeriod } from '../types/dashboard'

/** Tabel 3.1 skripsi: HET beras medium Zona I (Jawa Tengah) menurut tanggal berlaku, dari yang terlama. */
export const hetPeriods: readonly HetPeriod[] = [
  { start: '2021-01-03', end: '2023-03-30', value: 9_450, basis: 'Peraturan Menteri Perdagangan Nomor 57/M-DAG/PER/8/2017', url: 'https://jdih.kemendag.go.id/peraturan/detail/1038/1' },
  { start: '2023-03-31', end: '2024-06-04', value: 10_900, basis: 'Peraturan Badan Pangan Nasional Nomor 7 Tahun 2023', url: 'https://peraturan.bpk.go.id/Details/307647/peraturan-bapanas-no-7-tahun-2023' },
  { start: '2024-06-05', end: '2025-08-21', value: 12_500, basis: 'Peraturan Badan Pangan Nasional Nomor 5 Tahun 2024', url: 'https://peraturan.bpk.go.id/Details/306586/peraturan-bapanas-no-5-tahun-2024' },
  { start: '2025-08-22', end: null, value: 13_500, basis: 'Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025', url: 'https://pustaka.badanpangan.go.id/publikasi/d18f655c3fce66ca401d5f38b48c89af' },
]
