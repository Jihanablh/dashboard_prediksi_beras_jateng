import { ArrowRight, MapPin, Pause, Play, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'
import { RegionMap, type MapRegion } from '../components/RegionMap'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PriceStatus } from '../types/dashboard'
import { average, getStatusCounts, toRegionView } from '../utils/dashboard'
import { formatDate, formatDateRange, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const statuses = [['Di atas HET', 'above'], ['Sesuai HET', 'equal'], ['Di bawah HET', 'below']] as const
const timeline = [...periods].reverse()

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
  const observed = formatDateRange(views.flatMap((region) => region.selectedActualDate ?? []))
  const selected = views.find((region) => region.code === selectedCode) ?? null
  const matches = search.trim() ? views.filter((region) => `${region.kind} ${region.name}`.toLocaleLowerCase('id-ID').includes(search.trim().toLocaleLowerCase('id-ID'))).slice(0, 6) : []
  const shown = mapRegions.filter((region) => !region.dimmed).length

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
    <PageIntro eyebrow="Eksplorasi data" title="Peta Wilayah" description="Pilih wilayah di peta untuk melihat harganya, atau putar tahunnya untuk melihat perubahan status terhadap HET."><span className="period-chip">Data sampai {formatDate(dashboardMeta.latestDataDate)}</span></PageIntro>
    <section className="map-stage" aria-label="Peta interaktif">
      <div className="map-card map-layers">
        <label className="search-field map-search"><span>Cari wilayah</span><div><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Contoh: Kudus" /></div></label>
        {search.trim() && <div className="search-results">{matches.length ? matches.map((region) => <button type="button" key={region.code} onClick={() => { select(region.code); setSearch('') }}>{region.kind} {region.name}</button>) : <p>Wilayah tidak ditemukan</p>}</div>}
        <div className="layer-list" role="group" aria-label="Status HET">
          <h2>Status terhadap HET</h2>
          {statuses.map(([name, tone]) => <button type="button" key={name} aria-pressed={status === name} className={status !== 'Semua' && status !== name ? 'is-off' : ''} onClick={() => setParam('status', status === name ? null : name)}><i className={tone} aria-hidden="true" /><span>{name}</span><strong>{counts[name]}</strong></button>)}
        </div>
        <p className="result-count" role="status">{status === 'Semua' ? 'Semua 35 wilayah ditampilkan.' : `${shown} wilayah ${status.toLowerCase().replace('het', 'HET')}. Wilayah lain diredupkan.`}</p>
        <button type="button" className="button ghost" onClick={reset}>Reset filter</button>
      </div>

      <RegionMap regions={mapRegions} selectedCode={selectedCode} onSelect={select} zoomable legend={false} title="Peta eksplorasi harga beras Jawa Tengah" />

      <aside className="map-card map-summary" aria-live="polite">{selected ? <div className="summary-body" key={selected.code}>
        <div className="summary-title"><h2>{selected.kind} {selected.name}</h2><button type="button" className="icon-button" aria-label="Hapus pilihan wilayah" onClick={() => select('')}><X size={18} aria-hidden="true" /></button></div>
        <StatusBadge status={selected.status} />
        <p className="summary-price"><span>Harga {selected.selectedActualDate && formatDate(selected.selectedActualDate)}</span><strong>{formatRupiah(selected.selectedActual)}<small>/kg</small></strong></p>
        <dl><div><dt>HET</dt><dd>{formatRupiah(selected.selectedHet)}/kg</dd></div><div><dt>Selisih</dt><dd>{formatSignedRupiah(selected.difference)} ({formatSignedPercent(selected.differencePercent)})</dd></div><div><dt>UMK {selected.selectedUmkYear ?? period}</dt><dd>{formatRupiah(selected.selectedUmk)}/bulan</dd></div></dl>
        <Link className="button primary" to={`/wilayah/${selected.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Buka detail wilayah<ArrowRight size={18} aria-hidden="true" /></Link>
      </div> : <div className="summary-body">
        <h2>Jawa Tengah {period}</h2>
        <p className="summary-price"><span>Rata-rata harga terakhir</span><strong>{formatRupiah(average(views.map((region) => region.selectedActual)))}<small>/kg</small></strong></p>
        <p>Dari harga terakhir tiap wilayah pada {observed}.</p>
        <p className="map-empty"><MapPin size={18} aria-hidden="true" />Klik satu wilayah untuk melihat harga, HET, dan UMK-nya.</p>
      </div>}</aside>

      <div className="map-timeline" role="group" aria-label="Periode">
        <button type="button" className="play-button" onClick={togglePlay} aria-label={playing ? 'Jeda putaran tahun' : 'Putar perubahan tiap tahun'}>{playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}</button>
        <div>{timeline.map((item) => <button type="button" key={item} aria-pressed={item === period} onClick={() => { setPlaying(false); setParam('period', item) }}>{item}</button>)}</div>
      </div>
    </section>
    <p className="source-note">Batas wilayah tahun 2020 dari geoBoundaries (sumber asli BPS, WFP, dan OCHA ROAP), lisensi CC BY 3.0 IGO.</p>
  </div>
}
