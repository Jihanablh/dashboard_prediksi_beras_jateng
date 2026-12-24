import type { ReactElement } from 'react'
import { ResponsiveContainer } from 'recharts'
import { useInView } from '../hooks/useInView'

/** Wadah grafik: grafik digambar saat terlihat di layar, sehingga animasinya tidak terlewat. */
export function ChartFrame({ className, label, height, children }: { className: string; label: string; height?: number; children: ReactElement }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return <div ref={ref} className={`chart-frame ${className}`} style={height ? { height } : undefined} role="img" aria-label={label}>
    {inView && <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>}
  </div>
}
