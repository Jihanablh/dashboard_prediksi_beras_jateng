import { ArrowRight, CalendarClock, CircleHelp, Search, Sparkles, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { PaginationControls } from '../components/PaginationControls'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions, workbookAudit } from '../data/dashboardData'
import { evaluationDataset } from '../data/evaluationData'
import type { PageSize } from '../types/dashboard'
import { getPageCount, paginateItems, toPredictionView } from '../utils/dashboard'
import { formatAxisRupiah, formatDate, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

export function PredictionPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const search = params.get('q') ?? ''
  const availability = params.get('ketersediaan') ?? 'Semua'
  const sort = params.get('sort') ?? 'prediksi-desc'
  const size = (['10', '20', 'all'].includes(params.get('size') ?? '') ? params.get('size') : '10') as PageSize
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const data = useMemo(() => regions.map((region) => toPredictionView(region, dashboardMeta.hetEffectiveDate)), [])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id-ID')
    return data.filter((region) => (!term || `${region.kind} ${region.name}`.toLocaleLowerCase('id-ID').includes(term)) && (availability === 'Semua' || (availability === 'Tersedia' ? region.prediction !== null : region.prediction === null))).sort((a, b) => {
      if (sort === 'prediksi-asc') return (a.prediction ?? Infinity) - (b.prediction ?? Infinity)
      if (sort === 'perubahan-desc') return (b.nominalChange ?? -Infinity) - (a.nominalChange ?? -Infinity)
      if (sort === 'nama') return `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID')
      return (b.prediction ?? -Infinity) - (a.prediction ?? -Infinity)
    })
  }, [availability, data, search, sort])
  const safePage = Math.min(page, getPageCount(filtered.length, size))
  const visible = paginateItems(filtered, size, safePage)
  const available = data.filter((region) => region.prediction !== null)
  const rising = available.filter((region) => (region.nominalChange ?? 0) > 0).length
  const falling = available.filter((region) => (region.nominalChange ?? 0) < 0).length
  const chartData = [...available].sort((a, b) => (b.prediction ?? 0) - (a.prediction ?? 0)).slice(0, 12).map((region) => ({ ...region, label: `${region.kind === 'Kabupaten' ? 'Kab.' : 'Kota'} ${region.name}` }))
  const update = (changes: Record<string, string | null>, resetPage = false) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); if (resetPage) next.set('page', '1'); return next }, { replace: true })
  const reset = () => setParams({})

  useEffect(() => { document.title = `Prediksi H+1 | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack prediction-page">
    <PageIntro eyebrow="HASIL PREDIKSI PENELITIAN" title="Prediksi Harga H+1" description="Model memprediksi harga beras medium untuk tanggal target yang tersimpan pada keluaran penelitian. Hasil ini bukan kepastian harga."><span className="period-chip">Target {workbookAudit.prediction.targetDate ? formatDate(workbookAudit.prediction.targetDate) : 'belum tersedia'}</span></PageIntro>
    <section className="prediction-context"><div><CalendarClock /><span>Data terakhir yang digunakan</span><strong>{formatDate(dashboardMeta.latestWorkbookDate)}</strong></div><div><Sparkles /><span>Model prediksi</span><strong>{evaluationDataset.model.name}</strong></div><div><CircleHelp /><span>Ketersediaan</span><strong>{workbookAudit.prediction.availableCount} tersedia · {workbookAudit.prediction.missingCount} belum tersedia</strong></div></section>
    <section className="coverage-panel panel" aria-label="Cakupan prediksi 25 dari 35 wilayah"><div className="coverage-copy"><span className="eyebrow">CAKUPAN FILE PREDIKSI</span><strong>25/35</strong><p>Prediksi tersedia untuk 25 dari 35 kabupaten/kota. Sepuluh wilayah lainnya memang tidak memiliki nilai numerik pada file sumber; kondisi ini ditampilkan apa adanya dan tidak menunjukkan kualitas wilayah.</p></div><div className="coverage-visual" role="img" aria-label="25 wilayah tersedia dan 10 wilayah belum tersedia">{data.map((region) => <i key={region.code} className={region.prediction === null ? 'missing' : 'available'} title={`${region.kind} ${region.name}: ${region.predictionAvailability}`} />)}</div></section>
    <section className="metric-grid three"><MetricCard icon={Sparkles} label="Prediksi tersedia" value={`${available.length} wilayah`} context="Nilai numerik pada file prediksi" /><MetricCard icon={TrendingUp} label="Diprediksi meningkat" value={`${rising} wilayah`} context="Dibanding harga aktual terakhir" tone="warning" /><MetricCard icon={TrendingDown} label="Diprediksi menurun" value={`${falling} wilayah`} context="Dibanding harga aktual terakhir" tone="success" /></section>
    <section className="filter-panel"><label>Ketersediaan<select value={availability} onChange={(event) => update({ ketersediaan: event.target.value === 'Semua' ? null : event.target.value }, true)}><option>Semua</option><option>Tersedia</option><option>Belum tersedia</option></select></label><label>Urutkan<select value={sort} onChange={(event) => update({ sort: event.target.value }, true)}><option value="prediksi-desc">Prediksi tertinggi</option><option value="prediksi-asc">Prediksi terendah</option><option value="perubahan-desc">Kenaikan terbesar</option><option value="nama">Nama A–Z</option></select></label><label className="search-field"><span>Cari wilayah</span><div><Search size={18} /><input type="search" value={search} onChange={(event) => update({ q: event.target.value || null }, true)} placeholder="Cari kabupaten/kota" /></div></label><button className="button ghost" type="button" onClick={reset}>Reset filter</button></section>

    <section className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">12 PREDIKSI TERTINGGI</span><h2>Perbandingan Harga Aktual dan Prediksi H+1</h2><p>Grafik hanya menampilkan wilayah dengan nilai prediksi numerik. Tooltip menampilkan nilai lengkap.</p></div></header><div className="prediction-chart" role="img" aria-label="Perbandingan harga aktual dan prediksi H+1"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 12, right: 22, bottom: 66, left: 24 }}><CartesianGrid strokeDasharray="3 4" vertical={false} /><XAxis dataKey="label" angle={-32} textAnchor="end" interval={0} height={88} /><YAxis domain={['dataMin - 500', 'dataMax + 500']} tickFormatter={formatAxisRupiah} width={88} /><Tooltip formatter={(value, name) => [`${formatRupiah(Number(value))}/kg`, name === 'latestActual' ? 'Harga aktual' : 'Prediksi H+1']} /><Bar dataKey="latestActual" fill="var(--actual)" radius={[3, 3, 0, 0]} /><Bar dataKey="prediction" fill="var(--gold)" radius={[3, 3, 0, 0]}>{chartData.map((region) => <Cell key={region.code} />)}</Bar></BarChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="actual" />Harga aktual</span><span><i className="prediction" />Prediksi H+1</span></div></section>

    <section className="panel data-section">
      <header className="panel-header"><div><span className="eyebrow">35 KABUPATEN/KOTA</span><h2>Tabel Hasil Prediksi</h2><p>{filtered.length} wilayah sesuai filter. Nilai kosong tidak diganti dengan angka.</p></div></header>
      {visible.length ? <>
        <div className={`table-wrap ${size === 'all' ? 'all-rows' : ''}`}><table><thead><tr><th>No.</th><th>Kabupaten/kota</th><th className="numeric">Harga Aktual (Rp/kg)</th><th className="numeric">Prediksi H+1 (Rp/kg)</th><th className="numeric">Selisih (Rp/kg)</th><th className="numeric">Perubahan (%)</th><th className="numeric">HET (Rp/kg)</th><th>Status prediksi terhadap HET</th><th>Aksi</th></tr></thead><tbody>{visible.map((region, index) => <tr key={region.code}><td>{(safePage - 1) * (size === 'all' ? filtered.length : Number(size)) + index + 1}</td><th scope="row">{region.kind} {region.name}<small>Kode BPS {region.code}</small></th><td className="numeric">{formatRupiah(region.latestActual)}</td><td className="numeric">{region.prediction === null ? 'Prediksi belum tersedia' : formatRupiah(region.prediction)}</td><td className="numeric">{region.prediction === null ? '—' : formatSignedRupiah(region.nominalChange)}</td><td className="numeric">{region.prediction === null ? '—' : formatSignedPercent(region.percentChange)}</td><td className="numeric">{formatRupiah(region.predictionHet)}</td><td>{region.prediction === null ? <span className="availability-badge">Prediksi belum tersedia</span> : <StatusBadge status={region.predictionHetStatus} />}</td><td><Link className="table-action" aria-label={`Lihat prediksi ${region.kind} ${region.name}`} to={`/wilayah/${region.code}?tab=prediksi`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Lihat prediksi<ArrowRight size={15} /></Link></td></tr>)}</tbody></table></div>
        <PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} onSize={(value) => update({ size: value, page: '1' })} />
      </> : <div className="empty-state"><Search /><h3>Tidak ada wilayah yang sesuai dengan filter</h3><button className="button secondary" type="button" onClick={reset}>Reset filter</button></div>}
    </section>
  </div>
}
