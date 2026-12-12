import { describe, expect, it } from 'vitest'
import { dashboardMeta, regions } from '../data/dashboardData'
import { countAboveHet, filterRegions, getChange, getHetDifference, getStatus, getStatusCounts, rankByPrediction, rankByUmk } from './dashboard'

describe('data wilayah', () => {
  it('berisi tepat 35 wilayah: 29 kabupaten dan 6 kota', () => {
    expect(regions).toHaveLength(35)
    expect(regions.filter((region) => region.jenis === 'Kabupaten')).toHaveLength(29)
    expect(regions.filter((region) => region.jenis === 'Kota')).toHaveLength(6)
    expect(new Set(regions.map((region) => region.id)).size).toBe(35)
  })

  it('memiliki UMK lengkap 2021–2026 dan HET yang konsisten', () => {
    for (const region of regions) {
      expect(Object.keys(region.umk)).toEqual(['2021', '2022', '2023', '2024', '2025', '2026'])
      expect(region.het).toBe(dashboardMeta.het)
      expect(region.sumberHarga).toMatch(/^https:/)
      expect(region.sumberUmk).toMatch(/^https:/)
    }
  })
})

describe('perhitungan harga dan status', () => {
  it('menghitung perubahan nominal dan persentase', () => {
    expect(getChange(10_000, 10_500)).toEqual({ nominal: 500, percent: 5 })
    expect(getChange(null, 10_500)).toEqual({ nominal: null, percent: null })
  })

  it('menghitung selisih HET nominal dan persentase', () => {
    expect(getHetDifference(14_175, 13_500)).toEqual({ nominal: 675, percent: 5 })
  })

  it('menguji seluruh kategori status dan fallback', () => {
    expect(getStatus(13_500, 13_500)).toBe('Aman')
    expect(getStatus(13_501, 13_500)).toBe('Waspada')
    expect(getStatus(14_175, 13_500)).toBe('Waspada')
    expect(getStatus(14_176, 13_500)).toBe('Perlu Intervensi')
    expect(getStatus(null, 13_500)).toBe('Data Tidak Tersedia')
    const counts = getStatusCounts(regions)
    expect(counts.Aman).toBeGreaterThan(0)
    expect(counts.Waspada).toBeGreaterThan(0)
    expect(counts['Perlu Intervensi']).toBeGreaterThan(0)
    expect(countAboveHet(regions)).toBe(counts.Waspada + counts['Perlu Intervensi'])
  })
})

describe('ranking dan filter', () => {
  it('mengurutkan prediksi dan UMK secara menurun', () => {
    const predictions = rankByPrediction(regions)
    const wages = rankByUmk(regions)
    expect(predictions[0]?.prediksiH1).toBeGreaterThanOrEqual(predictions[1]?.prediksiH1 ?? 0)
    expect(wages[0]?.umk[2026]).toBeGreaterThanOrEqual(wages[1]?.umk[2026] ?? 0)
  })

  it('menggabungkan pencarian, jenis, status, dan urutan', () => {
    const result = filterRegions(regions, { search: 'Semarang', jenis: 'Kota', status: 'Perlu Intervensi', sort: 'nama-az' })
    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe('semarang-kota')
  })
})
