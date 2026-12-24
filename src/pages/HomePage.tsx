import { ArrowRight, BarChart3, CalendarRange, Database, MapPin, TrendingDown, TrendingUp } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CountUp } from '../components/CountUp'
import { MetricCard } from '../components/MetricCard'
import { ModelBars } from '../components/ModelBars'
import { PredictionNote } from '../components/PredictionNote'
import { Reveal } from '../components/Reveal'
import { RicePlant } from '../components/RicePlant'
import { terms } from '../data/terms'
import { TrendChart } from '../components/TrendChart'
import type { MapRegion } from '../components/RegionMap'
import { dashboardMeta, datasetStatistics, periods, regions, workbookAudit } from '../data/dashboardData'
import { finalTest, modelInfo } from '../data/researchResults'
import type { PriceStatus } from '../types/dashboard'
import { average, getHetForDate, getLeaders, getStatusCounts, joinNames, median, regionLabel, toPredictionView, toRegionView } from '../utils/dashboard'
import { formatDate, formatDateRange, formatDecimal, formatNumber, formatRupiah, formatSignedRupiah } from '../utils/format'

const RegionMap = lazy(() => import('../components/RegionMap').then((module) => ({ default: module.RegionMap })))

const statusTones = [['Di atas HET', 'above'], ['Sesuai HET', 'equal'], ['Di bawah HET', 'below']] as const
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
  const biggestChanges = [...predictions].sort((a, b) => Math.abs(b.nominalChange ?? 0) - Math.abs(a.nominalChange ?? 0)).slice(0, 3)
  const [focus, setFocus] = useState<PriceStatus | null>(null)
  const mapRegions: MapRegion[] = views.map((region) => ({ code: region.code, kind: region.kind, name: region.name, status: region.status, dimmed: focus !== null && region.status !== focus, price: region.selectedActual, het: region.selectedHet, difference: region.difference, differencePercent: region.differencePercent, umk: region.selectedUmk }))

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
      <header className="section-heading"><div><h2 id="map-title">Status harga di peta</h2><p>Posisi harga terakhir tiap wilayah terhadap HET. Pilih satu status untuk menyorot wilayahnya.</p></div><Link className="text-link" to="/eksplorasi/peta">Jelajahi peta lengkap<ArrowRight size={17} aria-hidden="true" /></Link></header>
      <Reveal className="home-map">
        <div className="panel home-map-view"><Suspense fallback={<div className="map-skeleton" role="status">Memuat peta…</div>}><RegionMap regions={mapRegions} legend={false} interactive={false} title="Ringkasan status harga Jawa Tengah" /></Suspense></div>
        <div className="status-cards" role="group" aria-label="Sorot status di peta">{statusTones.map(([name, tone]) => {
          const names = views.filter((region) => region.status === name).map((region) => regionLabel(region))
          return <button type="button" key={name} className={`status-card is-${tone}`} aria-pressed={focus === name} onClick={() => setFocus(focus === name ? null : name)}>
            <span><i className={tone} aria-hidden="true" />{name}</span>
            <strong>{names.length}<small> dari {views.length} wilayah</small></strong>
            <b aria-hidden="true"><i className={tone} style={{ width: `${names.length / views.length * 100}%` }} /></b>
            <em>{names.length > 6 ? `${names.slice(0, 5).join(', ')}, dan ${names.length - 5} lainnya` : joinNames(names)}</em>
          </button>
        })}</div>
      </Reveal>
    </section>

    <section className="container home-section" aria-labelledby="result-title">
      <header className="section-heading"><div><h2 id="result-title">Hasil prediksi dan ketepatannya</h2><p>{modelInfo.name} memprediksi harga {formatDate(modelInfo.targetDate)}, lalu dibandingkan dengan cara sederhana yang menganggap harga besok sama dengan hari ini.</p></div></header>
      <Reveal className="home-dual">
        <article className="feature-card is-leaf">
          <h3>Prediksi tersedia untuk {predictions.length} dari 35 wilayah</h3>
          <p>Tiga perubahan terbesar dari harga terakhir:</p>
          <ul className="change-list">{biggestChanges.map((region) => { const rise = region.nominalChange! > 0; return <li key={region.code}>{rise ? <TrendingUp className="is-up" size={18} aria-hidden="true" /> : <TrendingDown className="is-down" size={18} aria-hidden="true" />}<span>{regionLabel(region)}</span><strong>{formatSignedRupiah(region.nominalChange)}<small>/kg</small></strong></li> })}</ul>
          <p className="feature-note">Sepuluh wilayah lain tidak diprediksi karena catatan harga tujuh hari terakhirnya tidak lengkap.</p>
          <Link className="text-link" to="/prediksi">Lihat semua prediksi<ArrowRight size={17} aria-hidden="true" /></Link>
        </article>
        <article className="feature-card is-grain">
          <h3>Rata-rata meleset Rp{formatDecimal(finalTest.lightgbm.mae)}/kg</h3>
          <p>Diuji pada {formatNumber(finalTest.observations)} observasi. LightGBM lebih baik pada RMSE, pembanding sederhana lebih baik pada MAE.</p>
          <div className="metric-pairs">{([['rmse', 'RMSE', 'Rp/kg'], ['mae', 'MAE', 'Rp/kg']] as const).map(([id, name, unit]) => <div key={id}><h4>{name}</h4><ModelBars metric={id} unit={unit} lightgbm={finalTest.lightgbm} naive={finalTest.naive} /></div>)}</div>
          <Link className="text-link" to="/evaluasi-model">Lihat evaluasi model<ArrowRight size={17} aria-hidden="true" /></Link>
        </article>
      </Reveal>
      <PredictionNote />
    </section>

    <section className="container home-section" aria-labelledby="terms-title">
      <header className="section-heading"><div><h2 id="terms-title">Arti istilah</h2><p>Empat istilah yang paling sering muncul di website ini.</p></div><Link className="text-link" to="/tentang#istilah">Lihat semua istilah<ArrowRight size={17} aria-hidden="true" /></Link></header>
      <Reveal className="term-cards">{([
        ['HET', `Sekarang ${formatRupiah(views[0]!.selectedHet)}/kg`],
        ['UMK', `Data ${workbookAudit.umk.years[0]}–${workbookAudit.umk.latestYear}`],
        ['H+1', `Target ${formatDate(modelInfo.targetDate)}`],
        ['RMSE', `${modelInfo.name}: ${formatDecimal(finalTest.lightgbm.rmse)} Rp/kg`],
      ] as const).map(([term, example]) => <article key={term}><h3>{term}</h3><p>{terms[term]}</p><span>{example}</span></article>)}</Reveal>
    </section>
  </div>
}
