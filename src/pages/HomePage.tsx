import { ArrowRight, CalendarDays, ChartNoAxesCombined, CircleDollarSign, MapPinned, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartShell } from '../components/ChartShell'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions } from '../data/dashboardData'
import { countAboveHet, getExtremes, getHetDifference, getStatus, getStatusCounts, rankByPrediction } from '../utils/dashboard'
import { formatDate, formatRupiah, formatSignedRupiah } from '../utils/format'

const extremes = getExtremes(regions)
const aboveHet = countAboveHet(regions)
const statusCounts = getStatusCounts(regions)
const attention = rankByPrediction(regions).filter((region) => getStatus(region.prediksiH1, region.het) !== 'Aman').slice(0, 5)
const extremeData = [...rankByPrediction(regions).slice(0, 5), ...rankByPrediction(regions).slice(-5)].map((region) => ({
  name: `${region.nama}${region.jenis === 'Kota' ? ' (K)' : ''}`,
  prediksi: region.prediksiH1,
}))
const distribution = [
  { name: 'Aman', value: statusCounts.Aman, color: '#31658A' },
  { name: 'Waspada', value: statusCounts.Waspada, color: '#D48A22' },
  { name: 'Perlu Intervensi', value: statusCounts['Perlu Intervensi'], color: '#C5534A' },
]

export function HomePage() {
  const kpis = [
    { label: 'Tanggal prediksi', value: formatDate(dashboardMeta.predictionDate), note: 'H+1', icon: CalendarDays },
    { label: 'Prediksi tertinggi', value: formatRupiah(extremes.highest?.prediksiH1 ?? null), note: extremes.highest ? `${extremes.highest.jenis} ${extremes.highest.nama}` : '—', icon: ChartNoAxesCombined },
    { label: 'Prediksi terendah', value: formatRupiah(extremes.lowest?.prediksiH1 ?? null), note: extremes.lowest ? `${extremes.lowest.jenis} ${extremes.lowest.nama}` : '—', icon: CircleDollarSign },
    { label: 'Melampaui HET', value: `${aboveHet} wilayah`, note: `dari ${regions.length} wilayah`, icon: Scale },
    { label: 'Model prediksi', value: dashboardMeta.model, note: 'Konfigurasi evaluasi terbaik', icon: MapPinned },
  ]
  return (
    <div className="container page-stack home-page">
      <section className="hero">
        <div className="hero-content">
          <span className="date-badge"><CalendarDays size={16} /> Aktual {formatDate(dashboardMeta.actualDate)} · Prediksi {formatDate(dashboardMeta.predictionDate)}</span>
          <p className="eyebrow">Dukungan analisis pangan Jawa Tengah</p>
          <h1>Prediksi harga beras medium, lebih mudah dibaca dan ditindaklanjuti.</h1>
          <p>Ringkasan H+1 untuk 35 kabupaten/kota, dibandingkan dengan HET Zona I dan konteks UMK wilayah.</p>
          <div className="hero-actions">
            <Link className="button primary" to="/prediksi">Jelajahi prediksi <ArrowRight size={18} /></Link>
            <Link className="button secondary" to="/analisis">Lihat analisis HET dan UMK</Link>
          </div>
        </div>
        <aside className="hero-aside" aria-label="Ringkasan kebijakan">
          <div className="rice-pattern" aria-hidden="true">⌇⌇⌇</div>
          <span>Ambang kebijakan</span><strong>{formatRupiah(dashboardMeta.het)}<small>/kg</small></strong><p>{dashboardMeta.hetZone} · berlaku sejak {formatDate(dashboardMeta.hetEffectiveDate)}</p>
        </aside>
      </section>

      <section className="kpi-grid" aria-label="Indikator utama">
        {kpis.map(({ label, value, note, icon: Icon }) => <article className="kpi-card" key={label}><span className="kpi-icon"><Icon size={20} /></span><p>{label}</p><strong>{value}</strong><small>{note}</small></article>)}
      </section>

      <div className="dashboard-grid">
        <ChartShell title="Wilayah harga ekstrem" description="Lima prediksi tertinggi dan lima terendah." summary={`${extremes.highest?.nama} tertinggi pada ${formatRupiah(extremes.highest?.prediksiH1 ?? null)}; ${extremes.lowest?.nama} terendah pada ${formatRupiah(extremes.lowest?.prediksiH1 ?? null)}.`} className="span-2">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={extremeData} margin={{ top: 10, right: 8, left: 0, bottom: 32 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" angle={-25} textAnchor="end" height={64} fontSize={11} /><YAxis domain={[12000, 15000]} tickFormatter={(value: number) => `${value / 1000}rb`} fontSize={11} /><Tooltip formatter={(value) => [formatRupiah(typeof value === 'number' ? value : null), 'Prediksi']} /><ReferenceLine y={dashboardMeta.het} stroke="var(--danger)" strokeDasharray="6 4" label={{ value: 'HET', fill: 'var(--danger)', fontSize: 11 }} /><Bar dataKey="prediksi" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer>
        </ChartShell>
        <ChartShell title="Distribusi status" description="Posisi prediksi terhadap HET Zona I." summary={`${statusCounts.Aman} Aman, ${statusCounts.Waspada} Waspada, dan ${statusCounts['Perlu Intervensi']} Perlu Intervensi.`}>
          <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={3} isAnimationActive={false}>{distribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value) => [`${typeof value === 'number' ? value : 0} wilayah`, 'Jumlah']} /><Legend verticalAlign="bottom" height={34} iconType="circle" /></PieChart></ResponsiveContainer>
        </ChartShell>
      </div>

      <section className="panel attention-panel">
        <header className="panel-header"><div><span className="eyebrow">Prioritas pantauan</span><h2>Wilayah yang memerlukan perhatian</h2><p>Diurutkan dari prediksi harga tertinggi.</p></div><Link className="text-link" to="/prediksi">Lihat semua <ArrowRight size={16} /></Link></header>
        <div className="attention-list">{attention.map((region, index) => { const diff = getHetDifference(region.prediksiH1, region.het); return <article key={region.id}><span className="rank">{index + 1}</span><div><strong>{region.jenis} {region.nama}</strong><small>{formatSignedRupiah(diff.nominal)} dari HET</small></div><strong className="numeric">{formatRupiah(region.prediksiH1)}</strong><StatusBadge status={getStatus(region.prediksiH1, region.het)} /></article> })}</div>
      </section>
    </div>
  )
}
