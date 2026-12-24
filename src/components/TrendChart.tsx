import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { getPriceAxis } from '../utils/chart'
import { formatMonth, formatRupiah } from '../utils/format'
import { ChartFade } from './ChartFade'
import { ChartFrame } from './ChartFrame'

type TrendPoint = { month: string; price: number; het: number | null; days: number | null }
const monthName = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))

/** Rata-rata harga bulanan dibandingkan HET yang berlaku. */
export function TrendChart({ data, className, label, yearly = true }: { data: readonly TrendPoint[]; className: string; label: string; yearly?: boolean }) {
  const fade = `fade-${useId().replaceAll(/[^a-z0-9]/gi, '')}`
  const axis = getPriceAxis(data.flatMap((item) => item.het === null ? [item.price] : [item.price, item.het]))
  return <ChartFrame className={className} label={label}><AreaChart data={[...data]} margin={{ top: 12, right: 18, bottom: 8, left: 4 }}>
    <ChartFade id={fade} color="var(--actual)" />
    <CartesianGrid strokeDasharray="4 4" vertical={false} />
    <XAxis dataKey="month" tick={{ fontSize: 12 }} ticks={yearly ? data.map((item) => item.month).filter((month) => month.endsWith('-01')) : undefined} interval={yearly ? 0 : 'preserveStartEnd'} minTickGap={8} tickFormatter={(value: string) => yearly ? value.slice(0, 4) : monthName(value)} axisLine={false} tickLine={false} />
    <YAxis width={74} tick={{ fontSize: 12 }} domain={axis.domain} ticks={axis.ticks} tickFormatter={(value: number) => formatRupiah(value)} axisLine={false} tickLine={false} />
    <Tooltip content={({ active, payload }) => { const item = active ? payload?.[0]?.payload as TrendPoint | undefined : undefined; return item ? <div className="chart-tooltip"><strong>{formatMonth(item.month)}</strong><span><i className="actual" />Rata-rata {formatRupiah(item.price)}/kg</span><span><i className="het" />HET {formatRupiah(item.het)}/kg</span>{item.days !== null && <span>{item.days} hari tercatat</span>}</div> : null }} />
    <Area type="monotone" dataKey="price" stroke="var(--actual)" strokeWidth={2.5} fill={`url(#${fade})`} dot={yearly ? false : { r: 3, fill: 'var(--surface)' }} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} isAnimationActive={false} />
    <Area type="stepAfter" dataKey="het" stroke="var(--het)" strokeWidth={2} strokeDasharray="6 4" fill="none" dot={false} activeDot={false} isAnimationActive={false} />
  </AreaChart></ChartFrame>
}
