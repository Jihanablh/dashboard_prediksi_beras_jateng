import { ArrowRight, Building2, MapPin, Search } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'
import { PaginationControls } from '../components/PaginationControls'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PageSize, PriceStatus, RegionKind } from '../types/dashboard'
import { getPageCount, paginateItems, toRegionView } from '../utils/dashboard'
import { formatDate, formatRupiah } from '../utils/format'

export function RegionDirectoryPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const search = params.get('q') ?? ''
  const kind = (['Kabupaten', 'Kota'].includes(params.get('jenis') ?? '') ? params.get('jenis') : 'Semua') as RegionKind | 'Semua'
  const status = (['Di atas HET', 'Sesuai HET', 'Di bawah HET', 'Data tidak tersedia'].includes(params.get('status') ?? '') ? params.get('status') : 'Semua') as PriceStatus | 'Semua'
  const sort = params.get('sort') ?? 'nama'
  const size = (['10', '20', 'all'].includes(params.get('size') ?? '') ? params.get('size') : '10') as PageSize
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const views = useMemo(() => regions.map((region) => toRegionView(region, period, dashboardMeta.hetEffectiveDate)), [period])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id-ID')
    return views.filter((region) => (!term || `${region.kind} ${region.name}`.toLocaleLowerCase('id-ID').includes(term)) && (kind === 'Semua' || region.kind === kind) && (status === 'Semua' || region.status === status)).sort((a, b) => {
      if (sort === 'harga') return (b.selectedActual ?? -Infinity) - (a.selectedActual ?? -Infinity)
      if (sort === 'umk') return (b.selectedUmk ?? -Infinity) - (a.selectedUmk ?? -Infinity)
      return `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID')
    })
  }, [kind, search, sort, status, views])
  const safePage = Math.min(page, getPageCount(filtered.length, size))
  const visible = paginateItems(filtered, size, safePage)
  const update = (changes: Record<string, string | null>, resetPage = false) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); if (resetPage) next.set('page', '1'); return next }, { replace: true })
  const reset = () => setParams({ period })

  useEffect(() => { document.title = `Direktori Wilayah | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack directory-page">
    <PageIntro eyebrow="35 KABUPATEN/KOTA" title="Direktori Wilayah" description="Temukan profil analisis setiap kabupaten/kota berdasarkan kode BPS yang stabil."><span className="period-chip">Data hingga {formatDate(dashboardMeta.latestWorkbookDate)}</span></PageIntro>
    <section className="filter-panel"><label>Periode<select value={period} onChange={(event) => update({ period: event.target.value }, true)}>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><label>Jenis wilayah<select value={kind} onChange={(event) => update({ jenis: event.target.value === 'Semua' ? null : event.target.value }, true)}><option>Semua</option><option>Kabupaten</option><option>Kota</option></select></label><label>Status HET<select value={status} onChange={(event) => update({ status: event.target.value === 'Semua' ? null : event.target.value }, true)}><option>Semua</option><option>Di atas HET</option><option>Sesuai HET</option><option>Di bawah HET</option><option>Data tidak tersedia</option></select></label><label>Urutkan<select value={sort} onChange={(event) => update({ sort: event.target.value }, true)}><option value="nama">Nama A–Z</option><option value="harga">Harga tertinggi</option><option value="umk">UMK tertinggi</option></select></label><label className="search-field"><span>Cari kabupaten/kota</span><div><Search size={18} /><input type="search" value={search} onChange={(event) => update({ q: event.target.value || null }, true)} placeholder="Cari nama wilayah" /></div></label><button type="button" className="button ghost" onClick={reset}>Reset filter</button></section>
    <div className="result-heading"><p>{filtered.length} dari 35 wilayah sesuai filter.</p></div>
    {visible.length ? <section className="region-card-grid" aria-label="Daftar wilayah">{visible.map((region) => <article className="region-card" key={region.code}><header><span className="region-icon">{region.kind === 'Kota' ? <Building2 /> : <MapPin />}</span><div><small>Kode BPS {region.code}</small><h2>{region.kind} {region.name}</h2></div></header><StatusBadge status={region.status} /><dl><div><dt>Harga aktual</dt><dd>{formatRupiah(region.selectedActual)}/kg</dd></div><div><dt>UMK {region.selectedUmkYear ?? period}</dt><dd>{formatRupiah(region.selectedUmk)}/bulan</dd></div><div><dt>Prediksi H+1</dt><dd>{region.prediction === null ? 'Prediksi belum tersedia' : `${formatRupiah(region.prediction)}/kg`}</dd></div></dl><Link className="button secondary" aria-label={`Lihat detail ${region.kind} ${region.name}`} to={`/wilayah/${region.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Lihat detail<ArrowRight size={17} /></Link></article>)}</section> : <section className="empty-state panel"><Search /><h2>Tidak ada kabupaten/kota yang sesuai dengan filter</h2><button type="button" className="button secondary" onClick={reset}>Reset filter</button></section>}
    <PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} onSize={(value) => update({ size: value, page: '1' })} />
  </div>
}
