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

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  BarChart: () => <div data-testid="grafik-perbandingan" />,
  Bar: () => null,
  CartesianGrid: () => null,
  Legend: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}))

describe('Prediksi Harga', () => {
  afterEach(() => cleanup())
  it('mencegah pemilihan lebih dari lima wilayah dan dapat menghapus semua', () => {
    render(<MemoryRouter><PredictionPage /></MemoryRouter>)
    const labels = [
      'Tambahkan Kabupaten Cilacap ke perbandingan',
      'Tambahkan Kabupaten Banyumas ke perbandingan',
      'Tambahkan Kabupaten Purbalingga ke perbandingan',
      'Tambahkan Kabupaten Banjarnegara ke perbandingan',
      'Tambahkan Kabupaten Kebumen ke perbandingan',
    ]
    for (const label of labels) fireEvent.click(screen.getByRole('button', { name: label }))
    expect(screen.getByText('5 dari 5 wilayah dipilih')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tambahkan Kabupaten Purworejo ke perbandingan' }))
    expect(screen.getByRole('status')).toHaveTextContent('Maksimal lima wilayah')
    fireEvent.click(screen.getByRole('button', { name: /Hapus semua/i }))
    expect(screen.getByText(/Pilih hingga lima wilayah/)).toBeInTheDocument()
  })

  it('menampilkan kondisi kosong dan dapat mereset filter', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><PredictionPage /></MemoryRouter>)
    await user.type(screen.getByRole('searchbox', { name: 'Cari wilayah' }), 'wilayah tidak ada')
    expect(screen.getByText('Tidak ada wilayah yang sesuai')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset semua filter' }))
    expect(screen.getByText('Menampilkan 6 dari 6 wilayah')).toBeInTheDocument()
  })
})
