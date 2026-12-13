export type RegionKind = 'Kabupaten' | 'Kota'
export type PriceStatus = 'Di atas HET' | 'Sesuai HET' | 'Di bawah HET' | 'Data tidak tersedia'
export type SortOption = 'selisih-terbesar' | 'harga-tertinggi' | 'harga-terendah' | 'nama-az' | 'nama-za' | 'umk-tertinggi' | 'umk-terendah'
export type AnalysisTab = 'grafik' | 'tabel'
export type PageSize = '10' | '20' | 'all'
export type DetailTab = 'ringkasan' | 'tren' | 'prediksi' | 'evaluasi' | 'sumber'
export type PredictionAvailability = 'Prediksi tersedia' | 'Prediksi belum tersedia'

export interface PricePoint { date: string; price: number }
export interface RegionData {
  id: string
  name: string
  kind: RegionKind
  sourceName: string
  code: string
  actualPrice: number | null
  actualDate: string | null
  firstDate: string
  recordCount: number
  markets: readonly string[]
  yearlyActual: Readonly<Record<string, PricePoint | undefined>>
  umk: number | null
  umkYear: number | null
  umkHistory: Readonly<Record<string, number | null | undefined>>
  het: number
  prediction: number | null
  predictionDate: string | null
  predictionAvailability: PredictionAvailability
}

export interface RegionView extends RegionData {
  selectedActual: number | null
  selectedActualDate: string | null
  selectedUmk: number | null
  selectedUmkYear: number | null
  selectedHet: number | null
  difference: number | null
  differencePercent: number | null
  status: PriceStatus
}

export interface PredictionView extends RegionData {
  latestActual: number | null
  nominalChange: number | null
  percentChange: number | null
  predictionHet: number | null
  predictionHetDifference: number | null
  predictionHetPercent: number | null
  predictionHetStatus: PriceStatus
}

export interface WorkbookAudit {
  sourceFile: string
  sheets: readonly { name: string; range: string; used: boolean; hidden?: boolean }[]
  recordCount: number
  regionCount: number
  dateCount: number
  periodStart: string
  periodEnd: string
  missingPriceCount: number
  duplicatePriceKeyCount: number
  sourceNote: string
  definition: string
  umk: {
    sourceName: string
    years: readonly number[]
    latestYear: number
    audits: readonly { file: string; sheet: string; range: string; year: number; unit: string; rowCount: number; blankValueCount: number; duplicateCodeCount: number; malformedRowCount: number }[]
    matchedRegionCount: number
    unmatchedUmkCodes: readonly string[]
    unmatchedPriceCodes: readonly string[]
  }
  prediction: {
    file: string | null
    sheet: string | null
    targetDate: string | null
    rowCount: number
    availableCount: number
    missingCount: number
    duplicateNameCount: number
    statusMismatchCount: number
    unmatchedNames: readonly string[]
    joinMethod: string
    modelName: string | null
  }
  modelEvaluation: {
    available: boolean
    files: readonly string[]
    reason: string
  }
  otherFiles: readonly { file: string; sheet: string; rowCount: number; nonEmptyCellCount: number; classification: string }[]
}

export interface HistogramBin { start: number; end: number; count: number }
export interface MonthlyPriceSummary { month: string; mean: number; median: number; count: number }
export interface RegionDistribution { code: string; label: string; min: number; q1: number; median: number; q3: number; max: number; count: number }
export interface PriceOutlier { code: string; label: string; date: string; price: number; direction: 'Rendah' | 'Tinggi' }
export interface DatasetStatistics {
  rawObservationCount: number
  validObservationCount: number
  uniqueDateCount: number
  possibleRegionDateCount: number
  missingRegionDateCount: number
  completenessPercent: number
  min: number
  max: number
  mean: number
  median: number
  q1: number
  q3: number
  iqr: number
  lowerFence: number
  upperFence: number
  outlierCount: number
  histogram: readonly HistogramBin[]
  monthly: readonly MonthlyPriceSummary[]
  regionDistributions: readonly RegionDistribution[]
  outlierExamples: readonly PriceOutlier[]
}

export interface DashboardState {
  period: string
  search: string
  status: PriceStatus | 'Semua'
  jenis: RegionKind | 'Semua'
  sort: SortOption
  tab: AnalysisTab
  size: PageSize
  page: number
}
export interface Regulation { nama: string; status: string; url: string }
