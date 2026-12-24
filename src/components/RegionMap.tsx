import { geoMercator, geoPath } from 'd3-geo'
import { AlertCircle, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PriceStatus } from '../types/dashboard'
import type { RegionFeatureCollection, RegionGeometry } from '../types/geo'
import { formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'
import { StatusBadge } from './StatusBadge'

export type MapRegion = {
  code: string
  kind: string
  name: string
  status: PriceStatus
  /** Diredupkan karena tidak cocok dengan filter; statusnya tetap benar. */
  dimmed?: boolean
  price?: number | null
  het?: number | null
  difference?: number | null
  differencePercent?: number | null
  umk?: number | null
  selectedActual?: number | null
  selectedHet?: number | null
  selectedUmk?: number | null
}

const colors: Record<PriceStatus, string> = {
  'Di atas HET': 'var(--above)',
  'Sesuai HET': 'var(--equal)',
  'Di bawah HET': 'var(--below)',
  'Data tidak tersedia': 'var(--unavailable)',
}

const geometryForD3 = (geometry: RegionGeometry): RegionGeometry => geometry.type === 'Polygon'
  ? { ...geometry, coordinates: geometry.coordinates.map((ring) => [...ring].reverse()) }
  : { ...geometry, coordinates: geometry.coordinates.map((polygon) => polygon.map((ring) => [...ring].reverse())) }

const polygonLatitude = (polygon: number[][][]) => {
  const points = polygon.flat()
  return points.reduce((sum, point) => sum + point[1]!, 0) / Math.max(points.length, 1)
}

const splitIslands = (geometry: RegionGeometry) => {
  if (geometry.type !== 'MultiPolygon') return { mainland: geometry, islands: null }
  const mainland = geometry.coordinates.filter((polygon) => polygonLatitude(polygon) < -6.15)
  const islands = geometry.coordinates.filter((polygon) => polygonLatitude(polygon) >= -6.15)
  return {
    mainland: { type: 'MultiPolygon' as const, coordinates: mainland.length ? mainland : geometry.coordinates },
    islands: islands.length ? { type: 'MultiPolygon' as const, coordinates: islands } : null,
  }
}

type Props = {
  regions: readonly MapRegion[]
  selectedCode?: string
  onSelect?: (code: string) => void
  compact?: boolean
  interactive?: boolean
  title?: string
  priceLabel?: string
}

export function RegionMap({ regions, selectedCode, onSelect, compact = false, interactive = true, title = 'Peta 35 kabupaten/kota Jawa Tengah', priceLabel = 'Harga' }: Props) {
  const [geometry, setGeometry] = useState<RegionFeatureCollection | null>(null)
  const [error, setError] = useState(false)
  const [active, setActive] = useState<{ code: string; x: number; y: number } | null>(null)
  const byCode = useMemo(() => new Map(regions.map((region) => [region.code, region])), [regions])
  const width = 920
  const height = compact ? 410 : 600

  useEffect(() => {
    const controller = new AbortController()
    fetch('/data/maps/jateng-35.geojson', { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json() as Promise<RegionFeatureCollection> })
      .then((data) => {
        if (data.features.length !== 35 || new Set(data.features.map((feature) => feature.properties.bpsCode)).size !== 35) throw new Error('Jumlah atau kode fitur peta tidak valid.')
        setGeometry(data)
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === 'AbortError')) { console.error('Peta Jawa Tengah gagal dimuat.', reason); setError(true) }
      })
    return () => controller.abort()
  }, [])

  const projectionData = useMemo(() => {
    if (!geometry) return null
    const features = geometry.features.map((feature) => {
      const split = splitIslands(feature.geometry)
      return { feature: { ...feature, geometry: geometryForD3(split.mainland) }, islandGeometry: split.islands ? geometryForD3(split.islands) : null }
    })
    const collection = { ...geometry, features: features.map((item) => item.feature) }
    const projection = geoMercator().fitExtent([[24, 28], [width - 24, height - 28]], collection as never)
    const path = geoPath(projection)
    const islandItems = features.filter((item) => item.islandGeometry)
    const insetCollection = { type: 'FeatureCollection', features: islandItems.map((item) => ({ ...item.feature, geometry: item.islandGeometry })) }
    const insetProjection = islandItems.length ? geoMercator().fitExtent([[0, 0], [116, 90]], insetCollection as never) : null
    const insetPath = insetProjection ? geoPath(insetProjection) : null
    return {
      paths: features.map((item) => ({ feature: item.feature, path: path(item.feature as never) ?? '' })),
      islands: islandItems.map((item) => ({ feature: item.feature, path: insetPath?.({ ...item.feature, geometry: item.islandGeometry } as never) ?? '' })),
    }
  }, [geometry, height])

  const show = (event: React.MouseEvent<SVGPathElement> | React.FocusEvent<SVGPathElement>, code: string) => {
    const point = 'clientX' in event && event.clientX ? { x: event.clientX, y: event.clientY } : (() => { const rect = event.currentTarget.getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } })()
    const tooltipWidth = Math.min(310, window.innerWidth - 24)
    const tooltipHeight = 206
    const padding = 14
    const gap = 16
    const x = point.x > window.innerWidth / 2 ? Math.max(padding, point.x - tooltipWidth - gap) : Math.min(window.innerWidth - tooltipWidth - padding, point.x + gap)
    const y = point.y > window.innerHeight / 2 ? Math.max(padding, point.y - tooltipHeight - gap) : Math.min(window.innerHeight - tooltipHeight - padding, point.y + gap)
    setActive({ code, x, y })
  }
  const select = (code: string) => { if (interactive) onSelect?.(code) }
  const keySelect = (event: React.KeyboardEvent<SVGPathElement>, code: string) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(code) }
    if (event.key === 'Escape') setActive(null)
  }
  const selected = active ? byCode.get(active.code) : selectedCode ? byCode.get(selectedCode) : undefined
  const paths = projectionData?.paths ?? []
  const selectedPath = paths.find((item) => item.feature.properties.bpsCode === selectedCode)?.path

  if (error) return <div className="map-state" role="alert"><AlertCircle size={28} /><strong>Peta belum dapat dimuat</strong><span>Data wilayah tetap tersedia melalui direktori dan tabel.</span><button className="button secondary" type="button" onClick={() => window.location.reload()}>Coba lagi</button></div>
  if (!geometry || !projectionData) return <div className="map-skeleton" role="status"><span>Memuat geometri 35 wilayah…</span></div>

  const renderPath = (feature: RegionFeatureCollection['features'][number], path: string, inset = false) => {
    const code = feature.properties.bpsCode
    const region = byCode.get(code)
    const isSelected = selectedCode === code
    const isActive = active?.code === code
    const status = region?.status ?? 'Data tidak tersedia'
    const fill = status === 'Data tidak tersedia' ? 'url(#map-unavailable)' : colors[status]
    const price = region?.price ?? region?.selectedActual ?? null
    const label = region ? `${region.kind} ${region.name}: ${status}, ${priceLabel.toLowerCase()} ${formatRupiah(price)}` : feature.properties.name
    return <path key={`${code}-${inset ? 'inset' : 'main'}`} d={path} data-bps-code={inset ? undefined : code} data-inset-code={inset ? code : undefined} className={`${isSelected ? 'is-selected' : ''} ${isActive ? 'is-active' : ''} ${region?.dimmed ? 'is-dimmed' : ''}`} fill={fill} role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : -1} aria-label={label} aria-pressed={interactive ? isSelected : undefined} onMouseEnter={(event) => show(event, code)} onMouseMove={(event) => show(event, code)} onMouseLeave={() => setActive(null)} onFocus={(event) => show(event, code)} onBlur={() => setActive(null)} onClick={() => select(code)} onKeyDown={(event) => keySelect(event, code)} />
  }

  return <div className={`region-map ${compact ? 'compact' : ''}`}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`map-title-${compact ? 'compact' : 'full'} map-desc-${compact ? 'compact' : 'full'}`}>
      <title id={`map-title-${compact ? 'compact' : 'full'}`}>{title}</title>
      <desc id={`map-desc-${compact ? 'compact' : 'full'}`}>Peta vektor 35 kabupaten/kota. Warna, pola, label, dan panel ringkasan menjelaskan status terhadap HET.</desc>
      <defs><pattern id="map-unavailable" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="var(--unavailable)" /><line x1="0" y1="0" x2="0" y2="12" stroke="var(--map-pattern)" strokeWidth="4" /></pattern></defs>
      <g className="map-features">{paths.map(({ feature, path }) => renderPath(feature, path))}</g>
      {selectedPath && <path className="map-selection" d={selectedPath} aria-hidden="true" />}
      {projectionData.islands.length > 0 && <g className="map-inset" transform="translate(26 34)"><rect x="-12" y="-18" width="142" height="126" rx="8" /><text x="0" y="-3">Karimunjawa</text>{projectionData.islands.map(({ feature, path }) => renderPath(feature, path, true))}</g>}
    </svg>
    {!compact && <div className="map-legend" aria-label="Legenda status peta">{Object.entries(colors).filter(([status]) => status !== 'Data tidak tersedia' || regions.some((region) => region.status === status)).map(([status, color]) => <span key={status}><i className={status === 'Data tidak tersedia' ? 'pattern' : ''} style={{ background: status === 'Data tidak tersedia' ? undefined : color }} />{status}</span>)}{interactive && selectedCode && <button type="button" className="map-reset" onClick={() => { setActive(null); onSelect?.('') }}><RotateCcw size={16} aria-hidden="true" />Hapus pilihan</button>}</div>}
    {selected && active && createPortal(<div className="map-tooltip" role="status" style={{ left: active.x, top: active.y }}><strong>{selected.kind} {selected.name}</strong><dl><div><dt>{priceLabel}</dt><dd>{formatRupiah(selected.price ?? selected.selectedActual ?? null)}/kg</dd></div><div><dt>HET</dt><dd>{formatRupiah(selected.het ?? selected.selectedHet ?? null)}/kg</dd></div><div><dt>Selisih</dt><dd>{formatSignedRupiah(selected.difference ?? null)} · {formatSignedPercent(selected.differencePercent ?? null)}</dd></div><div><dt>UMK</dt><dd>{formatRupiah(selected.umk ?? selected.selectedUmk ?? null)}/bulan</dd></div></dl><StatusBadge status={selected.status} /></div>, document.body)}
    <p className="sr-only">Peta memuat {paths.length} fitur dan {regions.length} data wilayah yang digabungkan dengan kode BPS.</p>
  </div>
}
