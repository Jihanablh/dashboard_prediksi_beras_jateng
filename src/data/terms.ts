/** Penjelasan singkat istilah yang dipakai di seluruh halaman. */
export const terms = {
  HET: 'Harga Eceran Tertinggi, yaitu batas harga jual eceran yang ditetapkan pemerintah.',
  UMK: 'Upah Minimum Kabupaten/Kota per bulan, bersumber dari BPS.',
  'H+1': 'Satu hari setelah data harga terakhir yang dipakai model.',
  RMSE: 'Rata-rata kesalahan prediksi dalam Rp/kg yang memberi bobot lebih besar pada kesalahan besar. Makin kecil makin baik.',
  MAE: 'Rata-rata selisih antara prediksi dan harga aktual dalam Rp/kg. Makin kecil makin baik.',
  MAPE: 'Rata-rata kesalahan prediksi dalam persen dari harga aktual. Makin kecil makin baik.',
  LightGBM: 'Algoritma pembelajaran mesin berbasis pohon keputusan yang dipakai sebagai model penelitian.',
  'Naive persistence': 'Pembanding sederhana yang menganggap harga besok sama dengan harga hari ini.',
  Lag: 'Harga pada beberapa hari sebelumnya, misalnya lag 1 adalah harga kemarin.',
  'Rolling mean': 'Rata-rata harga selama beberapa hari sebelumnya.',
  Fold: 'Satu putaran latih dan uji pada potongan waktu yang berbeda.',
} as const

export type TermName = keyof typeof terms

/** Urutan daftar istilah lengkap di halaman Tentang. */
export const termGroups: readonly { title: string; items: readonly TermName[] }[] = [
  { title: 'Harga dan upah', items: ['HET', 'UMK', 'H+1'] },
  { title: 'Cara memprediksi', items: ['LightGBM', 'Naive persistence', 'Lag', 'Rolling mean', 'Fold'] },
  { title: 'Ukuran kesalahan', items: ['RMSE', 'MAE', 'MAPE'] },
]
