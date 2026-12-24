import type { RegionData } from '../types/dashboard'
import { datasetStatistics, generatedRegions, workbookAudit } from './generated/workbookData'
import { targetDateResults } from './researchResults'

export { datasetStatistics, workbookAudit }
export const dashboardMeta = {
  title: 'Inteligensi Beras Jateng', description: 'Platform Prediksi dan Analisis Harga Beras Medium Jawa Tengah',
  latestDataDate: workbookAudit.periodEnd, hetZone: 'Zona I',
  priceSourceName: 'PPID Badan Pangan Nasional', priceSourceUrl: 'https://ppid.badanpangan.go.id/',
  umkSourceName: workbookAudit.umk.sourceName, umkSourceUrl: 'https://jateng.bps.go.id/id/statistics-table/2/NzA4IzI%3D/upah-minimum-kabupaten-kota-di-provinsi-jawa-tengah.html',
} as const

const predictionByCode = new Map(targetDateResults.map((item) => [item.code, item.prediction]))
export const regions: readonly RegionData[] = generatedRegions.map((region) => ({ ...region, prediction: predictionByCode.get(region.code) ?? null }))
export const periods = [...new Set(regions.flatMap((region) => Object.keys(region.yearlyActual)))].sort((a, b) => b.localeCompare(a))
