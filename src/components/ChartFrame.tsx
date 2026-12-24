import type { ReactElement } from 'react'
import { ResponsiveContainer } from 'recharts'
import { useInView } from '../hooks/useInView'

/** Wadah grafik: grafik digambar saat terlihat di layar, sehingga animasinya tidak terlewat. */
export function ChartFrame({ className, label, children }: { className: string; label: string; children: ReactElement }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return <div ref={ref} className={`chart-frame ${className}`} role="img" aria-label={label}>
    {inView && <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>}
  </div>
}
