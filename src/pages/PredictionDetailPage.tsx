import { AlertCircle, ArrowLeft, BarChart3, CalendarDays, Database, ExternalLink, FileWarning, MapPin, RefreshCw, Sparkles, Store, TrendingUp, WalletCards } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MetricCard } from '../components/MetricCard'
import { RegionMap, type MapRegion } from '../components/RegionMap'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions, workbookAudit } from '../data/dashboardData'
import type { DetailTab, PricePoint } from '../types/dashboard'
import { average, median, toPredictionView, toRegionView } from '../utils/dashboard'
import { formatDate, formatNumber, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const tabs: { id: DetailTab; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' }, { id: 'tren', label: 'Tren Harga' }, { id: 'prediksi', label: 'Prediksi' }, { id: 'evaluasi', label: 'Evaluasi Model' }, { id: 'sumber', label: 'Sumber Data' },
]
type ReturnContext = { returnTo?: string; scrollY?: number }

export function PredictionDetailPage() {
  const { code } = useParams()
  const [params, setParams] = useSearchParams()
  const region = regions.find((item) => item.code === code)
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const tab = (tabs.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'ringkasan') as DetailTab
  const views = useMemo(() => regions.map((item) => toRegionView(item, period, dashboardMeta.hetEffectiveDate)), [period])
  const selected = region ? views.find((item) => item.code === region.code) ?? null : null
  const prediction = region ? toPredictionView(region, dashboardMeta.hetEffectiveDate) : null
  const [history, setHistory] = useState<PricePoint[] | null>(null)
  const [historyError, setHistoryError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()
  const stateContext = (location.state as ReturnContext | null) ?? {}
  const stateReturnTo = stateContext.returnTo
  const stateScrollY = stateContext.scrollY
  const storedContext = code ? sessionStorage.getItem(`region-return:${code}`) : null
  const returnContext: ReturnContext = stateContext.returnTo ? stateContext : storedContext ? JSON.parse(storedContext) as ReturnContext : {}
  const validPrices = views.map((item) => item.selectedActual).filter((value): value is number => value !== null)
  const validUmk = views.map((item) => item.selectedUmk).filter((value): value is number => value !== null)
  const meanPrice = average(validPrices)
  const medianUmk = median(validUmk)
  const priceRank = selected?.selectedActual === null ? null : [...views].filter((item) => item.selectedActual !== null).sort((a, b) => (b.selectedActual ?? 0) - (a.selectedActual ?? 0) || a.code.localeCompare(b.code)).findIndex((item) => item.code === code) + 1
  const umkRank = selected?.selectedUmk === null ? null : [...views].filter((item) => item.selectedUmk !== null).sort((a, b) => (b.selectedUmk ?? 0) - (a.selectedUmk ?? 0) || a.code.localeCompare(b.code)).findIndex((item) => item.code === code) + 1
  const periodHistory = history?.filter((point) => point.date.startsWith(period)).filter((_, index, list) => index % 7 === 0 || index === list.length - 1) ?? []
  const mapRegions: MapRegion[] = views.map((item) => ({ code: item.code, kind: item.kind, name: item.name, status: item.status, price: item.selectedActual, het: item.selectedHet, difference: item.difference, differencePercent: item.differencePercent, umk: item.selectedUmk }))

  useEffect(() => {
    if (code && stateReturnTo) sessionStorage.setItem(`region-return:${code}`, JSON.stringify({ returnTo: stateReturnTo, scrollY: stateScrollY }))
  }, [code, stateReturnTo, stateScrollY])
  useEffect(() => {
    document.title = region ? `${region.kind} ${region.name} | ${dashboardMeta.title}` : `Wilayah tidak ditemukan | ${dashboardMeta.title}`
  }, [region])
  useEffect(() => {
    if (!region) return
    const controller = new AbortController()
    queueMicrotask(() => { setHistory(null); setHistoryError(false) })
    fetch(`/data/prices/${region.id}.json`, { signal: controller.signal }).then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json() as Promise<{ history: PricePoint[] }> }).then((data) => setHistory(data.history)).catch((error: unknown) => { if (!(error instanceof DOMException && error.name === 'AbortError')) { console.error('Riwayat harga gagal dimuat.', error); setHistoryError(true) } })
    return () => controller.abort()
  }, [region, reloadKey])

  const setTab = (next: DetailTab) => setParams((current) => { const updated = new URLSearchParams(current); if (next === 'ringkasan') updated.delete('tab'); else updated.set('tab', next); return updated }, { replace: true })
  const onTabKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length
    setTab(tabs[nextIndex]!.id)
    document.getElementById(`detail-tab-${tabs[nextIndex]!.id}`)?.focus()
  }
  const goBack = () => navigate(returnContext.returnTo ?? '/wilayah', { state: { restoreScrollY: returnContext.scrollY ?? 0 } })

  if (!region || !selected || !prediction) return <div className="container page-stack"><section className="not-found panel"><AlertCircle size={42} /><span className="eyebrow">404 · KODE BPS TIDAK VALID</span><h1>Wilayah tidak ditemukan</h1><p>Alamat ini tidak cocok dengan 35 kode BPS kabupaten/kota Jawa Tengah.</p><Link className="button primary" to="/wilayah"><ArrowLeft size={18} />Kembali ke daftar wilayah</Link></section></div>

  return <div className="container page-stack detail-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Beranda</Link><span>/</span><button type="button" onClick={goBack}>Direktori Wilayah</button><span>/</span><span aria-current="page">{region.kind} {region.name}</span></nav>
    <header className="detail-hero"><div><span className="eyebrow">KODE BPS {region.code} · PROFIL ANALISIS WILAYAH</span><h1>{region.kind} {region.name}</h1><p>Harga aktual, HET, UMK, riwayat, prediksi H+1, evaluasi, dan sumber data dalam satu profil.</p><small>Periode aktif {period} · observasi terbaru {selected.selectedActualDate ? formatDate(selected.selectedActualDate) : 'Data belum tersedia'}</small></div><StatusBadge status={selected.status} /></header>
    <div className="detail-tabs" role="tablist" aria-label="Bagian profil wilayah">{tabs.map((item, index) => <button key={item.id} id={`detail-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls={`detail-panel-${item.id}`} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)} onKeyDown={(event) => onTabKey(event, index)}>{item.label}</button>)}</div>

    <section id={`detail-panel-${tab}`} role="tabpanel" aria-labelledby={`detail-tab-${tab}`}>
      {tab === 'ringkasan' && <div className="detail-tab-content"><section className="metric-grid three"><MetricCard icon={Database} label="Harga aktual" value={<>{formatRupiah(selected.selectedActual)}<small>/kg</small></>} context={selected.selectedActualDate ? formatDate(selected.selectedActualDate) : 'Data belum tersedia'} /><MetricCard icon={MapPin} label="HET" value={selected.selectedHet === null ? 'HET belum berlaku' : <>{formatRupiah(selected.selectedHet)}<small>/kg</small></>} context={dashboardMeta.hetZone} tone="gold" /><MetricCard icon={WalletCards} label={`UMK ${selected.selectedUmkYear ?? period}`} value={<>{formatRupiah(selected.selectedUmk)}<small>/bulan</small></>} context="Sumber: BPS" tone="success" /><MetricCard icon={TrendingUp} label="Selisih terhadap HET" value={formatSignedRupiah(selected.difference)} context={formatSignedPercent(selected.differencePercent)} tone={selected.status === 'Di atas HET' ? 'warning' : 'default'} /><MetricCard icon={BarChart3} label="Peringkat harga" value={priceRank ? `Ke-${priceRank}` : 'Data belum tersedia'} context={`dari ${validPrices.length} wilayah valid`} /><MetricCard icon={WalletCards} label="Peringkat UMK" value={umkRank ? `Ke-${umkRank}` : 'Data belum tersedia'} context={`dari ${validUmk.length} wilayah valid`} /></section><section className="comparison-grid"><article className="panel"><h2>Harga terhadap rata-rata Jawa Tengah</h2><strong>{selected.selectedActual === null || meanPrice === null ? 'Data belum tersedia' : formatSignedRupiah(selected.selectedActual - meanPrice)}</strong><p>Rata-rata {formatRupiah(meanPrice)}/kg pada periode {period}.</p></article><article className="panel"><h2>UMK terhadap median Jawa Tengah</h2><strong>{selected.selectedUmk === null || medianUmk === null ? 'Data belum tersedia' : formatSignedRupiah(selected.selectedUmk - medianUmk)}</strong><p>Median UMK {formatRupiah(medianUmk)}/bulan.</p></article></section><section className="detail-map panel"><header><h2>Lokasi dalam Jawa Tengah</h2><p>Wilayah terpilih disorot; detail tidak hanya dapat diakses melalui peta.</p></header><RegionMap regions={mapRegions} selectedCode={region.code} interactive={false} /></section></div>}

      {tab === 'tren' && <div className="detail-tab-content"><section className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">RIWAYAT HARGA AKTUAL</span><h2>Tren Harga {period}</h2><p>Sampel mingguan dari observasi harian valid. Nilai sumber tidak diubah atau diagregasi.</p></div></header>{historyError ? <div className="error-state" role="alert"><AlertCircle /><h3>Riwayat gagal dimuat</h3><button className="button secondary" type="button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={17} />Coba lagi</button></div> : history === null ? <div className="chart-skeleton" role="status">Memuat riwayat harga…</div> : periodHistory.length ? <div className="history-chart" role="img" aria-label={`Tren harga ${region.kind} ${region.name} tahun ${period}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={periodHistory} margin={{ top: 12, right: 18, bottom: 26, left: 8 }}><CartesianGrid strokeDasharray="3 4" /><XAxis dataKey="date" minTickGap={38} tickFormatter={(value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))} /><YAxis domain={['dataMin - 400', 'dataMax + 400']} tickFormatter={(value: number) => `Rp${Math.round(value / 1000)} rb`} /><Tooltip labelFormatter={(label) => formatDate(String(label))} formatter={(value) => [formatRupiah(Number(value)), 'Harga aktual']} /><Line type="monotone" dataKey="price" stroke="var(--actual)" strokeWidth={2.5} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div> : <div className="empty-state"><CalendarDays /><h3>Riwayat periode ini belum tersedia</h3></div>}<p className="chart-summary">HET tidak digambar pada tren 2025 karena hanya berlaku mulai 22 Agustus 2025.</p></section></div>}

      {tab === 'prediksi' && <div className="detail-tab-content"><section className="prediction-detail-card"><Sparkles /><div><span>Target {workbookAudit.prediction.targetDate ? formatDate(workbookAudit.prediction.targetDate) : 'belum tersedia'}</span><h2>{prediction.prediction === null ? 'Prediksi belum tersedia' : `${formatRupiah(prediction.prediction)}/kg`}</h2><p>{prediction.prediction === null ? 'File sumber menandai wilayah ini sebagai prediksi tidak tersedia. Nilai tidak diganti dengan angka.' : `Model memprediksi perubahan ${formatSignedRupiah(prediction.nominalChange)} (${formatSignedPercent(prediction.percentChange)}) dari harga aktual terakhir.`}</p></div></section>{prediction.prediction !== null && <section className="metric-grid three"><MetricCard icon={Database} label="Harga aktual terakhir" value={<>{formatRupiah(prediction.latestActual)}<small>/kg</small></>} context={formatDate(region.actualDate!)} /><MetricCard icon={Sparkles} label="Prediksi H+1" value={<>{formatRupiah(prediction.prediction)}<small>/kg</small></>} context="Hasil penelitian, bukan kepastian" tone="gold" /><MetricCard icon={TrendingUp} label="Selisih prediksi dari HET" value={formatSignedRupiah(prediction.predictionHetDifference)} context={formatSignedPercent(prediction.predictionHetPercent)} tone={prediction.predictionHetStatus === 'Di atas HET' ? 'warning' : 'default'} /></section>}</div>}

      {tab === 'evaluasi' && <div className="detail-tab-content"><section className="unavailable-hero"><FileWarning /><div><span className="eyebrow">HASIL EVALUASI BELUM TERSEDIA</span><h2>Evaluasi wilayah belum dapat ditampilkan</h2><p>Folder project tidak memuat MAE, RMSE, MAPE, atau pasangan error historis untuk kode BPS {region.code}. Tidak ada angka contoh yang digunakan.</p><Link className="text-link" to="/evaluasi-model">Lihat status evaluasi model</Link></div></section></div>}

      {tab === 'sumber' && <div className="detail-tab-content source-detail"><section className="panel"><Store /><h2>Pasar pantauan</h2>{region.markets.length ? <ul>{region.markets.map((market) => <li key={market}>{market}</li>)}</ul> : <p>Data belum tersedia</p>}</section><section className="panel"><Database /><h2>Sumber dan kelengkapan</h2><dl><div><dt>Harga aktual</dt><dd>{dashboardMeta.priceSourceName}</dd></div><div><dt>HET</dt><dd>{dashboardMeta.hetBasis}</dd></div><div><dt>UMK</dt><dd>{dashboardMeta.umkSourceName}</dd></div><div><dt>Prediksi</dt><dd>{region.predictionAvailability}</dd></div><div><dt>Observasi historis</dt><dd>{formatNumber(region.recordCount)} baris valid</dd></div></dl><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer">Buka sumber harga<ExternalLink size={17} /></a></section></div>}
    </section>
    <button type="button" className="button secondary back-button" onClick={goBack}><ArrowLeft size={18} />Kembali ke daftar wilayah</button>
  </div>
}
