import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, BarChart3, CalendarDays, CheckCircle2, CircleDollarSign, Database, MapPinned, RotateCcw, Search, SlidersHorizontal, WalletCards } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions, workbookAudit } from '../data/dashboardData'
import type { AnalysisTab, DashboardState, PageSize, PriceStatus, RegionKind, RegionView, SortOption } from '../types/dashboard'
import { average, filterAndSortRegions, getStatusCounts, median, paginate, toRegionView } from '../utils/dashboard'
import { formatDate, formatNumber, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const RegionMap = lazy(() => import('../components/RegionMap').then((module) => ({ default: module.RegionMap })))
const defaultState: DashboardState = { period: periods[0] ?? '', search: '', status: 'Semua', jenis: 'Semua', sort: 'selisih-terbesar', tab: 'grafik', size: '10', page: 1 }
const statuses: readonly (PriceStatus | 'Semua')[] = ['Semua', 'Di atas HET', 'Sesuai HET', 'Di bawah HET', 'Data tidak tersedia']
const kinds: readonly (RegionKind | 'Semua')[] = ['Semua', 'Kabupaten', 'Kota']
const sorts: readonly { value: SortOption; label: string }[] = [
  { value: 'selisih-terbesar', label: 'Selisih HET terbesar' }, { value: 'harga-tertinggi', label: 'Harga tertinggi' },
  { value: 'harga-terendah', label: 'Harga terendah' }, { value: 'nama-az', label: 'Nama A–Z' }, { value: 'nama-za', label: 'Nama Z–A' },
  { value: 'umk-tertinggi', label: 'UMK tertinggi' }, { value: 'umk-terendah', label: 'UMK terendah' },
]
const statusColors: Record<PriceStatus, string> = { 'Di atas HET': '#B42318', 'Sesuai HET': '#B54708', 'Di bawah HET': '#067647', 'Data tidak tersedia': '#344054' }
const regionLabel = (region: RegionView) => `${region.kind} ${region.name}`

const readState = (params: URLSearchParams): DashboardState => {
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : defaultState.period
  const status = statuses.includes(params.get('status') as PriceStatus) ? params.get('status') as PriceStatus : 'Semua'
  const jenis = kinds.includes(params.get('jenis') as RegionKind) ? params.get('jenis') as RegionKind : 'Semua'
  const sort = sorts.some((option) => option.value === params.get('sort')) ? params.get('sort') as SortOption : defaultState.sort
  const tab: AnalysisTab = params.get('tab') === 'tabel' ? 'tabel' : 'grafik'
  const size: PageSize = ['10', '20', 'all'].includes(params.get('size') ?? '') ? params.get('size') as PageSize : '10'
  const parsedPage = Number(params.get('page'))
  return { period, search: params.get('q') ?? '', status, jenis, sort, tab, size, page: Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1 }
}

function CompleteTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: RegionView }> }) {
  const region = payload?.[0]?.payload
  if (!active || !region) return null
  return <div className="chart-tooltip complete-tooltip"><strong>{regionLabel(region)}</strong><span>Harga aktual: {region.selectedActual === null ? 'Data tidak tersedia' : `${formatRupiah(region.selectedActual)}/kg`}</span><span>HET: {region.selectedHet === null ? 'Data tidak tersedia' : `${formatRupiah(region.selectedHet)}/kg`}</span><span>Selisih: {formatSignedRupiah(region.difference)} ({formatSignedPercent(region.differencePercent)})</span><span>UMK: {region.selectedUmk === null ? 'Data tidak tersedia' : `${formatRupiah(region.selectedUmk)}/bulan`}</span><span>Status: {region.status}</span></div>
}

export function HomePage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const state = useMemo(() => readState(params), [params])
  const views = useMemo(() => regions.map((region) => toRegionView(region, state.period, dashboardMeta.hetEffectiveDate)), [state.period])
  const filtered = useMemo(() => filterAndSortRegions(views, state), [state, views])
  const pageSize = state.size === 'all' ? Math.max(filtered.length, 1) : Number(state.size)
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const activePage = Math.min(state.page, pageCount)
  const visible = paginate(filtered, state.size, activePage)
  const globalCounts = getStatusCounts(views)
  const activeHet = views.some((region) => region.selectedHet !== null) ? dashboardMeta.het : null
  const meanActual = average(views.map((region) => region.selectedActual))
  const medianActual = median(views.map((region) => region.selectedActual))
  const medianUmk = median(views.map((region) => region.selectedUmk))
  const rankedPrice = [...views].filter((region) => region.selectedActual !== null).sort((a, b) => (b.selectedActual ?? 0) - (a.selectedActual ?? 0))
  const highest = rankedPrice[0] ?? null
  const lowest = rankedPrice.at(-1) ?? null
  const largestDifference = [...views].filter((region) => region.difference !== null).sort((a, b) => Math.abs(b.difference ?? 0) - Math.abs(a.difference ?? 0))[0] ?? null
  const actualDates = views.map((region) => region.selectedActualDate).filter((value): value is string => Boolean(value)).sort()
  const periodStart = actualDates[0] ?? null
  const periodEnd = actualDates.at(-1) ?? null

  useEffect(() => {
    if (state.page !== activePage) { const next = new URLSearchParams(params); if (activePage === 1) next.delete('page'); else next.set('page', String(activePage)); setParams(next, { replace: true }) }
  }, [activePage, params, setParams, state.page])
  useEffect(() => {
    const restore = (location.state as { restoreScrollY?: number } | null)?.restoreScrollY
    if (typeof restore === 'number') window.requestAnimationFrame(() => window.scrollTo({ top: restore }))
  }, [location.state])

  const setState = (updates: Partial<DashboardState>, resetPage = false) => {
    const nextState = { ...state, ...updates, page: resetPage ? 1 : updates.page ?? state.page }
    const next = new URLSearchParams()
    if (nextState.period !== defaultState.period) next.set('period', nextState.period)
    if (nextState.search) next.set('q', nextState.search)
    if (nextState.status !== 'Semua') next.set('status', nextState.status)
    if (nextState.jenis !== 'Semua') next.set('jenis', nextState.jenis)
    if (nextState.sort !== defaultState.sort) next.set('sort', nextState.sort)
    if (nextState.tab !== defaultState.tab) next.set('tab', nextState.tab)
    if (nextState.size !== defaultState.size) next.set('size', nextState.size)
    if (nextState.page > 1) next.set('page', String(nextState.page))
    setParams(next, { replace: true })
  }
  const returnState = () => ({ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY })
  const rememberReturn = (code: string) => sessionStorage.setItem(`dashboard-return:${code}`, JSON.stringify(returnState()))
  const openDetail = (region: RegionView) => { rememberReturn(region.code); navigate(`/wilayah/${region.code}${location.search}`, { state: returnState() }) }
  const tabKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : index === 0 ? 1 : 0
    tabRefs.current[nextIndex]?.focus(); setState({ tab: nextIndex === 0 ? 'grafik' : 'tabel' })
  }
  const from = filtered.length ? (activePage - 1) * pageSize + 1 : 0
  const to = state.size === 'all' ? filtered.length : Math.min(activePage * pageSize, filtered.length)
  const globalValidCount = views.filter((region) => region.selectedActual !== null).length
  const kpis = [
    { label: 'Rata-rata harga aktual', value: meanActual === null ? 'Data tidak tersedia' : formatRupiah(meanActual), unit: meanActual === null ? '' : '/kg', context: `${globalValidCount} wilayah valid`, icon: CircleDollarSign },
    { label: 'Median harga aktual', value: medianActual === null ? 'Data tidak tersedia' : formatRupiah(medianActual), unit: medianActual === null ? '' : '/kg', context: `Periode ${state.period}`, icon: BarChart3 },
    { label: 'Wilayah di atas HET', value: activeHet === null ? 'Data tidak tersedia' : formatNumber(globalCounts['Di atas HET']), unit: activeHet === null ? '' : 'wilayah', context: activeHet === null ? 'HET belum berlaku' : `dari ${views.length} wilayah`, icon: AlertTriangle },
    { label: 'Sesuai atau di bawah HET', value: activeHet === null ? 'Data tidak tersedia' : formatNumber(globalCounts['Sesuai HET'] + globalCounts['Di bawah HET']), unit: activeHet === null ? '' : 'wilayah', context: `${globalCounts['Sesuai HET']} sesuai · ${globalCounts['Di bawah HET']} di bawah`, icon: CheckCircle2 },
    { label: 'Harga aktual tertinggi', value: highest ? formatRupiah(highest.selectedActual) : 'Data tidak tersedia', unit: highest ? '/kg' : '', context: highest ? regionLabel(highest) : 'Nilai valid tidak tersedia', icon: MapPinned },
    { label: 'Median UMK', value: medianUmk === null ? 'Data tidak tersedia' : formatRupiah(medianUmk), unit: medianUmk === null ? '' : '/bulan', context: `Sumber UMK: BPS, ${state.period}`, icon: WalletCards },
  ]

  return <div className="dashboard-page">
    <section id="ringkasan" className="hero-shell section-anchor"><div className="container editorial-hero">
      <div className="hero-copy"><span className="eyebrow">JAWA TENGAH · INTELIGENSI HARGA BERAS</span><h1>Pusat Inteligensi Harga Beras Jawa Tengah</h1><p>Memahami harga aktual, posisi terhadap HET, dan UMK di 35 kabupaten/kota melalui data yang terhubung dan dapat ditelusuri.</p><div className="hero-meta"><span>Periode {periodStart && periodEnd ? `${formatDate(periodStart)}–${formatDate(periodEnd)}` : 'Data tidak tersedia'}</span><span>Diperbarui {periodEnd ? formatDate(periodEnd) : 'Data tidak tersedia'}</span></div><a className="button hero-cta" href="#kabupaten-kota">Jelajahi analisis wilayah <ArrowRight size={18} /></a></div>
      <div className="hero-visual" aria-hidden="true"><Suspense fallback={<div className="map-skeleton"><span>Memuat siluet wilayah…</span></div>}><RegionMap regions={views} compact interactive={false} title="Siluet 35 kabupaten/kota Jawa Tengah" /></Suspense></div>
      <div className="hero-insights" aria-label="Tiga insight utama"><article><span>01 · Status HET</span><strong>{activeHet === null ? 'Data tidak tersedia' : `${globalCounts['Di atas HET']} dari 35 wilayah berada di atas HET.`}</strong></article><article><span>02 · Titik tengah</span><strong>{medianActual === null ? 'Data tidak tersedia' : `Median harga aktual ${formatRupiah(medianActual)}/kg.`}</strong></article><article><span>03 · Selisih terbesar</span><strong>{largestDifference ? `${regionLabel(largestDifference)}: ${formatSignedRupiah(largestDifference.difference)} (${formatSignedPercent(largestDifference.differencePercent)}).` : 'Data tidak tersedia'}</strong></article></div>
    </div></section>

    <main className="container dashboard-content">
      <section className="kpi-section" aria-labelledby="kpi-title"><SectionHeading number="01" eyebrow="Ringkasan provinsi · tidak dipengaruhi filter analisis" title="Kondisi harga pada periode aktif" id="kpi-title" /><div className="dashboard-kpi-grid">{kpis.map(({ label, value, unit, context, icon: Icon }) => <article className="panel dashboard-kpi" key={label}><span className="kpi-icon"><Icon size={21} /></span><div><p>{label}</p><strong>{value}{unit && <small>{unit}</small>}</strong><span>{context}</span></div></article>)}</div></section>

      <section id="peta-wilayah" className="map-section section-anchor" aria-labelledby="map-title"><SectionHeading number="02" eyebrow="35 wilayah · join kode BPS" title="Peta Persebaran Harga Beras Jawa Tengah" id="map-title" description="Setiap geometri digabungkan ke harga, HET, dan UMK menggunakan kode BPS empat digit. Klik atau fokuskan wilayah untuk membuka detail canonical." /><div className="panel map-panel"><Suspense fallback={<div className="map-skeleton" role="status"><span>Memuat peta wilayah…</span></div>}><RegionMap regions={views} /></Suspense></div></section>

      <section id="analisis-het" className="panel dashboard-chart-section section-anchor" aria-labelledby="het-title"><SectionHeading number="03" eyebrow="Status Harga Aktual terhadap HET" title="Bagaimana Posisi Harga Aktual terhadap HET?" id="het-title" description={`Harga aktual adalah observasi terakhir yang valid pada periode ${state.period}; HET hanya diterapkan sejak tanggal efektif kebijakan.`} />{views.some((region) => region.selectedActual !== null) ? <><div className="chart-legend" aria-label="Legenda"><span className="actual-key">Harga aktual</span><span className="het-key">HET</span>{Object.entries(globalCounts).map(([status, count]) => <span key={status}><i style={{ background: statusColors[status as PriceStatus] }} />{status}: {count}</span>)}</div><div className="het-overview-chart" role="img" tabIndex={0} aria-label={`Grafik harga aktual 35 wilayah terhadap HET periode ${state.period}`}><ResponsiveContainer width="100%" height="100%"><BarChart data={views} layout="vertical" margin={{ top: 8, right: 40, bottom: 10, left: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value / 1000}rb`} /><YAxis type="category" dataKey={(region: RegionView) => regionLabel(region)} width={160} interval={0} tick={{ fontSize: 12 }} /><Tooltip content={<CompleteTooltip />} wrapperStyle={{ zIndex: 20 }} />{activeHet !== null && <ReferenceLine x={activeHet} stroke="var(--het)" strokeWidth={2} strokeDasharray="7 5" label={{ value: 'HET', fill: 'var(--het-text)', position: 'top' }} />}<Bar dataKey="selectedActual" name="Harga aktual" fill="var(--actual)" radius={[0, 4, 4, 0]} isAnimationActive={false}>{views.map((region) => <Cell key={region.code} fill="var(--actual)" onClick={() => openDetail(region)} className="chart-click-target" />)}</Bar></BarChart></ResponsiveContainer></div><p className="chart-summary">{activeHet === null ? 'HET tidak dibandingkan karena belum berlaku pada periode terpilih.' : `${globalCounts['Di atas HET']} wilayah di atas HET, ${globalCounts['Sesuai HET']} sesuai HET, dan ${globalCounts['Di bawah HET']} di bawah HET.`}</p></> : <EmptyState onReset={() => setState({ period: defaultState.period }, true)} />}</section>

      <section id="umk" className="panel dashboard-chart-section section-anchor" aria-labelledby="scatter-title"><SectionHeading number="04" eyebrow="Posisi deskriptif · bukan kausalitas" title="Bagaimana Posisi UMK dan Harga Beras Setiap Wilayah?" id="scatter-title" description="Grafik menunjukkan posisi UMK dan harga aktual setiap wilayah. Pola visual yang terlihat tidak secara otomatis menunjukkan hubungan sebab-akibat." note={`Periode harga: ${state.period} · Periode UMK: ${state.period} · Satuan: rupiah per bulan dan rupiah per kilogram.`} /><div className="chart-legend">{(['Di atas HET', 'Sesuai HET', 'Di bawah HET', 'Data tidak tersedia'] as PriceStatus[]).map((status) => <span key={status}><i style={{ background: statusColors[status] }} />{status}</span>)}</div><div className="scatter-dashboard-chart" role="img" tabIndex={0} aria-label={`Diagram pencar UMK dan harga aktual 35 wilayah periode ${state.period}`}><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 12, right: 28, bottom: 36, left: 20 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" dataKey="selectedUmk" name="UMK" tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}jt`} label={{ value: 'UMK (Rp/bulan)', position: 'insideBottom', offset: -22 }} /><YAxis type="number" dataKey="selectedActual" name="Harga aktual" tickFormatter={(value: number) => `${value / 1000}rb`} label={{ value: 'Harga aktual (Rp/kg)', angle: -90, position: 'insideLeft' }} /><ZAxis range={[90, 90]} /><Tooltip content={<CompleteTooltip />} wrapperStyle={{ zIndex: 20 }} /><Scatter data={views.filter((region) => region.selectedActual !== null && region.selectedUmk !== null)} isAnimationActive={false}>{views.filter((region) => region.selectedActual !== null && region.selectedUmk !== null).map((region) => <Cell key={region.code} fill={statusColors[region.status]} stroke="var(--surface)" strokeWidth={2} />)}</Scatter></ScatterChart></ResponsiveContainer></div></section>

      <section id="kabupaten-kota" className="panel regional-analysis section-anchor" aria-labelledby="analysis-title"><header className="analysis-header"><div><span className="section-number">05</span><span className="eyebrow">Eksplorasi wilayah</span><h2 id="analysis-title">Analisis Kabupaten/Kota</h2><p>Filter berikut hanya memengaruhi grafik dan tabel analisis ini; KPI, peta, HET, dan UMK di atas tetap mencerminkan 35 wilayah.</p></div></header>
        <div className="local-filter"><div className="filter-label"><SlidersHorizontal size={20} /><div><strong>Filter analisis lokal</strong><span>{filtered.length} dari 35 kabupaten/kota sesuai filter.</span></div></div><div className="dashboard-filter-grid"><label><span>Periode</span><select value={state.period} onChange={(event) => setState({ period: event.target.value }, true)}>{periods.map((period) => <option key={period}>{period}</option>)}</select></label><label><span>Wilayah</span><select value={state.jenis} onChange={(event) => setState({ jenis: event.target.value as DashboardState['jenis'] }, true)}>{kinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label><label><span>Status HET</span><select value={state.status} onChange={(event) => setState({ status: event.target.value as DashboardState['status'] }, true)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><label className="dashboard-search"><span>Cari kabupaten/kota</span><div><Search size={17} /><input type="search" aria-label="Cari kabupaten/kota" value={state.search} onChange={(event) => setState({ search: event.target.value }, true)} placeholder="Contoh: Semarang" /></div></label><button type="button" className="button secondary" onClick={() => setState({ search: '', status: 'Semua', jenis: 'Semua' }, true)}><RotateCcw size={17} /> Reset filter</button></div></div>
        <div className="analysis-toolbar"><div className="analysis-tabs" role="tablist" aria-label="Tampilan analisis"><button ref={(node) => { tabRefs.current[0] = node }} role="tab" aria-selected={state.tab === 'grafik'} aria-controls="panel-grafik" id="tab-grafik" tabIndex={state.tab === 'grafik' ? 0 : -1} onKeyDown={(event) => tabKeyDown(event, 0)} onClick={() => setState({ tab: 'grafik' })}>Grafik</button><button ref={(node) => { tabRefs.current[1] = node }} role="tab" aria-selected={state.tab === 'tabel'} aria-controls="panel-tabel" id="tab-tabel" tabIndex={state.tab === 'tabel' ? 0 : -1} onKeyDown={(event) => tabKeyDown(event, 1)} onClick={() => setState({ tab: 'tabel' })}>Tabel Data</button></div><div className="analysis-controls"><label><span>Urutkan</span><select value={state.sort} onChange={(event) => setState({ sort: event.target.value as SortOption }, true)}>{sorts.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label><label><span>Tampilkan</span><select value={state.size} onChange={(event) => setState({ size: event.target.value as PageSize }, true)}><option value="10">10</option><option value="20">20</option><option value="all">Semua ({filtered.length})</option></select></label></div></div>
        {filtered.length === 0 ? <EmptyState onReset={() => setState({ search: '', status: 'Semua', jenis: 'Semua' }, true)} /> : state.tab === 'grafik' ? <div role="tabpanel" id="panel-grafik" aria-labelledby="tab-grafik"><div className={`regional-bar-chart ${state.size === 'all' ? 'all-results' : ''}`} role="img" tabIndex={0} aria-label={`Grafik harga aktual ${from} sampai ${to} dari ${filtered.length} wilayah`}><ResponsiveContainer width="100%" height={Math.max(380, visible.length * 48)}><BarChart data={visible} layout="vertical" margin={{ top: 8, right: 34, bottom: 10, left: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value / 1000}rb`} /><YAxis type="category" dataKey={(region: RegionView) => regionLabel(region)} width={160} interval={0} /><Tooltip content={<CompleteTooltip />} wrapperStyle={{ zIndex: 20 }} />{activeHet !== null && <ReferenceLine x={activeHet} stroke="var(--het)" strokeDasharray="7 5" />}<Bar dataKey="selectedActual" fill="var(--actual)" radius={[0, 4, 4, 0]} isAnimationActive={false}>{visible.map((region) => <Cell key={region.code} fill="var(--actual)" onClick={() => openDetail(region)} className="chart-click-target" />)}</Bar></BarChart></ResponsiveContainer></div></div> : <div role="tabpanel" id="panel-tabel" aria-labelledby="tab-tabel" className="regional-table-wrap"><table><thead><tr><th>Nomor</th><th>Kabupaten/kota</th><th>Harga aktual</th><th>HET</th><th>Selisih nominal</th><th>Selisih persentase</th><th>UMK</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{visible.map((region, index) => <tr key={region.code}><td>{from + index}</td><th scope="row">{regionLabel(region)}</th><td className="numeric">{formatRupiah(region.selectedActual)}</td><td className="numeric">{formatRupiah(region.selectedHet)}</td><td className="numeric">{formatSignedRupiah(region.difference)}</td><td className="numeric">{formatSignedPercent(region.differencePercent)}</td><td className="numeric">{formatRupiah(region.selectedUmk)}</td><td><StatusBadge status={region.status} /></td><td><Link className="detail-link" to={`/wilayah/${region.code}${location.search}`} state={returnState()} onClick={() => rememberReturn(region.code)}>Detail</Link></td></tr>)}</tbody></table></div>}
        <footer className="pagination-footer"><p>Menampilkan {from}–{to} dari {filtered.length} kabupaten/kota</p>{state.size !== 'all' && <div><button type="button" className="button secondary" disabled={activePage <= 1} onClick={() => setState({ page: activePage - 1 })}><ArrowLeft size={17} /> Sebelumnya</button><span>Halaman {activePage} dari {pageCount}</span><button type="button" className="button secondary" disabled={activePage >= pageCount} onClick={() => setState({ page: activePage + 1 })}>Berikutnya <ArrowRight size={17} /></button></div>}</footer>
      </section>

      <section className="insight-section" aria-labelledby="insight-title"><SectionHeading number="06" eyebrow="Insight data · perhitungan deterministik" title="Apa yang menonjol dari data?" id="insight-title" /><div className="insight-grid"><article><span>Rentang harga</span><strong>{lowest && highest ? `${formatRupiah(lowest.selectedActual)}–${formatRupiah(highest.selectedActual)}/kg` : 'Data tidak tersedia'}</strong><p>{lowest && highest ? `Dari ${regionLabel(lowest)} hingga ${regionLabel(highest)} pada periode aktif.` : 'Data tidak tersedia'}</p></article><article><span>Proporsi di atas HET</span><strong>{activeHet === null ? 'Data tidak tersedia' : `${((globalCounts['Di atas HET'] / 35) * 100).toFixed(1).replace('.', ',')}%`}</strong><p>{globalCounts['Di atas HET']} dari 35 wilayah.</p></article><article><span>Median UMK</span><strong>{medianUmk === null ? 'Data tidak tersedia' : `${formatRupiah(medianUmk)}/bulan`}</strong><p>Median 35 nilai UMK BPS tahun {state.period}.</p></article></div></section>

      <section className="source-section" aria-labelledby="source-title"><SectionHeading number="07" eyebrow="Provenance dan periode" title="Sumber data" id="source-title" /><div><article className="panel"><Database size={22} /><h3>Harga aktual</h3><p>{dashboardMeta.priceSourceName}</p><span>{workbookAudit.sourceNote} · {workbookAudit.recordCount.toLocaleString('id-ID')} observasi</span></article><article className="panel"><WalletCards size={22} /><h3>UMK</h3><p>Sumber UMK: BPS, {state.period}</p><span>Rupiah per bulan · 35 kode BPS terpetakan</span></article><article className="panel"><CalendarDays size={22} /><h3>HET</h3><p>{dashboardMeta.hetBasis}</p><span>Zona I · berlaku sejak {formatDate(dashboardMeta.hetEffectiveDate)}</span></article></div></section>
    </main>
  </div>
}

function SectionHeading({ number, eyebrow, title, id, description, note }: { number: string; eyebrow: string; title: string; id: string; description?: string; note?: string }) {
  return <header className="section-heading numbered"><span className="section-number">{number}</span><div><span className="eyebrow">{eyebrow}</span><h2 id={id}>{title}</h2>{description && <p>{description}</p>}{note && <small>{note}</small>}</div></header>
}
function EmptyState({ onReset }: { onReset: () => void }) {
  return <div className="dashboard-empty"><Search size={32} /><h3>Tidak ada kabupaten/kota yang sesuai dengan filter.</h3><p>Ubah pencarian atau filter untuk menampilkan wilayah.</p><button type="button" className="button secondary" onClick={onReset}>Reset filter</button></div>
}
