import { ExternalLink } from 'lucide-react'
import { workbookAudit } from '../data/dashboardData'
import { hetPeriods } from '../data/hetPeriods'
import { formatDate, formatRupiah } from '../utils/format'

const highest = Math.max(...hetPeriods.map((item) => item.value))

/** Empat nilai HET selama penelitian. Tinggi batang sebanding dengan nilainya. */
export function HetTimeline() {
  return <ol className="het-timeline">{hetPeriods.map((item) => <li key={item.start}>
    <div className="het-bar" aria-hidden="true"><i style={{ height: `${item.value / highest * 100}%` }} /></div>
    <strong>{formatRupiah(item.value)}<small>/kg</small></strong>
    <span>{formatDate(item.start)}–{formatDate(item.end ?? workbookAudit.periodEnd)}</span>
    <a href={item.url} target="_blank" rel="noopener noreferrer">{item.basis}<ExternalLink size={14} aria-hidden="true" /></a>
  </li>)}</ol>
}
