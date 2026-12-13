import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PredictionDetailPage } from './PredictionDetailPage'
import { regions } from '../data/dashboardData'

vi.mock('recharts', () => ({ ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>, LineChart: ({ children }: { children: ReactNode }) => <div>{children}</div>, Line: () => null, CartesianGrid: () => null, ReferenceLine: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }))
vi.mock('../components/RegionMap', () => ({ RegionMap: () => <div role="img" aria-label="Peta lokasi mock" /> }))
function ReturnProbe() { const location = useLocation(); return <div>Dashboard kembali: {location.search} · scroll {(location.state as { restoreScrollY?: number } | null)?.restoreScrollY}</div> }

describe('route canonical detail', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })
  it('direct load menampilkan breadcrumb, data harga/HET/UMK, sumber, dan perbandingan', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [{ date: '2026-10-11', price: 13_000 }] }) }))
    render(<MemoryRouter initialEntries={['/wilayah/3304?period=2026']}><Routes><Route path="/wilayah/:code" element={<PredictionDetailPage />} /></Routes></MemoryRouter>)
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Dashboard›Kabupaten/Kota›Kabupaten Banjarnegara')
    expect(screen.getByRole('heading', { name: 'Kabupaten Banjarnegara' })).toBeInTheDocument()
    expect(screen.getByText('UMK BPS 2026').parentElement).toHaveTextContent('Rp2.327.813')
    expect(screen.getByRole('heading', { name: 'Posisi wilayah pada periode 2026' })).toBeInTheDocument()
    expect(screen.getByText('Sumber UMK: BPS, 2026')).toBeInTheDocument()
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/data/prices/banjarnegara.json', expect.any(Object)))
  })
  it('invalid id menampilkan not-found ramah', () => {
    render(<MemoryRouter initialEntries={['/wilayah/tidak-valid']}><Routes><Route path="/wilayah/:code" element={<PredictionDetailPage />} /></Routes></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Wilayah tidak ditemukan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Kembali ke dashboard/ })).toHaveAttribute('href', '/')
  })
  it('back memulihkan seluruh query dan posisi scroll', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [] }) }))
    const user = userEvent.setup()
    render(<MemoryRouter initialEntries={[{ pathname: '/wilayah/3304', search: '?period=2026', state: { returnTo: '/?period=2026&q=semarang&status=Di+atas+HET&jenis=Kota&sort=nama-za&tab=tabel&size=20&page=2', scrollY: 420 } }]}><Routes><Route path="/wilayah/:code" element={<PredictionDetailPage />} /><Route path="/" element={<ReturnProbe />} /></Routes></MemoryRouter>)
    await user.click(screen.getByRole('button', { name: 'Kabupaten/Kota' }))
    expect(screen.getByText(/period=2026.*q=semarang.*tab=tabel.*size=20.*page=2/)).toBeInTheDocument()
    expect(screen.getByText(/scroll 420/)).toBeInTheDocument()
  })
  it('memverifikasi 35 URL canonical menampilkan kode dan nama wilayah yang tepat', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [] }) }))
    for (const region of regions) {
      const view = render(<MemoryRouter initialEntries={[`/wilayah/${region.code}?period=2026`]}><Routes><Route path="/wilayah/:code" element={<PredictionDetailPage />} /></Routes></MemoryRouter>)
      expect(screen.getByRole('heading', { level: 1, name: `${region.kind} ${region.name}` })).toBeInTheDocument()
      expect(screen.getByText(new RegExp(`KODE BPS ${region.code}`))).toBeInTheDocument()
      view.unmount()
    }
    expect(new Set(regions.map((region) => `/wilayah/${region.code}`)).size).toBe(35)
  })
})
