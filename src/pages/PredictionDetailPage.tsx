import { AlertCircle, ArrowLeft, CalendarDays, Database, ExternalLink, MapPin, Store, WalletCards } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions } from '../data/dashboardData'
import type { PricePoint } from '../types/dashboard'
import { average, median, toRegionView } from '../utils/dashboard'
import { formatDate, formatNumber, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

type ReturnContext = { returnTo?: string; scrollY?: number }

export function PredictionDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const region = regions.find((item) => item.id === id)
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0] ?? ''
  const selected = region ? toRegionView(region, period, dashboardMeta.hetEffectiveDate) : null
  const allViews = regions.map((item) => toRegionView(item, period, dashboardMeta.hetEffectiveDate))
  const validPrices = allViews.map((item) => item.selectedActual).filter((value): value is number => value !== null)
  const meanPrice = average(validPrices)
  const minPrice = validPrices.length ? Math.min(...validPrices) : null
  const maxPrice = validPrices.length ? Math.max(...validPrices) : null
  const medianUmk = median(allViews.map((item) => item.selectedUmk))
  const navigate = useNavigate()
  const location = useLocation()
  const [loadState, setLoadState] = useState<{ id: string | null; history: PricePoint[] | null; error: boolean }>({ id: null, history: null, error: false })
  const savedContext = id ? sessionStorage.getItem(`dashboard-return:${id}`) : null
  const returnContext = savedContext ? JSON.parse(savedContext) as ReturnContext : (location.state as ReturnContext | null) ?? {}

  useEffect(() => {
    document.title = region ? `${region.kind} ${region.name} | ${dashboardMeta.shortTitle}` : `Wilayah tidak ditemukan | ${dashboardMeta.shortTitle}`
    return () => { document.title = dashboardMeta.title }
  }, [region])
  useEffect(() => {
    if (!region) return
    const controller = new AbortController()
    fetch(`/data/prices/${region.id}.json`, { signal: controller.signal }).then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status} saat memuat riwayat ${region.id}`); return response.json() as Promise<{ history: PricePoint[] }> }).then((data) => setLoadState({ id: region.id, history: data.history, error: false })).catch((error: unknown) => { if (!(error instanceof DOMException && error.name === 'AbortError')) { console.error('Gagal memuat riwayat harga wilayah.', error); setLoadState({ id: region.id, history: null, error: true }) } })
    return () => controller.abort()
  }, [region])

  const history = loadState.id === region?.id ? loadState.history : null
  const error = loadState.id === region?.id && loadState.error
  const periodHistory = history?.filter((point) => point.date.startsWith(period)).filter((_, index, list) => index % 7 === 0 || index === list.length - 1) ?? []
  const goBack = () => navigate(returnContext.returnTo ?? '/', { replace: true, state: { restoreScrollY: returnContext.scrollY ?? 0 } })

  if (!region || !selected) return <div className="container page-stack"><section className="not-found panel"><AlertCircle size={42} /><span className="eyebrow">404 · ID wilayah tidak valid</span><h1>Wilayah tidak ditemukan</h1><p>Alamat ini tidak cocok dengan 35 kode kabupaten/kota yang terpetakan.</p><Link className="button primary" to="/"><ArrowLeft size={18} /> Kembali ke dashboard</Link></section></div>

  const positionText = selected.selectedActual === null || minPrice === null || maxPrice === null ? 'Data tidak tersedia' : `${formatRupiah(selected.selectedActual)} dalam rentang ${formatRupiah(minPrice)}–${formatRupiah(maxPrice)}`
  return <div className="container page-stack detail-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Dashboard</Link><span>/</span><button type="button" onClick={goBack}>Analisis Kabupaten/Kota</button><span>/</span><span aria-current="page">{region.kind} {region.name}</span></nav>
    <header className="detail-hero panel"><div><span className="eyebrow">Kode wilayah {region.code} · periode {period}</span><h1>{region.kind} {region.name}</h1><p>Harga aktual, HET, UMK, dan perbandingan deskriptif untuk wilayah terpilih.</p></div><StatusBadge status={selected.status} /></header>
    <section className="detail-kpis" aria-label="Ringkasan wilayah"><article className="panel"><CalendarDays size={22} /><span>Tanggal harga aktual</span><strong>{selected.selectedActualDate ? formatDate(selected.selectedActualDate) : 'Data tidak tersedia'}</strong></article><article className="panel"><Database size={22} /><span>Harga aktual</span><strong>{selected.selectedActual === null ? 'Data tidak tersedia' : <>{formatRupiah(selected.selectedActual)}<small>/kg</small></>}</strong></article><article className="panel"><MapPin size={22} /><span>HET</span><strong>{selected.selectedHet === null ? 'Data tidak tersedia' : <>{formatRupiah(selected.selectedHet)}<small>/kg</small></>}</strong></article><article className="panel"><MapPin size={22} /><span>Selisih dari HET</span><strong>{formatSignedRupiah(selected.difference)}</strong><small>{formatSignedPercent(selected.differencePercent)}</small></article><article className="panel"><WalletCards size={22} /><span>UMK BPS {selected.selectedUmkYear ?? period}</span><strong>{selected.selectedUmk === null ? 'Data tidak tersedia' : <>{formatRupiah(selected.selectedUmk)}<small>/bulan</small></>}</strong></article></section>
    <section className="panel detail-history"><header className="panel-header"><div><span className="eyebrow">Tren harga aktual {period}</span><h2>{formatNumber(history?.filter((point) => point.date.startsWith(period)).length ?? 0)} observasi</h2><p>Grafik menampilkan sampel mingguan dari riwayat valid; nilai sumber tidak diubah.</p></div></header>{error ? <div className="inline-error" role="alert"><AlertCircle size={22} /><div><strong>Riwayat gagal dimuat</strong><span>Muat ulang halaman untuk mencoba kembali.</span></div></div> : history === null ? <div className="chart-skeleton" role="status"><span>Memuat riwayat harga…</span></div> : periodHistory.length ? <><div className="history-chart" role="img" tabIndex={0} aria-label={`Tren harga aktual ${region.kind} ${region.name} tahun ${period}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={periodHistory} margin={{ top: 12, right: 18, bottom: 10, left: 6 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" minTickGap={45} tickFormatter={(value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))} /><YAxis domain={['dataMin - 300', 'dataMax + 300']} tickFormatter={(value: number) => `${value / 1000}rb`} /><Tooltip labelFormatter={(label) => formatDate(String(label))} formatter={(value) => [formatRupiah(typeof value === 'number' ? value : null), 'Harga aktual']} wrapperStyle={{ zIndex: 20 }} />{selected.selectedHet !== null && <ReferenceLine y={selected.selectedHet} stroke="var(--het)" strokeDasharray="7 5" label={{ value: 'HET', fill: 'var(--het-text)' }} />}<Line type="monotone" dataKey="price" name="Harga aktual" stroke="var(--actual)" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></> : <div className="dashboard-empty"><CalendarDays size={32} /><h3>Riwayat periode ini tidak tersedia</h3></div>}</section>
    <section className="detail-comparisons" aria-labelledby="comparison-title"><header className="section-heading"><div><span className="eyebrow">Perbandingan otomatis</span><h2 id="comparison-title">Posisi wilayah pada periode {period}</h2><p>Perbandingan bersifat deskriptif dan tidak menyatakan sebab-akibat.</p></div></header><div><article className="panel"><h3>Aktual terhadap HET</h3><strong>{formatSignedRupiah(selected.difference)}</strong><span>{formatSignedPercent(selected.differencePercent)} · {selected.status}</span></article><article className="panel"><h3>Aktual terhadap rata-rata 35 wilayah valid</h3><strong>{selected.selectedActual === null || meanPrice === null ? 'Data tidak tersedia' : formatSignedRupiah(selected.selectedActual - meanPrice)}</strong><span>{meanPrice === null ? 'Rata-rata tidak tersedia' : `Rata-rata ${formatRupiah(meanPrice)}/kg`}</span></article><article className="panel"><h3>Posisi dalam rentang harga</h3><strong>{positionText}</strong><span>Minimum–maksimum harga aktual</span></article><article className="panel"><h3>UMK terhadap median</h3><strong>{selected.selectedUmk === null || medianUmk === null ? 'Data tidak tersedia' : formatSignedRupiah(selected.selectedUmk - medianUmk)}</strong><span>{medianUmk === null ? 'Median tidak tersedia' : `Median ${formatRupiah(medianUmk)}/bulan`}</span></article></div></section>
    <div className="detail-columns"><section className="panel detail-section"><Store size={22} /><h2>Pasar pantauan</h2>{region.markets.length ? <ul>{region.markets.map((market) => <li key={market}>{market}</li>)}</ul> : <p>Data tidak tersedia</p>}</section><section className="panel detail-section"><Database size={22} /><h2>Sumber data</h2><dl><div><dt>Harga aktual</dt><dd>{dashboardMeta.priceSourceName}</dd></div><div><dt>HET</dt><dd>{dashboardMeta.hetBasis} · konfigurasi kebijakan</dd></div><div><dt>UMK</dt><dd>Sumber UMK: BPS, {period}</dd></div></dl><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer">Buka sumber harga <ExternalLink size={17} /></a></section></div>
    <button type="button" className="button secondary detail-back" onClick={goBack}><ArrowLeft size={18} /> Kembali ke Analisis Kabupaten/Kota</button>
  </div>
}
