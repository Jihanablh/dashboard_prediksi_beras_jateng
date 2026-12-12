import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const baseUrl = process.argv[2] ?? process.env.UI_BASE_URL ?? 'http://127.0.0.1:4173'
const widths = [375, 768, 1024, 1440]
const routes = ['/', '/prediksi', '/analisis', '/evaluasi', '/tentang']
const errors = []
const checks = []

async function verifyHttpAssets() {
  const indexResponse = await fetch(`${baseUrl}/`)
  const indexHtml = await indexResponse.text()
  if (!indexResponse.ok || !indexResponse.headers.get('content-type')?.includes('text/html')) {
    errors.push(`index.html: HTTP ${indexResponse.status} atau Content-Type tidak valid`)
  }

  const modulePath = indexHtml.match(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/)?.[1]
  if (!modulePath) {
    errors.push('index.html: module script tidak ditemukan')
  } else {
    const moduleUrl = new URL(modulePath, baseUrl)
    const moduleResponse = await fetch(moduleUrl)
    const moduleType = moduleResponse.headers.get('content-type') ?? ''
    if (!moduleResponse.ok || !/(javascript|ecmascript)/i.test(moduleType)) {
      errors.push(`${moduleUrl.pathname}: HTTP ${moduleResponse.status}, MIME ${moduleType || 'kosong'}`)
    }
  }

  const faviconResponse = await fetch(`${baseUrl}/favicon.svg`)
  const faviconType = faviconResponse.headers.get('content-type') ?? ''
  if (!faviconResponse.ok || !faviconType.includes('image/svg+xml')) {
    errors.push(`/favicon.svg: HTTP ${faviconResponse.status}, MIME ${faviconType || 'kosong'}`)
  }
}

await mkdir('artifacts', { recursive: true })
await verifyHttpAssets()
const browser = await chromium.launch({ headless: true })

try {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: 'light' })
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`${width}px console: ${message.text()}`)
    })
    page.on('pageerror', (error) => errors.push(`${width}px pageerror: ${error.message}`))

    for (const route of routes) {
      const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      if (!response?.ok()) errors.push(`${width}px ${route}: HTTP ${response?.status() ?? 'tanpa respons'}`)
      const overflow = await page.evaluate(() => ({ viewport: window.innerWidth, page: document.documentElement.scrollWidth }))
      if (overflow.page > overflow.viewport) errors.push(`${width}px ${route}: overflow ${overflow.page - overflow.viewport}px`)
      const heading = await page.locator('h1').first().textContent()
      checks.push(`${width}px ${route} — ${heading ?? 'tanpa H1'} — overflow 0`)
    }

    await page.goto(baseUrl, { waitUntil: 'networkidle' })
    await page.screenshot({ path: `artifacts/beranda-${width}.png`, fullPage: true })

    if (width === 375) {
      const menu = page.locator('.menu-toggle')
      await menu.click()
      if ((await menu.getAttribute('aria-expanded')) !== 'true') errors.push('375px: hamburger tidak terbuka')
      await page.goto(`${baseUrl}/prediksi`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Lihat detail' }).first().click()
      if (!(await page.getByRole('dialog').isVisible())) errors.push('375px: bottom sheet rincian tidak terlihat')
      await page.screenshot({ path: 'artifacts/prediksi-mobile-detail.png', fullPage: false })
    }

    if (width === 1440) {
      await page.goto(`${baseUrl}/prediksi`, { waitUntil: 'networkidle' })
      const rowCount = await page.locator('tbody tr').count()
      if (rowCount !== 35) errors.push(`1440px: tabel berisi ${rowCount}, seharusnya 35`)
      await page.getByRole('button', { name: /Lihat detail Kabupaten Cilacap/ }).click()
      if (!(await page.getByRole('dialog').isVisible())) errors.push('1440px: drawer rincian tidak terlihat')
      await page.screenshot({ path: 'artifacts/prediksi-desktop-detail.png', fullPage: false })
      await page.goto(baseUrl, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Gunakan tema gelap' }).click()
      await page.reload({ waitUntil: 'networkidle' })
      const persistedTheme = await page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), saved: localStorage.getItem('dashboard-theme') }))
      if (!persistedTheme.dark || persistedTheme.saved !== 'dark') errors.push('1440px: tema gelap tidak tersimpan di localStorage')
      await page.screenshot({ path: 'artifacts/beranda-dark-1440.png', fullPage: false })
    }
    await page.close()
  }
} finally {
  await browser.close()
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Lulus pemeriksaan MIME module/favicon dan ${checks.length} kombinasi route/viewport tanpa console error atau overflow.`)
  console.log(checks.join('\n'))
}
