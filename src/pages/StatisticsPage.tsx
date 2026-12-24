import { CalendarRange, Database, TriangleAlert } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { ChartFade } from '../components/ChartFade'
import { ScrollTable } from '../components/ScrollTable'
import { dashboardMeta, datasetStatistics, workbookAudit } from '../data/dashboardData'
import { getPriceAxis } from '../utils/chart'
import { barMotion } from '../utils/motion'
import { formatDate, formatMonth, formatNumber, formatPercent, formatRupiah } from '../utils/format'

const stats = datasetStatistics
const monthlyAxis = getPriceAxis(stats.monthly.flatMap((item) => [item.mean, item.median]))
const byCompleteness = [...stats.regionDistributions].sort((a, b) => a.completenessPercent - b.completenessPercent)
const lowest = byCompleteness[0]!
const highest = byCompleteness.at(-1)!

export function StatisticsPage() {
  useEffect(() => { document.title = `Statistika Data | ${dashboardMeta.title}` }, [])
  return <div className="container page-stack statistics-page">
    <PageIntro eyebrow="Eksplorasi data" title="Statistika Data" description="Gambaran sebaran harga, tren bulanan, dan kelengkapan data yang dipakai dalam penelitian."><span className="period-chip">{formatDate(workbookAudit.periodStart)}–{formatDate(workbookAudit.periodEnd)}</span></PageIntro>
    <section className="metric-grid three"><MetricCard icon={Database} label="Harga tercatat" value={formatNumber(stats.validObservationCount)} context="Tanpa harga kosong, nol, atau ganda" /><MetricCard icon={CalendarRange} label="Kelengkapan data" value={formatPercent(stats.completenessPercent)} context={`${formatNumber(stats.missingRegionDateCount)} dari ${formatNumber(stats.possibleRegionDateCount)} pasangan wilayah dan tanggal tidak tercatat`} tone="gold" /><MetricCard icon={TriangleAlert} label="Nilai ekstrem" value={formatNumber(stats.outlierCount)} context={`Harga di atas ${formatRupiah(stats.upperFence)}/kg menurut metode IQR, tetap dipertahankan`} tone="warning" /></section>

    <section className="statistics-summary panel"><header className="panel-header"><div><h2>Ringkasan harga (Rp/kg)</h2><p>Dihitung dari seluruh {formatNumber(stats.validObservationCount)} harga. Separuh harga berada antara kuartil 1 dan kuartil 3.</p></div></header><dl className="stat-strip"><div><dt>Minimum</dt><dd>{formatRupiah(stats.min)}</dd></div><div><dt>Kuartil 1</dt><dd>{formatRupiah(stats.q1)}</dd></div><div><dt>Median</dt><dd>{formatRupiah(stats.median)}</dd></div><div><dt>Rata-rata</dt><dd>{formatRupiah(stats.mean)}</dd></div><div><dt>Kuartil 3</dt><dd>{formatRupiah(stats.q3)}</dd></div><div><dt>Maksimum</dt><dd>{formatRupiah(stats.max)}</dd></div><div><dt>Simpangan baku</dt><dd>{formatRupiah(stats.standardDeviation)}</dd></div></dl></section>

    <section className="chart-grid two"><article className="panel chart-panel"><header className="panel-header"><div><h2>Sebaran harga</h2><p>Harga paling sering berada di sekitar Rp10.000–Rp10.500 dan Rp13.000 per kg.</p></div></header><ChartFrame className="standard-chart" label="Histogram sebaran harga beras medium"><BarChart data={stats.histogram} barCategoryGap={2} margin={{ top: 10, right: 26, bottom: 22, left: 4 }}><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="start" tick={{ fontSize: 12 }} interval={0} ticks={[10_000, 15_000, 20_000, 25_000]} tickFormatter={(value: number) => formatNumber(value)} label={{ value: 'Harga (Rp/kg)', position: 'insideBottom', offset: -12 }} /><YAxis width={56} tick={{ fontSize: 12 }} tickFormatter={(value: number) => formatNumber(value)} /><Tooltip cursor={{ fill: 'var(--primary-soft)', opacity: .5 }} labelFormatter={(value) => `${formatRupiah(Number(value))} sampai di bawah ${formatRupiah(Number(value) + 500)}`} formatter={(value) => [formatNumber(Number(value)), 'Jumlah harga tercatat']} /><Bar dataKey="count" fill="var(--actual)" radius={[3, 3, 0, 0]} {...barMotion()} /></BarChart></ChartFrame></article>
      <article className="panel chart-panel"><header className="panel-header"><div><h2>Tren harga bulanan</h2><p>Rata-rata dan median harga di seluruh wilayah setiap bulan. Puncaknya terjadi pada awal 2024.</p></div></header><ChartFrame className="standard-chart" label="Grafik tren rata-rata dan median harga bulanan"><AreaChart data={stats.monthly} margin={{ top: 10, right: 12, bottom: 4, left: 4 }}><ChartFade id="stat-fade" color="var(--actual)" /><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 12 }} interval={0} ticks={stats.monthly.map((item) => item.month).filter((month) => month.endsWith('-01'))} tickFormatter={(value: string) => value.slice(0, 4)} /><YAxis width={74} tick={{ fontSize: 12 }} domain={monthlyAxis.domain} ticks={monthlyAxis.ticks} tickFormatter={(value: number) => formatRupiah(value)} /><Tooltip labelFormatter={(value) => formatMonth(String(value))} formatter={(value, name) => [`${formatRupiah(Number(value))}/kg`, name === 'mean' ? 'Rata-rata' : 'Median']} /><Area type="monotone" dataKey="mean" stroke="var(--actual)" strokeWidth={2.5} fill="url(#stat-fade)" dot={false} isAnimationActive={false} /><Area type="monotone" dataKey="median" stroke="var(--gold)" strokeDasharray="6 4" strokeWidth={2} fill="none" dot={false} isAnimationActive={false} /></AreaChart></ChartFrame><div className="chart-legend"><span><i className="actual" />Rata-rata</span><span><i className="median" />Median</span></div></article></section>

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Sebaran harga per wilayah</h2><p>Garis menunjukkan harga terendah sampai tertinggi, kotak menunjukkan separuh harga di tengah, dan titik menunjukkan median.</p></div></header><p className="scroll-hint" aria-hidden="true">Geser grafik ke samping untuk melihat seluruhnya →</p><BoxPlotChart /><p className="chart-summary">Harga tertinggi yang jauh di atas wilayah lain ada di Kabupaten Karanganyar, Kudus, dan Klaten. Nilainya tidak dihapus karena belum ada bukti kesalahan pencatatan.</p></section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Kelengkapan dan rentang harga per wilayah</h2><p>Dari {formatNumber(stats.calendarDateCount)} hari dalam periode penelitian, kelengkapan berkisar antara {formatPercent(lowest.completenessPercent)} di {lowest.label} dan {formatPercent(highest.completenessPercent)} di {highest.label}.</p></div></header><ScrollTable label="Kelengkapan data per wilayah" tall><table className="narrow"><thead><tr><th>Kabupaten/kota</th><th className="numeric">Hari tercatat</th><th className="numeric">Hari kosong</th><th className="numeric">Kelengkapan</th><th className="numeric">Terendah (Rp/kg)</th><th className="numeric">Median (Rp/kg)</th><th className="numeric">Tertinggi (Rp/kg)</th></tr></thead><tbody>{byCompleteness.map((item) => <tr key={item.code}><th scope="row">{item.label}</th><td className="numeric">{formatNumber(item.count)}</td><td className="numeric">{formatNumber(item.missing)}</td><td className="numeric">{formatPercent(item.completenessPercent)}</td><td className="numeric">{formatRupiah(item.min)}</td><td className="numeric">{formatRupiah(item.median)}</td><td className="numeric">{formatRupiah(item.max)}</td></tr>)}</tbody></table></ScrollTable></section>
  </div>
}

function BoxPlotChart() {
  const data = datasetStatistics.regionDistributions
  const min = 8_000
  const max = 25_000
  const width = 980
  const labelWidth = 190
  const plotWidth = width - labelWidth - 40
  const rowHeight = 30
  const scale = (value: number) => labelWidth + (value - min) / (max - min) * plotWidth
  return <div className="boxplot-scroll" role="img" aria-label="Boxplot harga untuk 35 kabupaten dan kota" tabIndex={0}><svg viewBox={`0 0 ${width} ${data.length * rowHeight + 38}`}><g className="boxplot-axis"><line x1={labelWidth} x2={width - 40} y1="18" y2="18" />{[10_000, 15_000, 20_000, 25_000].map((value) => <g key={value}><line x1={scale(value)} x2={scale(value)} y1="13" y2={data.length * rowHeight + 30} /><text x={scale(value)} y="11" textAnchor="middle">{formatRupiah(value)}</text></g>)}</g>{data.map((item, index) => { const y = index * rowHeight + 34; return <g key={item.code} className="boxplot-row" style={{ '--delay': `${index * 22}ms` } as CSSProperties}><text x={labelWidth - 10} y={y + 4} textAnchor="end">{item.label}</text><line x1={scale(item.min)} x2={scale(item.max)} y1={y} y2={y} /><line x1={scale(item.min)} x2={scale(item.min)} y1={y - 5} y2={y + 5} /><line x1={scale(item.max)} x2={scale(item.max)} y1={y - 5} y2={y + 5} /><rect x={scale(item.q1)} y={y - 7} width={Math.max(2, scale(item.q3) - scale(item.q1))} height="14" /><circle cx={scale(item.median)} cy={y} r="3.5" /></g>})}</svg></div>
}
