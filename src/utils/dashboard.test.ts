import { describe, expect, it } from 'vitest'
import { dashboardMeta, regions, workbookAudit } from '../data/dashboardData'
import { canAddComparison, countAboveHet, filterRegions, getHetDifference, getStatus, getStatusCounts, rankByActual } from './dashboard'

describe('transformasi workbook', () => {
  it('mempertahankan struktur dan rentang sumber', () => {
    expect(workbookAudit.recordCount).toBe(66_461)
    expect(workbookAudit.regionCount).toBe(35)
    expect(workbookAudit.dateCount).toBe(2_083)
    expect(workbookAudit.periodStart).toBe('2021-01-03')
    expect(workbookAudit.periodEnd).toBe('2026-10-11')
    expect(workbookAudit.missingPriceCount).toBe(0)
    expect(workbookAudit.sheets.map((sheet) => sheet.name)).toEqual(['Rekap Harga', 'HET Beras', 'Metadata', 'Daftar Pasar Pantauan', 'Cek Kab-Kota'])
  })

  it('memiliki 29 kabupaten, 6 kota, dan nilai aktual yang tepat', () => {
    expect(regions.filter((region) => region.kind === 'Kabupaten')).toHaveLength(29)
    expect(regions.filter((region) => region.kind === 'Kota')).toHaveLength(6)
    expect(new Set(regions.map((region) => region.id)).size).toBe(35)
    const banjarnegara = regions.find((region) => region.id === 'banjarnegara')
    expect(banjarnegara).toMatchObject({ code: '33.04', actualDate: '2026-10-11', actualPrice: 13_000, recordCount: 1_780 })
    expect(banjarnegara?.markets).toContain('Pasar Kota Banjarnegara')
  })

  it('tidak mengarang field yang absen dari workbook', () => {
    for (const region of regions) {
      expect(region.prediction).toBeNull()
      expect(region.predictionDate).toBeNull()
      expect(region.umk).toBeNull()
      expect(region.het).toBe(dashboardMeta.het)
    }
  })
})

describe('perhitungan, filter, dan batas perbandingan', () => {
  it('menghitung selisih HET dan seluruh status termasuk fallback', () => {
    expect(getHetDifference(14_175, 13_500)).toEqual({ nominal: 675, percent: 5 })
    expect(getStatus(13_500, 13_500)).toBe('Di Bawah/Setara HET')
    expect(getStatus(13_501, 13_500)).toBe('Di Atas HET')
    expect(getStatus(null, 13_500)).toBe('Data Tidak Tersedia')
    const counts = getStatusCounts(regions)
    expect(countAboveHet(regions)).toBe(counts['Di Atas HET'])
    expect(counts['Di Bawah/Setara HET'] + counts['Di Atas HET']).toBe(35)
  })

  it('mengurutkan harga aktual dan menggabungkan pencarian/filter', () => {
    const ranked = rankByActual(regions)
    expect(ranked[0]?.actualPrice).toBeGreaterThanOrEqual(ranked[1]?.actualPrice ?? 0)
    const result = filterRegions(regions, { search: 'Semarang', jenis: 'Kota', status: 'Di Bawah/Setara HET', sort: 'nama-az' })
    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe('semarang-kota')
  })

  it('membatasi tepat lima perbandingan', () => {
    expect(canAddComparison(['a', 'b', 'c', 'd'], 'e')).toBe(true)
    expect(canAddComparison(['a', 'b', 'c', 'd', 'e'], 'f')).toBe(false)
    expect(canAddComparison(['a', 'b', 'c', 'd', 'e'], 'a')).toBe(true)
  })
})
