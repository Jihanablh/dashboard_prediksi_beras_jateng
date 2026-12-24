import { describe, expect, it } from 'vitest'
import { datasetStatistics, regions, workbookAudit } from '../data/dashboardData'
import { filterAndSortRegions, getHetDifference, getHetForDate, getLeaders, getRank, getStatus, getStatusCounts, joinNames, median, toPredictionView, toRegionView } from './dashboard'

describe('integrasi workbook harga dan UMK', () => {
  it('memuat harga aktual, UMK BPS, dan audit sumber tanpa blank/duplikat/mismatch', () => {
    expect(workbookAudit.recordCount).toBe(66_461)
    expect(workbookAudit.regionCount).toBe(35)
    expect(workbookAudit.missingPriceCount).toBe(0)
    expect(workbookAudit.duplicatePriceKeyCount).toBe(0)
    expect(workbookAudit.umk.years).toEqual([2021, 2022, 2023, 2024, 2025, 2026])
    expect(workbookAudit.umk.latestYear).toBe(2026)
    expect(workbookAudit.umk.matchedRegionCount).toBe(35)
    expect(workbookAudit.umk).toMatchObject({ regionYearCount: 210, blankValueCount: 0, malformedRowCount: 0 })
    expect(workbookAudit.umk.unmatchedPriceCodes).toEqual([])
    expect(workbookAudit.umk.unmatchedUmkCodes).toEqual([])
  })

  it('mempertahankan nilai sumber exact dan membedakan empat pasangan nama serupa', () => {
    const banjarnegara = regions.find((region) => region.code === '3304')
    expect(banjarnegara).toMatchObject({ id: 'banjarnegara', actualPrice: 13_000, actualDate: '2026-10-11', umk: 2_327_813, umkYear: 2026 })
    expect(regions.find((region) => region.code === '3322')).toMatchObject({ id: 'semarang', kind: 'Kabupaten', name: 'Semarang' })
    expect(regions.find((region) => region.code === '3374')).toMatchObject({ id: 'semarang-kota', kind: 'Kota', name: 'Semarang' })
    expect(regions.find((region) => region.code === '3308')?.id).toBe('magelang')
    expect(regions.find((region) => region.code === '3371')?.id).toBe('magelang-kota')
    expect(regions.find((region) => region.code === '3326')?.id).toBe('pekalongan')
    expect(regions.find((region) => region.code === '3375')?.id).toBe('pekalongan-kota')
    expect(regions.find((region) => region.code === '3328')?.id).toBe('tegal')
    expect(regions.find((region) => region.code === '3376')?.id).toBe('tegal-kota')
  })

  it('menghubungkan prediksi dengan kode BPS dan mempertahankan nilai kosong', () => {
    const wonogiri = toPredictionView(regions.find((region) => region.code === '3312')!)
    const banjarnegara = toPredictionView(regions.find((region) => region.code === '3304')!)
    expect(wonogiri.prediction).toBeTypeOf('number')
    expect(wonogiri.nominalChange).toBe(wonogiri.prediction! - wonogiri.latestActual!)
    expect(banjarnegara.prediction).toBeNull()
    expect(banjarnegara.nominalChange).toBeNull()
  })
})
describe('kesesuaian dengan Bab III dan Bab IV skripsi', () => {
  it('memakai empat periode HET pada Tabel 3.1', () => {
    expect(['2021-01-03', '2023-03-30', '2023-03-31', '2024-06-04', '2024-06-05', '2025-08-21', '2025-08-22', '2026-10-12'].map(getHetForDate)).toEqual([9_450, 9_450, 10_900, 10_900, 12_500, 12_500, 13_500, 13_500])
    expect(getHetForDate(null)).toBeNull()
  })

  it('menghitung status setiap periode dari HET yang berlaku saat itu', () => {
    const counts = (period: string) => { const result = getStatusCounts(regions.map((region) => toRegionView(region, period))); return [result['Di atas HET'], result['Sesuai HET'], result['Di bawah HET']] }
    expect(['2021', '2022', '2023', '2024', '2025', '2026'].map(counts)).toEqual([[31, 0, 4], [35, 0, 0], [35, 0, 0], [27, 5, 3], [0, 2, 33], [6, 6, 23]])
  })

  it('menampilkan kelengkapan dan statistik pada Tabel 4.1 dan 4.3', () => {
    expect(datasetStatistics).toMatchObject({ validObservationCount: 66_461, calendarDateCount: 2_108, possibleRegionDateCount: 73_780, missingRegionDateCount: 7_319, min: 8_300, q1: 10_500, median: 12_500, q3: 13_075, max: 25_000 })
    expect(datasetStatistics.completenessPercent).toBeCloseTo(90.08, 2)
    expect(datasetStatistics.mean).toBeCloseTo(11_935.88, 2)
    expect(datasetStatistics.standardDeviation).toBeCloseTo(1_588.46, 2)
    const completeness = (code: string) => datasetStatistics.regionDistributions.find((item) => item.code === code)!.completenessPercent
    expect(completeness('3371')).toBeCloseTo(65.84, 2)
    expect(completeness('3322')).toBeCloseTo(96.77, 2)
  })
})

describe('status, rumus, median, filter, dan sort', () => {
  it('menguji batas status termasuk equality, missing, dan HET nol', () => {
    expect(getStatus(13_501, 13_500)).toBe('Di atas HET')
    expect(getStatus(13_500, 13_500)).toBe('Sesuai HET')
    expect(getStatus(13_499, 13_500)).toBe('Di bawah HET')
    expect(getStatus(null, 13_500)).toBe('Data tidak tersedia')
    expect(getStatus(13_500, null)).toBe('Data tidak tersedia')
    expect(getStatus(13_500, 0)).toBe('Data tidak tersedia')
  })

  it('menghitung selisih nominal dan persen dengan formula tepat', () => {
    expect(getHetDifference(14_208.75, 13_500)).toEqual({ nominal: 708.75, percent: 5.25 })
    expect(getHetDifference(13_081.5, 13_500)).toEqual({ nominal: -418.5, percent: -3.1 })
    expect(getHetDifference(13_500, 13_500)).toEqual({ nominal: 0, percent: 0 })
    expect(getHetDifference(13_500, 0)).toEqual({ nominal: null, percent: null })
  })

  it('menghitung median ganjil/genap dan mengabaikan missing', () => {
    expect(median([1, 3, 2])).toBe(2)
    expect(median([1, 4, 2, 3])).toBe(2.5)
    expect(median([null, 2, undefined, 4])).toBe(3)
    expect(median([null, undefined])).toBeNull()
  })

  it('menangani nilai seri pada peringkat dan wilayah tertinggi', () => {
    expect([14_500, 14_500, 13_000].map((value, _, list) => getRank(value, list))).toEqual([1, 1, 3])
    expect(getLeaders(regions, (region) => region.actualPrice).map((region) => region.name).sort()).toEqual(['Pekalongan', 'Wonogiri'])
    expect(joinNames(['A', 'B'])).toBe('A dan B')
    expect(joinNames(['A', 'B', 'C'])).toBe('A, B, dan C')
  })

  it('memfilter case-insensitive dan meletakkan missing di bawah secara deterministik', () => {
    const views = regions.map((region) => toRegionView(region, '2026'))
    const semarang = filterAndSortRegions(views, { search: 'seMArang', status: 'Semua', jenis: 'Semua', sort: 'nama-az' })
    expect(semarang.map((region) => region.code)).toEqual(['3322', '3374'])
    const missing = { ...views[0]!, id: 'missing', code: '9999', selectedUmk: null }
    const sorted = filterAndSortRegions([...views.slice(0, 2), missing], { search: '', status: 'Semua', jenis: 'Semua', sort: 'umk-tertinggi' })
    expect(sorted.at(-1)?.id).toBe('missing')
  })
})
