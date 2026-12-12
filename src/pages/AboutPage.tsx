import { ExternalLink, GraduationCap, Library, ShieldAlert } from 'lucide-react'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, regulations } from '../data/dashboardData'
import { formatDate, formatRupiah } from '../utils/format'

const terms = [
  ['Harga aktual', `Harga beras medium yang dicatat untuk ${formatDate(dashboardMeta.actualDate)}.`],
  ['Prediksi H+1', `Estimasi harga satu hari ke depan untuk ${formatDate(dashboardMeta.predictionDate)}.`],
  ['HET', `Harga Eceran Tertinggi ${dashboardMeta.hetZone} sebesar ${formatRupiah(dashboardMeta.het)}/kg.`],
  ['UMK', 'Upah Minimum Kabupaten/Kota, ditampilkan sebagai konteks sosial-ekonomi wilayah.'],
]

export function AboutPage() {
  return (
    <div className="container page-stack about-page">
      <PageIntro eyebrow="Dokumentasi" title="Tentang Dashboard" description="Konteks, batasan, rujukan, dan panduan membaca prototipe penelitian ini." />
      <section className="content-section panel"><span className="section-number">01</span><div><h2>Gambaran Umum</h2><p>Dashboard ini menyajikan prediksi H+1 harga beras medium untuk seluruh 35 kabupaten/kota di Jawa Tengah. Informasi dirancang untuk membantu peneliti dan pemangku kepentingan membaca variasi wilayah secara ringkas.</p></div></section>
      <section className="content-section panel"><span className="section-number">02</span><div><h2>Ruang Lingkup</h2><p>Periode historis dimulai {formatDate(dashboardMeta.historyStartDate)}. Harga aktual bertanggal {formatDate(dashboardMeta.actualDate)} dan prediksi bertanggal {formatDate(dashboardMeta.predictionDate)}. Analisis mencakup harga, HET, status, dan UMK 2021–2026 tanpa menyimpulkan hubungan sebab-akibat.</p></div></section>
      <section className="content-section panel"><span className="section-number">03</span><div><h2>Istilah Penting</h2><dl className="term-grid">{terms.map(([term, definition]) => <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl></div></section>
      <section className="content-section panel"><span className="section-number">04</span><div><h2>Cara Membaca</h2><ol className="reading-list"><li>Gunakan status untuk mengenali posisi prediksi terhadap HET.</li><li>Periksa selisih nominal dan persentase, bukan warna saja.</li><li>Bandingkan maksimal lima wilayah untuk menjaga grafik tetap terbaca.</li><li>Baca UMK sebagai konteks deskriptif, bukan penyebab perubahan harga.</li></ol></div></section>
      <section className="content-section panel"><span className="section-number">05</span><div className="wide"><h2>Rujukan Sumber Data</h2><div className="source-grid"><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer"><Library size={22} /><span><strong>{dashboardMeta.priceSourceName}</strong><small>Sumber harga beras medium</small></span><ExternalLink size={17} /></a><a href={dashboardMeta.umkSourceUrl} target="_blank" rel="noopener noreferrer"><Library size={22} /><span><strong>{dashboardMeta.umkSourceName}</strong><small>Sumber data UMK 2021–2026</small></span><ExternalLink size={17} /></a></div><h3>Regulasi HET</h3><ul className="regulation-list">{regulations.map((item) => <li key={item.nama}><div><strong>{item.nama}</strong><span>{item.status}</span></div><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${item.nama}`}><ExternalLink size={17} /></a></li>)}</ul></div></section>
      <section className="identity-grid"><article className="panel"><GraduationCap size={27} /><span className="eyebrow">Identitas</span><h2>{dashboardMeta.researcher}</h2><p>Peneliti dan pengembang Dashboard Prediksi Harga Beras Medium Jawa Tengah.</p></article><article className="panel disclaimer"><ShieldAlert size={27} /><span className="eyebrow">Batasan / Disclaimer</span><p>{dashboardMeta.disclaimer}</p></article></section>
    </div>
  )
}
