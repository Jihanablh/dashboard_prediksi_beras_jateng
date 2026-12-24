import { ArrowRight, BarChart3, CalendarRange, Database, MapPin, TrendingUp } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CountUp } from '../components/CountUp'
import { MetricCard } from '../components/MetricCard'
import { PredictionNote } from '../components/PredictionNote'
import { Reveal } from '../components/Reveal'
import { RicePlant } from '../components/RicePlant'
import { TermHelp } from '../components/TermHelp'
import { TrendChart } from '../components/TrendChart'
import type { MapRegion } from '../components/RegionMap'
import { dashboardMeta, datasetStatistics, periods, regions, workbookAudit } from '../data/dashboardData'
import { finalTest, modelInfo } from '../data/researchResults'
import { average, getHetForDate, getLeaders, getStatusCounts, joinNames, median, regionLabel, toPredictionView, toRegionView } from '../utils/dashboard'
import { formatDate, formatDateRange, formatDecimal, formatNumber, formatRupiah } from '../utils/format'

const RegionMap = lazy(() => import('../components/RegionMap').then((module) => ({ default: module.RegionMap })))

const trend = datasetStatistics.monthly.map((item) => ({ month: item.month, price: item.mean, days: null, het: getHetForDate(`${item.month}-15`) }))

export function HomePage() {
  const period = periods[0]!
  const views = useMemo(() => regions.map((region) => toRegionView(region, period)), [period])
  const predictions = useMemo(() => regions.map(toPredictionView).filter((region) => region.prediction !== null), [])
  const status = getStatusCounts(views)
  const prices = views.map((region) => region.selectedActual).filter((value): value is number => value !== null)
  const observed = formatDateRange(views.flatMap((region) => region.selectedActualDate ?? []))
  const highest = getLeaders(views, (region) => region.selectedActual)
  const widest = getLeaders(views, (region) => region.difference === null ? null : Math.abs(region.difference))
  const widestAbove = widest.filter((region) => (region.difference ?? 0) > 0).length
  const highestPrediction = getLeaders(predictions, (region) => region.prediction)[0]
  const mapRegions: MapRegion[] = views.map((region) => ({ code: region.code, kind: region.kind, name: region.name, status: region.status, price: region.selectedActual, het: region.selectedHet, difference: region.difference, differencePercent: region.differencePercent, umk: region.selectedUmk }))

  useEffect(() => { document.title = dashboardMeta.title }, [])

  return <div className="home-page">
    <section className="home-hero">
      <div className="hero-grid container">
        <div className="hero-copy">
          <h1>Inteligensi Beras Jateng</h1>
          <p>Lihat harga beras medium di 35 kabupaten/kota, bandingkan dengan harga eceran tertinggi (HET), lalu baca hasil prediksi satu hari ke depan beserta tingkat kesalahannya.</p>
          <div className="hero-actions"><Link className="button primary" to="/eksplorasi/peta">Buka peta harga<ArrowRight size={18} aria-hidden="true" /></Link><Link className="button secondary" to="/prediksi">Lihat prediksi H+1</Link></div>
          <div className="hero-meta"><span><CalendarRange size={17} aria-hidden="true" />Data sampai {formatDate(dashboardMeta.latestDataDate)}</span><span><Database size={17} aria-hidden="true" />{formatNumber(workbookAudit.recordCount)} observasi tervalidasi</span></div>
        </div>
        <RicePlant />
      </div>
      <div className="hero-insights container" aria-label="Tiga temuan utama">
        <article><span>Posisi terhadap HET</span><strong>{status['Di atas HET']} wilayah di atas HET</strong><small>{status['Sesuai HET']} sesuai dan {status['Di bawah HET']} di bawah, dari harga terakhir tiap wilayah pada {observed}</small></article>
        <article><span>Harga tertinggi</span><strong>{joinNames(highest.map(regionLabel))}</strong><small>{formatRupiah(highest[0]?.selectedActual ?? null)}/kg</small></article>
        <article><span>Selisih terbesar dari HET</span><strong>{joinNames(widest.map(regionLabel))}</strong><small>Berselisih {formatRupiah(Math.abs(widest[0]?.difference ?? 0))}/kg: {widestAbove} di atas dan {widest.length - widestAbove} di bawah HET</small></article>
      </div>
    </section>

    <section className="container home-section" aria-labelledby="overview-title">
      <header className="section-heading"><div><h2 id="overview-title">Gambaran umum harga</h2><p>Rata-rata bulanan seluruh wilayah, dibandingkan dengan HET yang berlaku.</p></div><Link className="text-link" to="/eksplorasi/statistika">Lihat statistika data<ArrowRight size={17} aria-hidden="true" /></Link></header>
      <Reveal className="overview-grid">
        <article className="panel overview-chart"><div className="chart-legend"><span><i className="actual" />Rata-rata harga</span><span><i className="het" />HET yang berlaku</span></div><TrendChart data={trend} className="overview-trend" label="Rata-rata harga beras bulanan di Jawa Tengah dibandingkan HET, Januari 2021 sampai Oktober 2026" /></article>
        <div className="overview-metrics">
          <MetricCard icon={TrendingUp} label="Rata-rata harga terakhir" value={<><CountUp value={average(prices) ?? 0} format={formatRupiah} /><small>/kg</small></>} context={`Dari ${prices.length} wilayah pada ${observed}`} />
          <MetricCard icon={BarChart3} label="Median harga terakhir" value={<><CountUp value={median(prices) ?? 0} format={formatRupiah} /><small>/kg</small></>} context="Nilai tengah dari seluruh wilayah" tone="gold" />
          <MetricCard icon={MapPin} label="Cakupan wilayah" value={<><CountUp value={workbookAudit.regionCount} format={formatNumber} /> kabupaten/kota</>} context="Seluruh Provinsi Jawa Tengah" tone="success" />
        </div>
      </Reveal>
    </section>

    <section className="container home-section" aria-labelledby="map-title">
      <Reveal className="panel home-map">
        <div className="home-map-copy">
          <h2 id="map-title">Status harga di peta</h2>
          <p>Warna menunjukkan posisi harga terakhir tiap wilayah terhadap HET.</p>
          <ul className="status-bars">{([['Di atas HET', 'above'], ['Sesuai HET', 'equal'], ['Di bawah HET', 'below']] as const).map(([name, tone]) => <li key={name}><span><i className={tone} />{name}</span><strong>{status[name]} wilayah</strong><b aria-hidden="true"><i className={tone} style={{ width: `${status[name] / views.length * 100}%` }} /></b></li>)}</ul>
          <Link className="button secondary" to="/eksplorasi/peta">Jelajahi peta<ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <Suspense fallback={<div className="map-skeleton" role="status">Memuat peta…</div>}><RegionMap regions={mapRegions} compact interactive={false} title="Ringkasan status harga Jawa Tengah" /></Suspense>
      </Reveal>
    </section>

    <section className="container home-section"><Reveal className="home-dual">
      <article className="feature-card is-leaf"><h2>Prediksi untuk {predictions.length} dari 35 wilayah</h2><p>Target prediksi {formatDate(modelInfo.targetDate)}. Sepuluh wilayah lain tidak diprediksi karena catatan harga tujuh hari terakhirnya tidak lengkap.</p>{highestPrediction && <strong>Tertinggi: {regionLabel(highestPrediction)}, {formatRupiah(highestPrediction.prediction)}/kg</strong>}<Link className="text-link" to="/prediksi">Lihat hasil prediksi<ArrowRight size={17} aria-hidden="true" /></Link></article>
      <article className="feature-card is-grain"><h2>Rata-rata meleset Rp{formatDecimal(finalTest.lightgbm.mae)}/kg</h2><p>Diuji pada {formatNumber(finalTest.observations)} observasi. {modelInfo.name} lebih baik daripada pembanding sederhana pada RMSE, tetapi belum lebih baik pada MAE dan MAPE.</p><Link className="text-link" to="/evaluasi-model">Lihat evaluasi model<ArrowRight size={17} aria-hidden="true" /></Link></article>
    </Reveal>
    <PredictionNote />
    <TermHelp items={['HET', 'UMK', 'H+1', 'RMSE']} /></section>
  </div>
}
