import { AlertTriangle, ArrowLeft, ArrowRight, BarChart3, CalendarDays, CheckCircle2, CircleDollarSign, Database, MapPinned, RotateCcw, Search, SlidersHorizontal, WalletCards } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions, workbookAudit } from '../data/dashboardData'
import type { AnalysisTab, DashboardState, PageSize, PriceStatus, RegionKind, RegionView, SortOption } from '../types/dashboard'
import { average, filterAndSortRegions, getStatusCounts, median, paginate, toRegionView } from '../utils/dashboard'
import { formatDate, formatNumber, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const defaultState: DashboardState = { period: periods[0] ?? '', search: '', status: 'Semua', jenis: 'Semua', sort: 'selisih-terbesar', tab: 'grafik', size: '10', page: 1 }
const statuses: readonly (PriceStatus | 'Semua')[] = ['Semua', 'Di atas HET', 'Sesuai HET', 'Di bawah HET', 'Data tidak tersedia']
const kinds: readonly (RegionKind | 'Semua')[] = ['Semua', 'Kabupaten', 'Kota']
const sorts: readonly { value: SortOption; label: string }[] = [
  { value: 'selisih-terbesar', label: 'Selisih HET terbesar' }, { value: 'harga-tertinggi', label: 'Harga tertinggi' },
  { value: 'harga-terendah', label: 'Harga terendah' }, { value: 'nama-az', label: 'Nama A–Z' }, { value: 'nama-za', label: 'Nama Z–A' },
  { value: 'umk-tertinggi', label: 'UMK tertinggi' }, { value: 'umk-terendah', label: 'UMK terendah' },
]
const statusColors: Record<PriceStatus, string> = { 'Di atas HET': '#B42318', 'Sesuai HET': '#A15C00', 'Di bawah HET': '#177245', 'Data tidak tersedia': '#667085' }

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

const regionLabel = (region: RegionView) => `${region.kind} ${region.name}`
function CompleteTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: RegionView }> }) {
  const region = payload?.[0]?.payload
  if (!active || !region) return null
  return <div className="chart-tooltip complete-tooltip"><strong>{regionLabel(region)}</strong><span>Harga aktual: {region.selectedActual === null ? 'Data tidak tersedia' : `${formatRupiah(region.selectedActual)}/kg`}</span><span>HET: {region.selectedHet === null ? 'Data tidak tersedia' : `${formatRupiah(region.selectedHet)}/kg`}</span><span>Selisih: {formatSignedRupiah(region.difference)} ({formatSignedPercent(region.differencePercent)})</span><span>UMK: {region.selectedUmk === null ? 'Data tidak tersedia' : `${formatRupiah(region.selectedUmk)}/bulan`}</span><span>Status: {region.status}</span></div>
}

export function HomePage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const state = useMemo(() => readState(params), [params])
  const views = useMemo(() => regions.map((region) => toRegionView(region, state.period, dashboardMeta.hetEffectiveDate)), [state.period])
  const filtered = useMemo(() => filterAndSortRegions(views, state), [state, views])
  const pageSize = state.size === 'all' ? Math.max(filtered.length, 1) : Number(state.size)
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const activePage = Math.min(state.page, pageCount)
  const visible = paginate(filtered, state.size, activePage)
  const statusCounts = getStatusCounts(filtered)
  const validActuals = filtered.map((region) => region.selectedActual)
  const validUmk = filtered.map((region) => region.selectedUmk)
  const avgActual = average(validActuals)
  const medianUmk = median(validUmk)
  const highest = [...filtered].filter((region) => region.selectedActual !== null).sort((a, b) => (b.selectedActual ?? 0) - (a.selectedActual ?? 0))[0] ?? null
  const lowest = [...filtered].filter((region) => region.selectedActual !== null).sort((a, b) => (a.selectedActual ?? 0) - (b.selectedActual ?? 0))[0] ?? null
  const actualDates = filtered.map((region) => region.selectedActualDate).filter((value): value is string => Boolean(value)).sort()
  const periodStart = actualDates[0] ?? null
  const periodEnd = actualDates.at(-1) ?? null
  const activeHet = views.some((region) => region.selectedHet !== null) ? dashboardMeta.het : null

  useEffect(() => {
    if (state.page !== activePage) {
      const next = new URLSearchParams(params); if (activePage === 1) next.delete('page'); else next.set('page', String(activePage)); setParams(next, { replace: true })
    }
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
  const rememberReturn = (id: string) => sessionStorage.setItem(`dashboard-return:${id}`, JSON.stringify(returnState()))
  const tabKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : event.key === 'ArrowRight' ? (index + 1) % 2 : (index + 1) % 2
    tabRefs.current[nextIndex]?.focus(); setState({ tab: nextIndex === 0 ? 'grafik' : 'tabel' })
  }
  const from = filtered.length ? (activePage - 1) * pageSize + 1 : 0
  const to = state.size === 'all' ? filtered.length : Math.min(activePage * pageSize, filtered.length)

  const kpis = [
    { label: 'Rata-rata harga aktual', value: avgActual === null ? 'Data tidak tersedia' : formatRupiah(avgActual), unit: avgActual === null ? '' : '/kg', context: `${filtered.filter((region) => region.selectedActual !== null).length} wilayah valid`, icon: CircleDollarSign },
    { label: 'Di atas HET', value: activeHet === null ? 'Data tidak tersedia' : formatNumber(statusCounts['Di atas HET']), unit: activeHet === null ? '' : 'wilayah', context: activeHet === null ? 'HET belum berlaku pada periode ini' : `HET ${formatRupiah(activeHet)}/kg`, icon: AlertTriangle },
    { label: 'Sesuai atau di bawah HET', value: activeHet === null ? 'Data tidak tersedia' : formatNumber(statusCounts['Sesuai HET'] + statusCounts['Di bawah HET']), unit: activeHet === null ? '' : 'wilayah', context: activeHet === null ? 'HET belum berlaku pada periode ini' : `${statusCounts['Sesuai HET']} sesuai · ${statusCounts['Di bawah HET']} di bawah`, icon: CheckCircle2 },
    { label: 'Harga aktual tertinggi', value: highest ? formatRupiah(highest.selectedActual) : 'Data tidak tersedia', unit: highest ? '/kg' : '', context: highest ? regionLabel(highest) : 'Tidak ada nilai valid', icon: BarChart3 },
    { label: 'Harga aktual terendah', value: lowest ? formatRupiah(lowest.selectedActual) : 'Data tidak tersedia', unit: lowest ? '/kg' : '', context: lowest ? regionLabel(lowest) : 'Tidak ada nilai valid', icon: MapPinned },
    { label: 'Median UMK', value: medianUmk === null ? 'Data tidak tersedia' : formatRupiah(medianUmk), unit: medianUmk === null ? '' : '/bulan', context: `Sumber UMK: BPS, ${state.period}`, icon: WalletCards },
  ]

  return <div className="container dashboard-page page-stack">
    <header className="dashboard-hero"><div><span className="eyebrow">Dashboard harga beras medium Jawa Tengah</span><h1>Harga aktual, HET, dan UMK kabupaten/kota</h1><p>Data aktual Panel Harga Pangan dipadukan dengan UMK BPS melalui kode wilayah yang tervalidasi.</p></div><dl><div><dt>Periode</dt><dd>{periodStart && periodEnd ? `${formatDate(periodStart)}–${formatDate(periodEnd)}` : 'Data tidak tersedia'}</dd></div><div><dt>Pembaruan harga terakhir</dt><dd>{periodEnd ? formatDate(periodEnd) : 'Data tidak tersedia'}</dd></div><div><dt>UMK</dt><dd>BPS, {state.period}</dd></div></dl></header>

    <section className="panel dashboard-filter" aria-labelledby="filter-title"><header><SlidersHorizontal size={21} /><div><h2 id="filter-title">Filter utama</h2><p>Filter memengaruhi seluruh KPI, grafik, dan tabel di halaman ini.</p></div></header><div className="dashboard-filter-grid">
      <label><span>Periode</span><select value={state.period} onChange={(event) => setState({ period: event.target.value }, true)}>{periods.map((period) => <option key={period}>{period}</option>)}</select></label>
      <label><span>Wilayah</span><select value={state.jenis} onChange={(event) => setState({ jenis: event.target.value as DashboardState['jenis'] }, true)}>{kinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
      <label><span>Status HET</span><select value={state.status} onChange={(event) => setState({ status: event.target.value as DashboardState['status'] }, true)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
      <label className="dashboard-search"><span>Cari kabupaten/kota</span><div><Search size={18} /><input type="search" value={state.search} onChange={(event) => setState({ search: event.target.value }, true)} placeholder="Contoh: Semarang" /></div></label>
      <button type="button" className="button secondary" disabled={state.period === defaultState.period && !state.search && state.status === 'Semua' && state.jenis === 'Semua'} onClick={() => setState({ period: defaultState.period, search: '', status: 'Semua', jenis: 'Semua' }, true)}><RotateCcw size={18} /> Reset filter</button>
    </div><p className="filter-result" role="status">{filtered.length} dari {regions.length} kabupaten/kota sesuai filter.</p></section>

    <section aria-labelledby="kpi-title"><div className="section-heading"><div><span className="eyebrow">Ringkasan data</span><h2 id="kpi-title">Indikator periode {state.period}</h2></div></div><div className="dashboard-kpi-grid">{kpis.map(({ label, value, unit, context, icon: Icon }) => <article className="panel dashboard-kpi" key={label}><span className="kpi-icon"><Icon size={22} /></span><div><p>{label}</p><strong>{value}{unit && <small>{unit}</small>}</strong><span>{context}</span></div></article>)}</div></section>

    <section className="panel dashboard-chart-section" aria-labelledby="het-title"><header className="section-heading"><div><span className="eyebrow">Harga aktual dan kebijakan</span><h2 id="het-title">Status Harga Aktual terhadap HET</h2><p>Harga aktual menggunakan data terakhir pada periode terpilih. HET adalah konfigurasi kebijakan terpisah dan hanya diterapkan sejak tanggal efektif.</p></div></header>{filtered.length ? <><div className="chart-legend" aria-label="Legenda"><span className="actual-key">Harga aktual</span><span className="het-key">HET</span>{Object.entries(statusCounts).map(([status, count]) => <span key={status}><i style={{ background: statusColors[status as PriceStatus] }} />{status}: {count}</span>)}</div><div className="het-overview-chart" role="img" tabIndex={0} aria-label={`Grafik harga aktual ${filtered.length} wilayah terhadap HET periode ${state.period}`}><ResponsiveContainer width="100%" height="100%"><BarChart data={filtered} layout="vertical" margin={{ top: 8, right: 34, bottom: 10, left: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value / 1000}rb`} /><YAxis type="category" dataKey={(region: RegionView) => regionLabel(region)} width={150} interval={0} tick={{ fontSize: 12 }} /><Tooltip content={<CompleteTooltip />} wrapperStyle={{ zIndex: 20 }} /><Legend content={() => null} />{activeHet !== null && <ReferenceLine x={activeHet} stroke="var(--het)" strokeWidth={2} strokeDasharray="7 5" label={{ value: 'HET', fill: 'var(--het-text)', position: 'top' }} />}<Bar dataKey="selectedActual" name="Harga aktual" fill="var(--actual)" radius={[0, 4, 4, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div><p className="chart-summary">{activeHet === null ? 'HET tidak dibandingkan karena belum berlaku pada periode terpilih.' : `${statusCounts['Di atas HET']} wilayah di atas HET, ${statusCounts['Sesuai HET']} sesuai HET, dan ${statusCounts['Di bawah HET']} di bawah HET.`}</p></> : <EmptyState onReset={() => setState({ search: '', status: 'Semua', jenis: 'Semua' }, true)} />}</section>

    <section className="panel dashboard-chart-section" aria-labelledby="scatter-title"><header className="section-heading"><div><span className="eyebrow">Harga dan upah minimum</span><h2 id="scatter-title">Hubungan UMK dan Harga Aktual Beras</h2><p>Grafik menampilkan posisi harga aktual dan UMK setiap kabupaten/kota. Pola yang terlihat tidak secara otomatis menunjukkan hubungan sebab-akibat.</p><small>Periode harga: {state.period}. Periode UMK: {state.period}.</small></div></header>{filtered.some((region) => region.selectedActual !== null && region.selectedUmk !== null) ? <><div className="chart-legend">{(['Di atas HET', 'Sesuai HET', 'Di bawah HET', 'Data tidak tersedia'] as PriceStatus[]).map((status) => <span key={status}><i style={{ background: statusColors[status] }} />{status}</span>)}</div><div className="scatter-dashboard-chart" role="img" tabIndex={0} aria-label={`Diagram pencar UMK dan harga aktual periode ${state.period}`}><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 12, right: 28, bottom: 28, left: 18 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" dataKey="selectedUmk" name="UMK" tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}jt`} label={{ value: 'UMK (Rp/bulan)', position: 'insideBottom', offset: -18 }} /><YAxis type="number" dataKey="selectedActual" name="Harga aktual" tickFormatter={(value: number) => `${value / 1000}rb`} label={{ value: 'Harga aktual (Rp/kg)', angle: -90, position: 'insideLeft' }} /><ZAxis range={[70, 70]} /><Tooltip content={<CompleteTooltip />} wrapperStyle={{ zIndex: 20 }} /><Scatter data={filtered.filter((region) => region.selectedActual !== null && region.selectedUmk !== null)} isAnimationActive={false}>{filtered.filter((region) => region.selectedActual !== null && region.selectedUmk !== null).map((region) => <Cell key={region.id} fill={statusColors[region.status]} />)}</Scatter></ScatterChart></ResponsiveContainer></div></> : <EmptyState onReset={() => setState({ search: '', status: 'Semua', jenis: 'Semua' }, true)} />}</section>

    <section className="panel regional-analysis" aria-labelledby="analysis-title"><header className="analysis-header"><div><span className="eyebrow">Data per wilayah</span><h2 id="analysis-title">Analisis Kabupaten/Kota</h2><p>Grafik dan tabel menggunakan data terfilter, urutan, serta halaman yang sama.</p></div><div className="analysis-controls"><label><span>Urutkan</span><select value={state.sort} onChange={(event) => setState({ sort: event.target.value as SortOption }, true)}>{sorts.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label><label><span>Tampilkan</span><select value={state.size} onChange={(event) => setState({ size: event.target.value as PageSize }, true)}><option value="10">10</option><option value="20">20</option><option value="all">Semua ({filtered.length})</option></select></label></div></header>
      <div className="analysis-tabs" role="tablist" aria-label="Tampilan analisis"><button ref={(node) => { tabRefs.current[0] = node }} role="tab" aria-selected={state.tab === 'grafik'} aria-controls="panel-grafik" id="tab-grafik" tabIndex={state.tab === 'grafik' ? 0 : -1} onKeyDown={(event) => tabKeyDown(event, 0)} onClick={() => setState({ tab: 'grafik' })}>Grafik</button><button ref={(node) => { tabRefs.current[1] = node }} role="tab" aria-selected={state.tab === 'tabel'} aria-controls="panel-tabel" id="tab-tabel" tabIndex={state.tab === 'tabel' ? 0 : -1} onKeyDown={(event) => tabKeyDown(event, 1)} onClick={() => setState({ tab: 'tabel' })}>Tabel Data</button></div>
      {filtered.length === 0 ? <EmptyState onReset={() => setState({ search: '', status: 'Semua', jenis: 'Semua' }, true)} /> : state.tab === 'grafik' ? <div role="tabpanel" id="panel-grafik" aria-labelledby="tab-grafik"><div className={`regional-bar-chart ${state.size === 'all' ? 'all-results' : ''}`} role="img" tabIndex={0} aria-label={`Grafik harga aktual ${from} sampai ${to} dari ${filtered.length} wilayah`}><ResponsiveContainer width="100%" height={Math.max(360, visible.length * 48)}><BarChart data={visible} layout="vertical" margin={{ top: 8, right: 34, bottom: 10, left: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => `${value / 1000}rb`} /><YAxis type="category" dataKey={(region: RegionView) => regionLabel(region)} width={160} interval={0} /><Tooltip content={<CompleteTooltip />} wrapperStyle={{ zIndex: 20 }} />{activeHet !== null && <ReferenceLine x={activeHet} stroke="var(--het)" strokeDasharray="7 5" />}<Bar dataKey="selectedActual" fill="var(--actual)" radius={[0, 4, 4, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div></div> : <div role="tabpanel" id="panel-tabel" aria-labelledby="tab-tabel" className="regional-table-wrap"><table><thead><tr><th>Nomor</th><th>Kabupaten/kota</th><th>Harga aktual</th><th>HET</th><th>Selisih nominal</th><th>Selisih persentase</th><th>UMK</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{visible.map((region, index) => <tr key={region.id}><td>{from + index}</td><th scope="row">{regionLabel(region)}</th><td className="numeric">{formatRupiah(region.selectedActual)}</td><td className="numeric">{formatRupiah(region.selectedHet)}</td><td className="numeric">{formatSignedRupiah(region.difference)}</td><td className="numeric">{formatSignedPercent(region.differencePercent)}</td><td className="numeric">{formatRupiah(region.selectedUmk)}</td><td><StatusBadge status={region.status} /></td><td><Link className="detail-link" to={`/kabupaten-kota/${region.id}${location.search}`} state={returnState()} onClick={() => rememberReturn(region.id)}>Detail</Link></td></tr>)}</tbody></table></div>}
      <footer className="pagination-footer"><p>Menampilkan {from}–{to} dari {filtered.length} kabupaten/kota</p>{state.size !== 'all' && <div><button type="button" className="button secondary" disabled={activePage <= 1} onClick={() => setState({ page: activePage - 1 })}><ArrowLeft size={17} /> Sebelumnya</button><span>Halaman {activePage} dari {pageCount}</span><button type="button" className="button secondary" disabled={activePage >= pageCount} onClick={() => setState({ page: activePage + 1 })}>Berikutnya <ArrowRight size={17} /></button></div>}</footer>
    </section>

    <section className="source-section" aria-labelledby="source-title"><div className="section-heading"><div><span className="eyebrow">Provenance</span><h2 id="source-title">Sumber data</h2></div></div><div><article className="panel"><Database size={22} /><h3>Harga aktual</h3><p>{dashboardMeta.priceSourceName}</p><span>{workbookAudit.sourceNote}</span></article><article className="panel"><WalletCards size={22} /><h3>UMK</h3><p>Sumber UMK: BPS, {state.period}</p><span>Rupiah per bulan · 35 kode wilayah terpetakan</span></article><article className="panel"><CalendarDays size={22} /><h3>HET</h3><p>{dashboardMeta.hetBasis}</p><span>Konfigurasi kebijakan, bukan nilai dari workbook</span></article></div></section>
  </div>
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return <div className="dashboard-empty"><Search size={32} /><h3>Tidak ada data yang sesuai</h3><p>Ubah pencarian atau filter untuk menampilkan wilayah.</p><button type="button" className="button secondary" onClick={onReset}>Reset filter</button></div>
}
