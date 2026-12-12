import { ExternalLink, GraduationCap, Library, ShieldAlert } from 'lucide-react'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, regulations, workbookAudit } from '../data/dashboardData'
import { formatDate, formatNumber, formatRupiah } from '../utils/format'

const terms = [
  ['Harga aktual', 'Harga rata-rata beras medium tingkat konsumen pada tanggal observasi untuk suatu kabupaten/kota.'],
  ['Prediksi H+1', 'Estimasi satu hari ke depan. Field ini tidak tersedia dalam workbook dan ditampilkan sebagai tidak tersedia.'],
  ['HET', `Harga Eceran Tertinggi ${dashboardMeta.hetZone} sebesar ${formatRupiah(dashboardMeta.het)}/kg dari konfigurasi kebijakan.`],
  ['Tanggal terbaru', 'Tanggal observasi terakhir per wilayah; tidak selalu sama antardaerah.'],
]

export function AboutPage() {
  return <div className="container page-stack about-page">
    <PageIntro eyebrow="Dokumentasi dan provenance" title="Tentang Dashboard" description="Konteks, sumber, transformasi, batasan, dan panduan membaca data harga aktual." />
    <section className="content-section panel"><span className="section-number">01</span><div><h2>Gambaran umum</h2><p>Dashboard menyajikan {formatNumber(workbookAudit.recordCount)} observasi harga beras medium untuk {workbookAudit.regionCount} kabupaten/kota Jawa Tengah. Data berasal dari workbook Panel Harga Pangan dan ditransformasi secara deterministik menjadi data statis aplikasi.</p></div></section>
    <section className="content-section panel"><span className="section-number">02</span><div><h2>Ruang lingkup</h2><p>Periode sumber berlangsung dari {formatDate(workbookAudit.periodStart)} sampai {formatDate(workbookAudit.periodEnd)} dengan {formatNumber(workbookAudit.dateCount)} tanggal unik. Sheet “Rekap Harga” menyediakan harga aktual; “Metadata” menjelaskan variabel; dan “Daftar Pasar Pantauan” menyediakan nama pasar.</p></div></section>
    <section className="content-section panel"><span className="section-number">03</span><div><h2>Istilah penting</h2><dl className="term-grid">{terms.map(([term, definition]) => <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl></div></section>
    <section className="content-section panel"><span className="section-number">04</span><div><h2>Cara membaca</h2><ol className="reading-list"><li>Periksa tanggal aktual tiap wilayah sebelum membandingkan.</li><li>Baca status bersama teks dan ikon; warna bukan satu-satunya pembeda.</li><li>Gunakan selisih HET dalam satuan Rp/kg dan persentase sebagai konteks.</li><li>Anggap prediksi, UMK, dan metrik model sebagai belum tersedia, bukan nol.</li></ol></div></section>
    <section className="content-section panel"><span className="section-number">05</span><div className="wide"><h2>Sumber dan regulasi</h2><div className="source-grid"><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer"><Library size={23} /><span><strong>{dashboardMeta.priceSourceName}</strong><small>{workbookAudit.sourceNote}</small></span><ExternalLink size={18} /></a></div><h3>Regulasi HET</h3><ul className="regulation-list">{regulations.map((item) => <li key={item.nama}><div><strong>{item.nama}</strong><span>{item.status}</span></div><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${item.nama}`}><ExternalLink size={18} /></a></li>)}</ul></div></section>
    <section className="content-section panel"><span className="section-number">06</span><div><h2>Ketersediaan field</h2><dl className="availability-list"><div><dt>Tersedia</dt><dd>kode wilayah, nama wilayah, tanggal, harga aktual Rp/kg, riwayat, metadata, dan pasar pantauan.</dd></div><div><dt>Tidak tersedia</dt><dd>prediksi H+1, UMK, MAE, RMSE, MAPE, konfigurasi model, dan hasil evaluasi.</dd></div><div><dt>Konfigurasi terpisah</dt><dd>HET Zona I dan regulasinya dipertahankan sebagai konteks kebijakan yang terdokumentasi.</dd></div></dl></div></section>
    <section className="identity-grid"><article className="panel"><GraduationCap size={28} /><span className="eyebrow">Identitas</span><h2>{dashboardMeta.researcher}</h2><p>Peneliti dan pengembang dashboard harga beras medium Jawa Tengah.</p></article><article className="panel disclaimer"><ShieldAlert size={28} /><span className="eyebrow">Batasan</span><p>{dashboardMeta.disclaimer}</p></article></section>
  </div>
}
