export type RegionKind = 'Kabupaten' | 'Kota'
export type PriceStatus = 'Di Bawah/Setara HET' | 'Di Atas HET' | 'Data Tidak Tersedia'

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
  prediction: null
  predictionDate: null
  umk: null
  het: number
}

export interface PricePoint { date: string; price: number }
export interface WorkbookAudit {
  sourceFile: string
  sheets: readonly { name: string; range: string; used: boolean; hidden?: boolean }[]
  recordCount: number
  regionCount: number
  dateCount: number
  periodStart: string
  periodEnd: string
  missingPriceCount: number
  sourceNote: string
  definition: string
}
export type SortOption = 'aktual-tertinggi' | 'aktual-terendah' | 'nama-az' | 'terbaru'
export interface FilterState { search: string; status: PriceStatus | 'Semua'; jenis: RegionKind | 'Semua'; sort: SortOption }
export interface Regulation { nama: string; status: string; url: string }
