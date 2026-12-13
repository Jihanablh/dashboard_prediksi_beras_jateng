import { geoMercator, geoPath } from 'd3-geo'
import { AlertCircle, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { RegionView } from '../types/dashboard'
import type { RegionFeatureCollection, RegionGeometry } from '../types/geo'
import { formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'
import { StatusBadge } from './StatusBadge'

const colors = {
  'Di atas HET': 'var(--above)',
  'Sesuai HET': 'var(--equal)',
  'Di bawah HET': 'var(--below)',
  'Data tidak tersedia': 'var(--unavailable)',
} as const

// d3-geo uses clockwise exterior rings for spherical polygons, the inverse of
// RFC 7946 GeoJSON winding. Reverse only in memory for projection; bundled
// GeoJSON remains standards-compliant and checksum-stable.
const geometryForD3 = (geometry: RegionGeometry): RegionGeometry => geometry.type === 'Polygon'
  ? { ...geometry, coordinates: geometry.coordinates.map((ring) => [...ring].reverse()) }
  : { ...geometry, coordinates: geometry.coordinates.map((polygon) => polygon.map((ring) => [...ring].reverse())) }

type Props = {
  regions: readonly RegionView[]
  currentCode?: string
  compact?: boolean
  interactive?: boolean
  title?: string
}

export function RegionMap({ regions, currentCode, compact = false, interactive = true, title = 'Peta 35 kabupaten/kota Jawa Tengah' }: Props) {
  const [geometry, setGeometry] = useState<RegionFeatureCollection | null>(null)
  const [error, setError] = useState(false)
  const [active, setActive] = useState<{ code: string; x: number; y: number } | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const byCode = useMemo(() => new Map(regions.map((region) => [region.code, region])), [regions])
  const width = 1000
  const height = compact ? 460 : 590

  useEffect(() => {
    const controller = new AbortController()
    fetch('/data/maps/jateng-35.geojson', { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json() as Promise<RegionFeatureCollection> })
      .then((data) => {
        if (data.features.length !== 35 || new Set(data.features.map((feature) => feature.properties.bpsCode)).size !== 35) throw new Error('Jumlah/kode fitur peta tidak valid.')
        setGeometry(data)
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
          console.error('Peta Jawa Tengah gagal dimuat.', reason)
          setError(true)
        }
      })
    return () => controller.abort()
  }, [])

  const paths = useMemo(() => {
    if (!geometry) return []
    const projectedCollection = { ...geometry, features: geometry.features.map((feature) => ({ ...feature, geometry: geometryForD3(feature.geometry) })) }
    const projection = geoMercator().fitExtent([[28, 28], [width - 28, height - 28]], projectedCollection as never)
    const makePath = geoPath(projection)
    return projectedCollection.features.map((feature) => ({ feature, path: makePath(feature as never) ?? '' }))
  }, [geometry, height])

  const show = (event: React.MouseEvent<SVGPathElement> | React.FocusEvent<SVGPathElement>, code: string) => {
    const box = wrapperRef.current?.getBoundingClientRect()
    const target = event.currentTarget.getBoundingClientRect()
    if (!box) return
    const x = Math.min(Math.max(target.left + target.width / 2 - box.left, 132), box.width - 132)
    const y = Math.min(Math.max(target.top - box.top, 130), box.height - 24)
    setActive({ code, x, y })
  }
  const open = (code: string) => {
    if (!interactive) return
    navigate(`/wilayah/${code}${location.search}`, { state: { returnTo: `/${location.search}`, scrollY: window.scrollY } })
  }
  const onKey = (event: React.KeyboardEvent<SVGPathElement>, code: string) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(code) }
    if (event.key === 'Escape') setActive(null)
  }
  const selected = active ? byCode.get(active.code) : currentCode ? byCode.get(currentCode) : undefined

  if (error) return <div className="map-state" role="alert"><AlertCircle size={28} /><strong>Peta belum dapat dimuat</strong><span>Data wilayah tetap tersedia melalui grafik dan tabel.</span><button className="button secondary" type="button" onClick={() => window.location.reload()}>Muat ulang</button></div>
  if (!geometry) return <div className="map-skeleton" role="status"><span>Memuat geometri 35 wilayah…</span></div>

  return <div className={`region-map ${compact ? 'compact' : ''}`} ref={wrapperRef}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`map-title-${compact ? 'compact' : 'full'} map-desc-${compact ? 'compact' : 'full'}`}>
      <title id={`map-title-${compact ? 'compact' : 'full'}`}>{title}</title>
      <desc id={`map-desc-${compact ? 'compact' : 'full'}`}>Peta vektor 35 kabupaten/kota. Warna dan pola menunjukkan status harga aktual terhadap HET. Gunakan Tab lalu Enter untuk membuka detail wilayah.</desc>
      <defs>
        <pattern id="map-unavailable" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="var(--unavailable)" /><line x1="0" y1="0" x2="0" y2="12" stroke="var(--map-pattern)" strokeWidth="4" /></pattern>
      </defs>
      <g className="map-features">
        {paths.map(({ feature, path }) => {
          const region = byCode.get(feature.properties.bpsCode)
          const isCurrent = currentCode === feature.properties.bpsCode
          const isActive = active?.code === feature.properties.bpsCode
          const fill = region?.status === 'Data tidak tersedia' ? 'url(#map-unavailable)' : colors[region?.status ?? 'Data tidak tersedia']
          const label = region ? `${region.kind} ${region.name}: ${region.status}, harga aktual ${formatRupiah(region.selectedActual)}` : feature.properties.name
          return <path key={feature.properties.bpsCode} d={path} data-bps-code={feature.properties.bpsCode} className={`${isCurrent ? 'is-current' : ''} ${isActive ? 'is-active' : ''}`} fill={fill} role={interactive ? 'link' : undefined} tabIndex={interactive ? 0 : -1} aria-label={label} onMouseEnter={(event) => show(event, feature.properties.bpsCode)} onMouseMove={(event) => show(event, feature.properties.bpsCode)} onMouseLeave={() => { if (!currentCode) setActive(null) }} onFocus={(event) => show(event, feature.properties.bpsCode)} onBlur={() => { if (!currentCode) setActive(null) }} onClick={() => open(feature.properties.bpsCode)} onKeyDown={(event) => onKey(event, feature.properties.bpsCode)} />
        })}
      </g>
    </svg>
    {!compact && <div className="map-toolbar"><button type="button" className="button secondary map-reset" onClick={() => setActive(null)}><RotateCcw size={17} /> Reset sorotan</button></div>}
    {!compact && <div className="map-legend" aria-label="Legenda status peta">{Object.entries(colors).map(([status, color]) => <span key={status}><i className={status === 'Data tidak tersedia' ? 'pattern' : ''} style={{ background: status === 'Data tidak tersedia' ? undefined : color }} />{status}</span>)}</div>}
    {selected && !compact && <div className="map-tooltip" role="status" style={active ? { left: active.x, top: active.y } : { right: 12, top: 12 }}>
      <strong>{selected.kind} {selected.name}</strong>
      <dl><div><dt>Harga aktual</dt><dd>{formatRupiah(selected.selectedActual)}/kg</dd></div><div><dt>HET</dt><dd>{formatRupiah(selected.selectedHet)}/kg</dd></div><div><dt>Selisih</dt><dd>{formatSignedRupiah(selected.difference)} · {formatSignedPercent(selected.differencePercent)}</dd></div><div><dt>UMK</dt><dd>{formatRupiah(selected.selectedUmk)}/bulan</dd></div></dl>
      <StatusBadge status={selected.status} />
    </div>}
    <p className="sr-only">Peta memuat {paths.length} fitur dan {regions.length} data wilayah yang digabungkan dengan kode BPS.</p>
  </div>
}
