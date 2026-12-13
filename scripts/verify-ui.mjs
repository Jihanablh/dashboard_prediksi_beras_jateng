import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.argv[2] ?? process.env.UI_BASE_URL ?? 'http://127.0.0.1:4173'
const widths = [375, 768, 1024, 1440]
const routes = ['/', '/kabupaten-kota/banjarnegara', '/kabupaten-kota/id-tidak-valid', '/evaluasi', '/tentang']
const schemes = ['light', 'dark']
const oldNote = [
  'Catatan interpretasi.',
  'Status menunjukkan posisi harga aktual terhadap HET, bukan prediksi risiko atau rekomendasi intervensi.',
  'UMK tidak tersedia dalam workbook sehingga tidak divisualisasikan.',
].join(' ')
const errors = []
const checks = []
const assert = (condition, message) => { if (!condition) errors.push(message) }

function luminance(hex) {
  const normalized = /^#[a-f0-9]{3}$/i.test(hex) ? `#${[...hex.slice(1)].map((value) => value.repeat(2)).join('')}` : hex
  const channels = normalized.match(/[a-f0-9]{2}/gi)?.map((value) => Number.parseInt(value, 16) / 255) ?? []
  return channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
}
function contrast(foreground, background) {
  const first = luminance(foreground); const second = luminance(background)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}
function rgbToHex(rgb) {
  const values = rgb.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? []
  return `#${values.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`
}

async function verifyHttpAssets() {
  const response = await fetch(`${baseUrl}/`)
  const html = await response.text()
  assert(response.ok && response.headers.get('content-type')?.includes('text/html'), `index.html: HTTP ${response.status} atau MIME tidak valid`)
  const modulePath = html.match(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/)?.[1]
  assert(Boolean(modulePath), 'index.html: module script tidak ditemukan')
  if (modulePath) {
    const moduleResponse = await fetch(new URL(modulePath, baseUrl))
    assert(moduleResponse.ok && /(javascript|ecmascript)/i.test(moduleResponse.headers.get('content-type') ?? ''), `${modulePath}: MIME module tidak valid`)
  }
  const favicon = await fetch(`${baseUrl}/favicon.svg`)
  assert(favicon.ok && favicon.headers.get('content-type')?.includes('image/svg+xml'), '/favicon.svg: MIME tidak valid')
  for (const route of ['/kabupaten-kota/banjarnegara', '/kabupaten-kota/id-tidak-valid', '/prediksi/banjarnegara?period=2026']) {
    const direct = await fetch(`${baseUrl}${route}`)
    assert(direct.ok && direct.headers.get('content-type')?.includes('text/html'), `${route}: SPA direct load gagal`)
  }
}

await mkdir('artifacts', { recursive: true })
await verifyHttpAssets()
const browser = await chromium.launch({ headless: true })
try {
  for (const width of widths) {
    for (const colorScheme of schemes) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme })
      await context.addInitScript((theme) => localStorage.setItem('dashboard-theme', theme), colorScheme)
      const page = await context.newPage()
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`${width}px ${colorScheme} console: ${message.text()}`) })
      page.on('pageerror', (error) => errors.push(`${width}px ${colorScheme} pageerror: ${error.message}`))

      for (const route of routes) {
        const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
        assert(response?.ok(), `${width}px ${colorScheme} ${route}: HTTP ${response?.status() ?? 'tanpa respons'}`)
        const audit = await page.evaluate((forbidden) => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
          let rawSvg = false
          while (walker.nextNode()) if (walker.currentNode.textContent?.trim().toLowerCase() === 'svg') rawSvg = true
          return { viewport: window.innerWidth, page: document.documentElement.scrollWidth, oldNote: document.body.innerText.includes(forbidden), rawSvg }
        }, oldNote)
        assert(audit.page <= audit.viewport, `${width}px ${colorScheme} ${route}: overflow halaman ${audit.page - audit.viewport}px`)
        assert(!audit.oldNote, `${width}px ${colorScheme} ${route}: catatan lama masih tampil`)
        assert(!audit.rawSvg, `${width}px ${colorScheme} ${route}: text node mentah svg tampil`)
        assert(await page.locator('h1').count() === 1, `${width}px ${colorScheme} ${route}: harus memiliki tepat satu H1`)
        checks.push(`${width}px ${colorScheme} ${route}`)
      }

      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
      assert(await page.getByRole('heading', { name: 'Status Harga Aktual terhadap HET' }).isVisible(), `${width}px ${colorScheme}: heading HET tidak terlihat`)
      assert(await page.getByRole('heading', { name: 'Hubungan UMK dan Harga Aktual Beras' }).isVisible(), `${width}px ${colorScheme}: heading scatter tidak terlihat`)
      assert(await page.getByRole('img', { name: /Diagram pencar UMK dan harga aktual/ }).isVisible(), `${width}px ${colorScheme}: scatter tidak terlihat`)
      const colors = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement); const body = getComputedStyle(document.body)
        return { text: body.color, surface: root.getPropertyValue('--surface').trim(), muted: root.getPropertyValue('--muted').trim(), primary: root.getPropertyValue('--primary').trim(), controlBorder: root.getPropertyValue('--control-border').trim() }
      })
      const surface = colors.surface.startsWith('#') ? colors.surface : rgbToHex(colors.surface)
      for (const [name, value, minimum] of [['text', colors.text, 4.5], ['muted', colors.muted, 4.5], ['primary', colors.primary, 4.5], ['control-border', colors.controlBorder, 3]]) {
        const hex = value.startsWith('#') ? value : rgbToHex(value)
        assert(contrast(hex, surface) >= minimum, `${width}px ${colorScheme}: kontras ${name} ${contrast(hex, surface).toFixed(2)} < ${minimum}`)
      }

      if (width === 375) {
        const menu = page.locator('.menu-toggle')
        await menu.click()
        assert(await menu.getAttribute('aria-expanded') === 'true', `375px ${colorScheme}: menu mobile tidak terbuka`)
        await page.keyboard.press('Escape')
        assert(await menu.getAttribute('aria-expanded') === 'false', `375px ${colorScheme}: menu mobile tidak menutup dengan Escape`)
        const targetSizes = await page.locator('.theme-toggle, .menu-toggle, .analysis-tabs button').evaluateAll((elements) => elements.map((element) => ({ width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })))
        assert(targetSizes.every((size) => size.width >= 44 && size.height >= 44), `375px ${colorScheme}: target sentuh kurang dari 44px`)
        if (colorScheme === 'light') await page.screenshot({ path: 'artifacts/final-dashboard-375-light.png', fullPage: true })
      }

      if (width === 1440) {
        const firstScatterPoint = page.locator('.recharts-scatter-symbol').first()
        if (await firstScatterPoint.count()) {
          await firstScatterPoint.hover()
          assert(await page.locator('.complete-tooltip').isVisible(), `1440px ${colorScheme}: tooltip scatter tidak terlihat saat hover`)
        } else errors.push(`1440px ${colorScheme}: titik scatter tidak dirender`)
      }

      await context.close()
    }
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  await context.addInitScript(() => localStorage.setItem('dashboard-theme', 'light'))
  const page = await context.newPage()
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`interaksi console: ${message.text()}`) })
  page.on('pageerror', (error) => errors.push(`interaksi pageerror: ${error.message}`))
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })

  assert((await page.getByRole('img', { name: /Grafik harga aktual 1 sampai 10/ }).count()) === 1, 'Grafik default tidak menampilkan halaman 1–10')
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('20')
  await page.waitForTimeout(250)
  assert((await page.getByText('Menampilkan 1–20 dari 35 kabupaten/kota').count()) === 1, 'Ukuran 20 gagal')
  await page.getByRole('button', { name: /Berikutnya/ }).click()
  await page.waitForTimeout(250)
  assert((await page.getByText('Menampilkan 21–35 dari 35 kabupaten/kota').count()) === 1, 'Pagination halaman dua gagal')
  await page.getByRole('combobox', { name: 'Tampilkan' }).selectOption('all')
  await page.waitForTimeout(250)
  assert((await page.getByText('Menampilkan 1–35 dari 35 kabupaten/kota').count()) === 1, 'Ukuran Semua gagal')
  assert(await page.locator('.regional-bar-chart.all-results').evaluate((element) => getComputedStyle(element).overflowY === 'auto'), 'Grafik Semua tidak memakai scroll internal')

  const tableTab = page.getByRole('tab', { name: 'Tabel Data' })
  await tableTab.click()
  await page.waitForTimeout(250)
  assert(new URL(page.url()).searchParams.get('tab') === 'tabel', 'Tab tabel tidak tersimpan di URL')
  assert(await page.locator('tbody tr').count() === 35, 'Tabel Semua tidak berisi 35 wilayah')
  assert(await page.getByRole('link', { name: 'Detail' }).count() === 35, 'Aksi tabel bukan hanya 35 tautan Detail')
  assert((await page.getByText(/Bandingkan/i).count()) === 0, 'Kontrol Bandingkan masih tampil')
  await tableTab.focus(); await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(250)
  assert(await page.getByRole('tab', { name: 'Grafik' }).getAttribute('aria-selected') === 'true', 'Tab tidak merespons keyboard')
  assert(new URL(page.url()).searchParams.get('size') === 'all', 'Ukuran halaman hilang saat pindah tab')
  await tableTab.click()
  await page.waitForTimeout(250)

  const search = page.getByRole('searchbox', { name: 'Cari kabupaten/kota' })
  await search.fill('Semarang')
  await page.waitForTimeout(250)
  assert(await page.locator('tbody tr').count() === 2, 'Search case-insensitive Semarang tidak menghasilkan 2 wilayah')
  await page.getByRole('combobox', { name: 'Wilayah' }).selectOption('Kota')
  await page.waitForTimeout(250)
  assert(await page.locator('tbody tr').count() === 1, 'Filter Kota tidak menyisakan Kota Semarang')
  await page.getByRole('combobox', { name: 'Urutkan' }).selectOption('umk-terendah')
  await page.waitForTimeout(250)
  assert(new URL(page.url()).searchParams.get('sort') === 'umk-terendah', 'Sort UMK tidak tersimpan di URL')
  await page.getByRole('combobox', { name: 'Status HET' }).selectOption('Di atas HET')
  await page.waitForTimeout(250)
  assert(new URL(page.url()).searchParams.get('status') === 'Di+atas+HET' || new URL(page.url()).searchParams.get('status') === 'Di atas HET', 'Filter status tidak tersimpan di URL')
  await page.locator('.dashboard-filter').getByRole('button', { name: 'Reset filter' }).click()
  await page.waitForTimeout(250)
  await search.fill('wilayah-tidak-ada')
  await page.waitForTimeout(250)
  assert(await page.getByRole('heading', { name: 'Tidak ada data yang sesuai' }).count() === 3, 'Empty state filter tidak terlihat di seluruh analisis')
  await page.locator('.regional-analysis').getByRole('button', { name: 'Reset filter' }).click()

  await page.goto(`${baseUrl}/?tab=tabel&sort=nama-az&size=10&page=2`, { waitUntil: 'networkidle' })
  const firstDetail = page.getByRole('link', { name: 'Detail' }).first()
  await firstDetail.scrollIntoViewIfNeeded()
  const savedY = await page.evaluate(() => window.scrollY)
  await firstDetail.click()
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.waitForTimeout(250)
  assert(page.url().includes('/kabupaten-kota/'), 'Navigasi Detail tidak memakai route canonical')
  assert((await page.title()).includes('|'), 'Page title detail tidak memuat nama wilayah')
  assert((await page.getByLabel('Breadcrumb').textContent())?.includes('Dashboard') && (await page.getByLabel('Breadcrumb').textContent())?.includes('Analisis Kabupaten/Kota'), 'Breadcrumb detail tidak lengkap')
  await page.getByRole('button', { name: /Kembali ke Analisis Kabupaten\/Kota/ }).click()
  await page.getByRole('heading', { name: 'Analisis Kabupaten/Kota' }).waitFor()
  await page.waitForTimeout(1200)
  const returned = new URL(page.url())
  assert(returned.searchParams.get('tab') === 'tabel' && returned.searchParams.get('sort') === 'nama-az' && returned.searchParams.get('size') === '10' && returned.searchParams.get('page') === '2', 'Back tidak memulihkan tab/sort/size/page')
  const scroll = await page.evaluate(() => ({ y: window.scrollY, max: document.documentElement.scrollHeight - window.innerHeight }))
  assert(Math.abs(scroll.y - Math.min(savedY, scroll.max)) <= 20, 'Back tidak memulihkan posisi scroll sejauh batas halaman')

  await page.goto(`${baseUrl}/kabupaten-kota/id-tidak-valid`, { waitUntil: 'networkidle' })
  assert(await page.getByRole('heading', { name: 'Wilayah tidak ditemukan' }).isVisible(), 'Invalid ID tidak menampilkan not-found')
  await page.goto(`${baseUrl}/prediksi/banjarnegara?period=2026`, { waitUntil: 'networkidle' })
  assert(page.url().includes('/kabupaten-kota/banjarnegara?period=2026'), 'Redirect legacy tidak mempertahankan query')
  assert(await page.getByRole('heading', { name: 'Kabupaten Banjarnegara' }).isVisible(), 'Direct detail canonical gagal')
  await page.screenshot({ path: 'artifacts/final-detail-1440-light.png', fullPage: true })

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Gunakan tema gelap' }).click()
  assert(await page.evaluate(() => document.documentElement.classList.contains('dark') && localStorage.getItem('dashboard-theme') === 'dark'), 'Tema dark tidak persisten')
  await context.close()
} finally {
  await browser.close()
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Lulus ${checks.length} kombinasi route/viewport/tema, data chart, interaksi, kontras, SPA, MIME, console, dan overflow.`)
}
