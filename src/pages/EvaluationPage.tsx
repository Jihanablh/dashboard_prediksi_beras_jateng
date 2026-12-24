import { CalendarCheck, Info, Scale, Sigma, StepForward } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { ModelBars } from '../components/ModelBars'
import { NoteGrid } from '../components/NoteGrid'
import { PageIntro } from '../components/PageIntro'
import { ScrollTable } from '../components/ScrollTable'
import { ShowAllButton } from '../components/ShowAllButton'
import { TermHelp } from '../components/TermHelp'
import { dashboardMeta, regions, workbookAudit } from '../data/dashboardData'
import { finalTest, folds, modelInfo, regionEvaluations, scenarios, targetDateMetrics, targetDateResults, tuning } from '../data/researchResults'
import type { MetricSet } from '../types/dashboard'
import { getPriceAxis } from '../utils/chart'
import { regionLabel } from '../utils/dashboard'
import { barMotion } from '../utils/motion'
import { formatDate, formatDecimal, formatNumber, formatRupiah, formatSignedNumber } from '../utils/format'

type Metric = keyof MetricSet
const metrics: { id: Metric; name: string; unit: string; hint: string }[] = [
  { id: 'rmse', name: 'RMSE', unit: 'Rp/kg', hint: 'Peka terhadap kesalahan besar' },
  { id: 'mae', name: 'MAE', unit: 'Rp/kg', hint: 'Rata-rata selisih prediksi' },
  { id: 'mape', name: 'MAPE', unit: '%', hint: 'Rata-rata kesalahan dalam persen' },
]
const regionByCode = new Map(regions.map((region) => [region.code, region]))
const nameOf = (code: string) => regionLabel(regionByCode.get(code)!)
const shortName = (code: string) => nameOf(code).replace('Kabupaten', 'Kab.')

const dayOf = (date: string) => Date.parse(`${date}T00:00:00Z`)
const validationEnd = dayOf('2025-05-31')
/** Letak tanggal dalam persen, dari awal data sampai akhir validasi. */
const share = (date: string) => (dayOf(date) - dayOf(workbookAudit.periodStart)) / (validationEnd - dayOf(workbookAudit.periodStart)) * 100
const foldEnds = folds.slice(1).map((item) => share(item.trainEnd))

export function EvaluationPage() {
  const [metric, setMetric] = useState<Metric>('rmse')
  const [allRegions, setAllRegions] = useState(false)
  const [allTargets, setAllTargets] = useState(false)
  const { hash } = useLocation()
  const active = metrics.find((item) => item.id === metric)!
  const chartData = regionEvaluations.map((item) => ({ label: shortName(item.code), lightgbm: item.lightgbm[metric], naive: item.naive[metric] })).sort((a, b) => b.lightgbm - a.lightgbm)
  const shown = allRegions ? chartData : chartData.slice(0, 12)
  const highest = Math.max(...chartData.flatMap((item) => [item.lightgbm, item.naive]))
  const axis = metric === 'mape' ? { domain: [0, 2] as [number, number], ticks: [0, 0.5, 1, 1.5, 2] } : getPriceAxis([0, highest])
  const wins = regionEvaluations.filter((item) => item.lightgbm[metric] < item.naive[metric]).length
  const evaluated = targetDateResults.flatMap((item) => item.prediction !== null && item.actual !== null ? [{ code: item.code, prediction: item.prediction, actual: item.actual, error: Math.abs(item.actual - item.prediction) }] : []).sort((a, b) => b.error - a.error)
  const largestError = evaluated[0]!.error

  useEffect(() => { document.title = `Evaluasi Model | ${dashboardMeta.title}` }, [])
  useEffect(() => { if (hash) window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()) }, [hash])

  return <div className="container page-stack evaluation-page">
    <PageIntro eyebrow="Kinerja model" title="Evaluasi Model" description={`Seberapa dekat prediksi ${modelInfo.name} dengan harga sebenarnya, dan apakah hasilnya lebih baik daripada cara sederhana.`}><span className="period-chip">Uji {formatDate(finalTest.start)}–{formatDate(finalTest.end)}</span></PageIntro>

    <section className="notice-panel"><Info aria-hidden="true" /><div><h2>LightGBM unggul pada RMSE, tetapi tidak pada MAE dan MAPE</h2><p>Model diuji pada {formatNumber(finalTest.observations)} observasi yang tidak dipakai saat pelatihan. Kesalahan besarnya lebih kecil daripada pembanding, sedangkan rata-rata kesalahannya masih lebih tinggi. Karena itu, hasil prediksi perlu dibaca bersama harga aktual dan pembanding sederhana.</p></div></section>

    <section className="metric-grid three" aria-label="Hasil pengujian akhir">{metrics.map((item) => {
      const model = finalTest.lightgbm[item.id]
      const naive = finalTest.naive[item.id]
      const better = model < naive
      return <article className="score-card" key={item.id}><header><h2>{item.name}</h2><small>{item.hint}</small></header><ModelBars metric={item.id} unit={item.unit} lightgbm={finalTest.lightgbm} naive={finalTest.naive} /><p>LightGBM {formatDecimal(Math.abs(model - naive) / naive * 100)}% {better ? 'lebih rendah, jadi lebih baik' : 'lebih tinggi, jadi belum lebih baik'}</p></article>
    })}</section>
    <TermHelp items={['RMSE', 'MAE', 'MAPE', 'LightGBM', 'Naive persistence', 'Fold', 'HET', 'UMK']} />

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Kinerja di setiap wilayah</h2><p>{active.name} pada pengujian akhir, dari yang tertinggi. LightGBM lebih rendah di {wins} dari 35 wilayah.</p></div><div className="segmented" role="group" aria-label="Pilih metrik">{metrics.map((item) => <button key={item.id} type="button" aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>{item.name}</button>)}</div></header>
      <div className="chart-legend"><span><i className="prediction" />{modelInfo.name}</span><span><i className="naive" />{modelInfo.baseline}</span></div>
      <ChartFrame className="region-metric-chart" height={shown.length * 33 + 50} label={`Perbandingan ${active.name} LightGBM dan naive persistence di ${shown.length} wilayah. Nilai lengkap ada pada tabel di bawah grafik.`}><BarChart data={shown} layout="vertical" barGap={2} barCategoryGap="26%" margin={{ top: 4, right: 20, bottom: 26, left: 4 }}><CartesianGrid strokeDasharray="4 4" horizontal={false} /><XAxis type="number" domain={axis.domain} ticks={axis.ticks} tick={{ fontSize: 12 }} tickFormatter={(value: number) => value.toLocaleString('id-ID')} label={{ value: `${active.name} (${active.unit})`, position: 'insideBottom', offset: -16 }} /><YAxis dataKey="label" type="category" width={142} interval={0} tick={{ fontSize: 12 }} /><Tooltip cursor={{ fill: 'var(--primary-soft)', opacity: .5 }} formatter={(value, name) => [`${formatDecimal(Number(value))} ${active.unit}`, name === 'lightgbm' ? modelInfo.name : modelInfo.baseline]} /><Bar dataKey="lightgbm" fill="var(--gold)" radius={[0, 3, 3, 0]} {...barMotion()} /><Bar dataKey="naive" fill="var(--naive)" radius={[0, 3, 3, 0]} {...barMotion()} /></BarChart></ChartFrame>
      <ShowAllButton all={allRegions} onToggle={() => setAllRegions((value) => !value)} />
      <details className="table-details"><summary>Lihat angka lengkap 35 wilayah</summary><ScrollTable label="Kinerja menurut kabupaten/kota" tall><table><thead><tr><th>Kabupaten/kota</th><th className="numeric">Observasi</th><th className="numeric">RMSE LightGBM</th><th className="numeric">RMSE naive</th><th className="numeric">MAE LightGBM</th><th className="numeric">MAE naive</th><th className="numeric">MAPE LightGBM (%)</th><th className="numeric">MAPE naive (%)</th></tr></thead><tbody>{regionEvaluations.map((item) => <tr key={item.code}><th scope="row">{nameOf(item.code)}</th><td className="numeric">{formatNumber(item.observations)}</td>{metrics.flatMap(({ id }) => [<td className={`numeric ${item.lightgbm[id] < item.naive[id] ? 'is-better' : ''}`} key={`${id}-m`}>{formatDecimal(item.lightgbm[id])}</td>, <td className={`numeric ${item.naive[id] < item.lightgbm[id] ? 'is-better' : ''}`} key={`${id}-n`}>{formatDecimal(item.naive[id])}</td>])}</tr>)}</tbody></table></ScrollTable><p className="chart-summary">Angka tebal adalah yang lebih rendah, artinya lebih baik. Kota Magelang (48), Kabupaten Grobogan (89), Kabupaten Klaten (115), dan Kabupaten Temanggung (115) memiliki sedikit observasi, jadi hasilnya perlu dibaca hati-hati.</p></details>
    </section>

    <section className="panel data-section" id="target"><header className="panel-header"><div><h2>Prediksi dan harga aktual {formatDate(modelInfo.targetDate)}</h2><p>Harga aktual baru dibuka setelah prediksi dicatat. Pada {evaluated.length} wilayah, RMSE {formatDecimal(targetDateMetrics.rmse)} Rp/kg, MAE {formatDecimal(targetDateMetrics.mae)} Rp/kg, dan MAPE {formatDecimal(targetDateMetrics.mape)}%.</p></div></header>
      <ScrollTable label="Prediksi dan harga aktual"><table className="narrow"><thead><tr><th>Kabupaten/kota</th><th className="numeric">Prediksi (Rp/kg)</th><th className="numeric">Harga aktual (Rp/kg)</th><th>Kesalahan (Rp/kg)</th><th className="numeric">Kesalahan (%)</th></tr></thead><tbody>{(allTargets ? evaluated : evaluated.slice(0, 10)).map((item) => <tr key={item.code}><th scope="row">{nameOf(item.code)}</th><td className="numeric">{formatDecimal(item.prediction)}</td><td className="numeric">{formatRupiah(item.actual)}</td><td><span className="cell-bar"><b aria-hidden="true"><i className="prediction" style={{ width: `${item.error / largestError * 100}%` }} /></b>{formatDecimal(item.error)}</span></td><td className="numeric">{formatDecimal(item.error / item.actual * 100)}</td></tr>)}</tbody></table></ScrollTable>
      <ShowAllButton all={allTargets} total={evaluated.length} onToggle={() => setAllTargets((value) => !value)} /><p className="chart-summary">Kesalahan terbesar ada di Kabupaten Purworejo dan Kabupaten Kendal. Hasil ini hanya mencakup satu tanggal, sehingga tidak menggambarkan kinerja model secara umum.</p>
    </section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Apakah HET dan UMK membantu prediksi?</h2><p>Empat susunan fitur dibandingkan pada data yang sama. Skenario {modelInfo.scenario} dipilih karena RMSE-nya terendah, tetapi selisihnya kurang dari 1% dan tidak diuji secara statistik.</p></div></header>
      <ScrollTable label="Perbandingan skenario fitur"><table className="narrow"><thead><tr><th>Skenario</th><th className="numeric">RMSE (Rp/kg)</th><th className="numeric">MAE (Rp/kg)</th><th className="numeric">MAPE (%)</th><th className="numeric">Penurunan RMSE dari A</th></tr></thead><tbody>{scenarios.map((item) => <tr key={item.id} className={item.id === modelInfo.scenario ? 'is-selected' : ''}><th scope="row">Skenario {item.id}{item.id === modelInfo.scenario && <span className="chosen">Dipilih</span>}<small>{item.features}</small></th><td className="numeric">{formatDecimal(item.rmse, 4)}</td><td className="numeric">{formatDecimal(item.mae, 4)}</td><td className="numeric">{formatDecimal(item.mape, 4)}</td><td className="numeric">{item.change === null ? '–' : <>{formatSignedNumber(item.change, 4)}<small>{formatSignedNumber(item.changePercent!, 4)}%</small></>}</td></tr>)}</tbody></table></ScrollTable>
      <p className="chart-summary">Nilai positif pada kolom terakhir berarti RMSE turun, nilai negatif berarti RMSE naik.</p>
    </section>

    <section className="chart-grid two"><article className="panel data-section"><h2>Penyetelan model</h2><p>Dari {tuning.trials} percobaan Optuna, konfigurasi terbaik ditemukan pada percobaan bernomor {tuning.bestTrial}.</p><ScrollTable label="Hasil penyetelan model"><table className="compact"><thead><tr><th>Pengaturan</th><th className="numeric">Awal</th><th className="numeric">Terpilih</th></tr></thead><tbody><tr><th scope="row">Learning rate</th><td className="numeric">0,1</td><td className="numeric">{formatDecimal(tuning.selected.learningRate, 4)}</td></tr><tr><th scope="row">Jumlah iterasi</th><td className="numeric">{tuning.reference.iterations}</td><td className="numeric">{tuning.selected.iterations}</td></tr><tr><th scope="row">Jumlah daun maksimum</th><td className="numeric">{tuning.reference.leaves}</td><td className="numeric">{tuning.selected.leaves}</td></tr>{metrics.map((item) => <tr key={item.id}><th scope="row">{item.name} ({item.unit})</th><td className="numeric">{formatDecimal(tuning.reference[item.id], 4)}</td><td className="numeric">{formatDecimal(tuning.selected[item.id], 4)}</td></tr>)}</tbody></table></ScrollTable></article>
      <article className="panel data-section"><h2>Validasi empat periode</h2><p>Data latih selalu lebih awal daripada data validasi dan bertambah panjang di setiap fold.</p>
        <ol className="fold-list">{folds.map((item) => { const train = share(item.trainEnd); return <li key={item.id}>
          <div><strong>Fold {item.id}</strong><span>RMSE <b>{formatDecimal(item.rmse, 4)}</b> Rp/kg</span></div>
          <div className="fold-track" aria-hidden="true"><i className="actual" style={{ width: `${train}%` }} /><i className="prediction" style={{ width: `${(foldEnds[item.id - 1] ?? 100) - train}%` }} /></div>
          <small>Latih sampai {formatDate(item.trainEnd)}, validasi {item.validation}</small>
        </li> })}</ol>
        <div className="chart-legend"><span><i className="actual" />Data latih</span><span><i className="prediction" />Data validasi</span></div></article></section>

    <section className="notes-section" aria-labelledby="limits-title"><header><h2 id="limits-title">Batas pembacaan hasil</h2><p>Empat hal yang perlu diingat saat memakai angka di halaman ini.</p></header><NoteGrid items={[
      { icon: CalendarCheck, title: 'Perlu data tujuh hari', text: 'Hasil hanya berlaku saat harga tujuh hari sebelumnya tercatat lengkap.' },
      { icon: StepForward, title: 'Hanya satu hari ke depan', text: 'Model tidak memprediksi lebih jauh dan tidak dilatih ulang selama pengujian akhir.' },
      { icon: Scale, title: 'HET terbaru belum dikenal', text: 'HET Rp13.500/kg belum pernah muncul pada data pelatihan, dan pengaruhnya tidak dievaluasi terpisah.' },
      { icon: Sigma, title: 'Tanpa uji signifikansi', text: 'Penelitian tidak memakai uji statistik, jadi selisih kecil tidak dapat disebut bermakna.' },
    ]} /></section>
  </div>
}
