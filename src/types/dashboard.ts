export type RegionKind = 'Kabupaten' | 'Kota'
export type PriceStatus = 'Di atas HET' | 'Sesuai HET' | 'Di bawah HET' | 'Data tidak tersedia'
export type SortOption = 'selisih-terbesar' | 'harga-tertinggi' | 'harga-terendah' | 'nama-az' | 'nama-za' | 'umk-tertinggi' | 'umk-terendah'
export type AnalysisTab = 'grafik' | 'tabel'
export type PageSize = '10' | '12' | '20' | '24' | 'all'
export type DetailTab = 'ringkasan' | 'tren' | 'prediksi' | 'evaluasi' | 'sumber'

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
  prediction: number | null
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

export interface HetPeriod { start: string; end: string | null; value: number; basis: string; url: string }
export interface MetricSet { rmse: number; mae: number; mape: number }
export interface RegionEvaluation { code: string; observations: number; lightgbm: MetricSet; naive: MetricSet }
export interface TargetDateResult { code: string; prediction: number | null; actual: number | null }

export interface WorkbookAudit {
  recordCount: number
  regionCount: number
  periodStart: string
  periodEnd: string
  missingPriceCount: number
  duplicatePriceKeyCount: number
  definition: string
  umk: {
    sourceName: string
    years: readonly number[]
    latestYear: number
    matchedRegionCount: number
    regionYearCount: number
    blankValueCount: number
    malformedRowCount: number
    unmatchedUmkCodes: readonly string[]
    unmatchedPriceCodes: readonly string[]
  }
}

export interface HistogramBin { start: number; end: number; count: number }
export interface MonthlyPriceSummary { month: string; mean: number; median: number; count: number }
export interface RegionDistribution { code: string; label: string; min: number; q1: number; median: number; q3: number; max: number; count: number; missing: number; completenessPercent: number }
export interface DatasetStatistics {
  validObservationCount: number
  calendarDateCount: number
  possibleRegionDateCount: number
  missingRegionDateCount: number
  completenessPercent: number
  min: number
  max: number
  mean: number
  standardDeviation: number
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
