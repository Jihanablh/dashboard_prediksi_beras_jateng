import { ArrowRight, BarChart3, CalendarCheck, Check, Database, EyeOff, GitMerge, History, Layers3, Lock, MailOpen, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { HetTimeline } from '../components/HetTimeline'
import { NoteGrid } from '../components/NoteGrid'
import { PageIntro } from '../components/PageIntro'
import { ScrollTable } from '../components/ScrollTable'
import { Term } from '../components/Term'
import { dashboardMeta, datasetStatistics, workbookAudit } from '../data/dashboardData'
import { featureCombinations, finalTest, folds, modelInfo, modelingStages, scenarios, tuning } from '../data/researchResults'
import type { TermName } from '../data/terms'
import { formatDate, formatDecimal, formatNumber, formatPercent, formatSignedNumber } from '../utils/format'

const dayOf = (date: string) => Date.parse(`${date}T00:00:00Z`)
const validationEnd = dayOf('2025-05-31')
/** Letak tanggal dalam persen, dari awal data sampai akhir validasi. */
const share = (date: string) => (dayOf(date) - dayOf(workbookAudit.periodStart)) / (validationEnd - dayOf(workbookAudit.periodStart)) * 100
const foldEnds = folds.slice(1).map((item) => share(item.trainEnd))

export function MethodologyPage() {
  const { hash } = useLocation()
  useEffect(() => { if (hash) window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()) }, [hash])
  useEffect(() => { document.title = `Metodologi | ${dashboardMeta.title}` }, [])
  const steps = [
    { icon: Database, title: 'Kumpulkan data', target: 'data', text: `${formatNumber(workbookAudit.recordCount)} harga harian dari PPID Badan Pangan Nasional, HET dari empat aturan, dan UMK dari BPS.` },
    { icon: GitMerge, title: 'Satukan data', target: 'data', text: `Data disusun per wilayah dan tanggal. Harga yang tidak tercatat dibiarkan kosong, tidak diisi dengan perkiraan.` },
    { icon: Layers3, title: 'Pilih fitur', target: 'fitur', text: `${featureCombinations.evaluated} kombinasi harga masa lalu dibandingkan. Yang terpilih: lag 1, 2, 3, 5, 7 dan rolling mean 7 hari.` },
    { icon: BarChart3, title: 'Bandingkan skenario', target: 'skenario', text: 'Empat skenario menguji apakah HET dan UMK membantu prediksi. Skenario B, yaitu fitur harga ditambah HET, dipilih.' },
    { icon: SlidersHorizontal, title: 'Setel model', target: 'penyetelan', text: `${tuning.trials} percobaan Optuna mencari pengaturan LightGBM dengan RMSE rata-rata terendah.` },
    { icon: CalendarCheck, title: 'Uji dan prediksi', target: 'uji', text: `Model diuji pada ${formatNumber(finalTest.observations)} observasi baru, lalu dilatih ulang untuk memprediksi ${formatDate(modelInfo.targetDate)}.` },
  ]
  return <div className="container page-stack methodology-page">
    <PageIntro eyebrow="Proses penelitian" title="Metodologi" description="Langkah penelitian dari pengumpulan data sampai prediksi harga satu hari ke depan." />
    <ol className="method-flow" aria-label="Langkah penelitian">{steps.map(({ icon: Icon, title, target, text }, index) => <li key={title}><div><Icon size={21} aria-hidden="true" /><span>Langkah {index + 1}</span></div><h2>{title}</h2><p>{text}</p><Link className="text-link" to={`#${target}`} aria-label={`Lihat rincian ${title.toLowerCase()}`}>Lihat rincian<ArrowRight size={16} aria-hidden="true" /></Link></li>)}</ol>

    <section className="panel data-section" id="data"><header className="panel-header"><div><h2>Jumlah data di setiap tahap</h2><p>Kelengkapan data {formatPercent(datasetStatistics.completenessPercent)}. Observasi hanya dipakai jika harga tujuh hari sebelumnya lengkap, sehingga jumlahnya berkurang.</p></div></header>
      <ul className="stage-list">{modelingStages.map((item) => <li key={item.stage}><div><strong>{item.stage}</strong><span>{item.period}</span></div><div><p><strong>{formatNumber(item.used)}</strong> dipakai dari {formatNumber(item.available)} harga</p><b aria-hidden="true"><i className="actual" style={{ width: `${item.used / item.available * 100}%` }} /></b></div></li>)}</ul>
    </section>

    <section className="panel data-section"><header className="panel-header"><div><h2><Term name="HET" /> beras medium {dashboardMeta.hetZone}</h2><p>Status harga di website memakai HET yang berlaku pada tanggal harga dicatat. Sebagai fitur model, setiap nilai baru dipakai sehari setelah mulai berlaku.</p></div></header><HetTimeline /></section>

    <section className="panel data-section" id="fitur"><header className="panel-header"><div><h2>Fitur dan pembanding</h2><p>Yang dilihat setiap cara untuk memprediksi harga pada hari target.</p></div><Link className="text-link" to="/evaluasi-model">Lihat hasil evaluasi<ArrowRight size={17} aria-hidden="true" /></Link></header>
      <div className="feature-compare">
        <DayStrip title="LightGBM" days={[1, 2, 3, 5, 7]} mean note={<>Memakai harga 1, 2, 3, 5, dan 7 hari sebelumnya (<Term name="Lag">lag</Term>), rata-rata tujuh hari terakhir (<Term name="Rolling mean">rolling mean</Term>), HET yang berlaku pada hari sebelumnya, dan identitas kabupaten/kota.</>} />
        <DayStrip title="Naive persistence" days={[1]} note="Menganggap harga pada hari target sama dengan harga sehari sebelumnya. Dipakai sebagai pembanding sederhana." />
      </div>
      <details className="table-details combo-list"><summary>Lihat tiga kombinasi fitur teratas yang hampir setara</summary><ol>{featureCombinations.top.map((item, index) => <li key={item.code}><b>{index + 1}</b><span>{item.features}</span><strong>{formatDecimal(item.rmse, 4)}<small> Rp/kg</small></strong></li>)}</ol><p className="chart-summary">Angka di kanan adalah RMSE validasi. Seluruhnya ada {featureCombinations.evaluated} kombinasi yang dibandingkan.</p></details>
    </section>

    <section className="panel data-section" id="skenario"><header className="panel-header"><div><h2>Apakah HET dan <Term name="UMK" /> membantu prediksi?</h2><p>Empat susunan fitur dibandingkan pada data yang sama. Skenario {modelInfo.scenario} dipilih karena RMSE-nya terendah, tetapi selisihnya kurang dari 1% dan tidak diuji secara statistik.</p></div></header>
      <ScrollTable label="Perbandingan skenario fitur"><table className="narrow stack-table"><thead><tr><th>Skenario</th><th className="numeric"><Term name="RMSE" /> (Rp/kg)</th><th className="numeric"><Term name="MAE" /> (Rp/kg)</th><th className="numeric"><Term name="MAPE" /> (%)</th><th className="numeric">Penurunan RMSE dari A</th></tr></thead><tbody>{scenarios.map((item) => <tr key={item.id} className={item.id === modelInfo.scenario ? 'is-selected' : ''}><th scope="row">Skenario {item.id}{item.id === modelInfo.scenario && <span className="chosen">Dipilih</span>}<small>{item.features}</small></th><td className="numeric" data-label="RMSE (Rp/kg)">{formatDecimal(item.rmse, 4)}</td><td className="numeric" data-label="MAE (Rp/kg)">{formatDecimal(item.mae, 4)}</td><td className="numeric" data-label="MAPE (%)">{formatDecimal(item.mape, 4)}</td><td className="numeric" data-label="RMSE turun dari A">{item.change === null ? '–' : <>{formatSignedNumber(item.change, 4)}<small>{formatSignedNumber(item.changePercent!, 4)}%</small></>}</td></tr>)}</tbody></table></ScrollTable>
      <p className="chart-summary">Pada penurunan RMSE, nilai positif berarti RMSE turun, nilai negatif berarti RMSE naik.</p>
    </section>

    <section className="panel data-section" id="penyetelan"><header className="panel-header"><div><h2>Penyetelan dan validasi</h2><p>Dari {tuning.trials} percobaan Optuna, konfigurasi terbaik ditemukan pada percobaan bernomor {tuning.bestTrial}. RMSE rata-ratanya turun dari {formatDecimal(tuning.reference.rmse)} menjadi {formatDecimal(tuning.selected.rmse)} Rp/kg pada empat periode validasi berikut.</p></div></header>
      <ol className="fold-list">{folds.map((item) => { const train = share(item.trainEnd); return <li key={item.id}>
        <div><strong>{item.id === 1 ? <Term name="Fold" /> : 'Fold'} {item.id}</strong><span>RMSE <b>{formatDecimal(item.rmse, 4)}</b> Rp/kg</span></div>
        <div className="fold-track" aria-hidden="true"><i className="actual" style={{ width: `${train}%` }} /><i className="prediction" style={{ width: `${(foldEnds[item.id - 1] ?? 100) - train}%` }} /></div>
        <small>Latih sampai {formatDate(item.trainEnd)}, validasi {item.validation}</small>
      </li> })}</ol>
      <div className="chart-legend"><span><i className="actual" />Data latih</span><span><i className="prediction" />Data validasi</span></div>
      <details className="table-details"><summary>Bandingkan pengaturan awal dan terpilih</summary><ScrollTable label="Hasil penyetelan model"><table className="compact"><thead><tr><th>Pengaturan</th><th className="numeric">Awal</th><th className="numeric">Terpilih</th></tr></thead><tbody><tr><th scope="row">Learning rate</th><td className="numeric">0,1</td><td className="numeric">{formatDecimal(tuning.selected.learningRate, 4)}</td></tr><tr><th scope="row">Jumlah iterasi</th><td className="numeric">{tuning.reference.iterations}</td><td className="numeric">{tuning.selected.iterations}</td></tr><tr><th scope="row">Jumlah daun maksimum</th><td className="numeric">{tuning.reference.leaves}</td><td className="numeric">{tuning.selected.leaves}</td></tr>{([['rmse', 'RMSE (Rp/kg)'], ['mae', 'MAE (Rp/kg)'], ['mape', 'MAPE (%)']] as const).map(([id, name]) => <tr key={id}><th scope="row">{name}</th><td className="numeric">{formatDecimal(tuning.reference[id], 4)}</td><td className="numeric">{formatDecimal(tuning.selected[id], 4)}</td></tr>)}</tbody></table></ScrollTable></details>
    </section>

    <section className="panel data-section" id="uji"><header className="panel-header"><div><h2>Menjaga urutan waktu</h2><p>Model hanya belajar dari masa lalu, lalu diuji pada masa yang belum pernah dilihatnya.</p></div></header>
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

    <section className="notes-section" aria-labelledby="scope-title"><header><h2 id="scope-title">Batas penelitian dan website</h2><p>Apa yang tersedia di sini, dan apa yang berada di luar cakupannya.</p></header>
      <div className="scope-columns">
        <article className="is-in"><h3>Yang tersedia</h3><ul>{['Prediksi satu hari ke depan dengan satu algoritma', 'Satu pembanding sederhana untuk menilai hasilnya', 'Ringkasan harga, HET, dan UMK di 35 kabupaten/kota'].map((item) => <li key={item}><Check size={18} aria-hidden="true" />{item}</li>)}</ul></article>
        <article className="is-out"><h3>Yang tidak tersedia</h3><ul>{['Prediksi baru atau harga yang diperbarui otomatis', 'Sistem prediksi operasional', 'Harga harian per wilayah, hanya ringkasannya'].map((item) => <li key={item}><X size={18} aria-hidden="true" />{item}</li>)}</ul></article>
      </div>
    </section>
  </div>
}

/** Tujuh hari sebelum target. Hari yang nilainya dipakai langsung diberi warna. */
function DayStrip({ title, days, mean = false, note }: { title: TermName; days: readonly number[]; mean?: boolean; note: ReactNode }) {
  return <article className="day-strip"><h3><Term name={title} /></h3>
    <div aria-hidden="true">{[7, 6, 5, 4, 3, 2, 1].map((day) => <span key={day} className={days.includes(day) ? 'is-used' : ''}>H−{day}</span>)}<span className="is-target">Target</span>{mean && <em>Rata-rata 7 hari</em>}</div>
    <p>{note}</p></article>
}
