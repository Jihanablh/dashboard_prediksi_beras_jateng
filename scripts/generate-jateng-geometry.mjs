import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sourceUrl = 'https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2_simplified.geojson'
const accessed = '2026-12-13'
const generatedText = await readFile(join(root, 'src', 'data', 'generated', 'workbookData.ts'), 'utf8')
const regionMarker = 'export const generatedRegions: readonly WorkbookRegion[] = '
const regionJson = generatedText.split(regionMarker)[1]
if (!regionJson) throw new Error('Data wilayah generated tidak ditemukan.')
const generatedRegions = JSON.parse(regionJson.trim())

const exactNames = new Map(generatedRegions.map((region) => [
  region.kind === 'Kota' ? `Kota ${region.name}` : region.name,
  region,
]))

const response = await fetch(sourceUrl)
if (!response.ok) throw new Error(`GeoJSON sumber gagal diunduh: HTTP ${response.status}`)
const sourceText = await response.text()
const source = JSON.parse(sourceText)
if (source.type !== 'FeatureCollection' || source.features.length !== 519) throw new Error('GeoJSON sumber tidak memiliki 519 fitur ADM2 yang diharapkan.')

const selected = source.features.filter((feature) => exactNames.has(feature.properties?.shapeName)).map((feature) => {
  const region = exactNames.get(feature.properties.shapeName)
  if (!['Polygon', 'MultiPolygon'].includes(feature.geometry?.type)) throw new Error(`Geometri ${feature.properties.shapeName} bukan Polygon/MultiPolygon.`)
  return {
    type: 'Feature',
    properties: {
      bpsCode: region.code,
      name: `${region.kind} ${region.name}`,
      sourceName: feature.properties.shapeName,
      sourceShapeId: feature.properties.shapeID,
    },
    geometry: feature.geometry,
  }
}).sort((a, b) => a.properties.bpsCode.localeCompare(b.properties.bpsCode))

const codes = new Set(selected.map((feature) => feature.properties.bpsCode))
const sourceNames = new Set(selected.map((feature) => feature.properties.sourceName))
const coordinates = selected.flatMap((feature) => JSON.stringify(feature.geometry.coordinates).match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [])
const longitudes = coordinates.filter((_, index) => index % 2 === 0)
const latitudes = coordinates.filter((_, index) => index % 2 === 1)
const bounds = [Math.min(...longitudes), Math.min(...latitudes), Math.max(...longitudes), Math.max(...latitudes)]

if (selected.length !== 35 || codes.size !== 35 || sourceNames.size !== 35) throw new Error(`Validasi fitur gagal: fitur=${selected.length}, kode=${codes.size}, nama=${sourceNames.size}.`)
if (bounds[0] < 108 || bounds[2] > 112 || bounds[1] < -9 || bounds[3] > -5) throw new Error(`Bounds di luar Jawa Tengah: ${bounds.join(', ')}`)

const output = {
  type: 'FeatureCollection',
  metadata: {
    title: 'Batas 35 kabupaten/kota Jawa Tengah',
    source: 'geoBoundaries gbOpen IDN ADM2 (original: BPS, WFP, OCHA ROAP)',
    sourceUrl,
    sourceBoundaryId: 'IDN-ADM2-22746128',
    sourceYear: 2020,
    accessed,
    license: 'CC BY 3.0 IGO',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/igo/',
    crs: 'EPSG:4326 / RFC 7946 longitude-latitude',
    preprocessing: 'Exact-name subset to 35 Central Java ADM2 features; properties reduced; no geometry edits beyond upstream simplification.',
    sourceSha256: createHash('sha256').update(sourceText).digest('hex'),
    bounds,
  },
  features: selected,
}
const serialized = `${JSON.stringify(output)}\n`
const outputPath = join(root, 'public', 'data', 'maps', 'jateng-35.geojson')
await mkdir(dirname(outputPath), { recursive: true })
await writeFile(outputPath, serialized, 'utf8')
console.log(`Generated ${selected.length} verified features, ${codes.size} unique BPS codes, bounds ${bounds.join(', ')}.`)
console.log(`Source SHA-256 ${output.metadata.sourceSha256}; output SHA-256 ${createHash('sha256').update(serialized).digest('hex')}.`)
