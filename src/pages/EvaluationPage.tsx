import { BarChart3, CircleHelp, FileWarning, Gauge, History, Layers3 } from 'lucide-react'
import { useEffect } from 'react'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, workbookAudit } from '../data/dashboardData'

export function EvaluationPage() {
  useEffect(() => { document.title = `Evaluasi Model | ${dashboardMeta.title}` }, [])
  return <div className="container page-stack evaluation-page">
    <PageIntro eyebrow="KINERJA MODEL" title="Evaluasi Model" description="Halaman ini khusus untuk kualitas model prediksi. Statistika karakteristik dataset tersedia pada halaman terpisah." />
    <section className="unavailable-hero"><FileWarning size={38} /><div><span className="eyebrow">HASIL EVALUASI BELUM TERSEDIA</span><h2>Folder project belum memuat keluaran evaluasi model</h2><p>{workbookAudit.modelEvaluation.reason} Karena itu, website tidak mengarang nilai MAE, RMSE, MAPE, skenario, fold, parameter, atau nama model.</p></div></section>
    <section className="metric-grid three evaluation-metrics"><article className="metric-card unavailable"><Gauge /><div><span>MAE</span><strong>Belum tersedia</strong><small>Rata-rata selisih absolut prediksi.</small></div></article><article className="metric-card unavailable"><BarChart3 /><div><span>RMSE</span><strong>Belum tersedia</strong><small>Lebih sensitif terhadap kesalahan besar.</small></div></article><article className="metric-card unavailable"><CircleHelp /><div><span>MAPE</span><strong>Belum tersedia</strong><small>Kesalahan dalam bentuk persentase.</small></div></article></section>
    <section className="content-grid three"><article className="panel info-card"><Layers3 /><h2>Model dan fitur</h2><p>Nama model, delapan fitur historis, konfigurasi LightGBM, dan hyperparameter belum tersedia sebagai artefak yang dapat diverifikasi.</p></article><article className="panel info-card"><History /><h2>Validasi waktu</h2><p>Fold expanding-window, periode training, validation, testing, serta ketentuan retraining belum ditemukan pada folder project.</p></article><article className="panel info-card"><BarChart3 /><h2>Evaluasi per wilayah</h2><p>Pasangan prediksi–aktual historis dan error per bulan/wilayah belum tersedia, sehingga analisis perubahan performa tidak ditampilkan.</p></article></section>
    <section className="panel requirements-panel"><h2>Data yang diperlukan agar halaman dapat diaktifkan</h2><ul><li>Nama dan versi model beserta konfigurasi yang digunakan.</li><li>MAE, RMSE, dan MAPE agregat serta per wilayah.</li><li>Definisi dan hasil skenario A, B, C, dan D.</li><li>Batas waktu empat fold expanding-window.</li><li>Pasangan tanggal–kode BPS antara prediksi dan aktual.</li></ul><p>Concept drift tidak dinyatakan terbukti tanpa pengujian khusus.</p></section>
  </div>
}
