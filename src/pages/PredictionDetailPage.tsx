import { AlertCircle, ArrowLeft, BarChart3, Database, ExternalLink, Info, MapPin, Sparkles, Store, TrendingUp, WalletCards } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MetricCard } from '../components/MetricCard'
import { PredictionNote } from '../components/PredictionNote'
import { RegionMap, type MapRegion } from '../components/RegionMap'
import { StatusBadge } from '../components/StatusBadge'
import { TermHelp } from '../components/TermHelp'
import { dashboardMeta, datasetStatistics, periods, regions } from '../data/dashboardData'
import { regionMonthly } from '../data/generated/regionMonthly'
import { hetPeriods } from '../data/hetPeriods'
import { finalTest, modelInfo, regionEvaluations, targetDateResults } from '../data/researchResults'
import type { DetailTab } from '../types/dashboard'
import { average, getHetForDate, getRank, isLastPriceEarly, median, regionLabel, toPredictionView, toRegionView } from '../utils/dashboard'
import { getPriceAxis } from '../utils/chart'
import { formatDate, formatDecimal, formatMonth, formatNumber, formatPercent, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const tabs: { id: DetailTab; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' }, { id: 'tren', label: 'Tren harga' }, { id: 'prediksi', label: 'Prediksi' }, { id: 'evaluasi', label: 'Evaluasi model' }, { id: 'sumber', label: 'Sumber data' },
]
type ReturnContext = { returnTo?: string; scrollY?: number }
const backLabels: Record<string, string> = {
  '/eksplorasi/harga-het': 'Kembali ke Harga dan HET', '/eksplorasi/peta': 'Kembali ke peta wilayah', '/prediksi': 'Kembali ke tabel prediksi',
}
const monthName = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))

export function PredictionDetailPage() {
  const { code } = useParams()
  const [params, setParams] = useSearchParams()
  const region = regions.find((item) => item.code === code)
  const period = periods.includes(params.get('period') ?? '') ? params.get('period')! : periods[0]!
  const tab = (tabs.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'ringkasan') as DetailTab
  const [allYears, setAllYears] = useState(true)
  const views = useMemo(() => regions.map((item) => toRegionView(item, period)), [period])
  const selected = views.find((item) => item.code === code)
  const prediction = region ? toPredictionView(region) : null
  const evaluation = regionEvaluations.find((item) => item.code === code)
  const target = targetDateResults.find((item) => item.code === code)
  const completeness = datasetStatistics.regionDistributions.find((item) => item.code === code)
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
  const monthly = (code ? regionMonthly[code] ?? [] : []).filter(([month]) => allYears || month.startsWith(period)).map(([month, price, days]) => ({ month, price, days, het: getHetForDate(`${month}-15`) }))
  const axis = getPriceAxis(monthly.flatMap((item) => item.het === null ? [item.price] : [item.price, item.het]))
  const mapRegions: MapRegion[] = views.map((item) => ({ code: item.code, kind: item.kind, name: item.name, status: item.status, price: item.selectedActual, het: item.selectedHet, difference: item.difference, differencePercent: item.differencePercent, umk: item.selectedUmk }))

  const pageTitle = `${region ? regionLabel(region) : 'Wilayah tidak ditemukan'} | ${dashboardMeta.title}`

  useEffect(() => {
    if (code && stateReturnTo) sessionStorage.setItem(`region-return:${code}`, JSON.stringify({ returnTo: stateReturnTo, scrollY: stateScrollY }))
  }, [code, stateReturnTo, stateScrollY])
  useEffect(() => {
    document.title = pageTitle
  }, [pageTitle])

  const updateParam = (key: string, value: string | null) => setParams((current) => { const updated = new URLSearchParams(current); if (value) updated.set(key, value); else updated.delete(key); return updated }, { replace: true, state: location.state })
  const setTab = (next: DetailTab) => updateParam('tab', next === 'ringkasan' ? null : next)
  const onTabKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length
    setTab(tabs[nextIndex]!.id)
    document.getElementById(`detail-tab-${tabs[nextIndex]!.id}`)?.focus()
  }
  const goBack = () => navigate(returnContext.returnTo ?? '/wilayah', { state: { restoreScrollY: returnContext.scrollY ?? 0 } })

  if (!region || !selected || !prediction || !evaluation || !target || !completeness) return <div className="container page-stack"><section className="not-found panel"><AlertCircle size={42} aria-hidden="true" /><h1>Wilayah tidak ditemukan</h1><p>Alamat ini tidak cocok dengan 35 kabupaten/kota di Jawa Tengah.</p><Link className="button primary" to="/wilayah"><ArrowLeft size={18} aria-hidden="true" />Kembali ke daftar wilayah</Link></section></div>

  const missingReason = isLastPriceEarly(region, dashboardMeta.latestDataDate)
    ? `Harga terakhir yang tercatat adalah ${formatDate(region.actualDate!)}, sehingga harga ${formatDate(dashboardMeta.latestDataDate)} kosong.`
    : 'Ada harga yang tidak tercatat pada 5–10 Oktober 2026.'

  return <div className="container page-stack detail-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Beranda</Link><span aria-hidden="true">/</span><Link to="/wilayah">Direktori Wilayah</Link><span aria-hidden="true">/</span><span aria-current="page">{regionLabel(region)}</span></nav>
    <header className="detail-hero"><div><span className="eyebrow">Profil wilayah · kode BPS {region.code}</span><h1>{regionLabel(region)}</h1><p>{selected.selectedActualDate ? `Harga terakhir periode ${period} tercatat pada ${formatDate(selected.selectedActualDate)}.` : `Harga periode ${period} tidak tersedia.`}</p><StatusBadge status={selected.status} /></div><label className="compact-field">Periode<select value={period} onChange={(event) => updateParam('period', event.target.value)}>{periods.map((item) => <option key={item}>{item}</option>)}</select></label></header>
    <div className="detail-tabs" role="tablist" aria-label="Bagian profil wilayah">{tabs.map((item, index) => <button key={item.id} id={`detail-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls={`detail-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)} onKeyDown={(event) => onTabKey(event, index)}>{item.label}</button>)}</div>

    <section id={`detail-panel-${tab}`} role="tabpanel" aria-labelledby={`detail-tab-${tab}`}>
      {tab === 'ringkasan' && <div className="detail-tab-content">
        <section className="metric-grid three"><MetricCard icon={Database} label="Harga terakhir" value={<>{formatRupiah(selected.selectedActual)}<small>/kg</small></>} context={`Peringkat ${getRank(selected.selectedActual, validPrices) ?? '–'} tertinggi dari ${validPrices.length} wilayah`} /><MetricCard icon={MapPin} label={`HET ${dashboardMeta.hetZone}`} value={<>{formatRupiah(selected.selectedHet)}<small>/kg</small></>} context="Berlaku pada tanggal harga tersebut" tone="gold" /><MetricCard icon={TrendingUp} label="Selisih dari HET" value={formatSignedRupiah(selected.difference)} context={formatSignedPercent(selected.differencePercent)} tone={selected.status === 'Di atas HET' ? 'warning' : 'default'} /><MetricCard icon={BarChart3} label="Dibanding rata-rata Jawa Tengah" value={selected.selectedActual === null || meanPrice === null ? 'Data tidak tersedia' : formatSignedRupiah(selected.selectedActual - meanPrice)} context={`Rata-rata ${formatRupiah(meanPrice)}/kg`} /><MetricCard icon={WalletCards} label={`UMK ${selected.selectedUmkYear ?? period}`} value={<>{formatRupiah(selected.selectedUmk)}<small>/bulan</small></>} context={`Peringkat ${getRank(selected.selectedUmk, validUmk) ?? '–'} tertinggi dari ${validUmk.length} wilayah`} tone="success" /><MetricCard icon={WalletCards} label="UMK dibanding median Jawa Tengah" value={selected.selectedUmk === null || medianUmk === null ? 'Data tidak tersedia' : formatSignedRupiah(selected.selectedUmk - medianUmk)} context={`Median ${formatRupiah(medianUmk)}/bulan`} /></section>
        <TermHelp items={['HET', 'UMK']} />
        <section className="detail-map panel"><header><h2>Lokasi di Jawa Tengah</h2><p>Garis tebal menandai {regionLabel(region)}.</p></header><RegionMap regions={mapRegions} selectedCode={region.code} interactive={false} /></section>
      </div>}

      {tab === 'tren' && <div className="detail-tab-content"><section className="panel chart-panel"><header className="panel-header"><div><h2>Rata-rata harga per bulan</h2><p>{allYears ? 'Januari 2021 sampai Oktober 2026' : `Tahun ${period}`}, dihitung dari hari yang harganya tercatat.</p></div><div className="segmented" role="group" aria-label="Rentang waktu grafik"><button type="button" aria-pressed={allYears} onClick={() => setAllYears(true)}>Semua tahun</button><button type="button" aria-pressed={!allYears} onClick={() => setAllYears(false)}>Tahun {period}</button></div></header>
        <div className="chart-legend"><span><i className="actual" />Rata-rata harga</span><span><i className="het" />HET yang berlaku</span></div>
        <div className="history-chart" role="img" aria-label={`Rata-rata harga bulanan ${regionLabel(region)} dibandingkan HET`}><ResponsiveContainer width="100%" height="100%"><LineChart data={monthly} margin={{ top: 12, right: 18, bottom: 8, left: 4 }}><CartesianGrid strokeDasharray="3 4" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 12 }} ticks={allYears ? monthly.map((item) => item.month).filter((month) => month.endsWith('-01')) : undefined} interval={allYears ? 0 : 'preserveStartEnd'} minTickGap={8} tickFormatter={(value: string) => allYears ? value.slice(0, 4) : monthName(value)} /><YAxis width={74} tick={{ fontSize: 12 }} domain={axis.domain} ticks={axis.ticks} tickFormatter={(value: number) => formatRupiah(value)} /><Tooltip content={({ active, payload }) => { const item = active ? payload?.[0]?.payload as typeof monthly[number] | undefined : undefined; return item ? <div className="chart-tooltip"><strong>{formatMonth(item.month)}</strong><span>Rata-rata {formatRupiah(item.price)}/kg</span><span>HET {formatRupiah(item.het)}/kg</span><span>{item.days} hari tercatat</span></div> : null }} /><Line type="stepAfter" dataKey="het" stroke="var(--het)" strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} /><Line type="linear" dataKey="price" stroke="var(--actual)" strokeWidth={2.5} dot={allYears ? false : { r: 3 }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
        <p className="chart-summary">Garis HET memakai nilai yang berlaku pada tanggal 15 setiap bulan. HET berubah {hetPeriods.slice(1).map((item) => formatDate(item.start)).join(', ')}.</p></section></div>}

      {tab === 'prediksi' && <div className="detail-tab-content"><section className="prediction-detail-card"><Sparkles aria-hidden="true" /><div><span>Prediksi untuk {formatDate(modelInfo.targetDate)}</span><h2>{prediction.prediction === null ? 'Prediksi tidak tersedia' : `${formatRupiah(prediction.prediction)}/kg`}</h2><p>{prediction.prediction === null ? `Model membutuhkan harga tujuh hari terakhir yang lengkap. ${missingReason}` : `${(prediction.nominalChange ?? 0) >= 0 ? 'Naik' : 'Turun'} ${formatRupiah(Math.abs(prediction.nominalChange ?? 0))} (${formatSignedPercent(prediction.percentChange)}) dari harga terakhir.`}</p></div></section>
        <section className="metric-grid three"><MetricCard icon={Database} label="Harga terakhir" value={<>{formatRupiah(prediction.latestActual)}<small>/kg</small></>} context={formatDate(region.actualDate!)} />{prediction.prediction !== null && <MetricCard icon={TrendingUp} label="Prediksi dibanding HET" value={formatSignedRupiah(prediction.predictionHetDifference)} context={prediction.predictionHetStatus} tone={prediction.predictionHetStatus === 'Di atas HET' ? 'warning' : 'default'} />}<MetricCard icon={BarChart3} label={`Harga aktual ${formatDate(modelInfo.targetDate)}`} value={target.actual === null ? 'Tidak tercatat' : <>{formatRupiah(target.actual)}<small>/kg</small></>} context={target.actual !== null && target.prediction !== null ? `Prediksi meleset Rp${formatDecimal(Math.abs(target.actual - target.prediction))}/kg` : 'Tidak dibandingkan dengan prediksi'} tone="gold" /></section><PredictionNote /></div>}

      {tab === 'evaluasi' && <div className="detail-tab-content"><section className="metric-grid three">{([['rmse', 'RMSE', ' Rp/kg'], ['mae', 'MAE', ' Rp/kg'], ['mape', 'MAPE', '%']] as const).map(([id, name, unit]) => <article className="score-card" key={id}><header><h2>{name}</h2></header><dl><div className={evaluation.lightgbm[id] < evaluation.naive[id] ? 'is-better' : ''}><dt><i className="prediction" />{modelInfo.name}</dt><dd>{formatDecimal(evaluation.lightgbm[id])}<small>{unit}</small></dd></div><div className={evaluation.naive[id] < evaluation.lightgbm[id] ? 'is-better' : ''}><dt><i className="naive" />{modelInfo.baseline}</dt><dd>{formatDecimal(evaluation.naive[id])}<small>{unit}</small></dd></div></dl><p>{evaluation.lightgbm[id] < evaluation.naive[id] ? 'LightGBM lebih baik' : 'Pembanding sederhana lebih baik'}</p></article>)}</section>
        <p className="inline-note"><Info size={18} aria-hidden="true" /><span>Dihitung dari {formatNumber(evaluation.observations)} observasi {regionLabel(region)} pada {formatDate(finalTest.start)}–{formatDate(finalTest.end)}.{evaluation.observations < 120 && ' Jumlah observasinya sedikit, jadi hasilnya perlu dibaca hati-hati.'} <Link to="/evaluasi-model">Lihat evaluasi seluruh wilayah</Link></span></p><TermHelp items={['RMSE', 'MAE', 'MAPE', 'LightGBM', 'Naive persistence']} /></div>}

      {tab === 'sumber' && <div className="detail-tab-content source-detail"><section className="panel"><Store aria-hidden="true" /><h2>Pasar pantauan</h2>{region.markets.length ? <ul>{region.markets.map((market) => <li key={market}>{market}</li>)}</ul> : <p>Nama pasar tidak tercatat pada sumber data.</p>}</section><section className="panel"><Database aria-hidden="true" /><h2>Sumber dan kelengkapan</h2><dl><div><dt>Harga beras</dt><dd>{dashboardMeta.priceSourceName}</dd></div><div><dt>UMK</dt><dd>{dashboardMeta.umkSourceName}</dd></div><div><dt>Data harga</dt><dd>{formatDate(region.firstDate)}–{formatDate(region.actualDate!)}</dd></div><div><dt>Hari tercatat</dt><dd>{formatNumber(completeness.count)} dari {formatNumber(datasetStatistics.calendarDateCount)} hari ({formatPercent(completeness.completenessPercent)})</dd></div></dl><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer">Buka situs sumber harga<ExternalLink size={17} aria-hidden="true" /></a></section></div>}
    </section>
    <button type="button" className="button secondary back-button" onClick={goBack}><ArrowLeft size={18} aria-hidden="true" />{backLabels[returnContext.returnTo?.split('?')[0] ?? ''] ?? 'Kembali ke daftar wilayah'}</button>
  </div>
}
