import { ArrowRight, MapPin, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { PageIntro } from '../components/PageIntro'
import { RegionMap, type MapRegion } from '../components/RegionMap'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PriceStatus } from '../types/dashboard'
import { toRegionView } from '../utils/dashboard'
import { formatDate, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const statuses: (PriceStatus | 'Semua')[] = ['Semua', 'Di atas HET', 'Sesuai HET', 'Di bawah HET']

export function MapPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const status = statuses.includes(params.get('status') as PriceStatus) ? params.get('status') as PriceStatus : 'Semua'
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [selectedCode, setSelectedCode] = useState(params.get('wilayah') ?? '')
  const views = useMemo(() => regions.map((region) => toRegionView(region, period)), [period])
  const mapRegions: MapRegion[] = views.map((region) => ({ code: region.code, kind: region.kind, name: region.name, status: region.status, dimmed: status !== 'Semua' && region.status !== status, price: region.selectedActual, het: region.selectedHet, difference: region.difference, differencePercent: region.differencePercent, umk: region.selectedUmk }))
  const selected = views.find((region) => region.code === selectedCode) ?? null
  const matches = search.trim() ? views.filter((region) => `${region.kind} ${region.name}`.toLocaleLowerCase('id-ID').includes(search.trim().toLocaleLowerCase('id-ID'))).slice(0, 6) : []

  const persist = (code: string) => {
    setSelectedCode(code)
    setParams((current) => { const next = new URLSearchParams(current); if (code) next.set('wilayah', code); else next.delete('wilayah'); return next }, { replace: true })
  }
  const changePeriod = (value: string) => setParams((current) => { const next = new URLSearchParams(current); next.set('period', value); return next }, { replace: true })
  const changeStatus = (value: string) => setParams((current) => { const next = new URLSearchParams(current); if (value === 'Semua') next.delete('status'); else next.set('status', value); return next }, { replace: true })

  const reset = () => {
    setSearch('')
    setSelectedCode('')
    setParams((current) => { const next = new URLSearchParams(current); next.delete('wilayah'); next.delete('status'); return next }, { replace: true })
  }
  const shown = mapRegions.filter((region) => !region.dimmed).length

  useEffect(() => { document.title = `Peta Wilayah | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack map-page">
    <PageIntro eyebrow="Eksplorasi data" title="Peta Wilayah" description="Pilih wilayah di peta atau cari namanya untuk melihat harga dan statusnya terhadap HET."><span className="period-chip">Data sampai {formatDate(dashboardMeta.latestDataDate)}</span></PageIntro>
    <section className="filter-panel map-filters"><label>Periode<select value={period} onChange={(event) => changePeriod(event.target.value)}>{periods.map((item) => <option key={item}>{item}</option>)}</select></label><label>Status HET<select value={status} onChange={(event) => changeStatus(event.target.value)}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><label className="search-field map-search"><span>Cari wilayah</span><div><Search size={18} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kabupaten/kota" /></div>{search.trim() && matches.length === 0 && <div className="search-results"><p>Wilayah tidak ditemukan</p></div>}{matches.length > 0 && <div className="search-results">{matches.map((region) => <button type="button" key={region.code} onClick={() => { persist(region.code); setSearch('') }}>{region.kind} {region.name}</button>)}</div>}</label><button type="button" className="button ghost" onClick={reset}>Reset filter</button></section>
    <p className="result-count" role="status">{status === 'Semua' ? 'Semua 35 wilayah ditampilkan.' : `${shown} wilayah berstatus ${status.toLowerCase().replace('het', 'HET')}. Wilayah lain diredupkan.`}</p>
    <section className="map-explorer"><div className="map-canvas panel"><RegionMap regions={mapRegions} selectedCode={selectedCode} onSelect={persist} title="Peta eksplorasi harga beras Jawa Tengah" /></div><aside className="map-summary" aria-live="polite">{selected ? <><span className="eyebrow">Wilayah terpilih</span><div className="summary-title"><MapPin /><div><h2>{selected.kind} {selected.name}</h2></div></div><StatusBadge status={selected.status} /><dl><div><dt>Harga {selected.selectedActualDate && formatDate(selected.selectedActualDate)}</dt><dd>{formatRupiah(selected.selectedActual)}/kg</dd></div><div><dt>HET</dt><dd>{formatRupiah(selected.selectedHet)}/kg</dd></div><div><dt>Selisih</dt><dd>{formatSignedRupiah(selected.difference)} · {formatSignedPercent(selected.differencePercent)}</dd></div><div><dt>UMK {selected.selectedUmkYear ?? period}</dt><dd>{formatRupiah(selected.selectedUmk)}/bulan</dd></div></dl><Link className="button primary" to={`/wilayah/${selected.code}?period=${period}`} state={{ returnTo: `${location.pathname}${location.search}`, scrollY: window.scrollY }}>Buka detail wilayah<ArrowRight size={18} /></Link></> : <div className="map-empty"><MapPin size={34} /><h2>Pilih satu wilayah</h2><p>Klik salah satu wilayah di peta. Harga, HET, dan UMK wilayah itu akan muncul di sini.</p></div>}</aside></section>
    <p className="source-note">Batas wilayah tahun 2020 dari geoBoundaries (sumber asli BPS, WFP, dan OCHA ROAP), lisensi CC BY 3.0 IGO.</p>
  </div>
}
