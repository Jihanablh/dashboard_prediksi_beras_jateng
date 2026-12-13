import { BarChart3, CircleHelp, FileWarning } from 'lucide-react'
import { PageIntro } from '../components/PageIntro'

export function EvaluationPage() {
  return <div className="container page-stack">
    <PageIntro eyebrow="Kinerja prediksi" title="Evaluasi Model" description="Metrik evaluasi hanya ditampilkan bila tersedia dari keluaran model yang dapat diverifikasi." />
    <section className="unavailable-panel panel"><FileWarning size={42} /><div><span className="eyebrow">Data tidak tersedia</span><h2>Sumber tidak memuat metrik evaluasi model</h2><p>File prediksi terpisah tidak menyediakan MAE, RMSE, MAPE, versi model, parameter, atau metode evaluasi. Dashboard harga aktual tidak menampilkan nilai contoh sebagai hasil evaluasi.</p></div></section>
    <div className="evaluation-guidance"><article className="panel"><BarChart3 size={24} /><h2>Data yang dibutuhkan</h2><p>Pasangan tanggal–wilayah antara prediksi dan aktual, periode evaluasi, metode pemisahan data, serta versi model.</p></article><article className="panel"><CircleHelp size={24} /><h2>Mengapa kosong?</h2><p>Empty state ini mencegah angka riset yang belum diverifikasi terlihat sebagai hasil resmi.</p></article></div>
  </div>
}
