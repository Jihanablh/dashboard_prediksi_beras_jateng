import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.argv[2] ?? process.env.UI_BASE_URL ?? 'http://127.0.0.1:4173'
const widths = [390, 768, 1280, 1440]
const schemes = ['light', 'dark']
const errors = []
const checks = []
const assert = (condition, message) => { if (!condition) errors.push(message) }

const oldNote = 'Catatan interpretasi. Status menunjukkan posisi harga aktual terhadap HET, bukan prediksi risiko atau rekomendasi intervensi. UMK tidak tersedia dalam workbook sehingga tidak divisualisasikan.'
function luminance(hex) {
  const normalized = /^#[a-f0-9]{3}$/i.test(hex) ? `#${[...hex.slice(1)].map((value) => value.repeat(2)).join('')}` : hex
  const channels = normalized.match(/[a-f0-9]{2}/gi)?.map((value) => Number.parseInt(value, 16) / 255) ?? []
  return channels.map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
}
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05)
const rgbToHex = (rgb) => `#${(rgb.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? []).map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`

await mkdir('artifacts/qa', { recursive: true })
const geometryResponse = await fetch(`${baseUrl}/data/maps/jateng-35.geojson`)
assert(geometryResponse.ok, `GeoJSON HTTP ${geometryResponse.status}`)
const geometry = await geometryResponse.json()
assert(geometry.features.length === 35, `GeoJSON memuat ${geometry.features.length}, bukan 35 fitur`)
assert(new Set(geometry.features.map((feature) => feature.properties.bpsCode)).size === 35, 'Kode GeoJSON tidak unik')

for (const route of ['/', '/wilayah/3304', '/wilayah/tidak-valid', '/kabupaten-kota/banjarnegara', '/prediksi/banjarnegara']) {
  const response = await fetch(`${baseUrl}${route}`)
  assert(response.ok && response.headers.get('content-type')?.includes('text/html'), `${route}: direct SPA/MIME gagal`)
}
const browser = await chromium.launch({ headless: true })
try {
  for (const width of widths) {
    for (const colorScheme of schemes) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })
      await context.addInitScript((theme) => localStorage.setItem('dashboard-theme', theme), colorScheme)
      const page = await context.newPage()
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`${width}px ${colorScheme} console: ${message.text()}`) })
      page.on('pageerror', (error) => errors.push(`${width}px ${colorScheme} pageerror: ${error.message}`))
      for (const route of ['/', '/wilayah/3304', '/wilayah/tidak-valid']) {
        const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
        assert(response?.ok(), `${width}px ${colorScheme} ${route}: HTTP ${response?.status() ?? 'tanpa respons'}`)
        const audit = await page.evaluate((forbidden) => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          let rawSvg = false
          while (walker.nextNode()) if (walker.currentNode.textContent?.trim().toLowerCase() === 'svg') rawSvg = true
          return { viewport: innerWidth, page: document.documentElement.scrollWidth, oldNote: document.body.innerText.includes(forbidden), rawSvg }
        }, oldNote)
        assert(audit.page <= audit.viewport, `${width}px ${colorScheme} ${route}: overflow halaman ${audit.page - audit.viewport}px`)
        assert(!audit.oldNote, `${width}px ${colorScheme} ${route}: catatan lama tampil`)
        assert(!audit.rawSvg, `${width}px ${colorScheme} ${route}: raw svg tampil`)
        assert(await page.locator('h1').count() === 1, `${width}px ${colorScheme} ${route}: H1 bukan tepat satu`)
      }
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
      assert(await page.getByRole('heading', { name: 'Pusat Inteligensi Harga Beras Jawa Tengah' }).isVisible(), `${width}px ${colorScheme}: hero tidak terlihat`)
      assert(await page.locator('.map-panel [data-bps-code]').count() === 35, `${width}px ${colorScheme}: peta tidak merender 35 fitur`)
      assert(await page.getByRole('heading', { name: 'Bagaimana Posisi Harga Aktual terhadap HET?' }).isVisible(), `${width}px ${colorScheme}: grafik HET tidak terlihat`)
      assert(await page.getByRole('heading', { name: 'Bagaimana Posisi UMK dan Harga Beras Setiap Wilayah?' }).isVisible(), `${width}px ${colorScheme}: scatter tidak terlihat`)
      const colors = await page.evaluate(() => { const root = getComputedStyle(document.documentElement); return { text: root.getPropertyValue('--text').trim(), surface: root.getPropertyValue('--surface').trim(), muted: root.getPropertyValue('--muted').trim(), control: root.getPropertyValue('--control-border').trim() } })
      for (const [name, value, minimum] of [['text', colors.text, 4.5], ['muted', colors.muted, 4.5], ['control', colors.control, 3]]) {
        const fg = value.startsWith('#') ? value : rgbToHex(value); const bg = colors.surface.startsWith('#') ? colors.surface : rgbToHex(colors.surface)
        assert(contrast(fg, bg) >= minimum, `${width}px ${colorScheme}: kontras ${name} ${contrast(fg, bg).toFixed(2)} < ${minimum}`)
      }
      if (width <= 768) {
        const menu = page.locator('.menu-toggle')
        await menu.click(); assert(await menu.getAttribute('aria-expanded') === 'true', `${width}px ${colorScheme}: menu mobile gagal buka`)
        await page.keyboard.press('Escape'); assert(await menu.getAttribute('aria-expanded') === 'false', `${width}px ${colorScheme}: menu mobile gagal Escape`)
      }
      await page.screenshot({ path: `artifacts/qa/home-${width}-${colorScheme}.png`, fullPage: true })
      await page.goto(`${baseUrl}/wilayah/3304`, { waitUntil: 'networkidle' })
      assert(await page.getByRole('heading', { level: 1, name: 'Kabupaten Banjarnegara' }).isVisible(), `${width}px ${colorScheme}: detail gagal`)
      assert(await page.locator('.detail-map-section [data-bps-code="3304"].is-current').count() === 1, `${width}px ${colorScheme}: highlight detail map gagal`)
      await page.screenshot({ path: `artifacts/qa/detail-${width}-${colorScheme}.png`, fullPage: true })
      checks.push(`${width}px ${colorScheme}`)
      await context.close()
    }
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  await context.addInitScript(() => localStorage.setItem('dashboard-theme', 'light'))
  const page = await context.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`interaksi console: ${message.text()}`) })
  page.on('pageerror', (error) => errors.push(`interaksi pageerror: ${error.message}`))
  await page.goto(`${baseUrl}/?tab=tabel&size=10`, { waitUntil: 'networkidle' })

  const firstMapFeature = page.locator('.map-panel [data-bps-code]').first()
  await firstMapFeature.focus()
  assert(await page.locator('.map-tooltip').isVisible(), 'Tooltip peta tidak terlihat saat fokus')
  await page.keyboard.press('Enter')
  assert(/\/wilayah\/\d{4}/.test(new URL(page.url()).pathname), 'Enter peta tidak membuka canonical detail')

  await page.goto(`${baseUrl}/?tab=tabel&size=10`, { waitUntil: 'networkidle' })
  assert(await page.locator('tbody tr').count() === 10, 'Tabel default bukan 10 baris')
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('20')
  await page.getByText('Menampilkan 1–20 dari 35 kabupaten/kota').waitFor()
  assert(await page.locator('tbody tr').count() === 20, 'Ukuran 20 gagal')
  await page.getByRole('button', { name: /Berikutnya/ }).click()
  await page.getByText('Menampilkan 21–35 dari 35 kabupaten/kota').waitFor()
  assert(await page.locator('tbody tr').count() === 15, 'Pagination halaman kedua gagal')
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('all')
  await page.getByText('Menampilkan 1–35 dari 35 kabupaten/kota').waitFor()
  assert(await page.locator('tbody tr').count() === 35, 'Ukuran Semua gagal')
  assert(await page.getByRole('link', { name: 'Detail' }).count() === 35, 'Aksi tabel bukan 35 Detail')
  assert(await page.getByText(/Bandingkan/i).count() === 0, 'Bandingkan masih tampil')
  const search = page.getByRole('searchbox', { name: 'Cari kabupaten/kota' })
  await search.fill('Semarang')
  await page.getByText('2 dari 35 kabupaten/kota sesuai filter.').waitFor()
  assert(await page.locator('tbody tr').count() === 2, 'Search Semarang bukan 2 hasil')
  await page.getByRole('combobox', { name: 'Wilayah' }).selectOption('Kota')
  await page.getByText('1 dari 35 kabupaten/kota sesuai filter.').waitFor()
  assert(await page.locator('tbody tr').count() === 1, 'Filter Kota Semarang gagal')
  await page.getByRole('combobox', { name: 'Urutkan' }).selectOption('umk-terendah')
  assert(new URL(page.url()).searchParams.get('sort') === 'umk-terendah', 'Sort tidak tersimpan')
  await page.getByRole('button', { name: 'Reset filter' }).click()

  for (const feature of geometry.features) {
    const response = await page.goto(`${baseUrl}/wilayah/${feature.properties.bpsCode}`, { waitUntil: 'domcontentloaded' })
    assert(response?.ok(), `/wilayah/${feature.properties.bpsCode}: HTTP gagal`)
    const heading = page.getByRole('heading', { level: 1, name: feature.properties.name })
    await heading.waitFor()
    assert(await heading.isVisible(), `/wilayah/${feature.properties.bpsCode}: nama salah/kosong`)
  }
  await page.goto(`${baseUrl}/wilayah/9999`, { waitUntil: 'networkidle' })
  assert(await page.getByRole('heading', { name: 'Wilayah tidak ditemukan' }).isVisible(), '404 canonical gagal')
  await page.goto(`${baseUrl}/kabupaten-kota/banjarnegara?period=2026`, { waitUntil: 'networkidle' })
  assert(new URL(page.url()).pathname === '/wilayah/3304' && new URL(page.url()).searchParams.get('period') === '2026', 'Redirect legacy kabupaten-kota gagal')
  await page.goto(`${baseUrl}/prediksi/banjarnegara?period=2026`, { waitUntil: 'networkidle' })
  assert(new URL(page.url()).pathname === '/wilayah/3304', 'Redirect legacy prediksi gagal')
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: 'Peta Wilayah' }).click()
  assert(new URL(page.url()).hash === '#peta-wilayah', 'Anchor nav peta gagal')
  await page.getByRole('button', { name: 'Gunakan tema gelap' }).click()
  assert(await page.evaluate(() => document.documentElement.classList.contains('dark') && localStorage.getItem('dashboard-theme') === 'dark'), 'Tema gelap tidak persisten')
  await context.close()
} finally {
  await browser.close()
}

if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
else console.log(`Lulus ${checks.length} kombinasi viewport/tema, 35 route canonical, peta, interaksi, kontras, SPA, MIME, console, dan overflow.`)
