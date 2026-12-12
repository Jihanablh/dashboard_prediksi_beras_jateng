import { AlertCircle, ArrowLeft, CalendarDays, Database, ExternalLink, MapPin, Store } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions } from '../data/dashboardData'
import type { PricePoint } from '../types/dashboard'
import { getHetDifference, getStatus } from '../utils/dashboard'
import { formatDate, formatNumber, formatPercent, formatRupiah, formatSignedRupiah } from '../utils/format'

type ReturnContext = { returnTo?: string; scrollY?: number }

export function PredictionDetailPage() {
  const { id } = useParams()
  const region = regions.find((item) => item.id === id)
  const navigate = useNavigate()
  const location = useLocation()
  const [loadState, setLoadState] = useState<{ id: string | null; history: PricePoint[] | null; error: boolean }>({ id: null, history: null, error: false })
  const savedContext = id ? sessionStorage.getItem(`prediction-return:${id}`) : null
  const returnContext = savedContext ? JSON.parse(savedContext) as ReturnContext : (location.state as ReturnContext | null) ?? {}

  useEffect(() => {
    document.title = region ? `${region.kind} ${region.name} | ${dashboardMeta.shortTitle}` : `Wilayah tidak ditemukan | ${dashboardMeta.shortTitle}`
    return () => { document.title = dashboardMeta.title }
  }, [region])

  useEffect(() => {
    if (!region) return
    const controller = new AbortController()
    fetch(`/data/prices/${region.id}.json`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error('Riwayat tidak dapat dimuat.'); return response.json() as Promise<{ history: PricePoint[] }> })
      .then((data) => setLoadState({ id: region.id, history: data.history, error: false }))
      .catch((fetchError: unknown) => { if (!(fetchError instanceof DOMException && fetchError.name === 'AbortError')) setLoadState({ id: region.id, history: null, error: true }) })
    return () => controller.abort()
  }, [region])

  const history = loadState.id === region?.id ? loadState.history : null
  const error = loadState.id === region?.id && loadState.error
  const chartData = useMemo(() => history?.filter((_, index) => index % 7 === 0 || index === history.length - 1) ?? [], [history])
  const diff = getHetDifference(region?.actualPrice ?? null, region?.het ?? dashboardMeta.het)
  const goBack = () => navigate(returnContext.returnTo ?? '/prediksi', { replace: true, state: { restoreScrollY: returnContext.scrollY ?? 0 } })

  if (!region) return <div className="container page-stack"><section className="not-found panel"><AlertCircle size={42} /><span className="eyebrow">404 · ID tidak valid</span><h1>Wilayah tidak ditemukan</h1><p>Alamat detail ini tidak cocok dengan salah satu dari 35 kabupaten/kota pada workbook.</p><button type="button" className="button primary" onClick={goBack}><ArrowLeft size={18} /> Kembali ke daftar wilayah</button></section></div>

  return <div className="container page-stack detail-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><button type="button" onClick={goBack}><ArrowLeft size={18} /> Kembali ke daftar wilayah</button><span aria-hidden="true">/</span><span aria-current="page">{region.kind} {region.name}</span></nav>
    <header className="detail-hero panel"><div><span className="eyebrow">Rincian wilayah · kode {region.code}</span><h1>{region.kind} {region.name}</h1><p>Harga aktual terbaru dan riwayat observasi yang bersumber langsung dari workbook.</p></div><StatusBadge status={getStatus(region.actualPrice, region.het)} /></header>
    <section className="detail-kpis" aria-label="Ringkasan wilayah">
      <article className="panel"><CalendarDays size={22} /><span>Tanggal aktual terbaru</span><strong>{region.actualDate ? formatDate(region.actualDate) : 'Tidak tersedia'}</strong></article>
      <article className="panel"><Database size={22} /><span>Harga aktual</span><strong>{formatRupiah(region.actualPrice)}<small>/kg</small></strong></article>
      <article className="panel"><Database size={22} /><span>Prediksi H+1</span><strong className="unavailable">Tidak tersedia</strong></article>
      <article className="panel"><MapPin size={22} /><span>Selisih dari HET</span><strong>{formatSignedRupiah(diff.nominal)}</strong><small>{formatPercent(diff.percent)}</small></article>
    </section>
    <section className="panel detail-history"><header className="panel-header"><div><span className="eyebrow">Riwayat harga</span><h2>{formatNumber(region.recordCount)} observasi</h2><p>{formatDate(region.firstDate)} sampai {region.actualDate ? formatDate(region.actualDate) : 'tanggal terbaru tidak tersedia'}. Grafik menampilkan sampel mingguan agar tetap terbaca; angka sumber tidak dibulatkan.</p></div></header>
      {error ? <div className="inline-error" role="alert"><AlertCircle size={22} /><div><strong>Riwayat gagal dimuat</strong><span>Periksa koneksi lalu muat ulang halaman.</span></div></div> : history === null ? <div className="chart-skeleton" role="status"><span>Memuat riwayat harga…</span></div> : <><div className="history-chart" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 12, right: 18, bottom: 10, left: 6 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" minTickGap={45} tickFormatter={(value: string) => new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))} /><YAxis domain={['dataMin - 300', 'dataMax + 300']} tickFormatter={(value: number) => `${value / 1000}rb`} /><Tooltip labelFormatter={(label) => formatDate(String(label))} formatter={(value) => [formatRupiah(typeof value === 'number' ? value : null), 'Harga aktual']} /><ReferenceLine y={region.het} stroke="var(--danger)" strokeDasharray="6 4" label={{ value: 'HET', fill: 'var(--danger)' }} /><Line type="monotone" dataKey="price" name="Harga aktual" stroke="var(--primary)" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div><p className="chart-summary">Harga terbaru {formatRupiah(region.actualPrice)}/kg pada {region.actualDate ? formatDate(region.actualDate) : 'tanggal tidak tersedia'}, dibandingkan HET {formatRupiah(region.het)}/kg.</p></>}
    </section>
    <div className="detail-columns">
      <section className="panel detail-section"><Store size={22} /><h2>Pasar pantauan</h2>{region.markets.length ? <ul>{region.markets.map((market) => <li key={market}>{market}</li>)}</ul> : <p className="unavailable">Daftar pasar tidak tersedia untuk wilayah ini.</p>}</section>
      <section className="panel detail-section"><Database size={22} /><h2>Provenance dan ketersediaan</h2><dl><div><dt>Sumber harga</dt><dd>{dashboardMeta.priceSourceName}</dd></div><div><dt>Prediksi</dt><dd>Tidak tersedia di workbook</dd></div><div><dt>UMK</dt><dd>Tidak tersedia di workbook</dd></div><div><dt>Metrik model</dt><dd>Tidak tersedia di workbook</dd></div></dl><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer">Buka sumber resmi <ExternalLink size={17} /></a></section>
    </div>
  </div>
}
