import { ArrowRight, Equal, Info, Search, ShieldCheck, TriangleAlert, TrendingUp } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, Cell, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { PaginationControls } from '../components/PaginationControls'
import { ScrollTable } from '../components/ScrollTable'
import { StatusBadge } from '../components/StatusBadge'
import { TermHelp } from '../components/TermHelp'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PageSize, PriceStatus } from '../types/dashboard'
import { average, getPageCount, getStatusCounts, paginateItems, toRegionView } from '../utils/dashboard'
import { barMotion } from '../utils/motion'
import { formatDate, formatDateRange, formatRupiah, formatShortDate, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const statusOptions: (PriceStatus | 'Semua')[] = ['Semua', 'Di atas HET', 'Sesuai HET', 'Di bawah HET']

export function PriceHetPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const search = params.get('q') ?? ''
  const status = statusOptions.includes(params.get('status') as PriceStatus) ? params.get('status') as PriceStatus : 'Semua'
  const sort = params.get('sort') ?? 'selisih-desc'
  const size = (['10', '20', 'all'].includes(params.get('size') ?? '') ? params.get('size') : '10') as PageSize
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const views = useMemo(() => regions.map((region) => toRegionView(region, period)), [period])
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
  const chartData = [...filtered].filter((region) => region.difference !== null).sort((a, b) => Math.abs(b.difference ?? 0) - Math.abs(a.difference ?? 0)).slice(0, 15).sort((a, b) => b.difference! - a.difference!).map((region) => ({ ...region, label: `${region.kind === 'Kabupaten' ? 'Kab.' : 'Kota'} ${region.name}` }))
  const observed = formatDateRange(views.flatMap((region) => region.selectedActualDate ?? []))
  const hetValues = [...new Set(views.map((region) => region.selectedHet))]

  const update = (changes: Record<string, string | null>, resetPage = false) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); if (resetPage) next.set('page', '1'); return next }, { replace: true })
  const reset = () => setParams({ period })

  useEffect(() => { document.title = `Harga dan HET | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack">
    <PageIntro eyebrow="Eksplorasi data" title="Harga dan HET" description="Posisi harga beras medium terakhir di setiap wilayah terhadap Harga Eceran Tertinggi (HET) Zona I yang berlaku pada tanggal pencatatannya."><span className="period-chip">Data sampai {formatDate(dashboardMeta.latestDataDate)}</span></PageIntro>

    <section className="filter-panel" aria-label="Filter harga dan HET"><label>Periode<select value={period} onChange={(event) => update({ period: event.target.value }, true)}>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><label>Status HET<select value={status} onChange={(event) => update({ status: event.target.value === 'Semua' ? null : event.target.value }, true)}>{statusOptions.map((item) => <option key={item}>{item}</option>)}</select></label><label>Urutkan<select value={sort} onChange={(event) => update({ sort: event.target.value }, true)}><option value="selisih-desc">Selisih HET terbesar</option><option value="harga-desc">Harga tertinggi</option><option value="harga-asc">Harga terendah</option><option value="nama">Nama A–Z</option></select></label><label className="search-field"><span>Cari wilayah</span><div><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => update({ q: event.target.value || null }, true)} placeholder="Contoh: Semarang" /></div></label><button type="button" className="button ghost" onClick={reset}>Reset filter</button></section>

    <p className="inline-note"><Info size={18} aria-hidden="true" /><span>Angka periode {period} memakai harga terakhir yang tercatat di setiap wilayah, yaitu {observed}. HET yang berlaku saat itu {hetValues.map((value) => `${formatRupiah(value)}/kg`).join(' dan ')}.</span></p>

    <section className="metric-grid four" aria-label="Ringkasan harga dan HET"><MetricCard icon={TrendingUp} label="Rata-rata harga" value={<>{formatRupiah(meanPrice)}<small>/kg</small></>} context={`Dari ${views.filter((region) => region.selectedActual !== null).length} wilayah`} /><MetricCard icon={TriangleAlert} label="Di atas HET" value={`${counts['Di atas HET']} wilayah`} context="Harga lebih tinggi dari HET" tone="warning" /><MetricCard icon={Equal} label="Sesuai HET" value={`${counts['Sesuai HET']} wilayah`} context="Harga sama persis dengan HET" tone="gold" /><MetricCard icon={ShieldCheck} label="Di bawah HET" value={`${counts['Di bawah HET']} wilayah`} context="Harga lebih rendah dari HET" tone="success" /></section>
    <TermHelp items={['HET', 'UMK']} />

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Selisih harga terhadap HET</h2><p>{chartData.length} wilayah dengan selisih terbesar. Batang ke kanan berarti di atas HET, batang ke kiri berarti di bawah HET.</p></div></header>{chartData.length ? <ChartFrame className="diverging-chart" label={`Grafik diverging selisih harga aktual terhadap HET untuk ${chartData.length} wilayah`}><BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 30, bottom: 28, left: 18 }}><CartesianGrid strokeDasharray="4 4" horizontal={false} /><XAxis type="number" tickFormatter={(value: number) => formatSignedRupiah(value).replace('Rp', '')} label={{ value: 'Selisih (Rp/kg)', position: 'insideBottom', offset: -16 }} /><YAxis dataKey="label" type="category" width={142} interval={0} tick={{ fontSize: 12 }} /><ReferenceLine x={0} stroke="var(--het)" strokeWidth={2} /><Tooltip formatter={(value) => [formatSignedRupiah(Number(value)), 'Selisih']} labelFormatter={(_, payload) => payload?.[0]?.payload ? `${payload[0].payload.kind} ${payload[0].payload.name}` : ''} /><Bar dataKey="difference" {...barMotion()} radius={[3, 3, 3, 3]}>{chartData.map((region) => <Cell key={region.code} fill={region.difference! > 0 ? 'var(--above)' : region.difference === 0 ? 'var(--equal)' : 'var(--below)'} />)}</Bar></BarChart></ChartFrame> : <div className="empty-state"><Search aria-hidden="true" /><h3>Tidak ada wilayah yang cocok dengan filter</h3><button type="button" className="button secondary" onClick={reset}>Reset filter</button></div>}</section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Tabel 35 kabupaten/kota</h2><p>{filtered.length} dari 35 wilayah sesuai filter.</p></div></header>{filtered.length ? <><ScrollTable label="Tabel harga dan HET" tall={size === 'all'}><table><thead><tr><th>Kabupaten/kota</th><th className="numeric">Harga (Rp/kg)</th><th>Tanggal harga</th><th className="numeric">HET (Rp/kg)</th><th className="numeric">Selisih (Rp/kg)</th><th className="numeric">Selisih (%)</th><th>Status</th><th className="numeric">UMK (Rp/bulan)</th><th>Aksi</th></tr></thead><tbody>{paged.map((region) => <tr key={region.code}><th scope="row">{region.kind} {region.name}</th><td className="numeric">{formatRupiah(region.selectedActual)}</td><td>{region.selectedActualDate ? formatShortDate(region.selectedActualDate) : '–'}</td><td className="numeric">{formatRupiah(region.selectedHet)}</td><td className="numeric">{formatSignedRupiah(region.difference)}</td><td className="numeric">{formatSignedPercent(region.differencePercent)}</td><td><StatusBadge status={region.status} /></td><td className="numeric">{formatRupiah(region.selectedUmk)}</td><td><Link className="table-action" aria-label={`Lihat detail ${region.kind} ${region.name}`} to={`/wilayah/${region.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Detail<ArrowRight size={15} aria-hidden="true" /></Link></td></tr>)}</tbody></table></ScrollTable><PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} onSize={(value) => update({ size: value, page: '1' })} /></> : <div className="empty-state"><Search /><h3>Tidak ada kabupaten/kota yang sesuai dengan filter</h3><button type="button" className="button secondary" onClick={reset}>Reset filter</button></div>}</section>
  </div>
}
