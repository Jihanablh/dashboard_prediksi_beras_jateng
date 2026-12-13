import { Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { dashboardMeta } from '../data/dashboardData'
import { useTheme } from '../hooks/useTheme'
import { formatDate } from '../utils/format'
import { BrandLogo } from './BrandLogo'

const navItems = [
  { id: 'ringkasan', label: 'Ringkasan' }, { id: 'peta-wilayah', label: 'Peta Wilayah' },
  { id: 'analisis-het', label: 'Analisis HET' }, { id: 'umk', label: 'UMK' },
  { id: 'kabupaten-kota', label: 'Kabupaten/Kota' },
]

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('ringkasan')
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  useEffect(() => {
    if (location.pathname !== '/') return
    const sections = navItems.map((item) => document.getElementById(item.id)).filter(Boolean) as HTMLElement[]
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible?.target.id) setActiveSection(visible.target.id)
    }, { rootMargin: '-18% 0px -68% 0px', threshold: [0, 0.15, 0.5] })
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [location.pathname])
  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return
    window.requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView())
  }, [location.hash, location.pathname])
  return (
    <div className="app-shell">
      <a href="#konten-utama" className="skip-link">Lewati ke konten utama</a>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/#ringkasan" className="brand-link"><BrandLogo /></Link>
          <nav id="navigasi-mobile" className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Navigasi utama">
            {navItems.map((item) => <Link key={item.id} to={`/#${item.id}`} onClick={() => setMenuOpen(false)} className={`nav-link ${location.pathname === '/' && activeSection === item.id ? 'active' : ''}`} aria-current={location.pathname === '/' && activeSection === item.id ? 'location' : undefined}>{item.label}</Link>)}
          </nav>
          <div className="header-actions">
            <button type="button" className="icon-button theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Gunakan tema terang' : 'Gunakan tema gelap'}>
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button type="button" className="icon-button menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-expanded={menuOpen} aria-controls="navigasi-mobile" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}>
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
      <main id="konten-utama" tabIndex={-1}><Outlet /></main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div><BrandLogo /><p>Pusat data editorial harga aktual beras medium Jawa Tengah.</p></div>
          <div><strong>{dashboardMeta.researcher}</strong><span>Peneliti dan pengembang dashboard</span></div>
          <div><span>Data harga hingga</span><strong>{formatDate(dashboardMeta.latestWorkbookDate)}</strong></div>
        </div>
      </footer>
    </div>
  )
}
