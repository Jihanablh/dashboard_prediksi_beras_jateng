import type { CSSProperties } from 'react'

type Point = { x: number; y: number }
const ground = 486
const center = 290
const round = (value: number) => Math.round(value * 10) / 10
const at = (from: Point, control: Point, to: Point, t: number): Point => ({
  x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * control.x + t ** 2 * to.x,
  y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * control.y + t ** 2 * to.y,
})
const angleAt = (from: Point, control: Point, to: Point, t: number) => Math.atan2(
  (1 - t) * (control.y - from.y) + t * (to.y - control.y),
  (1 - t) * (control.x - from.x) + t * (to.x - control.x),
) * 180 / Math.PI

/** Helai daun meruncing dari pangkal ke ujung. */
const blade = (from: Point, control: Point, tip: Point, width: number) =>
  `M${round(from.x - width / 2)} ${round(from.y)}Q${round(control.x - width / 2)} ${round(control.y - width / 2)} ${round(tip.x)} ${round(tip.y)}Q${round(control.x + width / 2)} ${round(control.y + width / 2)} ${round(from.x + width / 2)} ${round(from.y)}Z`

// Dari belakang ke depan supaya batang tengah menutup batang tepi.
const spreads = [-1, 0.96, -0.72, 0.68, -0.44, 0.4, -0.16, 0.14]
const stems = spreads.map((spread, index) => {
  const side = spread < 0 ? -1 : 1
  const reach = Math.abs(spread)
  const base = { x: center + spread * 34, y: ground }
  const top = { x: center + spread * 158, y: 118 + reach * 96 + (index % 3) * 14 }
  const bend = { x: base.x + spread * 26, y: top.y + 120 }
  const droop = { x: top.x + side * (20 + reach * 26), y: top.y - 52 + reach * 14 }
  const tip = { x: top.x + side * (92 + reach * 22), y: top.y + 74 - reach * 8 }
  const grains = Array.from({ length: 17 }, (_, grain) => {
    const t = 0.16 + grain / 16 * 0.84
    const point = at(top, droop, tip, t)
    const angle = angleAt(top, droop, tip, t)
    const flip = grain % 2 ? 1 : -1
    const normal = (angle + 90 * flip) * Math.PI / 180
    const offset = grain === 16 ? 0 : 6.2
    return { x: round(point.x + Math.cos(normal) * offset), y: round(point.y + Math.sin(normal) * offset), angle: round(angle + (grain === 16 ? 0 : 24 * flip)) }
  })
  const low = at(base, bend, top, 0.3)
  const high = at(base, bend, top, 0.62)
  const leaves = [
    { from: low, d: blade(low, { x: low.x - side * 62, y: low.y - 128 }, { x: low.x - side * (128 + reach * 20), y: low.y - 46 }, 13) },
    { from: high, d: blade(high, { x: high.x + side * 58, y: high.y - 96 }, { x: high.x + side * (132 - reach * 22), y: high.y + 8 }, 10) },
  ]
  return {
    id: index, delay: 0.12 * index, tone: index % 3, base,
    culm: `M${round(base.x)} ${base.y}Q${round(bend.x)} ${round(bend.y)} ${round(top.x)} ${round(top.y)}`,
    panicle: `M${round(top.x)} ${round(top.y)}Q${round(droop.x)} ${round(droop.y)} ${round(tip.x)} ${round(tip.y)}`,
    leaves, grains,
  }
})

const timing = (delay: number, origin?: Point) => ({ '--delay': `${round(delay * 100) / 100}s`, transformOrigin: origin ? `${round(origin.x)}px ${round(origin.y)}px` : undefined }) as CSSProperties

/** Animasi khas Beranda: serumpun padi tumbuh, berbulir, lalu bergoyang pelan. Murni hiasan. */
export function RicePlant() {
  return <svg className="rice-plant" viewBox="0 0 580 520" aria-hidden="true" focusable="false">
    <circle className="rice-sun" cx={center} cy="252" r="212" />
    <g className="rice-water"><path d="M66 486H514" /><path d="M118 499H262" /><path d="M318 499H452" /><path d="M206 511H374" /></g>
    {stems.map((stem) => <g key={stem.id} className={`rice-stem tone-${stem.tone}`} style={timing(stem.delay, stem.base)}>
      {stem.leaves.map((leaf, index) => <path key={index} className="rice-leaf" d={leaf.d} style={timing(stem.delay + 0.55 + index * 0.3, leaf.from)} />)}
      <path className="rice-culm" pathLength="1" d={stem.culm} />
      <path className="rice-panicle" pathLength="1" d={stem.panicle} style={timing(stem.delay + 1.05)} />
      {stem.grains.map((grain, index) => <g key={index} transform={`translate(${grain.x} ${grain.y}) rotate(${grain.angle})`}><ellipse className="rice-grain" rx="8.6" ry="4" style={timing(stem.delay + 1.35 + index * 0.045)} /></g>)}
    </g>)}
  </svg>
}
