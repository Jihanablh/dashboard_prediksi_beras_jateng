import { ArrowLeft, SearchX } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { dashboardMeta } from '../data/dashboardData'

export function NotFoundPage() {
  useEffect(() => { document.title = `Halaman tidak ditemukan | ${dashboardMeta.title}` }, [])

  return <div className="container page-stack">
    <section className="not-found panel">
      <SearchX size={44} aria-hidden="true" />
      
      <h1>Halaman yang Anda cari tidak tersedia</h1>
      <p>Periksa kembali alamat atau kembali ke beranda untuk melanjutkan.</p>
      <Link className="button primary" to="/"><ArrowLeft size={18} aria-hidden="true" />Kembali ke beranda</Link>
    </section>
  </div>
}
