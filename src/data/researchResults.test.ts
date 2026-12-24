import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { datasetStatistics, regions } from './dashboardData'
import { regionMonthly } from './generated/regionMonthly'
import { finalTest, folds, monthlyEvaluations, regionEvaluations, regionExtremes, scenarios, targetDateMetrics, targetDateResults, tuning } from './researchResults'

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
const codes = regions.map((region) => region.code).sort()

describe('hasil penelitian pada BAB IV', () => {
  it('evaluasi per wilayah pada Tabel 4.10 konsisten dengan agregat Tabel 4.9', () => {
    expect(regionEvaluations.map((item) => item.code).sort()).toEqual(codes)
    const total = sum(regionEvaluations.map((item) => item.observations))
    expect(total).toBe(finalTest.observations)
    for (const method of ['lightgbm', 'naive'] as const) {
      expect(Math.sqrt(sum(regionEvaluations.map((item) => item.observations * item[method].rmse ** 2)) / total)).toBeCloseTo(finalTest[method].rmse, 3)
      expect(sum(regionEvaluations.map((item) => item.observations * item[method].mae)) / total).toBeCloseTo(finalTest[method].mae, 3)
      expect(sum(regionEvaluations.map((item) => item.observations * item[method].mape)) / total).toBeCloseTo(finalTest[method].mape, 3)
    }
    const wins = (metric: 'rmse' | 'mae' | 'mape') => regionEvaluations.filter((item) => item.lightgbm[metric] < item.naive[metric]).length
    expect([wins('rmse'), wins('mae'), wins('mape')]).toEqual([21, 3, 3])
  })

  it('kinerja per bulan pada notebook 11.4.1 konsisten dengan agregat Tabel 4.9', () => {
    const total = sum(monthlyEvaluations.map((item) => item.observations))
    expect(total).toBe(finalTest.observations)
    expect(sum(monthlyEvaluations.map((item) => item.days))).toBe(473)
    for (const method of ['lightgbm', 'naive'] as const) {
      expect(Math.sqrt(sum(monthlyEvaluations.map((item) => item.observations * item[method].rmse ** 2)) / total)).toBeCloseTo(finalTest[method].rmse, 3)
      expect(sum(monthlyEvaluations.map((item) => item.observations * item[method].mae)) / total).toBeCloseTo(finalTest[method].mae, 3)
      expect(sum(monthlyEvaluations.map((item) => item.observations * item[method].mape)) / total).toBeCloseTo(finalTest[method].mape, 3)
    }
    const wins = (metric: 'rmse' | 'mae' | 'mape') => monthlyEvaluations.filter((item) => item.lightgbm[metric] < item.naive[metric]).length
    expect([wins('rmse'), wins('mae'), wins('mape')]).toEqual([15, 0, 0])
  })

  it('nilai ekstrem pada notebook 5.6 sama dengan harga terendah dan tertinggi di data', () => {
    const expected = datasetStatistics.regionDistributions.map(({ code, min, max }) => ({ code, min, max })).sort((a, b) => a.code.localeCompare(b.code))
    expect(regionExtremes.map(({ code, min, max }) => ({ code, min, max })).sort((a, b) => a.code.localeCompare(b.code))).toEqual(expected)
  })

  it('prediksi 12 Oktober 2026 pada Tabel 4.11 menghasilkan metrik Tabel 4.12', () => {
    expect(targetDateResults.map((item) => item.code).sort()).toEqual(codes)
    const pairs = targetDateResults.flatMap((item) => item.prediction !== null && item.actual !== null ? [{ error: item.actual - item.prediction, actual: item.actual }] : [])
    expect(pairs).toHaveLength(25)
    expect(targetDateResults.filter((item) => item.actual !== null)).toHaveLength(34)
    expect(Math.sqrt(sum(pairs.map((item) => item.error ** 2)) / 25)).toBeCloseTo(targetDateMetrics.rmse, 2)
    expect(sum(pairs.map((item) => Math.abs(item.error))) / 25).toBeCloseTo(targetDateMetrics.mae, 2)
    expect(sum(pairs.map((item) => Math.abs(item.error) / item.actual * 100)) / 25).toBeCloseTo(targetDateMetrics.mape, 2)
  })

  it('skenario, fold, dan tuning konsisten satu sama lain', () => {
    const base = scenarios[0]!
    for (const item of scenarios.slice(1)) {
      expect(base.rmse - item.rmse).toBeCloseTo(item.change!, 3)
      expect((base.rmse - item.rmse) / base.rmse * 100).toBeCloseTo(item.changePercent!, 3)
    }
    expect([...scenarios].sort((a, b) => a.rmse - b.rmse)[0]!.id).toBe('B')
    expect(sum(folds.map((item) => item.rmse)) / 4).toBeCloseTo(tuning.selected.rmse, 3)
  })
})

describe('harga harian tidak dipublikasikan', () => {
  it('hanya memuat ringkasan bulanan yang jumlah harinya cocok dengan data', () => {
    expect(existsSync(resolve(process.cwd(), 'public/data/prices'))).toBe(false)
    expect(readFileSync(resolve(process.cwd(), 'src/data/generated/regionMonthly.ts'), 'utf8')).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    for (const region of regions) expect(sum(regionMonthly[region.code]!.map(([, , days]) => days))).toBe(region.recordCount)
  })
})
