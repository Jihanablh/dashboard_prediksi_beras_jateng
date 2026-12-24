import { CalendarX, ExternalLink, GitCompare, GraduationCap, Landmark, Library, Tag, Users } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { NoteGrid } from '../components/NoteGrid'
import { PageIntro } from '../components/PageIntro'
import { dashboardMeta, workbookAudit } from '../data/dashboardData'
import { termGroups, terms } from '../data/terms'
import { formatDate, formatNumber } from '../utils/format'

export function AboutPage() {
  useEffect(() => { document.title = `Tentang | ${dashboardMeta.title}` }, [])
  const { hash } = useLocation()
  useEffect(() => { if (hash) window.requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()) }, [hash])
  return <div className="container page-stack about-page">
    <PageIntro eyebrow="Tentang website" title="Tentang Inteligensi Beras Jateng" description="Website demonstrasi yang menyajikan hasil penelitian skripsi tentang prediksi harga beras medium di Jawa Tengah." />
    <section className="about-lead"><div><GraduationCap aria-hidden="true" /><h2>Tujuan</h2><p>Menyajikan hasil prediksi dan evaluasi model dalam bentuk yang mudah dibaca, bersama harga, HET, dan UMK di 35 kabupaten/kota.</p></div><div><Users aria-hidden="true" /><h2>Untuk siapa</h2><p>Terutama Dinas Ketahanan Pangan Provinsi Jawa Tengah sebagai informasi pendukung. Peneliti, mahasiswa, dan masyarakat juga dapat memakainya untuk memahami harga beras di wilayahnya.</p></div></section>
    <section className="scope-band" aria-label="Cakupan data">{[[formatNumber(workbookAudit.recordCount), 'observasi harga'], ['35', 'kabupaten/kota'], ['2021–2026', `${formatDate(workbookAudit.periodStart)} sampai ${formatDate(workbookAudit.periodEnd)}`], [`${workbookAudit.umk.years.length} tahun`, `UMK ${workbookAudit.umk.years[0]}–${workbookAudit.umk.latestYear}`]].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</section>
    <section className="panel prose-card"><h2>Sumber data</h2><div className="source-link-grid"><a href={dashboardMeta.priceSourceUrl} target="_blank" rel="noopener noreferrer"><Library aria-hidden="true" /><span><strong>{dashboardMeta.priceSourceName}</strong><small>Harga beras medium tingkat konsumen, melalui permohonan data</small></span><ExternalLink aria-hidden="true" /></a><a href={dashboardMeta.umkSourceUrl} target="_blank" rel="noopener noreferrer"><Library aria-hidden="true" /><span><strong>{dashboardMeta.umkSourceName}</strong><small>Upah minimum kabupaten/kota, rupiah per bulan</small></span><ExternalLink aria-hidden="true" /></a></div></section>
    <section className="panel data-section glossary" id="istilah"><header className="panel-header"><div><h2>Arti istilah</h2><p>Di halaman lain, istilah bergaris titik-titik juga bisa diarahkan atau disentuh untuk melihat artinya.</p></div></header>
      <div className="glossary-groups">{termGroups.map((group) => <section key={group.title}><h3>{group.title}</h3><dl>{group.items.map((name) => <div key={name}><dt>{name}</dt><dd>{terms[name]}</dd></div>)}</dl></section>)}</div>
    </section>
    <section className="notes-section" aria-labelledby="care-title"><header><h2 id="care-title">Yang perlu diperhatikan</h2></header><NoteGrid items={[
      { icon: Tag, title: 'Bukan harga resmi', text: 'Prediksi tidak menggantikan harga aktual.' },
      { icon: Landmark, title: 'Bukan dasar tunggal', text: 'Hasil penelitian tidak menjadi dasar tunggal pengambilan kebijakan.' },
      { icon: CalendarX, title: 'Data tidak diperbarui', text: `Data berhenti pada ${formatDate(workbookAudit.periodEnd)}. Untuk harga terbaru, periksa sumber resminya.` },
      { icon: GitCompare, title: 'Hanya deskriptif', text: 'Perbandingan harga dengan HET dan UMK tidak menunjukkan sebab-akibat.' },
    ]} /></section>
  </div>
}
