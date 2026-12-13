import { ArrowRight, Equal, Search, ShieldCheck, TriangleAlert, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, Cell, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { PaginationControls } from '../components/PaginationControls'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PageSize, PriceStatus } from '../types/dashboard'
import { average, getPageCount, getStatusCounts, paginateItems, toRegionView } from '../utils/dashboard'
import { formatDate, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const statusOptions: (PriceStatus | 'Semua')[] = ['Semua', 'Di atas HET', 'Sesuai HET', 'Di bawah HET', 'Data tidak tersedia']

export function PriceHetPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const search = params.get('q') ?? ''
  const status = statusOptions.includes(params.get('status') as PriceStatus) ? params.get('status') as PriceStatus : 'Semua'
  const sort = params.get('sort') ?? 'selisih-desc'
  const size = (['10', '20', 'all'].includes(params.get('size') ?? '') ? params.get('size') : '10') as PageSize
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const views = useMemo(() => regions.map((region) => toRegionView(region, period, dashboardMeta.hetEffectiveDate)), [period])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id-ID')
    return views.filter((region) => (!term || `${region.kind} ${region.name}`.toLocaleLowerCase('id-ID').includes(term)) && (status === 'Semua' || region.status === status)).sort((a, b) => {
      if (sort === 'harga-desc') return (b.selectedActual ?? -Infinity) - (a.selectedActual ?? -Infinity)
      if (sort === 'harga-asc') return (a.selectedActual ?? Infinity) - (b.selectedActual ?? Infinity)
      if (sort === 'nama') return `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID')
      return (b.difference ?? -Infinity) - (a.difference ?? -Infinity)
    })
  }, [search, sort, status, views])
  const safePage = Math.min(page, getPageCount(filtered.length, size))
  const paged = paginateItems(filtered, size, safePage)
  const counts = getStatusCounts(views)
  const meanPrice = average(views.map((region) => region.selectedActual))
  const chartData = [...filtered].filter((region) => region.difference !== null).sort((a, b) => Math.abs(b.difference ?? 0) - Math.abs(a.difference ?? 0)).slice(0, 15).map((region) => ({ ...region, label: `${region.kind === 'Kabupaten' ? 'Kab.' : 'Kota'} ${region.name}` }))
  const hetApplicable = views.some((region) => region.selectedHet !== null)

  const update = (changes: Record<string, string | null>, resetPage = false) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); if (resetPage) next.set('page', '1'); return next }, { replace: true })
  const reset = () => setParams({ period })

  useEffect(() => { document.title = `Harga dan HET | ${dashboardMeta.title}` }, [])
  useEffect(() => { if (safePage !== page) update({ page: String(safePage) }) }, [page, safePage])

  return <div className="container page-stack">
    <PageIntro eyebrow="EKSPLORASI DATA" title="Harga Aktual dan HET" description="Analisis posisi harga aktual beras medium terhadap HET Zona I. Status tidak menggunakan nilai prediksi."><span className="period-chip">Cutoff {formatDate(dashboardMeta.latestWorkbookDate)}</span></PageIntro>

    <section className="filter-panel" aria-label="Filter harga dan HET"><label>Periode<select value={period} onChange={(event) => update({ period: event.target.value }, true)}>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><label>Status HET<select value={status} onChange={(event) => update({ status: event.target.value === 'Semua' ? null : event.target.value }, true)}>{statusOptions.map((item) => <option key={item}>{item}</option>)}</select></label><label>Urutkan<select value={sort} onChange={(event) => update({ sort: event.target.value }, true)}><option value="selisih-desc">Selisih HET terbesar</option><option value="harga-desc">Harga tertinggi</option><option value="harga-asc">Harga terendah</option><option value="nama">Nama A–Z</option></select></label><label className="search-field"><span>Cari wilayah</span><div><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => update({ q: event.target.value || null }, true)} placeholder="Contoh: Semarang" /></div></label><button type="button" className="button ghost" onClick={reset}>Reset filter</button></section>

    {!hetApplicable && <section className="notice-panel" role="status"><TriangleAlert /><div><strong>HET belum berlaku pada periode ini</strong><p>Kebijakan yang digunakan mulai berlaku pada {formatDate(dashboardMeta.hetEffectiveDate)}. Status dan selisih HET tidak dihitung untuk observasi sebelum tanggal tersebut.</p></div></section>}

    <section className="metric-grid four" aria-label="KPI harga dan HET"><MetricCard icon={TrendingUp} label="Rata-rata harga aktual" value={<>{formatRupiah(meanPrice)}<small>/kg</small></>} context={`${views.filter((region) => region.selectedActual !== null).length} wilayah valid`} /><MetricCard icon={TriangleAlert} label="Di atas HET" value={hetApplicable ? counts['Di atas HET'] : 'Belum berlaku'} context={hetApplicable ? 'Harga aktual lebih tinggi dari HET' : `Periode ${period}`} tone="warning" /><MetricCard icon={Equal} label="Sesuai HET" value={hetApplicable ? counts['Sesuai HET'] : 'Belum berlaku'} context="Harga aktual sama persis dengan HET" tone="gold" /><MetricCard icon={ShieldCheck} label="Di bawah HET" value={hetApplicable ? counts['Di bawah HET'] : 'Belum berlaku'} context="Harga aktual lebih rendah dari HET" tone="success" /></section>

    <section className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">SELISIH TERHADAP TITIK NOL</span><h2>Selisih Harga Aktual terhadap HET</h2><p>Menampilkan maksimal 15 wilayah dengan selisih absolut terbesar. Nilai positif berada di atas HET; nilai negatif berada di bawah HET.</p></div></header>{chartData.length ? <div className="diverging-chart" role="img" aria-label={`Grafik diverging selisih harga aktual terhadap HET untuk ${chartData.length} wilayah`}><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 30, bottom: 28, left: 18 }}><CartesianGrid strokeDasharray="3 4" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toLocaleString('id-ID')}`} label={{ value: 'Selisih (Rp/kg)', position: 'insideBottom', offset: -16 }} /><YAxis dataKey="label" type="category" width={126} tick={{ fontSize: 12 }} /><ReferenceLine x={0} stroke="var(--het)" strokeWidth={2} /><Tooltip formatter={(value) => [formatSignedRupiah(Number(value)), 'Selisih']} labelFormatter={(_, payload) => payload?.[0]?.payload ? `${payload[0].payload.kind} ${payload[0].payload.name}` : ''} /><Bar dataKey="difference" radius={[3, 3, 3, 3]}>{chartData.map((region) => <Cell key={region.code} fill={region.difference! > 0 ? 'var(--above)' : region.difference === 0 ? 'var(--equal)' : 'var(--below)'} />)}</Bar></BarChart></ResponsiveContainer></div> : <div className="empty-state"><TrendingDown /><h3>Selisih HET belum dapat dihitung</h3><p>Pilih periode saat kebijakan HET sudah berlaku.</p></div>}<p className="chart-summary">Grafik hanya memakai harga aktual. HET tidak diterapkan sebelum tanggal efektif kebijakan.</p></section>

    <section className="panel data-section"><header className="panel-header"><div><span className="eyebrow">DATA LENGKAP</span><h2>Tabel 35 Kabupaten/Kota</h2><p>{filtered.length} dari 35 wilayah sesuai filter.</p></div></header>{filtered.length ? <><div className={`table-wrap ${size === 'all' ? 'all-rows' : ''}`}><table><thead><tr><th>No.</th><th>Kabupaten/kota</th><th className="numeric">Harga Aktual (Rp/kg)</th><th className="numeric">HET (Rp/kg)</th><th className="numeric">Selisih (Rp/kg)</th><th className="numeric">Selisih (%)</th><th className="numeric">UMK (Rp/bulan)</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{paged.map((region, index) => <tr key={region.code}><td>{(safePage - 1) * (size === 'all' ? filtered.length : Number(size)) + index + 1}</td><th scope="row"><span>{region.kind} {region.name}</span><small>Kode BPS {region.code}</small></th><td className="numeric">{formatRupiah(region.selectedActual)}</td><td className="numeric">{region.selectedHet === null && region.selectedActualDate && region.selectedActualDate < dashboardMeta.hetEffectiveDate ? 'Belum berlaku' : formatRupiah(region.selectedHet)}</td><td className="numeric">{formatSignedRupiah(region.difference)}</td><td className="numeric">{formatSignedPercent(region.differencePercent)}</td><td className="numeric">{formatRupiah(region.selectedUmk)}</td><td><StatusBadge status={region.status} /></td><td><Link className="table-action" aria-label={`Lihat detail ${region.kind} ${region.name}`} to={`/wilayah/${region.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Detail<ArrowRight size={15} /></Link></td></tr>)}</tbody></table></div><PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} onSize={(value) => update({ size: value, page: '1' })} /></> : <div className="empty-state"><Search /><h3>Tidak ada kabupaten/kota yang sesuai dengan filter</h3><button type="button" className="button secondary" onClick={reset}>Reset filter</button></div>}</section>
  </div>
}
