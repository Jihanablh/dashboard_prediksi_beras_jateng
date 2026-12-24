import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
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

  it('direct load menampilkan breadcrumb, lima tab, dan data wilayah yang tepat', () => {
    renderDetail('/wilayah/3304?period=2026')
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Beranda/Direktori Wilayah/Kabupaten Banjarnegara')
    expect(screen.getByRole('heading', { level: 1, name: 'Kabupaten Banjarnegara' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(5)
    expect(screen.getByText('Profil wilayah · kode BPS 3304')).toBeInTheDocument()
  })

  it('membedakan prediksi tersedia dan tidak tersedia berdasarkan file sumber', async () => {
    const user = userEvent.setup()
    const missing = renderDetail('/wilayah/3304')
    await user.click(screen.getByRole('tab', { name: 'Prediksi' }))
    expect(screen.getByRole('heading', { name: 'Prediksi tidak tersedia' })).toBeInTheDocument()
    missing.unmount()
    renderDetail('/wilayah/3312')
    await user.click(screen.getByRole('tab', { name: 'Prediksi' }))
    expect(screen.getByRole('heading', { name: 'Rp14.465/kg' })).toBeInTheDocument()
  })

  it('menampilkan evaluasi wilayah dan mengganti periode', async () => {
    const user = userEvent.setup()
    renderDetail('/wilayah/3373')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Periode' }), '2022')
    expect(screen.getByText('Harga terakhir periode 2022', { exact: false })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Evaluasi model' }))
    expect(screen.getByText(/308,56/)).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Periode' })).not.toBeInTheDocument()
    expect(screen.getByText('Harga terakhir periode 2026', { exact: false })).toBeInTheDocument()
  })

  it('kode tidak valid menampilkan 404 dan tautan kembali yang benar', () => {
    renderDetail('/wilayah/tidak-valid')
    expect(screen.getByRole('heading', { name: 'Wilayah tidak ditemukan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kembali ke daftar wilayah' })).toHaveAttribute('href', '/wilayah')
  })

  it('kembali ke direktori memulihkan query dan posisi scroll', async () => {
    const user = userEvent.setup()
    renderDetail({ pathname: '/wilayah/3304', state: { returnTo: '/wilayah?q=semarang&jenis=Kota&size=20&page=2', scrollY: 420 } })
    await user.click(screen.getByRole('button', { name: 'Kembali ke daftar wilayah' }))
    expect(screen.getByTestId('return-location')).toHaveTextContent('/wilayah?q=semarang&jenis=Kota&size=20&page=2|420')
  })

  it('35 kode BPS membuka nama wilayah yang sesuai', () => {
    for (const region of regions) {
      const view = renderDetail(`/wilayah/${region.code}`)
      expect(screen.getByRole('heading', { level: 1, name: `${region.kind} ${region.name}` })).toBeInTheDocument()
      expect(screen.getByText(new RegExp(`kode BPS ${region.code}`))).toBeInTheDocument()
      view.unmount()
    }
    expect(new Set(regions.map((region) => region.code)).size).toBe(35)
  })
})
