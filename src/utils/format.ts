const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const twoDecimals = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatRupiah = (value: number | null) => value === null ? 'Data tidak tersedia' : `Rp${numberFormat.format(value)}`
export const formatNumber = (value: number | null) => value === null ? 'Data tidak tersedia' : numberFormat.format(value)
export const formatPercent = (value: number | null) => value === null ? 'Data tidak tersedia' : `${twoDecimals.format(value)}%`
export const formatSignedPercent = (value: number | null) => value === null ? 'Data tidak tersedia' : value === 0 ? '0,00%' : `${value > 0 ? '+' : '−'}${twoDecimals.format(Math.abs(value))}%`
export const formatDate = (isoDate: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
export const formatSignedRupiah = (value: number | null) => value === null ? 'Data tidak tersedia' : value === 0 ? 'Rp0' : `${value > 0 ? '+' : '−'}Rp${numberFormat.format(Math.abs(value))}`
export const formatMonth = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))
export const formatShortDate = (isoDate: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
export const formatDecimal = (value: number, digits = 2) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
export const formatSignedNumber = (value: number, digits = 2) => value === 0 ? formatDecimal(0, digits) : `${value > 0 ? '+' : '−'}${formatDecimal(Math.abs(value), digits)}`
/** Rentang tanggal ringkas: "8–11 Oktober 2026" bila bulannya sama. */
export const formatDateRange = (dates: readonly string[]) => {
  const sorted = [...dates].sort()
  const first = sorted[0]
  const last = sorted.at(-1)
  if (!first || !last) return 'Tanggal tidak tersedia'
  if (first === last) return formatDate(first)
  return first.slice(0, 7) === last.slice(0, 7) ? `${Number(first.slice(8))}–${formatDate(last)}` : `${formatDate(first)}–${formatDate(last)}`
}
