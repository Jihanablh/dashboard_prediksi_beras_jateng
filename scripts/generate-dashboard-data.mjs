import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateRawSync } from 'node:zlib'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const workbookPath = join(root, 'data', 'Beras Medium Konsumen Jateng.xlsx')

const decodeXml = (value = '') => value
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
  .replaceAll('&apos;', "'").replaceAll('&amp;', '&')

function readZipEntry(buffer, wantedName) {
  let eocd = -1
  for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 65_558); offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) { eocd = offset; break }
  }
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
      const localNameLength = buffer.readUInt16LE(localOffset + 26)
      const localExtraLength = buffer.readUInt16LE(localOffset + 28)
      const start = localOffset + 30 + localNameLength + localExtraLength
      const compressed = buffer.subarray(start, start + compressedSize)
      if (method === 0) return compressed.toString('utf8')
      if (method === 8) return inflateRawSync(compressed).toString('utf8')
      throw new Error(`Metode kompresi ZIP ${method} tidak didukung.`)
    }
    cursor += 46 + nameLength + extraLength + commentLength
  }
  throw new Error(`Entry ${wantedName} tidak ditemukan.`)
}

const parseSharedStrings = (xml) => [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) =>
  decodeXml([...match[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((item) => item[1]).join('')),
)

const columnIndex = (reference) => [...reference.match(/^[A-Z]+/)?.[0] ?? ''].reduce((value, letter) => value * 26 + letter.charCodeAt(0) - 64, 0) - 1

function parseSheet(xml, sharedStrings) {
  const rows = []
  for (const rowMatch of xml.matchAll(/<row\b([^>]*\br="(\d+)"[^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row = []
    for (const cellMatch of (rowMatch[3] ?? '').matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const reference = cellMatch[1].match(/\br="([A-Z]+\d+)"/)?.[1]
      if (!reference) continue
      const type = cellMatch[1].match(/\bt="([^"]+)"/)?.[1]
      const raw = cellMatch[2].match(/<v>([\s\S]*?)<\/v>/)?.[1]
      if (raw === undefined) continue
      row[columnIndex(reference)] = type === 's' ? sharedStrings[Number(raw)] : type === 'str' ? decodeXml(raw) : Number(raw)
    }
    rows[Number(rowMatch[2]) - 1] = row
  }
  return rows
}

const excelDateToIso = (serial) => new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000).toISOString().slice(0, 10)
const slugify = (label) => label.toLowerCase().replace(/^kab\.\s*/, '').replace(/^kota\s*/, '').replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const buffer = await readFile(workbookPath)
const sharedStrings = parseSharedStrings(readZipEntry(buffer, 'xl/sharedStrings.xml'))
const prices = parseSheet(readZipEntry(buffer, 'xl/worksheets/sheet1.xml'), sharedStrings)
const het = parseSheet(readZipEntry(buffer, 'xl/worksheets/sheet2.xml'), sharedStrings)
const metadata = parseSheet(readZipEntry(buffer, 'xl/worksheets/sheet3.xml'), sharedStrings)
const markets = parseSheet(readZipEntry(buffer, 'xl/worksheets/sheet4.xml'), sharedStrings)
const hiddenCheck = parseSheet(readZipEntry(buffer, 'xl/worksheets/sheet5.xml'), sharedStrings)

const header = prices[3]
if (header?.[0] !== 'Provinsi NID' || header?.[5] !== 'Harga Beras Medium (Rp/kg)') throw new Error(`Header sheet Rekap Harga berubah; ditemukan ${JSON.stringify(header)}.`)

const records = prices.slice(4).filter((row) => Number.isFinite(row?.[4]) && Number.isFinite(row?.[5])).map((row) => ({
  provinceCode: String(row[0]), province: row[1], regionCode: String(row[2]), region: row[3], date: excelDateToIso(row[4]), price: row[5],
}))
const byRegion = new Map()
for (const record of records) {
  const list = byRegion.get(record.region) ?? []
  list.push({ date: record.date, price: record.price })
  byRegion.set(record.region, list)
}
const marketMap = new Map()
for (const row of markets.slice(1)) {
  if (!row?.[0] || !row?.[1]) continue
  const list = marketMap.get(row[0]) ?? []
  list.push(row[1])
  marketMap.set(row[0], list)
}

const usedIds = new Set()
const summaries = [...byRegion.entries()].map(([sourceName, history]) => {
  history.sort((a, b) => a.date.localeCompare(b.date))
  const kind = sourceName.startsWith('Kota ') ? 'Kota' : 'Kabupaten'
  const name = sourceName.replace(/^Kab\.\s*/, '').replace(/^Kota\s*/, '')
  let id = slugify(sourceName)
  if (usedIds.has(id)) id = `${id}-${kind === 'Kota' ? 'kota' : 'kabupaten'}`
  usedIds.add(id)
  const code = records.find((record) => record.region === sourceName)?.regionCode ?? ''
  const latest = history.at(-1)
  return { id, name, kind, sourceName, code, actualPrice: latest.price, actualDate: latest.date, firstDate: history[0].date, recordCount: history.length, markets: marketMap.get(sourceName) ?? [], history }
}).sort((a, b) => `${a.kind} ${a.name}`.localeCompare(`${b.kind} ${b.name}`, 'id-ID'))

const outputDirectory = join(root, 'src', 'data', 'generated')
await mkdir(outputDirectory, { recursive: true })
await mkdir(join(root, 'public', 'data', 'prices'), { recursive: true })

const publicSummaries = summaries.map(({ history: _history, ...summary }) => summary)
const sourceNote = prices.at(-1)?.[0] ?? 'Sumber: Panel Harga Pangan'
const metadataDefinition = metadata.flat().find((value) => typeof value === 'string' && value.startsWith('Harga rata-rata penjualan beras medium')) ?? ''
const generated = `/* Generated by scripts/generate-dashboard-data.mjs. Do not edit manually. */\nimport type { RegionData, WorkbookAudit } from '../../types/dashboard'\n\ntype WorkbookRegion = Omit<RegionData, 'prediction' | 'predictionDate' | 'umk' | 'het'>\n\nexport const workbookAudit: WorkbookAudit = ${JSON.stringify({
  sourceFile: 'Beras Medium Konsumen Jateng.xlsx',
  sheets: [
    { name: 'Rekap Harga', range: 'A1:F66467', used: true },
    { name: 'HET Beras', range: 'A1:A1000', used: false },
    { name: 'Metadata', range: 'A1:BD1000', used: true },
    { name: 'Daftar Pasar Pantauan', range: 'A1:B1000', used: true },
    { name: 'Cek Kab-Kota', range: 'A1:A1000', used: false, hidden: true },
  ],
  recordCount: records.length,
  regionCount: summaries.length,
  dateCount: new Set(records.map((record) => record.date)).size,
  periodStart: records[0].date,
  periodEnd: records.reduce((latest, record) => record.date > latest ? record.date : latest, records[0].date),
  missingPriceCount: 0,
  sourceNote,
  definition: metadataDefinition,
}, null, 2)}\n\nexport const generatedRegions: readonly WorkbookRegion[] = ${JSON.stringify(publicSummaries, null, 2)}\n`
await writeFile(join(outputDirectory, 'workbookData.ts'), generated, 'utf8')
for (const summary of summaries) {
  await writeFile(join(root, 'public', 'data', 'prices', `${summary.id}.json`), `${JSON.stringify({ id: summary.id, history: summary.history })}\n`, 'utf8')
}

console.log(`Generated ${summaries.length} region summaries and ${records.length} price observations from ${sourceNote}.`)
console.log(`Workbook support sheets: HET ${het.flat().filter(Boolean).length} values; hidden check ${hiddenCheck.flat().filter(Boolean).length} values.`)
