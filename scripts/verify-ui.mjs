import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.argv[2] ?? process.env.UI_BASE_URL ?? 'http://127.0.0.1:4173'
const widths = [320, 360, 390, 768, 1280, 1440]
const schemes = ['light', 'dark']
const routes = [
  '/', '/eksplorasi/harga-het', '/eksplorasi/peta', '/eksplorasi/statistika',
  '/wilayah', '/wilayah/3301', '/wilayah/3301?tab=tren', '/wilayah/3301?tab=prediksi', '/wilayah/3301?tab=evaluasi', '/wilayah/3301?tab=sumber',
  '/prediksi', '/evaluasi-model', '/metodologi', '/tentang',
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

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined })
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
          document.querySelectorAll('details').forEach((item) => { item.open = true })
          while (walker.nextNode()) if (walker.currentNode.textContent?.trim().toLowerCase() === 'svg') rawSvg = true
          return {
            viewport: document.documentElement.clientWidth,
            page: document.documentElement.scrollWidth,
            h1: document.querySelectorAll('h1').length,
            oldNote: document.body.innerText.includes(forbidden),
            rawSvg,
            sideways: [...document.querySelectorAll('.table-wrap, .detail-tabs')].filter((item) => item.scrollWidth > item.clientWidth + 1).length,
            brokenNumbers: [...document.querySelectorAll('.metric-card strong')].filter((item) => item.offsetHeight > parseFloat(getComputedStyle(item).lineHeight) * 2.5).length,
          }
        }, oldNote)
        assert(audit.page <= audit.viewport + 1, `${width}px ${colorScheme} ${route}: overflow body ${audit.page - audit.viewport}px`)
        assert(audit.h1 === 1, `${width}px ${colorScheme} ${route}: jumlah H1 ${audit.h1}`)
        if (width <= 390) assert(audit.sideways === 0, `${width}px ${colorScheme} ${route}: ${audit.sideways} tabel atau tab harus digeser ke samping`)
        assert(audit.brokenNumbers === 0, `${width}px ${colorScheme} ${route}: ${audit.brokenNumbers} angka kartu terpotong`)
        assert(!audit.oldNote, `${width}px ${colorScheme} ${route}: catatan lama masih tampil`)
        assert(!audit.rawSvg, `${width}px ${colorScheme} ${route}: teks mentah svg tampil`)
      }

      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
      assert(await page.getByRole('heading', { level: 1, name: 'Inteligensi Beras Jateng' }).isVisible(), `${width}px ${colorScheme}: hero tidak terlihat`)
      assert(await page.locator('[data-bps-code]').count() === 35, `${width}px ${colorScheme}: miniatur peta bukan 35 wilayah`)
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

  await page.goto(`${baseUrl}/eksplorasi/peta?wilayah=3312&status=Di+atas+HET`, { waitUntil: 'networkidle' })
  await page.locator('.map-selection').waitFor()
  assert(await page.locator('[data-bps-code].is-dimmed').count() === 29, 'Filter peta tidak meredupkan 29 wilayah')
  await page.getByRole('button', { name: 'Reset filter' }).click()
  await page.waitForFunction(() => location.search === '')
  assert(await page.locator('.map-selection').count() === 0, 'Reset peta tidak menghapus pilihan wilayah')

  await page.getByRole('searchbox').fill('Kudus')
  assert(await page.locator('.region-list li').count() === 1, 'Daftar wilayah di peta tidak mengikuti pencarian')
  await page.locator('.region-list li button').click()
  await page.locator('.map-selection').waitFor()
  await page.getByRole('button', { name: 'Semua wilayah' }).click()
  await page.getByRole('button', { name: 'Perbesar peta' }).click()
  assert(await page.locator('.region-map.is-zoomed').count() === 1, 'Tombol perbesar peta tidak bekerja')
  const viewBefore = await page.locator('.map-view').getAttribute('style')
  const mapBox = await page.locator('.region-map > svg').boundingBox()
  await page.mouse.move(mapBox.x + mapBox.width / 2, mapBox.y + mapBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(mapBox.x + mapBox.width / 2 + 60, mapBox.y + mapBox.height / 2 + 20, { steps: 4 })
  await page.mouse.up()
  assert(await page.locator('.map-view').getAttribute('style') !== viewBefore, 'Peta yang diperbesar tidak dapat digeser')
  assert(await page.locator('.map-selection').count() === 0, 'Menggeser peta ikut memilih wilayah')
  await page.getByRole('button', { name: 'Tampilkan seluruh peta' }).click()
  assert(await page.locator('.region-map.is-zoomed').count() === 0, 'Peta tidak kembali ke ukuran awal')
  await page.getByRole('button', { name: 'Putar perubahan tiap tahun' }).click()
  await page.waitForFunction(() => location.search === '?period=2022')
  await page.getByRole('button', { name: 'Jeda putaran tahun' }).click()
  await page.getByRole('button', { name: '2023', exact: true }).click()
  await page.getByRole('button', { name: /^Di bawah HET/ }).click()
  await page.waitForFunction(() => new URLSearchParams(location.search).get('period') === '2023' && document.querySelectorAll('[data-bps-code].is-dimmed').length === 35)

  await page.goto(`${baseUrl}/prediksi?size=20`, { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: /Lihat prediksi/ }).nth(3).click()
  assert(await page.getByRole('combobox', { name: 'Periode' }).count() === 0, 'Pilihan Periode tampil di tab yang tidak memakainya')
  await page.getByRole('tab', { name: 'Tren harga' }).click()
  await page.getByRole('combobox', { name: 'Periode' }).selectOption('2022')
  await page.locator('.history-chart .recharts-area-curve').first().waitFor()
  await page.getByRole('button', { name: 'Kembali ke tabel prediksi' }).click()
  await page.waitForFunction(() => location.pathname === '/prediksi' && location.search === '?size=20')

  await page.goto(`${baseUrl}/eksplorasi/harga-het?size=20`, { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: /Lihat detail/ }).nth(12).scrollIntoViewIfNeeded()
  const leftAt = await page.evaluate(() => window.scrollY)
  await page.getByRole('link', { name: /Lihat detail/ }).nth(12).click()
  await page.getByRole('button', { name: 'Kembali ke Harga dan HET' }).click()
  await page.waitForTimeout(400)
  assert(leftAt > 100 && Math.abs(await page.evaluate(() => window.scrollY) - leftAt) < 5, 'Tombol kembali tidak memulihkan posisi daftar')
  await page.getByRole('link', { name: /Lihat detail/ }).nth(12).click()
  await page.locator('.detail-tabs').waitFor()
  await page.goBack()
  await page.waitForTimeout(400)
  assert(Math.abs(await page.evaluate(() => window.scrollY) - leftAt) < 5, 'Tombol kembali peramban tidak memulihkan posisi daftar')
  await page.getByRole('button', { name: 'Berikutnya' }).click()
  await page.waitForTimeout(400)
  const listTop = await page.locator('.list-header').evaluate((element) => element.getBoundingClientRect().top)
  assert(listTop >= 0 && listTop < 300, `Pindah halaman tidak kembali ke awal daftar (${listTop})`)

  await page.goto(`${baseUrl}/eksplorasi/statistika`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Nilai ekstrem' }).click()
  assert((await page.locator('tbody tr').filter({ hasText: 'Karanganyar' }).innerText()).includes('Rp25.000'), 'Nilai ekstrem Karanganyar tidak sesuai notebook')

  await page.goto(`${baseUrl}/evaluasi-model#target`, { waitUntil: 'networkidle' })
  assert(await page.locator('#target').evaluate((element) => Math.abs(element.getBoundingClientRect().top) < 200), 'Tautan evaluasi 12 Oktober tidak menuju bagiannya')

  await page.goto(`${baseUrl}/evaluasi-model`, { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: 'Lihat perbandingan skenario' }).click()
  await page.waitForFunction(() => location.pathname === '/metodologi' && Math.abs(document.querySelector('#skenario')?.getBoundingClientRect().top ?? 999) < 200)
  await page.goto(`${baseUrl}/eksplorasi/statistika`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /^Jan 2021/ }).click()
  await page.keyboard.press('ArrowDown')
  assert((await page.locator('.heat-readout').innerText()).includes('Jan 2022'), 'Peta warna bulanan tidak mengikuti tombol panah')

  await page.goto(`${baseUrl}/eksplorasi/harga-het`, { waitUntil: 'networkidle' })
  await page.locator('.term').first().hover()
  assert((await page.getByRole('tooltip').innerText()).includes('Harga Eceran Tertinggi'), 'Penjelasan istilah tidak muncul')
  await page.keyboard.press('Escape')
  assert(await page.getByRole('tooltip').count() === 0, 'Penjelasan istilah tidak tertutup dengan Escape')
  await page.getByRole('link', { name: 'Arti istilah' }).click()
  await page.waitForFunction(() => location.pathname === '/tentang' && document.querySelectorAll('.glossary dt').length === 11 && Math.abs(document.querySelector('#istilah').getBoundingClientRect().top) < 200)

  const priceResponse = await fetch(`${baseUrl}/data/prices/semarang.json`)
  assert(!priceResponse.headers.get('content-type')?.includes('json'), 'Harga harian masih dapat diunduh')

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
  await page.getByRole('button', { name: /^Filter/ }).click()
  assert(await page.getByRole('combobox', { name: 'Status HET' }).evaluate((element) => element === document.activeElement), 'Fokus tidak pindah ke popup filter')
  for (let press = 0; press < 8; press += 1) await page.keyboard.press('Tab')
  assert(await page.evaluate(() => Boolean(document.activeElement?.closest('.filter-popover'))), 'Fokus keluar dari popup filter')
  const search = page.getByRole('searchbox')
  await search.fill('Semarang')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 2)
  assert(await page.locator('tbody tr').count() === 2, 'Pencarian Semarang tidak menghasilkan dua wilayah')
  await page.mouse.click(20, 500)
  assert(await page.getByRole('dialog', { name: 'Filter' }).count() === 0, 'Popup filter tidak tertutup saat klik di luar')
  await page.getByRole('button', { name: /Hapus filter/ }).click()
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 35)

  await page.goto(`${baseUrl}/prediksi?ketersediaan=Belum+tersedia&size=all`, { waitUntil: 'networkidle' })
  assert(await page.locator('tbody tr').count() === 10, 'Jumlah prediksi belum tersedia bukan 10')
  assert(await page.getByText('Prediksi tidak tersedia').count() >= 10, 'Status prediksi kosong tidak ditampilkan')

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

  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const phone = await touch.newPage()
  await phone.goto(`${baseUrl}/metodologi`, { waitUntil: 'networkidle' })
  await phone.locator('.day-strip p .term').first().tap()
  await phone.waitForTimeout(300)
  const tip = await phone.getByRole('tooltip').boundingBox()
  assert(Boolean(tip) && tip.x >= 0 && tip.x + tip.width <= 390, 'Penjelasan istilah tidak muncul saat disentuh di HP')
  await touch.close()

  // Dengan gerakan aktif: animasi harus berakhir di nilai asli dan semua bagian tampil.
  const moving = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'no-preference' })
  const live = await moving.newPage()
  live.on('console', (message) => { if (message.type() === 'error') errors.push(`animasi console: ${message.text()}`) })
  live.on('pageerror', (error) => errors.push(`animasi pageerror: ${error.message}`))
  await live.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  assert(await live.locator('.rice-grain').count() > 100, 'Animasi padi tidak tampil')
  await live.locator('.overview-metrics').scrollIntoViewIfNeeded()
  await live.locator('.overview-trend .recharts-area-curve').first().waitFor()
  await live.waitForTimeout(1800)
  assert((await live.locator('.overview-metrics strong').allInnerTexts()).join('|') === 'Rp13.284/kg|Rp13.250/kg|35 kabupaten/kota', 'Angka Beranda tidak berhenti di nilai asli')
  await live.locator('.site-footer').scrollIntoViewIfNeeded()
  await live.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((done) => setTimeout(done, 60)) } })
  assert(await live.locator('.reveal:not(.is-visible)').count() === 0, 'Ada bagian Beranda yang tidak muncul')
  await moving.close()
} finally {
  await browser.close()
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Lulus ${widths.length * schemes.length * routes.length} kombinasi route/viewport/tema, 35 route wilayah, peta, tooltip, tabel, prediksi, MIME, console, dan overflow.`)
}
