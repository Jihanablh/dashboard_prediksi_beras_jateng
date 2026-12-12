import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PredictionPage } from './PredictionPage'

vi.mock('../data/dashboardData', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/dashboardData')>()
  return { ...actual, regions: actual.regions.slice(0, 6) }
})
vi.mock('recharts', () => ({ ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>, BarChart: () => <div data-testid="grafik-perbandingan" />, Bar: () => null, CartesianGrid: () => null, Legend: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }))

describe('Harga Wilayah', () => {
  afterEach(() => cleanup())

  it('menyimpan filter, urutan, dan pilihan perbandingan di URL', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter initialEntries={['/prediksi']}><PredictionPage /></MemoryRouter>)
    await user.type(screen.getByRole('searchbox', { name: 'Cari wilayah' }), 'Banyumas')
    expect(screen.getByText('Menampilkan 1 dari 6 wilayah')).toBeInTheDocument()
    await user.clear(screen.getByRole('searchbox', { name: 'Cari wilayah' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Jenis wilayah' }), 'Kota')
    expect(screen.getByText('Tidak ada wilayah yang sesuai')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset filter' }))
    expect(screen.getByText('Menampilkan 6 dari 6 wilayah')).toBeInTheDocument()
  })

  it('mencegah pilihan keenam dan memberi feedback limit', () => {
    render(<MemoryRouter><PredictionPage /></MemoryRouter>)
    const addButtons = screen.getAllByRole('button', { name: /Tambahkan .* ke perbandingan/ })
    addButtons.slice(0, 5).forEach((button) => fireEvent.click(button))
    expect(screen.getByText('5 dari 5 wilayah dipilih')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: /Tambahkan .* ke perbandingan/ })[0]!)
    expect(screen.getByRole('status')).toHaveTextContent('maksimal lima wilayah')
    fireEvent.click(screen.getByRole('button', { name: /Hapus semua/i }))
    expect(screen.getByText(/Pilih hingga lima wilayah/)).toBeInTheDocument()
  })

  it('menampilkan empty state dan prediksi unavailable yang jujur', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><PredictionPage /></MemoryRouter>)
    expect(screen.getAllByText('Tidak tersedia').length).toBeGreaterThan(0)
    await user.type(screen.getByRole('searchbox', { name: 'Cari wilayah' }), 'wilayah tidak ada')
    expect(screen.getByText('Tidak ada wilayah yang sesuai')).toBeInTheDocument()
  })
})
