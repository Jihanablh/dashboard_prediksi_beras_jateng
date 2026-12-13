import { AlertTriangle, CheckCircle2, CircleHelp, Equal } from 'lucide-react'
import type { PriceStatus } from '../types/dashboard'

const icons = {
  'Di atas HET': AlertTriangle,
  'Sesuai HET': Equal,
  'Di bawah HET': CheckCircle2,
  'Data tidak tersedia': CircleHelp,
}

export function StatusBadge({ status }: { status: PriceStatus }) {
  const Icon = icons[status]
  return <span className={`status status-${status.toLowerCase().replaceAll(/[ /]/g, '-')}`}><Icon size={16} aria-hidden="true" />{status}</span>
}
