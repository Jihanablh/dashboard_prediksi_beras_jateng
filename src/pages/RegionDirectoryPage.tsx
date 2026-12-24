import { ArrowRight, Building2, MapPin, Search } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { FilterSelect, SearchField } from '../components/FilterFields'
import { FilterPopover, type ActiveFilter } from '../components/FilterPopover'
import { PageIntro } from '../components/PageIntro'
import { PageSizeControl, PaginationControls } from '../components/PaginationControls'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PageSize, PriceStatus, RegionKind } from '../types/dashboard'
import { getPageCount, paginateItems, toRegionView } from '../utils/dashboard'
import { formatDate, formatRupiah } from '../utils/format'

const sizes: readonly PageSize[] = ['12', '24', 'all']
const sortOptions = [{ value: 'nama', label: 'Nama A–Z' }, { value: 'harga', label: 'Harga tertinggi' }, { value: 'umk', label: 'UMK tertinggi' }]

export function RegionDirectoryPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const search = params.get('q') ?? ''
  const kind = (['Kabupaten', 'Kota'].includes(params.get('jenis') ?? '') ? params.get('jenis') : 'Semua') as RegionKind | 'Semua'
  const status = (['Di atas HET', 'Sesuai HET', 'Di bawah HET'].includes(params.get('status') ?? '') ? params.get('status') : 'Semua') as PriceStatus | 'Semua'
  const sort = params.get('sort') ?? 'nama'
  const size = sizes.find((item) => item === params.get('size')) ?? '12'
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const views = useMemo(() => regions.map((region) => toRegionView(region, period)), [period])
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
  const reset = () => setParams({})
  const active: ActiveFilter[] = [
    ...(period !== periods[0] ? [{ label: `Periode ${period}`, clear: () => update({ period: null }, true) }] : []),
    ...(kind !== 'Semua' ? [{ label: kind, clear: () => update({ jenis: null }, true) }] : []),
    ...(status !== 'Semua' ? [{ label: status, clear: () => update({ status: null }, true) }] : []),
    ...(sort !== 'nama' ? [{ label: sortOptions.find((item) => item.value === sort)?.label ?? sort, clear: () => update({ sort: null }, true) }] : []),
    ...(search.trim() ? [{ label: `“${search.trim()}”`, clear: () => update({ q: null }, true) }] : []),
  ]

  useEffect(() => { document.title = `Direktori Wilayah | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack directory-page">
    <PageIntro eyebrow="Eksplorasi data" title="Direktori Wilayah" description="Cari kabupaten/kota, lalu buka profilnya untuk melihat tren harga, prediksi, dan evaluasi model."><span className="period-chip">Data sampai {formatDate(dashboardMeta.latestDataDate)}</span></PageIntro>
    <div className="list-toolbar">
      <FilterPopover active={active} resultCount={filtered.length} onReset={reset}>
        <FilterSelect label="Periode" value={period} options={periods} onChange={(value) => update({ period: value }, true)} />
        <FilterSelect label="Jenis wilayah" value={kind} options={['Semua', 'Kabupaten', 'Kota']} onChange={(value) => update({ jenis: value === 'Semua' ? null : value }, true)} />
        <FilterSelect label="Status HET" value={status} options={['Semua', 'Di atas HET', 'Sesuai HET', 'Di bawah HET']} onChange={(value) => update({ status: value === 'Semua' ? null : value }, true)} />
        <FilterSelect label="Urutkan" value={sort} options={sortOptions} onChange={(value) => update({ sort: value }, true)} />
        <SearchField label="Cari kabupaten/kota" value={search} onChange={(value) => update({ q: value || null }, true)} />
      </FilterPopover>
      <PageSizeControl count={filtered.length} page={safePage} size={size} options={sizes} onSize={(value) => update({ size: value, page: '1' })} />
    </div>
    {visible.length ? <section className="region-card-grid" aria-label="Daftar wilayah">{visible.map((region) => <article className="region-card" key={region.code}><header><span className="region-icon" aria-hidden="true">{region.kind === 'Kota' ? <Building2 /> : <MapPin />}</span><h2>{region.kind} {region.name}</h2></header><div className="region-price"><p><span>Harga {region.selectedActualDate && formatDate(region.selectedActualDate)}</span><strong>{formatRupiah(region.selectedActual)}<small>/kg</small></strong></p><StatusBadge status={region.status} /></div><dl><div><dt>UMK {region.selectedUmkYear ?? period}</dt><dd>{formatRupiah(region.selectedUmk)}/bulan</dd></div><div><dt>Prediksi H+1</dt><dd>{region.prediction === null ? 'Tidak tersedia' : `${formatRupiah(region.prediction)}/kg`}</dd></div></dl><Link className="text-link" aria-label={`Lihat detail ${region.kind} ${region.name}`} to={`/wilayah/${region.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Lihat detail<ArrowRight size={17} aria-hidden="true" /></Link></article>)}</section> : <section className="empty-state panel"><Search /><h2>Tidak ada kabupaten/kota yang cocok dengan filter</h2><button type="button" className="button secondary" onClick={reset}>Reset filter</button></section>}
    <PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} />
  </div>
}
