import { AlertTriangle, CheckCircle2, Scale, Siren } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { PageIntro } from '../components/PageIntro'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions } from '../data/dashboardData'
import { getHetDifference, getStatus, getStatusCounts, rankByUmk } from '../utils/dashboard'
import { formatDate, formatPercent, formatRupiah, formatSignedRupiah } from '../utils/format'

const statusCounts = getStatusCounts(regions)
const differenceData = regions.map((region) => ({ name: `${region.nama}${region.jenis === 'Kota' ? ' (K)' : ''}`, difference: getHetDifference(region.prediksiH1, region.het).nominal ?? 0, status: getStatus(region.prediksiH1, region.het) })).sort((a, b) => b.difference - a.difference)
const aboveHet = regions.map((region) => ({ region, ...getHetDifference(region.prediksiH1, region.het) })).filter((item) => (item.nominal ?? 0) > 0).sort((a, b) => (b.nominal ?? 0) - (a.nominal ?? 0))
const umkData = rankByUmk(regions).map((region, index) => ({ name: `${region.nama}${region.jenis === 'Kota' ? ' (K)' : ''}`, value: region.umk[2026], rank: index + 1 }))
const scatterData = regions.map((region) => ({ name: `${region.jenis} ${region.nama}`, umk: region.umk[2026], prediksi: region.prediksiH1 ?? 0, status: getStatus(region.prediksiH1, region.het) }))
const statusColor = (status: string) => status === 'Aman' ? '#31658A' : status === 'Waspada' ? '#D48A22' : '#C5534A'

interface ScatterTooltipProps { active?: boolean; payload?: ReadonlyArray<{ payload?: { name: string; umk: number; prediksi: number; status: string } }> }

function ScatterTooltip({ active, payload }: ScatterTooltipProps) {
  const data = payload?.[0]?.payload
  if (!active || !data) return null
  return <div className="chart-tooltip"><strong>{data.name}</strong><span>UMK: {formatRupiah(data.umk)}</span><span>Prediksi: {formatRupiah(data.prediksi)}/kg</span><span>Status: {data.status}</span></div>
}

export function AnalysisPage() {
  const cards = [
    { label: 'Aman', value: statusCounts.Aman, icon: CheckCircle2 },
    { label: 'Waspada', value: statusCounts.Waspada, icon: AlertTriangle },
    { label: 'Perlu Intervensi', value: statusCounts['Perlu Intervensi'], icon: Siren },
  ]
  return (
    <div className="container page-stack analysis-page">
      <PageIntro eyebrow="Konteks kebijakan dan ekonomi" title="Analisis HET dan UMK" description="Perbandingan deskriptif prediksi harga dengan ambang HET serta konteks UMK kabupaten/kota." />
      <aside className="analysis-disclaimer"><AlertTriangle size={20} /><p><strong>Catatan interpretasi.</strong> Perbandingan UMK dan harga bersifat deskriptif. Kedekatan atau pola pada visualisasi tidak membuktikan hubungan kausal.</p></aside>
      <section className="policy-grid">
        <article className="het-card"><span className="het-icon"><Scale size={26} /></span><div><span>HET beras medium</span><strong>{formatRupiah(dashboardMeta.het)}<small>/kg</small></strong><p>{dashboardMeta.hetZone}</p></div><dl><div><dt>Dasar</dt><dd>{dashboardMeta.hetBasis}</dd></div><div><dt>Berlaku sejak</dt><dd>{formatDate(dashboardMeta.hetEffectiveDate)}</dd></div></dl></article>
        <div className="status-count-grid">{cards.map(({ label, value, icon: Icon }) => <article key={label} className={`count-card count-${label.toLowerCase().replaceAll(' ', '-')}`}><Icon size={21} /><strong>{value}</strong><span>{label}</span><small>wilayah</small></article>)}</div>
      </section>
      <section className="panel chart-panel"><header className="panel-header"><div><h2>Selisih prediksi terhadap HET</h2><p>Nilai positif berada di atas HET; nilai negatif berada di bawah HET.</p></div></header><div className="scroll-chart difference-chart" aria-hidden="true"><ResponsiveContainer width="100%" height={980}><BarChart data={differenceData} layout="vertical" margin={{ left: 16, right: 24 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value >= 0 ? '+' : ''}${value}`} /><YAxis dataKey="name" type="category" width={110} fontSize={10} interval={0} /><ReferenceLine x={0} stroke="var(--text)" strokeWidth={1.5} /><Tooltip formatter={(value) => [formatSignedRupiah(typeof value === 'number' ? value : null), 'Selisih']} /><Bar dataKey="difference" radius={[0, 3, 3, 0]} isAnimationActive={false}>{differenceData.map((entry) => <Cell key={entry.name} fill={entry.difference > 0 ? statusColor(entry.status) : '#31658A'} />)}</Bar></BarChart></ResponsiveContainer></div><p className="sr-only">Grafik batang divergen menampilkan selisih seluruh 35 wilayah terhadap garis nol HET.</p></section>
      <section className="panel"><header className="panel-header"><div><h2>Wilayah di atas HET</h2><p>Diurutkan berdasarkan selisih nominal terbesar.</p></div><span className="counter-pill">{aboveHet.length} wilayah</span></header><div className="above-list">{aboveHet.map(({ region, nominal, percent }, index) => <article key={region.id}><span className="rank">{index + 1}</span><div><strong>{region.jenis} {region.nama}</strong><small>Prediksi {formatRupiah(region.prediksiH1)}/kg</small></div><span className="numeric">{formatSignedRupiah(nominal)}<small>{formatPercent(percent)}</small></span><StatusBadge status={getStatus(region.prediksiH1, region.het)} /></article>)}</div></section>
      <section className="panel chart-panel"><header className="panel-header"><div><h2>Ranking UMK 2026</h2><p>Seluruh 35 wilayah, dari UMK tertinggi hingga terendah.</p></div></header><div className="scroll-chart umk-chart" aria-hidden="true"><ResponsiveContainer width="100%" height={980}><BarChart data={umkData} layout="vertical" margin={{ left: 16, right: 32 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}jt`} /><YAxis type="category" dataKey="name" width={110} fontSize={10} interval={0} /><Tooltip formatter={(value) => [formatRupiah(typeof value === 'number' ? value : null), 'UMK 2026']} /><Bar dataKey="value" fill="var(--blue)" radius={[0, 4, 4, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div><p className="sr-only">Grafik menampilkan ranking UMK 2026 seluruh 35 wilayah.</p></section>
      <section className="panel chart-panel"><header className="panel-header"><div><h2>UMK dan prediksi harga</h2><p>Setiap titik mewakili satu kabupaten/kota.</p></div></header><div className="scatter-chart" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 18, right: 24, bottom: 18, left: 12 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" dataKey="umk" name="UMK" tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}jt`} label={{ value: 'UMK 2026', position: 'insideBottom', offset: -12 }} /><YAxis type="number" dataKey="prediksi" name="Prediksi" domain={[13000, 14600]} tickFormatter={(value: number) => `${value / 1000}rb`} label={{ value: 'Prediksi (Rp/kg)', angle: -90, position: 'insideLeft' }} /><ZAxis range={[80, 80]} /><Tooltip content={<ScatterTooltip />} /><Scatter data={scatterData} isAnimationActive={false}>{scatterData.map((entry) => <Cell key={entry.name} fill={statusColor(entry.status)} />)}</Scatter></ScatterChart></ResponsiveContainer></div><p className="sr-only">Diagram pencar membandingkan UMK 2026 pada sumbu horizontal dengan prediksi harga pada sumbu vertikal.</p><aside className="chart-footnote">Visualisasi ini hanya menunjukkan pola deskriptif dan tidak menyatakan bahwa UMK menyebabkan perubahan harga beras.</aside></section>
    </div>
  )
}
