import type { FilterState, PriceStatus, RegionData } from '../types/dashboard'
export const getHetDifference = (price: number | null, het: number) => price === null || het === 0 ? { nominal: null, percent: null } : { nominal: price - het, percent: ((price - het) / het) * 100 }
export const getStatus = (price: number | null, het: number): PriceStatus => price === null || !Number.isFinite(price) || het <= 0 ? 'Data Tidak Tersedia' : price <= het ? 'Di Bawah/Setara HET' : 'Di Atas HET'
export const rankByActual = (data: readonly RegionData[]) => [...data].sort((a, b) => (b.actualPrice ?? -Infinity) - (a.actualPrice ?? -Infinity))
export const getExtremes = (data: readonly RegionData[]) => { const ranked = rankByActual(data).filter((region) => region.actualPrice !== null); return { highest: ranked[0] ?? null, lowest: ranked.at(-1) ?? null } }
export const countAboveHet = (data: readonly RegionData[]) => data.filter((region) => region.actualPrice !== null && region.actualPrice > region.het).length
export const getStatusCounts = (data: readonly RegionData[]) => data.reduce<Record<PriceStatus, number>>((counts, region) => { counts[getStatus(region.actualPrice, region.het)] += 1; return counts }, { 'Di Bawah/Setara HET': 0, 'Di Atas HET': 0, 'Data Tidak Tersedia': 0 })
export const filterRegions = (data: readonly RegionData[], filters: FilterState) => {
  const term = filters.search.trim().toLocaleLowerCase('id-ID')
  return data.filter((region) => (!term || `${region.kind} ${region.name}`.toLocaleLowerCase('id-ID').includes(term)) && (filters.status === 'Semua' || getStatus(region.actualPrice, region.het) === filters.status) && (filters.jenis === 'Semua' || region.kind === filters.jenis)).sort((a, b) => {
    if (filters.sort === 'aktual-terendah') return (a.actualPrice ?? Infinity) - (b.actualPrice ?? Infinity)
    if (filters.sort === 'nama-az') return `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID')
    if (filters.sort === 'terbaru') return (b.actualDate ?? '').localeCompare(a.actualDate ?? '') || `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID')
    return (b.actualPrice ?? -Infinity) - (a.actualPrice ?? -Infinity)
  })
}
export const canAddComparison = (selectedIds: readonly string[], id: string, limit = 5) => selectedIds.includes(id) || selectedIds.length < limit
export const actualRanks = (data: readonly RegionData[]) => new Map(rankByActual(data).map((region, index) => [region.id, index + 1]))
