import { ArrowRight, CalendarClock, Search, Sparkles, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/ChartFrame'
import { FilterSelect, SearchField } from '../components/FilterFields'
import { FilterPopover, type ActiveFilter } from '../components/FilterPopover'
import { MetricCard } from '../components/MetricCard'
import { PageIntro } from '../components/PageIntro'
import { PageSizeControl, PaginationControls } from '../components/PaginationControls'
import { PredictionNote } from '../components/PredictionNote'
import { ScrollTable } from '../components/ScrollTable'
import { StatusBadge } from '../components/StatusBadge'
import { TermHelp } from '../components/TermHelp'
import { dashboardMeta, regions } from '../data/dashboardData'
import { modelInfo, targetDateMetrics, targetDateResults } from '../data/researchResults'
import type { PageSize } from '../types/dashboard'
import { getPriceAxis } from '../utils/chart'
import { getPageCount, paginateItems, regionLabel, toPredictionView } from '../utils/dashboard'
import { barMotion } from '../utils/motion'
import { formatDate, formatDecimal, formatRupiah, formatShortDate, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const sortOptions = [{ value: 'prediksi-desc', label: 'Prediksi tertinggi' }, { value: 'prediksi-asc', label: 'Prediksi terendah' }, { value: 'perubahan-desc', label: 'Kenaikan terbesar' }, { value: 'perubahan-asc', label: 'Penurunan terbesar' }, { value: 'nama', label: 'Nama A–Z' }]
const actualByCode = new Map(targetDateResults.map((item) => [item.code, item.actual]))

export function PredictionPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const search = params.get('q') ?? ''
  const availability = params.get('ketersediaan') ?? 'Semua'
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
  const chartData = [...available].sort((a, b) => (b.nominalChange ?? 0) - (a.nominalChange ?? 0)).map((region) => ({ ...region, label: `${region.kind === 'Kabupaten' ? 'Kab.' : 'Kota'} ${region.name}` }))
  const axis = getPriceAxis([0, ...available.map((region) => region.nominalChange ?? 0)])
  const update = (changes: Record<string, string | null>, resetPage = false) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); if (resetPage) next.set('page', '1'); return next }, { replace: true })
  const reset = () => setParams({})
  const activeFilters: ActiveFilter[] = [
    ...(availability !== 'Semua' ? [{ label: availability === 'Tersedia' ? 'Prediksi tersedia' : 'Belum tersedia', clear: () => update({ ketersediaan: null }, true) }] : []),
    ...(sort !== sortOptions[0]!.value ? [{ label: sortOptions.find((item) => item.value === sort)?.label ?? sort, clear: () => update({ sort: null }, true) }] : []),
    ...(search.trim() ? [{ label: `“${search.trim()}”`, clear: () => update({ q: null }, true) }] : []),
  ]

  useEffect(() => { document.title = `Prediksi H+1 | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack prediction-page">
    <PageIntro eyebrow="Hasil penelitian" title="Prediksi Harga H+1" description={`Prediksi harga beras medium untuk ${formatDate(modelInfo.targetDate)}, satu hari setelah data harga terakhir.`}><span className="period-chip">Target {formatDate(modelInfo.targetDate)}</span></PageIntro>
    <PredictionNote />
    <section className="metric-grid four" aria-label="Ringkasan prediksi"><MetricCard icon={Sparkles} label="Prediksi tersedia" value={`${available.length} wilayah`} context={`${data.length - available.length} wilayah tidak diprediksi`} /><MetricCard icon={TrendingUp} label="Diprediksi naik" value={`${rising} wilayah`} context="Dibanding harga terakhir" tone="warning" /><MetricCard icon={TrendingDown} label="Diprediksi turun" value={`${falling} wilayah`} context="Dibanding harga terakhir" tone="success" /><MetricCard icon={CalendarClock} label="Model" value={modelInfo.name} context={`Dilatih dengan data sampai ${formatDate(dashboardMeta.latestDataDate)}`} tone="gold" /></section>
    <TermHelp items={['H+1', 'HET', 'LightGBM', 'MAE']} />

    <section className="panel chart-panel"><header className="panel-header"><div><h2>Perubahan yang diprediksi</h2><p>Selisih prediksi {formatShortDate(modelInfo.targetDate)} dari harga terakhir pada {formatShortDate(dashboardMeta.latestDataDate)}, untuk {available.length} wilayah yang memiliki prediksi.</p></div></header>
      <ChartFrame className="change-chart" label={`Grafik perubahan harga yang diprediksi: ${rising} wilayah naik dan ${falling} wilayah turun. Nilai lengkap ada pada tabel.`}><BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 26, left: 4 }}><CartesianGrid strokeDasharray="4 4" horizontal={false} /><XAxis type="number" domain={axis.domain} ticks={axis.ticks} tick={{ fontSize: 12 }} tickFormatter={(value: number) => formatSignedRupiah(value).replace('Rp', '')} label={{ value: 'Perubahan (Rp/kg)', position: 'insideBottom', offset: -16 }} /><YAxis dataKey="label" type="category" width={142} interval={0} tick={{ fontSize: 12 }} /><ReferenceLine x={0} stroke="var(--control-border)" /><Tooltip cursor={{ fill: 'var(--primary-soft)', opacity: .5 }} content={({ active, payload }) => { const region = active ? payload?.[0]?.payload as typeof chartData[number] | undefined : undefined; return region ? <div className="chart-tooltip"><strong>{regionLabel(region)}</strong><span>Harga terakhir {formatRupiah(region.latestActual)}/kg</span><span>Prediksi {formatRupiah(region.prediction)}/kg</span><span>Perubahan {formatSignedRupiah(region.nominalChange)}</span></div> : null }} /><Bar dataKey="nominalChange" radius={[3, 3, 3, 3]} {...barMotion()}>{chartData.map((region) => <Cell key={region.code} fill={region.nominalChange! > 0 ? 'var(--above)' : 'var(--below)'} />)}</Bar></BarChart></ChartFrame>
      <div className="chart-legend"><span><i className="above" />Diprediksi naik</span><span><i className="below" />Diprediksi turun</span></div>
    </section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Tabel hasil prediksi</h2><p>Pada {available.length} wilayah yang diprediksi, rata-rata selisih dengan harga aktual {formatShortDate(modelInfo.targetDate)} adalah Rp{formatDecimal(targetDateMetrics.mae)}/kg. <Link to="/evaluasi-model#target">Lihat evaluasinya</Link></p></div><PageSizeControl count={filtered.length} page={safePage} size={size} onSize={(value) => update({ size: value, page: '1' })} /></header>
      <FilterPopover active={activeFilters} resultCount={filtered.length} onReset={reset}>
        <FilterSelect label="Ketersediaan" value={availability} options={['Semua', 'Tersedia', 'Belum tersedia']} onChange={(value) => update({ ketersediaan: value === 'Semua' ? null : value }, true)} />
        <FilterSelect label="Urutkan" value={sort} options={sortOptions} onChange={(value) => update({ sort: value }, true)} />
        <SearchField value={search} onChange={(value) => update({ q: value || null }, true)} />
      </FilterPopover>
      {visible.length ? <><ScrollTable label="Tabel hasil prediksi" tall={size === 'all'}><table><thead><tr><th>Kabupaten/kota</th><th className="numeric">Harga terakhir (Rp/kg)</th><th className="numeric">Prediksi H+1 (Rp/kg)</th><th className="numeric">Perubahan</th><th>Prediksi terhadap HET</th><th className="numeric">Harga aktual {formatShortDate(modelInfo.targetDate)}</th><th>Aksi</th></tr></thead><tbody>{visible.map((region) => <tr key={region.code}><th scope="row">{regionLabel(region)}</th><td className="numeric">{formatRupiah(region.latestActual)}<small>{region.actualDate && formatShortDate(region.actualDate)}</small></td><td className="numeric">{region.prediction === null ? 'Tidak tersedia' : formatRupiah(region.prediction)}</td><td className="numeric">{region.prediction === null ? '–' : <>{formatSignedRupiah(region.nominalChange)}<small>{formatSignedPercent(region.percentChange)}</small></>}</td><td>{region.prediction === null ? <span className="availability-badge">Prediksi tidak tersedia</span> : <StatusBadge status={region.predictionHetStatus} />}</td><td className="numeric">{actualByCode.get(region.code) ? formatRupiah(actualByCode.get(region.code)!) : 'Tidak tercatat'}</td><td><Link className="table-action" aria-label={`Lihat prediksi ${regionLabel(region)}`} to={`/wilayah/${region.code}?tab=prediksi`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Detail<ArrowRight size={15} aria-hidden="true" /></Link></td></tr>)}</tbody></table></ScrollTable><PaginationControls count={filtered.length} page={safePage} size={size} onPage={(value) => update({ page: String(value) })} /></> : <div className="empty-state"><Search aria-hidden="true" /><h3>Tidak ada wilayah yang cocok dengan filter</h3><button className="button secondary" type="button" onClick={reset}>Reset filter</button></div>}
    </section>
  </div>
}
