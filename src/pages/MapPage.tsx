import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { SearchField } from '../components/FilterFields'
import { PageIntro } from '../components/PageIntro'
import { RegionMap, type MapRegion } from '../components/RegionMap'
import { StatusBadge } from '../components/StatusBadge'
import { Term } from '../components/Term'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PriceStatus } from '../types/dashboard'
import { average, getRank, getStatusCounts, regionLabel, toRegionView } from '../utils/dashboard'
import { formatDate, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const statuses = [['Di atas HET', 'above'], ['Sesuai HET', 'equal'], ['Di bawah HET', 'below']] as const
const toneOf: Record<PriceStatus, string> = { 'Di atas HET': 'above', 'Sesuai HET': 'equal', 'Di bawah HET': 'below', 'Data tidak tersedia': 'unavailable' }
const timeline = [...periods].reverse()
const yearly = timeline.map((year) => { const views = regions.map((region) => toRegionView(region, year)); return { year, counts: getStatusCounts(views), mean: average(views.map((region) => region.selectedActual)) } })

export function MapPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const status = statuses.some(([name]) => name === params.get('status')) ? params.get('status') as PriceStatus : 'Semua'
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [selectedCode, setSelectedCode] = useState(params.get('wilayah') ?? '')
  const [playing, setPlaying] = useState(false)
  const views = useMemo(() => regions.map((region) => toRegionView(region, period)), [period])
  const mapRegions: MapRegion[] = views.map((region) => ({ code: region.code, kind: region.kind, name: region.name, status: region.status, dimmed: status !== 'Semua' && region.status !== status, price: region.selectedActual, het: region.selectedHet, difference: region.difference, differencePercent: region.differencePercent, umk: region.selectedUmk }))
  const counts = getStatusCounts(views)
  const prices = views.map((region) => region.selectedActual).filter((value): value is number => value !== null)
  const selected = views.find((region) => region.code === selectedCode) ?? null
  const term = search.trim().toLocaleLowerCase('id-ID')
  const listed = views.filter((region) => (status === 'Semua' || region.status === status) && regionLabel(region).toLocaleLowerCase('id-ID').includes(term)).sort((a, b) => (b.selectedActual ?? -Infinity) - (a.selectedActual ?? -Infinity))

  // Dibaca dari alamat terbaru agar dua klik beruntun tidak saling menimpa.
  const setParam = (key: string, value: string | null) => setParams(() => { const next = new URLSearchParams(window.location.search); if (value) next.set(key, value); else next.delete(key); return next }, { replace: true })
  const select = (code: string) => { setSelectedCode(code); setParam('wilayah', code || null) }
  const reset = () => {
    setSearch('')
    setSelectedCode('')
    setParams(() => { const next = new URLSearchParams(window.location.search); next.delete('wilayah'); next.delete('status'); return next }, { replace: true })
  }
  const togglePlay = () => {
    if (!playing && period === timeline.at(-1)) setParam('period', timeline[0]!)
    setPlaying((value) => !value)
  }

  useEffect(() => { document.title = `Peta Wilayah | ${dashboardMeta.title}` }, [])
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      const index = timeline.indexOf(period)
      if (index >= timeline.length - 1) { setPlaying(false); return }
      setParams(() => { const next = new URLSearchParams(window.location.search); next.set('period', timeline[index + 1]!); return next }, { replace: true })
      if (index + 1 === timeline.length - 1) setPlaying(false)
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [playing, period, setParams])

  return <div className="container page-stack map-page">
    <PageIntro eyebrow="Eksplorasi data" title="Peta Wilayah" description="Pilih wilayah di peta atau dari daftar untuk melihat harganya, lalu putar tahunnya untuk melihat perubahan status terhadap HET."><span className="period-chip">Data sampai {formatDate(dashboardMeta.latestDataDate)}</span></PageIntro>
    <section className="map-stage" aria-label="Peta interaktif">
      <div className="map-canvas">
        <div className="map-toolbar">
          <div className="map-timeline" role="group" aria-label="Periode">
            <button type="button" className="play-button" onClick={togglePlay} aria-label={playing ? 'Jeda putaran tahun' : 'Putar perubahan tiap tahun'}>{playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</button>
            <div>{timeline.map((item) => <button type="button" key={item} aria-pressed={item === period} onClick={() => { setPlaying(false); setParam('period', item) }}>{item}</button>)}</div>
          </div>
          <div className="map-status" role="group" aria-label="Saring menurut status HET">
            {statuses.map(([name, tone]) => <button type="button" key={name} aria-pressed={status === name} className={status !== 'Semua' && status !== name ? 'is-off' : ''} onClick={() => setParam('status', status === name ? null : name)}><i className={tone} aria-hidden="true" /><span>{name}</span><strong>{counts[name]}</strong></button>)}
            {status !== 'Semua' && <button type="button" className="map-clear" onClick={reset}><X size={15} aria-hidden="true" />Reset filter</button>}
          </div>
        </div>
        <RegionMap regions={mapRegions} selectedCode={selectedCode} onSelect={select} zoomable legend={false} title="Peta eksplorasi harga beras Jawa Tengah" />
      </div>

      <aside className="map-side" aria-label="Rincian wilayah">{selected ? <div className="summary-body" key={selected.code}>
        <button type="button" className="text-link" onClick={() => select('')}><ArrowLeft size={17} aria-hidden="true" />Semua wilayah</button>
        <div className="summary-title"><h2>{regionLabel(selected)}</h2><StatusBadge status={selected.status} /></div>
        <p className="summary-price"><span>Harga {selected.selectedActualDate && formatDate(selected.selectedActualDate)}</span><strong>{formatRupiah(selected.selectedActual)}<small>/kg</small></strong></p>
        {selected.selectedActual !== null && selected.selectedHet !== null && <div className="price-compare" aria-hidden="true">
          <span>Harga<b><i className={toneOf[selected.status]} style={{ width: `${selected.selectedActual / Math.max(selected.selectedActual, selected.selectedHet) * 100}%` }} /></b></span>
          <span>HET<b><i style={{ width: `${selected.selectedHet / Math.max(selected.selectedActual, selected.selectedHet) * 100}%` }} /></b></span>
        </div>}
        <dl><div><dt><Term name="HET" /></dt><dd>{formatRupiah(selected.selectedHet)}/kg</dd></div><div><dt>Selisih</dt><dd>{formatSignedRupiah(selected.difference)} ({formatSignedPercent(selected.differencePercent)})</dd></div><div><dt>Peringkat harga</dt><dd>{getRank(selected.selectedActual, prices) ?? '–'} tertinggi dari {prices.length}</dd></div><div><dt><Term name="UMK" /> {selected.selectedUmkYear ?? period}</dt><dd>{formatRupiah(selected.selectedUmk)}/bulan</dd></div></dl>
        <Link className="button primary" to={`/wilayah/${selected.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Buka detail wilayah<ArrowRight size={18} aria-hidden="true" /></Link>
      </div> : <div className="region-list">
        <p className="summary-price"><span>Rata-rata harga terakhir {period}</span><strong>{formatRupiah(average(prices))}<small>/kg</small></strong></p>
        <SearchField value={search} placeholder="Contoh: Kudus" onChange={setSearch} />
        <p className="result-count" role="status">{listed.length} wilayah, dari harga tertinggi</p>
        {listed.length ? <ol tabIndex={0} aria-label="Daftar harga wilayah">{listed.map((region) => <li key={region.code}><button type="button" onClick={() => { select(region.code); setSearch('') }}><i className={toneOf[region.status]} aria-hidden="true" /><span>{regionLabel(region)}<small>{region.status}</small></span><strong>{formatRupiah(region.selectedActual)}</strong></button></li>)}</ol> : <p className="list-empty">Wilayah tidak ditemukan. Coba nama lain atau hapus filter statusnya.</p>}
      </div>}</aside>
    </section>

    <section className="panel data-section"><header className="panel-header"><div><h2>Perubahan status tiap tahun</h2><p>Jumlah wilayah di atas, sesuai, dan di bawah HET dari harga terakhir setiap tahun. Pilih satu tahun untuk melihatnya di peta.</p></div></header>
      <div className="year-rows">{yearly.map((row) => <button type="button" key={row.year} aria-pressed={row.year === period} aria-label={`Tampilkan ${row.year} di peta: ${statuses.map(([name]) => `${row.counts[name]} ${name}`).join(', ')}`} onClick={() => { setPlaying(false); setParam('period', row.year) }}>
        <strong>{row.year}</strong>
        <span className="year-bar">{statuses.filter(([name]) => row.counts[name] > 0).map(([name, tone]) => <i key={name} className={tone} style={{ flexGrow: row.counts[name] }}>{row.counts[name]}</i>)}</span>
        <span className="year-mean">{formatRupiah(row.mean)}<small>rata-rata/kg</small></span>
      </button>)}</div>
      <div className="chart-legend">{statuses.map(([name, tone]) => <span key={name}><i className={tone} />{name}</span>)}</div>
    </section>
    <p className="source-note">Batas wilayah tahun 2020 dari geoBoundaries (sumber asli BPS, WFP, dan OCHA ROAP), lisensi CC BY 3.0 IGO.</p>
  </div>
}
