import type { ReactNode } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PredictionDetailPage } from './PredictionDetailPage'

vi.mock('recharts', () => ({ ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>, LineChart: ({ children }: { children: ReactNode }) => <div>{children}</div>, Line: () => null, CartesianGrid: () => null, ReferenceLine: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }))

function ReturnProbe() {
  const location = useLocation()
  return <div>Daftar kembali: {location.search} · scroll {(location.state as { restoreScrollY?: number } | null)?.restoreScrollY}</div>
}

describe('route detail wilayah', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

  it('memuat riwayat nyata, metadata, dan sumber untuk id valid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [{ date: '2026-10-11', price: 13_000 }] }) }))
    render(<MemoryRouter initialEntries={['/prediksi/banjarnegara']}><Routes><Route path="/prediksi/:id" element={<PredictionDetailPage />} /></Routes></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Kabupaten Banjarnegara' })).toBeInTheDocument()
    expect(screen.getByText('1.780 observasi')).toBeInTheDocument()
    expect(screen.getByText('Prediksi H+1').parentElement).toHaveTextContent('Tidak tersedia')
    await waitFor(() => expect(screen.getByText(/Harga terbaru Rp13.000/)).toBeInTheDocument())
    expect(fetch).toHaveBeenCalledWith('/data/prices/banjarnegara.json', expect.any(Object))
  })

  it('menampilkan not-found informatif untuk id invalid', () => {
    render(<MemoryRouter initialEntries={['/prediksi/tidak-valid']}><Routes><Route path="/prediksi/:id" element={<PredictionDetailPage />} /></Routes></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Wilayah tidak ditemukan' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Kembali ke daftar wilayah/ })).toBeInTheDocument()
  })

  it('mengembalikan filter dan posisi scroll dari context route', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ history: [] }) }))
    const user = userEvent.setup()
    render(<MemoryRouter initialEntries={[{ pathname: '/prediksi/banjarnegara', state: { returnTo: '/prediksi?q=semarang&sort=nama-az', scrollY: 420 } }]}><Routes><Route path="/prediksi/:id" element={<PredictionDetailPage />} /><Route path="/prediksi" element={<ReturnProbe />} /></Routes></MemoryRouter>)
    await user.click(screen.getByRole('button', { name: /Kembali ke daftar wilayah/ }))
    expect(screen.getByText('Daftar kembali: ?q=semarang&sort=nama-az · scroll 420')).toBeInTheDocument()
  })
})
