export type Position = [number, number]
export type PolygonGeometry = { type: 'Polygon'; coordinates: Position[][] }
export type MultiPolygonGeometry = { type: 'MultiPolygon'; coordinates: Position[][][] }
export type RegionGeometry = PolygonGeometry | MultiPolygonGeometry
export interface RegionFeature {
  type: 'Feature'
  properties: { bpsCode: string; name: string; sourceName: string; sourceShapeId: string }
  geometry: RegionGeometry
}
export interface RegionFeatureCollection {
  type: 'FeatureCollection'
  metadata: Record<string, unknown>
  features: RegionFeature[]
}
