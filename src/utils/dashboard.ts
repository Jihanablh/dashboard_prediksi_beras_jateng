import { hetPeriods } from '../data/hetPeriods'
import { modelInfo } from '../data/researchResults'
import type { DashboardState, PredictionView, PriceStatus, RegionData, RegionView, SortOption } from '../types/dashboard'

export const getStatus = (actual: number | null, het: number | null): PriceStatus => {
  if (actual === null || het === null || !Number.isFinite(actual) || !Number.isFinite(het) || het <= 0) return 'Data tidak tersedia'
  if (actual > het) return 'Di atas HET'
  if (actual === het) return 'Sesuai HET'
  return 'Di bawah HET'
}

export const getHetDifference = (actual: number | null, het: number | null) => {
  if (actual === null || het === null || !Number.isFinite(actual) || !Number.isFinite(het) || het <= 0) return { nominal: null, percent: null }
  return { nominal: actual - het, percent: ((actual - het) / het) * 100 }
}

/** HET yang berlaku pada tanggal tersebut, atau null bila tanggal di luar periode penelitian. */
export const getHetForDate = (date: string | null) => (date && hetPeriods.filter((item) => item.start <= date).at(-1)?.value) || null

export const median = (values: readonly (number | null | undefined)[]) => {
  const valid = values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value)).sort((a, b) => a - b)
  if (!valid.length) return null
  const middle = Math.floor(valid.length / 2)
  return valid.length % 2 ? valid[middle]! : (valid[middle - 1]! + valid[middle]!) / 2
}

export const average = (values: readonly (number | null | undefined)[]) => {
  const valid = values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  return valid.length ? valid.reduce((sum, value) => sum + value, 0) / valid.length : null
}

export const toRegionView = (region: RegionData, period: string): RegionView => {
  const point = region.yearlyActual[period]
  const actual = point?.price ?? null
  const actualDate = point?.date ?? null
  const selectedHet = getHetForDate(actualDate)
  const difference = getHetDifference(actual, selectedHet)
  const umk = region.umkHistory[period] ?? null
  return { ...region, selectedActual: actual, selectedActualDate: actualDate, selectedUmk: umk, selectedUmkYear: umk === null ? null : Number(period), selectedHet, difference: difference.nominal, differencePercent: difference.percent, status: getStatus(actual, selectedHet) }
}

export const toPredictionView = (region: RegionData): PredictionView => {
  const latestActual = region.actualPrice
  const prediction = region.prediction
  const nominalChange = latestActual === null || prediction === null ? null : prediction - latestActual
  const percentChange = nominalChange === null || latestActual === null || latestActual === 0 ? null : nominalChange / latestActual * 100
  const predictionHet = getHetForDate(modelInfo.targetDate)
  const difference = getHetDifference(prediction, predictionHet)
  return { ...region, latestActual, nominalChange, percentChange, predictionHet, predictionHetDifference: difference.nominal, predictionHetPercent: difference.percent, predictionHetStatus: getStatus(prediction, predictionHet) }
}

const compareNullable = (a: number | null, b: number | null, direction: 'asc' | 'desc') => {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return direction === 'asc' ? a - b : b - a
}
const label = (region: RegionView) => `${region.kind} ${region.name}`

export const sortRegions = (regions: readonly RegionView[], sort: SortOption) => [...regions].sort((a, b) => {
  const result = sort === 'harga-tertinggi' ? compareNullable(a.selectedActual, b.selectedActual, 'desc')
    : sort === 'harga-terendah' ? compareNullable(a.selectedActual, b.selectedActual, 'asc')
      : sort === 'umk-tertinggi' ? compareNullable(a.selectedUmk, b.selectedUmk, 'desc')
        : sort === 'umk-terendah' ? compareNullable(a.selectedUmk, b.selectedUmk, 'asc')
          : sort === 'nama-az' ? label(a).localeCompare(label(b), 'id-ID')
            : sort === 'nama-za' ? label(b).localeCompare(label(a), 'id-ID')
              : compareNullable(a.difference, b.difference, 'desc')
  return result || a.code.localeCompare(b.code)
})

export const filterAndSortRegions = (regions: readonly RegionView[], state: Pick<DashboardState, 'search' | 'status' | 'jenis' | 'sort'>) => {
  const term = state.search.trim().toLocaleLowerCase('id-ID')
  return sortRegions(regions.filter((region) => (!term || label(region).toLocaleLowerCase('id-ID').includes(term)) && (state.status === 'Semua' || region.status === state.status) && (state.jenis === 'Semua' || region.kind === state.jenis)), state.sort)
}

export const getStatusCounts = (regions: readonly RegionView[]) => regions.reduce<Record<PriceStatus, number>>((counts, region) => { counts[region.status] += 1; return counts }, { 'Di atas HET': 0, 'Sesuai HET': 0, 'Di bawah HET': 0, 'Data tidak tersedia': 0 })

/** Peringkat dengan nilai seri: wilayah bernilai sama mendapat peringkat yang sama. */
export const getRank = (value: number | null, values: readonly number[]) => value === null ? null : 1 + values.filter((item) => item > value).length

export const regionLabel = (region: { kind: string; name: string }) => `${region.kind} ${region.name}`

/** Seluruh wilayah yang memiliki nilai terbesar, agar nilai seri tidak hilang. */
export const getLeaders = <T,>(items: readonly T[], value: (item: T) => number | null) => {
  const top = Math.max(...items.map((item) => value(item) ?? -Infinity))
  return Number.isFinite(top) ? items.filter((item) => value(item) === top) : []
}
export const joinNames = (names: readonly string[]) => names.length < 3 ? names.join(' dan ') : `${names.slice(0, -1).join(', ')}, dan ${names.at(-1)}`

/** Alasan prediksi tidak tersedia, sesuai Subbab 4.8.1. */
export const isLastPriceEarly = (region: RegionData, cutoff: string) => region.actualDate !== null && region.actualDate < cutoff

export const paginateItems = <T,>(items: readonly T[], size: string, page: number) => size === 'all' ? [...items] : items.slice((page - 1) * Number(size), page * Number(size))
export const getPageCount = (count: number, size: string) => size === 'all' ? 1 : Math.max(1, Math.ceil(count / Number(size)))
