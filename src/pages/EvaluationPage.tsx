import { ArrowDownCircle, BrainCircuit } from 'lucide-react'
import { InfoTip } from '../components/InfoTip'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, modelMetrics } from '../data/dashboardData'
import { formatMetric } from '../utils/format'

export function EvaluationPage() {
  return (
    <div className="container page-stack">
      <PageIntro eyebrow="Kinerja prediksi" title="Evaluasi Model" description="Tiga metrik ringkas untuk memahami besar error prediksi pada konfigurasi evaluasi terbaik." />
      <div className="metric-grid">
        {modelMetrics.map((metric) => <article className="metric-card" key={metric.key}><header><span>{metric.key}</span><InfoTip label={`Definisi ${metric.key}`} text={metric.definisi} /></header><strong className="numeric">{formatMetric(metric.nilai, metric.satuan)}</strong><h2>{metric.nama}</h2><p>{metric.definisi}</p></article>)}
      </div>
      <section className="model-note panel">
        <div className="model-icon"><BrainCircuit size={28} /></div>
        <div><span className="eyebrow">Model terpilih</span><h2>{dashboardMeta.model}</h2><p>{dashboardMeta.modelNote}</p></div>
        <div className="lower-note"><ArrowDownCircle size={19} /><span>Semakin rendah nilai MAE, RMSE, dan MAPE, semakin kecil error prediksi.</span></div>
      </section>
    </div>
  )
}
