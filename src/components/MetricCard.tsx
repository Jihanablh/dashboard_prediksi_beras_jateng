import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function MetricCard({ icon: Icon, label, value, context, tone = 'default' }: { icon: LucideIcon; label: ReactNode; value: ReactNode; context: ReactNode; tone?: 'default' | 'warning' | 'success' | 'gold' }) {
  return <article className={`metric-card tone-${tone}`}><span className="metric-icon"><Icon size={20} aria-hidden="true" /></span><div><span>{label}</span><strong>{value}</strong><small>{context}</small></div></article>
}
