import { BarChart3, CalendarCheck, Database, GitMerge, Layers3, SlidersHorizontal } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'
import { ScrollTable } from '../components/ScrollTable'
import { TermHelp } from '../components/TermHelp'
import { dashboardMeta, datasetStatistics, workbookAudit } from '../data/dashboardData'
import { hetPeriods } from '../data/hetPeriods'
import { featureCombinations, finalTest, modelInfo, modelingStages, tuning } from '../data/researchResults'
import { formatDate, formatDecimal, formatNumber, formatPercent, formatRupiah } from '../utils/format'

export function MethodologyPage() {
  useEffect(() => { document.title = `Metodologi | ${dashboardMeta.title}` }, [])
  const steps = [
    { icon: Database, title: 'Kumpulkan data', text: `${formatNumber(workbookAudit.recordCount)} harga harian dari PPID Badan Pangan Nasional, HET dari empat aturan, dan UMK dari BPS.` },
    { icon: GitMerge, title: 'Satukan data', text: `Data disusun per wilayah dan tanggal. Harga yang tidak tercatat dibiarkan kosong, tidak diisi dengan perkiraan.` },
    { icon: Layers3, title: 'Pilih fitur', text: `${featureCombinations.evaluated} kombinasi harga masa lalu dibandingkan. Yang terpilih: lag 1, 2, 3, 5, 7 dan rolling mean 7 hari.` },
    { icon: BarChart3, title: 'Bandingkan skenario', text: 'Empat skenario menguji apakah HET dan UMK membantu prediksi. Skenario B, yaitu fitur harga ditambah HET, dipilih.' },
    { icon: SlidersHorizontal, title: 'Setel model', text: `${tuning.trials} percobaan Optuna mencari pengaturan LightGBM dengan RMSE rata-rata terendah.` },
    { icon: CalendarCheck, title: 'Uji dan prediksi', text: `Model diuji pada ${formatNumber(finalTest.observations)} observasi baru, lalu dilatih ulang untuk memprediksi ${formatDate(modelInfo.targetDate)}.` },
  ]
  return <div className="container page-stack methodology-page">
    <PageIntro eyebrow="Proses penelitian" title="Metodologi" description="Langkah penelitian dari pengumpulan data sampai prediksi harga satu hari ke depan." />
    <ol className="method-flow" aria-label="Langkah penelitian">{steps.map(({ icon: Icon, title, text }, index) => <li key={title}><span>Langkah {index + 1}</span><Icon aria-hidden="true" /><h2>{title}</h2><p>{text}</p></li>)}</ol>
    <TermHelp items={['HET', 'UMK', 'LightGBM', 'Lag', 'Rolling mean', 'RMSE', 'Fold']} />

    <section className="panel data-section"><header className="panel-header"><div><h2>HET beras medium {dashboardMeta.hetZone}</h2><p>Status harga di website memakai HET yang berlaku pada tanggal harga dicatat. Sebagai fitur model, setiap nilai baru dipakai sehari setelah mulai berlaku.</p></div></header><ScrollTable label="HET menurut periode"><table className="narrow"><thead><tr><th>Berlaku dalam penelitian</th><th className="numeric">HET (Rp/kg)</th><th>Dasar aturan</th></tr></thead><tbody>{hetPeriods.map((item) => <tr key={item.start}><th scope="row">{formatDate(item.start)}–{formatDate(item.end ?? workbookAudit.periodEnd)}</th><td className="numeric">{formatRupiah(item.value)}</td><td><a href={item.url} target="_blank" rel="noopener noreferrer">{item.basis}</a></td></tr>)}</tbody></table></ScrollTable></section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Jumlah data di setiap tahap</h2><p>Kelengkapan data {formatPercent(datasetStatistics.completenessPercent)}. Observasi hanya dipakai jika harga tujuh hari sebelumnya lengkap, sehingga jumlahnya berkurang.</p></div></header><ScrollTable label="Jumlah observasi pemodelan"><table className="narrow"><thead><tr><th>Tahap</th><th>Periode</th><th className="numeric">Harga tersedia</th><th className="numeric">Dipakai model</th></tr></thead><tbody>{modelingStages.map((item) => <tr key={item.stage}><th scope="row">{item.stage}</th><td>{item.period}</td><td className="numeric">{formatNumber(item.available)}</td><td className="numeric">{formatNumber(item.used)}</td></tr>)}</tbody></table></ScrollTable></section>

    <section className="content-grid two"><article className="panel prose-card"><h2>Fitur dan pembanding</h2><p>Model terakhir memakai:</p><ul>{modelInfo.features.map((item) => <li key={item}>{item}</li>)}</ul><p>Tiga kombinasi teratas hampir setara, dengan RMSE {featureCombinations.top.map((item) => formatDecimal(item.rmse, 4)).join(', ')} Rp/kg. Hasil model dibandingkan dengan naive persistence, yaitu anggapan bahwa harga besok sama dengan hari ini.</p><Link className="text-link" to="/evaluasi-model">Lihat hasil evaluasi</Link></article>
      <article className="panel prose-card"><h2>Menjaga urutan waktu</h2><ul><li>Data latih selalu lebih awal daripada data validasi dan pengujian.</li><li>Prediksi hanya memakai informasi sampai sehari sebelum tanggal target.</li><li>Data uji tidak dipakai untuk memilih fitur atau pengaturan model.</li><li>Harga aktual {formatDate(modelInfo.targetDate)} dibuka setelah prediksi dicatat.</li></ul></article></section>

    <section className="panel limitation-panel"><h2>Batas penelitian dan website</h2><p>Penelitian hanya memprediksi satu hari ke depan dengan satu algoritma dan satu pembanding sederhana. Website menyajikan hasil tersebut; website tidak membuat prediksi baru, tidak memperbarui harga otomatis, dan bukan sistem prediksi operasional. Harga harian per wilayah tidak ditampilkan, hanya ringkasannya.</p></section>
  </div>
}
