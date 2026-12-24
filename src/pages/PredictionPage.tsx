import { ArrowRight, CalendarClock, Search, Sparkles, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { FilterSelect, SearchField } from '../components/FilterFields'
import { FilterPopover, type ActiveFilter } from '../components/FilterPopover'
import { ListHeader } from '../components/ListHeader'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { PaginationControls } from '../components/PaginationControls'
import { PredictionNote } from '../components/PredictionNote'
import { RegionLink } from '../components/RegionLink'
import { RegionRow } from '../components/RegionRow'
import { ScrollTable } from '../components/ScrollTable'
import { ShowAllButton } from '../components/ShowAllButton'
import { StatusBadge } from '../components/StatusBadge'
import { Term } from '../components/Term'
import { dashboardMeta, regions } from '../data/dashboardData'
import { modelInfo, targetDateMetrics, targetDateResults } from '../data/researchResults'
import type { PageSize } from '../types/dashboard'
import { getPriceAxis } from '../utils/chart'
import { getPageCount, paginateItems, regionLabel, toPredictionView } from '../utils/dashboard'
import { barMotion } from '../utils/motion'
import { formatDate, formatDecimal, formatRupiah, formatShortDate, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const sortOptions = [{ value: 'prediksi-desc', label: 'Prediksi tertinggi' }, { value: 'prediksi-asc', label: 'Prediksi terendah' }, { value: 'perubahan-desc', label: 'Kenaikan terbesar' }, { value: 'perubahan-asc', label: 'Penurunan terbesar' }, { value: 'nama', label: 'Nama A–Z' }]
const actualByCode = new Map(targetDateResults.map((item) => [item.code, item.actual]))

const availabilityOptions = ['Semua', 'Tersedia', 'Tidak tersedia']

export function PredictionPage() {
  const [params, setParams] = useSearchParams()
  const [allChanges, setAllChanges] = useState(false)
  const search = params.get('q') ?? ''
  const availability = availabilityOptions.find((item) => item === params.get('ketersediaan')) ?? 'Semua'
  const sort = params.get('sort') ?? 'prediksi-desc'
  const size = (['10', '20', 'all'].includes(params.get('size') ?? '') ? params.get('size') : '10') as PageSize
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1)
  const data = useMemo(() => regions.map(toPredictionView), [])
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id-ID')
    return data.filter((region) => (!term || regionLabel(region).toLocaleLowerCase('id-ID').includes(term)) && (availability === 'Semua' || (availability === 'Tersedia' ? region.prediction !== null : region.prediction === null))).sort((a, b) => {
      if (sort === 'prediksi-asc') return (a.prediction ?? Infinity) - (b.prediction ?? Infinity)
      if (sort === 'perubahan-desc') return (b.nominalChange ?? -Infinity) - (a.nominalChange ?? -Infinity)
      if (sort === 'perubahan-asc') return (a.nominalChange ?? Infinity) - (b.nominalChange ?? Infinity)
      if (sort === 'nama') return regionLabel(a).localeCompare(regionLabel(b), 'id-ID')
      return (b.prediction ?? -Infinity) - (a.prediction ?? -Infinity)
    })
  }, [availability, data, search, sort])
  const safePage = Math.min(page, getPageCount(filtered.length, size))
  const visible = paginateItems(filtered, size, safePage)
  const available = data.filter((region) => region.prediction !== null)
  const rising = available.filter((region) => (region.nominalChange ?? 0) > 0).length
  const falling = available.filter((region) => (region.nominalChange ?? 0) < 0).length
  const byChange = [...available].sort((a, b) => Math.abs(b.nominalChange ?? 0) - Math.abs(a.nominalChange ?? 0))
  const chartData = (allChanges ? byChange : byChange.slice(0, 10)).sort((a, b) => (b.nominalChange ?? 0) - (a.nominalChange ?? 0)).map((region) => ({ ...region, label: `${region.kind === 'Kabupaten' ? 'Kab.' : 'Kota'} ${region.name}` }))
  const axis = getPriceAxis([0, ...available.map((region) => region.nominalChange ?? 0)])
  const update = (changes: Record<string, string | null>, resetPage = false) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); if (resetPage) next.set('page', '1'); return next }, { replace: true })
  const reset = () => update({ q: null, ketersediaan: null, sort: null }, true)
  const activeFilters: ActiveFilter[] = [
    ...(availability !== 'Semua' ? [{ label: availability === 'Tersedia' ? 'Prediksi tersedia' : 'Tidak tersedia', clear: () => update({ ketersediaan: null }, true) }] : []),
    ...(sort !== sortOptions[0]!.value ? [{ label: sortOptions.find((item) => item.value === sort)?.label ?? sort, clear: () => update({ sort: null }, true) }] : []),
    ...(search.trim() ? [{ label: `“${search.trim()}”`, clear: () => update({ q: null }, true) }] : []),
  ]

  useEffect(() => { document.title = `Prediksi H+1 | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack prediction-page">
    <PageIntro eyebrow="Hasil penelitian" title="Prediksi Harga H+1" description={`Prediksi harga beras medium untuk ${formatDate(modelInfo.targetDate)}, satu hari setelah data harga terakhir.`}><span className="period-chip">Target {formatDate(modelInfo.targetDate)}</span></PageIntro>
    <PredictionNote />
    <section className="metric-grid four" aria-label="Ringkasan prediksi"><MetricCard icon={Sparkles} label="Prediksi tersedia" value={`${available.length} wilayah`} context={`${data.length - available.length} wilayah tidak diprediksi`} /><MetricCard icon={TrendingUp} label="Diprediksi naik" value={`${rising} wilayah`} context="Dibanding harga terakhir" tone="warning" /><MetricCard icon={TrendingDown} label="Diprediksi turun" value={`${falling} wilayah`} context="Dibanding harga terakhir" tone="success" /><MetricCard icon={CalendarClock} label="Model" value={<Term name="LightGBM" />} context={`Dilatih dengan data sampai ${formatDate(dashboardMeta.latestDataDate)}`} tone="gold" /></section>

    <section className="panel data-section">
      <ListHeader title="Hasil prediksi" description={<>Rata-rata meleset Rp{formatDecimal(targetDateMetrics.mae)}/kg dari harga aktual (<Term name="MAE" />). <Link to="/evaluasi-model#target">Lihat evaluasinya</Link></>} active={activeFilters} count={filtered.length} page={safePage} size={size} onSize={(value) => update({ size: value, page: '1' })} filter={<FilterPopover active={activeFilters} resultCount={filtered.length} onReset={reset}>
        <FilterSelect label="Ketersediaan" value={availability} options={availabilityOptions} onChange={(value) => update({ ketersediaan: value === 'Semua' ? null : value }, true)} />
        <FilterSelect label="Urutkan" value={sort} options={sortOptions} onChange={(value) => update({ sort: value }, true)} />
        <SearchField value={search} onChange={(value) => update({ q: value || null }, true)} />
      </FilterPopover>} />
      {visible.length ? <><ScrollTable label="Tabel hasil prediksi" tall={size === 'all'}><table className="region-table"><thead><tr><th>Kabupaten/kota</th><th className="numeric">Prediksi <Term name="H+1" /> (Rp/kg)</th><th className="numeric">Perubahan (Rp/kg)</th><th className="wide-only">Prediksi terhadap <Term name="HET" /></th><th className="wide-only">Aksi</th></tr></thead><tbody>{visible.map((region) => { const actual = actualByCode.get(region.code); return <RegionRow key={region.code} name={regionLabel(region)} columns={5} badge={region.prediction === null ? <span className="availability-badge">Prediksi tidak tersedia</span> : <StatusBadge status={region.predictionHetStatus} />} action={<RegionLink className="table-action" aria-label={`Lihat prediksi ${regionLabel(region)}`} to={`/wilayah/${region.code}?tab=prediksi`}>Detail<ArrowRight size={15} aria-hidden="true" /></RegionLink>} details={[
        { label: 'Harga terakhir', value: `${formatRupiah(region.latestActual)}/kg${region.actualDate ? ` pada ${formatShortDate(region.actualDate)}` : ''}` },
        ...(region.prediction === null ? [] : [{ label: 'Perubahan dalam persen', value: formatSignedPercent(region.percentChange) }]),
        { label: `Harga aktual ${formatShortDate(modelInfo.targetDate)}`, value: actual ? `${formatRupiah(actual)}/kg` : 'Tidak tercatat' },
      ]}><td className="numeric">{region.prediction === null ? '–' : formatRupiah(region.prediction)}</td><td className="numeric">{region.prediction === null ? '–' : formatSignedRupiah(region.nominalChange)}</td></RegionRow> })}</tbody></table></ScrollTable><PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} /></> : <div className="empty-state"><Search aria-hidden="true" /><h3>Tidak ada wilayah yang cocok dengan filter</h3><button className="button secondary" type="button" onClick={reset}>Reset filter</button></div>}
    </section>

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Perubahan yang diprediksi</h2><p>{allChanges ? `Selisih prediksi seluruh ${available.length} wilayah` : 'Sepuluh selisih terbesar'} dari harga terakhir pada {formatShortDate(dashboardMeta.latestDataDate)}.</p></div></header>
      <ChartFrame className="change-chart" height={chartData.length * 26 + 60} label={`Grafik perubahan harga yang diprediksi: ${rising} wilayah naik dan ${falling} wilayah turun. Nilai lengkap ada pada tabel.`}><BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 26, left: 4 }}><CartesianGrid strokeDasharray="4 4" horizontal={false} /><XAxis type="number" domain={axis.domain} ticks={axis.ticks} tick={{ fontSize: 12 }} tickFormatter={(value: number) => formatSignedRupiah(value).replace('Rp', '')} label={{ value: 'Perubahan (Rp/kg)', position: 'insideBottom', offset: -16 }} /><YAxis dataKey="label" type="category" width={142} interval={0} tick={{ fontSize: 12 }} /><ReferenceLine x={0} stroke="var(--control-border)" /><Tooltip cursor={{ fill: 'var(--primary-soft)', opacity: .5 }} content={({ active, payload }) => { const region = active ? payload?.[0]?.payload as typeof chartData[number] | undefined : undefined; return region ? <div className="chart-tooltip"><strong>{regionLabel(region)}</strong><span>Harga terakhir {formatRupiah(region.latestActual)}/kg</span><span>Prediksi {formatRupiah(region.prediction)}/kg</span><span>Perubahan {formatSignedRupiah(region.nominalChange)}</span></div> : null }} /><Bar dataKey="nominalChange" radius={[3, 3, 3, 3]} {...barMotion()}>{chartData.map((region) => <Cell key={region.code} fill={region.nominalChange! > 0 ? 'var(--above)' : 'var(--below)'} />)}</Bar></BarChart></ChartFrame>
      <div className="chart-legend"><span><i className="above" />Diprediksi naik</span><span><i className="below" />Diprediksi turun</span></div>
      <ShowAllButton all={allChanges} total={available.length} onToggle={() => setAllChanges((value) => !value)} />
    </section>
  </div>
}
