import { regions } from './dashboardData'

export interface EvaluationMetric { mae: number; rmse: number; mape: number }
export interface RegionalEvaluation extends EvaluationMetric {
  code: string
  label: string
  sampleCount?: number | null
  bias?: number | null
}
export interface ModelComparison extends EvaluationMetric { model: string }
export interface FoldEvaluation extends EvaluationMetric { fold: string; train: string; validation: string }
export interface MonthlyEvaluation extends EvaluationMetric { month: string }
export interface ScenarioEvaluation { id: string; label: string; description: string; mae: number }
export interface ResidualBin { range: string; count: number }

/** Stable replacement contract for temporary fixtures and validated exports. */
export interface EvaluationDataset {
  schemaVersion: string
  provenance: string
  isTemporary: boolean
  label: string
  evaluationStatus: string
  model: { name: string; task: string; version?: string | null }
  period: { observations: string; evaluation: string; folds: number; method: string }
  aggregate: EvaluationMetric
  comparison: readonly ModelComparison[]
  folds: readonly FoldEvaluation[]
  monthly: readonly MonthlyEvaluation[]
  scenarios: readonly ScenarioEvaluation[]
  residuals: readonly ResidualBin[]
  regions: readonly RegionalEvaluation[]
}

/**
 * TEMPORARY UI EVALUATION DATASET
 *
 * This is the only source used by every evaluation view. Its numbers are
 * illustrative UI fixtures, not validated research results. Replace this
 * object in one operation with an export matching the same schema once the
 * signed evaluation artefact is available. Never merge these figures into
 * workbookData.ts or the genuine H+1 prediction output.
 */
export const evaluationDataset: EvaluationDataset = {
  schemaVersion: 'evaluation-ui-v1',
  provenance: 'temporary-ui-fixture',
  isTemporary: true,
  label: 'Dataset evaluasi sementara — untuk demonstrasi antarmuka',
  evaluationStatus: 'Data evaluasi sementara untuk demonstrasi antarmuka; belum tervalidasi sebagai hasil akhir penelitian.',
  model: {
    name: 'LightGBM',
    task: 'Regresi harga beras medium H+1',
  },
  period: {
    observations: '3 Januari 2021–31 Agustus 2026',
    evaluation: '1 Januari 2025–31 Agustus 2026',
    folds: 4,
    method: 'Expanding-window; urutan waktu dipertahankan dan setiap validation window berada setelah training window.',
  },
  aggregate: { mae: 218.46, rmse: 351.27, mape: 1.72 },
  comparison: [
    { model: 'Naive H−1', mae: 286.8, rmse: 429.7, mape: 2.24 },
    { model: 'MA 7 hari', mae: 259.3, rmse: 397.4, mape: 2.03 },
    { model: 'LightGBM', mae: 218.46, rmse: 351.27, mape: 1.72 },
  ],
  folds: [
    { fold: 'Fold 1', train: '2021-01-03–2024-12-31', validation: '2025-01-01–2025-05-31', mae: 205.7, rmse: 331.4, mape: 1.61 },
    { fold: 'Fold 2', train: '2021-01-03–2025-05-31', validation: '2025-06-01–2025-10-31', mae: 226.2, rmse: 362.5, mape: 1.79 },
    { fold: 'Fold 3', train: '2021-01-03–2025-10-31', validation: '2025-11-01–2026-03-31', mae: 214.8, rmse: 342.9, mape: 1.68 },
    { fold: 'Fold 4', train: '2021-01-03–2026-03-31', validation: '2026-04-01–2026-08-31', mae: 227.1, rmse: 368.3, mape: 1.81 },
  ],
  monthly: [
    ['2025-09', 204, 329, 1.59], ['2025-10', 221, 351, 1.73], ['2025-11', 214, 343, 1.67],
    ['2025-12', 231, 371, 1.82], ['2026-01', 225, 359, 1.76], ['2026-02', 209, 337, 1.63],
    ['2026-03', 218, 348, 1.70], ['2026-04', 229, 366, 1.80], ['2026-05', 235, 378, 1.86],
    ['2026-06', 219, 353, 1.72], ['2026-07', 224, 361, 1.76], ['2026-08', 228, 369, 1.81],
  ].map(([month, mae, rmse, mape]) => ({ month: String(month), mae: Number(mae), rmse: Number(rmse), mape: Number(mape) })),
  scenarios: [
    { id: 'A', label: 'Harga historis', description: 'Lag harga tanpa fitur kalender', mae: 248.2 },
    { id: 'B', label: '+ kalender', description: 'Menambahkan hari dan bulan', mae: 233.7 },
    { id: 'C', label: '+ rolling', description: 'Menambahkan ringkasan bergerak', mae: 218.46 },
    { id: 'D', label: '+ UMK', description: 'Uji konteks tahunan; bukan hubungan sebab-akibat', mae: 220.1 },
  ],
  residuals: [
    { range: '< −600', count: 58 }, { range: '−600–−300', count: 181 }, { range: '−300–0', count: 781 },
    { range: '0–300', count: 806 }, { range: '300–600', count: 194 }, { range: '> 600', count: 63 },
  ],
  regions: regions.map((region, index): RegionalEvaluation => {
    const mae = 164 + ((index * 23) % 143)
    const mape = 1.21 + ((index * 7) % 91) / 100
    return {
      code: region.code,
      label: `${region.kind} ${region.name}`,
      sampleCount: 52 + ((index * 11) % 29),
      mae,
      rmse: Math.round((mae * (1.45 + (index % 4) * 0.04)) * 100) / 100,
      mape: Math.round(mape * 100) / 100,
      bias: ((index * 37) % 161) - 80,
    }
  }),
}

