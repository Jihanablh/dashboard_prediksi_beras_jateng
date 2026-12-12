import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.argv[2] ?? process.env.UI_BASE_URL ?? 'http://127.0.0.1:4173'
const widths = [375, 768, 1024, 1440]
const routes = ['/', '/prediksi', '/prediksi/banjarnegara', '/prediksi/id-tidak-valid', '/analisis', '/evaluasi', '/tentang']
const schemes = ['light', 'dark']
const errors = []
const checks = []
const assert = (condition, message) => { if (!condition) errors.push(message) }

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
  const directDetail = await fetch(`${baseUrl}/prediksi/banjarnegara`)
  assert(directDetail.ok && directDetail.headers.get('content-type')?.includes('text/html'), 'SPA rewrite detail gagal')
}

await mkdir('artifacts', { recursive: true })
await verifyHttpAssets()
const browser = await chromium.launch({ headless: true })
try {
  for (const width of widths) {
    for (const colorScheme of schemes) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme })
      if (colorScheme === 'dark') await context.addInitScript(() => localStorage.setItem('dashboard-theme', 'dark'))
      else await context.addInitScript(() => localStorage.setItem('dashboard-theme', 'light'))
      const page = await context.newPage()
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`${width}px ${colorScheme} console: ${message.text()}`) })
      page.on('pageerror', (error) => errors.push(`${width}px ${colorScheme} pageerror: ${error.message}`))

      for (const route of routes) {
        const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
        assert(response?.ok(), `${width}px ${colorScheme} ${route}: HTTP ${response?.status() ?? 'tanpa respons'}`)
        const size = await page.evaluate(() => ({ viewport: window.innerWidth, page: document.documentElement.scrollWidth }))
        assert(size.page <= size.viewport, `${width}px ${colorScheme} ${route}: overflow ${size.page - size.viewport}px`)
        assert(await page.locator('h1').count() === 1, `${width}px ${colorScheme} ${route}: harus memiliki tepat satu H1`)
        checks.push(`${width}px ${colorScheme} ${route}`)
      }

      if (width === 375 && colorScheme === 'light') {
        await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
        const menu = page.locator('.menu-toggle')
        await menu.click()
        assert(await menu.getAttribute('aria-expanded') === 'true', '375px: menu mobile tidak terbuka')
        await page.keyboard.press('Escape')
        assert(await menu.getAttribute('aria-expanded') === 'false', '375px: menu mobile tidak menutup dengan Escape')
        await page.keyboard.press('Tab')
        assert(await page.evaluate(() => document.activeElement?.tagName === 'A'), '375px: fokus keyboard awal bukan tautan skip')
        await page.screenshot({ path: 'artifacts/final-home-375.png', fullPage: true })
      }

      if (width === 1440 && colorScheme === 'light') {
        await page.goto(`${baseUrl}/prediksi`, { waitUntil: 'networkidle' })
        assert(await page.locator('tbody tr').count() === 35, '1440px: tabel tidak berisi 35 wilayah')
        const search = page.getByRole('searchbox', { name: 'Cari wilayah' })
        await search.fill('Semarang')
        assert((await page.locator('tbody tr').count()) === 2, 'Filter pencarian Semarang tidak menghasilkan 2 wilayah')
        await page.getByRole('combobox', { name: 'Jenis wilayah' }).selectOption('Kota')
        assert((await page.locator('tbody tr').count()) === 1, 'Filter jenis Kota tidak menghasilkan 1 Semarang')
        await page.getByRole('combobox', { name: 'Urutkan' }).selectOption('nama-az')
        assert(new URL(page.url()).searchParams.get('sort') === 'nama-az', 'Sort tidak tersimpan di URL')
        await page.getByRole('button', { name: 'Reset' }).click()
        const compareButtons = page.getByRole('button', { name: /Tambahkan .* ke perbandingan/ })
        for (let index = 0; index < 5; index += 1) { await compareButtons.first().click(); await page.waitForTimeout(60) }
        await page.getByRole('button', { name: /Tambahkan .* ke perbandingan/ }).first().click()
        await page.waitForTimeout(80)
        assert((await page.getByRole('status').textContent())?.includes('maksimal lima'), 'Limit perbandingan tidak memberi feedback')
        assert(new URL(page.url()).searchParams.get('compare')?.split(',').length === 5, 'Pilihan perbandingan tidak tersimpan di URL')
        await page.getByRole('button', { name: /Hapus semua/ }).click()

        await page.evaluate(() => window.scrollTo(0, 650))
        await page.getByRole('link', { name: /Lihat detail Kabupaten Banjarnegara/ }).click()
        await page.getByRole('heading', { name: 'Kabupaten Banjarnegara' }).waitFor()
        assert(page.url().endsWith('/prediksi/banjarnegara'), 'Navigasi detail tidak menuju route khusus')
        assert((await page.title()).includes('Banjarnegara'), 'Page title detail tidak memuat wilayah')
        await page.getByRole('button', { name: /Kembali ke daftar wilayah/ }).click()
        await page.getByRole('heading', { name: 'Harga Wilayah' }).waitFor()
        await page.waitForTimeout(500)
        assert(page.url().includes('/prediksi'), 'Tombol kembali detail gagal')
        assert((await page.evaluate(() => window.scrollY)) >= 500, 'Posisi scroll tidak dipulihkan')

        await page.goto(`${baseUrl}/prediksi/id-tidak-valid`, { waitUntil: 'networkidle' })
        assert(await page.getByRole('heading', { name: 'Wilayah tidak ditemukan' }).isVisible(), 'Invalid detail tidak menampilkan not-found')
        await page.goto(`${baseUrl}/prediksi/banjarnegara`, { waitUntil: 'networkidle' })
        assert(await page.getByRole('heading', { name: 'Kabupaten Banjarnegara' }).isVisible(), 'Direct load detail valid gagal')
        await page.screenshot({ path: 'artifacts/final-detail-1440.png', fullPage: true })
      }

      if (width === 1440 && colorScheme === 'dark') {
        await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
        assert(await page.evaluate(() => document.documentElement.classList.contains('dark') && localStorage.getItem('dashboard-theme') === 'dark'), 'Tema dark tidak persisten')
        await page.getByRole('button', { name: 'Gunakan tema terang' }).click()
        assert(await page.evaluate(() => !document.documentElement.classList.contains('dark') && localStorage.getItem('dashboard-theme') === 'light'), 'Perubahan tema light tidak persisten')
      }
      await context.close()
    }
  }
} finally {
  await browser.close()
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Lulus ${checks.length} kombinasi route/viewport/tema, interaksi, SPA, MIME, console, dan overflow.`)
}
