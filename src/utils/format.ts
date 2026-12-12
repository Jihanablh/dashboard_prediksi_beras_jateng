const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const twoDecimals = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatRupiah = (value: number | null) => value === null ? '—' : `Rp${numberFormat.format(value)}`
export const formatNumber = (value: number | null) => value === null ? '—' : numberFormat.format(value)
export const formatPercent = (value: number | null) => value === null ? '—' : `${twoDecimals.format(value)}%`
export const formatMetric = (value: number, unit: 'rupiah' | 'persen') =>
  unit === 'rupiah' ? `Rp${twoDecimals.format(value)}` : `${twoDecimals.format(value)}%`
export const formatDate = (isoDate: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
export const formatSignedRupiah = (value: number | null) => value === null ? '—' : `${value >= 0 ? '+' : '−'}Rp${numberFormat.format(Math.abs(value))}`
