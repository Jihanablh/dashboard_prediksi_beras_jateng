import { ExternalLink, GraduationCap, Library, ShieldAlert, Users } from 'lucide-react'
import { useEffect } from 'react'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, regulations, workbookAudit } from '../data/dashboardData'
import { formatDate, formatNumber } from '../utils/format'

export function AboutPage() {
  useEffect(() => { document.title = `Tentang | ${dashboardMeta.title}` }, [])
  return <div className="container page-stack about-page">
    <PageIntro eyebrow="TENTANG PLATFORM" title="Penelitian harga beras yang dapat ditelusuri" description="Inteligensi Beras Jateng membantu publik, peneliti, dan pembuat kebijakan membaca harga aktual, HET, UMK, dan prediksi penelitian tanpa klaim real-time." />
    <section className="about-lead"><div><GraduationCap /><h2>Latar belakang dan tujuan</h2><p>Platform ini menyajikan data beras medium pada 35 kabupaten/kota Jawa Tengah dalam bentuk yang lebih mudah dipahami dan ditelusuri. Fokusnya adalah eksplorasi penelitian, bukan penetapan harga resmi.</p></div><div><Users /><h2>Pengguna yang dituju</h2><p>Pemerintah, pembuat kebijakan, peneliti, mahasiswa, dan masyarakat yang membutuhkan konteks data wilayah secara deskriptif.</p></div></section>
    <section className="scope-band"><span>Ruang lingkup</span><strong>{formatNumber(workbookAudit.recordCount)} observasi</strong><strong>35 kabupaten/kota</strong><strong>{formatDate(workbookAudit.periodStart)}–{formatDate(workbookAudit.periodEnd)}</strong><strong>UMK {workbookAudit.umk.years.join('–')}</strong></section>
    <section className="panel prose-card"><span className="eyebrow">SUMBER DATA UTAMA</span><h2>Rujukan yang digunakan</h2><div className="source-link-grid"><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer"><Library /><span><strong>{dashboardMeta.priceSourceName}</strong><small>Harga beras medium tingkat konsumen</small></span><ExternalLink /></a><a href={dashboardMeta.umkSourceUrl} target="_blank" rel="noopener noreferrer"><Library /><span><strong>{dashboardMeta.umkSourceName}</strong><small>UMK 2021–2026 · rupiah per bulan</small></span><ExternalLink /></a></div></section>
    <section className="panel prose-card"><span className="eyebrow">REGULASI HET</span><h2>Rujukan kebijakan</h2><ul className="regulation-list">{regulations.map((item) => <li key={item.nama}><div><strong>{item.nama}</strong><span>{item.status}</span></div><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${item.nama}`}><ExternalLink size={17} /></a></li>)}</ul></section>
    <section className="disclaimer-panel"><ShieldAlert /><div><h2>Batasan dan disclaimer</h2><p>Dashboard ini merupakan prototipe akademik untuk keperluan penelitian dan dukungan analisis. Hasil prediksi bukan penetapan harga resmi dan tidak digunakan sebagai satu-satunya dasar pengambilan kebijakan.</p><ul><li>Prediksi memiliki ketidakpastian dan bukan kepastian harga.</li><li>Data perlu diperbarui sebelum penggunaan aktual.</li><li>Hubungan UMK dan harga tidak menunjukkan sebab-akibat.</li><li>Pengguna harus memeriksa sumber resmi terbaru.</li></ul></div></section>
  </div>
}
