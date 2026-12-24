import { CircleHelp } from 'lucide-react'

const terms = {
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

export type Term = keyof typeof terms

export function TermHelp({ items }: { items: readonly Term[] }) {
  return <details className="term-help">
    <summary><CircleHelp size={18} aria-hidden="true" />Arti istilah di halaman ini</summary>
    <dl>{items.map((item) => <div key={item}><dt>{item}</dt><dd>{terms[item]}</dd></div>)}</dl>
  </details>
}
