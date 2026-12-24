import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { regions } from '../data/dashboardData'
import type { RegionFeatureCollection } from '../types/geo'
import { toRegionView } from '../utils/dashboard'
import { RegionMap } from './RegionMap'

const geometry = JSON.parse(readFileSync(resolve(process.cwd(), 'public/data/maps/jateng-35.geojson'), 'utf8')) as RegionFeatureCollection
const views = regions.map((region) => toRegionView(region, '2026'))

describe('peta 35 wilayah', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it('memiliki 35 geometri berkode BPS unik yang cocok dengan data', () => {
    expect(geometry.features).toHaveLength(35)
    expect(new Set(geometry.features.map((feature) => feature.properties.bpsCode)).size).toBe(35)
    expect(new Set(geometry.features.map((feature) => feature.properties.bpsCode))).toEqual(new Set(regions.map((region) => region.code)))
    expect(geometry.features.every((feature) => ['Polygon', 'MultiPolygon'].includes(feature.geometry.type))).toBe(true)
  })

  it('merender 35 wilayah, tooltip portal, dan memilih wilayah tanpa navigasi otomatis', async () => {
    const onSelect = vi.fn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => geometry }))
    const { container } = render(<RegionMap regions={views} onSelect={onSelect} />)
    await waitFor(() => expect(container.querySelectorAll('[data-bps-code]')).toHaveLength(35))
    const first = container.querySelector<SVGPathElement>('[data-bps-code]')!
    fireEvent.focus(first)
    expect(await screen.findByRole('status')).toHaveTextContent(/Harga/)
    fireEvent.keyDown(first, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith(first.dataset.bpsCode)
  })

  it('meredupkan wilayah di luar filter tanpa mengubah statusnya, dan memberi garis pada wilayah terpilih', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => geometry }))
    const { container } = render(<RegionMap regions={views.map((region) => ({ ...region, dimmed: region.status !== 'Di atas HET' }))} selectedCode="3312" onSelect={vi.fn()} />)
    await waitFor(() => expect(container.querySelectorAll('[data-bps-code]')).toHaveLength(35))
    expect(container.querySelectorAll('[data-bps-code].is-dimmed')).toHaveLength(29)
    expect(container.querySelector('[data-bps-code="3373"]')).toHaveAttribute('aria-label', expect.stringContaining('Di bawah HET'))
    expect(container.querySelector('.map-selection')).toHaveAttribute('d', container.querySelector('[data-bps-code="3312"]')!.getAttribute('d')!)
  })

  it('menampilkan error state yang mudah dipahami ketika geometri gagal dimuat', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('gagal')))
    render(<RegionMap regions={views} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Peta belum dapat dimuat')
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  })
})
