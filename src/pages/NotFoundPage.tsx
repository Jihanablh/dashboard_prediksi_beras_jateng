import { ArrowLeft, SearchX } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { dashboardMeta } from '../data/dashboardData'

export function NotFoundPage() {
  useEffect(() => { document.title = `Halaman tidak ditemukan | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack">
    <section className="not-found panel">
      <SearchX size={44} aria-hidden="true" />
      <span className="eyebrow">404 · HALAMAN TIDAK DITEMUKAN</span>
      <h1>Halaman yang Anda cari tidak tersedia</h1>
      <p>Periksa kembali alamat atau kembali ke beranda untuk melanjutkan eksplorasi data penelitian.</p>
      <Link className="button primary" to="/"><ArrowLeft size={18} />Kembali ke beranda</Link>
    </section>
  </div>
}
