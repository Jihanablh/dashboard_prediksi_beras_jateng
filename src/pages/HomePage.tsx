import { ArrowRight, BarChart3, CalendarRange, Database, Map, Sparkles, TrendingUp } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MetricCard } from '../components/MetricCard'
import { PredictionNote } from '../components/PredictionNote'
import { TermHelp } from '../components/TermHelp'
import type { MapRegion } from '../components/RegionMap'
import { dashboardMeta, periods, regions, workbookAudit } from '../data/dashboardData'
import { finalTest, modelInfo } from '../data/researchResults'
import { average, getLeaders, getStatusCounts, joinNames, median, regionLabel, toPredictionView, toRegionView } from '../utils/dashboard'
import { formatDate, formatDateRange, formatDecimal, formatNumber, formatRupiah } from '../utils/format'

const RegionMap = lazy(() => import('../components/RegionMap').then((module) => ({ default: module.RegionMap })))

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
          <span className="eyebrow">Penelitian skripsi · Jawa Tengah</span>
          <h1>Inteligensi Beras Jateng</h1>
          <p>Lihat harga beras medium di 35 kabupaten/kota, bandingkan dengan harga eceran tertinggi (HET), lalu baca hasil prediksi satu hari ke depan beserta tingkat kesalahannya.</p>
          <div className="hero-meta"><span><CalendarRange size={18} aria-hidden="true" />Data sampai {formatDate(dashboardMeta.latestDataDate)}</span><span><Database size={18} aria-hidden="true" />{formatNumber(workbookAudit.recordCount)} observasi tervalidasi</span></div>
          <div className="hero-actions"><Link className="button hero-primary" to="/eksplorasi/harga-het">Lihat harga dan HET<ArrowRight size={18} aria-hidden="true" /></Link><Link className="button hero-secondary" to="/prediksi">Lihat prediksi H+1<ArrowRight size={18} aria-hidden="true" /></Link></div>
        </div>
        <div className="hero-map"><Suspense fallback={<div className="map-skeleton" role="status">Memuat peta…</div>}><RegionMap regions={mapRegions} compact interactive={false} title="Ringkasan status harga Jawa Tengah" /></Suspense>
          <ul className="hero-legend" aria-label="Arti warna peta"><li><i className="above" />Di atas HET</li><li><i className="equal" />Sesuai HET</li><li><i className="below" />Di bawah HET</li></ul>
        </div>
      </div>
      <div className="hero-insights container" aria-label="Tiga temuan utama">
        <article><span>Posisi terhadap HET</span><strong>{status['Di atas HET']} wilayah di atas HET</strong><small>{status['Sesuai HET']} sesuai dan {status['Di bawah HET']} di bawah, dari harga terakhir tiap wilayah pada {observed}</small></article>
        <article><span>Harga tertinggi</span><strong>{joinNames(highest.map(regionLabel))}</strong><small>{formatRupiah(highest[0]?.selectedActual ?? null)}/kg</small></article>
        <article><span>Selisih terbesar dari HET</span><strong>{joinNames(widest.map(regionLabel))}</strong><small>Berselisih {formatRupiah(Math.abs(widest[0]?.difference ?? 0))}/kg: {widestAbove} di atas dan {widest.length - widestAbove} di bawah HET</small></article>
      </div>
    </section>

    <section className="container home-section" aria-labelledby="overview-title">
      <header className="section-heading"><div><h2 id="overview-title">Gambaran umum harga</h2><p>Dihitung dari harga terakhir setiap wilayah pada {observed}. Data berhenti di tanggal tersebut dan tidak diperbarui otomatis.</p></div><Link className="text-link" to="/eksplorasi/statistika">Lihat statistika data<ArrowRight size={17} aria-hidden="true" /></Link></header>
      <div className="metric-grid three"><MetricCard icon={TrendingUp} label="Rata-rata harga" value={<>{formatRupiah(average(prices))}<small>/kg</small></>} context={`Dari ${prices.length} wilayah`} /><MetricCard icon={BarChart3} label="Median harga" value={<>{formatRupiah(median(prices))}<small>/kg</small></>} context="Nilai tengah dari seluruh wilayah" tone="gold" /><MetricCard icon={Map} label="Cakupan wilayah" value={`${workbookAudit.regionCount} kabupaten/kota`} context="Seluruh Provinsi Jawa Tengah" tone="success" /></div>
      <TermHelp items={['HET', 'UMK', 'H+1', 'RMSE']} />
    </section>

    <section className="container home-dual">
      <article className="feature-card"><Sparkles size={26} aria-hidden="true" /><h2>Prediksi untuk {predictions.length} dari 35 wilayah</h2><p>Target prediksi {formatDate(modelInfo.targetDate)}. Sepuluh wilayah lain tidak diprediksi karena catatan harga tujuh hari terakhirnya tidak lengkap.</p>{highestPrediction && <strong>Tertinggi: {regionLabel(highestPrediction)}, {formatRupiah(highestPrediction.prediction)}/kg</strong>}<Link className="text-link" to="/prediksi">Lihat hasil prediksi<ArrowRight size={17} aria-hidden="true" /></Link></article>
      <article className="feature-card"><BarChart3 size={26} aria-hidden="true" /><h2>Rata-rata meleset Rp{formatDecimal(finalTest.lightgbm.mae)}/kg</h2><p>Diuji pada {formatNumber(finalTest.observations)} observasi. {modelInfo.name} lebih baik daripada pembanding sederhana pada RMSE, tetapi belum lebih baik pada MAE dan MAPE.</p><Link className="text-link" to="/evaluasi-model">Lihat evaluasi model<ArrowRight size={17} aria-hidden="true" /></Link></article>
    </section>
    <div className="container"><PredictionNote /></div>

    <section className="container home-explore" aria-labelledby="explore-title"><h2 id="explore-title">Jelajahi data</h2><div className="entry-grid">
      <Link to="/eksplorasi/peta"><h3>Peta wilayah</h3><p>Lihat status harga tiap wilayah di peta.</p><ArrowRight aria-hidden="true" /></Link>
      <Link to="/eksplorasi/statistika"><h3>Statistika data</h3><p>Sebaran harga, tren bulanan, dan kelengkapan data.</p><ArrowRight aria-hidden="true" /></Link>
      <Link to="/wilayah"><h3>Direktori wilayah</h3><p>Cari satu wilayah lalu buka profil lengkapnya.</p><ArrowRight aria-hidden="true" /></Link>
    </div></section>
  </div>
}
