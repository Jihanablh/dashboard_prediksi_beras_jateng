import { ArrowRight, Beaker, CalendarRange, Gauge, Layers3 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { InfoTip } from '../components/InfoTip'
import { PageIntro } from '../components/PageIntro'
import { PaginationControls } from '../components/PaginationControls'
import { dashboardMeta } from '../data/dashboardData'
import { evaluationDataset as evaluation } from '../data/evaluationData'
import type { PageSize } from '../types/dashboard'
import { getPageCount, paginateItems } from '../utils/dashboard'
import { formatAxisRupiah, formatMetric, formatMonth, formatRupiah } from '../utils/format'

const metricHelp = {
  mae: 'Rata-rata nilai absolut selisih prediksi dan aktual. Lebih rendah berarti lebih dekat, dalam Rp/kg.',
  rmse: 'Akar rata-rata kuadrat error. Kesalahan besar mendapat bobot lebih tinggi, dalam Rp/kg.',
  mape: 'Rata-rata kesalahan absolut relatif terhadap nilai aktual, dalam persen.',
}

export function EvaluationPage() {
  const [size, setSize] = useState<PageSize>('10')
  const [page, setPage] = useState(1)
  const ranked = useMemo(() => [...evaluation.regions].sort((a, b) => a.mae - b.mae), [])
  const regionalRows = useMemo(() => evaluation.regions.map((region, index) => ({ ...region, no: index + 1, rank: ranked.findIndex((item) => item.code === region.code) + 1 })), [ranked])
  const safePage = Math.min(page, getPageCount(regionalRows.length, size))
  const visible = paginateItems(regionalRows, size, safePage)
  const rankingChart = ranked.slice(0, 10)
  const statusLabel = evaluation.isTemporary ? 'sementara' : 'tervalidasi'
  const dataLabel = evaluation.isTemporary ? 'fixture sementara' : 'dataset evaluasi tervalidasi'

  useEffect(() => { document.title = `Evaluasi Model | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack evaluation-page">
    <PageIntro eyebrow="KINERJA MODEL" title="Evaluasi Model LightGBM" description="Struktur lengkap untuk membaca performa model tanpa mencampurnya dengan hasil prediksi operasional."><span className="period-chip">Evaluasi {statusLabel} · {evaluation.period.folds} fold waktu</span></PageIntro>
    <section className="temporary-banner" role="note"><Beaker size={24} /><div><strong>{evaluation.label}</strong><p>{evaluation.evaluationStatus}</p></div></section>
    <section className="evaluation-summary-grid">
      <article className="model-summary panel"><span className="eyebrow">RINGKASAN MODEL</span><div className="model-title"><Layers3 /><div><h2>{evaluation.model.name}</h2><p>{evaluation.model.task}</p></div></div><dl><div><dt>Status data evaluasi</dt><dd>{evaluation.evaluationStatus}</dd></div><div><dt>Periode observasi</dt><dd>{evaluation.period.observations}</dd></div><div><dt>Periode evaluasi</dt><dd>{evaluation.period.evaluation}</dd></div><div><dt>Validasi</dt><dd>{evaluation.period.folds} fold expanding-window</dd></div></dl></article>
      <div className="evaluation-kpis">
        <article><span>MAE <InfoTip text={metricHelp.mae} label="Penjelasan MAE" /></span><strong>{formatMetric(evaluation.aggregate.mae, 'rupiah')}<small>/kg</small></strong><p>Besaran error absolut rata-rata.</p></article>
        <article><span>RMSE <InfoTip text={metricHelp.rmse} label="Penjelasan RMSE" /></span><strong>{formatMetric(evaluation.aggregate.rmse, 'rupiah')}<small>/kg</small></strong><p>Lebih peka terhadap error besar.</p></article>
        <article><span>MAPE <InfoTip text={metricHelp.mape} label="Penjelasan MAPE" /></span><strong>{formatMetric(evaluation.aggregate.mape, 'persen')}</strong><p>Error relatif rata-rata.</p></article>
      </div>
    </section>
    <section className="chart-grid two">
      <article className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">PEMBANDING SEDERHANA</span><h2>Perbandingan Model</h2><p>MAE dari {dataLabel}; lebih rendah lebih baik. Pembanding tidak menyatakan uji signifikansi.</p></div></header><div className="evaluation-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={evaluation.comparison} margin={{ top: 16, right: 18, bottom: 26, left: 22 }}><CartesianGrid strokeDasharray="3 4" vertical={false} /><XAxis dataKey="model" interval={0} /><YAxis domain={[0, 'dataMax + 60']} tickFormatter={formatAxisRupiah} width={86} /><Tooltip formatter={(value, name) => [name === 'mape' ? `${Number(value).toFixed(2)}%` : `${formatRupiah(Number(value))}/kg`, String(name).toUpperCase()]} /><Bar dataKey="mae" radius={[5, 5, 0, 0]}>{evaluation.comparison.map((item) => <Cell key={item.model} fill={item.model === 'LightGBM' ? 'var(--actual)' : 'var(--unavailable)'} />)}</Bar></BarChart></ResponsiveContainer></div></article>
      <article className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">STABILITAS WAKTU</span><h2>Error per Fold</h2><p>Urutan fold mengikuti waktu; tidak ada pengacakan observasi masa depan ke masa lalu.</p></div></header><div className="evaluation-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={evaluation.folds} margin={{ top: 16, right: 22, bottom: 22, left: 22 }}><CartesianGrid strokeDasharray="3 4" /><XAxis dataKey="fold" /><YAxis domain={['dataMin - 30', 'dataMax + 30']} tickFormatter={formatAxisRupiah} width={86} /><Tooltip formatter={(value, name) => [`${formatRupiah(Number(value))}/kg`, String(name).toUpperCase()]} /><Line type="monotone" dataKey="mae" stroke="var(--actual)" strokeWidth={3} activeDot={{ r: 5 }} isAnimationActive={false} /><Line type="monotone" dataKey="rmse" stroke="var(--gold-text)" strokeWidth={2} strokeDasharray="6 4" isAnimationActive={false} /></LineChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="actual" />MAE</span><span><i className="median" />RMSE</span></div></article>
    </section>
    <section className="panel expanding-panel"><header className="panel-header"><div><span className="eyebrow">VALIDASI EXPANDING-WINDOW</span><h2>Training Bertambah, Validasi Tetap Berada di Depan</h2><p>{evaluation.period.method}</p></div></header><div className="fold-timeline">{evaluation.folds.map((fold) => <article key={fold.fold}><strong>{fold.fold}</strong><div><span>Training</span><b>{fold.train}</b></div><ArrowRight /><div className="validation-window"><span>Validation</span><b>{fold.validation}</b></div></article>)}</div></section>
    <section className="chart-grid two">
      <article className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">PEMANTAUAN BULANAN</span><h2>MAE dan RMSE per Bulan</h2><p>Fluktuasi {dataLabel} saja tidak cukup untuk menyimpulkan concept drift.</p></div></header><div className="evaluation-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={evaluation.monthly} margin={{ top: 16, right: 22, bottom: 30, left: 22 }}><CartesianGrid strokeDasharray="3 4" /><XAxis dataKey="month" minTickGap={24} tickFormatter={formatMonth} /><YAxis domain={['dataMin - 35', 'dataMax + 35']} tickFormatter={formatAxisRupiah} width={86} /><Tooltip labelFormatter={(value) => formatMonth(String(value))} formatter={(value, name) => [`${formatRupiah(Number(value))}/kg`, String(name).toUpperCase()]} /><Line type="monotone" dataKey="mae" stroke="var(--actual)" strokeWidth={2.5} dot={false} isAnimationActive={false} /><Line type="monotone" dataKey="rmse" stroke="var(--gold-text)" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div></article>
      <article className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">RANKING REGIONAL</span><h2>10 MAE Terendah</h2><p>Peringkat menggambarkan {dataLabel} dan tidak menilai kualitas data wilayah.</p></div></header><div className="evaluation-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={rankingChart} layout="vertical" margin={{ top: 10, right: 28, bottom: 18, left: 96 }}><CartesianGrid strokeDasharray="3 4" horizontal={false} /><XAxis type="number" tickFormatter={formatAxisRupiah} /><YAxis type="category" dataKey="label" width={90} tickFormatter={(value: string) => value.replace('Kabupaten ', 'Kab. ')} /><Tooltip formatter={(value) => [`${formatRupiah(Number(value))}/kg`, 'MAE']} /><Bar dataKey="mae" fill="var(--actual)" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer></div></article>
    </section>
    <section className="chart-grid two">
      <article className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">DISTRIBUSI ERROR</span><h2>Residual Prediksi</h2><p>Residual negatif berarti prediksi di atas aktual; residual positif berarti prediksi di bawah aktual.</p></div></header><div className="evaluation-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={evaluation.residuals} margin={{ top: 16, right: 18, bottom: 22, left: 10 }}><CartesianGrid strokeDasharray="3 4" vertical={false} /><XAxis dataKey="range" /><YAxis /><Tooltip formatter={(value) => [Number(value).toLocaleString('id-ID'), 'Observasi']} /><Bar dataKey="count" fill="var(--teal)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></article>
      <article className="panel chart-panel"><header className="panel-header"><div><span className="eyebrow">SKENARIO A–D</span><h2>Kontribusi Kelompok Fitur</h2><p>Perbandingan demonstratif, bukan bukti kausal atas setiap fitur.</p></div></header><div className="scenario-grid">{evaluation.scenarios.map((scenario) => <article key={scenario.id}><span>{scenario.id}</span><div><strong>{scenario.label}</strong><small>{scenario.description}</small></div><b>{formatRupiah(scenario.mae)}/kg</b><i style={{ width: `${(scenario.mae / 270) * 100}%` }} /></article>)}</div></article>
    </section>
    <section className="panel data-section"><header className="panel-header"><div><span className="eyebrow">35 KABUPATEN/KOTA</span><h2>Evaluasi Regional {evaluation.isTemporary ? 'Sementara' : 'Tervalidasi'}</h2><p>Satu-satunya aksi membuka tab Evaluasi wilayah terkait.</p></div></header><div className={`table-wrap ${size === 'all' ? 'all-rows' : ''}`}><table><thead><tr><th>No</th><th>Kabupaten/kota</th><th>Kode BPS</th><th className="numeric">MAE (Rp/kg)</th><th className="numeric">RMSE (Rp/kg)</th><th className="numeric">MAPE (%)</th><th className="numeric">Peringkat</th><th>Aksi</th></tr></thead><tbody>{visible.map((region) => <tr key={region.code}><td>{region.no}</td><th scope="row">{region.label}</th><td>{region.code}</td><td className="numeric">{formatRupiah(region.mae)}</td><td className="numeric">{formatRupiah(region.rmse)}</td><td className="numeric">{region.mape.toFixed(2)}%</td><td className="numeric">{region.rank}</td><td><Link className="table-action" to={`/wilayah/${region.code}?tab=evaluasi`}>Lihat evaluasi<ArrowRight size={15} /></Link></td></tr>)}</tbody></table></div><PaginationControls count={regionalRows.length} page={safePage} size={size} onPage={setPage} onSize={(next) => { setSize(next); setPage(1) }} /></section>
    <section className="evaluation-caveat"><Gauge /><div><strong>Cara membaca hasil {statusLabel}</strong><p>{evaluation.isTemporary ? 'Bandingkan metrik dalam unit yang benar, periksa variasi fold dan wilayah, lalu ganti fixture dengan artefak tervalidasi sebelum angka dipakai dalam laporan. Angka ini tidak boleh dikutip sebagai akurasi final.' : 'Bandingkan metrik dalam unit yang benar, periksa variasi fold dan wilayah, serta baca provenance dan batasan artefak sebelum memakai hasil dalam laporan.'}</p></div><CalendarRange /></section>
  </div>
}
