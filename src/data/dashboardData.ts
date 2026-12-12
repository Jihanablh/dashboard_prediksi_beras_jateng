import type { Regulation } from '../types/dashboard'
import { generatedRegions, workbookAudit } from './generated/workbookData'

export { workbookAudit }
export const dashboardMeta = {
  title: 'Dashboard Harga Beras Medium Jawa Tengah', shortTitle: 'Pantau Beras Jateng', researcher: 'Jihan Nabilah Rahman',
  historyStartDate: workbookAudit.periodStart, latestWorkbookDate: workbookAudit.periodEnd,
  het: 13_500, hetZone: 'Zona I', hetBasis: 'Keputusan Kepala Badan Pangan Nasional Nomor 299 Tahun 2025', hetEffectiveDate: '2025-08-22',
  priceSourceName: 'Panel Harga Pangan Badan Pangan Nasional', priceSourceUrl: 'https://panelharga.badanpangan.go.id/',
  disclaimer: 'Dashboard ini merupakan prototipe akademik untuk dukungan analisis. Workbook sumber menyediakan harga aktual, bukan prediksi, UMK, atau metrik model. Nilai yang tidak tersedia ditandai secara eksplisit.',
} as const
export const regions = generatedRegions.map((region) => ({ ...region, prediction: null, predictionDate: null, umk: null, het: dashboardMeta.het }))
export const modelMetrics = [] as const
export const regulations: readonly Regulation[] = [
  { nama: 'Peraturan Menteri Perdagangan Nomor 57 Tahun 2017', status: 'Tidak berlaku', url: 'https://jdih.kemendag.go.id/peraturan/detail/1038/1' },
  { nama: 'Peraturan Badan Pangan Nasional Nomor 7 Tahun 2023', status: 'Rujukan historis', url: 'https://peraturan.bpk.go.id/Details/307647/peraturan-bapanas-no-7-tahun-2023' },
  { nama: 'Peraturan Badan Pangan Nasional Nomor 5 Tahun 2024', status: 'Rujukan historis', url: 'https://peraturan.bpk.go.id/Details/306586/peraturan-bapanas-no-5-tahun-2024' },
  { nama: dashboardMeta.hetBasis, status: 'Berlaku 22 Agustus 2025 — Zona I Rp13.500/kg', url: 'https://pustaka.badanpangan.go.id/publikasi/d18f655c3fce66ca401d5f38b48c89af' },
]
