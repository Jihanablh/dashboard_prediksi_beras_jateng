const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const twoDecimals = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatRupiah = (value: number | null) => value === null ? 'Data tidak tersedia' : `Rp${numberFormat.format(value)}`
export const formatNumber = (value: number | null) => value === null ? 'Data tidak tersedia' : numberFormat.format(value)
export const formatPercent = (value: number | null) => value === null ? 'Data tidak tersedia' : `${twoDecimals.format(value)}%`
export const formatSignedPercent = (value: number | null) => value === null ? 'Data tidak tersedia' : value === 0 ? '0,00%' : `${value > 0 ? '+' : '−'}${twoDecimals.format(Math.abs(value))}%`
export const formatMetric = (value: number, unit: 'rupiah' | 'persen') => unit === 'rupiah' ? `Rp${twoDecimals.format(value)}` : `${twoDecimals.format(value)}%`
export const formatDate = (isoDate: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
export const formatSignedRupiah = (value: number | null) => value === null ? 'Data tidak tersedia' : value === 0 ? 'Rp0' : `${value > 0 ? '+' : '−'}Rp${numberFormat.format(Math.abs(value))}`
export const formatCompactRupiah = (value: number) => value >= 1_000_000 ? `Rp${twoDecimals.format(value / 1_000_000)} jt` : `Rp${twoDecimals.format(value / 1_000)} rb`
export const formatAxisRupiah = (value: number) => `Rp${numberFormat.format(value)}`
export const formatMonth = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))
