import { ArrowRight, BarChart3, CalendarCheck, Check, Database, EyeOff, GitMerge, History, Layers3, Lock, MailOpen, SlidersHorizontal, X } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { HetTimeline } from '../components/HetTimeline'
import { NoteGrid } from '../components/NoteGrid'
import { PageIntro } from '../components/PageIntro'
import { TermHelp } from '../components/TermHelp'
import { dashboardMeta, datasetStatistics, workbookAudit } from '../data/dashboardData'
import { featureCombinations, finalTest, modelInfo, modelingStages, tuning } from '../data/researchResults'
import { formatDate, formatDecimal, formatNumber, formatPercent } from '../utils/format'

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
    <ol className="method-flow" aria-label="Langkah penelitian">{steps.map(({ icon: Icon, title, text }, index) => <li key={title}><div><Icon size={21} aria-hidden="true" /><span>Langkah {index + 1}</span></div><h2>{title}</h2><p>{text}</p></li>)}</ol>
    <TermHelp items={['HET', 'UMK', 'LightGBM', 'Lag', 'Rolling mean', 'RMSE', 'Fold']} />

    <section className="panel data-section"><header className="panel-header"><div><h2>HET beras medium {dashboardMeta.hetZone}</h2><p>Status harga di website memakai HET yang berlaku pada tanggal harga dicatat. Sebagai fitur model, setiap nilai baru dipakai sehari setelah mulai berlaku.</p></div></header><HetTimeline /></section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Fitur dan pembanding</h2><p>Yang dilihat setiap cara untuk memprediksi harga pada hari target.</p></div><Link className="text-link" to="/evaluasi-model">Lihat hasil evaluasi<ArrowRight size={17} aria-hidden="true" /></Link></header>
      <div className="feature-compare">
        <DayStrip title={modelInfo.name} days={[1, 2, 3, 5, 7]} mean note="Memakai harga 1, 2, 3, 5, dan 7 hari sebelumnya (lag), rata-rata tujuh hari terakhir (rolling mean), HET yang berlaku pada hari sebelumnya, dan identitas kabupaten/kota." />
        <DayStrip title={modelInfo.baseline} days={[1]} note="Menganggap harga pada hari target sama dengan harga sehari sebelumnya. Dipakai sebagai pembanding sederhana." />
      </div>
      <div className="combo-list"><h3>Tiga kombinasi teratas hampir setara</h3><ol>{featureCombinations.top.map((item, index) => <li key={item.code}><b>{index + 1}</b><span>{item.features}</span><strong>{formatDecimal(item.rmse, 4)}<small> Rp/kg</small></strong></li>)}</ol><p className="chart-summary">Angka di kanan adalah RMSE validasi. Seluruhnya ada {featureCombinations.evaluated} kombinasi yang dibandingkan.</p></div>
    </section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Menjaga urutan waktu</h2><p>Model hanya belajar dari masa lalu, lalu diuji pada masa yang belum pernah dilihatnya.</p></div></header>
      <ol className="time-split">
        <li style={{ flexGrow: 1610 }} className="is-train"><strong>Latih dan validasi</strong><span>3 Januari 2021–31 Mei 2025</span></li>
        <li style={{ flexGrow: 498 }} className="is-test"><strong>Uji akhir</strong><span>{formatDate(finalTest.start)}–{formatDate(finalTest.end)}</span></li>
        <li className="is-target"><strong>Prediksi</strong><span>{formatDate(modelInfo.targetDate)}</span></li>
      </ol>
      <NoteGrid items={[
        { icon: History, title: 'Latih lebih dulu', text: 'Data latih selalu lebih awal daripada data validasi dan pengujian.' },
        { icon: EyeOff, title: 'Tidak melihat masa depan', text: 'Prediksi hanya memakai informasi sampai sehari sebelum tanggal target.' },
        { icon: Lock, title: 'Data uji disimpan', text: 'Data uji tidak dipakai untuk memilih fitur atau pengaturan model.' },
        { icon: MailOpen, title: 'Harga aktual dibuka terakhir', text: `Harga aktual ${formatDate(modelInfo.targetDate)} dibuka setelah prediksi dicatat.` },
      ]} />
    </section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Jumlah data di setiap tahap</h2><p>Kelengkapan data {formatPercent(datasetStatistics.completenessPercent)}. Observasi hanya dipakai jika harga tujuh hari sebelumnya lengkap, sehingga jumlahnya berkurang.</p></div></header>
      <ul className="stage-list">{modelingStages.map((item) => <li key={item.stage}><div><strong>{item.stage}</strong><span>{item.period}</span></div><div><p><strong>{formatNumber(item.used)}</strong> dipakai dari {formatNumber(item.available)} harga</p><b aria-hidden="true"><i className="actual" style={{ width: `${item.used / item.available * 100}%` }} /></b></div></li>)}</ul>
    </section>

    <section className="notes-section" aria-labelledby="scope-title"><header><h2 id="scope-title">Batas penelitian dan website</h2><p>Apa yang tersedia di sini, dan apa yang berada di luar cakupannya.</p></header>
      <div className="scope-columns">
        <article className="is-in"><h3>Yang tersedia</h3><ul>{['Prediksi satu hari ke depan dengan satu algoritma', 'Satu pembanding sederhana untuk menilai hasilnya', 'Ringkasan harga, HET, dan UMK di 35 kabupaten/kota'].map((item) => <li key={item}><Check size={18} aria-hidden="true" />{item}</li>)}</ul></article>
        <article className="is-out"><h3>Yang tidak tersedia</h3><ul>{['Prediksi baru atau harga yang diperbarui otomatis', 'Sistem prediksi operasional', 'Harga harian per wilayah, hanya ringkasannya'].map((item) => <li key={item}><X size={18} aria-hidden="true" />{item}</li>)}</ul></article>
      </div>
    </section>
  </div>
}

/** Tujuh hari sebelum target. Hari yang nilainya dipakai langsung diberi warna. */
function DayStrip({ title, days, mean = false, note }: { title: string; days: readonly number[]; mean?: boolean; note: string }) {
  return <article className="day-strip"><h3>{title}</h3>
    <div aria-hidden="true">{[7, 6, 5, 4, 3, 2, 1].map((day) => <span key={day} className={days.includes(day) ? 'is-used' : ''}>H−{day}</span>)}<span className="is-target">Target</span>{mean && <em>Rata-rata 7 hari</em>}</div>
    <p>{note}</p></article>
}
