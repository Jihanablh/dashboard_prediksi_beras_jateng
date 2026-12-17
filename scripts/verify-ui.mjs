import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.argv[2] ?? process.env.UI_BASE_URL ?? 'http://127.0.0.1:4173'
const widths = [390, 768, 1280, 1440]
const schemes = ['light', 'dark']
const routes = [
  '/', '/eksplorasi/harga-het', '/eksplorasi/peta', '/eksplorasi/statistika',
  '/wilayah', '/prediksi', '/evaluasi-model', '/metodologi', '/tentang',
]
const errors = []
const assert = (condition, message) => { if (!condition) errors.push(message) }
const oldNote = 'Catatan interpretasi. Status menunjukkan posisi harga aktual terhadap HET, bukan prediksi risiko atau rekomendasi intervensi. UMK tidak tersedia dalam workbook sehingga tidak divisualisasikan.'

await mkdir('artifacts/qa', { recursive: true })

const geometryResponse = await fetch(`${baseUrl}/data/maps/jateng-35.geojson`)
assert(geometryResponse.ok, `GeoJSON HTTP ${geometryResponse.status}`)
const geometry = await geometryResponse.json()
assert(geometry.features.length === 35, `GeoJSON memuat ${geometry.features.length}, bukan 35 fitur`)
assert(new Set(geometry.features.map((feature) => feature.properties.bpsCode)).size === 35, 'Kode BPS GeoJSON tidak unik')

for (const route of [...routes, '/wilayah/3304', '/wilayah/9999', '/halaman-tidak-ada']) {
  const response = await fetch(`${baseUrl}${route}`)
  assert(response.ok && response.headers.get('content-type')?.includes('text/html'), `${route}: direct SPA route gagal`)
}
const index = await (await fetch(`${baseUrl}/`)).text()
const modulePath = index.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1]
assert(Boolean(modulePath), 'Module produksi tidak ditemukan pada index.html')
if (modulePath) {
  const moduleResponse = await fetch(`${baseUrl}${modulePath}`)
  assert(moduleResponse.ok && /javascript/.test(moduleResponse.headers.get('content-type') ?? ''), `MIME module salah: ${moduleResponse.headers.get('content-type')}`)
}
const faviconResponse = await fetch(`${baseUrl}/favicon.svg`)
assert(faviconResponse.ok && /svg/.test(faviconResponse.headers.get('content-type') ?? ''), 'Favicon SVG gagal atau MIME salah')

const browser = await chromium.launch({ headless: true })
try {
  for (const width of widths) {
    for (const colorScheme of schemes) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })
      await context.addInitScript((theme) => localStorage.setItem('dashboard-theme', theme), colorScheme)
      const page = await context.newPage()
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`${width}px ${colorScheme} console: ${message.text()}`) })
      page.on('pageerror', (error) => errors.push(`${width}px ${colorScheme} pageerror: ${error.message}`))

      for (const route of routes) {
        const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
        assert(response?.ok(), `${width}px ${colorScheme} ${route}: HTTP ${response?.status() ?? 'tanpa respons'}`)
        await page.locator('h1').waitFor()
        const audit = await page.evaluate((forbidden) => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          let rawSvg = false
          while (walker.nextNode()) if (walker.currentNode.textContent?.trim().toLowerCase() === 'svg') rawSvg = true
          return {
            viewport: document.documentElement.clientWidth,
            page: document.documentElement.scrollWidth,
            h1: document.querySelectorAll('h1').length,
            oldNote: document.body.innerText.includes(forbidden),
            rawSvg,
          }
        }, oldNote)
        assert(audit.page <= audit.viewport + 1, `${width}px ${colorScheme} ${route}: overflow body ${audit.page - audit.viewport}px`)
        assert(audit.h1 === 1, `${width}px ${colorScheme} ${route}: jumlah H1 ${audit.h1}`)
        assert(!audit.oldNote, `${width}px ${colorScheme} ${route}: catatan lama masih tampil`)
        assert(!audit.rawSvg, `${width}px ${colorScheme} ${route}: teks mentah svg tampil`)
      }

      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
      assert(await page.getByRole('heading', { level: 1, name: 'Inteligensi Beras Jateng' }).isVisible(), `${width}px ${colorScheme}: hero tidak terlihat`)
      assert(await page.locator('.hero-map [data-bps-code]').count() === 35, `${width}px ${colorScheme}: miniatur peta hero bukan 35 wilayah`)
      if (width <= 768) {
        const menu = page.locator('.menu-toggle')
        await menu.click()
        assert(await menu.getAttribute('aria-expanded') === 'true', `${width}px ${colorScheme}: menu mobile gagal dibuka`)
        await page.keyboard.press('Escape')
        assert(await menu.getAttribute('aria-expanded') === 'false', `${width}px ${colorScheme}: menu mobile gagal ditutup dengan Escape`)
      }
      const screenshotName = width === 390 || width === 1440 ? `artifacts/qa/home-${width}-${colorScheme}.png` : null
      if (screenshotName) await page.screenshot({ path: screenshotName, fullPage: true })
      await context.close()
    }
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' })
  await context.addInitScript(() => localStorage.setItem('dashboard-theme', 'light'))
  const page = await context.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`interaksi console: ${message.text()}`) })
  page.on('pageerror', (error) => errors.push(`interaksi pageerror: ${error.message}`))

  await page.goto(`${baseUrl}/eksplorasi/peta`, { waitUntil: 'networkidle' })
  const firstFeature = page.locator('[data-bps-code]').first()
  await firstFeature.focus()
  const tooltip = page.locator('.map-tooltip')
  await tooltip.waitFor()
  const tooltipBox = await tooltip.boundingBox()
  assert(Boolean(tooltipBox), 'Tooltip peta tidak terlihat saat fokus keyboard')
  if (tooltipBox) assert(tooltipBox.x >= 12 && tooltipBox.y >= 12 && tooltipBox.x + tooltipBox.width <= 1428 && tooltipBox.y + tooltipBox.height <= 888, 'Tooltip peta keluar viewport')
  const pathBefore = new URL(page.url()).pathname
  await page.keyboard.press('Enter')
  assert(new URL(page.url()).pathname === pathBefore, 'Klik/Enter peta menavigasi tanpa tombol eksplisit')
  assert(await page.getByRole('link', { name: /Buka detail wilayah/ }).isVisible(), 'Panel peta tidak menyediakan tombol detail eksplisit')

  await page.goto(`${baseUrl}/eksplorasi/harga-het?size=10`, { waitUntil: 'networkidle' })
  assert(await page.locator('tbody tr').count() === 10, 'Tabel HET default bukan 10 baris')
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('20')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 20)
  assert(await page.locator('tbody tr').count() === 20, 'Pilihan 20 tabel HET gagal')
  await page.getByRole('button', { name: /Berikutnya/ }).click()
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 15)
  assert(await page.locator('tbody tr').count() === 15, 'Halaman kedua tabel HET bukan 15 baris')
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('all')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 35)
  assert(await page.locator('tbody tr').count() === 35, 'Pilihan Semua 35 gagal')
  assert(await page.getByRole('link', { name: /Lihat detail/ }).count() === 35, 'Aksi tabel HET bukan 35 Detail')
  assert(await page.getByText(/Bandingkan/i).count() === 0, 'Aksi Bandingkan masih ada')
  const search = page.getByRole('searchbox')
  await search.fill('Semarang')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 2)
  assert(await page.locator('tbody tr').count() === 2, 'Pencarian Semarang tidak menghasilkan dua wilayah')

  await page.goto(`${baseUrl}/prediksi?ketersediaan=Belum+tersedia&size=all`, { waitUntil: 'networkidle' })
  assert(await page.locator('tbody tr').count() === 10, 'Jumlah prediksi belum tersedia bukan 10')
  assert(await page.getByText('Prediksi belum tersedia').count() >= 10, 'Status prediksi kosong tidak ditampilkan')

  await page.goto(`${baseUrl}/evaluasi-model`, { waitUntil: 'networkidle' })
  assert(await page.getByText(/Dataset evaluasi sementara/).count() >= 1, 'Label dataset evaluasi sementara tidak tampil')
  assert(await page.locator('tbody tr').count() === 10, 'Tabel evaluasi default bukan 10 baris')
  const evaluationHeaders = await page.getByRole('columnheader').allTextContents()
  assert(JSON.stringify(evaluationHeaders) === JSON.stringify(['No', 'Kabupaten/kota', 'Kode BPS', 'MAE (Rp/kg)', 'RMSE (Rp/kg)', 'MAPE (%)', 'Peringkat', 'Aksi']), `Kolom evaluasi tidak sesuai kontrak: ${evaluationHeaders.join(', ')}`)
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('all')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 35)
  const evaluationActions = page.getByRole('link', { name: 'Lihat evaluasi' })
  assert(await evaluationActions.count() === 35, 'Aksi evaluasi wilayah bukan 35 Lihat evaluasi')
  const firstEvaluationHref = await evaluationActions.first().getAttribute('href')
  assert(/^\/wilayah\/\d{4}\?tab=evaluasi$/.test(firstEvaluationHref ?? ''), `Tautan evaluasi salah: ${firstEvaluationHref}`)

  await page.goto(`${baseUrl}/wilayah/3312?tab=prediksi`, { waitUntil: 'networkidle' })
  await page.getByText(/Grafik memakai 6 observasi aktual asli/).waitFor()
  assert(await page.locator('.forecast-facts').getByText('Rp13.500/kg').isVisible(), 'HET numerik tidak tampil pada fakta prediksi')
  assert(await page.locator('.forecast-facts').getByText('11 Oktober 2026').isVisible(), 'Tanggal aktual terakhir tidak tampil')
  assert(await page.locator('.forecast-facts').getByText('12 Oktober 2026').isVisible(), 'Tanggal target prediksi tidak tampil')
  assert(await page.locator('.forecast-chart .recharts-line-curve').count() >= 3, 'Seri aktual, forecast, dan HET tidak semuanya dirender')
  await page.goto(`${baseUrl}/wilayah/3304?tab=prediksi`, { waitUntil: 'networkidle' })
  assert(await page.getByRole('heading', { name: 'Prediksi belum tersedia' }).isVisible(), 'Empty state prediksi wilayah kosong tidak tampil')
  assert(await page.locator('.forecast-chart').count() === 0, 'Grafik dibuat untuk wilayah tanpa prediksi')

  for (const feature of geometry.features) {
    const response = await page.goto(`${baseUrl}/wilayah/${feature.properties.bpsCode}`, { waitUntil: 'domcontentloaded' })
    assert(response?.ok(), `/wilayah/${feature.properties.bpsCode}: HTTP gagal`)
    const heading = page.getByRole('heading', { level: 1, name: feature.properties.name })
    await heading.waitFor()
    assert(await heading.isVisible(), `/wilayah/${feature.properties.bpsCode}: nama wilayah tidak cocok`)
    assert(await page.getByRole('tab').count() === 5, `/wilayah/${feature.properties.bpsCode}: bukan lima tab`)
  }
  await page.goto(`${baseUrl}/wilayah/9999`, { waitUntil: 'networkidle' })
  assert(await page.getByRole('heading', { name: 'Wilayah tidak ditemukan' }).isVisible(), 'Kode BPS salah tidak menampilkan 404')
  await page.goto(`${baseUrl}/halaman-tidak-ada`, { waitUntil: 'networkidle' })
  assert(await page.getByRole('heading', { name: 'Halaman yang Anda cari tidak tersedia' }).isVisible(), 'Route umum tidak menampilkan halaman 404')

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Gunakan tema gelap' }).click()
  assert(await page.evaluate(() => document.documentElement.classList.contains('dark') && localStorage.getItem('dashboard-theme') === 'dark'), 'Tema gelap tidak tersimpan')
  await context.close()
} finally {
  await browser.close()
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Lulus 72 kombinasi route/viewport/tema, 35 route wilayah, peta, tooltip, tabel, prediksi, MIME, console, dan overflow.')
}
