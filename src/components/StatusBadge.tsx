import { AlertTriangle, CheckCircle2, CircleHelp, Siren } from 'lucide-react'
import type { PriceStatus } from '../types/dashboard'

const icons = {
  Aman: CheckCircle2,
  Waspada: AlertTriangle,
  'Perlu Intervensi': Siren,
  'Data Tidak Tersedia': CircleHelp,
}

export function StatusBadge({ status }: { status: PriceStatus }) {
  const Icon = icons[status]
  return <span className={`status status-${status.toLowerCase().replaceAll(' ', '-')}`}><Icon size={15} aria-hidden="true" />{status}</span>
}
