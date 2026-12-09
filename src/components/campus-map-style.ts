import type {
  CircleLayerSpecification,
  FillExtrusionLayerSpecification,
  GeoJSONSourceSpecification,
  StyleSpecification,
} from 'maplibre-gl'

import buildingData from '../assets/map/buildings.geojson?raw'
import roads from '../assets/map/roads.geojson?raw'
import campusStyle from '../assets/map/style.json'
import campusHeights from '../assets/map/campus-building-heights.json'
import { toDarkMapStyle, toLightMapStyle } from '../map-style'
import { getSemanticColors, type ColorScheme } from '../constants/theme'
import type { Place } from '../data/places'

const osmAttribution = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'

// 순라이프 순맵과 같은 OSM 윤곽과 캠퍼스 건물 코드 연결.
const campusBuildingCodes: Record<string, string> = {
  '471471934': 'C11',
  '471471936': 'C10',
  '471699794': 'C03',
  '471699796': 'C06',
  '471699797': 'A02',
  '471699798': 'B26',
  '471699799': 'B25',
  '471699800': 'C07',
  '471699801': 'C12',
  '471699802': 'C15',
  '471699804': 'C13',
  '471699805': 'C08',
  '471699806': 'C09',
  '471699807': 'B21',
  '471699808': 'B22',
  '471699809': 'B23',
  '471699810': 'B24',
  '471699811': 'B20',
  '471699812': 'B27',
  '471699813': 'B28',
  '471699814': '★',
  '471699815': 'A01',
  '471699820': 'B16',
  '471699821': 'B17',
  '471699822': 'B18',
  '601085826': 'B19',
  '601092164': 'C05',
  '601094043': 'C14',
}

type Features = Extract<GeoJSONSourceSpecification['data'], { type: 'FeatureCollection' }>
const buildings = JSON.parse(buildingData) as Features
for (const feature of buildings.features) {
  const code = campusBuildingCodes[String(feature.properties?.osm_id)]
  const height = campusHeights.buildings.find((building) => building.building_code === code)
  feature.properties = { ...feature.properties, render_height: height?.recommended_height_m ?? 0 }
}

const buildingSource: GeoJSONSourceSpecification = { type: 'geojson', data: buildings }

const buildingLayer: FillExtrusionLayerSpecification = {
  id: 'campus-building-3d',
  type: 'fill-extrusion',
  source: 'campus-building',
  minzoom: 14,
  filter: ['>', ['get', 'render_height'], 0],
  paint: {
    'fill-extrusion-color': '#D9C9A8',
    'fill-extrusion-height': ['get', 'render_height'],
  },
}

export const localStyle = {
  ...campusStyle,
  sources: {
    road: { type: 'geojson', data: JSON.parse(roads) as Features, attribution: osmAttribution },
    building: buildingSource,
  },
} as StyleSpecification

export const placeSourceId = 'places'

export function placeFeatures(places: Place[]): Features {
  return {
    type: 'FeatureCollection',
    features: places.flatMap((place) => (
      place.x === undefined || place.y === undefined ? [] : [{
        type: 'Feature' as const,
        id: Number(place.id),
        geometry: { type: 'Point' as const, coordinates: [place.x, place.y] },
        properties: { id: place.id, name: place.name },
      }]
    )),
  }
}

/** 가게 마커. 테마 색 변환을 거치지 않도록 지도 색 변환 뒤에 덧붙인다. */
function placeLayer(scheme: ColorScheme): CircleLayerSpecification {
  const colors = getSemanticColors(scheme)
  return {
    id: 'place-marker',
    type: 'circle',
    source: placeSourceId,
    paint: {
      'circle-color': colors.primary.default,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 4, 16, 7, 18, 9],
      'circle-stroke-color': colors.background.elevated,
      'circle-stroke-width': 2,
    },
  }
}

export function styleFor(base: StyleSpecification, scheme: ColorScheme, places: Features) {
  const labelIndex = base.layers.findIndex((layer) => layer.type === 'symbol')
  const layers = base.layers.slice()
  layers.splice(labelIndex === -1 ? layers.length : labelIndex, 0, buildingLayer)
  const style = { ...base, layers, sources: { ...base.sources, 'campus-building': buildingSource } }
  const themed = (scheme === 'dark' ? toDarkMapStyle(style) : toLightMapStyle(style)) as StyleSpecification
  return {
    ...themed,
    sources: { ...themed.sources, [placeSourceId]: { type: 'geojson', data: places } },
    layers: [...themed.layers, placeLayer(scheme)],
  } as StyleSpecification
}
