import { ExternalLink, GraduationCap, Library, ShieldAlert, Users } from 'lucide-react'
import { useEffect } from 'react'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, workbookAudit } from '../data/dashboardData'
import { hetPeriods } from '../data/hetPeriods'
import { formatDate, formatNumber, formatRupiah } from '../utils/format'

export function AboutPage() {
  useEffect(() => { document.title = `Tentang | ${dashboardMeta.title}` }, [])
  return <div className="container page-stack about-page">
    <PageIntro eyebrow="Tentang website" title="Tentang Inteligensi Beras Jateng" description="Website demonstrasi yang menyajikan hasil penelitian skripsi tentang prediksi harga beras medium di Jawa Tengah." />
    <section className="about-lead"><div><GraduationCap aria-hidden="true" /><h2>Tujuan</h2><p>Menyajikan hasil prediksi dan evaluasi model dalam bentuk yang mudah dibaca, bersama harga, HET, dan UMK di 35 kabupaten/kota.</p></div><div><Users aria-hidden="true" /><h2>Untuk siapa</h2><p>Terutama Dinas Ketahanan Pangan Provinsi Jawa Tengah sebagai informasi pendukung. Peneliti, mahasiswa, dan masyarakat juga dapat memakainya untuk memahami harga beras di wilayahnya.</p></div></section>
    <section className="scope-band" aria-label="Cakupan data"><strong>{formatNumber(workbookAudit.recordCount)} observasi harga</strong><strong>35 kabupaten/kota</strong><strong>{formatDate(workbookAudit.periodStart)}–{formatDate(workbookAudit.periodEnd)}</strong><strong>UMK {workbookAudit.umk.years[0]}–{workbookAudit.umk.latestYear}</strong></section>
    <section className="panel prose-card"><h2>Sumber data</h2><div className="source-link-grid"><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer"><Library aria-hidden="true" /><span><strong>{dashboardMeta.priceSourceName}</strong><small>Harga beras medium tingkat konsumen, melalui permohonan data</small></span><ExternalLink aria-hidden="true" /></a><a href={dashboardMeta.umkSourceUrl} target="_blank" rel="noopener noreferrer"><Library aria-hidden="true" /><span><strong>{dashboardMeta.umkSourceName}</strong><small>Upah minimum kabupaten/kota, rupiah per bulan</small></span><ExternalLink aria-hidden="true" /></a></div></section>
    <section className="panel prose-card"><h2>Aturan HET yang dipakai</h2><ul className="regulation-list">{hetPeriods.map((item) => <li key={item.start}><div><strong>{item.basis}</strong><span>{formatRupiah(item.value)}/kg, {formatDate(item.start)}–{formatDate(item.end ?? workbookAudit.periodEnd)} dalam data penelitian</span></div><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${item.basis}`}><ExternalLink size={17} aria-hidden="true" /></a></li>)}</ul></section>
    <section className="disclaimer-panel"><ShieldAlert aria-hidden="true" /><div><h2>Yang perlu diperhatikan</h2><ul><li>Prediksi bukan harga resmi dan tidak menggantikan harga aktual.</li><li>Hasil penelitian tidak menjadi dasar tunggal pengambilan kebijakan.</li><li>Data berhenti pada {formatDate(workbookAudit.periodEnd)}. Untuk harga terbaru, periksa sumber resminya.</li><li>Perbandingan harga dengan HET dan UMK bersifat deskriptif, bukan sebab-akibat.</li></ul></div></section>
  </div>
}
