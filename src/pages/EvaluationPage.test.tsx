import type { ReactNode } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { evaluationDataset, type EvaluationDataset } from '../data/evaluationData'
import { EvaluationPage } from './EvaluationPage'

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  LineChart: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Bar: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Line: () => null, Cell: () => null, CartesianGrid: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null,
}))

describe('halaman evaluasi model', () => {
  afterEach(() => cleanup())

  it('melabeli seluruh angka sebagai sementara dan memakai LightGBM', () => {
    render(<MemoryRouter><EvaluationPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1, name: 'Evaluasi Model LightGBM' })).toBeInTheDocument()
    expect(screen.getAllByText(evaluationDataset.label).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/belum tervalidasi sebagai hasil akhir penelitian/).length).toBeGreaterThan(0)
    expect(evaluationDataset.model).toEqual({ name: 'LightGBM', task: 'Regresi harga beras medium H+1' })
  })

  it('schema menerima pengganti tervalidasi tanpa literal fixture atau field regional opsional', () => {
    const validatedReplacement: EvaluationDataset = {
      ...evaluationDataset,
      provenance: 'validated-research-export-2026-10',
      isTemporary: false,
      label: 'Artefak evaluasi tervalidasi',
      evaluationStatus: 'Divalidasi oleh tim penelitian pada 20 Oktober 2026.',
      regions: evaluationDataset.regions.map((region) => ({ code: region.code, label: region.label, mae: region.mae, rmse: region.rmse, mape: region.mape })),
    }
    expect(validatedReplacement.isTemporary).toBe(false)
    expect(validatedReplacement.provenance).toBe('validated-research-export-2026-10')
    expect(validatedReplacement.regions[0]?.sampleCount).toBeUndefined()
  })

  it('menampilkan tepat 35 evaluasi wilayah dalam pilihan 10, 20, dan semua', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><EvaluationPage /></MemoryRouter>)
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['No', 'Kabupaten/kota', 'Kode BPS', 'MAE (Rp/kg)', 'RMSE (Rp/kg)', 'MAPE (%)', 'Peringkat', 'Aksi'])
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(11)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tampilkan' }), '20')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(21)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tampilkan' }), 'all')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(36)
    const actions = screen.getAllByRole('link', { name: 'Lihat evaluasi' })
    expect(actions).toHaveLength(35)
    expect(actions[0]).toHaveAttribute('href', expect.stringMatching(/^\/wilayah\/\d{4}\?tab=evaluasi$/))
  })
})
