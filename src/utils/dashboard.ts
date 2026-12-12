import type { FilterState, PriceStatus, RegionData } from '../types/dashboard'

export const getChange = (actual: number | null, prediction: number | null) => {
  if (actual === null || prediction === null || actual === 0) return { nominal: null, percent: null }
  return { nominal: prediction - actual, percent: ((prediction - actual) / actual) * 100 }
}

export const getHetDifference = (prediction: number | null, het: number) => {
  if (prediction === null || het === 0) return { nominal: null, percent: null }
  return { nominal: prediction - het, percent: ((prediction - het) / het) * 100 }
}

export const getStatus = (prediction: number | null, het: number): PriceStatus => {
  if (prediction === null || !Number.isFinite(prediction) || het <= 0) return 'Data Tidak Tersedia'
  if (prediction <= het) return 'Aman'
  if (prediction <= het * 1.05) return 'Waspada'
  return 'Perlu Intervensi'
}

export const rankByPrediction = (data: readonly RegionData[]) =>
  [...data].sort((a, b) => (b.prediksiH1 ?? -Infinity) - (a.prediksiH1 ?? -Infinity))

export const rankByUmk = (data: readonly RegionData[]) =>
  [...data].sort((a, b) => b.umk[2026] - a.umk[2026])

export const getExtremes = (data: readonly RegionData[]) => {
  const ranked = rankByPrediction(data).filter((region) => region.prediksiH1 !== null)
  return { highest: ranked[0] ?? null, lowest: ranked.at(-1) ?? null }
}

export const countAboveHet = (data: readonly RegionData[]) =>
  data.filter((region) => region.prediksiH1 !== null && region.prediksiH1 > region.het).length

export const getStatusCounts = (data: readonly RegionData[]) =>
  data.reduce<Record<PriceStatus, number>>((counts, region) => {
    counts[getStatus(region.prediksiH1, region.het)] += 1
    return counts
  }, { Aman: 0, Waspada: 0, 'Perlu Intervensi': 0, 'Data Tidak Tersedia': 0 })

export const filterRegions = (data: readonly RegionData[], filters: FilterState) => {
  const term = filters.search.trim().toLocaleLowerCase('id-ID')
  const filtered = data.filter((region) => {
    const label = `${region.jenis} ${region.nama}`.toLocaleLowerCase('id-ID')
    return (!term || label.includes(term))
      && (filters.status === 'Semua' || getStatus(region.prediksiH1, region.het) === filters.status)
      && (filters.jenis === 'Semua' || region.jenis === filters.jenis)
  })
  return filtered.sort((a, b) => {
    if (filters.sort === 'prediksi-terendah') return (a.prediksiH1 ?? Infinity) - (b.prediksiH1 ?? Infinity)
    if (filters.sort === 'nama-az') return `${a.jenis} ${a.nama}`.localeCompare(`${b.jenis} ${b.nama}`, 'id-ID')
    if (filters.sort === 'umk-tertinggi') return b.umk[2026] - a.umk[2026]
    return (b.prediksiH1 ?? -Infinity) - (a.prediksiH1 ?? -Infinity)
  })
}

export const canAddComparison = (selectedIds: readonly string[], id: string, limit = 5) =>
  selectedIds.includes(id) || selectedIds.length < limit

export const predictionRanks = (data: readonly RegionData[]) =>
  new Map(rankByPrediction(data).map((region, index) => [region.id, index + 1]))

export const umkRanks = (data: readonly RegionData[]) =>
  new Map(rankByUmk(data).map((region, index) => [region.id, index + 1]))
