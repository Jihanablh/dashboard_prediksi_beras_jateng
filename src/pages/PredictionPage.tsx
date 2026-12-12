import { Check, ChevronRight, GitCompareArrows, RotateCcw, Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageIntro } from '../components/PageIntro'
import { StatusBadge } from '../components/StatusBadge'
import { regions } from '../data/dashboardData'
import type { FilterState, PriceStatus, RegionKind, SortOption } from '../types/dashboard'
import { actualRanks, canAddComparison, filterRegions, getHetDifference, getStatus } from '../utils/dashboard'
import { formatDate, formatPercent, formatRupiah, formatSignedRupiah } from '../utils/format'

export const initialFilters: FilterState = { search: '', status: 'Semua', jenis: 'Semua', sort: 'aktual-tertinggi' }
const ranks = actualRanks(regions)
const validStatuses = new Set<FilterState['status']>(['Semua', 'Di Bawah/Setara HET', 'Di Atas HET', 'Data Tidak Tersedia'])
const validKinds = new Set<FilterState['jenis']>(['Semua', 'Kabupaten', 'Kota'])
const validSorts = new Set<SortOption>(['aktual-tertinggi', 'aktual-terendah', 'nama-az', 'terbaru'])

const readFilters = (params: URLSearchParams): FilterState => ({
  search: params.get('q') ?? '',
  status: validStatuses.has(params.get('status') as FilterState['status']) ? params.get('status') as FilterState['status'] : 'Semua',
  jenis: validKinds.has(params.get('jenis') as FilterState['jenis']) ? params.get('jenis') as FilterState['jenis'] : 'Semua',
  sort: validSorts.has(params.get('sort') as SortOption) ? params.get('sort') as SortOption : initialFilters.sort,
})

const SelectField = <T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: readonly { value: T; label: string }[] }) => (
  <label className="filter-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value as T)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
)

export function PredictionPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const [toast, setToast] = useState('')
  const filters = useMemo(() => readFilters(params), [params])
  const selectedIds = useMemo(() => (params.get('compare') ?? '').split(',').filter((id) => regions.some((region) => region.id === id)).slice(0, 5), [params])
  const visibleRegions = useMemo(() => filterRegions(regions, filters), [filters])
  const selectedRegions = selectedIds.map((id) => regions.find((region) => region.id === id)).filter((region): region is (typeof regions)[number] => Boolean(region))
  const comparisonData = selectedRegions.map((region) => ({ name: `${region.name}${region.kind === 'Kota' ? ' (K)' : ''}`, aktual: region.actualPrice, HET: region.het }))
  const filterCount = Number(filters.search !== '') + Number(filters.status !== 'Semua') + Number(filters.jenis !== 'Semua') + Number(filters.sort !== initialFilters.sort)

  useEffect(() => {
    const restore = (location.state as { restoreScrollY?: number } | null)?.restoreScrollY
    if (typeof restore === 'number') window.requestAnimationFrame(() => window.scrollTo({ top: restore }))
  }, [location.state])

  const updateParams = (next: Partial<FilterState> & { compare?: string[] }) => {
    const values = { ...filters, ...next }
    const output = new URLSearchParams()
    if (values.search) output.set('q', values.search)
    if (values.status !== 'Semua') output.set('status', values.status)
    if (values.jenis !== 'Semua') output.set('jenis', values.jenis)
    if (values.sort !== initialFilters.sort) output.set('sort', values.sort)
    const compare = next.compare ?? selectedIds
    if (compare.length) output.set('compare', compare.join(','))
    setParams(output, { replace: true })
  }

  const toggleComparison = (id: string) => {
    if (selectedIds.includes(id)) return updateParams({ compare: selectedIds.filter((item) => item !== id) })
    if (!canAddComparison(selectedIds, id)) { setToast('Batas perbandingan tercapai: maksimal lima wilayah.'); window.setTimeout(() => setToast(''), 3200); return }
    updateParams({ compare: [...selectedIds, id] })
  }

  const returnState = () => ({ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY })

  const captureDetailContext = (event: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="/prediksi/"]')
    const id = anchor?.pathname.split('/').filter(Boolean).at(-1)
    if (id) sessionStorage.setItem(`prediction-return:${id}`, JSON.stringify(returnState()))
  }

  return <div className="container page-stack prediction-page" onClickCapture={captureDetailContext}>
    <PageIntro eyebrow="Data aktual dan kesiapan prediksi" title="Harga Wilayah" description="Harga aktual terbaru dari workbook resmi untuk 35 kabupaten/kota. Prediksi H+1 belum tersedia pada sumber dan tidak diisi dengan estimasi buatan.">
      <span className="counter-pill"><GitCompareArrows size={18} /> {selectedIds.length}/5 dibandingkan</span>
    </PageIntro>
    <aside className="data-notice" role="note"><strong>Prediksi belum tersedia.</strong><span>Kolom prediksi menampilkan “Tidak tersedia” sampai hasil model tervalidasi ditambahkan ke sumber data.</span></aside>
    <section className="filter-panel panel" aria-label="Filter data wilayah">
      <div className="filter-heading"><SlidersHorizontal size={20} /><strong>Filter data</strong>{filterCount > 0 && <span>{filterCount} aktif</span>}</div>
      <div className="filter-grid">
        <label className="filter-field search-field"><span>Cari wilayah</span><div><Search size={19} /><input type="search" value={filters.search} onChange={(event) => updateParams({ search: event.target.value })} placeholder="Contoh: Semarang" /></div></label>
        <SelectField<PriceStatus | 'Semua'> label="Posisi terhadap HET" value={filters.status} onChange={(status) => updateParams({ status })} options={['Semua', 'Di Bawah/Setara HET', 'Di Atas HET', 'Data Tidak Tersedia'].map((value) => ({ value: value as PriceStatus | 'Semua', label: value }))} />
        <SelectField<RegionKind | 'Semua'> label="Jenis wilayah" value={filters.jenis} onChange={(jenis) => updateParams({ jenis })} options={[{ value: 'Semua', label: 'Semua' }, { value: 'Kabupaten', label: 'Kabupaten' }, { value: 'Kota', label: 'Kota' }]} />
        <SelectField<SortOption> label="Urutkan" value={filters.sort} onChange={(sort) => updateParams({ sort })} options={[{ value: 'aktual-tertinggi', label: 'Harga tertinggi' }, { value: 'aktual-terendah', label: 'Harga terendah' }, { value: 'nama-az', label: 'Nama A–Z' }, { value: 'terbaru', label: 'Tanggal terbaru' }]} />
        <button type="button" className="button secondary reset-button" onClick={() => { setParams(''); setToast('Filter dan perbandingan direset.'); window.setTimeout(() => setToast(''), 2400) }} disabled={filterCount === 0 && selectedIds.length === 0}><RotateCcw size={18} /> Reset</button>
      </div>
    </section>
    <section className="results-section" aria-labelledby="hasil-title">
      <header className="results-heading"><div><h2 id="hasil-title">Daftar wilayah</h2><p>Menampilkan {visibleRegions.length} dari {regions.length} wilayah</p></div></header>
      {visibleRegions.length === 0 ? <div className="empty-state panel"><Search size={34} /><h3>Tidak ada wilayah yang sesuai</h3><p>Coba kata kunci lain atau hapus filter aktif.</p><button className="button secondary" type="button" onClick={() => updateParams(initialFilters)}>Reset filter</button></div> : <>
        <div className="table-wrap panel"><table><thead><tr><th>Peringkat</th><th>Wilayah</th><th>Harga aktual</th><th>Tanggal data</th><th>Prediksi H+1</th><th>Selisih HET</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{visibleRegions.map((region) => { const diff = getHetDifference(region.actualPrice, region.het); const selected = selectedIds.includes(region.id); return <tr key={region.id}><td><span className="rank">#{ranks.get(region.id)}</span></td><th scope="row"><strong>{region.name}</strong><small>{region.kind}</small></th><td className="numeric emphasis">{formatRupiah(region.actualPrice)}/kg</td><td>{region.actualDate ? formatDate(region.actualDate) : 'Tidak tersedia'}</td><td><span className="unavailable">Tidak tersedia</span></td><td className="numeric">{formatSignedRupiah(diff.nominal)}<small>{formatPercent(diff.percent)}</small></td><td><StatusBadge status={getStatus(region.actualPrice, region.het)} /></td><td><div className="table-actions"><Link className="icon-button" to={`/prediksi/${region.id}`} state={returnState()} aria-label={`Lihat detail ${region.kind} ${region.name}`}><ChevronRight size={20} /></Link><button type="button" className={`compare-check ${selected ? 'selected' : ''}`} onClick={() => toggleComparison(region.id)} aria-pressed={selected} aria-label={`${selected ? 'Hapus' : 'Tambahkan'} ${region.kind} ${region.name} ${selected ? 'dari' : 'ke'} perbandingan`}>{selected ? <Check size={18} /> : <GitCompareArrows size={18} />}</button></div></td></tr> })}</tbody></table></div>
        <div className="mobile-card-list">{visibleRegions.map((region) => { const diff = getHetDifference(region.actualPrice, region.het); const selected = selectedIds.includes(region.id); return <article className="region-card panel" key={region.id}><header><div><span className="rank">#{ranks.get(region.id)}</span><h3>{region.kind} {region.name}</h3></div><StatusBadge status={getStatus(region.actualPrice, region.het)} /></header><dl><div><dt>Harga aktual</dt><dd>{formatRupiah(region.actualPrice)}/kg</dd></div><div><dt>Tanggal data</dt><dd>{region.actualDate ? formatDate(region.actualDate) : 'Tidak tersedia'}</dd></div><div><dt>Prediksi H+1</dt><dd className="unavailable">Tidak tersedia</dd></div><div><dt>Selisih HET</dt><dd>{formatSignedRupiah(diff.nominal)} · {formatPercent(diff.percent)}</dd></div></dl><footer><Link className="button secondary" to={`/prediksi/${region.id}`} state={returnState()}>Lihat detail</Link><button type="button" className={`button ${selected ? 'selected-button' : 'secondary'}`} onClick={() => toggleComparison(region.id)} aria-pressed={selected}>{selected ? <><Check size={18} /> Dipilih</> : <><GitCompareArrows size={18} /> Bandingkan</>}</button></footer></article> })}</div>
      </>}
    </section>
    {selectedRegions.length > 0 ? <section className="comparison-section panel" aria-labelledby="comparison-title"><header className="panel-header"><div><span className="eyebrow">Perbandingan wilayah</span><h2 id="comparison-title">{selectedRegions.length} dari 5 wilayah dipilih</h2><p>Harga aktual dibandingkan pada satuan Rp/kg yang sama.</p></div><button type="button" className="button secondary" onClick={() => updateParams({ compare: [] })}><Trash2 size={18} /> Hapus semua</button></header><div className="comparison-chips">{selectedRegions.map((region) => <button type="button" key={region.id} onClick={() => toggleComparison(region.id)}>{region.name} <X size={16} /><span className="sr-only">Hapus dari perbandingan</span></button>)}</div><div className="compare-chart" aria-hidden="true"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 300 }}><BarChart data={comparisonData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis tickFormatter={(value: number) => `${value / 1000}rb`} /><Tooltip formatter={(value) => formatRupiah(typeof value === 'number' ? value : null)} /><Legend /><Bar dataKey="aktual" fill="var(--primary)" name="Harga aktual" isAnimationActive={false} /><Bar dataKey="HET" fill="var(--gold)" isAnimationActive={false} /></BarChart></ResponsiveContainer></div><p className="chart-summary">Ringkasan: {selectedRegions.map((region) => `${region.name} ${formatRupiah(region.actualPrice)}`).join('; ')}.</p></section> : <aside className="compare-hint"><GitCompareArrows size={20} /><span>Pilih hingga lima wilayah untuk membandingkan harga aktual.</span></aside>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}
