import { AlertTriangle, CheckCircle2, Scale } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageIntro } from '../components/PageIntro'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions } from '../data/dashboardData'
import { getHetDifference, getStatus, getStatusCounts } from '../utils/dashboard'
import { formatDate, formatPercent, formatRupiah, formatSignedRupiah } from '../utils/format'

const statusCounts = getStatusCounts(regions)
const differenceData = regions.map((region) => ({ name: `${region.name}${region.kind === 'Kota' ? ' (K)' : ''}`, difference: getHetDifference(region.actualPrice, region.het).nominal ?? 0, status: getStatus(region.actualPrice, region.het) })).sort((a, b) => b.difference - a.difference)
const aboveHet = regions.map((region) => ({ region, ...getHetDifference(region.actualPrice, region.het) })).filter((item) => (item.nominal ?? 0) > 0).sort((a, b) => (b.nominal ?? 0) - (a.nominal ?? 0))

export function AnalysisPage() {
  const cards = [
    { label: 'Di bawah/setara HET', value: statusCounts['Di Bawah/Setara HET'], icon: CheckCircle2, className: 'count-safe' },
    { label: 'Di atas HET', value: statusCounts['Di Atas HET'], icon: AlertTriangle, className: 'count-alert' },
  ]
  return <div className="container page-stack analysis-page">
    <PageIntro eyebrow="Konteks kebijakan" title="Analisis HET" description="Perbandingan harga aktual terbaru setiap wilayah dengan HET beras medium Zona I. Tanggal observasi terbaru dapat berbeda antardaerah." />
    <aside className="analysis-disclaimer"><AlertTriangle size={22} /><p><strong>Catatan interpretasi.</strong> Status menunjukkan posisi harga aktual terhadap HET, bukan prediksi risiko atau rekomendasi intervensi. UMK tidak tersedia dalam workbook sehingga tidak divisualisasikan.</p></aside>
    <section className="policy-grid"><article className="het-card"><span className="het-icon"><Scale size={28} /></span><div><span>HET beras medium</span><strong>{formatRupiah(dashboardMeta.het)}<small>/kg</small></strong><p>{dashboardMeta.hetZone}</p></div><dl><div><dt>Dasar</dt><dd>{dashboardMeta.hetBasis}</dd></div><div><dt>Berlaku sejak</dt><dd>{formatDate(dashboardMeta.hetEffectiveDate)}</dd></div></dl></article><div className="status-count-grid compact">{cards.map(({ label, value, icon: Icon, className }) => <article key={label} className={`count-card ${className}`}><Icon size={22} /><strong>{value}</strong><span>{label}</span><small>wilayah</small></article>)}</div></section>
    <section className="panel chart-panel"><header className="panel-header"><div><h2>Selisih harga aktual terhadap HET</h2><p>Nilai positif di atas HET; nilai negatif di bawah HET. Semua nilai memakai Rp/kg.</p></div></header><div className="scroll-chart difference-chart" aria-hidden="true"><ResponsiveContainer width="100%" height={980}><BarChart data={differenceData} layout="vertical" margin={{ left: 18, right: 24 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value >= 0 ? '+' : ''}${value}`} /><YAxis dataKey="name" type="category" width={120} interval={0} /><ReferenceLine x={0} stroke="var(--text)" /><Tooltip formatter={(value) => [formatSignedRupiah(typeof value === 'number' ? value : null), 'Selisih']} /><Bar dataKey="difference" radius={[0, 3, 3, 0]} isAnimationActive={false}>{differenceData.map((entry) => <Cell key={entry.name} fill={entry.difference > 0 ? 'var(--danger)' : 'var(--blue)'} />)}</Bar></BarChart></ResponsiveContainer></div><p className="chart-summary">Ringkasan: {statusCounts['Di Atas HET']} wilayah di atas HET dan {statusCounts['Di Bawah/Setara HET']} wilayah di bawah atau setara HET.</p></section>
    <section className="panel"><header className="panel-header list-header"><div><h2>Wilayah di atas HET</h2><p>Diurutkan berdasarkan selisih nominal terbesar.</p></div><span className="counter-pill">{aboveHet.length} wilayah</span></header>{aboveHet.length ? <div className="above-list">{aboveHet.map(({ region, nominal, percent }, index) => <article key={region.id}><span className="rank">{index + 1}</span><div><strong>{region.kind} {region.name}</strong><small>Aktual {formatRupiah(region.actualPrice)}/kg · {region.actualDate ? formatDate(region.actualDate) : 'tanggal tidak tersedia'}</small></div><span className="numeric">{formatSignedRupiah(nominal)}<small>{formatPercent(percent)}</small></span><StatusBadge status={getStatus(region.actualPrice, region.het)} /></article>)}</div> : <div className="empty-state"><CheckCircle2 size={34} /><h3>Tidak ada harga di atas HET</h3></div>}</section>
  </div>
}
