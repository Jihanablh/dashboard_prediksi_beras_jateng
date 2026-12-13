import { ArrowRight, BarChart3, CalendarRange, Database, Map, Sparkles, TrendingUp } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MetricCard } from '../components/MetricCard'
import type { MapRegion } from '../components/RegionMap'
import { dashboardMeta, periods, regions, workbookAudit } from '../data/dashboardData'
import { average, getStatusCounts, median, toPredictionView, toRegionView } from '../utils/dashboard'
import { formatDate, formatNumber, formatRupiah, formatSignedPercent, formatSignedRupiah } from '../utils/format'

const RegionMap = lazy(() => import('../components/RegionMap').then((module) => ({ default: module.RegionMap })))

export function HomePage() {
  const period = periods[0] ?? '2026'
  const views = useMemo(() => regions.map((region) => toRegionView(region, period, dashboardMeta.hetEffectiveDate)), [period])
  const predictions = useMemo(() => regions.map((region) => toPredictionView(region, dashboardMeta.hetEffectiveDate)), [])
  const status = getStatusCounts(views)
  const prices = views.map((region) => region.selectedActual).filter((value): value is number => value !== null)
  const predictionAvailable = predictions.filter((region) => region.prediction !== null)
  const highest = [...views].filter((region) => region.selectedActual !== null).sort((a, b) => (b.selectedActual ?? 0) - (a.selectedActual ?? 0))[0]
  const widestDifference = [...views].filter((region) => region.difference !== null).sort((a, b) => Math.abs(b.difference ?? 0) - Math.abs(a.difference ?? 0))[0]
  const highestPrediction = [...predictionAvailable].sort((a, b) => (b.prediction ?? 0) - (a.prediction ?? 0))[0]
  const mapRegions: MapRegion[] = views.map((region) => ({ code: region.code, kind: region.kind, name: region.name, status: region.status, price: region.selectedActual, het: region.selectedHet, difference: region.difference, differencePercent: region.differencePercent, umk: region.selectedUmk }))

  useEffect(() => { document.title = dashboardMeta.title }, [])

  return <div className="home-page">
    <section className="home-hero">
      <div className="hero-grid container">
        <div className="hero-copy"><span className="eyebrow">PLATFORM PENELITIAN · JAWA TENGAH</span><h1>Inteligensi Beras Jateng</h1><p>{dashboardMeta.description}. Jelajahi harga aktual, HET, UMK, data historis, dan hasil prediksi penelitian untuk 35 kabupaten/kota.</p><div className="hero-meta"><span><CalendarRange size={18} />Cutoff data penelitian: {formatDate(dashboardMeta.latestWorkbookDate)}</span><span><Database size={18} />{formatNumber(workbookAudit.recordCount)} observasi tervalidasi</span></div><div className="hero-actions"><Link className="button primary" to="/eksplorasi/harga-het">Eksplorasi data<ArrowRight size={18} /></Link><Link className="button inverse" to="/prediksi">Prediksi H+1<ArrowRight size={18} /></Link></div></div>
        <div className="hero-map" aria-label="Miniatur peta Jawa Tengah"><Suspense fallback={<div className="map-skeleton" role="status">Memuat peta…</div>}><RegionMap regions={mapRegions} compact interactive={false} title="Ringkasan status harga Jawa Tengah" /></Suspense><span>35 kabupaten/kota terhubung</span></div>
      </div>
      <div className="hero-insights container" aria-label="Tiga insight utama"><article><span>01 · Posisi terhadap HET</span><strong>{status['Di atas HET']} wilayah berada di atas HET</strong><small>Berdasarkan harga aktual periode {period}</small></article><article><span>02 · Harga tertinggi</span><strong>{highest ? `${highest.kind} ${highest.name}` : 'Data belum tersedia'}</strong><small>{highest ? `${formatRupiah(highest.selectedActual)}/kg` : 'Harga tidak tersedia'}</small></article><article><span>03 · Selisih terbesar</span><strong>{widestDifference ? `${widestDifference.kind} ${widestDifference.name}` : 'Data belum tersedia'}</strong><small>{widestDifference ? `${formatSignedRupiah(widestDifference.difference)} · ${formatSignedPercent(widestDifference.differencePercent)}` : 'Selisih tidak tersedia'}</small></article></div>
    </section>

    <section className="container home-section" aria-labelledby="overview-title"><header className="section-heading"><div><span className="eyebrow">RINGKASAN PENELITIAN</span><h2 id="overview-title">Gambaran umum data</h2><p>Ringkasan ini menggunakan observasi aktual terakhir pada periode {period}; bukan pemantauan real-time.</p></div><Link className="text-link" to="/eksplorasi/statistika">Lihat statistika data<ArrowRight size={17} /></Link></header><div className="metric-grid three"><MetricCard icon={TrendingUp} label="Rata-rata harga aktual" value={<>{formatRupiah(average(prices))}<small>/kg</small></>} context={`${prices.length} wilayah valid`} /><MetricCard icon={BarChart3} label="Median harga aktual" value={<>{formatRupiah(median(prices))}<small>/kg</small></>} context={`Observasi terakhir periode ${period}`} tone="gold" /><MetricCard icon={Map} label="Cakupan wilayah" value={workbookAudit.regionCount} context="35 kode BPS unik dan terhubung" tone="success" /></div></section>

    <section className="container feature-split"><div className="feature-copy"><span className="eyebrow">EKSPLORASI SPASIAL</span><h2>Pola wilayah dalam satu peta</h2><p>Peta khusus menyediakan pencarian, filter status HET, sorotan wilayah, tooltip yang tidak terpotong, dan panel ringkasan sebelum pengguna membuka halaman detail.</p><Link className="button secondary" to="/eksplorasi/peta">Buka Peta Wilayah<ArrowRight size={18} /></Link></div><div className="mini-data-panel"><Map size={30} /><strong>{status['Di atas HET']} di atas · {status['Sesuai HET']} sesuai · {status['Di bawah HET']} di bawah</strong><p>Status menggunakan harga aktual dan HET yang berlaku pada tanggal observasi.</p></div></section>

    <section className="container home-dual"><article className="feature-card"><span className="eyebrow">PREDIKSI H+1</span><Sparkles size={26} /><h2>{predictionAvailable.length} dari 35 prediksi tersedia</h2><p>Target {workbookAudit.prediction.targetDate ? formatDate(workbookAudit.prediction.targetDate) : 'belum tercatat'}. Sepuluh nilai yang kosong tetap ditampilkan sebagai “Prediksi belum tersedia”.</p>{highestPrediction && <strong>Prediksi tertinggi: {highestPrediction.kind} {highestPrediction.name} · {formatRupiah(highestPrediction.prediction)}/kg</strong>}<Link className="text-link" to="/prediksi">Lihat hasil prediksi<ArrowRight size={17} /></Link></article><article className="feature-card"><span className="eyebrow">EVALUASI MODEL</span><BarChart3 size={26} /><h2>Hasil evaluasi belum tersedia</h2><p>Folder project belum memuat MAE, RMSE, MAPE, fold, skenario, atau konfigurasi model yang dapat diverifikasi. Website tidak menampilkan angka contoh.</p><Link className="text-link" to="/evaluasi-model">Lihat status evaluasi<ArrowRight size={17} /></Link></article></section>

    <section className="container entry-grid" aria-label="Akses fitur utama"><Link to="/eksplorasi/harga-het"><span>01</span><h3>Harga dan HET</h3><p>Grafik selisih, KPI, filter, dan tabel 35 wilayah.</p><ArrowRight /></Link><Link to="/eksplorasi/statistika"><span>02</span><h3>Statistika Data</h3><p>Distribusi, histogram, tren, kelengkapan, dan outlier.</p><ArrowRight /></Link><Link to="/wilayah"><span>03</span><h3>Direktori Wilayah</h3><p>Cari dan buka 35 profil analisis wilayah.</p><ArrowRight /></Link></section>
  </div>
}
