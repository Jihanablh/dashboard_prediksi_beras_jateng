import { AlertCircle, ArrowLeft, BarChart3, Beaker, CalendarDays, Database, ExternalLink, MapPin, RefreshCw, Sparkles, Store, TrendingUp, WalletCards } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MetricCard } from '../components/MetricCard'
import { RegionMap, type MapRegion } from '../components/RegionMap'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, periods, regions, workbookAudit } from '../data/dashboardData'
import { evaluationDataset } from '../data/evaluationData'
import type { DetailTab, PricePoint } from '../types/dashboard'
import { average, median, toPredictionView, toRegionView } from '../utils/dashboard'
import { formatAxisRupiah, formatDate, formatNumber, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const tabs: { id: DetailTab; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' }, { id: 'tren', label: 'Tren Harga' }, { id: 'prediksi', label: 'Prediksi' }, { id: 'evaluasi', label: 'Evaluasi Model' }, { id: 'sumber', label: 'Sumber Data' },
]
type ReturnContext = { returnTo?: string; scrollY?: number }
type ForecastChartPoint = { date: string; actual: number | null; forecast: number | null; het: number | null; kind: 'actual' | 'forecast' }

function ForecastTooltip({ active, payload, label }: { active?: boolean; payload?: readonly { payload?: ForecastChartPoint }[]; label?: string | number }) {
  const point = payload?.[0]?.payload
  if (!active || !point || !label) return null
  return <div className="chart-tooltip complete-tooltip"><strong>{formatDate(String(label))}</strong>{point.kind === 'actual' ? <span>Harga aktual: {formatRupiah(point.actual)}/kg</span> : <span>Prediksi H+1: {formatRupiah(point.forecast)}/kg</span>}<span>HET: {formatRupiah(point.het)}/kg</span></div>
}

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
  const trendData = periodHistory.map((point) => ({ ...point, het: point.date >= dashboardMeta.hetEffectiveDate ? region?.het ?? null : null }))
  const preHetPoints = trendData.filter((point) => point.date < dashboardMeta.hetEffectiveDate)
  const trendNote = Number(period) < 2025 ? 'HET Zona I belum berlaku pada tahun ini; area grafik hanya menampilkan harga aktual.' : period === '2025' ? `HET mulai ditampilkan sejak ${formatDate(dashboardMeta.hetEffectiveDate)}; area sebelumnya diberi latar netral.` : `HET Rp13.500/kg berlaku sepanjang observasi ${period}.`
  const regionalEvaluation = evaluationDataset.regions.find((item) => item.code === code)
  const evaluationQualifier = evaluationDataset.isTemporary ? 'sementara' : 'tervalidasi'
  const recentActuals = history?.filter((point) => !region?.actualDate || point.date <= region.actualDate).slice(-6) ?? []
  const forecastChartData: ForecastChartPoint[] = prediction?.prediction === null || !prediction?.predictionDate ? [] : [
    ...recentActuals.map((point, index) => ({ date: point.date, actual: point.price, forecast: index === recentActuals.length - 1 ? point.price : null, het: prediction.predictionHet, kind: 'actual' as const })),
    { date: prediction.predictionDate, actual: null, forecast: prediction.prediction, het: prediction.predictionHet, kind: 'forecast' as const },
  ]
  const forecastValues = forecastChartData.flatMap((point) => [point.actual, point.forecast, point.het]).filter((value): value is number => value !== null)
  const forecastDomain: [number, number] = forecastValues.length ? [Math.floor((Math.min(...forecastValues) - 250) / 100) * 100, Math.ceil((Math.max(...forecastValues) + 250) / 100) * 100] : [0, 1]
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
    <header className="detail-hero"><div><span className="eyebrow">KODE BPS {region.code} · PROFIL ANALISIS WILAYAH</span><h1>{region.kind} {region.name}</h1><p>Harga aktual, HET, UMK, tren, prediksi LightGBM, dan evaluasi dalam satu profil.</p><small>Periode aktif {period} · observasi terbaru {selected.selectedActualDate ? formatDate(selected.selectedActualDate) : 'Data belum tersedia'}</small></div><StatusBadge status={selected.status} /></header>
    <div className="detail-tabs" role="tablist" aria-label="Bagian profil wilayah">{tabs.map((item, index) => <button key={item.id} id={`detail-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls={`detail-panel-${item.id}`} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)} onKeyDown={(event) => onTabKey(event, index)}>{item.label}</button>)}</div>

    <section id={`detail-panel-${tab}`} role="tabpanel" aria-labelledby={`detail-tab-${tab}`}>
      {tab === 'ringkasan' && <div className="detail-tab-content"><section className="metric-grid three"><MetricCard icon={Database} label="Harga aktual" value={<>{formatRupiah(selected.selectedActual)}<small>/kg</small></>} context={selected.selectedActualDate ? formatDate(selected.selectedActualDate) : 'Data belum tersedia'} /><MetricCard icon={MapPin} label="HET" value={selected.selectedHet === null ? 'HET belum berlaku' : <>{formatRupiah(selected.selectedHet)}<small>/kg</small></>} context={dashboardMeta.hetZone} tone="gold" /><MetricCard icon={WalletCards} label={`UMK ${selected.selectedUmkYear ?? period}`} value={<>{formatRupiah(selected.selectedUmk)}<small>/bulan</small></>} context="Sumber: BPS" tone="success" /><MetricCard icon={TrendingUp} label="Selisih terhadap HET" value={formatSignedRupiah(selected.difference)} context={formatSignedPercent(selected.differencePercent)} tone={selected.status === 'Di atas HET' ? 'warning' : 'default'} /><MetricCard icon={BarChart3} label="Peringkat harga" value={priceRank ? `Ke-${priceRank}` : 'Data belum tersedia'} context={`dari ${validPrices.length} wilayah valid`} /><MetricCard icon={WalletCards} label="Peringkat UMK" value={umkRank ? `Ke-${umkRank}` : 'Data belum tersedia'} context={`dari ${validUmk.length} wilayah valid`} /></section><section className="comparison-grid"><article className="panel"><h2>Harga terhadap rata-rata Jawa Tengah</h2><strong>{selected.selectedActual === null || meanPrice === null ? 'Data belum tersedia' : formatSignedRupiah(selected.selectedActual - meanPrice)}</strong><p>Rata-rata {formatRupiah(meanPrice)}/kg pada periode {period}.</p></article><article className="panel"><h2>UMK terhadap median Jawa Tengah</h2><strong>{selected.selectedUmk === null || medianUmk === null ? 'Data belum tersedia' : formatSignedRupiah(selected.selectedUmk - medianUmk)}</strong><p>Median UMK {formatRupiah(medianUmk)}/bulan.</p></article></section><section className="detail-map panel"><header><h2>Lokasi dalam Jawa Tengah</h2><p>Wilayah terpilih disorot; detail tidak hanya dapat diakses melalui peta.</p></header><RegionMap regions={mapRegions} selectedCode={region.code} interactive={false} /></section></div>}

      {tab === 'tren' && <div className="detail-tab-content"><section className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">RIWAYAT HARGA AKTUAL</span><h2>Tren Harga {period}</h2><p>Sampel mingguan dari observasi harian valid. Garis HET mengikuti tanggal efektif kebijakan.</p></div></header>{historyError ? <div className="error-state" role="alert"><AlertCircle /><h3>Riwayat gagal dimuat</h3><button className="button secondary" type="button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={17} />Coba lagi</button></div> : history === null ? <div className="chart-skeleton" role="status">Memuat riwayat harga…</div> : trendData.length ? <><div className="history-chart" role="img" aria-label={`Tren harga ${region.kind} ${region.name} tahun ${period}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={trendData} margin={{ top: 12, right: 28, bottom: 28, left: 24 }}><CartesianGrid strokeDasharray="3 4" />{period === '2025' && preHetPoints.length > 1 && <ReferenceArea x1={preHetPoints[0]!.date} x2={preHetPoints.at(-1)!.date} fill="var(--unavailable)" fillOpacity={0.13} label={{ value: 'HET belum berlaku', position: 'insideTopLeft', fill: 'var(--muted)', fontSize: 11 }} />}<XAxis dataKey="date" minTickGap={38} padding={{ left: 8, right: 14 }} tickFormatter={(value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))} /><YAxis domain={['dataMin - 400', 'dataMax + 400']} tickFormatter={formatAxisRupiah} width={88} /><Tooltip labelFormatter={(label) => formatDate(String(label))} formatter={(value, name) => [`${formatRupiah(Number(value))}/kg`, name === 'price' ? 'Harga aktual' : 'HET berlaku']} /><Line type="monotone" dataKey="price" stroke="var(--actual)" strokeWidth={2.8} dot={false} isAnimationActive={false} /><Line type="stepAfter" dataKey="het" connectNulls={false} stroke="var(--gold-text)" strokeWidth={2} strokeDasharray="7 4" dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="actual" />Harga aktual</span><span><i className="median" />HET berlaku</span>{period === '2025' && <span><i className="neutral" />Sebelum efektif</span>}</div></> : <div className="empty-state"><CalendarDays /><h3>Riwayat periode ini belum tersedia</h3></div>}<p className="chart-summary">{trendNote}</p></section></div>}

      {tab === 'prediksi' && <div className="detail-tab-content">
        <section className="prediction-detail-card"><Sparkles /><div><span>LIGHTGBM · Target {workbookAudit.prediction.targetDate ? formatDate(workbookAudit.prediction.targetDate) : 'belum tersedia'}</span><h2>{prediction.prediction === null ? 'Prediksi belum tersedia' : `${formatRupiah(prediction.prediction)}/kg`}</h2><p>{prediction.prediction === null ? 'File sumber menandai wilayah ini sebagai prediksi tidak tersedia. Nilai tidak diganti dengan angka.' : `Perubahan dari aktual terakhir ${formatSignedRupiah(prediction.nominalChange)} (${formatSignedPercent(prediction.percentChange)}). Prediksi bukan kepastian harga.`}</p></div></section>
        {prediction.prediction !== null && <>
          <section className="forecast-facts"><article><span>Aktual terakhir</span><strong>{formatRupiah(prediction.latestActual)}/kg</strong><small>{region.actualDate ? formatDate(region.actualDate) : '—'}</small></article><article><span>Prediksi H+1</span><strong>{formatRupiah(prediction.prediction)}/kg</strong><small>{prediction.predictionDate ? formatDate(prediction.predictionDate) : '—'}</small></article><article><span>HET target</span><strong>{formatRupiah(prediction.predictionHet)}/kg</strong><small>{dashboardMeta.hetZone} · berlaku pada tanggal target</small></article><article><span>Perubahan</span><strong>{formatSignedRupiah(prediction.nominalChange)}</strong><small>{formatSignedPercent(prediction.percentChange)}</small></article><article><span>Selisih prediksi dari HET</span><strong>{formatSignedRupiah(prediction.predictionHetDifference)}</strong><small>{formatSignedPercent(prediction.predictionHetPercent)}</small></article><article><span>Status prediksi terhadap HET</span><StatusBadge status={prediction.predictionHetStatus} /><small>Berbeda dari status harga aktual.</small></article></section>
          <section className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">AKTUAL KE PREDIKSI</span><h2>Pergerakan H+1</h2><p>Observasi aktual terbaru dari data asli dihubungkan ke satu endpoint prediksi. Skala mengikuti aktual, prediksi, dan HET.</p></div></header>{historyError ? <div className="error-state" role="alert"><AlertCircle /><h3>Riwayat untuk grafik prediksi gagal dimuat</h3><button className="button secondary" type="button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={17} />Coba lagi</button></div> : history === null ? <div className="chart-skeleton" role="status">Memuat observasi aktual terbaru…</div> : recentActuals.length ? <><div className="forecast-chart" role="img" aria-label={`Enam observasi aktual terbaru dan prediksi H+1 ${region.kind} ${region.name}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={forecastChartData} margin={{ top: 16, right: 34, bottom: 24, left: 24 }}><CartesianGrid strokeDasharray="3 4" /><XAxis dataKey="date" minTickGap={28} padding={{ left: 12, right: 20 }} tickFormatter={(value: string) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))} /><YAxis domain={forecastDomain} tickFormatter={formatAxisRupiah} width={88} /><Tooltip content={<ForecastTooltip />} /><Line type="monotone" dataKey="actual" name="Harga aktual" stroke="var(--actual)" strokeWidth={2.8} connectNulls={false} dot={{ r: 3 }} isAnimationActive={false} /><Line type="linear" dataKey="forecast" name="Prediksi H+1" stroke="var(--teal)" strokeWidth={3} connectNulls dot={{ r: 5 }} isAnimationActive={false} /><Line type="linear" dataKey="het" name="HET" stroke="var(--gold-text)" strokeWidth={2} strokeDasharray="7 4" dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="actual" />Aktual</span><span><i className="forecast" />Prediksi LightGBM</span><span><i className="median" />HET {formatRupiah(prediction.predictionHet)}/kg</span></div><p className="chart-summary">Grafik memakai {recentActuals.length} observasi aktual asli hingga {region.actualDate ? formatDate(region.actualDate) : 'tanggal terakhir'} dan satu endpoint prediksi untuk {prediction.predictionDate ? formatDate(prediction.predictionDate) : 'tanggal target'}.</p></> : <div className="empty-state"><CalendarDays /><h3>Observasi aktual terbaru belum tersedia</h3></div>}</section>
        </>}
      </div>}

      {tab === 'evaluasi' && <div className="detail-tab-content"><section className="temporary-banner"><Beaker /><div><strong>{evaluationDataset.label}</strong><p>{evaluationDataset.evaluationStatus}</p></div></section>{regionalEvaluation && <><section className="metric-grid three"><MetricCard icon={BarChart3} label={`MAE ${evaluationQualifier}`} value={<>{formatRupiah(regionalEvaluation.mae)}<small>/kg</small></>} context={regionalEvaluation.sampleCount == null ? 'Jumlah sampel belum tersedia' : `${regionalEvaluation.sampleCount} sampel evaluasi`} /><MetricCard icon={TrendingUp} label={`RMSE ${evaluationQualifier}`} value={<>{formatRupiah(regionalEvaluation.rmse)}<small>/kg</small></>} context="Lebih peka terhadap error besar" tone="gold" /><MetricCard icon={Sparkles} label={`MAPE ${evaluationQualifier}`} value={`${regionalEvaluation.mape.toFixed(2)}%`} context={regionalEvaluation.bias == null ? 'Bias belum tersedia' : `Bias ${formatSignedRupiah(regionalEvaluation.bias)}`} tone="success" /></section><section className="panel regional-evaluation-note"><h2>Konteks evaluasi {region.kind} {region.name}</h2><p>Model {evaluationDataset.model.name} · {evaluationDataset.period.folds} fold expanding-window · periode evaluasi {evaluationDataset.period.evaluation}. {evaluationDataset.evaluationStatus}</p><Link className="text-link" to="/evaluasi-model">Bandingkan seluruh wilayah<ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} /></Link></section></>}</div>}

      {tab === 'sumber' && <div className="detail-tab-content source-detail"><section className="panel"><Store /><h2>Pasar pantauan</h2>{region.markets.length ? <ul>{region.markets.map((market) => <li key={market}>{market}</li>)}</ul> : <p>Data belum tersedia</p>}</section><section className="panel"><Database /><h2>Sumber dan kelengkapan</h2><dl><div><dt>Harga aktual</dt><dd>{dashboardMeta.priceSourceName}</dd></div><div><dt>HET</dt><dd>{dashboardMeta.hetBasis}</dd></div><div><dt>UMK</dt><dd>{dashboardMeta.umkSourceName}</dd></div><div><dt>Prediksi</dt><dd>{region.predictionAvailability}</dd></div><div><dt>Observasi historis</dt><dd>{formatNumber(region.recordCount)} baris valid</dd></div></dl><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer">Buka sumber harga<ExternalLink size={17} /></a></section></div>}
    </section>
    <button type="button" className="button secondary back-button" onClick={goBack}><ArrowLeft size={18} />Kembali ke daftar wilayah</button>
  </div>
}
