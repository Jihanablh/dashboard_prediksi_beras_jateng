import type { ReactNode } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HomePage } from './HomePage'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>, BarChart: ({ children }: { children: ReactNode }) => <div>{children}</div>, ScatterChart: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Bar: () => null, Scatter: ({ children }: { children?: ReactNode }) => <div>{children}</div>, Cell: () => null, CartesianGrid: () => null, Legend: () => null, ReferenceLine: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null, ZAxis: () => null,
}))
function LocationProbe() { const location = useLocation(); return <output data-testid="location">{location.search}</output> }
const setup = (entry = '/') => render(<MemoryRouter initialEntries={[entry]}><HomePage /><LocationProbe /></MemoryRouter>)

describe('dashboard utama', () => {
  afterEach(() => cleanup())
  it('memuat 6 KPI nyata, heading grafik, dan deskripsi scatter persis', () => {
    setup()
    expect(screen.getAllByRole('article').filter((element) => element.classList.contains('dashboard-kpi'))).toHaveLength(6)
    expect(screen.getByRole('heading', { name: 'Pusat Inteligensi Harga Beras Jawa Tengah' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bagaimana Posisi Harga Aktual terhadap HET?' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bagaimana Posisi UMK dan Harga Beras Setiap Wilayah?' })).toBeInTheDocument()
    expect(screen.getByText('Grafik menunjukkan posisi UMK dan harga aktual setiap wilayah. Pola visual yang terlihat tidak secara otomatis menunjukkan hubungan sebab-akibat.')).toBeInTheDocument()
    expect(screen.getAllByText('Sumber UMK: BPS, 2026')).toHaveLength(2)
    expect(screen.getByText('6 dari 35 wilayah berada di atas HET.')).toBeInTheDocument()
    expect(screen.getByText('Median harga aktual Rp13.250/kg.')).toBeInTheDocument()
    expect(screen.getByText('Kabupaten Wonogiri: +Rp1.000 (+7,41%).')).toBeInTheDocument()
  })

  it('menjaga state tab di URL dan mendukung keyboard tabs', async () => {
    const user = userEvent.setup(); setup('/?sort=nama-za&page=2')
    const tableTab = screen.getByRole('tab', { name: 'Tabel Data' })
    await user.click(tableTab)
    expect(screen.getByTestId('location')).toHaveTextContent('sort=nama-za')
    expect(screen.getByTestId('location')).toHaveTextContent('tab=tabel')
    expect(screen.getByTestId('location')).toHaveTextContent('page=2')
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Grafik' })).toHaveAttribute('aria-selected', 'true')
  })

  it('mendukung 10, 20, Semua, pagination, search, filter, dan sort', async () => {
    const user = userEvent.setup(); setup('/?tab=tabel')
    let table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Menampilkan 1–10 dari 35 kabupaten/kota')).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tampilkan' }), '20')
    table = screen.getByRole('table'); expect(within(table).getAllByRole('row')).toHaveLength(21)
    await user.click(screen.getByRole('button', { name: /Berikutnya/ }))
    expect(screen.getByText('Menampilkan 21–35 dari 35 kabupaten/kota')).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tampilkan' }), 'all')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(36)
    expect(screen.queryByRole('button', { name: /Berikutnya/ })).not.toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Cari kabupaten/kota' }), 'semarang')
    expect(screen.getByText('2 dari 35 kabupaten/kota sesuai filter.')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Wilayah' }), 'Kota')
    expect(screen.getByText('1 dari 35 kabupaten/kota sesuai filter.')).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Urutkan' }), 'umk-terendah')
    expect(screen.getByTestId('location')).toHaveTextContent('sort=umk-terendah')
  })

  it('tabel hanya memiliki aksi Detail tanpa kontrol perbandingan', async () => {
    const user = userEvent.setup(); setup()
    await user.click(screen.getByRole('tab', { name: 'Tabel Data' }))
    expect(screen.getAllByRole('link', { name: 'Detail' })).toHaveLength(10)
    expect(screen.queryByText(/Bandingkan/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /perbandingan/i })).not.toBeInTheDocument()
  })
})
