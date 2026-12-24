import { ArrowRight, CalendarCheck, Info, Scale, Sigma, StepForward } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { ModelBars } from '../components/ModelBars'
import { NoteGrid } from '../components/NoteGrid'
import { PageIntro } from '../components/PageIntro'
import { ScrollTable } from '../components/ScrollTable'
import { ShowAllButton } from '../components/ShowAllButton'
import { Term } from '../components/Term'
import { dashboardMeta, regions } from '../data/dashboardData'
import { finalTest, modelInfo, monthlyEvaluations, regionEvaluations, scenarios, targetDateMetrics, targetDateResults, tuning } from '../data/researchResults'
import type { MetricSet } from '../types/dashboard'
import { getPriceAxis } from '../utils/chart'
import { regionLabel } from '../utils/dashboard'
import { barMotion } from '../utils/motion'
import { formatDate, formatDecimal, formatMonth, formatNumber, formatRupiah } from '../utils/format'

type Metric = keyof MetricSet
const metrics: { id: Metric; name: 'RMSE' | 'MAE' | 'MAPE'; unit: string; hint: string }[] = [
  { id: 'rmse', name: 'RMSE', unit: 'Rp/kg', hint: 'Peka terhadap kesalahan besar' },
  { id: 'mae', name: 'MAE', unit: 'Rp/kg', hint: 'Rata-rata selisih prediksi' },
  { id: 'mape', name: 'MAPE', unit: '%', hint: 'Rata-rata kesalahan dalam persen' },
]
const regionByCode = new Map(regions.map((region) => [region.code, region]))
const nameOf = (code: string) => regionLabel(regionByCode.get(code)!)
const shortName = (code: string) => nameOf(code).replace('Kabupaten', 'Kab.')

const winsBy = (items: readonly { lightgbm: MetricSet; naive: MetricSet }[], metric: Metric) => items.filter((item) => item.lightgbm[metric] < item.naive[metric]).length

export function EvaluationPage() {
  const [metric, setMetric] = useState<Metric>('rmse')
  const [monthMetric, setMonthMetric] = useState<Metric>('rmse')
  const [allRegions, setAllRegions] = useState(false)
  const [allTargets, setAllTargets] = useState(false)
  const { hash } = useLocation()
  const active = metrics.find((item) => item.id === metric)!
  const chartData = regionEvaluations.map((item) => ({ label: shortName(item.code), lightgbm: item.lightgbm[metric], naive: item.naive[metric] })).sort((a, b) => b.lightgbm - a.lightgbm)
  const shown = allRegions ? chartData : chartData.slice(0, 12)
  const highest = Math.max(...chartData.flatMap((item) => [item.lightgbm, item.naive]))
  const axis = metric === 'mape' ? { domain: [0, 2] as [number, number], ticks: [0, 0.5, 1, 1.5, 2] } : getPriceAxis([0, highest])
  const wins = winsBy(regionEvaluations, metric)
  const monthActive = metrics.find((item) => item.id === monthMetric)!
  const monthData = monthlyEvaluations.map((item) => ({ month: item.month, lightgbm: item.lightgbm[monthMetric], naive: item.naive[monthMetric] }))
  const monthWins = winsBy(monthlyEvaluations, monthMetric)
  const [bestMonth, worstMonth] = [monthData.reduce((a, b) => b.lightgbm < a.lightgbm ? b : a), monthData.reduce((a, b) => b.lightgbm > a.lightgbm ? b : a)]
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
      return <article className="score-card" key={item.id}><header><h2><Term name={item.name} /></h2><small>{item.hint}</small></header><ModelBars metric={item.id} unit={item.unit} lightgbm={finalTest.lightgbm} naive={finalTest.naive} /><p>LightGBM {formatDecimal(Math.abs(model - naive) / naive * 100)}% {better ? 'lebih rendah, jadi lebih baik' : 'lebih tinggi, jadi belum lebih baik'}</p></article>
    })}</section>

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Kinerja dari bulan ke bulan</h2><p>{monthActive.name} LightGBM lebih rendah di {monthWins} dari {monthlyEvaluations.length} bulan. Tertinggi pada {formatMonth(worstMonth.month)}, terendah pada {formatMonth(bestMonth.month)}.</p></div><MetricToggle label="Pilih metrik bulanan" value={monthMetric} onChange={setMonthMetric} /></header>
      <div className="chart-legend"><span><i className="prediction" /><Term name="LightGBM" /></span><span><i className="naive-line" /><Term name="Naive persistence" /></span></div>
      <ChartFrame className="month-metric-chart" label={`Grafik ${monthActive.name} LightGBM dan naive persistence setiap bulan pada pengujian akhir. Nilai lengkap ada pada tabel di bawah grafik.`}><LineChart data={monthData} margin={{ top: 10, right: 16, bottom: 4, left: 4 }}><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 12 }} minTickGap={26} tickFormatter={(value: string) => formatMonth(value).replace(/^(\S{3})\S* \d\d/, '$1 ’')} /><YAxis width={48} tick={{ fontSize: 12 }} domain={[0, 'auto']} tickFormatter={(value: number) => value.toLocaleString('id-ID')} /><Tooltip labelFormatter={(value) => formatMonth(String(value))} formatter={(value, name) => [`${formatDecimal(Number(value))} ${monthActive.unit}`, name === 'lightgbm' ? modelInfo.name : modelInfo.baseline]} /><Line type="linear" dataKey="lightgbm" stroke="var(--gold)" strokeWidth={2.5} dot={{ r: 3.5, fill: 'var(--gold)', strokeWidth: 0 }} isAnimationActive={false} /><Line type="linear" dataKey="naive" stroke="var(--naive)" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} /></LineChart></ChartFrame>
      <details className="table-details"><summary>Lihat angka lengkap {monthlyEvaluations.length} bulan</summary><ScrollTable label="Kinerja menurut bulan" tall><table className="stack-table is-paired"><thead><tr><th>Bulan</th><th className="numeric">Observasi</th><MetricHeads /></tr></thead><tbody>{monthlyEvaluations.map((item) => <tr key={item.month}><th scope="row">{formatMonth(item.month)}</th><td className="numeric" data-label="Observasi">{formatNumber(item.observations)}</td><MetricCells {...item} /></tr>)}</tbody></table></ScrollTable></details>
      <p className="chart-summary">Oktober 2026 hanya memuat tanggal 1–11. Perubahan antarbulan bersifat deskriptif dan tidak membuktikan adanya perubahan pola data.</p>
    </section>

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Kinerja di setiap wilayah</h2><p>{active.name} pada pengujian akhir, dari yang tertinggi. LightGBM lebih rendah di {wins} dari 35 wilayah.</p></div><MetricToggle label="Pilih metrik wilayah" value={metric} onChange={setMetric} /></header>
      <div className="chart-legend"><span><i className="prediction" />{modelInfo.name}</span><span><i className="naive" />{modelInfo.baseline}</span></div>
      <ChartFrame className="region-metric-chart" height={shown.length * 33 + 50} label={`Perbandingan ${active.name} LightGBM dan naive persistence di ${shown.length} wilayah. Nilai lengkap ada pada tabel di bawah grafik.`}><BarChart data={shown} layout="vertical" barGap={2} barCategoryGap="26%" margin={{ top: 4, right: 20, bottom: 26, left: 4 }}><CartesianGrid strokeDasharray="4 4" horizontal={false} /><XAxis type="number" domain={axis.domain} ticks={axis.ticks} tick={{ fontSize: 12 }} tickFormatter={(value: number) => value.toLocaleString('id-ID')} label={{ value: `${active.name} (${active.unit})`, position: 'insideBottom', offset: -16 }} /><YAxis dataKey="label" type="category" width={142} interval={0} tick={{ fontSize: 12 }} /><Tooltip cursor={{ fill: 'var(--primary-soft)', opacity: .5 }} formatter={(value, name) => [`${formatDecimal(Number(value))} ${active.unit}`, name === 'lightgbm' ? modelInfo.name : modelInfo.baseline]} /><Bar dataKey="lightgbm" fill="var(--gold)" radius={[0, 3, 3, 0]} {...barMotion()} /><Bar dataKey="naive" fill="var(--naive)" radius={[0, 3, 3, 0]} {...barMotion()} /></BarChart></ChartFrame>
      <ShowAllButton all={allRegions} onToggle={() => setAllRegions((value) => !value)} />
      <details className="table-details"><summary>Lihat angka lengkap 35 wilayah</summary><ScrollTable label="Kinerja menurut kabupaten/kota" tall><table className="stack-table is-paired"><thead><tr><th>Kabupaten/kota</th><th className="numeric">Observasi</th><MetricHeads /></tr></thead><tbody>{regionEvaluations.map((item) => <tr key={item.code}><th scope="row">{nameOf(item.code)}</th><td className="numeric" data-label="Observasi">{formatNumber(item.observations)}</td><MetricCells {...item} /></tr>)}</tbody></table></ScrollTable><p className="chart-summary">Angka tebal adalah yang lebih rendah, artinya lebih baik. Kota Magelang (48), Kabupaten Grobogan (89), Kabupaten Klaten (115), dan Kabupaten Temanggung (115) memiliki sedikit observasi, jadi hasilnya perlu dibaca hati-hati.</p></details>
    </section>

    <section className="panel data-section" id="target"><header className="panel-header"><div><h2>Prediksi dan harga aktual {formatDate(modelInfo.targetDate)}</h2><p>Harga aktual baru dibuka setelah prediksi dicatat. Pada {evaluated.length} wilayah, RMSE {formatDecimal(targetDateMetrics.rmse)} Rp/kg, MAE {formatDecimal(targetDateMetrics.mae)} Rp/kg, dan MAPE {formatDecimal(targetDateMetrics.mape)}%.</p></div></header>
      <ScrollTable label="Prediksi dan harga aktual"><table className={`narrow stack-table ${allTargets ? '' : 'is-short'}`}><thead><tr><th>Kabupaten/kota</th><th className="numeric">Prediksi (Rp/kg)</th><th className="numeric">Harga aktual (Rp/kg)</th><th>Kesalahan (Rp/kg)</th><th className="numeric">Kesalahan (%)</th></tr></thead><tbody>{(allTargets ? evaluated : evaluated.slice(0, 10)).map((item) => <tr key={item.code}><th scope="row">{nameOf(item.code)}</th><td className="numeric" data-label="Prediksi">{formatDecimal(item.prediction)}</td><td className="numeric" data-label="Harga aktual">{formatRupiah(item.actual)}</td><td data-label="Kesalahan"><span className="cell-bar"><b aria-hidden="true"><i className="prediction" style={{ width: `${item.error / largestError * 100}%` }} /></b>{formatDecimal(item.error)}</span></td><td className="numeric" data-label="Kesalahan (%)">{formatDecimal(item.error / item.actual * 100)}</td></tr>)}</tbody></table></ScrollTable>
      <ShowAllButton all={allTargets} total={evaluated.length} onToggle={() => setAllTargets((value) => !value)} /><p className="chart-summary">Kesalahan terbesar ada di Kabupaten Purworejo dan Kabupaten Kendal. Hasil ini hanya mencakup satu tanggal, sehingga tidak menggambarkan kinerja model secara umum.</p>
    </section>

    <section className="notes-section is-plain" id="jawaban" aria-labelledby="answers-title"><header><h2 id="answers-title">Jawaban rumusan masalah</h2><p>Ringkasan hasil untuk tiga pertanyaan penelitian.</p></header>
      <ol className="answer-list">
        <li><h3>Kombinasi fitur dan pengaturan apa yang terbaik?</h3><p>Harga 1, 2, 3, 5, dan 7 hari sebelumnya beserta rata-rata tujuh hari, dengan learning rate {formatDecimal(tuning.selected.learningRate, 4)}, {tuning.selected.iterations} iterasi, dan {tuning.selected.leaves} daun. RMSE validasinya {formatDecimal(tuning.selected.rmse)} Rp/kg.</p><Link className="text-link" to="/metodologi#penyetelan">Lihat penyetelan model<ArrowRight size={17} aria-hidden="true" /></Link></li>
        <li><h3>Apakah HET dan UMK membantu prediksi?</h3><p>Kontribusinya sangat kecil. <Term name="HET" /> menurunkan RMSE {formatDecimal(scenarios[1]!.changePercent!)}%, sedangkan <Term name="UMK" />, sendiri maupun bersama HET, tidak memperbaikinya. Selisih ini tidak diuji secara statistik.</p><Link className="text-link" to="/metodologi#skenario">Lihat perbandingan skenario<ArrowRight size={17} aria-hidden="true" /></Link></li>
        <li><h3>Apakah LightGBM lebih baik daripada naive persistence?</h3><p>Hanya pada RMSE, yaitu {formatDecimal(finalTest.lightgbm.rmse)} dibanding {formatDecimal(finalTest.naive.rmse)} Rp/kg. RMSE-nya lebih rendah di {winsBy(regionEvaluations, 'rmse')} dari 35 wilayah dan {winsBy(monthlyEvaluations, 'rmse')} dari {monthlyEvaluations.length} bulan. Pada MAE dan MAPE, naive persistence lebih baik.</p></li>
      </ol>
    </section>

    <section className="notes-section" aria-labelledby="limits-title"><header><h2 id="limits-title">Batas pembacaan hasil</h2><p>Empat hal yang perlu diingat saat memakai angka di halaman ini.</p></header><NoteGrid items={[
      { icon: CalendarCheck, title: 'Perlu data tujuh hari', text: 'Hasil hanya berlaku saat harga tujuh hari sebelumnya tercatat lengkap.' },
      { icon: StepForward, title: 'Hanya satu hari ke depan', text: 'Model tidak memprediksi lebih jauh dan tidak dilatih ulang selama pengujian akhir.' },
      { icon: Scale, title: 'HET terbaru belum dikenal', text: 'HET Rp13.500/kg belum pernah muncul pada data pelatihan untuk pengujian akhir, dan pengaruhnya tidak dievaluasi terpisah.' },
      { icon: Sigma, title: 'Tanpa uji signifikansi', text: 'Penelitian tidak memakai uji statistik, jadi selisih kecil tidak dapat disebut bermakna.' },
    ]} /></section>
  </div>
}

function MetricToggle({ label, value, onChange }: { label: string; value: Metric; onChange: (metric: Metric) => void }) {
  return <div className="segmented" role="group" aria-label={label}>{metrics.map((item) => <button key={item.id} type="button" aria-pressed={value === item.id} onClick={() => onChange(item.id)}>{item.name}</button>)}</div>
}

function MetricHeads() {
  return <>{metrics.flatMap(({ id, name, unit }) => ['LightGBM', 'naive'].map((method) => <th className="numeric" key={`${id}-${method}`}>{name} {method}{unit === '%' && ' (%)'}</th>))}</>
}

/** Enam sel metrik. Angka tebal adalah yang lebih rendah. */
function MetricCells({ lightgbm, naive }: { lightgbm: MetricSet; naive: MetricSet }) {
  return <>{metrics.flatMap(({ id, name }) => [<td className={`numeric ${lightgbm[id] < naive[id] ? 'is-better' : ''}`} data-label={`${name} LightGBM`} key={`${id}-m`}>{formatDecimal(lightgbm[id])}</td>, <td className={`numeric ${naive[id] < lightgbm[id] ? 'is-better' : ''}`} data-label={`${name} naive`} key={`${id}-n`}>{formatDecimal(naive[id])}</td>])}</>
}
