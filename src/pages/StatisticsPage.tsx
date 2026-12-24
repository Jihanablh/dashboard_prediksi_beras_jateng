import { CalendarRange, Database, TriangleAlert } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { ChartFade } from '../components/ChartFade'
import { ShowAllButton } from '../components/ShowAllButton'
import { dashboardMeta, datasetStatistics, workbookAudit } from '../data/dashboardData'
import { regionExtremes } from '../data/researchResults'
import { getPriceAxis } from '../utils/chart'
import { barMotion } from '../utils/motion'
import { formatDate, formatMonth, formatNumber, formatPercent, formatRupiah, formatShortDate } from '../utils/format'

const stats = datasetStatistics
const monthlyAxis = getPriceAxis(stats.monthly.flatMap((item) => [item.mean, item.median]))
const byCompleteness = [...stats.regionDistributions].sort((a, b) => a.completenessPercent - b.completenessPercent)
const byMedian = [...stats.regionDistributions].sort((a, b) => b.median - a.median || b.q3 - a.q3)
const lowest = byCompleteness[0]!
const highest = byCompleteness.at(-1)!
const labels = new Map(stats.regionDistributions.map((item) => [item.code, item.label]))
const byMaximum = [...regionExtremes].sort((a, b) => b.max - a.max)
const top = byMaximum[0]!
const bottom = regionExtremes.reduce((a, b) => b.min < a.min ? b : a)
type View = 'harga' | 'ekstrem' | 'kelengkapan'
const viewNames: Record<View, string> = { harga: 'Sebaran', ekstrem: 'Nilai ekstrem', kelengkapan: 'Kelengkapan' }
const viewNotes: Record<View, string> = {
  harga: 'Garis menunjukkan harga terendah sampai tertinggi, kotak menunjukkan separuh harga di tengah, dan titik menunjukkan median.',
  ekstrem: 'Harga terendah dan tertinggi setiap wilayah beserta tanggal pertama kali tercatat, diurutkan dari yang tertinggi.',
  kelengkapan: `Dari ${formatNumber(stats.calendarDateCount)} hari dalam periode penelitian, kelengkapan berkisar antara ${formatPercent(lowest.completenessPercent)} di ${lowest.label} dan ${formatPercent(highest.completenessPercent)} di ${highest.label}.`,
}

export function StatisticsPage() {
  const [view, setView] = useState<View>('harga')
  const [all, setAll] = useState(false)
  const limit = all ? undefined : 12

  useEffect(() => { document.title = `Statistika Data | ${dashboardMeta.title}` }, [])
  return <div className="container page-stack statistics-page">
    <PageIntro eyebrow="Eksplorasi data" title="Statistika Data" description="Gambaran sebaran harga, tren bulanan, dan kelengkapan data yang dipakai dalam penelitian."><span className="period-chip">{formatDate(workbookAudit.periodStart)}–{formatDate(workbookAudit.periodEnd)}</span></PageIntro>
    <section className="metric-grid three"><MetricCard icon={Database} label="Harga tercatat" value={formatNumber(stats.validObservationCount)} context="Tanpa harga kosong, nol, atau ganda" /><MetricCard icon={CalendarRange} label="Kelengkapan data" value={formatPercent(stats.completenessPercent)} context={`${formatNumber(stats.missingRegionDateCount)} dari ${formatNumber(stats.possibleRegionDateCount)} pasangan wilayah dan tanggal tidak tercatat`} tone="gold" /><MetricCard icon={TriangleAlert} label="Nilai ekstrem" value={<>{formatRupiah(top.max)}<small>/kg</small></>} context={`Tertinggi, di ${labels.get(top.code)} pada ${formatDate(top.maxDate)}. Terendah ${formatRupiah(bottom.min)}/kg di ${labels.get(bottom.code)} pada ${formatDate(bottom.minDate)}`} tone="warning" /></section>

    <section className="statistics-summary panel"><header className="panel-header"><div><h2>Rentang harga</h2><p>Separuh dari {formatNumber(stats.validObservationCount)} harga berada antara {formatRupiah(stats.q1)} dan {formatRupiah(stats.q3)} per kg.</p></div></header><PriceRange />
      <dl className="stat-strip">{([['Minimum', stats.min, ''], ['Kuartil 1', stats.q1, 'box'], ['Rata-rata', stats.mean, 'mean'], ['Median', stats.median, 'median'], ['Kuartil 3', stats.q3, 'box'], ['Maksimum', stats.max, ''], ['Simpangan baku', stats.standardDeviation, 'none']] as const).map(([name, value, mark]) => <div key={name}><dt>{mark !== 'none' && <i className={`mark-${mark || 'end'}`} aria-hidden="true" />}{name}</dt><dd>{formatRupiah(value)}</dd></div>)}</dl></section>

    <section className="chart-grid two"><article className="panel chart-panel"><header className="panel-header"><div><h2>Sebaran harga</h2><p>Harga paling sering berada di sekitar Rp10.000–Rp10.500 dan Rp13.000 per kg.</p></div></header><ChartFrame className="standard-chart" label="Histogram sebaran harga beras medium"><BarChart data={stats.histogram} barCategoryGap={2} margin={{ top: 10, right: 26, bottom: 22, left: 4 }}><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="start" tick={{ fontSize: 12 }} interval={0} ticks={[10_000, 15_000, 20_000, 25_000]} tickFormatter={(value: number) => formatNumber(value)} label={{ value: 'Harga (Rp/kg)', position: 'insideBottom', offset: -12 }} /><YAxis width={56} tick={{ fontSize: 12 }} tickFormatter={(value: number) => formatNumber(value)} /><Tooltip cursor={{ fill: 'var(--primary-soft)', opacity: .5 }} labelFormatter={(value) => `${formatRupiah(Number(value))} sampai di bawah ${formatRupiah(Number(value) + 500)}`} formatter={(value) => [formatNumber(Number(value)), 'Jumlah harga tercatat']} /><Bar dataKey="count" fill="var(--actual)" radius={[3, 3, 0, 0]} {...barMotion()} /></BarChart></ChartFrame></article>
      <article className="panel chart-panel"><header className="panel-header"><div><h2>Tren harga bulanan</h2><p>Rata-rata dan median harga di seluruh wilayah setiap bulan. Puncaknya terjadi pada awal 2024.</p></div></header><ChartFrame className="standard-chart" label="Grafik tren rata-rata dan median harga bulanan"><AreaChart data={stats.monthly} margin={{ top: 10, right: 12, bottom: 4, left: 4 }}><ChartFade id="stat-fade" color="var(--actual)" /><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 12 }} interval={0} ticks={stats.monthly.map((item) => item.month).filter((month) => month.endsWith('-01'))} tickFormatter={(value: string) => value.slice(0, 4)} /><YAxis width={74} tick={{ fontSize: 12 }} domain={monthlyAxis.domain} ticks={monthlyAxis.ticks} tickFormatter={(value: number) => formatRupiah(value)} /><Tooltip labelFormatter={(value) => formatMonth(String(value))} formatter={(value, name) => [`${formatRupiah(Number(value))}/kg`, name === 'mean' ? 'Rata-rata' : 'Median']} /><Area type="monotone" dataKey="mean" stroke="var(--actual)" strokeWidth={2.5} fill="url(#stat-fade)" dot={false} isAnimationActive={false} /><Area type="monotone" dataKey="median" stroke="var(--gold)" strokeDasharray="6 4" strokeWidth={2} fill="none" dot={false} isAnimationActive={false} /></AreaChart></ChartFrame><div className="chart-legend"><span><i className="actual" />Rata-rata</span><span><i className="median" />Median</span></div></article></section>

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Pola harga setiap bulan</h2><p>Rata-rata harga seluruh wilayah, makin pekat berarti makin mahal. Arahkan kursor atau sentuh satu bulan untuk melihat harganya.</p></div></header><MonthHeatmap /></section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Perbandingan 35 wilayah</h2><p>{viewNotes[view]}</p></div><div className="segmented" role="group" aria-label="Pilih perbandingan">{(Object.keys(viewNames) as View[]).map((id) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{viewNames[id]}</button>)}</div></header>
      {view === 'harga' && <><BoxPlotChart rows={byMedian.slice(0, limit)} /><p className="chart-summary">Diurutkan dari median tertinggi. Harga tertinggi yang jauh di atas wilayah lain ada di Kabupaten Karanganyar, Kudus, dan Klaten. Nilainya tidak dihapus karena belum ada bukti kesalahan pencatatan.</p></>}
      {view === 'ekstrem' && <><div className="table-wrap" role="region" aria-label="Nilai ekstrem per wilayah" tabIndex={0}><table className="region-table"><thead><tr><th>Kabupaten/kota</th><th className="numeric">Terendah (Rp/kg)</th><th className="numeric">Tertinggi (Rp/kg)</th></tr></thead><tbody>{byMaximum.slice(0, limit).map((item) => <tr key={item.code}><th scope="row">{labels.get(item.code)}</th><td className="numeric">{formatRupiah(item.min)}<small>{formatShortDate(item.minDate)}</small></td><td className="numeric">{formatRupiah(item.max)}<small>{formatShortDate(item.maxDate)}</small></td></tr>)}</tbody></table></div><p className="chart-summary">Nilai ekstrem hanya dilaporkan dan tidak dihapus, karena belum ada bukti kesalahan pencatatan.</p></>}
      {view === 'kelengkapan' && <div className="table-wrap" role="region" aria-label="Kelengkapan data per wilayah" tabIndex={0}><table className="region-table completeness-table"><thead><tr><th>Kabupaten/kota</th><th>Kelengkapan</th><th className="numeric wide-only">Hari tercatat</th><th className="numeric">Hari kosong</th></tr></thead><tbody>{byCompleteness.slice(0, limit).map((item) => <tr key={item.code}><th scope="row">{item.label}</th><td><span className="cell-bar"><b aria-hidden="true"><i className="actual" style={{ width: `${item.completenessPercent}%` }} /></b>{formatPercent(item.completenessPercent)}</span></td><td className="numeric wide-only">{formatNumber(item.count)}</td><td className="numeric">{formatNumber(item.missing)}</td></tr>)}</tbody></table></div>}
      <ShowAllButton all={all} onToggle={() => setAll((value) => !value)} />
    </section>
  </div>
}

const rangeMin = 8_000
const rangeMax = 25_000
const position = (value: number) => `${(value - rangeMin) / (rangeMax - rangeMin) * 100}%`

/** Satu garis harga dari minimum ke maksimum, dengan kotak separuh harga di tengah. */
function PriceRange() {
  return <div className="price-range" role="img" aria-label={`Harga dari ${formatRupiah(stats.min)} sampai ${formatRupiah(stats.max)}, dengan median ${formatRupiah(stats.median)}`}>
    <div className="range-track">
      <span className="range-line" style={{ left: position(stats.min), right: `calc(100% - ${position(stats.max)})` }} />
      <span className="range-box" style={{ left: position(stats.q1), right: `calc(100% - ${position(stats.q3)})` }} />
      <span className="range-mean" style={{ left: position(stats.mean) }} />
      <span className="range-median" style={{ left: position(stats.median) }} />
    </div>
    <div className="range-axis">{[10_000, 15_000, 20_000, 25_000].map((value) => <span key={value} style={{ left: position(value) }}>{formatRupiah(value)}</span>)}</div>
  </div>
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const monthlyMean = new Map(stats.monthly.map((item) => [item.month, item.mean]))
const heatYears = [...new Set(stats.monthly.map((item) => item.month.slice(0, 4)))]
const heatMin = Math.min(...monthlyMean.values())
const heatMax = Math.max(...monthlyMean.values())
const heat = (value: number) => `color-mix(in srgb, var(--actual) ${Math.round(6 + (value - heatMin) / (heatMax - heatMin) * 70)}%, var(--surface))`

/** Peta warna bulanan. Angkanya muncul saat satu bulan diarahkan, disentuh, atau dipilih dengan tombol panah. */
function MonthHeatmap() {
  const [active, setActive] = useState(stats.monthly.at(-1)!.month)
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -12, ArrowDown: 12 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = stats.monthly[stats.monthly.findIndex((item) => item.month === active) + step]?.month
    if (!next) return
    setActive(next)
    document.getElementById(`heat-${next}`)?.focus()
  }
  return <><p className="heat-readout" role="status"><span>{formatMonth(active)}</span><strong>{formatRupiah(monthlyMean.get(active)!)}<small>/kg</small></strong></p>
  <table className="heatmap" aria-label="Rata-rata harga menurut bulan dan tahun"><thead><tr><th scope="col"><span className="sr-only">Tahun</span></th>{monthNames.map((name) => <th scope="col" key={name}>{name}</th>)}</tr></thead><tbody>{heatYears.map((year) => <tr key={year}><th scope="row">{year}</th>{monthNames.map((name, index) => {
    const month = `${year}-${String(index + 1).padStart(2, '0')}`
    const value = monthlyMean.get(month)
    return <td key={name}>{value === undefined ? <span className="sr-only">Tidak ada data</span> : <button type="button" id={`heat-${month}`} aria-label={`${formatMonth(month)}, ${formatRupiah(value)} per kg`} className={month === active ? 'is-active' : ''} tabIndex={month === active ? 0 : -1} style={{ background: heat(value) }} onMouseEnter={() => setActive(month)} onFocus={() => setActive(month)} onClick={() => setActive(month)} onKeyDown={move} />}</td>
  })}</tr>)}</tbody></table>
  <div className="heat-legend"><span>{formatRupiah(heatMin)}</span><i aria-hidden="true" style={{ background: `linear-gradient(90deg, ${heat(heatMin)}, ${heat(heatMax)})` }} /><span>{formatRupiah(heatMax)}</span></div></>
}

/** Boxplot per wilayah. Di HP nama wilayah pindah ke atas garis, sehingga grafik tidak perlu digeser. */
function BoxPlotChart({ rows }: { rows: typeof byMedian }) {
  return <div className="boxplot" role="img" aria-label={`Boxplot harga untuk ${rows.length} kabupaten dan kota, diurutkan dari median tertinggi`}>
    <div className="boxplot-row is-axis"><span /><div>{[10_000, 15_000, 20_000, 25_000].map((value) => <em key={value} style={{ left: position(value) }}>{formatRupiah(value)}</em>)}</div></div>
    {rows.map((item) => <div className="boxplot-row" key={item.code}><span>{item.label}</span><div>
      <i className="box-line" style={{ left: position(item.min), right: `calc(100% - ${position(item.max)})` }} />
      <i className="box-range" style={{ left: position(item.q1), right: `calc(100% - ${position(item.q3)})` }} />
      <i className="box-median" style={{ left: position(item.median) }} />
    </div><strong>{formatRupiah(item.median)}</strong></div>)}
    <p className="boxplot-note">Angka di kanan adalah median.</p>
  </div>
}
