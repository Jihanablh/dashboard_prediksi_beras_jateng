import { BarChart3, Check, ChevronRight, GitCompareArrows, RotateCcw, Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageIntro } from '../components/PageIntro'
import { StatusBadge } from '../components/StatusBadge'
import { dashboardMeta, regions } from '../data/dashboardData'
import type { FilterState, PriceStatus, RegionData, RegionKind, SortOption } from '../types/dashboard'
import { canAddComparison, filterRegions, getChange, getHetDifference, getStatus, predictionRanks, umkRanks } from '../utils/dashboard'
import { formatDate, formatPercent, formatRupiah, formatSignedRupiah } from '../utils/format'

const initialFilters: FilterState = { search: '', status: 'Semua', jenis: 'Semua', sort: 'prediksi-tertinggi' }
const predRanks = predictionRanks(regions)
const wageRanks = umkRanks(regions)

const SelectField = <T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: readonly { value: T; label: string }[] }) => (
  <label className="filter-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value as T)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
)

function RegionDetail({ region, onClose }: { region: RegionData; onClose: () => void }) {
  const change = getChange(region.hargaAktual, region.prediksiH1)
  const diff = getHetDifference(region.prediksiH1, region.het)
  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <header><div><span className="eyebrow">Rincian wilayah</span><h2 id="detail-title">{region.jenis} {region.nama}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Tutup rincian"><X size={20} /></button></header>
        <div className="detail-body">
          <StatusBadge status={getStatus(region.prediksiH1, region.het)} />
          <dl className="detail-list">
            <div><dt>Harga aktual · {formatDate(dashboardMeta.actualDate)}</dt><dd>{formatRupiah(region.hargaAktual)}/kg</dd></div>
            <div><dt>Prediksi H+1 · {formatDate(dashboardMeta.predictionDate)}</dt><dd>{formatRupiah(region.prediksiH1)}/kg</dd></div>
            <div><dt>Perubahan</dt><dd>{formatSignedRupiah(change.nominal)} · {formatPercent(change.percent)}</dd></div>
            <div><dt>HET {dashboardMeta.hetZone}</dt><dd>{formatRupiah(region.het)}/kg</dd></div>
            <div><dt>Selisih terhadap HET</dt><dd>{formatSignedRupiah(diff.nominal)} · {formatPercent(diff.percent)}</dd></div>
            <div><dt>Peringkat prediksi</dt><dd>#{predRanks.get(region.id)} dari {regions.length}</dd></div>
            <div><dt>UMK 2026</dt><dd>{formatRupiah(region.umk[2026])}/bulan</dd></div>
            <div><dt>Peringkat UMK</dt><dd>#{wageRanks.get(region.id)} dari {regions.length}</dd></div>
          </dl>
          <section><h3>UMK 2021–2026</h3><div className="year-grid">{Object.entries(region.umk).map(([year, value]) => <div key={year}><span>{year}</span><strong>{formatRupiah(value)}</strong></div>)}</div></section>
          <section className="drawer-sources"><h3>Sumber data</h3><a href={region.sumberHarga} target="_blank" rel="noopener noreferrer">Panel Harga Pangan Badan Pangan Nasional</a><a href={region.sumberUmk} target="_blank" rel="noopener noreferrer">BPS Provinsi Jawa Tengah</a></section>
        </div>
      </aside>
    </div>
  )
}

export function PredictionPage() {
  const [filters, setFilters] = useState<FilterState>(initialFilters)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [detail, setDetail] = useState<RegionData | null>(null)
  const [toast, setToast] = useState('')
  const visibleRegions = useMemo(() => filterRegions(regions, filters), [filters])
  const selectedRegions = useMemo(() => selectedIds.map((id) => regions.find((region) => region.id === id)).filter((region): region is RegionData => Boolean(region)), [selectedIds])
  const comparisonData = selectedRegions.map((region) => ({ name: `${region.nama}${region.jenis === 'Kota' ? ' (K)' : ''}`, aktual: region.hargaAktual, prediksi: region.prediksiH1, HET: region.het, UMK: region.umk[2026] }))
  const filterCount = Number(filters.search !== '') + Number(filters.status !== 'Semua') + Number(filters.jenis !== 'Semua') + Number(filters.sort !== initialFilters.sort)

  const toggleComparison = (id: string) => {
    if (selectedIds.includes(id)) { setSelectedIds((current) => current.filter((item) => item !== id)); return }
    if (!canAddComparison(selectedIds, id)) { setToast('Maksimal lima wilayah dapat dibandingkan sekaligus.'); window.setTimeout(() => setToast(''), 3200); return }
    setSelectedIds((current) => [...current, id])
  }

  return (
    <div className="container page-stack prediction-page">
      <PageIntro eyebrow="Prediksi H+1" title="Prediksi Harga" description={`Telusuri harga aktual ${formatDate(dashboardMeta.actualDate)} dan prediksi ${formatDate(dashboardMeta.predictionDate)} untuk 35 wilayah.`}>
        <span className="counter-pill"><GitCompareArrows size={17} /> {selectedIds.length}/5 dibandingkan</span>
      </PageIntro>

      <section className="filter-panel panel" aria-label="Filter data wilayah">
        <div className="filter-heading"><SlidersHorizontal size={19} /><strong>Filter data</strong>{filterCount > 0 && <span>{filterCount} aktif</span>}</div>
        <div className="filter-grid">
          <label className="filter-field search-field"><span>Cari wilayah</span><div><Search size={18} /><input type="search" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Contoh: Semarang" /></div></label>
          <SelectField<PriceStatus | 'Semua'> label="Status" value={filters.status} onChange={(status) => setFilters((current) => ({ ...current, status }))} options={['Semua', 'Aman', 'Waspada', 'Perlu Intervensi'].map((value) => ({ value: value as PriceStatus | 'Semua', label: value }))} />
          <SelectField<RegionKind | 'Semua'> label="Jenis wilayah" value={filters.jenis} onChange={(jenis) => setFilters((current) => ({ ...current, jenis }))} options={[{ value: 'Semua', label: 'Semua' }, { value: 'Kabupaten', label: 'Kabupaten' }, { value: 'Kota', label: 'Kota' }]} />
          <SelectField<SortOption> label="Urutkan" value={filters.sort} onChange={(sort) => setFilters((current) => ({ ...current, sort }))} options={[{ value: 'prediksi-tertinggi', label: 'Prediksi tertinggi' }, { value: 'prediksi-terendah', label: 'Prediksi terendah' }, { value: 'nama-az', label: 'Nama A–Z' }, { value: 'umk-tertinggi', label: 'UMK tertinggi' }]} />
          <button type="button" className="button secondary reset-button" onClick={() => setFilters(initialFilters)}><RotateCcw size={17} /> Reset</button>
        </div>
      </section>

      <section className="results-section" aria-labelledby="hasil-title">
        <header className="results-heading"><div><h2 id="hasil-title">Daftar wilayah</h2><p>Menampilkan {visibleRegions.length} dari {regions.length} wilayah</p></div></header>
        {visibleRegions.length === 0 ? <div className="empty-state panel"><Search size={32} /><h3>Tidak ada wilayah yang sesuai</h3><p>Ubah kata kunci atau filter untuk menampilkan hasil lain.</p><button className="button secondary" type="button" onClick={() => setFilters(initialFilters)}>Reset semua filter</button></div> : <>
          <div className="table-wrap panel"><table><thead><tr><th scope="col">Peringkat</th><th scope="col">Wilayah</th><th scope="col">Aktual</th><th scope="col">Prediksi H+1</th><th scope="col">Perubahan</th><th scope="col">HET</th><th scope="col">Selisih HET</th><th scope="col">Status</th><th scope="col">UMK 2026</th><th scope="col">Aksi</th></tr></thead><tbody>{visibleRegions.map((region) => {
            const change = getChange(region.hargaAktual, region.prediksiH1); const diff = getHetDifference(region.prediksiH1, region.het); const selected = selectedIds.includes(region.id)
            return <tr key={region.id}><td><span className="rank">#{predRanks.get(region.id)}</span></td><th scope="row"><strong>{region.nama}</strong><small>{region.jenis}</small></th><td className="numeric">{formatRupiah(region.hargaAktual)}</td><td className="numeric emphasis">{formatRupiah(region.prediksiH1)}</td><td className="numeric"><span className={change.nominal !== null && change.nominal > 0 ? 'up' : 'down'}>{formatSignedRupiah(change.nominal)}<small>{formatPercent(change.percent)}</small></span></td><td className="numeric">{formatRupiah(region.het)}</td><td className="numeric">{formatSignedRupiah(diff.nominal)}<small>{formatPercent(diff.percent)}</small></td><td><StatusBadge status={getStatus(region.prediksiH1, region.het)} /></td><td className="numeric">{formatRupiah(region.umk[2026])}</td><td><div className="table-actions"><button type="button" className="icon-button" onClick={() => setDetail(region)} aria-label={`Lihat detail ${region.jenis} ${region.nama}`}><ChevronRight size={19} /></button><button type="button" className={`compare-check ${selected ? 'selected' : ''}`} onClick={() => toggleComparison(region.id)} aria-pressed={selected} aria-label={`${selected ? 'Hapus' : 'Tambahkan'} ${region.jenis} ${region.nama} ${selected ? 'dari' : 'ke'} perbandingan`}>{selected ? <Check size={17} /> : <GitCompareArrows size={17} />}</button></div></td></tr>
          })}</tbody></table></div>
          <div className="mobile-card-list">{visibleRegions.map((region) => { const change = getChange(region.hargaAktual, region.prediksiH1); const diff = getHetDifference(region.prediksiH1, region.het); const selected = selectedIds.includes(region.id); return <article className="region-card panel" key={region.id}><header><div><span className="rank">#{predRanks.get(region.id)}</span><h3>{region.jenis} {region.nama}</h3></div><StatusBadge status={getStatus(region.prediksiH1, region.het)} /></header><dl><div><dt>Aktual</dt><dd>{formatRupiah(region.hargaAktual)}</dd></div><div><dt>Prediksi H+1</dt><dd className="emphasis">{formatRupiah(region.prediksiH1)}</dd></div><div><dt>Perubahan</dt><dd>{formatSignedRupiah(change.nominal)} · {formatPercent(change.percent)}</dd></div><div><dt>Selisih HET</dt><dd>{formatSignedRupiah(diff.nominal)} · {formatPercent(diff.percent)}</dd></div><div><dt>UMK 2026</dt><dd>{formatRupiah(region.umk[2026])}</dd></div></dl><footer><button type="button" className="button secondary" onClick={() => setDetail(region)}>Lihat detail</button><button type="button" className={`button ${selected ? 'selected-button' : 'secondary'}`} onClick={() => toggleComparison(region.id)} aria-pressed={selected}>{selected ? <><Check size={17} /> Dipilih</> : <><GitCompareArrows size={17} /> Bandingkan</>}</button></footer></article>})}</div>
        </>}
      </section>

      {selectedRegions.length > 0 && <section className="comparison-section panel" aria-labelledby="comparison-title">
        <header className="panel-header"><div><span className="eyebrow">Perbandingan wilayah</span><h2 id="comparison-title">{selectedRegions.length} dari 5 wilayah dipilih</h2><p>Dua skala dipisahkan agar harga dan UMK mudah dibaca.</p></div><button type="button" className="button secondary" onClick={() => setSelectedIds([])}><Trash2 size={17} /> Hapus semua</button></header>
        <div className="comparison-chips">{selectedRegions.map((region) => <button type="button" key={region.id} onClick={() => toggleComparison(region.id)}>{region.nama} <X size={15} /><span className="sr-only">Hapus dari perbandingan</span></button>)}</div>
        <div className="comparison-grid">
          <div><h3>Harga aktual, prediksi, dan HET</h3><div className="compare-chart" aria-hidden="true"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 300 }}><BarChart data={comparisonData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis domain={[12000, 15000]} tickFormatter={(value: number) => `${value / 1000}rb`} fontSize={11} /><Tooltip formatter={(value) => formatRupiah(typeof value === 'number' ? value : null)} /><Legend /><Bar dataKey="aktual" fill="var(--blue)" name="Aktual" isAnimationActive={false} /><Bar dataKey="prediksi" fill="var(--primary)" name="Prediksi" isAnimationActive={false} /><Bar dataKey="HET" fill="var(--gold)" isAnimationActive={false} /></BarChart></ResponsiveContainer></div><p className="sr-only">Grafik membandingkan harga aktual, prediksi H+1, dan HET wilayah terpilih.</p></div>
          <div><h3>UMK 2026</h3><div className="compare-chart" aria-hidden="true"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 300 }}><BarChart data={comparisonData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}jt`} fontSize={11} /><Tooltip formatter={(value) => formatRupiah(typeof value === 'number' ? value : null)} /><Bar dataKey="UMK" fill="var(--blue)" radius={[4, 4, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div><p className="sr-only">Grafik membandingkan UMK 2026 wilayah terpilih.</p></div>
        </div>
      </section>}
      {selectedRegions.length === 0 && <aside className="compare-hint"><BarChart3 size={19} /><span>Pilih hingga lima wilayah untuk menampilkan grafik perbandingan.</span></aside>}
      {detail && <RegionDetail region={detail} onClose={() => setDetail(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
