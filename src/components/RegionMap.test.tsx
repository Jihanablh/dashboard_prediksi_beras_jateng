import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dashboardMeta, regions } from '../data/dashboardData'
import type { RegionFeatureCollection } from '../types/geo'
import { toRegionView } from '../utils/dashboard'
import { RegionMap } from './RegionMap'

const geometry = JSON.parse(readFileSync(resolve(process.cwd(), 'public/data/maps/jateng-35.geojson'), 'utf8')) as RegionFeatureCollection
const views = regions.map((region) => toRegionView(region, '2026', dashboardMeta.hetEffectiveDate))
function LocationProbe() { return <output data-testid="pathname">{useLocation().pathname}</output> }

describe('peta 35 wilayah', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks() })
  it('memiliki tepat 35 Polygon/MultiPolygon dengan kode unik dan join exact', () => {
    expect(geometry.features).toHaveLength(35)
    expect(new Set(geometry.features.map((feature) => feature.properties.bpsCode)).size).toBe(35)
    expect(new Set(geometry.features.map((feature) => feature.properties.bpsCode))).toEqual(new Set(regions.map((region) => region.code)))
    expect(geometry.features.every((feature) => ['Polygon', 'MultiPolygon'].includes(feature.geometry.type))).toBe(true)
    expect(geometry.metadata.bounds).toEqual([108.55590060000009, -8.21173, 111.69140330000005, -5.725698])
  })
  it('merender 35 fitur, tooltip fokus, klik, dan keyboard ke URL canonical', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => geometry }))
    render(<MemoryRouter initialEntries={['/']}><Routes><Route path="*" element={<><RegionMap regions={views} /><LocationProbe /></>} /></Routes></MemoryRouter>)
    const links = await screen.findAllByRole('link')
    expect(links).toHaveLength(35)
    fireEvent.focus(links[0]!)
    await waitFor(() => expect(document.querySelector('.map-tooltip')).toHaveTextContent(/Harga aktual/))
    fireEvent.keyDown(links[0]!, { key: 'Enter' })
    await waitFor(() => expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/wilayah\/33/))
  })
})
