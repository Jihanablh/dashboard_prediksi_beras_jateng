import { BarChart3, ChevronDown, Compass, Home, Info, Menu, Moon, Route, Sparkles, Sun, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { dashboardMeta } from '../data/dashboardData'
import { useTheme } from '../hooks/useTheme'
import { formatDate } from '../utils/format'
import { BrandLogo } from './BrandLogo'

const explorationItems = [
  ['/eksplorasi/harga-het', 'Harga dan HET'],
  ['/eksplorasi/peta', 'Peta Wilayah'],
  ['/eksplorasi/statistika', 'Statistika Data'],
  ['/wilayah', 'Direktori Wilayah'],
] as const

/** Posisi gulir tiap entri riwayat, dipakai saat tombol kembali peramban ditekan. */
const scrollPositions = new Map<string, number>()

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [explorationOpen, setExplorationOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const dropdownRef = useRef<HTMLDivElement>(null)
  const navigationType = useNavigationType()
  const restoreY = (location.state as { restoreScrollY?: number } | null)?.restoreScrollY ?? (navigationType === 'POP' ? scrollPositions.get(location.key) : undefined)

  const targetY = useRef(0)
  useLayoutEffect(() => { targetY.current = restoreY ?? 0 })
  useEffect(() => {
    if (window.location.hash) return
    const top = targetY.current
    window.requestAnimationFrame(() => window.scrollTo({ top, behavior: 'instant' }))
  }, [location.pathname])
  useLayoutEffect(() => {
    const remember = () => scrollPositions.set(location.key, window.scrollY)
    window.addEventListener('scroll', remember, { passive: true })
    return () => window.removeEventListener('scroll', remember)
  }, [location.key])
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); setExplorationOpen(false) }
    }
    const outside = (event: MouseEvent) => { if (!dropdownRef.current?.contains(event.target as Node)) setExplorationOpen(false) }
    window.addEventListener('keydown', close)
    document.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', close); document.removeEventListener('pointerdown', outside) }
  }, [])

  return (
    <div className="app-shell">
      <a href="#konten-utama" className="skip-link">Lewati ke konten utama</a>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand-link"><BrandLogo /></Link>
          <nav id="navigasi-utama" className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Navigasi utama" onClick={(event) => { if ((event.target as HTMLElement).closest('a')) { setMenuOpen(false); setExplorationOpen(false) } }}>
            <NavLink to="/" end><Home size={16} aria-hidden="true" />Beranda</NavLink>
            <div className={`nav-dropdown ${explorationOpen ? 'is-open' : ''}`} ref={dropdownRef}>
              <button type="button" className={location.pathname.startsWith('/eksplorasi') || location.pathname.startsWith('/wilayah') ? 'active' : ''} aria-expanded={explorationOpen} aria-controls="menu-eksplorasi" onClick={() => setExplorationOpen((value) => !value)} onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); setExplorationOpen(true); window.requestAnimationFrame(() => document.querySelector<HTMLAnchorElement>('#menu-eksplorasi a')?.focus()) } }}>
                <Compass size={16} aria-hidden="true" />Eksplorasi Data<ChevronDown size={16} aria-hidden="true" />
              </button>
              <div id="menu-eksplorasi" className="dropdown-panel">
                {explorationItems.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
              </div>
            </div>
            <NavLink to="/prediksi"><Sparkles size={16} aria-hidden="true" />Prediksi H+1</NavLink>
            <NavLink to="/evaluasi-model"><BarChart3 size={16} aria-hidden="true" />Evaluasi Model</NavLink>
            <NavLink to="/metodologi"><Route size={16} aria-hidden="true" />Metodologi</NavLink>
            <NavLink to="/tentang"><Info size={16} aria-hidden="true" />Tentang</NavLink>
          </nav>
          <div className="header-actions">
            <button type="button" className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Gunakan tema terang' : 'Gunakan tema gelap'}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
            <button type="button" className="icon-button menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-expanded={menuOpen} aria-controls="navigasi-utama" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
          </div>
        </div>
      </header>
      <main id="konten-utama" tabIndex={-1}><Outlet /></main>
      <footer className="site-footer">
        <div className="container footer-grid">
          <div><BrandLogo /><p>{dashboardMeta.description}</p></div>
          <nav aria-label="Navigasi footer"><Link to="/metodologi">Metodologi</Link><Link to="/tentang">Tentang</Link><Link to="/wilayah">Direktori Wilayah</Link><Link to="/tentang#istilah">Arti istilah</Link></nav>
          <div><span>Data penelitian sampai</span><strong>{formatDate(dashboardMeta.latestDataDate)}</strong><small>Website demonstrasi penelitian skripsi</small></div>
        </div>
      </footer>
    </div>
  )
}
