import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { regions } from '../data/dashboardData'
import { PredictionDetailPage } from './PredictionDetailPage'

vi.mock('recharts', () => ({ ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>, LineChart: ({ children }: { children: ReactNode }) => <div>{children}</div>, Line: () => null, CartesianGrid: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }))
vi.mock('../components/RegionMap', () => ({ RegionMap: () => <div role="img" aria-label="Peta lokasi wilayah" /> }))

function ReturnProbe() {
  const location = useLocation()
  return <output data-testid="return-location">{location.pathname}{location.search}|{String((location.state as { restoreScrollY?: number } | null)?.restoreScrollY)}</output>
}

const renderDetail = (entry: string | { pathname: string; search?: string; state?: unknown }) => render(<MemoryRouter initialEntries={[entry]}><Routes><Route path="/wilayah/:code" element={<PredictionDetailPage />} /><Route path="/wilayah" element={<ReturnProbe />} /></Routes></MemoryRouter>)

describe('halaman detail wilayah', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); sessionStorage.clear() })

  it('direct load menampilkan breadcrumb, lima tab, dan data wilayah yang tepat', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [{ date: '2026-10-11', price: 13_000 }] }) }))
    renderDetail('/wilayah/3304?period=2026')
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Beranda/Direktori Wilayah/Kabupaten Banjarnegara')
    expect(screen.getByRole('heading', { level: 1, name: 'Kabupaten Banjarnegara' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(5)
    expect(screen.getByText('KODE BPS 3304 · PROFIL ANALISIS WILAYAH')).toBeInTheDocument()
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/data/prices/banjarnegara.json', expect.any(Object)))
  })

  it('membedakan prediksi tersedia dan tidak tersedia berdasarkan file sumber', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [] }) }))
    const user = userEvent.setup()
    const missing = renderDetail('/wilayah/3304')
    await user.click(screen.getByRole('tab', { name: 'Prediksi' }))
    expect(screen.getByRole('heading', { name: 'Prediksi belum tersedia' })).toBeInTheDocument()
    expect(screen.queryByText('AKTUAL KE PREDIKSI')).not.toBeInTheDocument()
    missing.unmount()
    renderDetail('/wilayah/3312')
    await user.click(screen.getByRole('tab', { name: 'Prediksi' }))
    expect(screen.getByText(/Prediksi bukan kepastian harga/)).toBeInTheDocument()
    expect(screen.getByText('Status prediksi terhadap HET')).toBeInTheDocument()
  })

  it('grafik prediksi memakai enam observasi aktual asli, satu endpoint forecast, dan HET numerik', async () => {
    const history = ['2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10', '2026-10-11'].map((date) => ({ date, price: 14_500 }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history }) }))
    renderDetail('/wilayah/3312?tab=prediksi')
    expect(screen.getByText('HET target')).toBeInTheDocument()
    expect(screen.getByText('Zona I · berlaku pada tanggal target')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText(/Grafik memakai 6 observasi aktual asli/)).toHaveTextContent('11 Oktober 2026'))
    expect(screen.getByText(/satu endpoint prediksi untuk 12 Oktober 2026/)).toBeInTheDocument()
  })

  it('kode tidak valid menampilkan 404 dan tautan kembali yang benar', () => {
    renderDetail('/wilayah/tidak-valid')
    expect(screen.getByRole('heading', { name: 'Wilayah tidak ditemukan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kembali ke daftar wilayah' })).toHaveAttribute('href', '/wilayah')
  })

  it('kembali ke direktori memulihkan query dan posisi scroll', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [] }) }))
    const user = userEvent.setup()
    renderDetail({ pathname: '/wilayah/3304', state: { returnTo: '/wilayah?q=semarang&jenis=Kota&size=20&page=2', scrollY: 420 } })
    await user.click(screen.getByRole('button', { name: 'Kembali ke daftar wilayah' }))
    expect(screen.getByTestId('return-location')).toHaveTextContent('/wilayah?q=semarang&jenis=Kota&size=20&page=2|420')
  })

  it('35 kode BPS membuka nama wilayah yang sesuai', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [] }) }))
    for (const region of regions) {
      const view = renderDetail(`/wilayah/${region.code}`)
      expect(screen.getByRole('heading', { level: 1, name: `${region.kind} ${region.name}` })).toBeInTheDocument()
      expect(screen.getByText(new RegExp(`KODE BPS ${region.code}`))).toBeInTheDocument()
      view.unmount()
    }
    expect(new Set(regions.map((region) => region.code)).size).toBe(35)
  })
})
