import { AlertTriangle, CheckCircle2, CircleHelp } from 'lucide-react'
import type { PriceStatus } from '../types/dashboard'

const icons = {
  'Di Bawah/Setara HET': CheckCircle2,
  'Di Atas HET': AlertTriangle,
  'Data Tidak Tersedia': CircleHelp,
}

export function StatusBadge({ status }: { status: PriceStatus }) {
  const Icon = icons[status]
  return <span className={`status status-${status.toLowerCase().replaceAll(/[ /]/g, '-')}`}><Icon size={16} aria-hidden="true" />{status}</span>
}
