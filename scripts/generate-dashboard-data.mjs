import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateRawSync } from 'node:zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dataDirectory = join(root, 'data')
const decodeXml = (value = '') => value.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&amp;', '&')

function readZipEntry(buffer, wantedName, optional = false) {
  let eocd = -1
  for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 65_558); offset -= 1) if (buffer.readUInt32LE(offset) === 0x06054b50) { eocd = offset; break }
  if (eocd < 0) throw new Error('Struktur ZIP workbook tidak valid.')
  const entries = buffer.readUInt16LE(eocd + 10)
  let cursor = buffer.readUInt32LE(eocd + 16)
  for (let index = 0; index < entries; index += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Central directory ZIP tidak valid.')
    const method = buffer.readUInt16LE(cursor + 10)
    const compressedSize = buffer.readUInt32LE(cursor + 20)
    const nameLength = buffer.readUInt16LE(cursor + 28)
    const extraLength = buffer.readUInt16LE(cursor + 30)
    const commentLength = buffer.readUInt16LE(cursor + 32)
    const localOffset = buffer.readUInt32LE(cursor + 42)
    const name = buffer.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8')
    if (name === wantedName) {
      const start = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28)
      const compressed = buffer.subarray(start, start + compressedSize)
      if (method === 0) return compressed.toString('utf8')
      if (method === 8) return inflateRawSync(compressed).toString('utf8')
      throw new Error(`Metode kompresi ZIP ${method} tidak didukung.`)
    }
    cursor += 46 + nameLength + extraLength + commentLength
  }
  if (optional) return ''
  throw new Error(`Entry ${wantedName} tidak ditemukan.`)
}

const parseSharedStrings = (xml) => [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => decodeXml([...match[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((item) => item[1]).join('')))
const columnIndex = (reference) => [...reference.match(/^[A-Z]+/)?.[0] ?? ''].reduce((value, letter) => value * 26 + letter.charCodeAt(0) - 64, 0) - 1

function parseSheet(xml, sharedStrings) {
  const rows = []
  for (const rowMatch of xml.matchAll(/<row\b([^>]*\br="(\d+)"[^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row = []
    for (const cellMatch of (rowMatch[3] ?? '').matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const reference = cellMatch[1].match(/\br="([A-Z]+\d+)"/)?.[1]
      if (!reference) continue
      const type = cellMatch[0].match(/\bt="([^"]+)"/)?.[1]
      const raw = cellMatch[2].match(/<v>([\s\S]*?)<\/v>/)?.[1]
      const inline = [...cellMatch[2].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((item) => item[1]).join('')
      if (raw === undefined && !inline) continue
      row[columnIndex(reference)] = cellMatch[0].includes('t="s"') ? sharedStrings[Number(raw)] : cellMatch[0].includes('t="inlineStr"') ? decodeXml(inline) : type === 'str' ? decodeXml(raw) : Number(raw)
    }
    rows[Number(rowMatch[2]) - 1] = row
  }
  return rows
}

async function listDataFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory() ? listDataFiles(join(directory, entry.name)) : [join(directory, entry.name)]))
  return nested.flat().filter((path) => /\.(xlsx|xls|csv|tsv)$/i.test(path)).sort()
}

async function readWorkbook(path) {
  if (!path.toLowerCase().endsWith('.xlsx')) throw new Error(`Format sumber belum didukung generator: ${path}`)
  const buffer = await readFile(path)
  const strings = parseSharedStrings(readZipEntry(buffer, 'xl/sharedStrings.xml', true))
  return { path, buffer, strings, firstSheet: parseSheet(readZipEntry(buffer, 'xl/worksheets/sheet1.xml'), strings) }
}

const excelDateToIso = (serial) => new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000).toISOString().slice(0, 10)
const normalizePriceCode = (value) => String(value).replace(/\D/g, '').padEnd(4, '0').slice(0, 4)
const slugify = (label) => label.toLowerCase().replace(/^kab\.\s*/, '').replace(/^kota\s*/, '').replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const nonEmptyCount = (rows) => rows.flat().filter((value) => value !== undefined && value !== null && value !== '').length

const workbooks = await Promise.all((await listDataFiles(dataDirectory)).map(readWorkbook))
const priceWorkbook = workbooks.find(({ firstSheet }) => firstSheet[3]?.[0] === 'Provinsi NID' && firstSheet[3]?.[5] === 'Harga Beras Medium (Rp/kg)')
if (!priceWorkbook) throw new Error('Workbook harga tidak ditemukan berdasarkan header isinya.')

const prices = priceWorkbook.firstSheet
const hetSheet = parseSheet(readZipEntry(priceWorkbook.buffer, 'xl/worksheets/sheet2.xml'), priceWorkbook.strings)
const metadata = parseSheet(readZipEntry(priceWorkbook.buffer, 'xl/worksheets/sheet3.xml'), priceWorkbook.strings)
const markets = parseSheet(readZipEntry(priceWorkbook.buffer, 'xl/worksheets/sheet4.xml'), priceWorkbook.strings)
const hiddenCheck = parseSheet(readZipEntry(priceWorkbook.buffer, 'xl/worksheets/sheet5.xml'), priceWorkbook.strings)
const rawPriceRows = prices.slice(4).filter((row) => Number.isFinite(row?.[0]))
const validPriceRows = rawPriceRows.filter((row) => Number.isFinite(row?.[4]) && Number.isFinite(row?.[5]))
const records = validPriceRows.map((row) => ({ provinceCode: String(row[0]), province: row[1], regionCode: normalizePriceCode(row[2]), region: row[3], date: excelDateToIso(row[4]), price: row[5] }))
const priceDuplicateKeys = records.length - new Set(records.map((record) => `${record.regionCode}|${record.date}`)).size
const missingPriceRows = rawPriceRows.length - validPriceRows.length

const byRegion = new Map()
for (const record of records) { const list = byRegion.get(record.regionCode) ?? []; list.push({ date: record.date, price: record.price }); byRegion.set(record.regionCode, list) }
const marketMap = new Map()
for (const row of markets.slice(1)) { if (!row?.[0] || !row?.[1]) continue; const list = marketMap.get(row[0]) ?? []; list.push(row[1]); marketMap.set(row[0], list) }

const getUmkYear = (workbook) => {
  if (String(workbook.firstSheet[1]?.[1] ?? '').includes('Upah Minimum Kabupaten/Kota')) return Number(workbook.firstSheet[2]?.[1])
  if (String(workbook.strings[1] ?? '').includes('Upah Minimum Kabupaten/Kota')) return Number(workbook.strings[2])
  return Number.NaN
}
const umkWorkbooks = workbooks.filter((workbook) => Number.isInteger(getUmkYear(workbook)))
const umkByYear = new Map()
const umkAudits = []
for (const workbook of umkWorkbooks) {
  const year = getUmkYear(workbook)
  const values = new Map()
  let blanks = 0; let malformed = 0
  const dataRows = workbook.firstSheet[3]?.[1] !== undefined
    ? workbook.firstSheet.slice(3)
    : Array.from({ length: 35 }, (_, index) => [workbook.strings[3 + index * 2], workbook.strings[4 + index * 2]])
  for (const row of dataRows) {
    if (!row?.some((value) => value !== undefined && value !== null && value !== '')) continue
    const match = String(row[0] ?? '').match(/^(\d{4})\s+(.+)$/)
    const numericValue = Number(row[1])
    if (!match || !Number.isFinite(numericValue) || numericValue <= 0) { if (row[1] === undefined || row[1] === null || row[1] === '') blanks += 1; else malformed += 1; continue }
    const [, code, label] = match
    if (values.has(code)) throw new Error(`Kode UMK duplikat ${code} pada tahun ${year}.`)
    values.set(code, { label, value: numericValue })
  }
  umkByYear.set(year, values)
  umkAudits.push({ file: relative(root, workbook.path).replaceAll('\\', '/'), sheet: 'Sheet1', range: 'A1:B38', year, unit: 'rupiah per bulan', rowCount: values.size, blankValueCount: blanks, duplicateCodeCount: 0, malformedRowCount: malformed })
}

const umkYears = [...umkByYear.keys()].sort((a, b) => a - b)
if (!umkYears.length) throw new Error('Workbook UMK tidak ditemukan berdasarkan isi/header.')
const latestUmkYear = umkYears.at(-1)
const priceCodes = new Set(records.map((record) => record.regionCode))
const latestUmkCodes = new Set(umkByYear.get(latestUmkYear).keys())
const umkUnmatchedCodes = [...latestUmkCodes].filter((code) => !priceCodes.has(code))
const priceUnmatchedCodes = [...priceCodes].filter((code) => !latestUmkCodes.has(code))

const usedIds = new Set()
const summaries = [...byRegion.entries()].map(([code, history]) => {
  history.sort((a, b) => a.date.localeCompare(b.date))
  const sourceName = records.find((record) => record.regionCode === code).region
  const kind = sourceName.startsWith('Kota ') ? 'Kota' : 'Kabupaten'
  const name = sourceName.replace(/^Kab\.\s*/, '').replace(/^Kota\s*/, '')
  let id = slugify(sourceName)
  if (usedIds.has(id)) id = `${id}-${kind === 'Kota' ? 'kota' : 'kabupaten'}`
  usedIds.add(id)
  const latest = history.at(-1)
  const yearlyActual = Object.fromEntries(history.reduce((map, point) => { map.set(point.date.slice(0, 4), point); return map }, new Map()))
  const umkHistory = Object.fromEntries(umkYears.map((year) => [year, umkByYear.get(year)?.get(code)?.value ?? null]))
  return { id, name, kind, sourceName, code, actualPrice: latest.price, actualDate: latest.date, firstDate: history[0].date, recordCount: history.length, markets: marketMap.get(sourceName) ?? [], yearlyActual, umk: umkHistory[String(latestUmkYear)] ?? null, umkYear: latestUmkYear, umkHistory, history }
}).sort((a, b) => `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID'))

const outputDirectory = join(root, 'src', 'data', 'generated')
await mkdir(outputDirectory, { recursive: true })
await mkdir(join(root, 'public', 'data', 'prices'), { recursive: true })
const publicSummaries = summaries.map(({ history: _history, ...summary }) => summary)
const sourceNote = prices.at(-1)?.[0] ?? 'Sumber: Panel Harga Pangan'
const metadataDefinition = metadata.flat().find((value) => typeof value === 'string' && value.startsWith('Harga rata-rata penjualan beras medium')) ?? ''
const otherWorkbookAudits = workbooks.filter((workbook) => workbook !== priceWorkbook && !umkWorkbooks.includes(workbook)).map((workbook) => ({ file: relative(root, workbook.path).replaceAll('\\', '/'), sheet: 'Sheet1', rowCount: workbook.firstSheet.filter(Boolean).length, nonEmptyCellCount: nonEmptyCount(workbook.firstSheet), classification: workbook.firstSheet[0]?.[0] === 'kab_kota' && workbook.firstSheet[0]?.[1] === 'prediksi_harga' ? 'prediksi terpisah, tidak digunakan untuk dashboard harga aktual' : 'tidak digunakan' }))
const audit = {
  sourceFile: relative(root, priceWorkbook.path).replaceAll('\\', '/'),
  sheets: [{ name: 'Rekap Harga', range: 'A1:F66467', used: true }, { name: 'HET Beras', range: 'A1:A1000', used: false }, { name: 'Metadata', range: 'A1:BD1000', used: true }, { name: 'Daftar Pasar Pantauan', range: 'A1:B1000', used: true }, { name: 'Cek Kab-Kota', range: 'A1:A1000', used: false, hidden: true }],
  recordCount: records.length, regionCount: summaries.length, dateCount: new Set(records.map((record) => record.date)).size,
  periodStart: records.reduce((earliest, record) => record.date < earliest ? record.date : earliest, records[0].date), periodEnd: records.reduce((latest, record) => record.date > latest ? record.date : latest, records[0].date),
  missingPriceCount: missingPriceRows, duplicatePriceKeyCount: priceDuplicateKeys, sourceNote, definition: metadataDefinition,
  umk: { sourceName: 'Badan Pusat Statistik Provinsi Jawa Tengah', years: umkYears, latestYear: latestUmkYear, audits: umkAudits, matchedRegionCount: summaries.filter((region) => region.umk !== null).length, unmatchedUmkCodes: umkUnmatchedCodes, unmatchedPriceCodes: priceUnmatchedCodes },
  otherFiles: otherWorkbookAudits,
}
const generated = `/* Generated by scripts/generate-dashboard-data.mjs. Do not edit manually. */\nimport type { RegionData, WorkbookAudit } from '../../types/dashboard'\n\ntype WorkbookRegion = Omit<RegionData, 'het'>\n\nexport const workbookAudit: WorkbookAudit = ${JSON.stringify(audit, null, 2)}\n\nexport const generatedRegions: readonly WorkbookRegion[] = ${JSON.stringify(publicSummaries, null, 2)}\n`
await writeFile(join(outputDirectory, 'workbookData.ts'), generated, 'utf8')
for (const summary of summaries) await writeFile(join(root, 'public', 'data', 'prices', `${summary.id}.json`), `${JSON.stringify({ id: summary.id, history: summary.history })}\n`, 'utf8')

if (summaries.length !== 35 || audit.umk.matchedRegionCount !== 35 || umkUnmatchedCodes.length || priceUnmatchedCodes.length) console.warn(`Mapping incomplete: harga=${summaries.length}, UMK=${audit.umk.matchedRegionCount}, unmatched UMK=${umkUnmatchedCodes.join(',') || '-'}, unmatched harga=${priceUnmatchedCodes.join(',') || '-'}.`)
console.log(`Generated ${summaries.length} region summaries and ${records.length} price observations from ${audit.sourceFile}.`)
console.log(`Mapped UMK ${umkYears.join(', ')}: ${audit.umk.matchedRegionCount}/35 regions for ${latestUmkYear}; blanks=${umkAudits.reduce((sum, item) => sum + item.blankValueCount, 0)}; duplicates=0; mismatches=${umkUnmatchedCodes.length + priceUnmatchedCodes.length}.`)
console.log(`Workbook support sheets: HET ${nonEmptyCount(hetSheet)} values; hidden check ${nonEmptyCount(hiddenCheck)} values; other files audited=${otherWorkbookAudits.length}.`)
