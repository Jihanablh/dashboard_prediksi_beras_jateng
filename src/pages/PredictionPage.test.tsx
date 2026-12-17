import type { ReactNode } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PredictionPage } from './PredictionPage'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Bar: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Cell: () => null, CartesianGrid: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null,
}))

const setup = (entry = '/prediksi') => render(<MemoryRouter initialEntries={[entry]}><PredictionPage /></MemoryRouter>)

describe('halaman prediksi H+1', () => {
  afterEach(() => cleanup())

  it('menampilkan konteks file sumber dan tidak mengarang nilai yang kosong', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1, name: 'Prediksi Harga H+1' })).toBeInTheDocument()
    expect(screen.getByText(/25 tersedia/)).toHaveTextContent('25 tersedia · 10 belum tersedia')
    expect(screen.getByText('LightGBM')).toBeInTheDocument()
    expect(screen.getByText('25/35')).toBeInTheDocument()
    expect(screen.getByText('25 wilayah')).toBeInTheDocument()
  })

  it('mendukung ukuran 10, 20, semua, pagination, pencarian, dan filter ketersediaan', async () => {
    const user = userEvent.setup()
    setup()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(11)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tampilkan' }), '20')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(21)
    await user.click(screen.getByRole('button', { name: /Berikutnya/ }))
    expect(screen.getByText(/Menampilkan 21–35 dari 35/)).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tampilkan' }), 'all')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(36)
    await user.type(screen.getByRole('searchbox'), 'Banjarnegara')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2)
    expect(screen.getAllByText('Prediksi belum tersedia').length).toBeGreaterThan(0)
    await user.clear(screen.getByRole('searchbox'))
    await user.selectOptions(screen.getByLabelText('Ketersediaan'), 'Tersedia')
    expect(screen.getByText(/25 wilayah sesuai filter/)).toBeInTheDocument()
  })

  it('aksi baris hanya membuka prediksi wilayah dan tidak memiliki Bandingkan', () => {
    setup()
    expect(screen.getAllByRole('link', { name: /Lihat prediksi/ })).toHaveLength(10)
    expect(screen.queryByText(/Bandingkan/i)).not.toBeInTheDocument()
  })
})
