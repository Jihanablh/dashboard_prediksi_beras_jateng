import { Sprout } from 'lucide-react'
import { dashboardMeta } from '../data/dashboardData'

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand" aria-label={dashboardMeta.title}>
      <span className="brand-mark"><Sprout aria-hidden="true" size={22} /><i aria-hidden="true" /></span>
      {!compact && <span className="brand-copy"><strong>Inteligensi Beras Jateng</strong><small>Platform penelitian harga beras</small></span>}
    </span>
  )
}
