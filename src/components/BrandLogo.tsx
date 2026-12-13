import { dashboardMeta } from '../data/dashboardData'

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand" aria-label={dashboardMeta.title}>
      <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M10 36.5h29" />
        <path d="M13 32l7-7 6 4 10-13" />
        <path d="M35 16h-6M35 16v6" />
        <path d="M16 23V9m0 4c-4 0-7-2-8-5 4 0 7 2 8 5Zm0 5c4 0 7-2 8-5-4 0-7 2-8 5Zm0-2c-4 0-7-2-8-5 4 0 7 2 8 5Z" />
      </svg>
      {!compact && <span className="brand-copy"><strong>Inteligensi Beras</strong><small>Jawa Tengah · 35 wilayah</small></span>}
    </span>
  )
}
