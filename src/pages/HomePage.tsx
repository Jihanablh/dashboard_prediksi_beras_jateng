import { ArrowRight, CalendarDays, ChartNoAxesCombined, CircleDollarSign, Database, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartShell } from '../components/ChartShell'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions, workbookAudit } from '../data/dashboardData'
import { countAboveHet, getExtremes, getHetDifference, getStatus, rankByActual } from '../utils/dashboard'
import { formatDate, formatNumber, formatRupiah, formatSignedRupiah } from '../utils/format'

const extremes = getExtremes(regions)
const aboveHet = countAboveHet(regions)
const attention = rankByActual(regions).slice(0, 5)
const extremeData = [...rankByActual(regions).slice(0, 5), ...rankByActual(regions).slice(-5)].map((region) => ({ name: `${region.name}${region.kind === 'Kota' ? ' (K)' : ''}`, aktual: region.actualPrice }))

export function HomePage() {
  const kpis = [
    { label: 'Periode workbook', value: `${formatDate(workbookAudit.periodStart)}–${formatDate(workbookAudit.periodEnd)}`, note: `${formatNumber(workbookAudit.dateCount)} tanggal unik`, icon: CalendarDays },
    { label: 'Harga aktual tertinggi', value: formatRupiah(extremes.highest?.actualPrice ?? null), note: extremes.highest ? `${extremes.highest.kind} ${extremes.highest.name}` : 'Tidak tersedia', icon: ChartNoAxesCombined },
    { label: 'Harga aktual terendah', value: formatRupiah(extremes.lowest?.actualPrice ?? null), note: extremes.lowest ? `${extremes.lowest.kind} ${extremes.lowest.name}` : 'Tidak tersedia', icon: CircleDollarSign },
    { label: 'Di atas HET', value: `${aboveHet} wilayah`, note: `dari ${regions.length} harga terbaru`, icon: Scale },
    { label: 'Observasi valid', value: formatNumber(workbookAudit.recordCount), note: '0 harga hilang pada baris data', icon: Database },
  ]
  return <div className="container page-stack home-page">
    <section className="hero"><div className="hero-content"><span className="date-badge"><CalendarDays size={17} /> Data hingga {formatDate(workbookAudit.periodEnd)}</span><p className="eyebrow">Data harga beras medium Jawa Tengah</p><h1>Harga aktual yang dapat ditelusuri, tanpa angka rekaan.</h1><p>Ringkasan 35 kabupaten/kota dari workbook Panel Harga Pangan. Prediksi H+1 ditandai tidak tersedia sampai hasil model tervalidasi ada.</p><div className="hero-actions"><Link className="button primary" to="/prediksi">Jelajahi harga wilayah <ArrowRight size={18} /></Link><Link className="button secondary" to="/analisis">Lihat analisis HET</Link></div></div><aside className="hero-aside" aria-label="Ringkasan kebijakan"><span>HET beras medium · {dashboardMeta.hetZone}</span><strong>{formatRupiah(dashboardMeta.het)}<small>/kg</small></strong><p>Berlaku sejak {formatDate(dashboardMeta.hetEffectiveDate)}. HET berasal dari konfigurasi kebijakan, bukan sheet workbook yang kosong.</p></aside></section>
    <aside className="data-notice"><strong>Ketersediaan data:</strong><span>workbook memuat harga aktual, metadata, dan pasar pantauan; tidak memuat prediksi, UMK, atau metrik evaluasi model.</span></aside>
    <section className="kpi-grid" aria-label="Indikator utama">{kpis.map(({ label, value, note, icon: Icon }) => <article className="kpi-card" key={label}><span className="kpi-icon"><Icon size={21} /></span><p>{label}</p><strong>{value}</strong><small>{note}</small></article>)}</section>
    <div className="dashboard-grid"><ChartShell title="Harga aktual ekstrem" description="Lima harga terbaru tertinggi dan lima terendah; tanggal dapat berbeda per wilayah." summary={`${extremes.highest?.name} tertinggi pada ${formatRupiah(extremes.highest?.actualPrice ?? null)}; ${extremes.lowest?.name} terendah pada ${formatRupiah(extremes.lowest?.actualPrice ?? null)}.`} className="span-2"><ResponsiveContainer width="100%" height="100%"><BarChart data={extremeData} margin={{ top: 10, right: 8, left: 0, bottom: 38 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" angle={-25} textAnchor="end" height={72} /><YAxis domain={['dataMin - 500', 'dataMax + 500']} tickFormatter={(value: number) => `${value / 1000}rb`} /><Tooltip formatter={(value) => [formatRupiah(typeof value === 'number' ? value : null), 'Harga aktual']} /><ReferenceLine y={dashboardMeta.het} stroke="var(--danger)" strokeDasharray="6 4" label={{ value: 'HET', fill: 'var(--danger)' }} /><Bar dataKey="aktual" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></ChartShell></div>
    <section className="panel attention-panel"><header className="panel-header"><div><span className="eyebrow">Pantauan harga terbaru</span><h2>Wilayah dengan harga aktual tertinggi</h2><p>Gunakan tanggal per wilayah sebelum membandingkan.</p></div><Link className="text-link" to="/prediksi">Lihat semua <ArrowRight size={17} /></Link></header><div className="attention-list">{attention.map((region, index) => { const diff = getHetDifference(region.actualPrice, region.het); return <article key={region.id}><span className="rank">{index + 1}</span><div><strong>{region.kind} {region.name}</strong><small>{region.actualDate ? formatDate(region.actualDate) : 'Tanggal tidak tersedia'} · {formatSignedRupiah(diff.nominal)} dari HET</small></div><strong>{formatRupiah(region.actualPrice)}</strong><StatusBadge status={getStatus(region.actualPrice, region.het)} /></article> })}</div></section>
  </div>
}
