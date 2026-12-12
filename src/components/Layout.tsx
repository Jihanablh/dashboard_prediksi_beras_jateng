import { Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { dashboardMeta } from '../data/dashboardData'
import { useTheme } from '../hooks/useTheme'
import { BrandLogo } from './BrandLogo'

const navItems = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/prediksi', label: 'Prediksi Harga' },
  { to: '/analisis', label: 'Analisis HET dan UMK' },
  { to: '/evaluasi', label: 'Evaluasi Model' },
  { to: '/tentang', label: 'Tentang Dashboard' },
]

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()
  return (
    <div className="app-shell">
      <a href="#konten-utama" className="skip-link">Lewati ke konten utama</a>
      <header className="site-header">
        <div className="header-inner">
          <NavLink to="/" className="brand-link"><BrandLogo /></NavLink>
          <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Navigasi utama">
            {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>{item.label}</NavLink>)}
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
          <div><BrandLogo /><p>Prototipe akademik pemantauan harga beras medium H+1.</p></div>
          <div><strong>{dashboardMeta.researcher}</strong><span>Peneliti dan pengembang dashboard</span></div>
          <div><span>Data contoh diperbarui</span><strong>11–12 Oktober 2026</strong></div>
        </div>
      </footer>
    </div>
  )
}
