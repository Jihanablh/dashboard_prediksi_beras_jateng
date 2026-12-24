/*
 * Hasil penelitian yang dikutip dari BAB IV skripsi dan keluaran notebook pemodelan.
 * Angka di berkas ini tidak dihitung ulang oleh website. Jika BAB IV berubah, ubah juga berkas ini.
 */
import type { MetricSet, RegionEvaluation, TargetDateResult } from '../types/dashboard'

export const modelInfo = {
  name: 'LightGBM',
  baseline: 'Naive persistence',
  scenario: 'B',
  retrainObservations: 45_442,
  targetDate: '2026-10-12',
  windowStart: '2026-10-05',
  features: ['Lag 1, 2, 3, 5, dan 7 hari', 'Rolling mean 7 hari', 'HET yang berlaku pada hari sebelumnya', 'Identitas kabupaten/kota'],
} as const

/** Tabel 4.9 */
export const finalTest: { start: string; end: string; observations: number; lightgbm: MetricSet; naive: MetricSet } = {
  start: '2025-06-01', end: '2026-10-11', observations: 12_113,
  lightgbm: { rmse: 138.3189, mae: 75.0783, mape: 0.5675 },
  naive: { rmse: 145.7536, mae: 58.4431, mape: 0.4437 },
}

/** Tabel 4.10, diurutkan dari RMSE LightGBM terendah */
export const regionEvaluations: readonly RegionEvaluation[] = [
  { code: '3305', observations: 407, lightgbm: { rmse: 48.3973, mae: 29.6136, mape: 0.2321 }, naive: { rmse: 50.6152, mae: 16.898, mape: 0.1326 } },
  { code: '3308', observations: 432, lightgbm: { rmse: 56.929, mae: 31.3244, mape: 0.2349 }, naive: { rmse: 44.7903, mae: 10.8025, mape: 0.0814 } },
  { code: '3301', observations: 449, lightgbm: { rmse: 57.9431, mae: 30.3739, mape: 0.2339 }, naive: { rmse: 62.9718, mae: 25.4083, mape: 0.1959 } },
  { code: '3314', observations: 375, lightgbm: { rmse: 64.2015, mae: 27.5732, mape: 0.2154 }, naive: { rmse: 72.5718, mae: 11.8667, mape: 0.0924 } },
  { code: '3319', observations: 465, lightgbm: { rmse: 64.9148, mae: 42.5334, mape: 0.3176 }, naive: { rmse: 64.6477, mae: 30.3297, mape: 0.2273 } },
  { code: '3309', observations: 335, lightgbm: { rmse: 76.8551, mae: 26.9354, mape: 0.2 }, naive: { rmse: 63.5953, mae: 10.8955, mape: 0.0815 } },
  { code: '3311', observations: 295, lightgbm: { rmse: 79.8768, mae: 45.8693, mape: 0.3501 }, naive: { rmse: 63.2958, mae: 17.2599, mape: 0.1347 } },
  { code: '3318', observations: 433, lightgbm: { rmse: 81.6061, mae: 32.5077, mape: 0.2447 }, naive: { rmse: 70.9936, mae: 11.9707, mape: 0.0909 } },
  { code: '3322', observations: 472, lightgbm: { rmse: 87.0924, mae: 41.9284, mape: 0.312 }, naive: { rmse: 76.6992, mae: 26.6949, mape: 0.1998 } },
  { code: '3323', observations: 115, lightgbm: { rmse: 94.7056, mae: 34.3499, mape: 0.2581 }, naive: { rmse: 86.1659, mae: 18.3913, mape: 0.1394 } },
  { code: '3326', observations: 456, lightgbm: { rmse: 103.3178, mae: 50.4872, mape: 0.3741 }, naive: { rmse: 115.0729, mae: 30.1992, mape: 0.2236 } },
  { code: '3375', observations: 394, lightgbm: { rmse: 110.2914, mae: 74.6522, mape: 0.5367 }, naive: { rmse: 85.2376, mae: 25.5863, mape: 0.1864 } },
  { code: '3374', observations: 465, lightgbm: { rmse: 118.3673, mae: 72.8539, mape: 0.5579 }, naive: { rmse: 127.5677, mae: 65.8065, mape: 0.5048 } },
  { code: '3371', observations: 48, lightgbm: { rmse: 123.748, mae: 69.4108, mape: 0.5507 }, naive: { rmse: 135.6051, mae: 53.4028, mape: 0.4224 } },
  { code: '3307', observations: 366, lightgbm: { rmse: 123.7777, mae: 89.7048, mape: 0.6642 }, naive: { rmse: 113.682, mae: 44.1503, mape: 0.3264 } },
  { code: '3320', observations: 341, lightgbm: { rmse: 125.5992, mae: 73.6436, mape: 0.5665 }, naive: { rmse: 127.0635, mae: 51.2463, mape: 0.3937 } },
  { code: '3317', observations: 465, lightgbm: { rmse: 130.1502, mae: 89.2339, mape: 0.6817 }, naive: { rmse: 136.3833, mae: 85.2642, mape: 0.6552 } },
  { code: '3328', observations: 457, lightgbm: { rmse: 130.354, mae: 69.7682, mape: 0.5318 }, naive: { rmse: 128.0885, mae: 52.5164, mape: 0.4017 } },
  { code: '3376', observations: 473, lightgbm: { rmse: 130.5795, mae: 77.6931, mape: 0.5988 }, naive: { rmse: 146.062, mae: 72.9631, mape: 0.5608 } },
  { code: '3327', observations: 464, lightgbm: { rmse: 136.4407, mae: 81.3295, mape: 0.6195 }, naive: { rmse: 139.1774, mae: 56.3039, mape: 0.4277 } },
  { code: '3329', observations: 242, lightgbm: { rmse: 137.2166, mae: 94.5392, mape: 0.6976 }, naive: { rmse: 136.3636, mae: 63.3609, mape: 0.4719 } },
  { code: '3316', observations: 302, lightgbm: { rmse: 138.579, mae: 85.4123, mape: 0.6634 }, naive: { rmse: 158.8373, mae: 85.1104, mape: 0.6607 } },
  { code: '3303', observations: 421, lightgbm: { rmse: 143.955, mae: 58.6979, mape: 0.4603 }, naive: { rmse: 158.5239, mae: 42.2407, mape: 0.3307 } },
  { code: '3306', observations: 380, lightgbm: { rmse: 146.4761, mae: 84.6246, mape: 0.6415 }, naive: { rmse: 152.3398, mae: 64.4518, mape: 0.4899 } },
  { code: '3313', observations: 253, lightgbm: { rmse: 148.0672, mae: 76.9766, mape: 0.5687 }, naive: { rmse: 140.064, mae: 39.2622, mape: 0.2883 } },
  { code: '3321', observations: 448, lightgbm: { rmse: 153.8843, mae: 104.1316, mape: 0.7805 }, naive: { rmse: 168.9778, mae: 110.4825, mape: 0.8289 } },
  { code: '3310', observations: 115, lightgbm: { rmse: 165.2349, mae: 43.1987, mape: 0.3376 }, naive: { rmse: 168.1169, mae: 25.6522, mape: 0.2057 } },
  { code: '3372', observations: 449, lightgbm: { rmse: 166.4896, mae: 108.1942, mape: 0.8091 }, naive: { rmse: 174.0901, mae: 105.9035, mape: 0.7893 } },
  { code: '3304', observations: 163, lightgbm: { rmse: 191.1184, mae: 93.7823, mape: 0.7184 }, naive: { rmse: 183.7268, mae: 83.7935, mape: 0.6376 } },
  { code: '3312', observations: 424, lightgbm: { rmse: 193.4495, mae: 140.0354, mape: 1.0529 }, naive: { rmse: 207.8729, mae: 103.5377, mape: 0.7921 } },
  { code: '3302', observations: 273, lightgbm: { rmse: 196.0126, mae: 123.7028, mape: 0.96 }, naive: { rmse: 220.8238, mae: 124.9237, mape: 0.9703 } },
  { code: '3325', observations: 216, lightgbm: { rmse: 214.7344, mae: 110.4814, mape: 0.8439 }, naive: { rmse: 240.779, mae: 89.1204, mape: 0.6835 } },
  { code: '3324', observations: 271, lightgbm: { rmse: 216.5735, mae: 144.4587, mape: 1.0576 }, naive: { rmse: 231.5093, mae: 115.2694, mape: 0.8521 } },
  { code: '3315', observations: 89, lightgbm: { rmse: 226.1367, mae: 114.9008, mape: 0.8549 }, naive: { rmse: 224.1644, mae: 93.633, mape: 0.702 } },
  { code: '3373', observations: 360, lightgbm: { rmse: 308.5635, mae: 214.927, mape: 1.6203 }, naive: { rmse: 348.7012, mae: 219.7685, mape: 1.66 } },
]

/** Kinerja per bulan pada pengujian akhir, dari notebook bagian 11.4.1. Oktober 2026 hanya memuat tanggal 1–11. */
export const monthlyEvaluations: readonly ({ month: string; days: number; regions: number; observations: number; lightgbm: MetricSet; naive: MetricSet })[] = [
  { month: '2025-06', days: 30, regions: 34, observations: 822, lightgbm: { rmse: 179.6192, mae: 98.2845, mape: 0.7352 }, naive: { rmse: 203.676, mae: 89.8566, mape: 0.6756 } },
  { month: '2025-07', days: 31, regions: 34, observations: 932, lightgbm: { rmse: 146.0118, mae: 79.7685, mape: 0.5828 }, naive: { rmse: 147.5626, mae: 54.7716, mape: 0.4016 } },
  { month: '2025-08', days: 31, regions: 35, observations: 891, lightgbm: { rmse: 164.7509, mae: 95.3262, mape: 0.7088 }, naive: { rmse: 155.5927, mae: 64.7362, mape: 0.4835 } },
  { month: '2025-09', days: 30, regions: 35, observations: 838, lightgbm: { rmse: 134.6549, mae: 70.0136, mape: 0.5328 }, naive: { rmse: 144.9807, mae: 58.6086, mape: 0.4472 } },
  { month: '2025-10', days: 31, regions: 34, observations: 797, lightgbm: { rmse: 118.5682, mae: 69.5644, mape: 0.5275 }, naive: { rmse: 125.6666, mae: 56.3821, mape: 0.4288 } },
  { month: '2025-11', days: 30, regions: 35, observations: 825, lightgbm: { rmse: 101.9233, mae: 57.1796, mape: 0.4424 }, naive: { rmse: 106.8929, mae: 41.6263, mape: 0.3214 } },
  { month: '2025-12', days: 31, regions: 34, observations: 888, lightgbm: { rmse: 80.4094, mae: 46.7943, mape: 0.3618 }, naive: { rmse: 87.2731, mae: 36.0575, mape: 0.2787 } },
  { month: '2026-01', days: 23, regions: 33, observations: 599, lightgbm: { rmse: 205.1705, mae: 113.256, mape: 0.8698 }, naive: { rmse: 209.3921, mae: 92.1278, mape: 0.7087 } },
  { month: '2026-02', days: 28, regions: 34, observations: 766, lightgbm: { rmse: 113.0158, mae: 60.4499, mape: 0.4644 }, naive: { rmse: 121.4731, mae: 45.255, mape: 0.3474 } },
  { month: '2026-03', days: 22, regions: 30, observations: 472, lightgbm: { rmse: 118.1467, mae: 67.6534, mape: 0.5202 }, naive: { rmse: 126.3569, mae: 54.4822, mape: 0.4196 } },
  { month: '2026-04', days: 30, regions: 32, observations: 653, lightgbm: { rmse: 111.6349, mae: 64.7905, mape: 0.4985 }, naive: { rmse: 116.0306, mae: 54.0349, mape: 0.4176 } },
  { month: '2026-05', days: 26, regions: 31, observations: 660, lightgbm: { rmse: 117.8874, mae: 65.7887, mape: 0.5004 }, naive: { rmse: 116.2052, mae: 45.2421, mape: 0.3465 } },
  { month: '2026-06', days: 27, regions: 30, observations: 604, lightgbm: { rmse: 105.3091, mae: 65.4345, mape: 0.4955 }, naive: { rmse: 116.1653, mae: 53.5206, mape: 0.4081 } },
  { month: '2026-07', days: 31, regions: 30, observations: 695, lightgbm: { rmse: 117.3736, mae: 65.7285, mape: 0.4973 }, naive: { rmse: 118.9132, mae: 48.1103, mape: 0.3673 } },
  { month: '2026-08', days: 31, regions: 32, observations: 712, lightgbm: { rmse: 149.1049, mae: 80.9714, mape: 0.6103 }, naive: { rmse: 162.5049, mae: 62.2997, mape: 0.4745 } },
  { month: '2026-09', days: 30, regions: 32, observations: 709, lightgbm: { rmse: 169.3516, mae: 95.8365, mape: 0.7122 }, naive: { rmse: 179.7933, mae: 74.195, mape: 0.5551 } },
  { month: '2026-10', days: 11, regions: 31, observations: 250, lightgbm: { rmse: 191.082, mae: 95.6138, mape: 0.7159 }, naive: { rmse: 223.3378, mae: 85.9462, mape: 0.6483 } },
]

/** Tabel 4.11: prediksi 12 Oktober 2026 dan harga aktual yang baru dibuka setelah prediksi dicatat */
export const targetDateResults: readonly TargetDateResult[] = [
  { code: '3304', prediction: null, actual: 13000 },
  { code: '3302', prediction: null, actual: 13250 },
  { code: '3325', prediction: null, actual: 13500 },
  { code: '3316', prediction: null, actual: 13313 },
  { code: '3309', prediction: null, actual: 13250 },
  { code: '3329', prediction: 13247.6092, actual: 13250 },
  { code: '3301', prediction: 13246.7049, actual: 13250 },
  { code: '3321', prediction: 13564.4228, actual: 13650 },
  { code: '3315', prediction: null, actual: 13250 },
  { code: '3320', prediction: 13002.6446, actual: 13000 },
  { code: '3313', prediction: null, actual: null },
  { code: '3305', prediction: 13119.2143, actual: 13125 },
  { code: '3324', prediction: 13522.9973, actual: 13775 },
  { code: '3310', prediction: 13001.4804, actual: 13000 },
  { code: '3319', prediction: 13483.8691, actual: 13500 },
  { code: '3308', prediction: 13745.2652, actual: 13783 },
  { code: '3318', prediction: 13058.5973, actual: 13083 },
  { code: '3326', prediction: 13476.6787, actual: 13500 },
  { code: '3327', prediction: 13471.1658, actual: 13500 },
  { code: '3303', prediction: 12757.9924, actual: 12750 },
  { code: '3306', prediction: 13150.176, actual: 13500 },
  { code: '3317', prediction: 13181.3976, actual: 13125 },
  { code: '3322', prediction: 13734.6962, actual: 13783 },
  { code: '3314', prediction: 12756.8491, actual: 12750 },
  { code: '3311', prediction: 12899.0983, actual: 12917 },
  { code: '3328', prediction: 12556.3198, actual: 12567 },
  { code: '3323', prediction: null, actual: 13250 },
  { code: '3312', prediction: 14464.858, actual: 14500 },
  { code: '3307', prediction: 13257.8195, actual: 13250 },
  { code: '3371', prediction: null, actual: 13000 },
  { code: '3375', prediction: 14467.0355, actual: 14500 },
  { code: '3373', prediction: null, actual: 12500 },
  { code: '3374', prediction: 13243.5096, actual: 13250 },
  { code: '3372', prediction: 13457.2769, actual: 13471 },
  { code: '3376', prediction: 13440.6254, actual: 13400 },
]

/** Tabel 4.12 */
export const targetDateMetrics: MetricSet = { rmse: 91.05, mae: 44.73, mape: 0.33 }

/** Tabel 4.6 dan 4.7. Perubahan positif berarti RMSE turun dibanding Skenario A. */
export const scenarios: readonly ({ id: 'A' | 'B' | 'C' | 'D'; features: string; change: number | null; changePercent: number | null } & MetricSet)[] = [
  { id: 'A', features: 'Fitur historis terpilih dan identitas wilayah', rmse: 177.0662, mae: 84.4440, mape: 0.6430, change: null, changePercent: null },
  { id: 'B', features: 'Skenario A ditambah HET', rmse: 176.5953, mae: 86.1252, mape: 0.6558, change: 0.4709, changePercent: 0.2660 },
  { id: 'C', features: 'Skenario A ditambah UMK', rmse: 178.0049, mae: 84.9199, mape: 0.6471, change: -0.9387, changePercent: -0.5302 },
  { id: 'D', features: 'Skenario A ditambah HET dan UMK', rmse: 177.1158, mae: 86.1953, mape: 0.6563, change: -0.0496, changePercent: -0.0280 },
]

/** Tabel 3.4 dan 4.4, serta RMSE per fold konfigurasi terpilih pada Subbab 4.5 */
export const folds = [
  { id: 1, trainEnd: '2024-05-31', validation: 'Juni–Agustus 2024', trainRows: 24_966, validationRows: 2_093, rmse: 236.4255 },
  { id: 2, trainEnd: '2024-08-31', validation: 'September–November 2024', trainRows: 27_059, validationRows: 2_339, rmse: 184.1340 },
  { id: 3, trainEnd: '2024-11-30', validation: 'Desember 2024–Februari 2025', trainRows: 29_398, validationRows: 1_616, rmse: 155.1199 },
  { id: 4, trainEnd: '2025-02-28', validation: 'Maret–Mei 2025', trainRows: 31_014, validationRows: 2_315, rmse: 127.1579 },
] as const

/** Tabel 4.8 */
export const tuning = {
  trials: 100, bestTrial: 62, seed: 42,
  reference: { learningRate: 0.1, iterations: 100, leaves: 31, rmse: 176.5953, mae: 86.1252, mape: 0.6558 },
  selected: { learningRate: 0.0212, iterations: 250, leaves: 29, rmse: 175.7094, mae: 84.2968, mape: 0.6411 },
} as const

/** Tabel 4.5, tiga dari sepuluh kombinasi teratas */
export const featureCombinations = {
  evaluated: 255,
  top: [
    { code: 'kombinasi_221', features: 'Lag 1, 2, 3, 5, 7; rolling mean 7', rmse: 177.0662 },
    { code: 'kombinasi_178', features: 'Lag 1, 2, 5; rolling mean 5, 7', rmse: 177.1292 },
    { code: 'kombinasi_101', features: 'Lag 1, 2, 5; rolling mean 7', rmse: 177.2753 },
  ],
} as const

/** Tabel 4.2 */
export const modelingStages = [
  { stage: 'Pemilihan fitur, perbandingan skenario, tuning, dan pelatihan', period: '3 Januari 2021–31 Mei 2025', available: 50_457, used: 33_329 },
  { stage: 'Pengujian akhir', period: '1 Juni 2025–11 Oktober 2026', available: 16_004, used: 12_113 },
  { stage: 'Pelatihan ulang untuk prediksi 12 Oktober 2026', period: '3 Januari 2021–11 Oktober 2026', available: 66_461, used: 45_442 },
] as const

/** Notebook 5.6: harga terendah dan tertinggi setiap wilayah, beserta tanggal pertama kali tercatat */
export const regionExtremes: readonly { code: string; min: number; minDate: string; max: number; maxDate: string }[] = [
  { code: '3304', min: 8500, minDate: '2021-02-27', max: 16500, maxDate: '2024-02-23' },
  { code: '3302', min: 9000, minDate: '2021-04-16', max: 16000, maxDate: '2024-03-05' },
  { code: '3325', min: 9000, minDate: '2021-05-05', max: 15500, maxDate: '2024-02-16' },
  { code: '3316', min: 9000, minDate: '2021-07-19', max: 15500, maxDate: '2024-03-14' },
  { code: '3309', min: 9000, minDate: '2022-10-14', max: 16000, maxDate: '2024-02-16' },
  { code: '3329', min: 9000, minDate: '2021-01-03', max: 16500, maxDate: '2024-02-20' },
  { code: '3301', min: 9000, minDate: '2021-03-20', max: 14833.5, maxDate: '2024-02-25' },
  { code: '3321', min: 8500, minDate: '2021-03-04', max: 16000, maxDate: '2024-02-11' },
  { code: '3315', min: 8500, minDate: '2021-07-23', max: 15000, maxDate: '2024-02-12' },
  { code: '3320', min: 9500, minDate: '2021-07-12', max: 15000, maxDate: '2024-02-13' },
  { code: '3313', min: 9000, minDate: '2022-06-28', max: 25000, maxDate: '2024-03-05' },
  { code: '3305', min: 8500, minDate: '2021-07-29', max: 14000, maxDate: '2024-02-23' },
  { code: '3324', min: 9000, minDate: '2021-08-23', max: 15500, maxDate: '2024-02-06' },
  { code: '3310', min: 9000, minDate: '2022-06-26', max: 22500, maxDate: '2023-09-25' },
  { code: '3319', min: 9000, minDate: '2021-06-22', max: 23000, maxDate: '2023-10-21' },
  { code: '3308', min: 9500, minDate: '2022-04-13', max: 16000, maxDate: '2024-02-28' },
  { code: '3318', min: 8500, minDate: '2021-07-19', max: 15000, maxDate: '2024-02-12' },
  { code: '3326', min: 9200, minDate: '2021-04-02', max: 15000, maxDate: '2024-02-13' },
  { code: '3327', min: 9000, minDate: '2021-03-30', max: 16000, maxDate: '2024-02-18' },
  { code: '3303', min: 8500, minDate: '2021-07-08', max: 15800, maxDate: '2024-02-12' },
  { code: '3306', min: 8300, minDate: '2021-03-10', max: 16000, maxDate: '2024-02-19' },
  { code: '3317', min: 8500, minDate: '2021-04-13', max: 16500, maxDate: '2024-03-05' },
  { code: '3322', min: 10000, minDate: '2021-02-08', max: 15000, maxDate: '2024-02-17' },
  { code: '3314', min: 9500, minDate: '2022-07-05', max: 15000, maxDate: '2024-02-17' },
  { code: '3311', min: 9000, minDate: '2021-08-19', max: 14500, maxDate: '2024-02-12' },
  { code: '3328', min: 8800, minDate: '2021-10-07', max: 15000, maxDate: '2024-02-12' },
  { code: '3323', min: 9000, minDate: '2021-02-15', max: 17500, maxDate: '2024-03-04' },
  { code: '3312', min: 8500, minDate: '2022-06-29', max: 15500, maxDate: '2024-03-06' },
  { code: '3307', min: 9000, minDate: '2022-06-26', max: 16250, maxDate: '2024-03-11' },
  { code: '3371', min: 10000, minDate: '2021-07-13', max: 16000, maxDate: '2024-02-16' },
  { code: '3375', min: 9500, minDate: '2021-03-25', max: 16000, maxDate: '2024-02-10' },
  { code: '3373', min: 9000, minDate: '2021-01-21', max: 16000, maxDate: '2024-02-08' },
  { code: '3374', min: 10000, minDate: '2022-06-25', max: 15500, maxDate: '2024-02-09' },
  { code: '3372', min: 8500, minDate: '2022-06-26', max: 17000, maxDate: '2024-02-16' },
  { code: '3376', min: 8900, minDate: '2021-01-20', max: 15000, maxDate: '2024-02-19' },
]
