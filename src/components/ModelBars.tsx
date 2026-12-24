import type { MetricSet } from '../types/dashboard'
import { modelInfo } from '../data/researchResults'
import { formatDecimal } from '../utils/format'

/** Dua batang berpasangan untuk satu metrik. Batang yang lebih pendek berarti lebih baik. */
export function ModelBars({ metric, unit, lightgbm, naive }: { metric: keyof MetricSet; unit: string; lightgbm: MetricSet; naive: MetricSet }) {
  const rows = [
    { name: modelInfo.name, tone: 'prediction', value: lightgbm[metric], other: naive[metric] },
    { name: modelInfo.baseline, tone: 'naive', value: naive[metric], other: lightgbm[metric] },
  ]
  const top = Math.max(lightgbm[metric], naive[metric])
  return <dl className="model-bars">{rows.map((row) => <div key={row.name} className={row.value < row.other ? 'is-better' : ''}>
    <dt>{row.name}</dt><dd>{formatDecimal(row.value)}<small>{unit === '%' ? '%' : ` ${unit}`}</small></dd>
    <b aria-hidden="true"><i className={row.tone} style={{ width: `${row.value / top * 100}%` }} /></b>
  </div>)}</dl>
}
